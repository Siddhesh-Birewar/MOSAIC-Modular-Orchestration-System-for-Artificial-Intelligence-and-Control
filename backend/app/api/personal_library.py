"""Authenticated dashboard-ready personal library/tasks; no implicit inference or actions."""
from datetime import datetime,timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter,Depends,Query,Request,Header,Response as HeaderResponse
from fastapi.responses import Response
from pydantic import Field

from app.api.tools import require_local_token
from app.api.voice import _connected
from app.knowledge.types import KnowledgeError
from app.personal.contracts import Input,Note,NoteUpdate,CaptureImport,Revision,Decision,Task,TaskUpdate

async def private_response(response: HeaderResponse) -> None:
    response.headers['Cache-Control']='no-store'

router=APIRouter(dependencies=[Depends(require_local_token),Depends(private_response)])

class Search(Input):
    query: str=Field(min_length=1,max_length=2000)
    mode: Literal['keyword','semantic','hybrid']='keyword'
    subject_id: UUID | None=None
    tag: str | None=Field(default=None,max_length=40)
    top_k: int=Field(default=5,ge=1,le=20)

class Archive(Revision):
    archived: bool=Field(strict=True)


def instant(value: datetime | None):
    if value is None:return None
    if value.tzinfo is None or value.utcoffset() is None:raise KnowledgeError('timezone_offset_required',422)
    return value.astimezone(timezone.utc)


@router.post('/library/notes',status_code=201)
async def create(body: Note,request: Request,x_mosaic_note_request: UUID | None=Header(default=None)):
    from app.personal.library import fingerprint
    return request.app.state.library.create(body,
        import_key='manual:'+str(x_mosaic_note_request) if x_mosaic_note_request else None,
        import_hash=fingerprint(body.model_dump(mode='json')) if x_mosaic_note_request else None)

@router.post('/library/capture-imports',status_code=201)
async def import_capture(body: CaptureImport,request: Request):return request.app.state.library.import_capture(body)

@router.get('/library/notes')
async def listing(request: Request,q: str=Query(default='',max_length=2000),subject_id: UUID | None=None,
                  tag: str | None=Query(default=None,max_length=40),archived: bool=False,
                  created_after: datetime | None=None,created_before: datetime | None=None,
                  limit: int=Query(default=50,ge=1,le=100),offset: int=Query(default=0,ge=0)):
    return {'notes':request.app.state.library.candidates(q=q,subject_id=str(subject_id) if subject_id else None,tag=tag,
        archived=archived,created_after=instant(created_after).isoformat() if created_after else None,
        created_before=instant(created_before).isoformat() if created_before else None,limit=limit,offset=offset)}

@router.post('/library/notes/search')
async def search(body: Search,request: Request):
    library=request.app.state.library
    if body.mode=='keyword':return {'mode':'keyword','results':library.candidates(q=body.query,subject_id=str(body.subject_id) if body.subject_id else None,tag=body.tag,limit=body.top_k)}
    return await _connected(request,library.semantic(body.query,mode=body.mode,subject_id=str(body.subject_id) if body.subject_id else None,tag=body.tag,top_k=body.top_k))

@router.get('/library/notes/{identity}')
async def get(identity: UUID,request: Request):return request.app.state.library.get(str(identity))

@router.put('/library/notes/{identity}')
async def update(identity: UUID,body: NoteUpdate,request: Request):return request.app.state.library.update(str(identity),body,body.revision)

@router.put('/library/notes/{identity}/archive')
async def archive(identity: UUID,body: Archive,request: Request):
    library=request.app.state.library;row=library.get(str(identity))
    note=Note.model_validate({k:row[k] for k in ('title','content','category','subject_id','tags','archived')})
    return library.update(str(identity),note.model_copy(update={'archived':body.archived}),body.revision)

@router.get('/library/notes/{identity}/revisions')
async def revisions(identity: UUID,request: Request):return {'revisions':request.app.state.library.history(str(identity))}

@router.get('/library/notes/{identity}/export')
async def export(identity: UUID,request: Request):
    return Response(request.app.state.library.export(str(identity)),media_type='text/markdown',
        headers={'Cache-Control':'no-store','Content-Disposition':'attachment; filename="mosaic-note.md"'})

@router.post('/library/notes/{identity}/semantic-index')
async def index(identity: UUID,body: Revision,request: Request):
    return await _connected(request,request.app.state.library.index(str(identity),body.revision))

@router.post('/productivity/tasks',status_code=201)
async def create_task(body: Task,request: Request):return request.app.state.tasks.create(body)

@router.get('/productivity/tasks')
async def tasks(request: Request,state: Literal['proposed','open','completed','cancelled','rejected'] | None=None,
    priority: Literal['low','normal','high'] | None=None,note_id: UUID | None=None,due_before: datetime | None=None,
    limit: int=Query(default=50,ge=1,le=100),offset: int=Query(default=0,ge=0)):
    return {'tasks':request.app.state.tasks.listing(state=state,priority=priority,note_id=str(note_id) if note_id else None,
        due_before=instant(due_before).timestamp() if due_before else None,limit=limit,offset=offset)}

@router.get('/productivity/tasks/{identity}')
async def task(identity: UUID,request: Request):return request.app.state.tasks.get(str(identity))

@router.put('/productivity/tasks/{identity}')
async def update_task(identity: UUID,body: TaskUpdate,request: Request):return await request.app.state.tasks.update(str(identity),body)

@router.post('/productivity/tasks/{identity}/approve')
async def approve(identity: UUID,body: Decision,request: Request):return await request.app.state.tasks.approve(str(identity),body.revision,body.approved)

@router.post('/productivity/tasks/{identity}/complete')
async def complete(identity: UUID,body: Revision,request: Request):return await request.app.state.tasks.transition(str(identity),body.revision,'completed')

@router.post('/productivity/tasks/{identity}/cancel')
async def cancel(identity: UUID,body: Revision,request: Request):return await request.app.state.tasks.transition(str(identity),body.revision,'cancelled')
