"""Authenticated scoped device leases; release requires trusted device-owner cleanup."""
from pathlib import Path
from uuid import UUID
from typing import Literal
from fastapi import APIRouter,Depends,Request
from pydantic import BaseModel,ConfigDict,Field
from app.api.tools import require_local_token
from app.knowledge.types import KnowledgeError
from app.voice.ownership import MicrophoneOwnership, device_root

router=APIRouter(prefix='/voice/microphone',dependencies=[Depends(require_local_token)])
class LeaseRequest(BaseModel):
    model_config=ConfigDict(extra='forbid')
    session: UUID
    owner: Literal['conversation','dictation','wake']
class ReleaseRequest(BaseModel):
    model_config=ConfigDict(extra='forbid')
    session: UUID
    id: UUID
    secret: str=Field(pattern=r'^[a-f0-9]{64}$')
    cleanup_verified: bool=Field(strict=True)

def ownership(request: Request) -> MicrophoneOwnership:
    database=request.app.state.settings.database_path
    if database==':memory:':raise KnowledgeError('microphone_persistent_store_required',409)
    return MicrophoneOwnership(device_root())
@router.get('')
async def status(request: Request):return ownership(request).status()
@router.post('')
async def acquire(body: LeaseRequest,request: Request):
    wake=getattr(request.app.state,'native_wake',None)
    if wake is not None:
        async with wake.borrow():
            return ownership(request).acquire(str(body.session),body.owner)
    return ownership(request).acquire(str(body.session),body.owner)
@router.post('/release')
async def release(body: ReleaseRequest,request: Request):
    ownership(request).release(str(body.session),str(body.id),body.secret,cleanup_verified=body.cleanup_verified)
    return {'released':True}
