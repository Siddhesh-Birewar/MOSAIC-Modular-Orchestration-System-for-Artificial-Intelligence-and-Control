"""Exact owner operations for the app-owned microphone listener."""
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, ConfigDict

from app.api.tools import require_local_token
from app.knowledge.types import KnowledgeError
from app.voice.wake_profile import WakePreferences

router=APIRouter(prefix='/voice/wake', dependencies=[Depends(require_local_token)])


class WakeControl(BaseModel):
    model_config=ConfigDict(extra='forbid', strict=True)
    action: Literal['restore','visibility','preferences','train','test','delete','retrain','arm','disarm',
                    'disable_session','hold','release','take','take_shutdown','done','master_off','reactivate','cleanup_status']
    preferences: WakePreferences | None=None
    consent: bool=False
    visible: bool=True
    response: str | None=None


def service(request: Request):
    wake=getattr(request.app.state,'native_wake',None)
    if wake is None:
        raise KnowledgeError('wake_unavailable',403)
    return wake


@router.get('')
async def status(request: Request) -> dict:
    return service(request).status()


@router.post('')
async def control(body: WakeControl, request: Request) -> dict:
    wake=service(request)
    if not wake.restored and body.action not in {'restore','disable_session','master_off','cleanup_status'}:
        raise KnowledgeError('wake_not_initialized',409)
    if (body.preferences is not None) != (body.action=='preferences'):
        raise KnowledgeError('wake_invalid_request',422)
    try:
        if body.response is not None:
            if body.action not in {'done','reactivate'} or str(UUID(body.response))!=body.response:
                raise ValueError()
        return await wake.control(body.action,preferences=body.preferences,consent=body.consent,
                                  visible=body.visible,response=body.response)
    except (OSError,ValueError) as exc:
        raise KnowledgeError('wake_profile_unavailable',503) from None
