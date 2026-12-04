"""Authenticated project records and explicit read capabilities."""
import json
from uuid import uuid4
from fastapi import APIRouter,Depends,Request,Query
from app.api.tools import require_local_token
from app.api.knowledge import await_job
from app.knowledge.service import stamp
from app.knowledge.types import KnowledgeError
from app.projects.contracts import ProjectCreate,ProjectUpdate,MemoryInput,TaskInput,MilestoneInput,SearchInput
from app.projects.github import repository
from app.tools.base import ToolContext
from app.tools.executor import ToolExecutionError

router=APIRouter(prefix='/projects',dependencies=[Depends(require_local_token)])

async def read_project(request: Request,identity: str,action: str,options: dict | None=None) -> dict:
    service=request.app.state.projects;project=service.get(identity)
    try:
        result=await request.app.state.tool_executor.invoke('project_read',{'path':project['root'],'project_id':identity,'action':action,'options':options or {}},
            ToolContext('explicit-project-read',request.app.state.tool_services))
    except ToolExecutionError as exc:
        status={'permission_denied':403,'project_path_denied':403,'project_archived':409,'github_not_configured':409,
                'github_authentication_failed':401,'github_rate_limit_or_forbidden':429,'github_backoff':429,
                'github_network_or_response_error':503,'git_unavailable':503,'git_revision_or_operation_unavailable':409}.get(exc.category,422)
        if exc.status_code in {400,401,403,404,409,422,429,502,503,504}:
            status=exc.status_code
        elif exc.category=='timeout':status=504
        raise KnowledgeError(exc.category,status) from exc
    return result.result['result']

@router.get('')
async def listing(request: Request):
    with request.app.state.database.transaction() as c:ids=[r[0] for r in c.execute('SELECT id FROM projects ORDER BY created_at LIMIT 100')]
    return {'projects':[request.app.state.projects.get(i,authorize=False) for i in ids]}

@router.post('',status_code=201)
async def create(body: ProjectCreate,request: Request):
    try:result=await request.app.state.tool_executor.invoke('project_register',{'path':body.root,'data':body.model_dump()},ToolContext('explicit-project-registration',request.app.state.tool_services))
    except ToolExecutionError as exc:raise KnowledgeError('project_registration_denied',403) from exc
    return result.result['result']

@router.get('/{identity}')
async def get(identity: str,request: Request):return request.app.state.projects.get(identity)

@router.patch('/{identity}')
async def update(identity: str,body: ProjectUpdate,request: Request):
    service=request.app.state.projects;service.get(identity);data=body.model_dump(exclude_unset=True)
    if any(v is None for k,v in data.items() if k!='github_repo'):raise KnowledgeError('null_project_field')
    repository(data.get('github_repo'));service.clean(data)
    data={k:json.dumps(v) if k in {'stack','goals','settings'} else v for k,v in data.items()};data['updated_at']=stamp()
    with service.database.transaction() as c:
        c.execute('UPDATE projects SET '+','.join(k+'=?' for k in data)+' WHERE id=?',(*data.values(),identity))
        if 'github_repo' in data:c.execute('DELETE FROM project_online_cache WHERE project_id=?',(identity,))
    return service.get(identity)

@router.delete('/{identity}',status_code=204)
async def remove(identity: str,request: Request):
    service=request.app.state.projects
    async with service.jobs,service.knowledge.jobs:
        project=service.get(identity,authorize=False)
        with service.database.transaction() as c:
            c.execute('DELETE FROM projects WHERE id=?',(identity,))
            if project['collection_id']:c.execute('DELETE FROM knowledge_collections WHERE id=?',(project['collection_id'],))
        service.knowledge.prune()

@router.post('/{identity}/index')
async def index(identity: str,request: Request):return await await_job(request,read_project(request,identity,'index'))

@router.get('/{identity}/status')
async def status(identity: str,request: Request):return await await_job(request,read_project(request,identity,'status'))

@router.post('/{identity}/search')
async def search(identity: str,body: SearchInput,request: Request):return await await_job(request,read_project(request,identity,'search',body.model_dump()))

@router.get('/{identity}/git/{operation}')
async def git(identity: str,operation: str,request: Request,rev: str='HEAD',base: str | None=None):
    return await await_job(request,read_project(request,identity,'git',{'operation':operation,'rev':rev,'base':base}))

@router.get('/{identity}/github/{resource}')
async def github(identity: str,resource: str,request: Request,page: int=Query(default=1,ge=1,le=3)):
    return await await_job(request,read_project(request,identity,'github',{'resource':resource,'page':page}))

@router.get('/{identity}/symbols')
async def symbols(identity: str,request: Request,name: str | None=None,path: str | None=None):
    service=request.app.state.projects;service.get(identity)
    with service.database.transaction() as c:rows=c.execute('SELECT * FROM project_symbols WHERE project_id=? AND (? IS NULL OR name=?) AND (? IS NULL OR path=?) LIMIT 200',(identity,name,name,path,path)).fetchall()
    return {'symbols':[dict(r) for r in rows],'match':'exact_qualified_name'}

