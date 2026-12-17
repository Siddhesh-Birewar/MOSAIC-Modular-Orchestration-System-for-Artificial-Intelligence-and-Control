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
from app.desktop_actions import DesktopIntent, route_intent, normalize_command
from app.personal.command_aliases import canonical_alias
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
    source: Literal["run", "keyboard", "chat", "voice", "wake"] = "chat"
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
    stage: Literal['enable_music', 'tool', 'task']
    approval_id: str | None
    expires_at: float
    shortcut_id: str | None=None
    shortcut_revision: int | None=None
    source: str = "chat"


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
        if identity:
            return store.get(identity)
        settings=request.app.state.settings
        return store.create(model if model in settings.allowed_models else settings.primary_model)
    except ConversationNotFoundError as exc:
        raise HTTPException(404, 'conversation_not_found') from exc


def _reply(intent: DesktopIntent, result: dict) -> str:
    value = result.get('result')
    if not isinstance(value, dict):
        return 'The action returned no verifiable result.'
    if intent.tool_id in {'display_awake_start','display_awake_stop','display_awake_status'}:
        if value.get('duplicate'):return 'The existing display keep-awake process is already running. Its timer is unchanged.'
        if not value.get('active'):
            return 'MOSAIC is not keeping the display awake.'
        deadline = value.get('expires_at')
        if isinstance(deadline, (int, float)):
            seconds = max(0, round(deadline - time.time()))
            return f'MOSAIC is keeping the display awake for about {seconds // 60} minutes and {seconds % 60} seconds more.'
        return 'MOSAIC is keeping the display awake until you stop it or quit the app.'
    if intent.tool_id == 'system_volume_set':
        return f"macOS reports system output volume of {value['level']}%."
    if intent.tool_id == 'system_clock':return value['local'] if value.get('local') else 'Clock unavailable.'
    if intent.tool_id == 'system_battery':
        if value.get('available') is not True:
            return 'Battery information is unavailable on this device.'
        if not isinstance(value.get('percentage'), (int, float)):
            return 'Battery information is unavailable on this device.'
        return f"Battery is {value['percentage']}%. " + ('External power is connected.' if value.get('charging') is True else 'The Mac is on battery power.' if value.get('charging') is False else 'Power source unavailable.')
    if intent.tool_id == 'system_macos_version':
        return f"This Mac is running macOS {value.get('version') or 'an unreported version'}."
    if intent.tool_id == 'system_cpu_usage':
        return f"Current CPU use is {value['cpu_percent']}%." if value.get('available') and isinstance(value.get('cpu_percent'), (int, float)) else 'CPU information is unavailable.'
    if intent.tool_id == 'system_memory':
        return f"Available memory is {value['available_bytes']/1073741824:.2f} GiB out of {value['total_bytes']/1073741824:.2f} GiB total." if value.get('available') and isinstance(value.get('available_bytes'), int) else 'Memory information is unavailable.'
    if intent.tool_id == 'system_disk':
        return f"Free space on the filesystem measured at the system root is {value['available_bytes']/1073741824:.2f} GiB out of {value['total_bytes']/1073741824:.2f} GiB." if value.get('available') and isinstance(value.get('available_bytes'), int) else 'Disk information is unavailable.'
    if intent.tool_id == 'system_uptime':
        return f"System uptime is {value['human']}." if value.get('available') and isinstance(value.get('human'), str) else 'Uptime is unavailable.'
    if intent.tool_id == 'applications_launch':
        return f"I requested macOS to open {intent.arguments['application']}." if value.get('status') == 'launch_requested' else 'The application launch was not verified.'
    if intent.tool_id == 'music_control':
        code = value.get('code')
        if code == 'music_not_running':
            return 'Apple Music is not open. Ask me to open it first.'
        if code == 'library_track_not_found':
            return 'That item was not found in your local Music library. Apple Music catalog playback is not connected.'
        if code == 'music_search_too_broad':
            return 'The local Music search returned too many results. Please give a more specific title.'
        if code == 'ambiguous':
            return 'Several library items match. Please use a unique name.'
        if code == 'matches':
            matches = value.get('matches', [])
            if matches:
                return f"Found {matches[0]['name']} by {matches[0]['artist']} in the local library. Playback has not started."
            return 'No matching track was confirmed.'
        if code != 'verified':
            return 'Apple Music did not confirm the requested playback state. I cannot claim it completed.'
        action = intent.arguments['action']
        track = value.get('track')
        name = track.get('name') if isinstance(track, dict) else None
        if action == 'status':
            return f"Apple Music is {value['state']}" + (f" — {name}." if name else '.')
        if action == 'volume':
            return f"Apple Music volume is {value['volume']} percent."
        if action in {'play', 'play_named', 'play_track', 'resume','play_artist','play_album','play_playlist'}:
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


