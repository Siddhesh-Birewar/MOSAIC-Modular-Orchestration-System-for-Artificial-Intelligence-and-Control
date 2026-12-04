"""No hardware, real inference, persistent database or model downloads."""

import asyncio
import json
from types import SimpleNamespace

import httpx
import pytest

from app.core.config import Settings
from app.knowledge.errors import CLIHTTPError
from app.main import create_app
from app.models.ollama_client import OllamaClient, StreamEvent
from app.voice.audio import encode_wav
from backend.tests.client import TestClient
from scripts.chat import MosaicCLI
from scripts.voice import VoiceSession

LEGACY = {'capabilities': ['completion', 'tools', 'thinking'],
          'model_info': {'general.architecture': 'gpt-oss'}}
DETAIL = 'Selected reasoning mode is not advertised by the installed model'


@pytest.mark.parametrize('metadata,expected', [
    (LEGACY, ['low', 'medium', 'high']),
    ({**LEGACY, 'thinking': {'values': ['medium']}}, ['medium']),
    ({**LEGACY, 'thinking': {'values': ['low', True, {}, 'invalid']}}, ['low']),
    ({**LEGACY, 'thinking': None}, []),
    ({**LEGACY, 'thinking': {'values': 'low'}}, []),
    ({**LEGACY, 'thinking': {'values': []}}, []),
    ({**LEGACY, 'remote_host': 'remote.invalid'}, []),
    ({**LEGACY, 'remote_model': 'remote-model'}, []),
    ({**LEGACY, 'capabilities': ['completion']}, []),
    ({**LEGACY, 'capabilities': 'thinking'}, []),
    ({**LEGACY, 'model_info': {'general.architecture': 'unknown'}}, []),
    ({'name': 'gpt-oss:20b', 'capabilities': ['thinking']}, []),
])
def test_thinking_metadata_compatibility(monkeypatch, metadata, expected):
    async def request(self, method, path, **kwargs):
        assert (method, path, kwargs['json']) == ('POST', '/api/show', {'model': 'local:tag'})
        return metadata
    monkeypatch.setattr(OllamaClient, '_request', request)
    assert asyncio.run(OllamaClient('http://localhost:11434').thinking_levels('local:tag')) == expected


def test_legacy_metadata_voice_low_reaches_inference_once_with_auth_and_one_turn():
    class Model(OllamaClient):
        calls = 0

        async def _request(self, method, path, **kwargs):
            assert path == '/api/show'
            return LEGACY

        async def list_models(self):
            return [{'name': 'gpt-oss:20b'}]

        async def running_models(self):
            return []

        async def stream_chat(self, model, messages, keep_alive, tools=None, think=None):
            self.calls += 1
            assert think == 'low' and tools == []
            yield StreamEvent(content='The blue notebook has twenty-three pages.')
            yield StreamEvent(done=True)

    model = Model('http://localhost:11434')
    auth = {'Authorization': 'Bearer ' + 'v'*40}
    settings = Settings(api_token='v'*40, database_path=':memory:', neural_warmup=False,
                        automation_enabled=False)
    with TestClient(create_app(settings, model)) as client:
        cid = client.post('/conversations', headers=auth, json={}).json()['id']
        body = {'conversation_id': cid, 'message': 'Repeat the synthetic notebook sentence.',
                'voice_mode': True, 'voice_language': 'en', 'voice_tools': False,
                'voice_playback': 'stable', 'reasoning': 'low'}
        assert client.post('/chat/stream', json=body).status_code == 401
        response = client.post('/chat/stream', headers=auth, json=body)
        assert response.status_code == 200
        assert response.text.count('event: speech_segment') == 1
        assert 'event: done' in response.text and 'event: error' not in response.text
        history = client.get('/conversations/'+cid, headers=auth).json()['messages']
        assert [m['role'] for m in history] == ['user', 'assistant']
        assert model.calls == 1


@pytest.mark.parametrize('mode', ['stable', 'fast', 'balanced'])
@pytest.mark.parametrize('status,detail,category', [
    (422, DETAIL, 'reasoning_mode_unsupported'),
    (401, 'private-secret', 'authentication_required'),
    (422, {'private': 'private-secret'}, 'invalid_request'),
    (503, 'private-secret', 'model_unavailable'),
])
def test_voice_stream_http_failure_preserves_safe_category_and_never_synthesizes(mode, status, detail, category):
    calls, output = [], []
    wav = encode_wav(b'\0\0'*1600)

    class ErrorBody(httpx.SyncByteStream):
        def __iter__(self):
            # Exercise an unread/chunked response, not an already buffered JSON response.
            body = json.dumps({'detail': detail}).encode()
            yield body[:10]
            yield body[10:]

    def request(req):
        calls.append(req.url.path)
        assert req.headers['Authorization'] == 'Bearer synthetic-token'
        if req.url.path == '/voice/transcribe':
            return httpx.Response(200, json={'text': 'Synthetic notebook example.', 'language': 'en'})
        if req.url.path == '/chat/stream':
            payload = json.loads(req.content)
            assert payload['voice_language'] == 'en' and payload['reasoning'] == 'low'
            return httpx.Response(status, stream=ErrorBody())
        assert req.url.path.startswith('/voice/cancel/')
        return httpx.Response(200, json={})

    with httpx.Client(transport=httpx.MockTransport(request)) as client:
        cli = MosaicCLI('http://localhost', token='synthetic-token', client=client,
                        input_fn=lambda _: 'y', output_fn=output.append)
        voice = VoiceSession(cli, SimpleNamespace(record=lambda _: wav), language='en')
        voice.playback_mode = mode
        voice.reasoning = 'low'
        voice.transcript_preview = True
        voice.run()
        assert voice.metrics['http_error'] == {'status': status, 'category': category}
        assert any(str(status) in line and category in line for line in output)
        assert 'private-secret' not in '\n'.join(output)
        assert '/voice/synthesize' not in calls and calls.count('/chat/stream') == 1
        assert voice.state == 'idle' and not voice.continuous


def test_stream_error_body_is_bounded_and_unknown_detail_is_not_retained():
    class HugeBody(httpx.SyncByteStream):
        def __iter__(self):
            yield b'{"detail":"' + b'private-secret'*10000 + b'"}'
    response = httpx.Response(422, stream=HugeBody())
    try:
        error = CLIHTTPError.from_stream(response)
        assert error.category == 'invalid_request'
        assert 'private-secret' not in str(error)
    finally:
        response.close()
