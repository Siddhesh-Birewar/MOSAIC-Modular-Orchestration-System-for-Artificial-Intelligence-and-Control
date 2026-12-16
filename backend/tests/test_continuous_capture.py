"""Synthetic native input and disposable processes; never record the owner's microphone."""
import base64
import json
from pathlib import Path
import queue
import sys
import threading
import time

import pytest

from app.capture import RATE,CaptureError
from app.capture_session import CaptureSession
from app.voice.continuous import ContinuousSupervisor
from app.voice.audio import VoiceError


def wait(predicate, seconds=3):
    deadline=time.monotonic()+seconds
    while not predicate():
        assert time.monotonic()<deadline,'Timed out waiting for synthetic fixture'
        time.sleep(.01)


def wrapper(tmp_path, *, silence=False, hang=False):
    root=Path(__file__).resolve().parents[2]
    path=tmp_path/'native_fixture.py'
    path.write_text(f'''
import sys,time,runpy
from types import SimpleNamespace
sys.path[:0]=[{str(root)!r},{str(root/'backend')!r}]
from scripts.voice import AudioDevice
class Input:
    def start(self):pass
    def read(self,n):
        if {hang!r}:
            while True:time.sleep(1)
        time.sleep(.002)
        return (b'\\0\\0'*n if {silence!r} else b'\\x00\\x10'*n),False
    def abort(self):pass
    def close(self):pass
AudioDevice._driver=staticmethod(lambda:SimpleNamespace(RawInputStream=lambda **kwargs:Input()))
runpy.run_path({str(root/'scripts/audio_capture_worker.py')!r},run_name='__main__')
''')
    return path


def supervised(tmp_path,monkeypatch,**kwargs):
    path=wrapper(tmp_path,**kwargs)
    worker=ContinuousSupervisor(heartbeat_seconds=.4,startup_seconds=2,shutdown_seconds=.3,
        grace_seconds=.05,terminate_seconds=.2)
    monkeypatch.setattr(worker,'_command',lambda:[sys.executable,'-I','-u',str(path)])
    return worker


def test_production_worker_silence_does_not_end_and_pause_resume_releases(tmp_path,monkeypatch):
    worker=supervised(tmp_path,monkeypatch,silence=True)
    commands=queue.Queue();events=[];errors=[]
    def record():
        try:worker.stream({'mode':'continuous','microphone':None,'max_seconds':3},commands,events.append)
        except Exception as exc:errors.append(exc)
    thread=threading.Thread(target=record);thread.start()
    wait(lambda:any(e['kind']=='pcm' for e in events))
    assert thread.is_alive()
    commands.put('pause');wait(lambda:any(e.get('state')=='paused' for e in events))
    count=len([e for e in events if e['kind']=='pcm']);time.sleep(.15)
    assert len([e for e in events if e['kind']=='pcm'])==count and thread.is_alive()
    commands.put('resume');wait(lambda:any(e.get('state')=='recording' and e['epoch']==1 for e in events))
    commands.put('stop');thread.join(3)
    assert not thread.is_alive() and not errors and worker.metrics['worker_reaped']
    assert all(not any(e['pcm']) for e in events if e['kind']=='pcm')


def test_stalled_native_read_is_terminated_and_reaped(tmp_path,monkeypatch):
    worker=supervised(tmp_path,monkeypatch,hang=True)
    started=time.monotonic()
    with pytest.raises(VoiceError,match='stalled'):
        worker.stream({'mode':'continuous','microphone':None,'max_seconds':3},queue.Queue(),lambda e:None)
    assert time.monotonic()-started<3 and worker.metrics['worker_reaped'] and worker.process is None


class Scripted:
    def __init__(self, count=12, block=False):self.metrics={};self.count=count;self.block=block
    def stream(self,config,commands,emit):
        try:
            emit({'kind':'state','state':'recording','epoch':0})
            for i in range(self.count):
                emit({'kind':'pcm','sequence':i+1,'epoch':0,'start_frame':i*RATE,'frames':RATE,'wall_start':float(i),'pcm':b'\x00\x10'*RATE})
                time.sleep(.005)
                if not commands.empty():break
            if self.block:
                while commands.empty():time.sleep(.01)
        finally:self.metrics={'worker_reaped':True,'outcome':'stop'}


def transcript(audio,cancelled):
    return {'text':'Synthetic words remain unchanged.','language':'en','validation':{'accepted':True},'segments':[]}


