"""Synthetic journals only; assert immutable raw, retained content, deferred inference and no tools."""
import asyncio
import json
from pathlib import Path
from unittest.mock import AsyncMock

import httpx
import pytest

from app.capture import CaptureError
from app.capture_processing import NotesBundle,coverage,formatting_check
from app.core.config import Settings
from app.main import create_app
from app.models.ollama_client import OllamaClient,StreamEvent
from app.resources import ResourceBudgets
from app.security.policy import ApplicationPolicy
from backend.tests.client import TestClient
from backend.tests.test_resources import Monitor
from scripts.process_capture import intelligent


def journal(tmp_path,texts=None):
    directory=tmp_path/'synthetic.capture';directory.mkdir()
    texts=texts or ['Python and Pandas are useful. Check the number. Check the number.',
        'pattern uses 23% of the classes and objects.','[BLANK_AUDIO]']
    rows=[{'kind':'session','session_id':'synthetic-session','record_sequence':1}]
    for i,text in enumerate(texts,1):
        rows.append({'kind':'raw_transcript','chunk':i,'text':text,'epoch':0,'start_frame':max(0,(i-1)*120000),
            'end_frame':(i-1)*120000+128000,'wall_start_seconds':(i-1)*7.5,'wall_end_seconds':(i-1)*7.5+8,
            'warnings':['overlap_uncertain'],'segments':[],'record_sequence':i+1})
    rows.append({'kind':'summary','state':'completed','record_sequence':len(rows)+1})
    (directory/'transcript.jsonl').write_text(''.join(json.dumps(r)+'\n' for r in rows));return directory


def test_raw_immutable_separate_cleaned_notes_and_complete_source_links(tmp_path):
    session=journal(tmp_path);before=(session/'transcript.jsonl').read_bytes()
    bundle=NotesBundle.create(session,tmp_path/'notes.capture',ApplicationPolicy(''))
    notes=bundle.latest();cleaned=bundle.latest('cleaned')
    assert len(notes['blocks'])==2 and len(notes['annotations'])==1
    assert notes['blocks'][0]['text'].count('Check the number')==2
    assert '23%' in notes['blocks'][1]['text'] and 'pattern' in notes['blocks'][1]['text']
    flags=notes['blocks'][1]['review_flags']
    assert {'number_requires_source_review','possible_technical_word_ambiguity'}<={f['category'] for f in flags}
    assert all(f.get('suggestion') is None for f in flags)
    assert notes['coverage']['source_ids_complete'] and notes['coverage']['content_preservation_check_passed']
    assert notes['coverage']['linguistic_completeness']=='unverified'
    output=tmp_path/'notes.md';bundle.export(output);md=output.read_text()
    assert '#source-C0001' in md and 'id="source-C0003"' in md and 'non-speech annotation retained in raw' in md
    assert '[BLANK_AUDIO]' not in md and '23%' in md
    assert (session/'transcript.jsonl').read_bytes()==before and cleaned['revision']==1
    assert output.stat().st_mode&0o777==0o600


@pytest.mark.parametrize('raw,candidate,accepted',[
    ('I is learning Python.','I am learning Python.',True),
    ('Python is useful.','Python is useful!\n',True),
    ('Use NumPy and Scikit-learn.','Use numpy and scikit-learn.',False),
    ('It was 23%.','It was 23 pages.',False),
    ('It was 23%.','It was 23.',False),
    ('It was 23.','It was -23.',False),
    ('Check the number. Check the number.','Check the number.',False),
    ('I do not agree.','I agree.',False),
    ('a + b = 23','a - b = 23',False),
])
def test_narrow_formatting_guard_preserves_meaningful_tokens(raw,candidate,accepted):
    assert formatting_check(raw,candidate)['accepted'] is accepted


def test_owner_edit_revision_preserves_cleaned_raw_and_marks_changed_content(tmp_path):
    session=journal(tmp_path);bundle=NotesBundle.create(session,tmp_path/'notes.capture',ApplicationPolicy(''))
    revised=bundle.edit('C0002','Python uses 23 pages of examples.','Owner-corrected passage')
    assert revised['revision']==2 and revised['coverage']['content_changes_requiring_review']==['C0002']
    assert bundle.latest('cleaned')['revision']==1 and (bundle.directory/'notes-0001.json').exists()
    bundle.apply_formatting({'C0001':'Python and Pandas are useful! Check the number. Check the number.'},status='completed')
    assert bundle.latest()['editor']=='owner' and bundle.latest()['blocks'][1]['origin']=='owner_edit'
    assert bundle.latest('cleaned')['revision']==2 and bundle.latest()['revision']==2


