"""Create/revise/export source-linked private Capture derivatives; never execute notes."""
import argparse
import json
import os
from pathlib import Path
import sys
import time

if __package__ in {None,''}:
    root=Path(__file__).resolve().parents[1];sys.path[:0]=[str(root/'backend'),str(root)]

import httpx
from app.capture import CaptureError
from app.capture_processing import NotesBundle,coverage
from app.security.local_service import local_http_url
from app.security.policy import ApplicationPolicy


def intelligent(bundle: NotesBundle,backend: str,token: str,model: str | None=None,*,client=None) -> dict:
    backend=local_http_url(backend)
    if not token:raise CaptureError('capture_authentication_required')
    owns=client is None;api=client or httpx.Client(trust_env=False,follow_redirects=False,timeout=65)
    proposals={};status='completed';started=time.monotonic();processed=0
    try:
        for block in bundle.latest('cleaned')['blocks']:
            if time.monotonic()-started>180 or processed>=32:status='partial_budget_deferred';break
            if len(block['text'])>3000:status='long_source_deferred';continue
            try:
                with api.stream('POST',backend+'/capture/format',headers={'Authorization':'Bearer '+token},
                    json={'source_id':block['id'],'text':block['text'],**({'model':model} if model else {})},follow_redirects=False) as result:
                    if result.status_code in {429,503,504}:status='resource_or_runtime_deferred';break
                    if result.status_code!=200:status='proposal_or_authorization_rejected';break
                    data=bytearray()
                    for part in result.iter_bytes(chunk_size=8192):
                        data.extend(part)
                        if len(data)>100000:raise CaptureError('capture_proposal_limit')
                    payload=json.loads(data)
                    if (payload.get('source_id')!=block['id'] or not isinstance(payload.get('text'),str)
                        or bundle.policy.secret_data(payload)):raise CaptureError('capture_proposal_invalid')
                    proposals[block['id']]=payload['text'];processed+=1
            except (httpx.HTTPError,ValueError):status='transport_deferred';break
    except KeyboardInterrupt:
        bundle.apply_formatting(proposals,status='cancelled_partial');raise
    finally:
        if owns:api.close()
    return bundle.apply_formatting(proposals,status=status)


def main() -> int:
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='command',required=True)
    create=sub.add_parser('create');create.add_argument('--session',type=Path,required=True);create.add_argument('--output',type=Path,required=True)
    enhance=sub.add_parser('enhance');enhance.add_argument('--bundle',type=Path,required=True);enhance.add_argument('--backend',required=True);enhance.add_argument('--model')
    edit=sub.add_parser('edit');edit.add_argument('--bundle',type=Path,required=True);edit.add_argument('--block',required=True);edit.add_argument('--text-file',type=Path,required=True);edit.add_argument('--heading')
    check=sub.add_parser('verify');check.add_argument('--bundle',type=Path,required=True)
    export=sub.add_parser('export');export.add_argument('--bundle',type=Path,required=True);export.add_argument('--output',type=Path,required=True)
    a=p.parse_args();token=os.getenv('MOSAIC_API_TOKEN','');policy=ApplicationPolicy(token)
    try:
        bundle=NotesBundle.create(a.session,a.output,policy) if a.command=='create' else NotesBundle.open(a.bundle,policy)
        if a.command=='enhance':document=intelligent(bundle,a.backend,token,a.model)
        elif a.command=='edit':
            if a.text_file.stat().st_size>80000:raise CaptureError('capture_edit_limit')
            document=bundle.edit(a.block,a.text_file.read_text(),a.heading)
        elif a.command=='export':
            report=bundle.export(a.output);print(json.dumps(report));return 0
        else:document=bundle.latest()
        print(json.dumps({'revision':document['revision'],'blocks':len(document['blocks']),
            'coverage':coverage(bundle.source,document['blocks'],document['annotations']),
            'intelligent_processing':document.get('intelligent_processing')}))
        return 0
    except KeyboardInterrupt:print('Processing cancelled; raw transcript and completed derivatives remain.');return 130
    except (CaptureError,OSError,ValueError):print('Capture processing stopped; source retained. Check inputs, authorization or resource availability.');return 1

if __name__=='__main__':raise SystemExit(main())
