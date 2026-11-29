"""Authenticated owner controls. Executables are selected solely by local configuration."""
import asyncio
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

from app.api.knowledge import await_job
from app.api.tools import ToolInvokeRequest, invoke_tool, require_local_token
from app.knowledge.types import KnowledgeError

router = APIRouter(prefix='/plugins',dependencies=[Depends(require_local_token)])


class Grant(BaseModel):
    model_config = ConfigDict(extra='forbid')
    name: str = Field(min_length=1,max_length=200)
    kind: Literal['tools','resources'] = 'tools'
    digest: str = Field(pattern=r'^[a-f0-9]{64}$')
    approved: bool
    model_visible: bool = False


@router.get('')
async def listing(request: Request):
    return {'plugins':request.app.state.plugins.list()}


@router.get('/configured')
async def configured(request: Request):
    return {'server_ids':sorted(request.app.state.plugins.configs),'transport':'stdio',
            'config_error':request.app.state.plugin_config_error}


@router.get('/audit')
async def audit(request: Request):
    with request.app.state.database.transaction() as conn:
        rows = conn.execute('SELECT * FROM plugin_audit ORDER BY id DESC LIMIT 100').fetchall()
    return {'events':[dict(row) for row in rows]}


@router.post('/invoke')
async def invoke(body: ToolInvokeRequest, request: Request):
    from app.plugins.manager import native_owner
    if not native_owner(body.tool_id) and not body.tool_id.startswith('mcp_'):
        raise HTTPException(404,'Plugin tool not found')
    from app.conversations import ConversationNotFoundError
    try:
        request.app.state.conversations.get(str(body.conversation_id))
    except ConversationNotFoundError as exc:
        raise HTTPException(404,'Conversation not found') from exc
    return await await_job(request,invoke_tool(body,request))


@router.get('/{identity}')
async def info(identity: str, request: Request):
    return request.app.state.plugins.info(identity)


@router.post('/{identity}/register',status_code=201)
async def register(identity: str, request: Request):
    return request.app.state.plugins.register(identity)


@router.put('/{identity}/enable')
async def enable(identity: str, request: Request):
    return await request.app.state.plugins.enable(identity,True)


@router.put('/{identity}/disable')
async def disable(identity: str, request: Request):
    return await request.app.state.plugins.enable(identity,False)


@router.get('/{identity}/permissions')
async def permissions(identity: str, request: Request):
    info = request.app.state.plugins.info(identity)
    return {key:info[key] for key in ('id','enabled','configured','capabilities','network')}


@router.put('/{identity}/permissions')
async def grant(identity: str, body: Grant, request: Request):
    return request.app.state.plugins.grant(identity,**body.model_dump())


@router.post('/{identity}/refresh')
async def refresh(identity: str, request: Request):
    return await await_job(request,request.app.state.plugins.refresh(identity))


@router.get('/{identity}/health')
async def health(identity: str, request: Request):
    info = request.app.state.plugins.info(identity)
    return {key:info[key] for key in ('enabled','configured','health','checked_at','error','protocol','active')}


@router.post('/{identity}/cancel')
async def cancel(identity: str, request: Request):
    manager = request.app.state.plugins
    manager.row(identity)
    task = manager.active.get(identity)
    if task:
        task.cancel()
        await asyncio.gather(task,return_exceptions=True)
    return {'cancelled':task is not None}
