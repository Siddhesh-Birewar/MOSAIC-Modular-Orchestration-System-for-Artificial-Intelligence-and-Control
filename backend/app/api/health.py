"""Health and Ollama discovery endpoints."""

from typing import Any

from fastapi import APIRouter, HTTPException, Request, Depends
from uuid import uuid4
from fastapi.responses import JSONResponse
from app.api.tools import require_local_token
from app.tools.base import ToolContext
from app.tools.executor import ToolExecutionError

from app.models.ollama_client import OllamaError

router = APIRouter()


def service(request: Request):
    return request.app.state.ollama


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get('/integration/session', dependencies=[Depends(require_local_token)])
async def integration_session(request: Request):
    """Tiny authenticated restart/policy handshake; no model or telemetry calls."""
    budgets = request.app.state.resources.budgets
    return JSONResponse({'instance_id':request.app.state.service_instance, 'revision':2,
        'text_only':True, 'completed_response':True, 'speech_segments':True,
        'policy':{'enabled':budgets.enabled, 'exclusive_ollama':budgets.exclusive_ollama}},
        headers={'Cache-Control':'no-store'})


@router.get("/health/ollama")
async def ollama_health(request: Request) -> dict[str, str]:
    try:
        await service(request).list_models()
    except OllamaError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"status": "ok"}


@router.get("/models")
async def models(request: Request) -> dict[str, list[dict[str, Any]]]:
    try:
        installed = await service(request).list_models()
        running = await service(request).running_models()
        running_names = {item.get("name") or item.get("model") for item in running}
        for item in installed:
            item["loaded"] = (item.get("name") or item.get("model")) in running_names
        return {"models": installed}
    except OllamaError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get('/resources', dependencies=[Depends(require_local_token)])
async def resources(request: Request):
    try:
        invocation = await request.app.state.tool_executor.invoke('system_resource_status', {},
            ToolContext(str(uuid4()), request.app.state.tool_services))
    except ToolExecutionError as exc:
        raise HTTPException(status_code=exc.status_code or (403 if exc.category == 'permission_denied' else 503), detail=exc.category) from None
    return JSONResponse(invocation.result['result'], headers={'Cache-Control':'no-store'})