def _shortcut_receipt(request: Request, reply: dict, shortcut_id: str | None, revision: int | None,
                      source: str, status: str) -> dict:
    if shortcut_id is None:
        return reply
    from app.api.shortcuts import service
    shortcuts = service(request)
    try:
        row = shortcuts.get(shortcut_id, revision)
        shortcuts.record(row, source, status, reply['reply'])
    except KnowledgeError:
        # The action receipt remains valid if its definition was subsequently edited.
        pass
    return {**reply, 'shortcut_outcome': status}


def _wake_trace(receipt: dict, source: str, text: str, action: str | None,
                authorization: str, outcome: str, started: float) -> dict:
    if source == 'wake':
        receipt['wake_trace'] = {
            'normalized': canonical_alias(normalize_command(text)),
            'action': action, 'authorization': authorization, 'outcome': outcome,
            'duration_ms': round((time.monotonic()-started)*1000, 1), 'llm_used': False,
        }
    return receipt


async def _invoke(request: Request, scope: str, conversation_id: str, text: str, intent: DesktopIntent,
                  approval_id: str | None = None, shortcut_id: str | None=None, shortcut_revision: int | None=None, source: str="chat") -> dict:
    started=time.monotonic()
    personal_policy = getattr(request.app.state, 'personal_desktop_permissions', None)
    try:
        if personal_policy and intent.tool_id in {'applications_launch','system_volume_set','display_awake_start'}:
            request.app.state.permission_manager.desktop_policy = personal_policy(None)
        call = await request.app.state.tool_executor.invoke(
            intent.tool_id, intent.arguments,
            ToolContext(conversation_id, request.app.state.tool_services, personal_desktop_command=personal_policy is not None), approval_id)
    except ToolExecutionError as exc:
        message = {'permission_denied': 'That action is not authorized in this desktop session.',
                   'plugin_disabled': 'That plugin is off. Check Plugins.',
                   'music_automation_denied': 'Allow Music control under System Settings → Privacy & Security → Automation.',
                   'timeout': 'The action timed out without a verified result.'}.get(exc.category,
                   'The action did not complete. No success was confirmed.')
        if exc.category=='permission_denied' and intent.tool_id=='applications_launch':
            message='Check that the app is installed and review its permission in Settings → Local action permissions.'
        denied = exc.category == 'permission_denied'
        outcome = 'permission_denied' if denied else 'failed'
        reply = _shortcut_receipt(request, _persist(request, conversation_id, text, message),
                                  shortcut_id, shortcut_revision, source, outcome)
        return _wake_trace(reply, source, text, intent.tool_id, 'denied' if denied else 'unknown', outcome, started)
    except (OSError, ValueError):
        reply = _persist(request, conversation_id, text, "Local permissions could not be read. Check Settings before retrying.")
        return _wake_trace(reply, source, text, intent.tool_id, 'unavailable', 'failed', started)
    if call.state == 'approval_required':
        item = Pending(scope, conversation_id, text, intent, 'tool', call.approval_id, time.monotonic()+90,shortcut_id,shortcut_revision,source)
        ticket = await request.app.state.desktop_action_state.put(item)
        return _wake_trace({'handled': True, 'status': 'approval_required', 'conversation_id': conversation_id,
                'ticket': ticket, 'prompt': f'Allow once: {intent.label}?', 'expires_in_seconds': 90},
                source, text, intent.tool_id, 'approval_required', 'pending', started)
    result = call.result or {}
    receipt = _persist(request, conversation_id, text, _reply(intent, result))
    outcome = "verified"
    if shortcut_id is not None or source == 'wake':
        value = result.get('result', {})
        if intent.tool_id == 'applications_launch':
            outcome = "submitted" if value.get('status') == 'launch_requested' else "failed"
        elif intent.tool_id.startswith('display_awake_') and value.get('supported') is False:
            outcome = "failed"
        elif intent.tool_id == 'display_awake_start' and not value.get('active'):
            outcome = "failed"
        elif intent.tool_id == 'display_awake_stop' and value.get('active') is not False:
            outcome = "failed"
        elif value.get('available') is False or not value:
            outcome = "failed"
    reply = _shortcut_receipt(request, receipt, shortcut_id, shortcut_revision, source, outcome)
    return _wake_trace(reply, source, text, intent.tool_id, 'allowed', outcome, started)


