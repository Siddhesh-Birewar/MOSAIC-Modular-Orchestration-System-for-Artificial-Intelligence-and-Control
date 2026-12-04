import json
from pathlib import Path
import subprocess
import sys
import threading
import time
from types import SimpleNamespace

import pytest
from backend.tests.client import TestClient

from app.core.config import Settings
from app.main import create_app
from app.models.ollama_client import StreamEvent
from app.voice.audio import VoiceError,decode_wav,encode_wav
from app.voice.playback import PlaybackLease
from scripts.voice import AudioDevice,PlaybackPacket,VoiceSession

WAV=encode_wav(b'\0\1'*1600)
AUTH={'Authorization':'Bearer '+'p'*40}


class Model:
    async def list_models(self):return [{'name':'gpt-oss:20b'}]
    async def running_models(self):return []
    async def stream_chat(self,*args,**kwargs):
        yield StreamEvent(content='First safe sentence. ')
        yield StreamEvent(content='Second safe sentence. ')
        yield StreamEvent(content='Last safe sentence. ')
        yield StreamEvent(done=True)


@pytest.mark.parametrize('mode',['stable','fast','balanced'])
@pytest.mark.parametrize('tools',[True,False])
def test_speech_eligibility_preserves_orchestration_and_mode(mode,tools):
    with TestClient(create_app(Settings(api_token='p'*40),Model())) as client:
        response=client.post('/chat/stream',headers=AUTH,json={'message':'Explain cache','voice_mode':True,'voice_tools':tools,'voice_playback':mode})
        events=[(v.split('\n')[0][7:],json.loads(v.split('data: ')[1])) for v in response.text.strip().split('\n\n')]
        speech=[(i,v) for i,(kind,v) in enumerate(events) if kind=='speech_segment']
        last_token=max(i for i,(kind,v) in enumerate(events) if kind=='token')
        assert len(speech)==3 and len({v['segment_id'] for i,v in speech})==3
        assert [v['sequence'] for i,v in speech]==[1,2,3]
        if tools or mode=='stable':assert speech[0][0]>last_token
        else:assert speech[0][0]<last_token


def session_fixture(mode,duplicate=False,drop=False):
    timing={};produced=[];played=[]
    class Response:
        content=WAV;headers={};status_code=200
        def raise_for_status(self):pass
    class Client:
        def post(self,*args,**kwargs):
            if '/synthesize' in args[0]:time.sleep(.005)
            return Response()
    class CLI:
        backend_url='http://localhost';client=Client();last_stream_failed=False
        def output(self,text):pass
        def _auth_headers(self):return AUTH
        def send_message(self,text,**kwargs):
            for seq in range(1,5):
                if kwargs.get('cancelled') and kwargs['cancelled'].is_set():break
                produced.append(seq)
                kwargs['speech_sink']({'sequence':3 if drop and seq==2 else seq,
                    'segment_id':f'turn:{1 if duplicate and seq==2 else seq}','text':f'Sentence {seq}.','language':'en'})
                time.sleep(.08 if seq==1 else .01)
            timing['llm_complete']=time.monotonic()
    class Device:
        def play_sequence(self,packets,emit):
            for packet in packets:
                if not played:
                    timing['first_playback']=time.monotonic();timing['produced_at_start']=len(produced)
                    emit('playback_started',playback_seconds=0)
                played.append(packet.segment_id)
                time.sleep(.025)
    session=VoiceSession(CLI(),Device());session.tools=False;session.playback_mode=mode
    session.prebuffer_seconds=.15;session.prebuffer_segments=2;session.eos=time.monotonic()
    return session,timing,played


@pytest.mark.parametrize('mode',['stable','fast','balanced'])
def test_bounded_ordered_playback_and_first_audio_metrics(mode):
    session,timing,played=session_fixture(mode)
    session._reply('Synthetic benchmark','en')
    assert played==['turn:1','turn:2','turn:3','turn:4']
    assert session.metrics['played_segments']==4
    assert session.metrics['duplicate_segments']==session.metrics['sequence_errors']==0
    assert session.metrics['time_to_first_audio_seconds'] is not None
    assert len(session.metrics['synthesis_latencies_seconds'])==4
    assert all(not t.is_alive() for t in session.pending_threads)
    if mode=='stable':assert timing['first_playback']>=timing['llm_complete']
    else:assert timing['first_playback']<timing['llm_complete']
    if mode=='balanced':assert timing['produced_at_start']>=2 and 2<=session.metrics['prebuffered_segments']<=3