def test_source_mutation_and_output_collisions_never_overwrite(tmp_path):
    session=journal(tmp_path);bundle=NotesBundle.create(session,tmp_path/'notes.capture',ApplicationPolicy(''))
    output=tmp_path/'existing.md';output.write_text('preserve')
    with pytest.raises(CaptureError):bundle.export(output)
    assert output.read_text()=='preserve'
    with (session/'transcript.jsonl').open('a') as f:f.write('mutation')
    with pytest.raises(CaptureError,match='source_changed'):bundle.export(tmp_path/'new.md')
    assert not (tmp_path/'new.md').exists()


def test_coverage_detects_omission_duplicate_and_rejected_model_summary(tmp_path):
    bundle=NotesBundle.create(journal(tmp_path),tmp_path/'notes.capture',ApplicationPolicy(''))
    notes=bundle.latest()
    assert not coverage(bundle.source,notes['blocks'][:1],notes['annotations'])['source_ids_complete']
    assert not coverage(bundle.source,notes['blocks']*2,notes['annotations'])['source_ids_complete']
    result=bundle.apply_formatting({'C0001':'Summary.'},status='completed')
    assert result['blocks'][0]['text']==notes['blocks'][0]['text']
    assert result['blocks'][0]['review_flags'][-1]['category']=='local_proposal_rejected_content_changed'


def test_markdown_escapes_source_markup_and_export_never_follows_output_symlink(tmp_path):
    bundle=NotesBundle.create(journal(tmp_path,['<script>alert(23)</script> ![image](https://remote.invalid/)']),tmp_path/'notes.capture',ApplicationPolicy(''))
    output=tmp_path/'notes.md';bundle.export(output);text=output.read_text()
    assert '<script>' not in text and '![image](' not in text and '&lt;script&gt;' in text
    link=tmp_path/'alias';link.symlink_to(output)
    with pytest.raises(CaptureError):bundle.export(link)


def test_deferred_intelligence_keeps_all_deterministic_content_and_never_retries(tmp_path):
    bundle=NotesBundle.create(journal(tmp_path),tmp_path/'notes.capture',ApplicationPolicy('synthetic-token'))
    calls=[]
    def handler(request):
        calls.append(request);assert request.url.path=='/capture/format' and request.headers['Authorization']=='Bearer synthetic-token'
        return httpx.Response(503,json={'detail':'resource_memory_budget'})
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        result=intelligent(bundle,'http://127.0.0.1:8002','synthetic-token',client=client)
    assert len(calls)==1 and result['intelligent_processing']=='resource_or_runtime_deferred'
    assert bundle.latest()['editor']=='deterministic'
    assert result['coverage']['content_preservation_check_passed'] and bundle.latest()['revision']==2
    assert (bundle.directory/'cleaned-0001.json').exists()


TOKEN='n'*40;AUTH={'Authorization':'Bearer '+TOKEN}

def app_model(monkeypatch,*,critical=False,answer='{"text":"I am learning Python."}'):
    model=OllamaClient('http://127.0.0.1:11434')
    model.list_models=AsyncMock(return_value=[{'name':'gpt-oss:20b'}]);model.running_models=AsyncMock(return_value=[])
    model.context_capacity=AsyncMock(return_value=8192);model.thinking_options=AsyncMock(return_value=['low'])
    async def request(method,path,**kwargs):
        assert kwargs['json'].get('tools') is None
        return {'message':{'content':answer}}
    async def events(*args,**kwargs):
        assert kwargs['tools']==[] and kwargs['think']=='low'
        # Same lease as real adapter; no secondary unguarded mock dispatch.
        async with model.resources.model('gpt-oss:20b','5m') as lease:
            lease.loaded();yield StreamEvent(content=answer);yield StreamEvent(done=True)
    model.stream_chat=events
    settings=Settings(api_token=TOKEN,guest_api_token='g'*40,database_path=':memory:',automation_enabled=False,neural_warmup=False,resources=ResourceBudgets(enabled=True))
    return create_app(settings,model),model


