"""Private shortcut definitions; execution remains in ToolExecutor and desktop approvals."""
from uuid import UUID
import sqlite3
from app.knowledge.types import KnowledgeError
from fastapi import APIRouter,Depends,Request
from pydantic import BaseModel,ConfigDict,Field
from app.api.tools import require_local_token
from app.personal.shortcuts import Shortcuts
router=APIRouter(prefix='/desktop/shortcuts',dependencies=[Depends(require_local_token)])
class ShortcutInput(BaseModel):
    model_config=ConfigDict(extra='forbid',str_strip_whitespace=True)
    name: str=Field(min_length=1,max_length=80)
    description: str=Field(default="",max_length=240)
    tool_id: str=Field(min_length=1,max_length=80)
    arguments: dict=Field(default_factory=dict)
    triggers: list[str]=Field(default_factory=list,max_length=8)
    binding: str | None=Field(default=None,max_length=40)
    enabled: bool=Field(default=True,strict=True)
    revision: int | None=Field(default=None,ge=1,strict=True)
class Delete(BaseModel):
    model_config=ConfigDict(extra='forbid')
    revision: int=Field(ge=1,strict=True)
    confirmed: bool=Field(strict=True)

def service(request):
    state=request.app.state
    return Shortcuts(state.database,state.tool_registry,state.policy)
@router.get('')
async def listing(request: Request):return {'shortcuts':service(request).listing()}
@router.get('/history')
async def history(request: Request):
    return {'runs':service(request).history()}

@router.post('')
async def create(body: ShortcutInput,request: Request):
    if body.revision is not None:
        raise KnowledgeError('shortcut_revision_invalid',422)
    try:return service(request).save(body)
    except sqlite3.IntegrityError:raise KnowledgeError('shortcut_name_or_key_conflict',409) from None
@router.put('/{identity}')
async def update(identity: UUID,body: ShortcutInput,request: Request):
    if body.revision is None:
        raise KnowledgeError('shortcut_revision_required',422)
    try:return service(request).save(body,str(identity))
    except sqlite3.IntegrityError:raise KnowledgeError('shortcut_name_or_key_conflict',409) from None
@router.post('/{identity}/delete')
async def delete(identity: UUID,body: Delete,request: Request):
    if not body.confirmed:
        raise KnowledgeError('shortcut_confirmation_required',403)
    service(request).delete(str(identity),body.revision)
    return {'deleted':True}