def test_session_checkpoint_frame_coverage_events_and_default_audio_cleanup(tmp_path):
    session=CaptureSession(tmp_path/'session',transcript,admission=lambda:None,supervisor=Scripted())
    session.start();assert session.wait(3)
    snap=session.snapshot()
    assert snap['state']=='completed' and snap['audio_coverage_complete'] and snap['linguistic_completeness']=='unverified'
    assert snap['captured_frames']==12*RATE and snap['chunks']==2
    assert not list((session.directory/'pending-audio').iterdir())
    rows=[json.loads(s) for s in (session.directory/'transcript.jsonl').read_text().splitlines()]
    raw=[r for r in rows if r['kind']=='raw_transcript']
    assert len(raw)==2 and all(r['text']=='Synthetic words remain unchanged.' for r in raw)
    assert raw[0]['start_frame']==0 and raw[-1]['end_frame']==12*RATE
    seq=[e['sequence'] for e in session.events_after(0)['events']]
    assert seq==list(range(1,len(seq)+1))
    assert all('text' not in e['data'] for e in session.events_after(0)['events'])
    assert (session.directory/'transcript.jsonl').stat().st_mode&0o777==0o600


@pytest.mark.parametrize('retain',[False,True])
def test_resource_rejection_preserves_partial_checkpoints_and_opt_in_pending_audio(tmp_path,retain):
    calls=[]
    def stt(audio,cancelled):
        calls.append(1)
        if len(calls)==2:raise CaptureError('capture_backend_deferred')
        return transcript(audio,cancelled)
    session=CaptureSession(tmp_path/'session',stt,admission=lambda:None,supervisor=Scripted(20),retain_pending_audio=retain)
    session.start();assert session.wait(3)
    snap=session.snapshot();assert snap['state']=='failed' and snap['chunks']==1 and not snap['audio_coverage_complete']
    raw=[json.loads(s) for s in (session.directory/'transcript.jsonl').read_text().splitlines() if json.loads(s)['kind']=='raw_transcript']
    assert len(raw)==1 and raw[0]['text']=='Synthetic words remain unchanged.'
    assert bool(list((session.directory/'pending-audio').iterdir())) is retain


def test_cancel_aborts_inflight_transcription_and_keeps_prior_raw(tmp_path):
    started=threading.Event()
    def blocked(audio,cancelled):
        started.set();cancelled.wait(3)
        raise CaptureError('capture_cancelled')
    session=CaptureSession(tmp_path/'session',blocked,admission=lambda:None,supervisor=Scripted(10,block=True))
    session.start();assert started.wait(2);session.cancel();assert session.wait(3)
    assert session.state=='cancelled' and session.snapshot()['worker_reaped']
    assert not list(session.audio_dir.iterdir())


def test_control_transitions_invalid_start_and_unstarted_cancel(tmp_path):
    s=CaptureSession(tmp_path/'session',transcript,admission=lambda:None,supervisor=Scripted())
    with pytest.raises(CaptureError):s.pause()
    assert s.state=='idle';s.close_unstarted()
    assert s.state=='cancelled' and s.finished.is_set()
    with pytest.raises(CaptureError):s.start()


def test_admission_refusal_never_opens_microphone(tmp_path):
    class NoMic:
        metrics={}
        def stream(self,*args):pytest.fail('Microphone must not start')
    s=CaptureSession(tmp_path/'session',transcript,admission=lambda:(_ for _ in ()).throw(CaptureError('capture_resource_deferred')),supervisor=NoMic())
    with pytest.raises(CaptureError,match='resource_deferred'):s.start()
    assert s.state=='idle';s.close_unstarted()


def test_checkpoint_inspection_survives_truncated_last_record_and_never_changes_file(tmp_path):
    from app.capture_session import inspect_session
    s=CaptureSession(tmp_path/'session',transcript,admission=lambda:None,supervisor=Scripted())
    s.start();assert s.wait(3)
    path=s.directory/'transcript.jsonl'
    with path.open('a') as f:f.write('{"incomplete":')
    before=path.read_bytes();result=inspect_session(s.directory)
    assert result['status']=='completed' and result['partial_last_record'] and result['durable_transcript_chunks']==2
    assert path.read_bytes()==before


