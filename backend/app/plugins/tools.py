"""Thin adapters for the existing executor. External calls always ask for approval."""
import asyncio
from pathlib import Path
import re
import sys
from typing import Any

from jsonschema import Draft202012Validator
from jsonschema.exceptions import ValidationError
from pydantic import Field, RootModel

from app.knowledge.types import KnowledgeError
from app.plugins.contracts import canonical
from app.security.permissions import PermissionRequirement
from app.tools.base import RiskLevel, Tool, ToolContext
from app.tools.executor import ToolExecutionError
from app.tools.schemas import EmptyInput, ObjectOutput


class Arguments(RootModel[dict[str,Any]]):
    root: dict[str,Any] = Field(max_length=30)


class MCPTool(Tool):
    input_model = Arguments
    output_model = ObjectOutput
    requires_approval = True
    risk = RiskLevel.HIGH
    required_permissions = (PermissionRequirement('plugin','reviewed'),)

    def __init__(self, manager, identity: str, generation: int, cap: dict) -> None:
        self.manager, self.identity, self.generation, self.cap = manager, identity, generation, cap
        self.tool_id = cap['metadata']['tool_id']
        self.expose_to_model = bool(cap['approved'] and cap['model_visible'])
        self.description = 'Reviewed local MCP capability: '+cap['name']
        config = manager.configs[identity]
        self.timeout_seconds = config.timeout+1
        self.schema = cap['metadata'].get('input_schema',{'type':'object','additionalProperties':False})

    def ollama_definition(self) -> dict:
        def remove_annotations(value):
            if not isinstance(value,dict):
                return value
            clean = {key:item for key,item in value.items() if key not in {'title','description','default'}}
            if 'properties' in clean:
                clean['properties'] = {key:remove_annotations(child) for key,child in clean['properties'].items()}
            if 'items' in clean:
                clean['items'] = remove_annotations(clean['items'])
            return clean
        return {'type':'function','function':{'name':self.tool_id,'description':self.description,
                                              'parameters':remove_annotations(self.schema)}}

    def approval_binding(self, arguments: Arguments, context: ToolContext) -> dict:
        try:
            self.manager.config(self.identity)
            row = self.manager.row(self.identity)
            current = next((item for item in self.manager.caps(self.identity)
                            if item['metadata']['tool_id']==self.tool_id),None)
            if not current or not current['approved'] or row['generation']!=self.generation:
                raise KnowledgeError('plugin_capability_not_approved',403)
            if context.project_id:
                raise KnowledgeError('plugin_project_scope_denied',403)
            if context.visible_tools is not None and (
                not self.expose_to_model or context.visible_tools.get(self.tool_id)!=self.generation
            ):
                raise KnowledgeError('plugin_capability_changed',403)
            data = canonical(arguments.root)
            if len(data)>4096 or self.manager.policy.contains_secret(data.decode()):
                raise KnowledgeError('invalid_plugin_arguments')
            Draft202012Validator(self.schema).validate(arguments.root)
        except (ValidationError, ValueError, RecursionError) as exc:
            raise ToolExecutionError('Invalid plugin arguments','invalid_arguments') from exc
        except KnowledgeError as exc:
            raise ToolExecutionError('Plugin capability denied',exc.code) from exc
        return {'plugin':self.identity,'generation':self.generation,'schema':current['digest'],
                'scope':'explicit_owner' if context.visible_tools is None else 'unscoped_chat'}

    async def execute(self, arguments: Arguments, context: ToolContext) -> ObjectOutput:
        async def invoke(config, session, info) -> dict:
            try:
                await self.manager.discover(config,session,info)
            except KnowledgeError:
                self.manager.invalidate(self.identity)
                raise
            # Check the exact grant again in the same live session immediately before dispatch.
            self.approval_binding(arguments,context)
            if context.before_dispatch is not None:
                context.before_dispatch()
            if self.cap['kind']=='tools':
                result = await session.request('tools/call',{'name':self.cap['name'],'arguments':arguments.root})
                if result.get('isError',False) is not False:
                    raise KnowledgeError('mcp_tool_reported_error',502)
                content = result.get('content')
            else:
                result = await session.request('resources/read',{'uri':self.cap['name']})
                content = result.get('contents')
            return self.safe_result(result,content)

        try:
            result = await self.manager.run(self.identity,invoke)
        except KnowledgeError as exc:
            raise ToolExecutionError('Plugin did not return a verified protocol result',exc.code) from exc
        return ObjectOutput(result=result)

    def safe_result(self,result: dict,content: object) -> dict:
        if not isinstance(content,list) or len(content)>24:
            raise KnowledgeError('mcp_invalid_content',502)
        safe = []
        for block in content:
            if not isinstance(block,dict):
                raise KnowledgeError('mcp_invalid_content',502)
            kind = block.get('type')
            if self.cap['kind']=='resources' and block.get('uri')!=self.cap['name']:
                raise KnowledgeError('mcp_resource_scope_mismatch',502)
            if isinstance(block.get('text'),str) and (kind=='text' or self.cap['kind']=='resources'):
                safe.append({'type':'text','text':self.manager.policy.context(block['text'])})
            elif kind=='resource_link':
                safe.append({'type':'reference','availability':'withheld; use an approved resource read'})
            else:
                raise KnowledgeError('mcp_content_unsupported',502)
        structured = result.get('structuredContent')
        if structured is not None:
            if not isinstance(structured,dict):
                raise KnowledgeError('mcp_invalid_structured_content',502)
            output_schema = self.cap['metadata'].get('output_schema')
            if output_schema:
                try: Draft202012Validator(output_schema).validate(structured)
                except ValidationError as exc: raise KnowledgeError('mcp_output_schema_mismatch',502) from exc
            encoded = canonical(structured).decode()
            filtered = self.manager.policy.context(encoded)
            if filtered==encoded:
                safe.append({'type':'json','data':structured})
            else:
                safe.append({'type':'text','text':'[Structured result withheld by policy.]'})
        elif self.cap['metadata'].get('output_schema'):
            raise KnowledgeError('mcp_output_schema_mismatch',502)
        return {'provider':'mcp','tool':self.tool_id,'execution':'protocol_success','untrusted_content':safe}