@router.get('/{identity}/summary')
async def summary(identity: str,request: Request):
    result=await read_project(request,identity,'status')
    with request.app.state.database.transaction() as c:
        result['task_counts_by_owner_status']={r[0]:r[1] for r in c.execute('SELECT status,count(*) FROM project_tasks WHERE project_id=? GROUP BY status',(identity,))}
        result['milestones']=[dict(r) for r in c.execute('SELECT * FROM project_milestones WHERE project_id=? LIMIT 100',(identity,))]
    result['completion_percentage']=None
    return result

@router.get('/{identity}/relationships')
async def relationships(identity: str,request: Request):
    service=request.app.state.projects;service.get(identity)
    with service.database.transaction() as c:rows=c.execute('SELECT * FROM project_edges WHERE project_id=? LIMIT 500',(identity,)).fetchall()
    return {'relationships':[dict(r) for r in rows],'scope':'syntactic_contains_and_imports; not a call graph'}

TABLES={'memories':('project_memories',MemoryInput),'tasks':('project_tasks',TaskInput),'milestones':('project_milestones',MilestoneInput)}

def records(request: Request,identity: str,resource: str,record_id: str | None=None) -> list[dict]:
    service=request.app.state.projects;service.get(identity)
    if resource not in TABLES:raise KnowledgeError('project_resource_not_found',404)
    with service.database.transaction() as c:rows=c.execute('SELECT * FROM '+TABLES[resource][0]+' WHERE project_id=? AND (? IS NULL OR id=?) ORDER BY created_at LIMIT 1000',(identity,record_id,record_id)).fetchall()
    result=[dict(r) for r in rows]
    for r in result:
        for k in {'dependencies','related'}&r.keys():r[k]=json.loads(r[k])
    if record_id and not result:raise KnowledgeError('project_record_not_found',404)
    return result

@router.get('/{identity}/{resource}')
async def list_records(identity: str,resource: str,request: Request,status: str | None=None):
    rows=records(request,identity,resource)
    return {resource:[r for r in rows if status is None or r.get('status')==status]}

async def save_record(identity: str,resource: str,request: Request,record_id: str | None=None):
    from pydantic import ValidationError
    if resource not in TABLES:raise KnowledgeError('project_resource_not_found',404)
    service=request.app.state.projects;service.get(identity)
    try:data=TABLES[resource][1].model_validate(await request.json()).model_dump(mode='json')
    except (ValidationError,ValueError):raise KnowledgeError('invalid_project_record')
    service.clean(data)
    if record_id:records(request,identity,resource,record_id)
    rid=record_id or str(uuid4())
    with service.database.transaction() as c:
        if resource=='tasks':
            graph={r['id']:json.loads(r['dependencies']) for r in c.execute('SELECT id,dependencies FROM project_tasks WHERE project_id=?',(identity,))}
            graph[rid]=data['dependencies']
            if any(d not in graph for d in data['dependencies']):raise KnowledgeError('task_dependency_scope')
            remaining={k:set(v) for k,v in graph.items()}
            while remaining:
                ready={k for k,v in remaining.items() if not v}
                if not ready:raise KnowledgeError('task_dependency_cycle')
                remaining={k:v-ready for k,v in remaining.items() if k not in ready}
        if not record_id and c.execute('SELECT count(*) FROM '+TABLES[resource][0]+' WHERE project_id=?',(identity,)).fetchone()[0]>=1000:raise KnowledgeError('project_record_limit')
        for key in {'dependencies','related'}&data.keys():data[key]=json.dumps(data[key])
        if record_id:
            data['updated_at']=stamp();c.execute('UPDATE '+TABLES[resource][0]+' SET '+','.join(k+'=?' for k in data)+' WHERE id=? AND project_id=?',(*data.values(),rid,identity))
        else:
            data={'id':rid,'project_id':identity,**data,'created_at':stamp(),'updated_at':stamp()}
            c.execute('INSERT INTO '+TABLES[resource][0]+'('+','.join(data)+') VALUES('+','.join('?' for _ in data)+')',tuple(data.values()))
    return records(request,identity,resource,rid)[0]

@router.post('/{identity}/{resource}',status_code=201)
async def add_record(identity: str,resource: str,request: Request):return await save_record(identity,resource,request)

@router.put('/{identity}/{resource}/{record_id}')
async def edit_record(identity: str,resource: str,record_id: str,request: Request):return await save_record(identity,resource,request,record_id)

@router.delete('/{identity}/{resource}/{record_id}',status_code=204)
async def delete_record(identity: str,resource: str,record_id: str,request: Request):
    records(request,identity,resource,record_id)
    with request.app.state.database.transaction() as c:
        if resource=='tasks' and any(record_id in json.loads(r[0]) for r in c.execute('SELECT dependencies FROM project_tasks WHERE project_id=?',(identity,))):raise KnowledgeError('task_has_dependents',409)
        c.execute('DELETE FROM '+TABLES[resource][0]+' WHERE id=? AND project_id=?',(record_id,identity))
