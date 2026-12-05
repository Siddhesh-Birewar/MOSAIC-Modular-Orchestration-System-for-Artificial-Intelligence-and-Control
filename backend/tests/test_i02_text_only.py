"""Focused I02 safety gate; deterministic stream, no model or device services."""
from app.core.config import Settings
from app.main import create_app
from app.resources import ResourceBudgets
from app.models.ollama_client import StreamEvent
from backend.tests.client import TestClient
from backend.tests.test_backend import FakeOllama, AUTH_HEADERS

class TextRuntime(FakeOllama):
    def __init__(self):
        super().__init__()
        self.definitions = None
    async def stream_chat(self, model, messages, keep_alive='5m', tools=None):
        self.definitions = tools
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
