"""Real adapters wired to fake transports and disposable databases only."""
import asyncio
from dataclasses import replace
import json
from types import SimpleNamespace
from unittest.mock import AsyncMock

import httpx
import pytest

from app.core.config import Settings
from app.knowledge.types import KnowledgeError
from app.models.ollama_client import OllamaClient
from app.resources import ResourceBudgets, ResourceManager, MIB
from app.voice.diagnostics import VoiceDiagnosticError
from app.voice.neural import KokoroWorker
from backend.tests.test_resources import Monitor, Models, SAMPLE


def attach(client, *, exclusive=False, pressure='normal'):
    m=ResourceManager(ResourceBudgets(enabled=True,exclusive_ollama=exclusive),client,asyncio.Lock(),
        {'gpt-oss:20b','nomic-embed-text:latest','glm-ocr:latest'},Monitor(memory_pressure=pressure))
    client.resources=m
    return m


def test_actual_chat_adapter_denies_before_http_dispatch_and_preserves_error_category(monkeypatch):
    client=OllamaClient('http://localhost:11434');m=attach(client,pressure='critical')
    client.running_models=AsyncMock(return_value=[])
    client._request=AsyncMock(side_effect=AssertionError('No HTTP dispatch permitted'))
    async def check():
        with pytest.raises(KnowledgeError,match='resource_memory_pressure'):
            await client.chat('gpt-oss:20b',[{'role':'user','content':'Synthetic'}])
        client._request.assert_not_awaited()
        assert not m.reservations
    asyncio.run(check())


@pytest.mark.parametrize('exclusive,retention',[(False,'5m'),(True,'120s')])
def test_stream_uses_adaptive_retention_only_with_exclusive_control_and_closes(monkeypatch,exclusive,retention):
    state={'closed':False}
    class Response:
        def raise_for_status(self):pass
        async def aiter_lines(self):
            yield json.dumps({'message':{'content':'Synthetic.'}})
            await asyncio.Event().wait()
    class Context:
        async def __aenter__(self):return Response()
        async def __aexit__(self,*args):state['closed']=True
    class HTTP:
        def __init__(self,**kwargs):assert kwargs['trust_env'] is False
        async def __aenter__(self):return self
        async def __aexit__(self,*args):pass
        def stream(self,method,url,**kwargs):
            assert kwargs['json']['keep_alive']==retention
            return Context()
    monkeypatch.setattr('app.models.ollama_client.httpx.AsyncClient',HTTP)
    client=OllamaClient('http://localhost:11434');client.running_models=AsyncMock(return_value=[])
    m=attach(client,exclusive=exclusive)
    async def check():
        stream=client.stream_chat('gpt-oss:20b',[{'role':'user','content':'Synthetic'}])
        assert (await anext(stream)).content=='Synthetic.'
        assert sum(m.reservations.values())==512*MIB
        await stream.aclose()
        assert state['closed'] and not m.active and not m.reservations
    asyncio.run(check())


def test_api_resource_denial_has_no_duplicate_message_or_inference_and_unlocks():
    from backend.tests.client import TestClient
    from app.main import create_app
    client=OllamaClient('http://localhost:11434')
    client.list_models=AsyncMock(return_value=[{'name':'gpt-oss:20b'}])
    client.running_models=AsyncMock(return_value=[])
    client._request=AsyncMock(side_effect=AssertionError('No model dispatch'))
    config=Settings(api_token='z'*40,database_path=':memory:',neural_warmup=False,
                    automation_enabled=False,resources=ResourceBudgets(enabled=True))
    auth={'Authorization':'Bearer '+'z'*40}
    with TestClient(create_app(config,client)) as api:
        m=api.app.state.resources;m.monitor=Monitor(memory_pressure='critical')
        cid=api.post('/conversations',headers=auth,json={}).json()['id']
        result=api.post('/chat/stream',headers=auth,json={'message':'Synthetic example','conversation_id':cid,
            'voice_mode':True,'voice_tools':False})
        assert 'resource_memory_pressure' in result.text and 'event: done' not in result.text
        assert api.get('/conversations/'+cid,headers=auth).json()['messages']==[]
        assert not api.app.state.inference_lock.locked() and not m.reservations
        client._request.assert_not_awaited()


