"""Authenticated knowledge management; explicit uploads or permission-checked paths."""

import asyncio
import json
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field

from app.api.tools import require_local_token
from app.knowledge.extraction import validate_filename
from app.knowledge.service import stamp
from app.knowledge.tool import IngestPath
from app.knowledge.types import KnowledgeError
from app.tools.base import ToolContext
from app.tools.executor import ToolExecutionError

async def protect_managed(request: Request) -> None:
    collection_id=request.path_params.get('collection_id') or request.query_params.get('collection_id')
    document_id=request.path_params.get('document_id')
    if document_id:collection_id=request.app.state.knowledge.document(document_id)['collection_id']
    if collection_id and request.app.state.knowledge.collection(collection_id).get('managed_project_id'):
        raise KnowledgeError('project_collection_managed',403)

router=APIRouter(prefix='/knowledge',dependencies=[Depends(require_local_token),Depends(protect_managed)])


class CollectionInput(BaseModel):
    model_config=ConfigDict(extra='forbid')
    name: str = Field(min_length=1,max_length=100)


class SearchInput(BaseModel):
    model_config=ConfigDict(extra='forbid')
    query: str = Field(min_length=1,max_length=2000)
    mode: str = Field(default='hybrid',pattern='^(semantic|keyword|hybrid)$')
    collection_ids: list[str] = Field(default_factory=list,max_length=20)
    document_ids: list[str] = Field(default_factory=list,max_length=20)
    top_k: int = Field(default=5,ge=1,le=20)
    neighbors: bool = True
    context_tokens: int | None = Field(default=None,ge=256,le=6000)


async def await_job(request: Request, operation):
    task=asyncio.create_task(operation)
    try:
        while not task.done():
            if await request.is_disconnected(): raise HTTPException(status_code=499,detail='Knowledge request disconnected')
            await asyncio.wait({task},timeout=.05)
        return await task
    finally:
        if not task.done():task.cancel()
        await asyncio.gather(task,return_exceptions=True)


@router.get('/collections')
async def collections(request: Request):
    with request.app.state.database.transaction() as conn:
        rows=conn.execute('SELECT * FROM knowledge_collections WHERE managed_project_id IS NULL ORDER BY name LIMIT 1000').fetchall()
    return {'collections':[dict(row) for row in rows]}


@router.post('/collections',status_code=201)
async def create_collection(body: CollectionInput, request: Request):
    if not body.name.strip():raise KnowledgeError('empty_collection_name')
    if request.app.state.policy.contains_secret(body.name):raise KnowledgeError('secret_metadata',403)
    identity=str(uuid4())
    with request.app.state.database.transaction() as conn:
        if conn.execute('SELECT count(*) FROM knowledge_collections').fetchone()[0]>=1000:raise KnowledgeError('collection_limit',409)
        conn.execute('INSERT INTO knowledge_collections(id,name,created_at) VALUES(?,?,?)',(identity,body.name.strip(),stamp()))
    return request.app.state.knowledge.collection(identity)


@router.put('/collections/{collection_id}')
async def rename_collection(collection_id: str,body: CollectionInput,request: Request):
    request.app.state.knowledge.collection(collection_id)
    if not body.name.strip() or request.app.state.policy.contains_secret(body.name):raise KnowledgeError('invalid_collection_name')
    with request.app.state.database.transaction() as conn:
        conn.execute('UPDATE knowledge_collections SET name=? WHERE id=?',(body.name.strip(),collection_id))
    return request.app.state.knowledge.collection(collection_id)


class TitleInput(BaseModel):
    model_config=ConfigDict(extra='forbid')
    title: str = Field(min_length=1,max_length=200)


@router.patch('/documents/{document_id}')
async def rename_document(document_id: str,body: TitleInput,request: Request):
    request.app.state.knowledge.document(document_id)
    if not body.title.strip() or request.app.state.policy.contains_secret(body.title):raise KnowledgeError('invalid_document_title')
    with request.app.state.database.transaction() as conn:
        conn.execute('UPDATE knowledge_documents SET title=?,updated_at=? WHERE id=?',(body.title.strip(),stamp(),document_id))
    return request.app.state.knowledge.document(document_id)


@router.delete('/collections/{collection_id}',status_code=204)
async def delete_collection(collection_id: str, request: Request):
    service=request.app.state.knowledge
    async with service.jobs:
        service.collection(collection_id)
        with service.database.transaction() as conn:conn.execute('DELETE FROM knowledge_collections WHERE id=?',(collection_id,))
        service.prune()