MUSIC = {'status':'get player state','play':'play','pause':'pause',
         'play_pause':'playpause','next':'next track','previous':'previous track'}


class MusicTool(Tool):
    input_model = EmptyInput
    output_model = ObjectOutput
    required_permissions = (PermissionRequirement('plugin','reviewed'),)
    requires_approval = True
    expose_to_model = False
    risk = RiskLevel.MEDIUM
    timeout_seconds = 5

    def __init__(self, action: str) -> None:
        self.action = action
        self.tool_id = 'music_'+action
        self.description = 'Fixed Apple Music playback operation: '+action
        # Explicit idempotent operations can be model-selected after owner enablement.
        # Toggle/track changes remain direct-only; never infer a toggle from uncertain state.
        self.expose_to_model = action in {'status','play','pause'}

    async def execute(self, arguments: EmptyInput, context: ToolContext) -> ObjectOutput:
        manager = context.services['plugins']
        try:
            result = await manager.track('music',lambda: self.playback(context))
        except KnowledgeError as exc:
            raise ToolExecutionError('Music operation unavailable',exc.code) from exc
        return ObjectOutput(result=result)

    async def playback(self, context: ToolContext) -> dict:
        if sys.platform!='darwin' or not Path('/System/Applications/Music.app').exists():
            raise ToolExecutionError('Music is unavailable','music_unavailable')
        command = 'tell application id "com.apple.Music" to '+MUSIC[self.action]
        if context.before_dispatch is not None:
            context.before_dispatch()
        process = await asyncio.create_subprocess_exec('/usr/bin/osascript','-e',command,
            stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.PIPE,env={})
        try:
            stdout,stderr = await process.communicate()
            if process.returncode:
                code = 'music_automation_denied' if b'-1743' in stderr else 'music_operation_failed'
                raise ToolExecutionError('Music operation failed',code)
            result = {'execution':'apple_event_returned_success','operation':self.action}
            if self.action=='status':
                state = stdout.decode(errors='replace').strip().lower()
                if state not in {'playing','paused','stopped','fast forwarding','rewinding'}:
                    raise ToolExecutionError('Unrecognized Music state','music_invalid_state')
                result['state'] = state
            return result
        finally:
            if process.returncode is None:
                process.kill()
                await process.wait()


# Same Music provider/approval lifecycle, with typed argv and verified receipts.
from typing import Literal
from pydantic import BaseModel, ConfigDict, model_validator
import json


