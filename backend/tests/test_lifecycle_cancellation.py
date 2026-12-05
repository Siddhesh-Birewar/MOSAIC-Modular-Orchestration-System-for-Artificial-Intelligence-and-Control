"""Deterministic queue cancellation; no microphones, models or owner services."""
import asyncio
from contextlib import asynccontextmanager
from types import SimpleNamespace
from uuid import uuid4,UUID

import pytest
from fastapi import HTTPException,Response

from app.api.voice import transcribe,cancel,voices,synthesize,SpeechRequest
from app.voice.audio import encode_wav,VoiceError
from app.voice.providers import Transcript
from scripts.voice import VoiceSession

WAV=encode_wav(b'\x00\x10'*1600)

class Request:
    def __init__(self,state):
        self.app=SimpleNamespace(state=state);self.headers={'content-type':'audio/wav','x-voice-session':str(uuid4())}
        self.disconnected=False
    async def stream(self):yield WAV
    async def is_disconnected(self):return self.disconnected

class Resources:
    def __init__(self):self.entries=0;self.active=0
    @asynccontextmanager
    async def transcription(self):
        self.entries+=1;self.active+=1
        try:yield
        finally:self.active-=1

class Provider:
    def __init__(self):self.calls=[]
    async def transcribe(self,*args):self.calls.append('transcribe');return Transcript('Synthetic speech.','en')
    async def voices(self):self.calls.append('voices');return []
    async def synthesize(self,*args):self.calls.append('synthesize');return WAV

@pytest.mark.parametrize('operation',['transcribe','voices','macos_synthesize'])
@pytest.mark.parametrize('stop',['cancel','disconnect'])
def test_queued_voice_operation_cancels_before_lock_or_provider_admission(operation,stop):
    async def run():
        provider=Provider();resources=Resources()
        state=SimpleNamespace(voice_lock=asyncio.Lock(),voice_requests={},voice_cancelled_sessions={},resources=resources,
            stt=provider,tts=provider,settings=SimpleNamespace(tts_provider='macos'),
            policy=SimpleNamespace(contains_secret=lambda _:False))
        request=Request(state)
        await state.voice_lock.acquire()
        def invoke(req):
            if operation=='transcribe':return transcribe(req,Response(),'en')
            if operation=='voices':return voices(req)
            return synthesize(SpeechRequest(text='Synthetic speech.'),req)
        task=asyncio.create_task(invoke(request))
        try:
            for _ in range(30):
                if state.voice_requests:break
                await asyncio.sleep(.005)
            assert state.voice_requests,'Queued work must register before awaiting the shared voice lock'
            assert provider.calls==[] and resources.entries==0
            if stop=='cancel':
                result=await cancel(UUID(request.headers['x-voice-session']),request)
                assert result['cancelled_requests']==1
            else:request.disconnected=True
            with pytest.raises(HTTPException) as exc:await asyncio.wait_for(task,.5)
            assert exc.value.status_code==(409 if stop=='cancel' else 499)
            assert not state.voice_requests and not provider.calls and not resources.active
        finally:
            if not task.done():task.cancel()
            await asyncio.gather(task,return_exceptions=True)
            state.voice_lock.release()
        # A fresh request recovers; cancelled work never executes after the lock releases.
        await invoke(Request(state))
        assert provider.calls==[{'transcribe':'transcribe','voices':'voices','macos_synthesize':'synthesize'}[operation]]
        assert resources.active==0 and not state.voice_requests
    asyncio.run(run())


def test_cli_does_not_report_idle_while_old_transport_is_alive():
    outputs=[]
    cli=SimpleNamespace(backend_url='http://localhost',output=outputs.append)
    def record(_):raise VoiceError('No speech detected')
    session=VoiceSession(cli,SimpleNamespace(record=record))
    session.pending_threads=[SimpleNamespace(is_alive=lambda:True)]
    session.run()
    assert session.state=='error' and 'still cancelling' in outputs[0]
    session.pending_threads=[]
    session.run()
    assert session.state=='idle'


def test_cli_transcription_interrupt_cancels_the_tagged_request_without_chat_or_audio():
    requests=[];outputs=[]
    class Client:
        def post(self,url,**kwargs):
            requests.append((url,kwargs))
            if url.endswith('/transcribe'):raise KeyboardInterrupt()
            return SimpleNamespace(status_code=200)
    cli=SimpleNamespace(backend_url='http://localhost',output=outputs.append,client=Client(),
        _auth_headers=lambda:{'Authorization':'Bearer '+'s'*40})
    session=VoiceSession(cli,SimpleNamespace(record=lambda _:WAV))
    session.run()
    assert session.state=='idle' and len(requests)==2
    tag=requests[0][1]['headers']['X-Voice-Session']
    assert requests[1][0].endswith('/voice/cancel/'+tag)
    assert requests[1][1]['headers']['Authorization']==requests[0][1]['headers']['Authorization']


def test_active_transcription_cancel_releases_admission_lock_and_provider_cleanup():
    async def run():
        resources=Resources();entered=asyncio.Event();cleaned=asyncio.Event()
        async def provider(*args):
            entered.set()
            try:await asyncio.Event().wait()
            finally:cleaned.set()
        state=SimpleNamespace(voice_lock=asyncio.Lock(),voice_requests={},voice_cancelled_sessions={},
            resources=resources,stt=SimpleNamespace(transcribe=provider),policy=SimpleNamespace(contains_secret=lambda _:False))
        request=Request(state);task=asyncio.create_task(transcribe(request,Response(),'en'))
        try:
            await asyncio.wait_for(entered.wait(),.5)
            assert resources.active==1 and state.voice_lock.locked()
            await cancel(UUID(request.headers['x-voice-session']),request)
            with pytest.raises(HTTPException) as exc:await asyncio.wait_for(task,.5)
            assert exc.value.status_code==409
            assert cleaned.is_set() and resources.active==0
            assert not state.voice_lock.locked() and not state.voice_requests
        finally:
            if not task.done():task.cancel()
            await asyncio.gather(task,return_exceptions=True)
    asyncio.run(run())
