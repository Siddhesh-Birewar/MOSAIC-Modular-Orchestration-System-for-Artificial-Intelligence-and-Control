"""Fake input supervisor; verifies actual CaptureSession bridge without physical audio."""
import asyncio
import queue
import time
from types import SimpleNamespace
from uuid import uuid4
import pytest
from app.personal.live_capture import LiveCapture
from app.voice.providers import Transcript,TranscriptSpan
from backend.tests.client import TestClient
from backend.tests.test_personal_productivity import configured,AUTH
from backend.tests.test_resources import Monitor
from app.capture_session import CaptureSession

class Device:
    def __init__(self):self.metrics={'worker_reaped':False};self.process=None
    def stream(self,config,commands,emit):
        epoch=0
        emit({'kind':'state','state':'recording','epoch':epoch})
        emit({'kind':'pcm','epoch':epoch,'start_frame':0,'frames':16000,'wall_start':0,'pcm':b'\x01\x00'*16000})
        while True:
            action=commands.get(timeout=5)
            if action=='pause':emit({'kind':'state','state':'paused','epoch':epoch})
            if action=='resume':epoch+=1;emit({'kind':'state','state':'recording','epoch':epoch})
            if action in {'stop','cancel'}:break
        self.metrics['worker_reaped']=True

async def transcribe(audio,language,*,vocabulary):
    assert 'checksum' in vocabulary
    return Transcript('NumPy uses 23 watts. Repeat. Repeat.','en',(TranscriptSpan(0,1,'NumPy uses 23 watts.'),))

def wait(client,expected):
    for _ in range(150):
        value=client.get('/capture/live',headers=AUTH).json()
        if value.get('session',{}).get('state')==expected and (expected not in {'completed','cancelled'} or value['session']['review_ready']):return value
        time.sleep(.01)
    raise AssertionError(value)


def setup(client):
    state=client.app.state
    from dataclasses import replace
    state.settings=replace(state.settings,capture_enabled=True)
    state.resources.monitor=Monitor()
    state.stt=SimpleNamespace(ready=True,transcribe=transcribe,supports_vocabulary=True)
    state.live_capture.factory=lambda *a,**k:CaptureSession(*a,supervisor=Device(),**k)


def test_live_pause_retains_owner_stop_finalizes_review_and_readback(tmp_path):
    with TestClient(configured(tmp_path/'db.sqlite3',scheduler=False)) as client:
        setup(client)
        assert client.post('/capture/live').status_code==401
        assert client.post('/capture/live',headers=AUTH,json={'minutes':31}).status_code==422
        response=client.post('/capture/live',headers=AUTH,json={'minutes':15});assert response.status_code==200,response.text
        assert client.app.state.live_capture.session.limit==900
        assert client.app.state.live_capture.session.window==12*16000
        assert client.app.state.live_capture.session.overlap==24000
        identity=response.json()['session']['id'];wait(client,'recording')
        assert client.post('/voice/microphone',headers=AUTH,json={'session':str(uuid4()),'owner':'conversation'}).status_code==409
        def control(action):return client.post('/capture/live/control',headers=AUTH,json={'id':identity,'action':action,'revision':client.get('/capture/live',headers=AUTH).json()['session']['control_revision']})
        assert control('pause').status_code==200
        paused=wait(client,'paused');assert paused['ownership']['owner']=='capture'
        assert client.post('/capture/live/control',headers=AUTH,json={'id':identity,'action':'resume','revision':0}).status_code==409
        assert client.get('/capture/live',headers=AUTH).json()['session']['state']=='paused'
        assert client.get('/capture/recovery',headers=AUTH).json()['sessions']==[]
        assert client.post('/capture/live/control',headers=AUTH,json={'id':str(uuid4()),'action':'resume','revision':0}).status_code==409
        control('resume');wait(client,'recording');control('stop')
        value=wait(client,'completed')
        assert value['session']['review_ready'] and not value['ownership']['blocked']
        assert value['session']['worker_reaped']
        review=client.get('/capture/recovery/'+identity,headers=AUTH).json()
        assert review['raw'][0]['segments'][0]['end']==1
        assert '23 watts' in review['raw'][0]['text']
        assert client.post('/capture/live/control',headers=AUTH,json={'id':identity,'action':'resume','revision':client.get('/capture/live',headers=AUTH).json()['session']['control_revision']}).status_code==409
        body={'digest':review['digest'],'title':'Synthetic live','approved':True}
        note=client.post('/capture/recovery/'+identity+'/import',headers=AUTH,json=body).json()
        assert client.get('/library/notes/'+note['id'],headers=AUTH).json()['capture']['session_id']==identity


