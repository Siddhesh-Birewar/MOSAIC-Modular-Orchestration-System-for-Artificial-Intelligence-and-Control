"""Synthetic OCR wire/privacy regressions; no installed model or service needed."""

import asyncio
import base64
import json

import httpx
import pytest

from app.knowledge.models import LocalKnowledgeModels
from app.knowledge.types import KnowledgeError

CANDIDATE = 'mosaic-glm-ocr:native-bf16-10-9-3'


def transport(monkeypatch, chat, *, capabilities=None, remote=False,
              installed='glm-ocr:latest', remote_model=False):
    calls = []
    original = httpx.AsyncClient

    def handle(request):
        calls.append(request)
        if request.url.path == '/api/tags':
            return httpx.Response(200, json={'models': [{'name': installed}]})
        if request.url.path == '/api/show':
            return httpx.Response(200, json={
                'capabilities': ['vision'] if capabilities is None else capabilities,
                **({'remote_host': 'synthetic.invalid'} if remote else {}),
                **({'remote_model': 'synthetic:cloud'} if remote_model else {}),
            })
        assert request.url.path == '/api/chat'
        return chat(request)

    def client(**kwargs):
        assert kwargs['trust_env'] is False and kwargs['timeout'] == 60
        return original(transport=httpx.MockTransport(handle), **kwargs)

    monkeypatch.setattr('app.knowledge.models.httpx.AsyncClient', client)
    return calls


def test_ocr_wire_contract_preserves_image_and_local_bounded_configuration(monkeypatch):
    image = base64.b64encode(b'synthetic-image-bytes').decode()
    calls = transport(monkeypatch, lambda _: httpx.Response(
        200, json={'message': {'content': ' Violet threshold 23 percent. '}}))
    result = asyncio.run(LocalKnowledgeModels('http://127.0.0.1:11434').ocr(image))
    assert result == 'Violet threshold 23 percent.'
    assert [r.url.path for r in calls] == ['/api/tags', '/api/show', '/api/chat']
    assert json.loads(calls[-1].content) == {
        'model': 'glm-ocr:latest', 'stream': False, 'keep_alive': 0,
        'messages': [{'role': 'user', 'content': 'Text Recognition:', 'images': [image]}],
        'options': {'temperature': 0, 'num_predict': 2048},
    }


@pytest.mark.parametrize('failure,code,status', [
    ('runner', 'knowledge_model_unavailable', 503),
    ('timeout', 'knowledge_model_timeout', 504),
    ('invalid_json', 'knowledge_model_unavailable', 503),
])
@pytest.mark.parametrize('model', ['glm-ocr:latest', CANDIDATE])
def test_ocr_upstream_failure_stays_private_and_is_not_retried(monkeypatch, caplog, failure, code, status, model):
    canary = 'SYNTHETIC_PRIVATE_UPSTREAM_CONTENT'

    def chat(request):
        if failure == 'timeout':
            raise httpx.ReadTimeout(canary, request=request)
        if failure == 'invalid_json':
            return httpx.Response(200, text=canary)
        return httpx.Response(500, json={'error': 'check_tensor_dims: wrong shape ' + canary})

    calls = transport(monkeypatch, chat, installed=model)
    with pytest.raises(KnowledgeError) as caught:
        asyncio.run(LocalKnowledgeModels('http://127.0.0.1:11434', ocr_model=model).ocr('synthetic-base64'))
    assert caught.value.code == code and caught.value.status == status
    assert canary not in str(caught.value) and canary not in caplog.text
    assert [r.url.path for r in calls].count('/api/chat') == 1


@pytest.mark.parametrize('capabilities,remote', [([], False), (['vision'], True)])
def test_ocr_rejects_missing_vision_or_remote_model_before_dispatch(monkeypatch, capabilities, remote):
    def forbidden(_):
        pytest.fail('Unsupported OCR model must not receive an image')

    calls = transport(monkeypatch, forbidden, capabilities=capabilities, remote=remote)
    with pytest.raises(KnowledgeError, match='ocr_unsupported'):
        asyncio.run(LocalKnowledgeModels('http://127.0.0.1:11434').ocr('synthetic-base64'))
    assert [r.url.path for r in calls] == ['/api/tags', '/api/show']