def test_neural_pressure_denial_does_not_stop_healthy_worker_and_releases_budget(monkeypatch):
    worker=KokoroWorker('/unused/python')
    worker.resources=ResourceManager(ResourceBudgets(enabled=True),Models(),asyncio.Lock(),set(),Monitor(memory_pressure='critical'))
    worker.process=SimpleNamespace(returncode=None)
    worker.info['state']='ready'
    worker._stop=AsyncMock()
    worker._start=AsyncMock()
    async def check():
        with pytest.raises(VoiceDiagnosticError) as exc:await worker.request({'text':'Synthetic'})
        assert exc.value.category=='memory_limit'
        worker._stop.assert_not_awaited();worker._start.assert_not_awaited()
        assert worker.pending==0 and not worker.lock.locked() and not worker.resources.reservations
    asyncio.run(check())


def test_neural_existing_higher_floor_remains_enforced(monkeypatch):
    worker=KokoroWorker('/unused/python',min_available_mb=8192)
    worker.resources=ResourceManager(ResourceBudgets(enabled=True),Models(),asyncio.Lock(),set(),Monitor())
    monkeypatch.setattr('app.voice.neural.psutil.virtual_memory',lambda:SimpleNamespace(available=7*1024*MIB))
    with pytest.raises(VoiceDiagnosticError):worker._memory_check('startup')


def test_knowledge_adapter_preserves_explicit_ocr_zero_retention():
    from app.knowledge.models import LocalKnowledgeModels
    m=ResourceManager(ResourceBudgets(enabled=True,exclusive_ollama=True),Models(),asyncio.Lock(),{'glm-ocr:latest'},Monitor())
    client=LocalKnowledgeModels('http://localhost:11434',resources=m)
    client.request=AsyncMock(return_value={'message':{'content':'Synthetic'}})
    async def check():
        await client.model_request('/api/chat',{'model':'glm-ocr:latest','keep_alive':0})
        assert client.request.await_args.args[1]['keep_alive']==0
        assert not m.active and not m.reservations and not m.owned
    asyncio.run(check())


def test_shared_policy_preparation_never_unloads_foreign_models():
    from app.api.intelligence import _prepare_model
    client=OllamaClient('http://localhost:11434');attach(client)
    client.running_models=AsyncMock(return_value=[{'name':'qwen3:8b'}])
    client.unload_model=AsyncMock()
    asyncio.run(_prepare_model(client,'gpt-oss:20b',('gpt-oss:20b','qwen3:8b')))
    client.unload_model.assert_not_awaited()


def test_ingest_deferral_preserves_ready_document_and_cached_duplicates():
    from backend.tests.client import TestClient
    from app.main import create_app
    from backend.tests.test_knowledge import LLM, Models as KnowledgeModels, collection, ingest
    config=Settings(api_token='k'*40,database_path=':memory:',neural_warmup=False,automation_enabled=False)
    with TestClient(create_app(config,LLM())) as client:
        service=client.app.state.knowledge;service.models=KnowledgeModels()
        cid=collection(client)
        original=ingest(client,cid);assert original.status_code==201
        previous=service.document(original.json()['id'])
        service.resources=ResourceManager(ResourceBudgets(enabled=True),Models(),asyncio.Lock(),set(),Monitor(memory_pressure='critical'))
        deferred=ingest(client,cid,b'New synthetic contents.',filename='second.txt')
        assert deferred.status_code==503 and deferred.json()['detail']=='resource_background_deferred'
        assert service.document(previous['id'])==previous
        count=client.app.state.database.connection.execute('select count(*) from knowledge_documents').fetchone()[0]
        assert count==1
        cached=ingest(client,cid)
        assert cached.status_code==201 and cached.json()['duplicate'] and cached.json()['id']==previous['id']