@router.get('/documents')
async def documents(request: Request, collection_id: str | None = None,
                    q: str = Query(default='',max_length=100),limit: int = Query(default=50,ge=1,le=100),
                    offset: int = Query(default=0,ge=0)):
    if collection_id:request.app.state.knowledge.collection(collection_id)
    with request.app.state.database.transaction() as conn:
        rows=conn.execute("SELECT * FROM knowledge_documents WHERE collection_id IN (SELECT id FROM knowledge_collections WHERE managed_project_id IS NULL) AND (? IS NULL OR collection_id=?) AND (instr(lower(title),lower(?))>0 OR instr(lower(filename),lower(?))>0) ORDER BY created_at,id LIMIT ? OFFSET ?",
                          (collection_id,collection_id,q,q,limit,offset)).fetchall()
    return {'documents':[{**dict(r),'metrics':json.loads(r['metrics'])} for r in rows]}


@router.post('/documents/from-path',status_code=201)
async def from_path(body: IngestPath,request: Request):
    # The caller supplies a path, never the LLM. Executor performs the same read authorization.
    validate_filename(body.path.replace('\\','/').rsplit('/',1)[-1])
    if request.app.state.policy.contains_secret(body.path):raise KnowledgeError('secret_metadata',403)
    try:
        invocation=await await_job(request,request.app.state.tool_executor.invoke('knowledge_ingest_document',body.model_dump(),
            ToolContext('explicit-knowledge-ingestion',request.app.state.tool_services)))
    except ToolExecutionError as exc:
        raise KnowledgeError('file_permission_denied' if exc.category=='permission_denied' else 'file_ingestion_failed',
                             403 if exc.category=='permission_denied' else 422) from exc
    return invocation.result['result']


async def upload(request: Request, filename: str, collection_id: str, ocr: bool, replace_id: str | None = None):
    validate_filename(filename)
    if request.headers.get('content-type','').split(';')[0]!='application/octet-stream':
        raise KnowledgeError('send_application_octet_stream',415)
    data=bytearray()
    try:
        async for part in request.stream():
            data.extend(part)
            if len(data)>request.app.state.knowledge.limits.max_bytes:raise KnowledgeError('file_limit',413)
        return await await_job(request,request.app.state.knowledge.ingest(collection_id,filename,bytes(data),ocr=ocr,replace_id=replace_id))
    finally:data.clear()


@router.post('/documents',status_code=201)
async def add_document(request: Request, collection_id: str,filename: str,ocr: bool = False):
    return await upload(request,filename,collection_id,ocr)


@router.put('/documents/{document_id}')
async def replace_document(document_id: str,request: Request,filename: str,ocr: bool = False):
    old=request.app.state.knowledge.document(document_id)
    return await upload(request,filename,old['collection_id'],ocr,document_id)


@router.get('/documents/{document_id}')
async def document(document_id: str,request: Request):
    return request.app.state.knowledge.document(document_id)


@router.post('/documents/{document_id}/reindex')
async def reindex(document_id: str,request: Request):
    service=request.app.state.knowledge;old=service.document(document_id)
    return await await_job(request,service.ingest(old['collection_id'],old['filename'],None,replace_id=document_id,reindex=True))


@router.delete('/documents/{document_id}',status_code=204)
async def delete_document(document_id: str,request: Request):
    await request.app.state.knowledge.delete_document(document_id)


@router.post('/search')
async def search(body: SearchInput,request: Request):
    service=request.app.state.knowledge
    async def operation():
        async def retrieve():
            return await service.search(body.query,mode=body.mode,collections=body.collection_ids,documents=body.document_ids,
                                        top_k=body.top_k,neighbors=body.neighbors,budget=body.context_tokens)
        if body.mode == 'keyword':return await retrieve()
        async with service.model_lock:return await retrieve()
    return await await_job(request,operation())


@router.get('/status')
async def status(request: Request):
    with request.app.state.database.transaction() as conn:
        counts={name:conn.execute('SELECT count(*) FROM '+table).fetchone()[0] for name,table in
                [('collections','knowledge_collections'),('documents','knowledge_documents'),('chunks','knowledge_chunks'),('embeddings','knowledge_embeddings')]}
        counts['vector_bytes']=conn.execute('SELECT coalesce(sum(length(vector)),0) FROM knowledge_embeddings').fetchone()[0]
        counts['database_allocated_bytes']=conn.execute('PRAGMA page_count').fetchone()[0]*conn.execute('PRAGMA page_size').fetchone()[0]
        models=[dict(row) for row in conn.execute('SELECT DISTINCT model_name,model_digest,dimension,model_key FROM knowledge_embeddings')]
    return {**counts,**(await request.app.state.knowledge.compatibility()),'models':models,'fts5':True,'original_files_retained':False,'encrypted_at_rest':False,
            'indexing_active':request.app.state.knowledge.jobs.locked(),'manual_acceptance':'pending'}
