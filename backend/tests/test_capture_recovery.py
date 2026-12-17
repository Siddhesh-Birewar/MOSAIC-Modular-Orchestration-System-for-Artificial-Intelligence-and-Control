"""N01 recovery fixtures: no physical microphone, inference or owner database."""
import hashlib
import json
from uuid import uuid4
import pytest
from app.capture import CaptureError
from app.personal.capture_recovery import CaptureRecovery
from app.security.policy import ApplicationPolicy
from backend.tests.client import TestClient
from backend.tests.test_personal_productivity import configured, AUTH
from scripts.stage_capture_recovery import stage


def staged(tmp_path, *, truncated=False):
    source=tmp_path/'source';source.mkdir(mode=0o700)
    identity=str(uuid4())
    rows=[{'kind':'session','session_id':identity,'record_sequence':1,'sample_rate':16000,'language':'en'},
          {'kind':'raw_transcript','record_sequence':2,'chunk':1,'epoch':2,'start_frame':0,'end_frame':16000,
           'text':'Use NumPy at 23 watts. Repeat. Repeat.','segments':[{'start':0,'end':1,'text':'Use NumPy at 23 watts. Repeat. Repeat.'}],'warnings':['overlap_uncertain']}]
    if not truncated:rows.append({'kind':'summary','state':'completed','record_sequence':3})
    raw=(''.join(json.dumps(r)+'\n' for r in rows)+('{"kind":' if truncated else '')).encode()
    file=source/'transcript.jsonl';file.write_bytes(raw);file.chmod(0o600)
    database=tmp_path/'profile'/'test.sqlite3';database.parent.mkdir(mode=0o700)
    digest=hashlib.sha256(raw).hexdigest()
    assert stage(source,database,digest)==identity
    return source,database,identity,digest,raw


@pytest.mark.parametrize('truncated',[False,True])
def test_auth_review_import_search_export_restart(tmp_path,truncated):
    source,database,identity,digest,raw=staged(tmp_path,truncated=truncated)
    path='/capture/recovery/'+identity
    with TestClient(configured(database,scheduler=False)) as client:
        assert client.get(path).status_code==401
        review=client.get(path,headers=AUTH).json()
        assert review['partial_last_record']==truncated
        assert review['status']==('interrupted' if truncated else 'completed')
        assert review['raw'][0]['epoch']==2 and review['raw'][0]['segments'][0]['end']==1
        assert review['notes']['blocks'][0]['text'].count('Repeat.')==2
        assert review['linguistic_completeness']=='unverified'
        assert str(source) not in json.dumps(review)
        body={'digest':digest,'title':'N01 synthetic','approved':False}
        assert client.post(path+'/import',headers=AUTH,json=body).status_code==403
        body['approved']=True
        assert client.post(path+'/import',headers=AUTH,json={**body,'digest':'a'*64}).status_code==409
        first=client.post(path+'/import',headers=AUTH,json=body)
        assert first.status_code==200,first.text
        receipt=first.json()
        second=client.post(path+'/import',headers=AUTH,json=body).json()
        assert second['id']==receipt['id'] and second['duplicate']
        assert client.post(path+'/import',headers=AUTH,json={**body,'title':'changed'}).status_code==409
        assert client.get('/library/notes?q=NumPy',headers=AUTH).json()['notes'][0]['id']==receipt['id']
        assert '23 watts' in client.get('/library/notes/'+receipt['id']+'/export',headers=AUTH).text
        assert client.get('/library/notes/'+receipt['id']+'/revisions',headers=AUTH).json()['revisions']
    with TestClient(configured(database,scheduler=False)) as client:
        assert client.get('/library/notes/'+receipt['id'],headers=AUTH).json()['capture']['session_id']==identity
        assert client.get(path,headers=AUTH).json()['digest']==digest
    assert (source/'transcript.jsonl').read_bytes()==raw


