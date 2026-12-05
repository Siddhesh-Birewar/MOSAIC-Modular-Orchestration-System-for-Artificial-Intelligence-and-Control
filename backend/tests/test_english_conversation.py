"""Synthetic English style/reasoning checks; no model, audio or service calls."""
import asyncio
import json

import httpx
import pytest

from app.core.config import Settings
from app.main import create_app
from app.models.ollama_client import OllamaClient, StreamEvent
from app.voice.response import repair_response
from backend.tests.client import TestClient

QWEN={'capabilities':['completion','thinking'],'model_info':{'general.architecture':'qwen3'}}

@pytest.mark.parametrize('extra,expected',[
    ({},[False,True]),({'remote_host':'cloud.invalid'},[]),
    ({'thinking':None},[]),({'thinking':{'values':[False,True,'low',0,{},'bogus']}},[False,True,'low']),
    ({'capabilities':['completion']},[]),({'model_info':{'general.architecture':'unknown'}},[]),
])
def test_boolean_thinking_requires_local_verified_capability(extra,expected):
    client=OllamaClient('http://localhost:11434')
    async def request(*args,**kwargs):return {**QWEN,**extra}
    client._request=request
    assert asyncio.run(client.thinking_options('local:tag'))==expected

@pytest.mark.parametrize('detail',[False,True])
def test_explicit_off_reaches_voice_stream_once_and_detail_is_not_truncated(detail):
    class Model(OllamaClient):
        calls=0
        async def _request(self,*args,**kwargs):return QWEN
        async def list_models(self):return [{'name':'qwen3:8b'}]
        async def running_models(self):return []
        async def stream_chat(self,model,messages,keep_alive,tools=None,think=None):
            self.calls+=1
            assert think is False and tools==[]
            instruction=messages[0]['content']
            assert 'one or two short complete sentences' in instruction
            assert 'not a word limit' in instruction and 'necessary complete answer' in instruction
            if detail:assert 'in detail' in messages[-1]['content']
            yield StreamEvent(content='A Python function is reusable code. '*8 if detail else 'A function is reusable code.')
            yield StreamEvent(done=True)
    model=Model('http://localhost:11434');token='e'*40;auth={'Authorization':'Bearer '+token}
    settings=Settings(primary_model='qwen3:8b',api_token=token,database_path=':memory:',automation_enabled=False,neural_warmup=False)
    with TestClient(create_app(settings,model)) as client:
        result=client.post('/chat/stream',headers=auth,json={'message':'Explain Python functions'+(' in detail, with examples.' if detail else ' briefly.'),'voice_mode':True,'voice_tools':False,'voice_language':'en','reasoning':'off'})
        assert result.status_code==200 and 'event: done' in result.text and 'event: error' not in result.text
        assert model.calls==1
        if detail:assert result.text.count('reusable code')>=8


def test_gpt_oss_off_is_rejected_without_inference():
    class Model(OllamaClient):
        async def _request(self,*args,**kwargs):return {'capabilities':['thinking'],'model_info':{'general.architecture':'gpt-oss'}}
        async def list_models(self):return [{'name':'gpt-oss:20b'}]
    token='e'*40
    with TestClient(create_app(Settings(api_token=token,database_path=':memory:',automation_enabled=False,neural_warmup=False),Model('http://localhost:11434'))) as client:
        r=client.post('/chat/stream',headers={'Authorization':'Bearer '+token},json={'message':'Synthetic English question.','voice_mode':True,'reasoning':'off'})
        assert r.status_code==422


def test_false_is_serialized_by_real_adapter_and_preserved_in_tool_free_repair(monkeypatch):
    captured=[];original=httpx.AsyncClient
    def handler(request):
        captured.append(json.loads(request.content))
        return httpx.Response(200,content=json.dumps({'message':{'content':'A synthetic answer.'},'done':True})+'\n')
    monkeypatch.setattr('app.models.ollama_client.httpx.AsyncClient',lambda **kwargs:original(transport=httpx.MockTransport(handler),**kwargs))
    async def check():
        model=OllamaClient('http://localhost:11434')
        chunks=[chunk async for chunk in model.stream_chat('local:tag',[{'role':'user','content':'Synthetic'}],think=False)]
        assert chunks[-1].done
        repaired=await repair_response(model,'local:tag','Synthetic English.','en','5m',3,False)
        assert repaired=='A synthetic answer.'
    asyncio.run(check())
    assert len(captured)==2 and all(row['think'] is False for row in captured)
    assert 'tools' not in captured[1]
