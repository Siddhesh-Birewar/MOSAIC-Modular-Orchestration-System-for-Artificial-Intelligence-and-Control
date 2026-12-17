"""Focused I02 safety gate; deterministic stream, no model or device services."""
import asyncio
from app.core.config import ModelRuntimeProfile, Settings
from app.main import create_app
from app.resources import ResourceBudgets
from app.models.ollama_client import StreamEvent
import pytest
from backend.tests.client import TestClient
from backend.tests.test_backend import FakeOllama, AUTH_HEADERS

class TextRuntime(FakeOllama):
    def __init__(self):
        super().__init__()
        self.definitions = None
    async def stream_chat(self, model, messages, keep_alive='5m', tools=None, think=None,
                          context_window=None, num_predict=None):
        self.definitions = tools
        self.runtime_options = {'context_window':context_window,'num_predict':num_predict,'think':think}
        self.calls.append(messages)
        yield StreamEvent(content='Safe text response.')
        yield StreamEvent(done=True,tool_calls=[])

def settings(enabled=True):
    return Settings(api_token='s'*40,database_path=':memory:',neural_warmup=False,automation_enabled=False,
                    resources=ResourceBudgets(enabled=enabled),allowed_roots=(),allowed_applications=())

def test_text_only_does_not_read_saved_memory_create_proposals_or_expose_tools(monkeypatch):
    import app.api.intelligence as api
    def forbidden(*args,**kwargs):raise AssertionError('No memory or automation in I02')
    monkeypatch.setattr(api,'retrieve_memories',forbidden)
    monkeypatch.setattr(api,'chat_proposal',forbidden)
    runtime=TextRuntime()
    with TestClient(create_app(settings(),runtime),headers=AUTH_HEADERS) as client:
        response=client.post('/chat/stream',json={'message':'Explain local-first systems.','text_only':True})
        assert response.status_code==200 and 'event: done' in response.text
        assert runtime.definitions==[] and not runtime.unloaded
        rows=client.get('/conversations').json()['conversations']
        stored=client.get('/conversations/'+rows[0]['id']).json()['messages']
        assert [v['role'] for v in stored]==['user','assistant']
        second=client.post('/chat/stream',json={'message':'A second bounded question.','text_only':True,'conversation_id':rows[0]['id']})
        assert 'event: done' in second.text
        assert [v['role'] for v in runtime.calls[-1][-3:]]==['user','assistant','user']
        assert runtime.calls[-1][-3]['content']=='Explain local-first systems.'

def test_text_only_requires_resource_policy_and_rejects_other_modalities():
    with TestClient(create_app(settings(False),TextRuntime()),headers=AUTH_HEADERS) as client:
        assert client.post('/chat/stream',json={'message':'hello','text_only':True}).status_code==503
        assert client.get('/conversations').json()['conversations']==[]
    with TestClient(create_app(settings(),TextRuntime()),headers=AUTH_HEADERS) as client:
        for field,value in [('voice_mode',True),('rag',True),('project_context',True),('reasoning','high'),('text_only','true')]:
            assert client.post('/chat/stream',json={'message':'hello','text_only':True,field:value}).status_code==422


@pytest.mark.parametrize('context_window',[2048,4096])
def test_isolated_light_model_profile_caps_ollama_request_and_reports_effective_context(context_window):
    from app.resources import HostSample
    runtime=TextRuntime()
    profile=ModelRuntimeProfile(context_window=context_window,max_output_tokens=128,prompt_safety_tokens=512,disable_thinking=True)
    configured=Settings(api_token='s'*40,database_path=':memory:',primary_model='qwen3:1.7b',
        allowed_models=('qwen3:1.7b',),model_profiles={'qwen3:1.7b':profile},neural_warmup=False,
        automation_enabled=False,allowed_roots=(),allowed_applications=(),
        resources=ResourceBudgets(enabled=True,model_mb={'qwen3:1.7b':3072}))
    class ReadyMonitor:
        def read(self):
            return HostSample(sampled_at=1,total_bytes=24*1024**3,available_bytes=10*1024**3,
                swap_used_bytes=0,cpu_percent=1,disk_free_bytes=100*1024**3,
                memory_pressure='normal',pressure_source='test')
    with TestClient(create_app(configured,runtime),headers=AUTH_HEADERS) as client:
        client.app.state.resources.monitor=ReadyMonitor()
        async def installed():return [{'name':'qwen3:1.7b'}]
        runtime.list_models=installed
        response=client.post('/chat/stream',json={'message':'Reply with exactly CALIBRATION OK.',
            'text_only':True,'model':'qwen3:1.7b'})
        assert response.status_code==200 and 'event: done' in response.text
        assert runtime.runtime_options=={'context_window':context_window,'num_predict':128,'think':False}
        done=[line for line in response.text.splitlines() if line.startswith('data:')][-1]
        assert 'effective_context_window_tokens' in done


def test_warm_only_profile_forwards_residency_guard_without_changing_token_limits():
    from app.api.intelligence import _model_request_options
    profile=ModelRuntimeProfile(4096,128,512,disable_thinking=True,require_resident=True)
    configured=Settings(model_profiles={'qwen3:1.7b':profile})
    options=asyncio.run(_model_request_options(TextRuntime(),configured,'qwen3:1.7b',
        [{'role':'user','content':'short synthetic prompt'}],None))
    assert options=={'context_window':4096,'num_predict':128,'require_resident':True}


