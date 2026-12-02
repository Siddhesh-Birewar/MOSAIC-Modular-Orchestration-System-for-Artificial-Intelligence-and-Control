"""Real disposable processes simulate native stalls; never open audio hardware."""

import os
from pathlib import Path
import signal
import sys
import time
from types import SimpleNamespace

import pytest

from app.voice.audio import VoiceError, decode_wav
from app.voice.capture import CaptureSupervisor
from scripts.voice import AudioDevice, VoiceSession


WORKER = '''
import base64,io,json,os,signal,sys,time,wave
mode=sys.argv[1]
config=json.loads(sys.stdin.readline())
assert not any('TOKEN' in k or k.startswith('MOSAIC_') or k=='PYTHONPATH' for k in os.environ)
def send(value):print(json.dumps(value),flush=True)
if mode=='crash':os._exit(7)
if mode=='ignoreterm':signal.signal(signal.SIGTERM,signal.SIG_IGN)
if mode in ('stop_hang','cancel_stop','late_exit'):send({'kind':'stopping'})
else:send({'kind':'amplitude','value':0.25})
if mode in ('hang','stop_hang','ignoreterm','cancel_stop'):
    while True:time.sleep(1)
if mode=='cooperate':
    assert json.loads(sys.stdin.readline())=={'cancel':True}
    os._exit(0)
if mode=='silence':
    send({'kind':'error','category':'no_speech'})
    os._exit(0)
out=io.BytesIO()
with wave.open(out,'wb') as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(16000);w.writeframes(b'\\x00\\x10'*1600)
send({'kind':'result','audio':base64.b64encode(out.getvalue()).decode(),'last_speech_end_at':None})
if mode=='late_exit':
    while True:time.sleep(1)
'''


@pytest.fixture
def worker(tmp_path):
    path = tmp_path/'synthetic_worker.py'
    path.write_text(WORKER)
    return path


def supervisor(worker: Path, mode: str, monkeypatch) -> CaptureSupervisor:
    capture = CaptureSupervisor(capture_seconds=0.6, shutdown_seconds=0.15,
                                grace_seconds=0.05, terminate_seconds=0.15)
    monkeypatch.setattr(capture, '_command', lambda: [sys.executable,'-I','-u',str(worker),mode])
    return capture


CONFIG = {'microphone':None,'threshold':0.010,'silence_seconds':2.0}


def test_normal_capture_and_repeated_cycles_have_fresh_processes(worker,monkeypatch):
    capture=supervisor(worker,'normal',monkeypatch)
    monkeypatch.setenv('MOSAIC_API_TOKEN','synthetic-secret-for-child-exclusion')
    monkeypatch.setenv('PYTHONPATH','synthetic-startup-path')
    for _ in range(4):
        events=[]
        result=capture.record(CONFIG,lambda kind,**data:events.append(kind))
        assert decode_wav(result,microphone=True).duration==0.1
        assert events==['input_amplitude']
        assert capture.process is None and capture.metrics['worker_reaped']


@pytest.mark.parametrize('mode',['hang','stop_hang','ignoreterm','late_exit','crash','silence'])
def test_failure_and_native_stalls_are_bounded_and_reaped(worker,monkeypatch,mode):
    capture=supervisor(worker,mode,monkeypatch)
    started=time.monotonic()
    with pytest.raises(VoiceError):capture.record(CONFIG,lambda *a,**k:None)
    assert time.monotonic()-started < 2
    assert capture.metrics['worker_reaped'] and capture.process is None
    if mode=='ignoreterm':assert capture.metrics['escalation']=='kill'
    # Same supervisor, fresh subprocess and no stale result/audio from previous utterance.
    monkeypatch.setattr(capture,'_command',lambda:[sys.executable,'-I','-u',str(worker),'normal'])
    assert decode_wav(capture.record(CONFIG,lambda *a,**k:None)).duration==0.1


@pytest.mark.parametrize('mode,event',[('cooperate','input_amplitude'),('cancel_stop','capture_stopping')])
def test_ctrl_c_during_listening_or_shutdown_reaps_before_return(worker,monkeypatch,mode,event):
    capture=supervisor(worker,mode,monkeypatch)
    def interrupt(kind,**values):
        if kind==event:raise KeyboardInterrupt
    with pytest.raises(KeyboardInterrupt):capture.record(CONFIG,interrupt)
    assert capture.process is None and capture.metrics['worker_reaped']
    assert capture.metrics['escalation']==('none' if mode=='cooperate' else 'terminate')


def test_no_success_is_returned_before_worker_exits(worker,monkeypatch):
    capture=supervisor(worker,'late_exit',monkeypatch)
    with pytest.raises(VoiceError):capture.record(CONFIG,lambda *a,**k:None)
    assert capture.metrics['worker_reaped']