def test_stage_no_overwrite_no_follow_and_changed_source(tmp_path):
    source,database,identity,digest,raw=staged(tmp_path)
    assert stage(source,database,digest)==identity
    with pytest.raises(CaptureError):stage(source,database,'0'*64)
    dest=database.parent/'capture-sessions'/identity/'transcript.jsonl'
    dest.unlink();dest.symlink_to(source/'transcript.jsonl')
    recovery=CaptureRecovery(database.parent/'capture-sessions',ApplicationPolicy(''))
    with pytest.raises(OSError):recovery.review(identity)
    assert recovery.sessions()==[]


def test_guest_traversal_and_empty_store(tmp_path):
    database=tmp_path/'db.sqlite3'
    with TestClient(configured(database,scheduler=False)) as client:
        assert client.get('/capture/recovery',headers={'Authorization':'Bearer guest-'+'z'*32}).status_code==401
        assert client.get('/capture/recovery',headers=AUTH).json()=={'sessions':[]}
        assert client.get('/capture/recovery/not-a-uuid',headers=AUTH).status_code==422
        assert not (tmp_path/'capture-sessions').exists()


def test_recovery_during_model_deferral_and_changed_snapshot(tmp_path):
    source,database,identity,digest,raw=staged(tmp_path)
    from unittest.mock import AsyncMock
    with TestClient(configured(database,scheduler=False)) as client:
        client.app.state.stt.transcribe=AsyncMock(side_effect=AssertionError('No speech inference permitted'))
        client.app.state.resources.reservations[999]=100*1024**3
        path='/capture/recovery/'+identity
        assert client.get(path,headers=AUTH).status_code==200
        snapshot=database.parent/'capture-sessions'/identity/'transcript.jsonl'
        snapshot.write_bytes(raw+b' ')
        rejected=client.post(path+'/import',headers=AUTH,json={'digest':digest,'title':'Synthetic','approved':True})
        assert rejected.status_code==409
        assert rejected.json()['detail']=='capture_source_changed'
        client.app.state.stt.transcribe.assert_not_awaited()
        assert client.get('/library/notes',headers=AUTH).json()['notes']==[]


def test_review_records_allow_retained_clips_and_confirmed_deletion_of_unsaved_source(tmp_path):
    from app.voice.audio import encode_wav
    source,database,identity,digest,raw=staged(tmp_path)
    saved=database.parent/'capture-sessions'/identity
    disk=saved/'transcript.jsonl'
    rows=[json.loads(line) for line in raw.splitlines()]
    rows[0]['retain_source_audio']=True
    rows[1].update(text='Repeat. Use Docker Compose. [Pause]',display_text='Use Docker Compose. [Pause]',deduplicated_prefix_segments=1)
    new_raw=''.join(json.dumps(row)+'\n' for row in rows).encode()
    disk.write_bytes(new_raw)
    digest=hashlib.sha256(new_raw).hexdigest()
    audio=saved/'pending-audio';audio.mkdir(mode=0o700)
    clip=audio/'0001.wav';clip.write_bytes(encode_wav(bytes(32000)));clip.chmod(0o600)
    path='/capture/recovery/'+identity
    with TestClient(configured(database,scheduler=False)) as client:
        review=client.get(path,headers=AUTH).json()
        assert review['raw'][0]['text']=='Repeat. Use Docker Compose. [Pause]'
        assert review['cleaned']['blocks'][0]['text']=='Use Docker Compose.'
        assert review['audio_retained']
        assert client.get(path+'/audio/1').status_code==401
        assert client.get(path+'/audio/1',headers=AUTH).json()['audio'].startswith('UklGR')
        assert client.post(path+'/remove',headers=AUTH,json={'digest':digest,'delete':True}).status_code==422
        assert client.post(path+'/remove',headers=AUTH,json={'digest':digest,'confirmed':True,'delete':True}).json()=={'removed':True}
        assert client.get('/capture/recovery',headers=AUTH).json()=={'sessions':[]}
    assert not saved.exists()
    assert (source/'transcript.jsonl').read_bytes()==raw