def test_conversation_blocks_live_and_backend_shutdown_finishes_owned_worker(tmp_path):
    with TestClient(configured(tmp_path/'db.sqlite3',scheduler=False)) as client:
        setup(client)
        lease=client.post('/voice/microphone',headers=AUTH,json={'session':str(uuid4()),'owner':'conversation'}).json()
        assert client.post('/capture/live',headers=AUTH).status_code==409
        client.post('/voice/microphone/release',headers=AUTH,json={**lease,'cleanup_verified':True})
        assert client.post('/capture/live',headers=AUTH).status_code==200
        wait(client,'recording')
        manager=client.app.state.live_capture
    assert manager.session.finished.is_set()
    assert manager.session.supervisor.metrics['worker_reaped']
    assert not manager.owner.status()['blocked']


def test_uncertain_cleanup_blocks_handoff_and_later_device_acquisition(tmp_path):
    with TestClient(configured(tmp_path/'db.sqlite3',scheduler=False)) as client:
        setup(client)
        response=client.post('/capture/live',headers=AUTH).json();identity=response['session']['id']
        wait(client,'recording')
        manager=client.app.state.live_capture
        manager.session.cancel();assert manager.session.wait(2)
        manager.session.supervisor.metrics['worker_reaped']=False # simulated unreaped device
        status=client.get('/capture/live',headers=AUTH).json()
        assert not status['session']['review_ready'] and status['ownership']['blocked']
        assert client.get('/capture/recovery',headers=AUTH).json()['sessions']==[]
        assert client.post('/voice/microphone',headers=AUTH,json={'session':str(uuid4()),'owner':'conversation'}).status_code==409
        manager.session.supervisor.metrics['worker_reaped']=True # test fixture cleanup proven


def test_live_resource_deferral_does_not_open_device_or_create_capture(tmp_path):
    with TestClient(configured(tmp_path/'db.sqlite3',scheduler=False)) as client:
        setup(client)
        class Low(Monitor):
            def read(self):
                from dataclasses import replace
                return replace(super().read(),memory_pressure='warning')
        client.app.state.resources.monitor=Low()
        assert client.post('/capture/live',headers=AUTH).status_code==409
        assert client.app.state.live_capture.session is None
        assert not client.get('/voice/microphone',headers=AUTH).json()['blocked']


def test_cancel_active_transcription_reaps_and_releases_reservation(tmp_path):
    import threading
    entered=threading.Event();ended=threading.Event()
    async def slow(audio,language,*,vocabulary):
        entered.set()
        try:await asyncio.sleep(60)
        finally:ended.set()
    with TestClient(configured(tmp_path/'db.sqlite3',scheduler=False)) as client:
        setup(client);client.app.state.stt.transcribe=slow
        value=client.post('/capture/live',headers=AUTH).json();identity=value['session']['id'];wait(client,'recording')
        client.post('/capture/live/control',headers=AUTH,json={'id':identity,'action':'pause','revision':client.get('/capture/live',headers=AUTH).json()['session']['control_revision']})
        assert entered.wait(2)
        client.post('/capture/live/control',headers=AUTH,json={'id':identity,'action':'cancel','revision':client.get('/capture/live',headers=AUTH).json()['session']['control_revision']})
        value=wait(client,'cancelled')
        assert ended.is_set() and value['session']['review_ready']
        assert not client.app.state.resources.reservations
        assert not value['ownership']['blocked']


