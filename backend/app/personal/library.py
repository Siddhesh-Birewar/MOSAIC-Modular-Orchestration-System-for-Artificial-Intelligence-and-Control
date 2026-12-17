"""Personal library over canonical notes/subjects and the existing knowledge index."""
import asyncio
from datetime import datetime,timezone
import hashlib
import html
import json
import re
from uuid import uuid4

from app.knowledge.types import KnowledgeError
from app.database import Database
from app.knowledge.service import KnowledgeService
from app.security.policy import ApplicationPolicy
from app.personal.contracts import Note,CaptureImport


def stamp() -> str:return datetime.now(timezone.utc).isoformat()
def encoded(value) -> str:return json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':'))
def fingerprint(value) -> str:return hashlib.sha256(encoded(value).encode()).hexdigest()

def markdown(text: str) -> str:
    return re.sub(r'([\\`*_{}\[\]()#+!|])',r'\\\1',html.escape(text,quote=False))

class Library:
    def __init__(self,database: Database,knowledge: KnowledgeService,policy: ApplicationPolicy) -> None:
        self.db,self.knowledge,self.policy=database,knowledge,policy
        self.index_lock=asyncio.Lock()

    def clean(self,value) -> None:
        if self.policy.secret_data(value):raise KnowledgeError('personal_secret_input',422)

    @staticmethod
    def subject(conn,identity) -> None:
        if identity and conn.execute('SELECT 1 FROM subjects WHERE id=?',(str(identity),)).fetchone() is None:
            raise KnowledgeError('subject_not_found',404)

    def get(self,identity: str) -> dict:
        with self.db.transaction() as conn:
            row=conn.execute('''SELECT n.*,m.subject_id,m.tags,m.archived,m.revision,m.capture,
                s.name AS subject FROM notes n JOIN personal_note_metadata m ON m.note_id=n.id
                LEFT JOIN subjects s ON s.id=m.subject_id WHERE n.id=?''',(identity,)).fetchone()
            if row is None:raise KnowledgeError('note_not_found',404)
            result=dict(row)
            indexed=conn.execute("SELECT nd.document_id,d.status FROM personal_note_documents nd JOIN knowledge_documents d ON d.id=nd.document_id WHERE nd.note_id=? AND nd.note_revision=?",
                (identity,result['revision'])).fetchone()
        result.update(tags=json.loads(result['tags']),archived=bool(result['archived']),
            capture=json.loads(result['capture']) if result['capture'] else None,
            semantic_document_id=indexed[0] if indexed and indexed['status']=='ready' and not result['archived'] else None,
            semantic_state='archived' if result['archived'] else 'ready' if indexed and indexed['status']=='ready' else 'unindexed_or_stale')
        return result

    def create(self,body: Note,*,capture: dict | None=None,import_key: str | None=None,import_hash: str | None=None) -> dict:
        data=body.model_dump(mode='json');self.clean([data,capture]);identity=str(uuid4());now=stamp()
        with self.db.transaction() as conn:
            if import_key:
                old=conn.execute('SELECT note_id,import_hash FROM personal_note_metadata WHERE import_key=?',(import_key,)).fetchone()
                if old:
                    if old['import_hash']!=import_hash:raise KnowledgeError('note_request_conflict' if import_key.startswith('manual:') else 'capture_import_changed',409)
                    identity=old['note_id']
            duplicate=conn.execute('SELECT 1 FROM notes WHERE id=?',(identity,)).fetchone() is not None
            if not duplicate:
                self.subject(conn,body.subject_id)
                conn.execute('INSERT INTO notes VALUES(?,?,?,?,?,?)',(identity,body.title,body.content,body.category,now,now))
                values=(str(body.subject_id) if body.subject_id else None,encoded(body.tags),int(body.archived),encoded(capture) if capture else None)
                conn.execute('UPDATE personal_note_metadata SET subject_id=?,tags=?,archived=?,capture=?,import_key=?,import_hash=? WHERE note_id=?',(*values,import_key,import_hash,identity))
                conn.execute('UPDATE personal_note_revisions SET subject_id=?,tags=?,archived=?,capture=? WHERE note_id=? AND revision=1',(*values,identity))
        return {**self.get(identity),'duplicate':duplicate}

    def import_capture(self,body: CaptureImport) -> dict:
        if body.approved is not True:raise KnowledgeError('capture_import_approval_required',403)
        capture=body.capture.model_dump(mode='json')
        key=fingerprint([capture['session_id'],capture['raw_sha256'],capture['notes_revision']])
        data=body.model_dump(mode='json');data.pop('approved')
        note=Note.model_validate({k:v for k,v in data.items() if k!='capture'})
        return self.create(note,capture=capture,import_key=key,import_hash=fingerprint(data))

    def update(self,identity: str,body: Note,revision: int) -> dict:
        self.clean(body.model_dump(mode='json'));now=stamp()
        with self.db.transaction() as conn:
            row=conn.execute('SELECT revision FROM personal_note_metadata WHERE note_id=?',(identity,)).fetchone()
            if row is None:raise KnowledgeError('note_not_found',404)
            if row['revision']!=revision:raise KnowledgeError('note_revision_changed',409)
            self.subject(conn,body.subject_id)
            conn.execute('UPDATE personal_note_metadata SET subject_id=?,tags=?,archived=? WHERE note_id=?',
                (str(body.subject_id) if body.subject_id else None,encoded(body.tags),int(body.archived),identity))
            conn.execute('UPDATE notes SET title=?,content=?,category=?,updated_at=? WHERE id=?',
                (body.title,body.content,body.category,now,identity))
        return self.get(identity)

    def history(self,identity: str) -> list[dict]:
        self.get(identity)
        with self.db.transaction() as conn:
            rows=conn.execute('SELECT * FROM personal_note_revisions WHERE note_id=? ORDER BY revision',(identity,)).fetchall()
        return [{**dict(r),'tags':json.loads(r['tags']),'archived':bool(r['archived']),
            'capture':json.loads(r['capture']) if r['capture'] else None} for r in rows]

    def candidates(self,*,q: str='',subject_id: str | None=None,tag: str | None=None,archived: bool=False,
                   created_after: str | None=None,created_before: str | None=None,limit: int=50,offset: int=0) -> list[dict]:
        self.clean(q);clauses=['m.archived=?'];args=[int(archived)]
        if subject_id:clauses.append('m.subject_id=?');args.append(subject_id)
        if tag:clauses.append('EXISTS (SELECT 1 FROM json_each(m.tags) t WHERE t.value=?)');args.append(tag.strip().casefold())
        for operator,value in (('>=',created_after),('<=',created_before)):
            if value:clauses.append('n.created_at'+operator+'?');args.append(value)
        terms=list(dict.fromkeys(re.findall(r'\w+',q,re.UNICODE)))
        if len(terms)>24:raise KnowledgeError('personal_keyword_term_limit',422)
        if q and not terms:return []
        for literal in re.findall(r'\w+(?:(?:[-+._/#]\w+)+|\+\+|#|%)',q,re.UNICODE):
            clauses.append("instr(lower(n.title||char(10)||n.content),?)>0");args.append(literal.lower())
        if terms:
            clauses.append('n.id IN (SELECT note_id FROM personal_notes_fts WHERE personal_notes_fts MATCH ?)')
            args.append(' AND '.join('"'+t+'"'+('*' if len(t)>=3 and t==terms[-1] else '') for t in terms))
        with self.db.transaction() as conn:
            rows=conn.execute('SELECT n.id FROM notes n JOIN personal_note_metadata m ON m.note_id=n.id WHERE '+
                ' AND '.join(clauses)+' ORDER BY n.updated_at DESC,n.id LIMIT ? OFFSET ?',(*args,limit,offset)).fetchall()
        return [self.get(row[0]) for row in rows]

    def capture_note(self, identity: str) -> dict | None:
        with self.db.transaction() as conn:
            row=conn.execute("SELECT note_id FROM personal_note_metadata WHERE json_extract(capture,'$.session_id')=? ORDER BY note_id LIMIT 1", (identity,)).fetchone()
        return self.get(row[0]) if row else None

    async def index(self,identity: str,revision: int) -> dict:
        resources=getattr(self.knowledge,'resources',None)
        if resources is None or not resources.budgets.enabled:raise KnowledgeError('personal_resource_policy_required',503)
        async with self.index_lock:
            note=self.get(identity)
            if note['revision']!=revision:raise KnowledgeError('note_revision_changed',409)
            if note['archived']:raise KnowledgeError('note_archived',409)
            self.clean(note);resources.require_background()
            with self.db.transaction() as conn:
                collection=conn.execute('SELECT collection_id FROM personal_library_settings WHERE id=1').fetchone()[0]
                if collection is None:
                    collection=str(uuid4())
                    conn.execute('INSERT INTO knowledge_collections(id,name,created_at) VALUES(?,?,?)',
                        (collection,'Personal notes '+collection,stamp()))
                    conn.execute('UPDATE personal_library_settings SET collection_id=? WHERE id=1',(collection,))
            data=f'Personal note {identity}, revision {revision}\nTitle: {note["title"]}\n\n{note["content"]}'.encode()
            result=await self.knowledge.ingest(collection,f'note-{identity}-{revision}.txt',data)
            current=self.get(identity)
            if current['revision']!=revision or current['archived']:
                await self.knowledge.delete_document(result['id']);raise KnowledgeError('note_changed_during_index',409)
            with self.db.transaction() as conn:
                conn.execute('INSERT OR IGNORE INTO personal_note_documents VALUES(?,?,?)',(result['id'],identity,revision))
            return {'note_id':identity,'revision':revision,'document_id':result['id'],'status':result['status']}

    async def semantic(self,query: str,*,mode: str='semantic',subject_id: str | None=None,tag: str | None=None,top_k: int=5) -> dict:
        self.clean(query)
        resources=getattr(self.knowledge,'resources',None)
        if resources is None or not resources.budgets.enabled:raise KnowledgeError('personal_resource_policy_required',503)
        notes=self.candidates(subject_id=subject_id,tag=tag,limit=1001)
        if len(notes)>1000:raise KnowledgeError('personal_semantic_filter_required',409)
        indexed={n['semantic_document_id']:n for n in notes if n['semantic_document_id']}
        if len(indexed)>20:raise KnowledgeError('personal_semantic_filter_required',409)
        if not indexed:return {'results':[],'mode':mode,'unindexed_notes':len(notes)}
        async with self.knowledge.model_lock:
            result=await self.knowledge.search(query,mode=mode,documents=list(indexed),top_k=top_k,neighbors=False)
        for row in result['results']:
            note=indexed[row['document_id']];row.update(note_id=note['id'],note_revision=note['revision'])
        result['unindexed_notes']=len(notes)-len(indexed)
        return result

    def export(self,identity: str) -> str:
        note=self.get(identity);self.clean(note)
        lines=['# '+markdown(note['title']),'',markdown(note['content']),'','## Provenance','',
            f"Note {identity}, revision {note['revision']}; created {note['created_at']}; updated {note['updated_at']}.",
            'Tags: '+', '.join(markdown(t) for t in note['tags']),
            'Archived: '+str(note['archived']),
            'Subject: '+markdown(note['subject'] or 'Unassigned')]
        if note['capture']:
            cap=note['capture'];lines+=['','Capture source digest: '+cap['raw_sha256'],
                f"Approved Capture notes revision {cap['notes_revision']}; cleaned revision {cap['cleaned_revision']}.",
                'Linguistic completeness: unverified.']
            lines.extend(f"- {c['source_id']}: raw record {c['record_sequence']}, frames {c['start_frame']}–{c['end_frame']}." for c in cap.get('checkpoints',[]))
            if cap.get('source_kind')=='desktop_text':lines.append('Desktop text source; provider/audio/timestamps unverified.')
        return '\n'.join(lines)+'\n'