def test_pause_resume_session_wall_timestamps_and_no_cross_pause_overlap(tmp_path):
    class Pausable:
        metrics={}
        def stream(self,config,commands,emit):
            frames=0
            for epoch in range(2):
                emit({'kind':'state','state':'recording','epoch':epoch})
                for i in range(2):
                    emit({'kind':'pcm','sequence':epoch*2+i+1,'epoch':epoch,'start_frame':frames,'frames':RATE,
                        'wall_start':float(epoch*10+i),'pcm':b'\x00\x10'*RATE});frames+=RATE
                if epoch==0:
                    assert commands.get(timeout=2)=='pause'
                    emit({'kind':'state','state':'paused','epoch':epoch})
                    assert commands.get(timeout=2)=='resume'
                else:assert commands.get(timeout=2)=='stop'
            self.metrics={'worker_reaped':True}
    s=CaptureSession(tmp_path/'session',transcript,admission=lambda:None,supervisor=Pausable())
    s.start();wait(lambda:s.captured==2*RATE);s.pause();wait(lambda:s.state=='paused')
    assert s.snapshot()['chunks']<=1
    s.resume();wait(lambda:s.captured==4*RATE);s.stop();assert s.wait(3)
    rows=[json.loads(r) for r in (s.directory/'transcript.jsonl').read_text().splitlines()]
    raw=[r for r in rows if r['kind']=='raw_transcript']
    assert len(raw)==2 and raw[0]['epoch']==0 and raw[1]['epoch']==1
    assert raw[1]['start_frame']==raw[0]['end_frame'] and raw[1]['wall_start_seconds']==10
    assert all(r['deduplicated_prefix_segments']==0 for r in raw)


def test_bounded_queue_stops_instead_of_dropping_audio(tmp_path):
    begun=threading.Event()
    def slow(audio,cancelled):
        begun.set();cancelled.wait(3);raise CaptureError('capture_cancelled')
    s=CaptureSession(tmp_path/'session',slow,admission=lambda:None,supervisor=Scripted(70))
    s.start();assert s.wait(4)
    assert s.state=='failed' and s.error=='capture_backpressure' and s.snapshot()['worker_reaped']
    assert s.snapshot()['pending_chunks']<=7
    assert not list(s.audio_dir.iterdir())


def test_child_credentials_and_startup_config_are_not_inherited(tmp_path,monkeypatch):
    root=Path(__file__).resolve().parents[2];worker=tmp_path/'env_worker.py'
    worker.write_text('''import json,os,sys
assert not any(k.startswith('MOSAIC_') or k=='PYTHONPATH' for k in os.environ)
json.loads(sys.stdin.readline())
print(json.dumps({'kind':'state','state':'recording','epoch':0}),flush=True)
print(json.dumps({'kind':'done','outcome':'stop','frames':0}),flush=True)
''')
    supervisor=ContinuousSupervisor()
    monkeypatch.setenv('MOSAIC_API_TOKEN','must-not-reach-child');monkeypatch.setenv('PYTHONPATH','must-not-reach-child')
    monkeypatch.setattr(supervisor,'_command',lambda:[sys.executable,'-I','-u',str(worker)])
    supervisor.stream({'mode':'continuous','microphone':None,'max_seconds':1},queue.Queue(),lambda p:None)
    assert supervisor.metrics['worker_reaped']


def test_silent_session_covers_frames_without_whisper_or_silence_stop(tmp_path):
    class Silence:
        metrics={}
        def stream(self,config,commands,emit):
            emit({'kind':'state','state':'recording','epoch':0})
            for i in range(150):
                emit({'kind':'pcm','sequence':i+1,'epoch':0,'start_frame':i*RATE,'frames':RATE,'wall_start':float(i),'pcm':b'\0\0'*RATE})
                if i%8==0:time.sleep(.002)
            self.metrics={'worker_reaped':True}
    s=CaptureSession(tmp_path/'session',lambda *a:pytest.fail('Digital silence should not call Whisper'),admission=lambda:None,supervisor=Silence())
    s.start();assert s.wait(5)
    assert s.state=='completed' and s.captured==150*RATE and s.snapshot()['audio_coverage_complete']
    assert len(s.events)<=256


def test_worker_enforces_wall_limit_even_when_paused(tmp_path,monkeypatch):
    worker=supervised(tmp_path,monkeypatch,silence=True);commands=queue.Queue();events=[]
    def emit(packet):
        events.append(packet)
        if packet.get('state')=='recording':commands.put('pause')
    started=time.monotonic()
    worker.stream({'mode':'continuous','microphone':None,'max_seconds':1.5},commands,emit)
    assert time.monotonic()-started<5 and worker.metrics['outcome']=='stop' and worker.metrics['worker_reaped']
    assert any(e.get('state')=='paused' for e in events)


