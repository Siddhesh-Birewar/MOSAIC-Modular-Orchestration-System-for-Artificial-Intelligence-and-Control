"""Synthetic OCR wire/privacy regressions; no installed model or service needed."""

import asyncio
import base64
import json

import httpx
import pytest

from app.knowledge.models import LocalKnowledgeModels
from app.knowledge.types import KnowledgeError


def transport(monkeypatch, chat, *, capabilities=None, remote=False):
    calls = []
    original = httpx.AsyncClient

    def handle(request):
        calls.append(request)
        if request.url.path == '/api/tags':
            return httpx.Response(200, json={'models': [{'name': 'glm-ocr:latest'}]})
        if request.url.path == '/api/show':
            return httpx.Response(200, json={
                'capabilities': ['vision'] if capabilities is None else capabilities,
                **({'remote_host': 'synthetic.invalid'} if remote else {}),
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
def test_ocr_upstream_failure_stays_private_and_is_not_retried(monkeypatch, caplog, failure, code, status):
    canary = 'SYNTHETIC_PRIVATE_UPSTREAM_CONTENT'

    def chat(request):
        if failure == 'timeout':
            raise httpx.ReadTimeout(canary, request=request)
        if failure == 'invalid_json':
            return httpx.Response(200, text=canary)
        return httpx.Response(500, json={'error': 'check_tensor_dims: wrong shape ' + canary})

    calls = transport(monkeypatch, chat)
    with pytest.raises(KnowledgeError) as caught:
        asyncio.run(LocalKnowledgeModels('http://127.0.0.1:11434').ocr('synthetic-base64'))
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
