"""Registered display-only power controls; start always requires a fresh approval."""
from app.security.permissions import PermissionRequirement
from app.tools.base import Tool,RiskLevel,ToolContext
from app.tools.schemas import EmptyInput,ObjectOutput

from pydantic import Field

class Duration(EmptyInput):
    minutes: int | None = Field(default=None, strict=True, ge=1, le=1440)

class DisplayAwakeStatus(Tool):
    tool_id='display_awake_status';description='Read owned display keep-awake status.'
    input_model=EmptyInput;output_model=ObjectOutput;risk=RiskLevel.LOW
    required_permissions=(PermissionRequirement('power','read'),);expose_to_model=False
    async def execute(self,arguments,context: ToolContext):return ObjectOutput(result=context.services['display_awake'].status())
class DisplayAwakeStart(DisplayAwakeStatus):
    input_model=Duration
    tool_id='display_awake_start';description='Keep the display awake until stopped or MOSAIC exits.'
    risk=RiskLevel.HIGH;requires_approval=True;timeout_seconds=6
    required_permissions=(PermissionRequirement('power','start'),)
    async def execute(self,arguments,context: ToolContext):return ObjectOutput(result=await context.services['display_awake'].start(arguments.minutes))
class DisplayAwakeStop(DisplayAwakeStatus):
    tool_id='display_awake_stop';description='Stop only MOSAIC-owned display keep-awake process.'
    timeout_seconds=6;required_permissions=(PermissionRequirement('power','stop'),)
    async def execute(self,arguments,context: ToolContext):return ObjectOutput(result=await context.services['display_awake'].stop())
