"""All project OS/network capabilities pass through the registered executor."""
from typing import Literal
from pydantic import Field
from app.projects.contracts import Input
from app.tools.base import Tool,ToolContext,RiskLevel
from app.tools.builtin.files import READ_PERMISSION
from app.tools.schemas import ObjectOutput

class ProjectRead(Input):
    path: str=Field(min_length=1,max_length=2000)
    project_id: str=Field(min_length=1,max_length=100)
    action: Literal['authorize','index','status','git','github','search','context']='status'
    options: dict=Field(default_factory=dict)

class ProjectReadTool(Tool):
    tool_id='project_read'
    description='Explicit authorized project read operations, never available to model calls.'
    input_model=ProjectRead;output_model=ObjectOutput;risk=RiskLevel.MEDIUM
    required_permissions=READ_PERMISSION;timeout_seconds=250;expose_to_model=False
    async def execute(self,arguments: ProjectRead,context: ToolContext) -> ObjectOutput:
        from app.knowledge.types import KnowledgeError
        from app.tools.executor import ToolExecutionError
        try:return await self._read(arguments,context)
        except KnowledgeError as exc:raise ToolExecutionError('Project capability unavailable',exc.code,exc.status) from exc

    async def _read(self,arguments: ProjectRead,context: ToolContext) -> ObjectOutput:
        service=context.services['projects'];project=service.get(arguments.project_id)
        if arguments.path!=project['root']:raise ValueError('Project root mismatch')
        identity=(project['device'],project['inode']);options=arguments.options
        if arguments.action=='authorize':result={'authorized':True}
        elif arguments.action=='index':result=await service.index(project['id'])
        elif arguments.action=='status':result=await service.status(project['id'])
        elif arguments.action=='search':result=await service.search(project['id'],**options)
        elif arguments.action=='github':result=await service.github.fetch(project,**options)
        elif arguments.action=='context':
            from app.schemas import ChatRequest
            if options.get('project_id')!=project['id']:raise ValueError('Project context mismatch')
            evidence=await service.context(ChatRequest(**options))
            result={'context':evidence.context,'sources':evidence.sources,'info':evidence.info}
        else:
            from app.projects.files import discover
            import asyncio
            paths = None
            if options.get('operation') in {'diff','changed'}:
                scan=await asyncio.to_thread(discover,service.access,project['root'],identity)
                paths=[f['path'] for f in scan['files']]
            result=await service.git.read(project['root'],identity,paths=paths,**options)
        # Source data is never diagnostic text. Secret redaction is supplementary to read-only authority.
        import json
        return ObjectOutput(result=json.loads(service.policy.redact(json.dumps(result,ensure_ascii=False))))

class RegisterInput(Input):
    path: str=Field(min_length=1,max_length=2000)
    data: dict

class ProjectRegisterTool(Tool):
    tool_id='project_register';description='Explicit owner project registration, not model-accessible.'
    input_model=RegisterInput;output_model=ObjectOutput;risk=RiskLevel.MEDIUM
    required_permissions=READ_PERMISSION;timeout_seconds=5;expose_to_model=False
    async def execute(self,arguments: RegisterInput,context: ToolContext) -> ObjectOutput:
        from app.projects.contracts import ProjectCreate
        data=ProjectCreate.model_validate(arguments.data).model_dump()
        if data['root']!=arguments.path:raise ValueError('Root mismatch')
        return ObjectOutput(result=context.services['projects'].create(data))