def test_parent_pipe_loss_exits_even_when_native_read_is_hung(tmp_path):
    import subprocess
    path=wrapper(tmp_path,hang=True)
    with subprocess.Popen([sys.executable,'-I','-u',str(path)],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as child:
        child.stdin.write(json.dumps({'mode':'continuous','microphone':None,'max_seconds':3}).encode()+b'\n');child.stdin.flush()
        assert json.loads(child.stdout.readline())['state']=='recording'
        child.stdin.close();child.wait(timeout=2)
        assert child.returncode==2


def test_resume_admission_rejects_before_reopening_worker(tmp_path):
    s=CaptureSession(tmp_path/'session',transcript,admission=lambda:None,supervisor=Scripted())
    s.state='paused';s.admission=lambda:(_ for _ in ()).throw(CaptureError('capture_resource_deferred'))
    with pytest.raises(CaptureError,match='resource_deferred'):s.resume()
    assert s.state=='paused' and s.commands.empty()
    s.state='idle';s.close_unstarted()


def test_full_30_minute_frame_bound_is_streamed_with_bounded_pending_work(tmp_path):
    class ThirtyMinutes:
        metrics={}
        def stream(self,config,commands,emit):
            assert config['max_seconds']==1800
            emit({'kind':'state','state':'recording','epoch':0})
            for i in range(1800):
                emit({'kind':'pcm','sequence':i+1,'epoch':0,'start_frame':i*RATE,'frames':RATE,
                    'wall_start':float(i),'pcm':b'\0\0'*RATE})
                # Simulated producer gives checkpoints time; it never allocates a full session.
                if i%8==0:time.sleep(.003)
            self.metrics={'worker_reaped':True}
    s=CaptureSession(tmp_path/'session',lambda *args:pytest.fail('No STT for exact digital silence'),
        admission=lambda:None,supervisor=ThirtyMinutes())
    s.start();assert s.wait(10)
    assert s.state=='completed' and s.covered==1800*RATE and s.snapshot()['audio_coverage_complete']
    assert not s.buffer and len(s.events)<=256 and s.jobs.maxsize==4
    assert not list(s.audio_dir.iterdir())


def test_late_resource_rejection_preserves_just_received_frames_as_partial(tmp_path):
    count=[0]
    def admission():
        count[0]+=1
        if count[0]>12:raise CaptureError('capture_resource_deferred')
    s=CaptureSession(tmp_path/'session',transcript,admission=admission,supervisor=Scripted(30),retain_pending_audio=True)
    s.start();assert s.wait(3)
    assert s.state=='failed' and s.chunks>=1 and s.captured>s.covered
    assert list(s.audio_dir.iterdir())


def test_worker_rejects_out_of_order_or_oversized_ipc_without_public_raw_details(tmp_path,monkeypatch):
    path=tmp_path/'bad_worker.py'
    path.write_text('''import json,sys
json.loads(sys.stdin.readline())
print(json.dumps({'kind':'state','state':'recording','epoch':0}),flush=True)
print(json.dumps({'kind':'pcm','sequence':2,'epoch':0,'start_frame':0,'frames':1,'wall_start':0,'pcm':'private-invalid-data'}),flush=True)
''')
    supervisor=ContinuousSupervisor(grace_seconds=.05,terminate_seconds=.1)
    monkeypatch.setattr(supervisor,'_command',lambda:[sys.executable,'-I','-u',str(path)])
    with pytest.raises(VoiceError,match='invalid_capture_worker_response') as exc:
        supervisor.stream({'mode':'continuous','microphone':None,'max_seconds':1},queue.Queue(),lambda p:None)
    assert 'private' not in str(exc.value) and supervisor.metrics['worker_reaped']


def test_stop_drain_has_a_deadline_and_preserves_partial_artifact(tmp_path):
    def stalled(audio,cancelled):
        cancelled.wait(3);raise CaptureError('capture_cancelled')
    session=CaptureSession(tmp_path/'session',stalled,admission=lambda:None,supervisor=Scripted(9),drain_seconds=.1)
    session.start();assert session.wait(2)
    assert session.state=='failed' and session.error=='capture_drain_timeout' and session.snapshot()['worker_reaped']
    assert not list(session.audio_dir.iterdir()) and (session.directory/'transcript.jsonl').is_file()


def test_shared_core_audio_options_keep_device_parameters_and_allow_conversion(monkeypatch):
    from types import SimpleNamespace

    from app.voice import core_audio

    monkeypatch.setattr(core_audio.sys, 'platform', 'darwin')
    driver = SimpleNamespace(CoreAudioSettings=lambda **options: options)
    assert core_audio.shared_input_options(driver, 1600) == {
        'blocksize': 0,
        'extra_settings': {'change_device_parameters': False, 'fail_if_conversion_required': False},
    }