@pytest.mark.parametrize('duplicate,drop',[(True,False),(False,True)])
def test_duplicate_or_missing_sequence_aborts_without_replaying(duplicate,drop):
    session,timing,played=session_fixture('fast',duplicate,drop)
    with pytest.raises(VoiceError):session._reply('Synthetic input','en')
    assert len(played)==len(set(played))
    assert session.metrics['duplicate_segments' if duplicate else 'sequence_errors']==1
    assert all(not t.is_alive() for t in session.pending_threads)


def test_balanced_short_reply_flushes_even_without_buffer_target():
    session,timing,played=session_fixture('balanced')
    def one(text,**kwargs):kwargs['speech_sink']({'sequence':1,'segment_id':'only:1','text':'Short.','language':'en'})
    session.cli.send_message=one;session.prebuffer_seconds=5;session.prebuffer_segments=3
    session._reply('Synthetic input','en')
    assert played==['only:1'] and session.metrics['prebuffered_segments']==1


def test_one_device_stream_across_segments_reports_actual_write_underruns(monkeypatch,tmp_path):
    monkeypatch.setenv('HOME',str(tmp_path));streams=[]
    class Stream:
        def __init__(self,**kwargs):self.writes=0;self.closed=False;streams.append(self)
        def start(self):pass
        def write(self,block):self.writes+=1;return self.writes==1
        def stop(self):pass
        def abort(self):pass
        def close(self):self.closed=True
    monkeypatch.setattr(AudioDevice,'_driver',staticmethod(lambda:SimpleNamespace(RawOutputStream=Stream)))
    events=[];audio=decode_wav(WAV)
    AudioDevice().play_sequence([PlaybackPacket('t:1',1,audio),PlaybackPacket('t:2',2,audio)],lambda kind,**k:events.append((kind,k)))
    assert len(streams)==1 and streams[0].closed
    assert [k for kind,k in events if kind=='playback_underrun']==[{'playback_seconds':0.0}]
    assert [k['segment_id'] for kind,k in events if kind=='segment_started']==['t:1','t:2']
    assert len([kind for kind,k in events if kind=='playback_started'])==1


def test_playback_owner_blocks_other_process_and_releases_on_error(monkeypatch,tmp_path):
    monkeypatch.setenv('HOME',str(tmp_path))
    code="from app.voice.playback import PlaybackLease; from app.voice.audio import VoiceError\ntry:\n with PlaybackLease(): raise SystemExit(3)\nexcept VoiceError: pass\n"
    with PlaybackLease():
        result=subprocess.run([sys.executable,'-c',code],capture_output=True,timeout=5)
        assert result.returncode==0
        with pytest.raises(VoiceError):
            with PlaybackLease():pass
    with pytest.raises(ValueError):
        with PlaybackLease():raise ValueError('Synthetic')
    with PlaybackLease():pass


def test_rate_change_closes_single_stream_and_releases_owner(monkeypatch,tmp_path):
    monkeypatch.setenv('HOME',str(tmp_path));streams=[]
    class Stream:
        def __init__(self,**kwargs):self.closed=False;streams.append(self)
        def start(self):pass
        def write(self,block):return False
        def abort(self):pass
        def close(self):self.closed=True
    monkeypatch.setattr(AudioDevice,'_driver',staticmethod(lambda:SimpleNamespace(RawOutputStream=Stream)))
    packets=[PlaybackPacket('t:1',1,decode_wav(WAV)),PlaybackPacket('t:2',2,decode_wav(encode_wav(b'\0\0'*1600,24000)))]
    with pytest.raises(VoiceError,match='sample rate changed'):
        AudioDevice().play_sequence(packets,lambda *a,**k:None)
    assert len(streams)==1 and streams[0].closed
    with PlaybackLease():pass


def test_stable_is_default_and_controls_do_not_disable_tools():
    from scripts.chat import MosaicCLI
    output=[]
    cli=MosaicCLI('http://localhost',client=SimpleNamespace(),output_fn=output.append)
    cli.command('/playback')
    assert cli.voice_session.playback_mode=='stable' and cli.voice_session.tools
    cli.command('/playback balanced');cli.command('/prebuffer 2');cli.command('/buffer-segments 3')
    assert cli.voice_session.playback_mode=='balanced' and cli.voice_session.prebuffer_seconds==2 and cli.voice_session.prebuffer_segments==3
    assert cli.voice_session.tools
