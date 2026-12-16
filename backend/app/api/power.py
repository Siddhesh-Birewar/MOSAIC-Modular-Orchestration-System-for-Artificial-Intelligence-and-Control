"""Status/Stop reuse ToolExecutor; Start goes through existing fresh desktop approvals."""
from fastapi import APIRouter,Depends,Request
from app.api.tools import require_local_token
from app.tools.base import ToolContext
from app.tools.executor import ToolExecutionError
from app.knowledge.types import KnowledgeError
router=APIRouter(prefix='/desktop/power',dependencies=[Depends(require_local_token)])
async def invoke(request: Request,tool: str):
    state=request.app.state
    try:value=await state.tool_executor.invoke(tool,{},ToolContext('desktop-power-controls',state.tool_services))
    except ToolExecutionError:raise KnowledgeError('power_cleanup_unverified' if tool.endswith('stop') else 'power_status_unavailable',503) from None
    return value.result['result']
@router.get('')
async def status(request: Request):return await invoke(request,'display_awake_status')
@router.post('/stop')
async def stop(request: Request):return await invoke(request,'display_awake_stop')
