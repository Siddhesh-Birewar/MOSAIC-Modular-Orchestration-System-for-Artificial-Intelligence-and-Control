"""Synthetic integration only; no model, device or owner records."""
import json
from uuid import uuid4
from app.main import create_app
from backend.tests.client import TestClient
from backend.tests.test_i02_text_only import settings, TextRuntime
from backend.tests.test_backend import AUTH_HEADERS
from backend.tests.test_personal_productivity import configured, AUTH


def test_session_handshake_is_authenticated_stable_and_changes_on_restart():
    instances=[]
    for _ in range(2):
        with TestClient(create_app(settings(),TextRuntime())) as client:
            assert client.get('/integration/session').status_code==401
            first=client.get('/integration/session',headers=AUTH_HEADERS).json()
            assert first==client.get('/integration/session',headers=AUTH_HEADERS).json()
            instances.append(first['instance_id'])
    assert instances[0]!=instances[1]


def test_completed_response_is_canonical_and_readable_before_done():
    with TestClient(create_app(settings(),TextRuntime()),headers=AUTH_HEADERS) as client:
        stream=client.post('/chat/stream',json={'message':'Explain local systems.','text_only':True}).text
        done=json.loads(stream.split('event: done\ndata: ')[1].split('\n\n')[0])
        stored=client.get('/conversations/'+done['conversation_id']).json()
        assert done['completed_response']==stored['messages'][-1]


def test_note_request_receipt_survives_retry_and_restart_without_duplicate(tmp_path):
    path=tmp_path/'synthetic.sqlite3';key=str(uuid4())
    headers={**AUTH,'X-Mosaic-Note-Request':key}
    body={'title':'Synthetic note','content':'Verified readback'}
    with TestClient(configured(path,scheduler=False)) as client:
        saved=client.post('/library/notes',headers=headers,json=body).json()
        assert client.get('/library/notes/'+saved['id'],headers=AUTH).json()['content']==body['content']
    with TestClient(configured(path,scheduler=False)) as client:
        retried=client.post('/library/notes',headers=headers,json=body).json()
        assert retried['id']==saved['id'] and retried['duplicate']
        assert len(client.get('/library/notes',headers=AUTH).json()['notes'])==1
        assert client.post('/library/notes',headers=headers,json={**body,'content':'Changed'}).status_code==409


def test_isolated_sentence_speech_uses_existing_segmenter_and_keeps_tools_disabled():
    from app.models.ollama_client import StreamEvent
    class Sentences(TextRuntime):
        async def stream_chat(self,model,messages,keep_alive='5m',tools=None,**options):
            self.definitions=tools
            yield StreamEvent(content='First safe sentence. ')
            yield StreamEvent(content='Second safe sentence. ')
            yield StreamEvent(done=True,tool_calls=[])
    for mode in ('stable','balanced'):
        runtime=Sentences()
        with TestClient(create_app(settings(),runtime),headers=AUTH_HEADERS) as client:
            body={'message':'Explain local systems.','text_only':True,'speech_segments':True,
                  'voice_tools':False,'voice_language':'en','voice_playback':mode}
            response=client.post('/chat/stream',json=body)
            assert response.status_code==200
            assert 'event: speech_segment' in response.text and 'event: done' in response.text
            assert runtime.definitions==[]
            frames=[(block.split('\n')[0],json.loads(block.split('data: ')[1])) for block in response.text.strip().split('\n\n')]
            segments=[data for event,data in frames if event=='event: speech_segment']
            assert [s['sequence'] for s in segments]==list(range(1,len(segments)+1))
            assert all(s['language']=='en' and s['safety'] in ('tool_free','completed_orchestration') for s in segments)
            assert 'First safe sentence.' in ' '.join(s['text'] for s in segments)
            assert client.post('/chat/stream',json={**body,'voice_tools':True}).status_code==422