@pytest.mark.parametrize('name', [
    '', ' ', 'glm-ocr:latest\n', 'model name', '../model', 'a/../model',
    '/tmp/model.gguf', r'C:\models\ocr', 'http://127.0.0.1:11434/model',
    'https://ollama.com/model', 'registry.ollama.ai/model', 'host:11434/model',
    'registry/library/model', 'model@sha256:abc', 'model:cloud', 'model:CLOUD',
    'model-cloud:latest', 'model:cloud-bf16', 'a' * 129,
])
def test_invalid_ocr_selector_fails_at_configuration_and_client_boundary(monkeypatch, name):
    from app.core.config import Settings

    monkeypatch.setenv('MOSAIC_OCR_MODEL', name)
    for construct in (Settings.from_env, lambda: Settings(ocr_model=name),
                      lambda: LocalKnowledgeModels('http://127.0.0.1:11434', ocr_model=name)):
        with pytest.raises(ValueError, match='^Invalid local OCR model identifier$'):
            construct()


@pytest.mark.parametrize('name', ['glm-ocr:latest', CANDIDATE, 'local-owner/ocr:bf16', 'ocr'])
def test_startup_selector_defaults_and_environment_wiring(monkeypatch, name):
    from dataclasses import replace
    from app.core.config import Settings
    from app.main import create_app
    from backend.tests.client import TestClient

    monkeypatch.delenv('MOSAIC_OCR_MODEL', raising=False)
    assert Settings.from_env().ocr_model == Settings().ocr_model == 'glm-ocr:latest'
    monkeypatch.setenv('MOSAIC_OCR_MODEL', name)
    settings = replace(Settings.from_env(), database_path=':memory:', api_token='', guest_api_token='',
                       mcp_config_path='', tts_provider='macos', neural_warmup=False,
                       automation_enabled=False)
    with TestClient(create_app(settings)) as client:
        models = client.app.state.knowledge.models
        assert models.ocr_model == name
        assert models.model == settings.embedding_model
        assert client.app.state.knowledge.model_lock is client.app.state.inference_lock
        # Process configuration is captured once, not read on each OCR request.
        monkeypatch.setenv('MOSAIC_OCR_MODEL', 'different-local-model')
        assert models.ocr_model == name


def test_selected_ocr_model_is_used_for_discovery_show_and_inference(monkeypatch):
    calls = transport(monkeypatch, lambda _: httpx.Response(
        200, json={'message': {'content': 'Violet threshold 23 percent.'}}), installed=CANDIDATE)
    result = asyncio.run(LocalKnowledgeModels('http://127.0.0.1:11434', ocr_model=CANDIDATE).ocr('synthetic'))
    assert result == 'Violet threshold 23 percent.'
    assert [r.url.path for r in calls] == ['/api/tags', '/api/show', '/api/chat']
    assert all(json.loads(r.content)['model'] == CANDIDATE for r in calls[1:])
    body = json.loads(calls[-1].content)
    assert body['keep_alive'] == 0 and body['options'] == {'temperature': 0, 'num_predict': 2048}


def test_missing_selected_model_never_falls_back_or_downloads(monkeypatch):
    calls = transport(monkeypatch, lambda _: pytest.fail('Missing candidate must not infer'))
    with pytest.raises(KnowledgeError, match='ocr_model_missing'):
        asyncio.run(LocalKnowledgeModels('http://127.0.0.1:11434', ocr_model=CANDIDATE).ocr('synthetic'))
    assert [r.url.path for r in calls] == ['/api/tags']


@pytest.mark.parametrize('capabilities,remote,remote_model', [([], False, False),
    (['vision'], True, False), (['vision'], False, True)])
def test_selected_candidate_still_requires_local_vision(monkeypatch, capabilities, remote, remote_model):
    calls = transport(monkeypatch, lambda _: pytest.fail('Unsupported model must not receive an image'),
                      installed=CANDIDATE, capabilities=capabilities, remote=remote, remote_model=remote_model)
    with pytest.raises(KnowledgeError, match='ocr_unsupported'):
        asyncio.run(LocalKnowledgeModels('http://127.0.0.1:11434', ocr_model=CANDIDATE).ocr('synthetic'))
    assert [r.url.path for r in calls] == ['/api/tags', '/api/show']
