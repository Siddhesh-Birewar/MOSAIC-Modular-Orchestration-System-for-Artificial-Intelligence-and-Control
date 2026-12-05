"""Explicitly approve/import a private Capture derivative to the existing personal library."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import sys
if __package__ in {None,''}:
    root=Path(__file__).resolve().parents[1];sys.path[:0]=[str(root/'backend'),str(root)]
import httpx
from app.capture import CaptureError
from app.capture_processing import NotesBundle,coverage
from app.personal.library import encoded
from app.personal.contracts import CaptureImport
from app.security.local_service import local_http_url
from app.security.policy import ApplicationPolicy


def payload(bundle: NotesBundle,title: str,subject: str | None,tags: list[str]) -> dict:
    note=bundle.latest();cleaned=bundle.latest('cleaned')
    report=coverage(bundle.source,note['blocks'],note['annotations'])
    if not report['source_ids_complete']:raise CaptureError('capture_import_source_gap')
    # Owner approval attests to reviewed notes, not STT/linguistic accuracy.
    content='\n\n'.join(block['heading']+'\n'+block['text'] for block in note['blocks'])
    cap={'session_id':bundle.source.session_id,'raw_sha256':bundle.source.digest,
        'raw_reference':'urn:mosaic:capture:'+bundle.source.session_id+':raw',
        'notes_revision':note['revision'],'cleaned_revision':cleaned['revision'],
        'notes_sha256':hashlib.sha256(encoded(note).encode()).hexdigest(),
        'checkpoints':[{'source_id':u['id'],'record_sequence':u['record_sequence'],
            'start_frame':u['start_frame'],'end_frame':u['end_frame'],
            'text_sha256':hashlib.sha256(u['text'].encode()).hexdigest()} for u in bundle.source.units]}
    return CaptureImport.model_validate({'title':title,'content':content,'subject_id':subject,'tags':tags,'approved':True,'capture':cap}).model_dump(mode='json')


def main() -> int:
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--bundle',type=Path,required=True);p.add_argument('--backend',required=True)
    p.add_argument('--title',required=True);p.add_argument('--subject');p.add_argument('--tag',action='append',default=[])
    p.add_argument('--approve',action='store_true',help='Explicitly confirm review/import; never passed by an AI extractor')
    a=p.parse_args();token=os.getenv('MOSAIC_API_TOKEN','')
    if not a.approve or not token:print('Import requires --approve and the owner token in environment. No data sent.');return 1
    try:
        backend=local_http_url(a.backend);policy=ApplicationPolicy(token);bundle=NotesBundle.open(a.bundle,policy)
        body=payload(bundle,a.title,a.subject,a.tag)
        if policy.secret_data(body):raise CaptureError('capture_import_contains_secret')
        with httpx.Client(trust_env=False,follow_redirects=False,timeout=20) as api:
            response=api.post(backend+'/library/capture-imports',headers={'Authorization':'Bearer '+token},json=body)
        if response.status_code!=201:print('Import rejected; private source retained. HTTP '+str(response.status_code));return 1
        result=response.json();print(json.dumps({k:result[k] for k in ('id','revision','duplicate')}));return 0
    except (CaptureError,httpx.HTTPError,OSError,ValueError):print('Import stopped; private source retained.');return 1

if __name__=='__main__':raise SystemExit(main())