@pytest.mark.parametrize('chunks,code',[
    ([StreamEvent(thinking_chars=30),StreamEvent(done=True,thinking_chars=12,metrics={'eval_count':12})],'model_reasoning_only'),
    ([StreamEvent(done=True,metrics={'eval_count':0})],'model_empty_response'),
    ([StreamEvent(thinking_chars=200),StreamEvent(done=True,metrics={'eval_count':128},done_reason='length')],'model_output_limit_no_content'),
])
def test_text_only_empty_model_turn_is_error_and_not_persisted(chunks,code):
    class EmptyRuntime(TextRuntime):
        async def stream_chat(self,*args,**kwargs):
            for chunk in chunks:yield chunk
    with TestClient(create_app(settings(),EmptyRuntime()),headers=AUTH_HEADERS) as client:
        response=client.post('/chat/stream',json={'message':'A bounded synthetic request','text_only':True})
        assert code in response.text
        assert 'event: done' not in response.text
        conversation=client.get('/conversations').json()['conversations'][0]['id']
        assert client.get('/conversations/'+conversation).json()['messages']==[]


def test_isolated_light_model_profile_rejects_prompt_overflow_before_model_request():
    from app.core.config import ModelRuntimeProfile
    from app.resources import HostSample
    runtime=TextRuntime()
    configured=Settings(api_token='s'*40,database_path=':memory:',primary_model='qwen3:1.7b',
        allowed_models=('qwen3:1.7b',),model_profiles={'qwen3:1.7b':ModelRuntimeProfile(4096,128,512)},
        neural_warmup=False,automation_enabled=False,allowed_roots=(),allowed_applications=(),
        resources=ResourceBudgets(enabled=True,model_mb={'qwen3:1.7b':3072}))
    class ReadyMonitor:
        def read(self):
            return HostSample(sampled_at=1,total_bytes=24*1024**3,available_bytes=10*1024**3,
                swap_used_bytes=0,cpu_percent=1,disk_free_bytes=100*1024**3,
                memory_pressure='normal',pressure_source='test')
    async def installed():return [{'name':'qwen3:1.7b'}]
    runtime.list_models=installed
    with TestClient(create_app(configured,runtime),headers=AUTH_HEADERS) as client:
        client.app.state.resources.monitor=ReadyMonitor()
        response=client.post('/chat/stream',json={'message':'é'*12000,'text_only':True,'model':'qwen3:1.7b'})
        assert 'model_prompt_context_budget' in response.text
        assert runtime.calls==[]


def test_isolated_light_model_profile_rejects_accumulated_conversation_context():
    from app.core.config import ModelRuntimeProfile
    from app.resources import HostSample
    runtime=TextRuntime()
    configured=Settings(api_token='s'*40,database_path=':memory:',primary_model='qwen3:1.7b',
        allowed_models=('qwen3:1.7b',),model_profiles={'qwen3:1.7b':ModelRuntimeProfile(4096,128,512)},
        neural_warmup=False,automation_enabled=False,allowed_roots=(),allowed_applications=(),
        resources=ResourceBudgets(enabled=True,model_mb={'qwen3:1.7b':3072}))
    class ReadyMonitor:
        def read(self):
            return HostSample(sampled_at=1,total_bytes=24*1024**3,available_bytes=10*1024**3,
                swap_used_bytes=0,cpu_percent=1,disk_free_bytes=100*1024**3,
                memory_pressure='normal',pressure_source='test')
    async def installed():return [{'name':'qwen3:1.7b'}]
    runtime.list_models=installed
    with TestClient(create_app(configured,runtime),headers=AUTH_HEADERS) as client:
        client.app.state.resources.monitor=ReadyMonitor()
        first=client.post('/chat/stream',json={'message':'a'*4000,'text_only':True,'model':'qwen3:1.7b'})
        assert 'event: done' in first.text
        conversation=client.get('/conversations').json()['conversations'][0]['id']
        second=client.post('/chat/stream',json={'message':'a'*4000,'text_only':True,
            'model':'qwen3:1.7b','conversation_id':conversation})
        assert 'model_prompt_context_budget' in second.text
        assert len(runtime.calls)==1


def test_private_note_synthesis_is_explicit_scoped_and_links_retrieved_sources():
    runtime=TextRuntime()
    from dataclasses import replace
    configured=replace(settings(),desktop_actions_enabled=True)
    with TestClient(create_app(configured,runtime),headers=AUTH_HEADERS) as client:
        source=client.post('/library/notes',json={'title':'Docker lecture','content':'Synthetic lecture source marker.'}).json()
        request={'message':'Summarize my saved Docker notes.','text_only':True}
        plain=client.post('/chat/stream',json=request)
        assert 'event: done' in plain.text
        assert 'Synthetic lecture source marker.' not in str(runtime.calls[-1])
        scoped=client.post('/chat/stream',headers={'X-Mosaic-Private-Knowledge':'1'},json=request)
        assert 'event: done' in scoped.text
        assert 'Synthetic lecture source marker.' in str(runtime.calls[-1])
        assert runtime.definitions==[]
        assert f'mosaic-source://notes/{source["id"]}' in scoped.text
        empty=client.post('/chat/stream',headers={'X-Mosaic-Private-Knowledge':'1'},
            json={'message':'Summarize my saved Rust notes.','text_only':True})
        assert 'no matching source text' in empty.text and 'event: done' in empty.text
        assert len(runtime.calls)==2