@router.post('')
async def submit(body: Submit, request: Request, x_mosaic_action_scope: str | None = Header(default=None)) -> dict:
    _enabled(request)
    scope = _scope(x_mosaic_action_scope)
    started=time.monotonic()
    command=normalize_command(body.text)
    named=re.fullmatch(r'run shortcut:? (.{1,80})',command,re.IGNORECASE)
    if not body.shortcut_id:
        from app.api.shortcuts import service
        matches=[r for r in service(request).listing() if (r['name'].casefold()==named.group(1).casefold() if named else command.casefold() in r['triggers'])]
        if len(matches)>1:raise HTTPException(409,'shortcut_changed')
        row=matches[0] if matches else None
        if row is not None:
            if not row['enabled']:
                conversation = _conversation(request, body.conversation_id, body.model)
                return _persist(request, conversation.id, body.text, 'That saved shortcut is disabled. Enable it in Shortcuts.')
            body.shortcut_id=row['id'];body.shortcut_revision=row['revision']
    if body.shortcut_id:
        from app.api.shortcuts import service
        row=service(request).get(body.shortcut_id,body.shortcut_revision)
        if not row['enabled'] or body.shortcut_revision is None:raise HTTPException(409,'shortcut_changed')
        label=('Open '+row['arguments']['application']) if row['tool_id']=='applications_launch' else 'Keep display awake until stopped or MOSAIC exits' if row['tool_id']=='display_awake_start' else row['tool_id'].replace('_',' ')
        if row['tool_id']=='display_awake_start' and row['arguments'].get('minutes'):
            label=f"Keep display awake for {row['arguments']['minutes']} minutes"
        intent=DesktopIntent(row['tool_id'],row['arguments'],row['name']+': '+label)
    else:
        if named:
            raise HTTPException(404, 'shortcut_not_found')
        if body.source in {'chat','voice','wake'} and not request.app.state.policy.secret_data(body.text):
            from app.personal.knowledge_commands import lookup
            reply=lookup(request.app.state,body.text)
            if reply is not None:
                conversation=_conversation(request,body.conversation_id,body.model)
                return _wake_trace(_persist(request,conversation.id,body.text,reply),body.source,body.text,
                                   None,'authorized','local_record_lookup',started)
        from app.personal.commands import task_command
        intent = route_intent(body.text) or task_command(request.app.state, command)
    if intent is None and body.source in {'voice','wake'}:
        from app.personal.command_aliases import clarify_voice_command
        clarification = clarify_voice_command(command)
        if clarification:
            intent = DesktopIntent(None, {}, clarification)
    if intent is None:
        return _wake_trace({'handled': False, 'status': 'not_handled'}, body.source, body.text,
                           None, 'not_checked', 'unmatched', started)
    conversation = _conversation(request, body.conversation_id, body.model)
    if intent.tool_id is None:
        reply = _persist(request, conversation.id, body.text, intent.label)
        return _wake_trace(reply, body.source, body.text, None, 'not_checked', 'clarification', started)
    if intent.tool_id in {'task_add','task_complete','task_remind'}:
        if request.app.state.policy.secret_data(body.text):
            raise HTTPException(422,'personal_secret_input')
        personal_policy = getattr(request.app.state, 'personal_desktop_permissions', None)
        try:
            mode = personal_policy(None).get('Task commands', 'ask') if personal_policy else 'ask'
        except (OSError, ValueError):
            return _persist(request, conversation.id, body.text, 'Task permissions unavailable. Check Settings.')
        if mode == 'never':
            return _persist(request, conversation.id, body.text, 'Task commands are disabled in Settings.')
        if mode == 'always':
            from app.personal.commands import apply_task
            try:
                result = await apply_task(request.app.state, intent)
            except KnowledgeError:
                result = 'Could not confirm the task change. Check Tasks and reminder availability.'
            return _persist(request, conversation.id, body.text, result)
        item=Pending(scope,conversation.id,body.text,intent,'task',None,time.monotonic()+90)
        return {'handled':True,'status':'approval_required','conversation_id':conversation.id,
                'ticket':await request.app.state.desktop_action_state.put(item),
                'prompt':f'Allow once: {intent.label}?','expires_in_seconds':90}
    if intent.tool_id == 'music_control' and not request.app.state.plugins.row('music')['enabled']:
        item = Pending(scope, conversation.id, body.text, intent, 'enable_music', None, time.monotonic()+90)
        ticket = await request.app.state.desktop_action_state.put(item)
        return {'handled': True, 'status': 'approval_required', 'conversation_id': conversation.id,
                'ticket': ticket, 'prompt': 'Enable local Apple Music controls for this collection? Each command still needs separate approval.', 'expires_in_seconds': 90}
    return await _invoke(request, scope, conversation.id, body.text, intent,shortcut_id=body.shortcut_id,shortcut_revision=body.shortcut_revision,source=body.source)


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
        receipt = _persist(request, item.conversation_id, item.text, 'I did not perform that action because you declined approval.')
        reply = _shortcut_receipt(request, receipt, item.shortcut_id, item.shortcut_revision, item.source, 'declined')
        return _wake_trace(reply, item.source, item.text, item.intent.tool_id, 'declined', 'declined', time.monotonic())
    if item.stage == 'task':
        from app.personal.commands import apply_task
        try:
            personal_policy = getattr(request.app.state, 'personal_desktop_permissions', None)
            if personal_policy and personal_policy(None).get('Task commands') == 'never':
                return _persist(request, item.conversation_id, item.text, 'Task commands are disabled in Settings.')
            result=await apply_task(request.app.state,item.intent)
        except (KnowledgeError, OSError, ValueError):
            result='Could not confirm the task change. Check Tasks and reminder availability.'
        return _persist(request,item.conversation_id,item.text,result)
    if item.stage == 'enable_music':
        await request.app.state.plugins.enable('music', True)
        return await _invoke(request, scope, item.conversation_id, item.text, item.intent)
    try:
        request.app.state.approvals.decide(item.approval_id, True)
    except ApprovalError as exc:
        raise HTTPException(409, 'desktop_action_approval_expired') from exc
    return await _invoke(request, scope, item.conversation_id, item.text, item.intent, item.approval_id,item.shortcut_id,item.shortcut_revision,item.source)