def test_project_deferral_leaves_published_state_and_sources_untouched(tmp_path):
    from backend.tests.client import TestClient
    from app.main import create_app
    from backend.tests.test_knowledge import LLM
    auth={'Authorization':'Bearer '+'p'*40}
    root=tmp_path/'source';root.mkdir();source=root/'sample.py';source.write_text('VALUE = 23\n')
    config=Settings(api_token='p'*40,database_path=':memory:',allowed_roots=(str(root),),
                    neural_warmup=False,automation_enabled=False)
    with TestClient(create_app(config,LLM())) as client:
        row=client.post('/projects',headers=auth,json={'name':'Fixture','root':str(root)}).json()
        service=client.app.state.knowledge
        before=client.app.state.projects.get(row['id'])
        service.resources=ResourceManager(ResourceBudgets(enabled=True),Models(),asyncio.Lock(),set(),Monitor(cpu_percent=99))
        result=client.post('/projects/'+row['id']+'/index',headers=auth)
        assert result.status_code==503 and result.json()['detail']=='resource_background_deferred'
        assert client.app.state.projects.get(row['id'])==before
        assert source.read_text()=='VALUE = 23\n'


def test_condition_poll_defers_then_recovers_without_delaying_or_replaying_due_notice():
    from backend.tests.client import TestClient
    from app.main import create_app
    from backend.tests.test_knowledge import LLM
    from backend.tests.test_automation import TOKEN, clocked,create,definition,dispatch,wait_for,history,display
    config=Settings(api_token=TOKEN,database_path=':memory:',neural_warmup=False)
    with TestClient(create_app(config,LLM())) as client:
        service,clock=clocked(client)
        policy=ResourceManager(ResourceBudgets(enabled=True),Models(),asyncio.Lock(),set(),Monitor(cpu_percent=99))
        service.resources=policy
        service.actions.system=AsyncMock(return_value={'percentage':10})
        condition=create(client,definition({'kind':'condition','metric':'battery','operator':'lt',
            'threshold':15,'poll_seconds':60},permissions=['notify','condition:battery']))
        due_before=service.store.get(condition['id'])['next_due']
        once=create(client,definition({'kind':'once','at':display(clock.now+30)}))
        dispatch(client,clock,60);wait_for(client,once,'succeeded')
        assert not history(client,condition)
        assert service.store.get(condition['id'])['next_due']==due_before
        service.actions.system.assert_not_awaited()
        assert len(history(client,once))==1 and policy.counts['background_deferred']>0
        policy.monitor.sample=replace(SAMPLE,cpu_percent=20)
        dispatch(client,clock);wait_for(client,condition,'succeeded')
        assert len(history(client,condition))==1 and len(history(client,once))==1


def test_native_request_telemetry_cannot_activate_from_ambient_providers(monkeypatch):
    """No native request logging/export even if the host configures OTel globally."""
    pytest.importorskip('fastapi.telemetry',reason='Older framework has no native telemetry')
    from opentelemetry import _logs
    from backend.tests.client import TestClient
    from app.main import create_app
    from backend.tests.test_knowledge import LLM
    monkeypatch.setenv('FASTAPI_OTEL_AUTO_CONFIGURE','true')
    monkeypatch.setattr(_logs,'get_logger_provider',lambda:object())
    def incompatible_logger(name,*,version=None,logger_provider=None,schema_url=None):
        raise AssertionError('Native request telemetry must remain disabled')
    monkeypatch.setattr(_logs,'get_logger',incompatible_logger)
    config=Settings(api_token='t'*40,database_path=':memory:',neural_warmup=False,
                    automation_enabled=False)
    with TestClient(create_app(config,LLM())) as client:
        assert client.get('/health').json()=={'status':'ok'}
        assert client.get('/resources').status_code==401