def test_repeated_ctrl_c_does_not_interrupt_worker_cleanup(worker,monkeypatch):
    capture=supervisor(worker,'cancel_stop',monkeypatch)
    original=capture._cleanup
    previous=signal.getsignal(signal.SIGINT)
    def cleanup(process):
        os.kill(os.getpid(),signal.SIGINT)
        os.kill(os.getpid(),signal.SIGINT)
        return original(process)
    monkeypatch.setattr(capture,'_cleanup',cleanup)
    def interrupt(kind,**values):
        if kind=='capture_stopping':raise KeyboardInterrupt
    with pytest.raises(KeyboardInterrupt):capture.record(CONFIG,interrupt)
    assert capture.process is None and capture.metrics['worker_reaped']
    assert signal.getsignal(signal.SIGINT)==previous


def test_ctrl_c_during_process_startup_does_not_orphan_child(worker,monkeypatch):
    from app.voice import capture as module
    capture=supervisor(worker,'normal',monkeypatch)
    original=module.subprocess.Popen
    def interrupt_start(*args,**kwargs):
        process=original(*args,**kwargs)
        os.kill(os.getpid(),signal.SIGINT)
        return process
    monkeypatch.setattr(module.subprocess,'Popen',interrupt_start)
    with pytest.raises(KeyboardInterrupt):capture.record(CONFIG,lambda *a,**k:None)
    assert capture.process is None and capture.metrics['worker_reaped']


def test_cleanup_failure_keeps_error_state_and_blocks_recapture(worker,monkeypatch):
    capture=supervisor(worker,'hang',monkeypatch)
    device=AudioDevice();device.capture=capture
    original=capture._cleanup
    monkeypatch.setattr(capture,'_cleanup',lambda process:(_ for _ in ()).throw(VoiceError('still releasing')))
    session=VoiceSession(SimpleNamespace(backend_url='http://localhost',output=lambda _:None),device)
    try:
        session.run()
        assert session.state=='error' and capture.process is not None
        with pytest.raises(VoiceError,match='still releasing'):capture.record(CONFIG,lambda *a,**k:None)
    finally:
        original(capture.process)
        capture.process=None


def test_device_delegates_capture_and_keeps_vad_configuration(worker,monkeypatch):
    device=AudioDevice(microphone=3,threshold=.012,silence_seconds=1.8)
    capture=supervisor(worker,'normal',monkeypatch)
    device.capture=capture
    assert decode_wav(device.record(lambda *a,**k:None)).rate==16000
    assert (device.microphone,device.threshold,device.silence_seconds)==(3,.012,1.8)


def test_production_worker_protocol_with_synthetic_audio_driver(tmp_path,monkeypatch):
    root=Path(__file__).resolve().parents[2]
    wrapper=tmp_path/'driver_fixture.py'
    wrapper.write_text(f'''
import sys,runpy
from types import SimpleNamespace
sys.path[:0]=[{str(root)!r},{str(root/'backend')!r}]
from scripts.voice import AudioDevice
class Input:
    calls=0
    def start(self):pass
    def read(self,n):
        self.calls+=1
        return (b'\\x00\\x10'*n if self.calls<=5 else b'\\0\\0'*n),False
    def abort(self):pass
    def close(self):pass
AudioDevice._driver=staticmethod(lambda:SimpleNamespace(RawInputStream=lambda **kw:Input()))
runpy.run_path({str(root/'scripts/audio_capture_worker.py')!r},run_name='__main__')
''')
    capture=CaptureSupervisor(capture_seconds=3)
    monkeypatch.setattr(capture,'_command',lambda:[sys.executable,'-I','-u',str(wrapper)])
    result=capture.record(CONFIG,lambda *a,**k:None)
    assert decode_wav(result,microphone=True).duration>0
    assert capture.last_speech_end_at is not None
    assert capture.process is None and capture.metrics['worker_reaped']


@pytest.mark.parametrize('language',['en','hi','hinglish','auto'])
def test_session_does_not_transcribe_or_announce_idle_until_capture_cleanup(worker,monkeypatch,language):
    device=AudioDevice();device.capture=supervisor(worker,'stop_hang',monkeypatch)
    states=[]
    cli=SimpleNamespace(backend_url='http://127.0.0.1',output=lambda _:None)
    session=VoiceSession(cli,device,language=language,event_sink=lambda event:states.append(event.state))
    session.run()
    assert session.state=='idle' and session.language==language
    assert device.capture.metrics['worker_reaped']
    assert 'transcribing' not in states and states[-1]=='idle'
