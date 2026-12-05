"""No service/model/hardware calls: cancellable transport and diagnostic privacy."""
import asyncio
import threading
import time
import json
from types import SimpleNamespace

import httpx
import pytest

from app.capture import CaptureError
from scripts.capture_transport import CaptureTransport


def test_cancel_during_response_headers_closes_task_without_waiting_for_timeout(monkeypatch):
    ready=threading.Event();closed=threading.Event();cancel=threading.Event()
    class Transport(CaptureTransport):
        async def _request(self,audio):
            ready.set()
            try:await asyncio.Event().wait()
            finally:closed.set()
    transport=Transport('http://127.0.0.1:8002','synthetic-token');errors=[]
    def run():
        try:transport.transcribe(b'audio',cancel)
        except CaptureError as exc:errors.append(str(exc))
    thread=threading.Thread(target=run);thread.start();assert ready.wait(2)
    started=time.monotonic();cancel.set();thread.join(1)
    assert not thread.is_alive() and closed.is_set() and errors==['capture_cancelled']
    assert time.monotonic()-started<1


@pytest.mark.parametrize('status,category',[(401,'capture_authentication_failed'),(503,'capture_backend_deferred'),(302,'capture_transcription_failed')])
def test_error_categories_and_redirect_do_not_release_contents(monkeypatch,status,category):
    original=httpx.AsyncClient;calls=[]
    def handler(request):
        calls.append(request);assert request.url.params['language']=='en'
        return httpx.Response(status,json={'detail':'private raw content'},headers={'Location':'https://remote.invalid'})
    monkeypatch.setattr('scripts.capture_transport.httpx.AsyncClient',lambda **kwargs:original(transport=httpx.MockTransport(handler),**kwargs))
    with pytest.raises(CaptureError,match=category) as exc:
        CaptureTransport('http://localhost:8002','synthetic-token').transcribe(b'audio',threading.Event())
    assert len(calls)==1 and 'private' not in str(exc.value)


def test_known_secret_in_timestamp_span_is_withheld(monkeypatch):
    original=httpx.AsyncClient
    def handler(request):return httpx.Response(200,json={'text':'safe','segments':[{'text':'synthetic-token'}]})
    monkeypatch.setattr('scripts.capture_transport.httpx.AsyncClient',lambda **kwargs:original(transport=httpx.MockTransport(handler),**kwargs))
    with pytest.raises(CaptureError,match='capture_transcript_rejected'):
        CaptureTransport('http://localhost:8002','synthetic-token').transcribe(b'audio',threading.Event())


def test_resource_preflight_reads_only_auth_contracts_and_never_low_budget(tmp_path,monkeypatch):
    original=httpx.Client;calls=[]
    def handler(request):
        calls.append((request.method,request.url.path))
        assert request.headers['Authorization']=='Bearer synthetic-token'
        return httpx.Response(200,json={'stt_ready':True} if request.url.path=='/voice/status' else
            {'policy':{'reserve_bytes':1,'local_voice_budget_bytes':1,'minimum_storage_bytes':1}})
    monkeypatch.setattr('scripts.capture_transport.httpx.Client',lambda **kwargs:original(transport=httpx.MockTransport(handler),**kwargs))
    t=CaptureTransport('http://127.0.0.1:8002','synthetic-token')
    t.monitor=SimpleNamespace(read=lambda:SimpleNamespace(memory_pressure='normal',available_bytes=24*1024**3))
    t.preflight(tmp_path)
    assert calls==[('GET','/resources'),('GET','/voice/status')]
    assert t.reserve==4*1024**3 and t.voice==1536*1024**2


def test_unicode_escaped_credential_echo_is_withheld(monkeypatch):
    original=httpx.AsyncClient
    escaped=''.join('\\u%04x'%ord(c) for c in 'synthetic-token')
    def handler(request):return httpx.Response(200,content=('{"text":"'+escaped+'"}').encode())
    monkeypatch.setattr('scripts.capture_transport.httpx.AsyncClient',lambda **kwargs:original(transport=httpx.MockTransport(handler),**kwargs))
    with pytest.raises(CaptureError,match='capture_transcript_rejected'):
        CaptureTransport('http://localhost:8002','synthetic-token').transcribe(b'audio',threading.Event())