class ApplicationSelection(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    name: str = Field(min_length=1,max_length=100)
    allowed: bool | None = None
    mode: Literal["always", "ask", "never"] | None = None
    confirmed: Literal[True]


async def application_choices(request: Request, change: ApplicationSelection | None = None) -> dict:
    from app.tools.builtin.applications import APPLICATION_CANDIDATES
    from app.tools.builtin.applications import DESKTOP_ACTION_PERMISSIONS as ACTION_NAMES
    _enabled(request)
    state = request.app.state
    save = getattr(state, 'personal_applications', None)
    if save is None:
        raise HTTPException(403, 'personal_profile_required')
    try:
        call = await state.tool_executor.invoke('system_known_applications', {},
                    ToolContext('desktop-application-settings',state.tool_services))
        installed = call.result['result']
    except (ToolExecutionError, KeyError, TypeError):
        raise HTTPException(503, 'application_discovery_unavailable') from None
    policy = getattr(state, 'personal_desktop_permissions', None)
    installed = {**installed, **({name: True for name in ACTION_NAMES} if policy else {})}
    try:
        modes = policy(None) if policy else {}
        # Session-only selections must never leak into persisted grants.
        saved = set(save(None))
        active = set(state.permission_manager.allowed_applications)
        if change:
            name = change.name
            if (change.mode is None) == (change.allowed is None):
                raise HTTPException(422, 'application_permission_invalid')
            mode = change.mode or ('ask' if change.allowed else 'never')
            if name not in installed or (mode != 'never' and not installed.get(name)) or (change.mode is not None and not policy):
                raise HTTPException(422,'application_unavailable')
            for names in (saved,active):
                if name in APPLICATION_CANDIDATES:
                    if mode != 'never':
                        names.add(name)
                    else:
                        names.discard(name)
            if policy:
                modes = policy({**modes, name: mode})
                state.permission_manager.desktop_policy = modes
            elif set(save(sorted(saved))) != saved:
                raise ValueError()
            state.permission_manager.allowed_applications = frozenset(active)
            state.tool_services['allowed_applications'] = tuple(sorted(active))
            if mode == 'never':
                for item in list(state.desktop_action_state.pending.values()):
                    if item.intent.tool_id=='applications_launch' and item.intent.arguments.get('application')==name and item.approval_id:
                        state.approvals.revoke(item.approval_id)
    except (ValueError, OSError):
        raise HTTPException(503,'application_permissions_unavailable') from None
    return {'applications':[{'name':name,'installed':installed.get(name) is True,
                             'allowed':name in active,'saved':name in saved,
                             **({'mode':modes.get(name, 'ask' if name in active or name in ACTION_NAMES else 'never')} if policy else {})}
                            for name in installed]}


@router.get('/applications')
async def list_apps(request: Request):
    return await application_choices(request)


@router.put('/applications')
async def select_app(request: Request, body: ApplicationSelection):
    return await application_choices(request,body)
