"""Recovery-first N01; live device controls intentionally absent."""
from pathlib import Path
from uuid import UUID
from typing import Literal
from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, ConfigDict, Field
from app.api.tools import require_local_token
from app.capture import CaptureError
from app.knowledge.types import KnowledgeError
from app.personal.capture_recovery import CaptureRecovery

router = APIRouter(prefix='/capture/recovery', dependencies=[Depends(require_local_token)])

class ImportRequest(BaseModel):
    model_config = ConfigDict(extra='forbid')
    digest: str = Field(pattern=r'^[a-f0-9]{64}$')
    title: str = Field(min_length=1, max_length=200)
    approved: bool = Field(strict=True)
    representation: Literal['raw','cleaned','structured']='structured'
    edited: str | None=Field(default=None,min_length=1,max_length=50000)

class RemoveRequest(BaseModel):
    model_config = ConfigDict(extra='forbid')
    digest: str = Field(pattern=r'^[a-f0-9]{64}$')
    confirmed: Literal[True]
    delete: bool=Field(default=False,strict=True)


def service(request: Request) -> CaptureRecovery:
    database = request.app.state.settings.database_path
    if database == ':memory:':
        raise KnowledgeError('capture_persistent_store_required', 409)
    return CaptureRecovery(Path(database).absolute().parent / 'capture-sessions', request.app.state.policy)


def guarded(operation):
    try:
        return operation()
    except (OSError, ValueError, CaptureError):
        raise KnowledgeError('capture_recovery_unavailable', 409) from None


@router.get('')
async def sessions(request: Request):
    return guarded(lambda: {'sessions': service(request).sessions(request.app.state.library)})


@router.get('/{identity}')
async def review(identity: UUID, request: Request):
    return guarded(lambda: service(request).review(str(identity),request.app.state.library))


@router.post('/{identity}/import')
async def import_note(identity: UUID, body: ImportRequest, request: Request):
    return guarded(lambda: service(request).import_note(str(identity), body.digest, body.title, body.approved, request.app.state.library,body.representation,body.edited))

@router.post('/{identity}/remove')
async def remove(identity: UUID, body: RemoveRequest, request: Request):
    if body.delete:
        guarded(lambda: service(request).delete_unsaved(str(identity),body.digest,request.app.state.library))
    else:
        guarded(lambda: service(request).remove_from_recent(str(identity),body.digest))
    return {'removed':True}

@router.get('/{identity}/audio/{chunk}')
async def audio(identity: UUID, chunk: int, request: Request):
    if not 1<=chunk<=400:raise KnowledgeError('capture_audio_not_retained',404)
    return guarded(lambda: service(request).audio_clip(str(identity),chunk))
