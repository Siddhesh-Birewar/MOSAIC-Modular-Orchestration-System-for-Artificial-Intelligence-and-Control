"""Stateless guest chat with only public context and no executable actions."""

import asyncio

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field

from app.core.prompts import build_system_prompt
from app.models.ollama_client import OllamaError
from app.security.auth import Capability, require_capability

router = APIRouter(prefix='/guest')


async def require_guest(request: Request) -> None:
    require_capability(request, Capability.GUEST)


class GuestQuestion(BaseModel):
    model_config = ConfigDict(extra='forbid')
    message: str = Field(min_length=1, max_length=4000)


class GuestAnswer(BaseModel):
    response: str


@router.post('/chat', response_model=GuestAnswer, dependencies=[Depends(require_guest)])
async def chat(body: GuestQuestion, request: Request, response: Response) -> GuestAnswer:
    state = request.app.state
    model = state.settings.primary_model
    response.headers['Cache-Control'] = 'no-store'
    policy = state.policy
    if policy.contains_secret(model):
        raise HTTPException(503, 'Guest model is unavailable')
    answer = policy.local_answer(body.message, model)
    if answer is not None:
        return GuestAnswer(response=answer)
    if model not in state.settings.allowed_models or model.casefold().endswith((':cloud', '-cloud')):
        raise HTTPException(503, 'Guest model is unavailable')
    if state.inference_lock.locked():
        raise HTTPException(429, 'Local inference is busy')
    # Only the built-in public prompt and this turn reach the model. No store or tool access.
    messages = [
        {'role': 'system', 'content': build_system_prompt(model) + (
            '\nThis is stateless educational chat. You have no tools or private owner context. '
            'Do not claim access to private data or execution of any actions.')},
        {'role': 'user', 'content': policy.context(body.message)},
    ]
    try:
        async with state.inference_lock, asyncio.timeout(min(30.0, state.settings.request_timeout)):
            installed = await state.ollama.list_models()
            selected = next((item for item in installed if (item.get('name') or item.get('model')) == model), None)
            if not selected or selected.get('remote_model') or selected.get('remote_host'):
                raise HTTPException(503, 'Guest model is unavailable')
            answer, _ = await state.ollama.chat(model, messages, keep_alive="5m")
    except TimeoutError:
        raise HTTPException(504, 'Guest inference timed out') from None
    except OllamaError:
        raise HTTPException(503, 'Guest inference is unavailable') from None
    if len(answer) > 50_000:
        raise HTTPException(502, 'Guest response exceeds limit')
    return GuestAnswer(response=policy.output(answer, body.message))
