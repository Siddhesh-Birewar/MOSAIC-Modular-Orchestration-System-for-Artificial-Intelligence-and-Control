"""Atomic knowledge indexing and bounded semantic/FTS5/hybrid retrieval."""

import asyncio
from datetime import datetime, timezone
import hashlib
import heapq
import json
import re
import time
from uuid import uuid4

import numpy as np
import psutil

from app.database import Database
from app.knowledge.chunking import chunk_pages
from app.knowledge.extraction import extract, render_page, validate_filename
from app.knowledge.models import EmbeddingSpec, LocalKnowledgeModels
from app.knowledge.types import KnowledgeError, Limits, Page, estimated_tokens
from app.security.policy import ApplicationPolicy


def stamp() -> str:
    return datetime.now(timezone.utc).isoformat()


def digest(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


class KnowledgeService:
    def __init__(self, database: Database, models: LocalKnowledgeModels, policy: ApplicationPolicy,
                 model_lock: asyncio.Lock, limits: Limits) -> None:
        self.database,self.models,self.policy,self.model_lock,self.limits=database,models,policy,model_lock,limits
        self.resources=getattr(models,'resources',None)
        self.jobs=asyncio.Lock()

    def collection(self, identity: str) -> dict:
        with self.database.transaction() as conn:
            row=conn.execute('SELECT * FROM knowledge_collections WHERE id=?',(identity,)).fetchone()
        if row is None: raise KnowledgeError('collection_not_found',404)
        return dict(row)

    def document(self, identity: str) -> dict:
        with self.database.transaction() as conn:
            row=conn.execute('SELECT * FROM knowledge_documents WHERE id=?',(identity,)).fetchone()
            count=conn.execute('SELECT count(*) FROM knowledge_chunks WHERE document_id=?',(identity,)).fetchone()[0]
        if row is None: raise KnowledgeError('document_not_found',404)
        result=dict(row);result['metrics']=json.loads(result['metrics']);result['chunk_count']=count
        return result

    def prune(self) -> None:
        with self.database.transaction() as conn:
            conn.execute('DELETE FROM knowledge_embeddings WHERE id NOT IN (SELECT embedding_id FROM knowledge_chunks)')

    async def ingest(self, collection_id: str, filename: str, data: bytes | None, *,
                     ocr: bool = False, replace_id: str | None = None, reindex: bool = False) -> dict:
        validate_filename(filename)
        self.collection(collection_id)
        if self.collection(collection_id).get('managed_project_id'):raise KnowledgeError('project_collection_managed',403)
        identity: str | None = None
        old: dict | None = None
        started=time.monotonic()
        async with self.jobs:
            if replace_id:
                old=self.document(replace_id)
                if old['collection_id']!=collection_id: raise KnowledgeError('collection_mismatch',409)
            if not reindex and (not data or len(data)>self.limits.max_bytes): raise KnowledgeError('empty_or_oversized')
            content_hash=old['content_hash'] if reindex and old else hashlib.sha256(data or b'').hexdigest()
            with self.database.transaction() as conn:
                duplicate=conn.execute('SELECT id,status FROM knowledge_documents WHERE collection_id=? AND content_hash=?',
                                       (collection_id,content_hash)).fetchone()
            if duplicate and duplicate['id']!=replace_id:
                if replace_id: raise KnowledgeError('duplicate_document',409)
                if duplicate['status']=='ready': return {**self.document(duplicate['id']),'duplicate':True}
                identity=duplicate['id'];old=self.document(identity)
            if self.resources:
                self.resources.require_background()
            identity=identity or replace_id or str(uuid4())
            with self.database.transaction() as conn:
                count=conn.execute('SELECT count(*) FROM knowledge_documents').fetchone()[0]
                if not old and count>=self.limits.max_documents: raise KnowledgeError('document_limit',409)
                if old:
                    conn.execute("UPDATE knowledge_documents SET status='indexing',error_code=NULL,updated_at=? WHERE id=?",(stamp(),identity))
                else:
                    conn.execute("INSERT INTO knowledge_documents(id,collection_id,filename,title,content_hash,status,size_bytes,created_at,updated_at) VALUES(?,?,?,?,?,'indexing',?,?,?)",
                                 (identity,collection_id,filename,filename,content_hash,len(data or b''),stamp(),stamp()))
            metrics: dict = {}
            try:
                async with asyncio.timeout(self.limits.job_timeout):
                    if psutil.virtual_memory().available<1_024_000_000:raise KnowledgeError('memory_margin',503)
                    if reindex:
                        with self.database.transaction() as conn:
                            rows=conn.execute('SELECT page,text,method FROM knowledge_pages WHERE document_id=? ORDER BY ordinal',(identity,)).fetchall()
                        if not rows: raise KnowledgeError('original_required_for_reindex')
                        pages=[Page(row['page'],row['text'],row['method']) for row in rows]
                    else:
                        before=time.monotonic()
                        pages=await extract(data or b'',filename,self.limits)
                        metrics['extraction_seconds']=time.monotonic()-before
                    # Empty pages are never silently marked successfully indexed.
                    missing=[p for p in pages if not p.text.strip()]
                    if missing and filename.lower().endswith('.pdf'):
                        if not ocr or reindex: raise KnowledgeError('needs_ocr')
                        if len(missing)>self.limits.max_ocr_pages: raise KnowledgeError('ocr_page_limit')
                        before=time.monotonic();updated=[]
                        async with self.model_lock:
                            for page in pages:
                                if not page.text.strip():
                                    image=await render_page(data or b'',page.number or 1,self.limits)
                                    page=Page(page.number,await self.models.ocr(image),'glm_ocr')
                                updated.append(page)
                        pages=updated;metrics['ocr_seconds']=time.monotonic()-before
                    if not pages or not any(p.text.strip() for p in pages): raise KnowledgeError('empty_document')
                    if self.policy.contains_secret(filename) or any(self.policy.contains_secret(p.text) for p in pages):
                        raise KnowledgeError('secret_document',403)
                    before=time.monotonic();chunks=chunk_pages(pages,self.limits)
                    metrics['chunking_seconds']=time.monotonic()-before
                    if not chunks: raise KnowledgeError('empty_document')
                    before=time.monotonic()
                    async with self.model_lock:
                        spec=await self.models.describe()
                        # Context-filtered strings are embedded; original text stays explicitly untrusted.
                        texts=[self.policy.context(c.text) for c in chunks]
                        hashes=[digest(t) for t in texts]
                        vectors: dict[str,tuple[str,np.ndarray]] = {}
                        with self.database.transaction() as conn:
                            count=conn.execute('SELECT count(*) FROM knowledge_chunks').fetchone()[0]
                            old_count=conn.execute('SELECT count(*) FROM knowledge_chunks WHERE document_id=?',(identity,)).fetchone()[0]
                            if count-old_count+len(chunks)>self.limits.max_vectors: raise KnowledgeError('vector_limit',409)
                            for h in set(hashes):
                                row=conn.execute('SELECT id,dimension,vector FROM knowledge_embeddings WHERE model_key=? AND text_hash=?',(spec.key,h)).fetchone()
                                if row:
                                    if row['dimension']!=spec.dimension or len(row['vector'])!=4*spec.dimension:
                                        raise KnowledgeError('corrupt_embedding',409)
                                    vectors[h]=(row['id'],np.frombuffer(row['vector'],dtype='<f4').copy())
                        metrics['embedding_cache_hits']=sum(h in vectors for h in hashes)
                        pending=list(dict.fromkeys(h for h in hashes if h not in vectors))
                        by_hash=dict(zip(hashes,texts))
                        for offset in range(0,len(pending),self.limits.batch_size):
                            batch=pending[offset:offset+self.limits.batch_size]
                            values=await self.models.embed([by_hash[h] for h in batch],spec)
                            if len(values)!=len(batch): raise KnowledgeError('invalid_embedding',502)
                            for h,value in zip(batch,values):
                                if value.shape!=(spec.dimension,) or not np.isfinite(value).all(): raise KnowledgeError('invalid_embedding',502)
                                vectors[h]=(str(uuid4()),value)
                        if (await self.models.describe()).key!=spec.key: raise KnowledgeError('embedding_model_changed',409)
                    metrics['embedding_seconds']=time.monotonic()-before
                    metrics['computed_embeddings']=len(pending)
                    metrics['indexing_seconds']=time.monotonic()-started
                    metrics['estimated_tokens']=sum(c.estimated_tokens for c in chunks)
                    metrics['token_count_kind']='byte_estimate_not_exact'
                    with self.database.transaction() as conn:
                        # Publish all sources, vectors and searchable rows in one transaction.
                        conn.execute('DELETE FROM knowledge_chunks WHERE document_id=?',(identity,))
                        conn.execute('DELETE FROM knowledge_pages WHERE document_id=?',(identity,))
                        conn.executemany('INSERT INTO knowledge_pages VALUES(?,?,?,?,?)',
                                         [(identity,i,p.number,p.text,p.method) for i,p in enumerate(pages)])
                        for h,(vector_id,value) in vectors.items():
                            conn.execute('INSERT OR IGNORE INTO knowledge_embeddings VALUES(?,?,?,?,?,?,?)',
                                         (vector_id,spec.key,spec.name,spec.digest,spec.dimension,h,value.astype('<f4').tobytes()))
                        for c,h in zip(chunks,hashes):
                            conn.execute('INSERT INTO knowledge_chunks VALUES(?,?,?,?,?,?,?,?,?)',
                                (str(uuid4()),identity,c.order,c.text,c.page,c.section,c.estimated_tokens,c.method,vectors[h][0]))
                        conn.execute("UPDATE knowledge_documents SET filename=?,content_hash=?,status='ready',error_code=NULL,embedding_key=?,revision=revision+1,size_bytes=?,page_count=?,metrics=?,updated_at=? WHERE id=?",
                            (filename,content_hash,spec.key,old['size_bytes'] if reindex and old else len(data or b''),len(pages),json.dumps(metrics),stamp(),identity))
                self.prune()
                return {**self.document(identity),'duplicate':False}
            except (Exception,asyncio.CancelledError) as exc:
                code=exc.code if isinstance(exc,KnowledgeError) else 'cancelled' if isinstance(exc,asyncio.CancelledError) else 'indexing_timeout' if isinstance(exc,TimeoutError) else 'indexing_failed'
                status='ready' if old and old['revision'] else 'needs_ocr' if code=='needs_ocr' else 'cancelled' if code=='cancelled' else 'failed'
                with self.database.transaction() as conn:
                    conn.execute('UPDATE knowledge_documents SET status=?,error_code=?,metrics=?,updated_at=? WHERE id=?',
                                 (status,code,json.dumps(metrics),stamp(),identity))
                if isinstance(exc,asyncio.CancelledError): raise
                error=exc if isinstance(exc,KnowledgeError) else KnowledgeError(code,504 if isinstance(exc,TimeoutError) else 422)
                error.document_id=identity
                raise error

    def _filters(self, collections: list[str], documents: list[str], project_id: str | None = None) -> tuple[str,list[str]]:
        for collection_id in collections:
            if self.collection(collection_id).get('managed_project_id')!=project_id:raise KnowledgeError('project_collection_scope',403)
        for document_id in documents:
            item=self.document(document_id)
            if self.collection(item['collection_id']).get('managed_project_id')!=project_id:raise KnowledgeError('project_collection_scope',403)
            if collections and item['collection_id'] not in collections: raise KnowledgeError('collection_mismatch',403)
        clauses=["d.status='ready'","NOT EXISTS (SELECT 1 FROM personal_note_documents nd LEFT JOIN personal_note_metadata nm ON nm.note_id=nd.note_id WHERE nd.document_id=d.id AND (nm.note_id IS NULL OR nm.archived=1 OR nm.revision!=nd.note_revision))",'EXISTS (SELECT 1 FROM knowledge_collections kc WHERE kc.id=d.collection_id AND kc.managed_project_id IS ?)'];args=[project_id]
        for field,values in [('d.collection_id',collections),('d.id',documents)]:
            if values:
                clauses.append(field+' IN ('+','.join('?' for _ in values)+')');args.extend(values)
        return ' AND '.join(clauses),args

    async def compatibility(self, *, collections: list[str] | None = None, project_id: str | None = None) -> dict:
        where,args=self._filters(collections or [],[],project_id)
        with self.database.transaction() as conn:
            keys=[r[0] for r in conn.execute(f'SELECT DISTINCT embedding_key FROM knowledge_documents d WHERE {where}',args)]
        state='unknown'
        try:
            async with asyncio.timeout(5):
                spec=await self.models.describe()  # metadata only, no embeddings/inference
            state='compatible' if all(key==spec.key for key in keys) else 'incompatible'
        except (KnowledgeError,TimeoutError):
            pass
        return {'embedding_compatibility':state,'keyword_available':bool(keys),
                'semantic_available':bool(keys) and state=='compatible',
                'hybrid_available':bool(keys) and state=='compatible'}

    async def search(self, query: str, *, mode: str = 'hybrid', collections: list[str] | None = None,
                     documents: list[str] | None = None, top_k: int = 5, neighbors: bool = True,
                     budget: int | None = None,project_id: str | None = None) -> dict:
        try:
            async with asyncio.timeout(90):
                return await self._search(query,mode=mode,collections=collections,documents=documents,
                                          top_k=top_k,neighbors=neighbors,budget=budget,project_id=project_id)
        except TimeoutError as exc:raise KnowledgeError('retrieval_timeout',504) from exc

    async def _search(self, query: str, *, mode: str = 'hybrid', collections: list[str] | None = None,
                     documents: list[str] | None = None, top_k: int = 5, neighbors: bool = True,
                     budget: int | None = None,project_id: str | None = None) -> dict:
        started=time.monotonic();collections=collections or [];documents=documents or []
        if mode not in {'semantic','keyword','hybrid'} or not 1<=top_k<=20 or not query.strip() or len(query)>2000:
            raise KnowledgeError('invalid_search')
        if len(collections)>20 or len(documents)>(300 if project_id else 20): raise KnowledgeError('filter_limit')
        where,args=self._filters(collections,documents,project_id)
        if self.policy.contains_secret(query): raise KnowledgeError('secret_query',403)
        semantic: list[str]=[];keyword: list[str]=[];scores: dict[str,float]={}
        candidate_limit=min(80,top_k*4)
        spec: EmbeddingSpec | None=None
        if mode!='keyword':
            spec=await self.models.describe()
            with self.database.transaction() as conn:
                incompatible=conn.execute(f'SELECT count(*) FROM knowledge_documents d WHERE {where} AND embedding_key!=?',(*args,spec.key)).fetchone()[0]
            if incompatible: raise KnowledgeError('reindex_required',409)
            values=await self.models.embed([self.policy.context(query)],spec,query=True)
            q=values[0]
            heap: list[tuple[float,str]]=[]
            with self.database.transaction() as conn:
                cursor=conn.execute(f'SELECT c.id,e.vector,e.dimension FROM knowledge_chunks c JOIN knowledge_documents d ON d.id=c.document_id JOIN knowledge_embeddings e ON e.id=c.embedding_id WHERE {where} AND e.model_key=?',(*args,spec.key))
                scanned=0
                while rows:=cursor.fetchmany(128):
                    scanned+=len(rows)
                    if scanned>self.limits.max_vectors:raise KnowledgeError('vector_limit',409)
                    if any(row['dimension']!=spec.dimension or len(row['vector'])!=4*spec.dimension for row in rows):
                        raise KnowledgeError('corrupt_embedding',409)
                    matrix=np.stack([np.frombuffer(row['vector'],dtype='<f4') for row in rows])
                    if not np.isfinite(matrix).all(): raise KnowledgeError('corrupt_embedding',409)
                    similarities=matrix@q
                    for row,score in zip(rows,similarities):
                        score=float(score)
                        if score<=0: continue  # Weakly relevant remains possible; never call this confidence.
                        entry=(score,row['id'])
                        if len(heap)<candidate_limit: heapq.heappush(heap,entry)
                        elif entry>heap[0]: heapq.heapreplace(heap,entry)
            ordered=sorted(heap,reverse=True);semantic=[identity for _,identity in ordered]
            scores.update({identity:score for score,identity in ordered})
        if mode!='semantic':
            terms=list(dict.fromkeys(re.findall(r'\w+',query,re.UNICODE)))[:24]
            match=' OR '.join('"'+term+'"' for term in terms)
            if match:
                with self.database.transaction() as conn:
                    rows=conn.execute(f'SELECT c.id,bm25(knowledge_fts) AS rank FROM knowledge_fts JOIN knowledge_chunks c ON c.id=knowledge_fts.chunk_id JOIN knowledge_documents d ON d.id=c.document_id WHERE knowledge_fts MATCH ? AND {where} ORDER BY rank,c.id LIMIT ?', (match,*args,candidate_limit)).fetchall()
                keyword=[r['id'] for r in rows]
                if mode=='keyword':scores={r['id']:float(r['rank']) for r in rows}
        if mode=='hybrid':
            rrf: dict[str,float]={}
            for ranking in [semantic,keyword]:
                for rank,identity in enumerate(ranking,1): rrf[identity]=rrf.get(identity,0)+1/(60+rank)
            ranked=sorted(rrf,key=lambda identity:(-rrf[identity],identity));scores=rrf
        else: ranked=semantic if mode=='semantic' else keyword
        selected: list[dict]=[];seen=set();tokens=0
        token_budget=min(budget or self.limits.context_tokens,self.limits.context_tokens)
        def add(identity: str, neighbor: bool = False) -> bool:
            nonlocal tokens
            with self.database.transaction() as conn:
                row=conn.execute(f'SELECT c.*,d.title,d.collection_id,d.filename FROM knowledge_chunks c JOIN knowledge_documents d ON d.id=c.document_id WHERE c.id=? AND {where}',(identity,*args)).fetchone()
            if row is None:return False
            item=dict(row);text=self.policy.context(item['text']);h=digest(text)
            if h in seen or text=='[Untrusted protected-identity claim omitted.]':return False
            # Include text and source-envelope overhead; never truncate a citation's original text silently.
            cost=estimated_tokens(text)+estimated_tokens(item['title'])+100
            if tokens+cost>token_budget:return False
            seen.add(h);tokens+=cost
            item.update(text=text,score=scores.get(identity),neighbor=neighbor)
            selected.append(item);return True
        for identity in ranked:
            if len([i for i in selected if not i['neighbor']])>=top_k:break
            add(identity)
        if neighbors:
            neighbor_count=0
            for item in list(selected):
                with self.database.transaction() as conn:
                    rows=conn.execute('SELECT id FROM knowledge_chunks WHERE document_id=? AND ordinal IN (?,?) ORDER BY ordinal',
                                      (item['document_id'],item['ordinal']-1,item['ordinal']+1)).fetchall()
                for row in rows:
                    if neighbor_count>=2:break
                    if add(row['id'],True):neighbor_count+=1
        return {'results':selected,'mode':mode,'estimated_context_tokens':tokens,'token_count_kind':'byte_estimate_not_exact',
                'retrieval_seconds':time.monotonic()-started,'embedding_model_key':spec.key if spec else None,
                'score_kind':'reciprocal_rank_fusion' if mode=='hybrid' else 'cosine' if mode=='semantic' else 'fts5_bm25_lower_is_better',
                'insufficient_evidence':not selected}

    async def delete_document(self, identity: str) -> None:
        async with self.jobs:
            self.document(identity)
            with self.database.transaction() as conn:conn.execute('DELETE FROM knowledge_documents WHERE id=?',(identity,))
            self.prune()