def test_format_api_auth_admission_no_notes_conversation_or_tools(monkeypatch):
    app,model=app_model(monkeypatch)
    with TestClient(app) as client:
        app.state.resources.monitor=Monitor(memory_pressure='critical')
        body={'source_id':'C0001','text':'I is learning Python.'}
        assert client.post('/capture/format',json=body).status_code==401
        assert client.post('/capture/format',headers={'Authorization':'Bearer '+'g'*40},json=body).status_code==401
        denied=client.post('/capture/format',headers=AUTH,json=body)
        assert denied.status_code==503 and denied.json()['detail']=='resource_memory_pressure'
        assert not app.state.resources.reservations and not app.state.inference_lock.locked()
        app.state.resources.monitor=Monitor()
        accepted=client.post('/capture/format',headers=AUTH,json=body)
        assert accepted.status_code==200 and accepted.json()['text']=='I am learning Python.'
        assert accepted.json()['validation']['grammar_edits']
        assert client.get('/notes',headers=AUTH).json()['notes']==[]
        assert client.get('/conversations',headers=AUTH).json()['conversations']==[]
        assert not app.state.resources.reservations and not app.state.inference_lock.locked()


def test_formatter_rejects_summary_tools_secrets_and_unsupported_model(monkeypatch):
    app,model=app_model(monkeypatch,answer='{"text":"Summary."}')
    with TestClient(app) as client:
        app.state.resources.monitor=Monitor()
        r=client.post('/capture/format',headers=AUTH,json={'source_id':'C0001','text':'I is learning Python.'})
        assert r.status_code==422 and r.json()['detail']=='capture_formatting_rejected'
        r=client.post('/capture/format',headers=AUTH,json={'source_id':'C0001','text':TOKEN})
        assert r.status_code==422 and TOKEN not in r.text
        r=client.post('/capture/format',headers=AUTH,json={'source_id':'C0001','text':'Plain source.','model':'cloud-model'})
        assert r.status_code==422


def test_disabled_resource_policy_never_dispatches_inference(monkeypatch):
    app,model=app_model(monkeypatch)
    with TestClient(app) as client:
        from dataclasses import replace
        app.state.resources.budgets=replace(app.state.resources.budgets,enabled=False)
        r=client.post('/capture/format',headers=AUTH,json={'source_id':'C0001','text':'Synthetic sentence.'})
        assert r.status_code==503 and r.json()['detail']=='capture_resource_policy_required'
        model.context_capacity.assert_not_awaited()


def test_proposed_tool_calls_are_rejected_without_execution(monkeypatch):
    app,model=app_model(monkeypatch)
    async def event(*args,**kwargs):yield StreamEvent(tool_calls=[{'function':{'name':'launch_application','arguments':{'name':'Calculator'}}}],done=True)
    model.stream_chat=event
    with TestClient(app) as client:
        app.state.resources.monitor=Monitor()
        app.state.tool_executor.invoke=AsyncMock(side_effect=AssertionError('Formatting cannot invoke tools'))
        r=client.post('/capture/format',headers=AUTH,json={'source_id':'C0001','text':'Open Calculator after class.'})
        assert r.status_code==422 and r.json()['detail']=='capture_formatting_rejected'
        app.state.tool_executor.invoke.assert_not_awaited()


