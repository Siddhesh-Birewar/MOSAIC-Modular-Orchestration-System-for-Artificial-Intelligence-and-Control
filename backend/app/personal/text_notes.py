"""External desktop text is source text, never claimed to be raw microphone recognition."""
from datetime import datetime,timezone
import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4
from app.capture_processing import NotesBundle,Source
from app.knowledge.types import KnowledgeError
from app.personal.contracts import CaptureImport
from app.personal.library import encoded

class TextNotes:
    def __init__(self,database,library,policy):self.db,self.library,self.policy=database,library,policy

    def create(self,request_id: str,text: str) -> dict:
        if self.policy.secret_data(text):raise KnowledgeError('capture_source_policy_blocked',422)
        digest=hashlib.sha256(text.encode()).hexdigest();identity=str(uuid4())
        with self.db.transaction() as conn:
            old=conn.execute('SELECT id,digest FROM personal_text_sources WHERE request_id=?',(request_id,)).fetchone()
            if old:
                if old['digest']!=digest:raise KnowledgeError('capture_source_changed',409)
                identity=old['id']
            else:conn.execute('INSERT INTO personal_text_sources VALUES(?,?,?,?,?)',(identity,request_id,text,digest,datetime.now(timezone.utc).isoformat()))
        return self.review(identity)

    def review(self,identity: str) -> dict:
        with self.db.transaction() as conn:row=conn.execute('SELECT raw_text,digest FROM personal_text_sources WHERE id=?',(identity,)).fetchone()
        if row is None:raise KnowledgeError('capture_text_not_found',404)
        if self.policy.secret_data(row['raw_text']):raise KnowledgeError('capture_source_policy_blocked',422)
        with TemporaryDirectory(prefix='mosaic-text-review-') as directory:
            base=Path(directory);raw=base/'raw.txt';raw.write_text(row['raw_text'],encoding='utf-8');raw.chmod(0o600)
            unit={'id':'C0001','record_sequence':1,'text':row['raw_text'],'epoch':None,'start_frame':None,'end_frame':None,
                  'annotation':False,'warnings':[],'segments':[]}
            source=Source(raw,row['digest'],identity,'provided_text',(unit,))
            bundle=NotesBundle.from_source(source,base/'notes',self.policy)
            return {'id':identity,'digest':row['digest'],'source_kind':'desktop_text','raw':row['raw_text'],
                    'cleaned':bundle.latest('cleaned'),'notes':bundle.latest(),
                    'timing_evidence':None,'provider_verified':False}

    def save(self,identity: str,digest: str,title: str,approved: bool) -> dict:
        if not approved:raise KnowledgeError('capture_import_approval_required',403)
        review=self.review(identity)
        if digest!=review['digest']:raise KnowledgeError('capture_source_changed',409)
        notes=review['notes']
        body=CaptureImport.model_validate({'title':title,'content':'\n\n'.join(b['heading']+'\n'+b['text'] for b in notes['blocks']),
            'approved':True,'capture':{'source_kind':'desktop_text','session_id':identity,'raw_sha256':digest,
              'raw_reference':'urn:mosaic:text:'+identity,'notes_revision':1,'cleaned_revision':1,
              'notes_sha256':hashlib.sha256(encoded(notes).encode()).hexdigest()}})
        receipt=self.library.import_capture(body);canonical=self.library.get(receipt['id'])
        if canonical['capture']['session_id']!=identity or canonical['capture']['raw_sha256']!=digest:raise KnowledgeError('capture_readback_failed',503)
        return {**canonical,'duplicate':receipt['duplicate']}
