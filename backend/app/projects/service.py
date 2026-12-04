"""Project registry, atomic code generations and isolated context over Phase 7 vectors."""
import asyncio
import hashlib
import json
import os
import time
import psutil
from uuid import uuid4
from app.knowledge.extraction import _child
from app.knowledge.models import vector
from app.knowledge.rag import Evidence
from app.knowledge.service import stamp,digest
from app.knowledge.types import KnowledgeError,estimated_tokens
from app.projects.files import discover,open_root
from app.projects.git import GitReader
from app.projects.github import GitHubProvider,repository

JSON_FIELDS={'stack','goals','settings','metrics'}

class Projects:
    def __init__(self,knowledge,access,github_enabled: bool=False,github_token: str='') -> None:
        self.knowledge,self.database,self.policy,self.access=knowledge,knowledge.database,knowledge.policy,access
        self.git=GitReader(access);self.github=GitHubProvider(self.database,self.policy,github_enabled,github_token)
        self.jobs=asyncio.Lock()

    def get(self,identity: str,*,authorize: bool=True) -> dict:
        with self.database.transaction() as conn:row=conn.execute('SELECT * FROM projects WHERE id=?',(identity,)).fetchone()
        if row is None:raise KnowledgeError('project_not_found',404)
        result=dict(row)
        for key in JSON_FIELDS:result[key]=json.loads(result[key])
        if authorize:
            fd=open_root(self.access,result['root'],(result['device'],result['inode']));os.close(fd)
        return result

    def clean(self,data: dict) -> None:
        from app.security.policy import protected_memory
        text=json.dumps(data,ensure_ascii=False)
        if len(text)>16000:raise KnowledgeError('project_record_size_limit')
        if self.policy.contains_secret(text) or protected_memory(text):raise KnowledgeError('project_policy_rejected',403)

    def create(self,data: dict) -> dict:
        self.clean(data);repository(data.get('github_repo'))
        fd=open_root(self.access,data['root'])
        try:info=os.fstat(fd)
        finally:os.close(fd)
        identity=str(uuid4())
        with self.database.transaction() as conn:
            if conn.execute('SELECT count(*) FROM projects').fetchone()[0]>=100:raise KnowledgeError('project_registry_limit')
            conn.execute('INSERT INTO projects(id,name,description,kind,root,device,inode,github_repo,status,stack,goals,settings,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                (identity,data['name'],data.get('description',''),data.get('kind','software'),data['root'],info.st_dev,info.st_ino,
                 data.get('github_repo'),'active',json.dumps(data.get('stack',[])),json.dumps(data.get('goals',[])),json.dumps(data.get('settings',{})),stamp(),stamp()))
        return self.get(identity)

    def scan(self,project: dict) -> dict:
        result=discover(self.access,project['root'],(project['device'],project['inode']))
        if not project['settings'].get('include_documentation',True):
            result['files']=[f for f in result['files'] if f['language'] not in {'text','markdown'}]
            result['manifest']=digest(repr([(f['path'],f['hash']) for f in result['files']]))
        return result

    async def facts(self,project: dict) -> dict:
        try:
            rev=await self.git.read(project['root'],(project['device'],project['inode']),'revision')
            status=await self.git.read(project['root'],(project['device'],project['inode']),'status')
            return {'revision':rev['text'].strip(),'indexed_files_dirty':bool(status['text'].strip()),'scope':status['scope']}
        except KnowledgeError as exc:return {'revision':None,'availability':exc.code,'indexed_files_dirty':None}

    async def index(self,identity: str) -> dict:
        async with self.jobs,self.knowledge.jobs:
            project=self.get(identity)
            if project['status']=='archived':raise KnowledgeError('project_archived',409)
            if getattr(self.knowledge, 'resources', None):
                self.knowledge.resources.require_background()
            with self.database.transaction() as conn:conn.execute("UPDATE projects SET index_status='indexing' WHERE id=?",(identity,))
            try:
                async with asyncio.timeout(240):
                    if psutil.virtual_memory().available<1_024_000_000:raise KnowledgeError('memory_margin',503)
                    started=time.monotonic();scan=await asyncio.to_thread(self.scan,project)
                    if any(self.policy.secret_data([file['path'], file['text']]) for file in scan['files']):
                        raise KnowledgeError('project_secret_content',403)
                    metrics={'discovery_seconds':time.monotonic()-started,'files':len(scan['files']),'bytes':scan['bytes'],'skipped':scan['skipped']}
                    facts=await self.facts(project)
                    metrics['git_availability']=facts.get('availability','available')
                    revision=facts.get('revision') or 'no_git'
                    snapshot=revision+(':working_tree' if facts.get('indexed_files_dirty') else ':captured_text')
                    if scan['manifest']==project['manifest'] and project['collection_id']:
                        async with self.knowledge.model_lock:spec=await self.knowledge.models.describe()
                        with self.database.transaction() as conn:
                            keys={r[0] for r in conn.execute('SELECT DISTINCT embedding_key FROM knowledge_documents WHERE collection_id=?',(project['collection_id'],))}
                        if keys<={spec.key}:
                            metrics.update(unchanged_files=len(scan['files']),computed_embeddings=0,indexing_seconds=time.monotonic()-started)
                            with self.database.transaction() as conn:conn.execute("UPDATE projects SET index_status='ready',metrics=?,indexed_revision=?,updated_at=? WHERE id=?",(json.dumps(metrics),snapshot,stamp(),identity))
                            return self.get(identity)
                    before=time.monotonic();records=[];symbols=[];edges=[]
                    for file in scan['files']:
                        parsed=await _child(file['text'].encode(),'.source',self.knowledge.limits,render=1 if file['language']=='python' else 0)
                        for c in parsed['chunks']:records.append({**c,'path':file['path'],'language':file['language'],'hash':file['hash']})
                        symbols.extend([{**s,'path':file['path']} for s in parsed['symbols']]);edges.extend([{**e,'path':file['path']} for e in parsed['edges']])
                        if len(records)>2000 or len(symbols)>5000 or len(edges)>10000:raise KnowledgeError('project_structure_limit')
                    metrics['parsing_seconds']=time.monotonic()-before
                    before=time.monotonic();texts={digest(self.policy.context(r['text'])):self.policy.context(r['text']) for r in records};embeddings={}
                    async with self.knowledge.model_lock:
                        spec=await self.knowledge.models.describe()
                        with self.database.transaction() as conn:
                            for h in texts:
                                row=conn.execute('SELECT id,vector,dimension FROM knowledge_embeddings WHERE model_key=? AND text_hash=?',(spec.key,h)).fetchone()
                                if row:
                                    import numpy as np
                                    if row['dimension']!=spec.dimension or len(row['vector'])!=spec.dimension*4:raise KnowledgeError('corrupt_embedding')
                                    embeddings[h]=(row['id'],vector(np.frombuffer(row['vector'],dtype='<f4').tolist(),spec.dimension))
                        pending=[h for h in texts if h not in embeddings]
                        for i in range(0,len(pending),self.knowledge.limits.batch_size):
                            batch=pending[i:i+self.knowledge.limits.batch_size];values=await self.knowledge.models.embed([texts[h] for h in batch],spec)
                            if len(values)!=len(batch):raise KnowledgeError('invalid_embedding')
                            for h,v in zip(batch,values):embeddings[h]=(str(uuid4()),vector(v.tolist(),spec.dimension))
                        if (await self.knowledge.models.describe()).key!=spec.key:raise KnowledgeError('embedding_model_changed',409)
                    metrics.update(embedding_seconds=time.monotonic()-before,computed_embeddings=len(pending),reused_embeddings=len(texts)-len(pending))
                    # A second descriptor scan makes concurrent edits visible; do not publish a mixed snapshot.
                    after=await asyncio.to_thread(self.scan,project)
                    if after['manifest']!=scan['manifest']:raise KnowledgeError('project_changed_during_index',409)
                    collection=str(uuid4());old=project['collection_id']
                    with self.database.transaction() as conn:
                        old_paths={r[0]:r[1] for r in conn.execute('SELECT path,content_hash FROM project_sources WHERE project_id=?',(identity,))}
                        new_paths={f['path']:f['hash'] for f in scan['files']}
                        metrics.update(unchanged_files=sum(old_paths.get(p)==h for p,h in new_paths.items()),
                            changed_files=sum(p in old_paths and old_paths[p]!=h for p,h in new_paths.items()),
                            new_files=sum(p not in old_paths for p in new_paths),removed_files=sum(p not in new_paths for p in old_paths))
                        count=conn.execute('SELECT count(*) FROM knowledge_chunks').fetchone()[0]
                        old_count=conn.execute('SELECT count(*) FROM project_sources WHERE project_id=?',(identity,)).fetchone()[0]
                        if count-old_count+len(records)>self.knowledge.limits.max_vectors:raise KnowledgeError('vector_limit')
                        conn.execute('INSERT INTO knowledge_collections VALUES(?,?,?,?)',(collection,'Project '+identity+'/'+collection,stamp(),identity))
                        for h,(eid,v) in embeddings.items():conn.execute('INSERT OR IGNORE INTO knowledge_embeddings VALUES(?,?,?,?,?,?,?)',
                            (eid,spec.key,spec.name,spec.digest,spec.dimension,h,v.astype('<f4').tobytes()))
                        documents={}
                        for file in scan['files']:
                            did=str(uuid4());documents[file['path']]=did
                            conn.execute("INSERT INTO knowledge_documents(id,collection_id,filename,title,content_hash,status,embedding_key,revision,size_bytes,created_at,updated_at) VALUES(?,?,?,?,?,'ready',?,1,?,?,?)",
                                (did,collection,file['path'].rsplit('/',1)[-1],file['path'],file['hash'],spec.key,len(file['text'].encode()),stamp(),stamp()))
                        for i,r in enumerate(records):
                            cid=str(uuid4());eid=embeddings[digest(self.policy.context(r['text']))][0]
                            conn.execute('INSERT INTO knowledge_chunks VALUES(?,?,?,?,?,?,?,?,?)',(cid,documents[r['path']],i,r['text'],None,r['symbol'],estimated_tokens(r['text']),r['method'],eid))
                            conn.execute('INSERT INTO project_sources VALUES(?,?,?,?,?,?,?,?,?,?)',(cid,identity,r['path'],r['language'],r['symbol'],r['kind'],r['start_line'],r['end_line'],r['hash'],snapshot))
                        conn.execute('DELETE FROM project_symbols WHERE project_id=?',(identity,));conn.execute('DELETE FROM project_edges WHERE project_id=?',(identity,))
                        for s in symbols:conn.execute('INSERT INTO project_symbols VALUES(?,?,?,?,?,?,?,?)',(identity,s['path'],s['name'],s['kind'],s['start_line'],s['end_line'],s['signature'],s['docstring']))
                        for e in edges:conn.execute('INSERT INTO project_edges VALUES(?,?,?,?,?)',(identity,e['path'],e['source'],e['target'],e['relation']))
                        metrics['indexing_seconds']=time.monotonic()-started
                        conn.execute("UPDATE projects SET collection_id=?,manifest=?,indexed_revision=?,index_status='ready',metrics=?,updated_at=? WHERE id=?",
                                     (collection,scan['manifest'],snapshot,json.dumps(metrics),stamp(),identity))
                        if old:conn.execute('DELETE FROM knowledge_collections WHERE id=?',(old,))
                    self.knowledge.prune();return self.get(identity)
            except (Exception,asyncio.CancelledError) as exc:
                with self.database.transaction() as conn:conn.execute("UPDATE projects SET index_status=? WHERE id=?",('interrupted' if isinstance(exc,asyncio.CancelledError) else 'failed_refresh',identity))
                if isinstance(exc,asyncio.CancelledError):raise
                raise exc if isinstance(exc,KnowledgeError) else KnowledgeError('project_index_failed') from exc

    async def status(self,identity: str, *, verify_embeddings: bool = True) -> dict:
        project=self.get(identity);scan=await asyncio.to_thread(self.scan,project)
        facts=await self.facts(project)
        compatibility=await self.knowledge.compatibility(collections=[project['collection_id']],project_id=identity) if project['collection_id'] and verify_embeddings else {
            'embedding_compatibility':'unknown','keyword_available':False,'semantic_available':False,'hybrid_available':False}
        return {'project':project,'stale':scan['manifest']!=project['manifest'] or (facts.get('revision') or 'no_git')!=(project['indexed_revision'] or '').split(':')[0], 'checked_at':stamp(),'git':facts,**compatibility}

    async def search(self,identity: str,query: str,mode: str='hybrid',path: str | None=None,symbol: str | None=None,model_locked: bool=False) -> dict:
        project=self.get(identity)
        if not project['collection_id']:return {'results':[],'insufficient_evidence':True,'stale':True}
        with self.database.transaction() as conn:
            ids=[r[0] for r in conn.execute('SELECT DISTINCT c.document_id FROM project_sources s JOIN knowledge_chunks c ON c.id=s.chunk_id WHERE s.project_id=? AND (? IS NULL OR s.path=?) AND (? IS NULL OR s.symbol=?)',
                (identity,path,path,symbol,symbol))]
        if (path or symbol) and not ids:return {'results':[],'insufficient_evidence':True}
        # Phase 7 has a 20-document filter bound; project filtering is in SQL by project ID.
        async def retrieve():return await self.knowledge.search(query,mode=mode,collections=[project['collection_id']],
                                             documents=ids if path or symbol else [],project_id=identity)
        if model_locked or mode=='keyword':result=await retrieve()
        else:
            async with self.knowledge.model_lock:result=await retrieve()
        for r in result['results']:
            with self.database.transaction() as conn:source=conn.execute('SELECT * FROM project_sources WHERE chunk_id=?',(r['id'],)).fetchone()
            r.update(dict(source))
        result['project_id']=identity
        result['stale']=(await self.status(identity,verify_embeddings=False))['stale']
        return result

    async def context(self,body) -> Evidence:
        project=self.get(body.project_id)
        if body.collection_ids or body.document_ids:raise KnowledgeError('project_collection_mixing_denied',403)
        result=await self.search(project['id'],body.message,body.rag_mode,model_locked=True)
        packet=Evidence(info={k:v for k,v in result.items() if k!='results'})
        def add(text: str,source: dict) -> None:
            item={'label':'K'+str(len(packet.context)+1),'text':self.policy.context(text)}
            if estimated_tokens(json.dumps([*packet.context,item],ensure_ascii=False))<=self.knowledge.limits.context_tokens:
                packet.context.append(item);packet.sources.append({'label':item['label'],'project_id':project['id'],**source})
        add(json.dumps({**{k:project[k] for k in ['name','description','kind','stack','goals','index_status','indexed_revision']},'stale':result.get('stale',True)},ensure_ascii=False),{'title':'Owner project metadata','provenance':'owner_record'})
        for r in result['results']:
            add(r['text'],{'title':r['path'],'page':None,**{k:r[k] for k in ['document_id','chunk_id','path','language','symbol','start_line','end_line','revision']}})
        terms=list(dict.fromkeys(body.message.lower().split()))[:12]
        with self.database.transaction() as conn:
            for table,fields in [('project_memories','text'),('project_tasks','title'),('project_milestones','title')]:
                rows=conn.execute('SELECT * FROM '+table+' WHERE project_id=? ORDER BY updated_at DESC LIMIT 100',(project['id'],)).fetchall()
                for row in rows:
                    relevant=any(t in row[fields].lower() for t in terms)
                    relevant=relevant or table=='project_tasks' and any(w in body.message.lower() for w in ('task','block','status','next'))
                    relevant=relevant or table=='project_milestones' and 'milestone' in body.message.lower()
                    relevant=relevant or table=='project_memories' and dict(row).get('category','') in terms
                    if relevant:add(json.dumps(dict(row),ensure_ascii=False),{'title':table,'record_id':row['id'],'provenance':dict(row).get('provenance','owner_record')})
        if any(word in body.message.lower() for word in ('git','commit','history','branch','status','revision')):
            for op in ['status','log']:
                try:add(json.dumps(await self.git.read(project['root'],(project['device'],project['inode']),op)),{'title':'Actual Git '+op,'provenance':'git_snapshot'})
                except KnowledgeError as exc:add(exc.code,{'title':'Git unavailable'})
        if body.project_online:
            add(json.dumps(await self.github.fetch(project,'issues'),ensure_ascii=False),{'title':'Explicit GitHub issues','provenance':'untrusted_github'})
        packet.info['insufficient_evidence']=not packet.context
        return packet