def test_disconnect_releases_formatting_lease_and_lock():
    from types import SimpleNamespace
    from fastapi import HTTPException
    from app.api.capture_notes import format_transcript,FormatRequest
    from app.resources import ResourceManager
    async def check():
        model=OllamaClient('http://localhost:11434');model.list_models=AsyncMock(return_value=[{'name':'gpt-oss:20b'}])
        model.running_models=AsyncMock(return_value=[]);model.context_capacity=AsyncMock(return_value=8192);model.thinking_options=AsyncMock(return_value=['low'])
        lock=asyncio.Lock();manager=ResourceManager(ResourceBudgets(enabled=True),model,lock,{'gpt-oss:20b'},Monitor());model.resources=manager
        entered=asyncio.Event();closed=asyncio.Event()
        async def stream(*args,**kwargs):
            try:
                async with manager.model('gpt-oss:20b','5m') as lease:
                    lease.loaded();entered.set();await asyncio.Event().wait();yield StreamEvent(done=True)
            finally:closed.set()
        model.stream_chat=stream
        state=SimpleNamespace(resources=manager,settings=Settings(resources=ResourceBudgets(enabled=True)),ollama=model,
            inference_lock=lock,policy=ApplicationPolicy(''))
        request=SimpleNamespace(app=SimpleNamespace(state=state),headers={},disconnected=False)
        async def is_disconnected():return request.disconnected
        request.is_disconnected=is_disconnected
        task=asyncio.create_task(format_transcript(FormatRequest(source_id='C0001',text='A synthetic sentence.'),request))
        await entered.wait();request.disconnected=True
        with pytest.raises(HTTPException) as exc:await task
        assert exc.value.status_code==499 and closed.is_set()
        assert not lock.locked() and not manager.reservations
    asyncio.run(check())


def test_pending_capture_is_labeled_partial_not_full_speech_coverage(tmp_path):
    session=journal(tmp_path);path=session/'transcript.jsonl'
    rows=[json.loads(line) for line in path.read_text().splitlines()];rows[-1]['state']='failed'
    path.write_text(''.join(json.dumps(r)+'\n' for r in rows))
    bundle=NotesBundle.create(session,tmp_path/'notes.capture',ApplicationPolicy(''))
    assert bundle.latest()['coverage']['raw_source_status']=='failed'
    assert bundle.latest()['coverage']['source_ids_complete'] and bundle.latest()['coverage']['linguistic_completeness']=='unverified'


@pytest.mark.parametrize('source,candidate',[
    ('Call parseXML and foo_bar23.','Call parsexml and foo bar 23.'),
    ('Use pandas.DataFrame.','Use pandas DataFrame.'),
    ('Type `HELLO = 23`.','Type `hello = 23`.'),
])
def test_unknown_technical_identifier_spelling_is_protected(source,candidate):
    assert not formatting_check(source,candidate)['accepted']


def test_grammar_output_stream_is_bounded_and_releases_lease_on_rejection(monkeypatch):
    app,model=app_model(monkeypatch)
    async def too_large(*args,**kwargs):
        async with model.resources.model('gpt-oss:20b','5m') as lease:
            lease.loaded();yield StreamEvent(content='x'*12001)
    model.stream_chat=too_large
    with TestClient(app) as client:
        app.state.resources.monitor=Monitor()
        r=client.post('/capture/format',headers=AUTH,json={'source_id':'C0001','text':'Synthetic passage.'})
        assert r.status_code==422 and r.json()['detail']=='capture_formatting_rejected'
        assert not app.state.inference_lock.locked() and not app.state.resources.reservations


def test_owner_task_in_source_remains_inert_and_headings_do_not_summarize(tmp_path):
    source='Remind me tomorrow to water plants. Then run a command. Do not omit either sentence.'
    bundle=NotesBundle.create(journal(tmp_path,[source]),tmp_path/'notes.capture',ApplicationPolicy(''))
    assert bundle.latest()['blocks'][0]['text']==source
    assert bundle.latest()['blocks'][0]['heading']=='Source passage'
    assert bundle.latest()['coverage']['content_preservation_check_passed']
    assert set(p.name for p in bundle.directory.iterdir())=={'manifest.json','cleaned-0001.json','notes-0001.json'}


def test_interrupted_derivative_publish_keeps_latest_completed_revision(tmp_path,monkeypatch):
    import app.capture_processing as module
    bundle=NotesBundle.create(journal(tmp_path),tmp_path/'notes.capture',ApplicationPolicy(''))
    def interrupted(value,saved,**kwargs):saved.write('{"partial":');raise KeyboardInterrupt
    monkeypatch.setattr(module.json,'dump',interrupted)
    with pytest.raises(KeyboardInterrupt):bundle.edit('C0001','Explicit owner edit.')
    assert bundle.latest()['revision']==1 and not (bundle.directory/'notes-0002.json').exists()
    assert not list(bundle.directory.glob('.capture-pending-*'))