def test_interrupted_snapshot_handoff_requires_process_death_proof(tmp_path):
    import hashlib,json
    with TestClient(configured(tmp_path/'db.sqlite3',scheduler=False)) as client:
        setup(client);manager=client.app.state.live_capture
        manager.root.mkdir(mode=0o700);active=manager.root/'.active';active.mkdir(mode=0o700)
        directory=active/str(uuid4());directory.mkdir(mode=0o700);identity=str(uuid4())
        raw=(json.dumps({'kind':'session','record_sequence':1,'session_id':identity})+'\n'+json.dumps({'kind':'raw_transcript','record_sequence':2,'chunk':1,'text':'Synthetic 23 watts','epoch':1,'start_frame':0,'end_frame':16000,'segments':[]})+'\n'+ '{"partial":').encode()
        file=directory/'transcript.jsonl';file.write_bytes(raw);file.chmod(0o600)
        lease=manager.owner.acquire('interrupted','capture')
        assert client.get('/capture/live',headers=AUTH).json()['ownership']['blocked']
        assert not (manager.root/identity).exists()
        marker=manager.owner.directory/'microphone.json';value=json.loads(marker.read_text())
        value['holder']={'pid':2147483646,'created':0};value['device']={'pid':2147483645,'created':0};marker.write_text(json.dumps(value))
        assert not client.get('/capture/live',headers=AUTH).json()['ownership']['blocked']
        recovered=client.get('/capture/recovery/'+identity,headers=AUTH).json()
        assert recovered['status']=='interrupted' and recovered['partial_last_record']
        assert recovered['digest']==hashlib.sha256(raw).hexdigest()


def test_cancel_queued_transcription_never_invokes_stt(tmp_path):
    from unittest.mock import AsyncMock
    with TestClient(configured(tmp_path/'db.sqlite3',scheduler=False)) as client:
        setup(client);state=client.app.state
        state.stt.transcribe=AsyncMock(side_effect=AssertionError('Queued STT must not start'))
        client.portal.call(state.voice_lock.acquire)
        try:
            value=client.post('/capture/live',headers=AUTH).json();identity=value['session']['id'];wait(client,'recording')
            client.post('/capture/live/control',headers=AUTH,json={'id':identity,'action':'pause','revision':0})
            wait(client,'paused')
            client.post('/capture/live/control',headers=AUTH,json={'id':identity,'action':'cancel','revision':1})
            value=wait(client,'cancelled')
            state.stt.transcribe.assert_not_awaited()
            assert not state.resources.reservations and not value['ownership']['blocked']
        finally:client.portal.call(state.voice_lock.release)


def test_master_off_drains_final_capture_and_cleanup_can_retry_without_capture_view(tmp_path,monkeypatch):
    from app.voice.native_wake import NativeWake
    from app.knowledge.types import KnowledgeError

    monkeypatch.setenv('MOSAIC_MICROPHONE_ROOT',str(tmp_path/'device'))
    with TestClient(configured(tmp_path/'db.sqlite3',scheduler=False)) as client:
        setup(client)
        state=client.app.state
        wake=NativeWake(state,tmp_path/'wake-profile.json',10**20)
        state.native_wake=wake
        value=client.post('/capture/live',headers=AUTH).json();identity=value['session']['id']
        wait(client,'recording')
        manager=state.live_capture
        release=manager.owner.release
        attempts=[]
        def one_lost_release(*args,**kwargs):
            attempts.append(True)
            if len(attempts)==1:raise KnowledgeError('microphone_cleanup_unverified',409)
            return release(*args,**kwargs)
        monkeypatch.setattr(manager.owner,'release',one_lost_release)
        async def shutdown():
            with pytest.raises(KnowledgeError,match='microphone_cleanup_unverified'):
                await wake.control('master_off')
            assert manager.owner.status()['blocked']
            result=await wake.control('cleanup_status')
            assert result['master_off_saved'] and result['microphone_released']
            await wake.close()
        client.portal.call(shutdown)
        assert manager.session.state=='completed'
        result=client.get('/capture/recovery/'+identity,headers=AUTH).json()
        assert result['raw'][0]['text'].startswith('NumPy uses 23 watts.')
