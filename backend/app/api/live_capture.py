"""Owner-only live Capture commands, exact identifiers and no caller filesystem paths."""
import asyncio
from pathlib import Path
from uuid import UUID
from typing import Literal
from fastapi import APIRouter,Depends,Request,Query
from pydantic import BaseModel,ConfigDict,Field
from app.api.tools import require_local_token
from app.capture import CaptureError
from app.knowledge.types import KnowledgeError
from app.personal.live_capture import LiveCapture
router=APIRouter(prefix='/capture/live',dependencies=[Depends(require_local_token)])
class StartRequest(BaseModel):
    minutes: int=Field(default=30,strict=True,ge=1,le=30)
    retain_source_audio: bool=Field(default=False,strict=True)
    model_config=ConfigDict(extra='forbid')

class Command(BaseModel):
    model_config=ConfigDict(extra='forbid')
    id: UUID
    action: Literal['pause','resume','stop','cancel']
    revision: int=Field(ge=0,strict=True)

def service(request: Request) -> LiveCapture:
    if request.app.state.settings.database_path==':memory:':raise KnowledgeError('capture_persistent_store_required',409)
    return request.app.state.live_capture

def guarded(work):
    try:return work()
    except CaptureError as exc:
        code=str(exc)
        raise KnowledgeError(code if code.startswith('capture_') else 'capture_operation_failed',409) from None
    except (ValueError,OSError):raise KnowledgeError('capture_operation_failed',409) from None
@router.get('')
async def status(request: Request,cursor: int=Query(default=0,ge=0)):
    return guarded(lambda:service(request).status(cursor))
@router.post('')
async def start(request: Request,body: StartRequest | None=None):
    def begin():
        return guarded(lambda:service(request).start(asyncio.get_running_loop(),body.minutes if body else 30,body.retain_source_audio if body else False))
    wake=getattr(request.app.state,'native_wake',None)
    if wake is not None:
        async with wake.borrow():
            return begin()
    return begin()
@router.post('/control')
async def control(body: Command,request: Request):
    def apply():
        return guarded(lambda:service(request).control(str(body.id),body.action,body.revision))
    wake=getattr(request.app.state,'native_wake',None)
    if wake is not None and body.action=='resume':
        async with wake.borrow():
            return apply()
    return apply()
