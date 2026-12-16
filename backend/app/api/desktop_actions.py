"""Owner-only deterministic desktop actions with fresh, scope-bound approval."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
import secrets
import re
import time
from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

from app.api.tools import require_local_token
from app.conversations import ConversationNotFoundError
from app.desktop_actions import DesktopIntent, route_intent
from app.security.approvals import ApprovalError
from app.knowledge.types import KnowledgeError
from app.tools.base import ToolContext
from app.tools.executor import ToolExecutionError

router = APIRouter(prefix='/desktop/actions', dependencies=[Depends(require_local_token)])


class Submit(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    text: str = Field(min_length=1, max_length=400)
    conversation_id: str | None = Field(default=None, pattern=r'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$')
    shortcut_id: str | None=Field(default=None,pattern=r'^[0-9a-f-]{36}$')
    shortcut_revision: int | None=Field(default=None,ge=1,strict=True)
    model: str | None = Field(default=None, max_length=200, pattern=r'^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$')


class Decision(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    ticket: str = Field(pattern=r'^[A-Za-z0-9_-]{20,40}$')
    approved: bool


@dataclass
class Pending:
    scope: str
    conversation_id: str
    text: str
    intent: DesktopIntent
    stage: Literal['enable_music', 'tool']
    approval_id: str | None
    expires_at: float
    shortcut_id: str | None=None
    shortcut_revision: int | None=None


class DesktopActionState:
    def __init__(self) -> None:
        self.pending: dict[str, Pending] = {}
        self.lock = asyncio.Lock()

    async def put(self, item: Pending) -> str:
        async with self.lock:
            now = time.monotonic()
            self.pending = {key: value for key, value in self.pending.items() if value.expires_at > now}
            if len(self.pending) >= 64:
                raise HTTPException(429, 'desktop_action_capacity')
            ticket = secrets.token_urlsafe(18)
            self.pending[ticket] = item
            return ticket

    async def take(self, ticket: str, scope: str) -> Pending:
        async with self.lock:
            item = self.pending.get(ticket)
            if item is None or item.expires_at <= time.monotonic() or not secrets.compare_digest(item.scope, scope):
                raise HTTPException(409, 'desktop_action_invalid_or_expired')
            del self.pending[ticket]
            return item


def _scope(value: str | None) -> str:
    if value is None or len(value) != 64 or any(c not in '0123456789abcdef' for c in value):
        raise HTTPException(403, 'desktop_action_scope_required')
    return value


def _enabled(request: Request) -> None:
    if not request.app.state.settings.desktop_actions_enabled:
        raise HTTPException(404, 'desktop_actions_unavailable')


def _conversation(request: Request, identity: str | None, model: str | None):
    store = request.app.state.conversations
    try:
        if model and model not in request.app.state.settings.allowed_models:
            raise HTTPException(422, 'model_not_allowed')
        return store.get(identity) if identity else store.create(model or request.app.state.settings.primary_model)
    except ConversationNotFoundError as exc:
        raise HTTPException(404, 'conversation_not_found') from exc


def _reply(intent: DesktopIntent, result: dict) -> str:
    value = result.get('result')
    if not isinstance(value, dict):
        return 'The action returned no verifiable result.'
    if intent.tool_id in {'display_awake_start','display_awake_stop','display_awake_status'}:
        return 'MOSAIC’s display keep-awake process is running.' if value.get('active') else 'MOSAIC is not keeping the display awake.'
    if intent.tool_id == 'system_battery':
        if value.get('available') is not True:
            return 'Battery information is unavailable on this device.'
        if not isinstance(value.get('percentage'), (int, float)):
            return 'Battery information is unavailable on this device.'
        return f"Battery is {value['percentage']}%. " + ('The Mac is charging.' if value.get('charging') else 'The Mac is on battery power.')
    if intent.tool_id == 'system_macos_version':
        return f"This Mac is running macOS {value.get('version') or 'an unreported version'}."
    if intent.tool_id == 'system_cpu_usage':
        return f"Current CPU use is {value['cpu_percent']}%." if value.get('available') and isinstance(value.get('cpu_percent'), (int, float)) else 'CPU information is unavailable.'
    if intent.tool_id == 'system_memory':
        return f"Available memory is {round(value['available_bytes']/1073741824,2)} GiB." if value.get('available') and isinstance(value.get('available_bytes'), int) else 'Memory information is unavailable.'
    if intent.tool_id == 'system_disk':
        return f"Available disk space is {round(value['available_bytes']/1073741824,2)} GiB." if value.get('available') and isinstance(value.get('available_bytes'), int) else 'Disk information is unavailable.'
    if intent.tool_id == 'system_uptime':
        return f"System uptime is {value['human']}." if value.get('available') and isinstance(value.get('human'), str) else 'Uptime is unavailable.'
    if intent.tool_id == 'applications_launch':
        return f"I requested macOS to open {intent.arguments['application']}." if value.get('status') == 'launch_requested' else 'The application launch was not verified.'
    if intent.tool_id == 'music_control':
        code = value.get('code')
        if code == 'music_not_running':
            return 'Apple Music is not open. Ask me to open it first.'
        if code == 'library_track_not_found':
            return 'That song was not found in your local Music library. Apple Music catalog playback is not connected.'
        if code == 'music_search_too_broad':
            return 'The local Music search returned too many results. Please give a more specific title.'
        if code == 'ambiguous':
            return 'Several local tracks match that title. Please choose a title unique in your local Music library.'
        if code == 'matches':
            return 'I found a matching track in your local Music library. Playback has not started.'
        if code != 'verified':
            return 'Apple Music did not confirm the requested playback state. I cannot claim it completed.'
        action = intent.arguments['action']
        track = value.get('track')
        name = track.get('name') if isinstance(track, dict) else None
        if action == 'status':
            return f"Apple Music is {value['state']}" + (f" — {name}." if name else '.')
        if action in {'play', 'play_named', 'play_track', 'resume'}:
            return f"Apple Music confirms playback" + (f" of {name}." if name else '.')
        if action == 'open':
            return 'Apple Music is open.'
        if action == 'pause':
            return 'Apple Music confirms playback is paused.'
        return f"Apple Music confirmed the {action} track change" + (f" to {name}." if name else '.')
    return 'The operation returned no supported receipt.'


def _persist(request: Request, conversation_id: str, text: str, reply: str) -> dict:
    conversation = request.app.state.conversations.get(conversation_id)
    request.app.state.conversations.append_turn(conversation, text, reply)
    return {'handled': True, 'status': 'completed', 'conversation_id': conversation_id, 'reply': reply}


async def _invoke(request: Request, scope: str, conversation_id: str, text: str, intent: DesktopIntent,
                  approval_id: str | None = None, shortcut_id: str | None=None, shortcut_revision: int | None=None) -> dict:
    try:
        call = await request.app.state.tool_executor.invoke(
            intent.tool_id, intent.arguments,
            ToolContext(conversation_id, request.app.state.tool_services), approval_id)
    except ToolExecutionError as exc:
        message = {'permission_denied': 'That action is not authorized in this desktop session.',
                   'plugin_disabled': 'Apple Music controls are off for this session.',
                   'music_automation_denied': 'macOS Automation permission for Music was denied.',
                   'timeout': 'The action timed out without a verified result.'}.get(exc.category,
                   'The action did not complete. No success was confirmed.')
        return _persist(request, conversation_id, text, message)
    if call.state == 'approval_required':
        item = Pending(scope, conversation_id, text, intent, 'tool', call.approval_id, time.monotonic()+90,shortcut_id,shortcut_revision)
        ticket = await request.app.state.desktop_action_state.put(item)
        return {'handled': True, 'status': 'approval_required', 'conversation_id': conversation_id,
                'ticket': ticket, 'prompt': f'Allow once: {intent.label}?', 'expires_in_seconds': 90}
    return _persist(request, conversation_id, text, _reply(intent, call.result or {}))


@router.post('')
async def submit(body: Submit, request: Request, x_mosaic_action_scope: str | None = Header(default=None)) -> dict:
    _enabled(request)
    scope = _scope(x_mosaic_action_scope)
    named=re.fullmatch(r'run shortcut (.{1,80})',body.text.strip(),re.IGNORECASE)
    if named and not body.shortcut_id:
        from app.api.shortcuts import service
        matches=[r for r in service(request).listing() if r['enabled'] and r['name'].casefold()==named.group(1).casefold()]
        if len(matches)>1:raise HTTPException(409,'shortcut_changed')
        row=matches[0] if matches else None
        if row is not None:body.shortcut_id=row['id'];body.shortcut_revision=row['revision']
    if body.shortcut_id:
        from app.api.shortcuts import service
        row=service(request).get(body.shortcut_id,body.shortcut_revision)
        if not row['enabled'] or body.shortcut_revision is None:raise HTTPException(409,'shortcut_changed')
        label=('Open '+row['arguments']['application']) if row['tool_id']=='applications_launch' else 'Keep display awake until stopped or MOSAIC exits' if row['tool_id']=='display_awake_start' else row['tool_id'].replace('_',' ')
        intent=DesktopIntent(row['tool_id'],row['arguments'],row['name']+': '+label)
    else:
        intent = route_intent(body.text)
    if intent is None:
        return {'handled': False, 'status': 'not_handled'}
    conversation = _conversation(request, body.conversation_id, body.model)
    if intent.tool_id is None:
        return _persist(request, conversation.id, body.text, intent.label)
    if intent.tool_id == 'music_control' and not request.app.state.plugins.row('music')['enabled']:
        item = Pending(scope, conversation.id, body.text, intent, 'enable_music', None, time.monotonic()+90)
        ticket = await request.app.state.desktop_action_state.put(item)
        return {'handled': True, 'status': 'approval_required', 'conversation_id': conversation.id,
                'ticket': ticket, 'prompt': 'Enable local Apple Music controls for this disposable session? Each command still needs separate approval.', 'expires_in_seconds': 90}
    return await _invoke(request, scope, conversation.id, body.text, intent,shortcut_id=body.shortcut_id,shortcut_revision=body.shortcut_revision)


@router.post('/decision')
async def decide(body: Decision, request: Request, x_mosaic_action_scope: str | None = Header(default=None)) -> dict:
    _enabled(request)
    scope = _scope(x_mosaic_action_scope)
    item = await request.app.state.desktop_action_state.take(body.ticket, scope)
    if item.shortcut_id:
        from app.api.shortcuts import service
        try:
            row=service(request).get(item.shortcut_id,item.shortcut_revision)
            if not row['enabled']:raise KnowledgeError('shortcut_changed',409)
        except KnowledgeError:
            if item.approval_id:request.app.state.approvals.revoke(item.approval_id)
            raise HTTPException(409,'shortcut_changed') from None
    if not body.approved:
        if item.approval_id:
            request.app.state.approvals.revoke(item.approval_id)
        return _persist(request, item.conversation_id, item.text, 'I did not perform that action because you declined approval.')
    if item.stage == 'enable_music':
        await request.app.state.plugins.enable('music', True)
        return await _invoke(request, scope, item.conversation_id, item.text, item.intent)
    try:
        request.app.state.approvals.decide(item.approval_id, True)
    except ApprovalError as exc:
        raise HTTPException(409, 'desktop_action_approval_expired') from exc
    return await _invoke(request, scope, item.conversation_id, item.text, item.intent, item.approval_id,item.shortcut_id,item.shortcut_revision)