class MusicControl(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    action: Literal['open','play','pause','resume','next','previous','status','search','play_named','play_track','volume','play_playlist','play_artist','play_album']
    level: int | None = Field(default=None, ge=0, le=100)
    title: str = Field(default='',max_length=160)
    track_id: str = Field(default='',pattern=r'^(?:[A-Fa-f0-9]{16})?$')

    @model_validator(mode='after')
    def bounded_arguments(self):
        if any(ord(c)<32 for c in self.title) or (self.action in {'search','play_named'} and len(self.title.strip())<2):
            raise ValueError('invalid_music_title')
        groups = {'play_playlist','play_album','play_artist'}
        if self.action in groups and not self.title.strip():
            raise ValueError('missing_music_name')
        if (self.action == 'volume') != (self.level is not None):
            raise ValueError('invalid_volume')
        if (self.action not in groups | {'search','play_named'} and self.title) or (self.action=='play_track') != bool(self.track_id):
            raise ValueError('unexpected_music_argument')
        return self


class MusicAssistantTool(MusicTool):
    input_model = MusicControl
    expose_to_model = False  # Deterministic desktop router, never arbitrary model execution.
    timeout_seconds = 8

    def __init__(self):
        super().__init__('status')
        self.tool_id='music_control'
        self.description='Reviewed Apple Music library and playback controls with verified state/track receipts.'
        self.expose_to_model=False

    @staticmethod
    async def _read_bounded(reader: asyncio.StreamReader, limit: int) -> bytes:
        chunks: list[bytes] = []
        size = 0
        while chunk := await reader.read(4096):
            size += len(chunk)
            if size > limit:
                raise ToolExecutionError('Music result too large', 'music_invalid_receipt')
            chunks.append(chunk)
        return b''.join(chunks)

    async def execute(self, arguments: MusicControl, context: ToolContext) -> ObjectOutput:
        async def work():
            if sys.platform!='darwin' or not Path('/System/Applications/Music.app').exists():
                raise ToolExecutionError('Music is unavailable','music_unavailable')
            if context.before_dispatch:context.before_dispatch()
            # No user value appears in the script. JXA's run(argv) receives bounded data only.
            script=Path(__file__).with_name('music_control.js')
            process=await asyncio.create_subprocess_exec('/usr/bin/osascript','-l','JavaScript',str(script),
                arguments.action,str(arguments.level) if arguments.action=='volume' else arguments.title,arguments.track_id,env={},stdin=asyncio.subprocess.DEVNULL,
                stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.PIPE)
            output=asyncio.create_task(self._read_bounded(process.stdout,16384))
            errors=asyncio.create_task(self._read_bounded(process.stderr,4096))
            try:
                stdout,stderr,_=await asyncio.gather(output,errors,process.wait())
                if process.returncode:
                    raise ToolExecutionError('Music operation did not complete','music_automation_denied' if b'-1743' in stderr else 'music_operation_failed')
                try:
                    result=json.loads(stdout)
                    if not isinstance(result,dict) or set(result)-{'operation','code','running','state','track','matches','volume'} or type(result.get('running')) is not bool or result.get('operation')!=arguments.action or result.get('state') not in {'playing','paused','stopped','fast forwarding','rewinding'} or result.get('code') not in {'verified','unverified','music_not_running','matches','ambiguous','music_search_too_broad','library_track_not_found','playback_unverified'}:
                        raise ValueError()
                    if 'volume' in result and (arguments.action != 'volume' or type(result['volume']) is not int or not 0 <= result['volume'] <= 100):
                        raise ValueError()
                    if result['code']=='verified':
                        if not result['running']:
                            raise ValueError()
                        if arguments.action=='volume' and result.get('volume') != arguments.level:
                            raise ValueError()
                        if arguments.action in {'play','resume','play_track','play_named','play_artist','play_album','play_playlist'} and result['state']!='playing':
                            raise ValueError()
                        if arguments.action in {'play_track','play_named','play_artist','play_album','play_playlist'} and not result.get('track'):
                            raise ValueError()
                    matches=result.get('matches',[])
                    if not isinstance(matches,list) or len(matches)>8:raise ValueError()
                    if result.get('track') is not None and not isinstance(result['track'],dict):raise ValueError()
                    for row in ([result['track']] if result.get('track') is not None else [])+matches:
                        if not isinstance(row,dict) or set(row)!={'id','name','artist','album'} or not all(isinstance(v,str) and len(v)<=300 for v in row.values()) or not re.fullmatch(r'[A-Fa-f0-9]{16}',row['id']):raise ValueError()
                except (ValueError,TypeError,KeyError,AttributeError):raise ToolExecutionError('Music receipt invalid','music_invalid_receipt') from None
                return result
            finally:
                if process.returncode is None:process.kill();await process.wait()
                for task in (output,errors):
                    if not task.done():task.cancel()
                await asyncio.gather(output,errors,return_exceptions=True)
        try:result=await context.services['plugins'].track('music',work)
        except KnowledgeError as exc:raise ToolExecutionError('Music unavailable',exc.code) from exc
        return ObjectOutput(result=result)
