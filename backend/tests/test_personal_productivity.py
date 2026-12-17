"""Synthetic note/task/memory fixtures only. No real model, personal DB or native notifications."""
import asyncio
from datetime import datetime,timezone,timedelta
import json
from uuid import uuid4
from unittest.mock import AsyncMock

import pytest

from app.core.config import Settings
from app.database import Database, SCHEMA_VERSION
from app.main import create_app
from app.resources import ResourceBudgets
from backend.tests.client import TestClient
from backend.tests.test_knowledge import LLM,Models
from backend.tests.test_resources import Monitor
from backend.tests.test_automation import TOKEN,clocked,dispatch,wait_for,inbox,history,display

AUTH={'Authorization':'Bearer '+TOKEN}

def configured(path=':memory:',*,scheduler=True):
    return create_app(Settings(api_token=TOKEN,guest_api_token='guest-'+'z'*32,database_path=str(path),
        automation_enabled=scheduler,neural_warmup=False,resources=ResourceBudgets(enabled=True)),LLM())

@pytest.fixture
def client():
    with TestClient(configured()) as c:
        c.app.state.resources.monitor=Monitor()
        c.app.state.knowledge.models=Models()
        yield c


def create_note(client,**extra):
    result=client.post('/library/notes',headers=AUTH,json={'title':'Python study','content':'NumPy supports arrays. Review genuine repetition. Review genuine repetition.',**extra})
    assert result.status_code==201,result.text
    return result.json()


def create_task(client,**extra):
    result=client.post('/productivity/tasks',headers=AUTH,json={'title':'Review synthetic study','description':'Local task only.',**extra})
    assert result.status_code==201,result.text
    return result.json()


def capture_payload():
    return {'title':'Approved Capture notes','content':'Full synthetic passage. Full synthetic passage.',
        'tags':['Python','Study'],'approved':True,'capture':{'session_id':str(uuid4()),'raw_sha256':'a'*64,
        'notes_revision':3,'cleaned_revision':2,'notes_sha256':'b'*64,'checkpoints':[
            {'source_id':'C0001','record_sequence':5,'start_frame':0,'end_frame':128000,'text_sha256':'c'*64}]}}


def test_approved_capture_import_idempotency_revision_provenance_and_explicit_approval(client):
    body=capture_payload()
    denied=client.post('/library/capture-imports',headers=AUTH,json={**body,'approved':False})
    assert denied.status_code==403 and client.get('/notes',headers=AUTH).json()['notes']==[]
    first=client.post('/library/capture-imports',headers=AUTH,json=body)
    assert first.status_code==201;note=first.json()
    assert note['revision']==1 and note['capture']['notes_revision']==3 and note['tags']==['python','study']
    again=client.post('/library/capture-imports',headers=AUTH,json=body).json()
    assert again['id']==note['id'] and again['duplicate']
    changed=client.post('/library/capture-imports',headers=AUTH,json={**body,'content':'Unexpected changed import'})
    assert changed.status_code==409
    revisions=client.get('/library/notes/'+note['id']+'/revisions',headers=AUTH).json()['revisions']
    assert len(revisions)==1 and revisions[0]['capture']['raw_sha256']=='a'*64
    assert client.get('/notes/'+note['id'],headers=AUTH).json()['content']==body['content']


def test_subject_tags_exact_keywords_filters_archive_and_safe_export(client):
    subject=client.post('/learning/subjects',headers=AUTH,json={'name':'Synthetic subject'}).json()
    note=create_note(client,subject_id=subject['id'],tags=['Array','PYTHON'])
    other=create_note(client,title='Other',content='NumPyLike is not the exact keyword.')
    found=client.post('/library/notes/search',headers=AUTH,json={'query':'NumPy','mode':'keyword','subject_id':subject['id'],'tag':'PYTHON'})
    assert [r['id'] for r in found.json()['results']]==[note['id']]
    assert client.app.state.ollama.calls==0
    assert client.get('/library/notes',headers=AUTH,params={'q':'% OR 1=1 --'}).json()['notes']==[]
    assert client.get('/library/notes',headers=AUTH,params={'created_after':'2999-01-01T00:00:00Z'}).json()['notes']==[]
    assert client.get('/library/notes',headers=AUTH,params={'created_after':'2020-01-01T00:00:00'}).status_code==422
    archived=client.put('/library/notes/'+note['id']+'/archive',headers=AUTH,json={'revision':1,'archived':True}).json()
    assert archived['archived'] and archived['revision']==2
    assert all(n['id']!=note['id'] for n in client.get('/notes',headers=AUTH).json()['notes'])
    assert [n['id'] for n in client.get('/library/notes',headers=AUTH,params={'archived':True}).json()['notes']]==[note['id']]
    exported=client.get('/library/notes/'+note['id']+'/export',headers=AUTH)
    assert exported.status_code==200 and 'NumPy' in exported.text and exported.headers['cache-control']=='no-store'


def test_legacy_edits_share_history_and_stale_revisions_do_not_overwrite(client):
    note=create_note(client)
    legacy=client.put('/notes/'+note['id'],headers=AUTH,json={'title':'Legacy edit','content':'Keep both edits.'})
    assert legacy.status_code==200
    row=client.get('/library/notes/'+note['id'],headers=AUTH).json();assert row['revision']==2
    stale=client.put('/library/notes/'+note['id'],headers=AUTH,json={'revision':1,'title':'Stale','content':'Discard'})
    assert stale.status_code==409 and client.get('/notes/'+note['id'],headers=AUTH).json()['title']=='Legacy edit'
    revisions=client.get('/library/notes/'+note['id']+'/revisions',headers=AUTH).json()['revisions']
    assert [r['revision'] for r in revisions]==[1,2] and revisions[0]['content']==note['content']


def test_unknown_subject_note_links_and_secret_storage_fail_without_changes(client):
    assert client.post('/library/notes',headers=AUTH,json={'title':'Fixture','content':'Plain','subject_id':str(uuid4())}).status_code==404
    assert client.post('/productivity/tasks',headers=AUTH,json={'title':'Fixture','note_id':str(uuid4())}).status_code==404
    for route,body in [('/library/notes',{'title':'Secret','content':TOKEN}),('/productivity/tasks',{'title':'Secret','description':TOKEN})]:
        response=client.post(route,headers=AUTH,json=body);assert response.status_code==422 and TOKEN not in response.text
    assert client.get('/notes',headers=AUTH).json()['notes']==[]


def test_all_new_routes_owner_only_and_ai_cannot_self_activate(client):
    body={'title':'AI proposal','origin':'ai_proposal','state':'open','approved':True}
    assert client.post('/productivity/tasks',headers=AUTH,json=body).status_code==422
    for method,path,data in [('GET','/library/notes',None),('POST','/library/capture-imports',capture_payload()),
        ('GET','/productivity/tasks',None),('POST','/productivity/tasks',{'title':'Fixture'})]:
        for headers in ({},{'Authorization':'Bearer guest-'+'z'*32}):
            assert client.request(method,path,headers=headers,**({'json':data} if data else {})).status_code==401


def test_ai_task_proposal_inert_until_explicit_approval_and_basic_crud_needs_no_llm(client):
    task=create_task(client,origin='ai_proposal',priority='high',due_at='2030-01-01T12:00:00+05:30')
    assert task['state']=='proposed' and task['automation_id'] is None
    assert client.get('/automations',headers=AUTH).json()['automations']==[]
    assert client.post('/productivity/tasks/'+task['id']+'/complete',headers=AUTH,json={'revision':1}).status_code==403
    approved=client.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':True}).json()
    assert approved['state']=='open' and approved['approved_at'] and approved['revision']==2
    done=client.post('/productivity/tasks/'+task['id']+'/complete',headers=AUTH,json={'revision':2}).json()
    assert done['state']=='completed' and not done['reminder_enabled']
    assert client.app.state.ollama.calls==0


def test_task_due_requires_offset_and_priority_filter_is_exact(client):
    assert client.post('/productivity/tasks',headers=AUTH,json={'title':'Naive','due_at':'2030-01-01T12:00:00'}).status_code==422
    assert client.post('/productivity/tasks',headers=AUTH,json={'title':'Numeric','due_at':2000000000}).status_code==422
    note=create_note(client);task=create_task(client,note_id=note['id'],priority='high')
    assert task['note_revision']==1
    assert client.get('/productivity/tasks',headers=AUTH,params={'note_id':note['id'],'priority':'high'}).json()['tasks'][0]['id']==task['id']


def test_reminder_reuses_scheduler_inbox_once_and_cannot_bypass_task_state(client):
    service,clock=clocked(client);at=display(clock.now+60)
    task=create_task(client,origin='ai_proposal',remind_at=at)
    dispatch(client,clock,30);assert inbox(client)==[]
    approved=client.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':True})
    assert approved.status_code==200,approved.text
    row=approved.json();assert row['reminder_enabled'] and row['automation_id']
    aid=row['automation_id'];a=service.store.get(aid)
    for path in ('/enable','/run'):
        method='PUT' if path=='/enable' else 'POST'
        assert client.request(method,'/automations/'+aid+path,headers=AUTH,json={'revision':a['revision']}).status_code==409
    dispatch(client,clock,40)
    wait_for(client,{'id':aid},'succeeded')
    assert len(inbox(client))==1
    dispatch(client,clock,120);assert len(inbox(client))==1
    assert client.get('/productivity/tasks/'+row['id'],headers=AUTH).json()['reminder_state']=='notification_recorded'


def test_completing_or_editing_task_disarms_prior_reminder(client):
    service,clock=clocked(client)
    task=create_task(client,remind_at=display(clock.now+60))
    row=client.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':True}).json()
    done=client.post('/productivity/tasks/'+task['id']+'/complete',headers=AUTH,json={'revision':row['revision']})
    assert done.status_code==200 and not done.json()['reminder_enabled']
    dispatch(client,clock,120);assert not inbox(client)
    task=create_task(client,remind_at=display(clock.now+60))
    row=client.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':True}).json()
    updated=client.put('/productivity/tasks/'+row['id'],headers=AUTH,json={'revision':row['revision'],'title':'Edited','remind_at':display(clock.now+180)})
    assert updated.status_code==200 and not updated.json()['reminder_enabled']
    dispatch(client,clock,120);assert not inbox(client)


def test_scheduler_unavailable_preserves_task_without_false_activation():
    with TestClient(configured(scheduler=False)) as c:
        task=create_task(c,remind_at='2030-01-01T00:00:00Z',origin='ai_proposal')
        response=c.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':True})
        assert response.status_code==409
        row=c.get('/productivity/tasks/'+task['id'],headers=AUTH).json()
        assert row['state']=='proposed' and row['automation_id'] is None
        assert c.get('/automations',headers=AUTH).json()['automations']==[]


def test_semantic_optional_reuses_index_and_archive_invalidates_it(client):
    note=create_note(client)
    indexed=client.post('/library/notes/'+note['id']+'/semantic-index',headers=AUTH,json={'revision':1})
    assert indexed.status_code==200,indexed.text
    did=indexed.json()['document_id']
    result=client.post('/library/notes/search',headers=AUTH,json={'query':'arrays','mode':'semantic'})
    assert result.status_code==200,result.text
    assert result.json()['results'][0]['note_id']==note['id']
    client.put('/library/notes/'+note['id']+'/archive',headers=AUTH,json={'revision':1,'archived':True})
    assert client.app.state.knowledge.document(did)['status']=='cancelled'
    assert client.post('/library/notes/search',headers=AUTH,json={'query':'arrays','mode':'hybrid'}).json()['results']==[]


def test_semantic_denial_keeps_keyword_notes_and_no_model_call(client):
    note=create_note(client);client.app.state.resources.monitor=Monitor(memory_pressure='critical')
    denied=client.post('/library/notes/'+note['id']+'/semantic-index',headers=AUTH,json={'revision':1})
    assert denied.status_code==503
    found=client.post('/library/notes/search',headers=AUTH,json={'query':'NumPy','mode':'keyword'})
    assert found.status_code==200 and found.json()['results'][0]['id']==note['id']
    assert client.app.state.ollama.calls==0


def test_manual_note_task_memory_continue_under_model_resource_deferral(client):
    client.app.state.resources.monitor=Monitor(memory_pressure='critical')
    note=create_note(client,title='Offline manual note',content='Synthetic text only.')
    archived=client.put('/library/notes/'+note['id']+'/archive',headers=AUTH,json={'revision':note['revision'],'archived':True})
    assert archived.status_code==200
    assert [row['id'] for row in client.get('/library/notes',headers=AUTH,params={'archived':True}).json()['notes']]==[note['id']]
    restored=client.put('/library/notes/'+note['id']+'/archive',headers=AUTH,json={'revision':archived.json()['revision'],'archived':False})
    assert restored.status_code==200 and restored.json()['archived'] is False
    task=create_task(client,title='Offline manual task',due_at='2030-01-15T09:30:00Z')
    assert task['due_at'] and task['reminder_state']=='inactive' and not task['reminder_enabled']
    assert client.post('/productivity/tasks/'+task['id']+'/complete',headers=AUTH,json={'revision':task['revision']}).status_code==200
    memory=client.post('/memories',headers=AUTH,json={'text':'Synthetic manual fact','source':'manual','enabled':True})
    assert memory.status_code==201
    assert client.get('/memories/search',headers=AUTH,params={'q':'Synthetic manual'}).json()['memories'][0]['id']==memory.json()['id']
    assert client.app.state.ollama.calls==0


def test_library_task_provenance_survives_restart_and_existing_notes_remain(tmp_path):
    path=tmp_path/'disposable.sqlite3'
    with TestClient(configured(path,scheduler=False)) as c:
        old=c.post('/notes',headers=AUTH,json={'title':'Legacy','content':'Keep existing note.'}).json()
        body=capture_payload();note=c.post('/library/capture-imports',headers=AUTH,json=body).json()
        task=create_task(c,note_id=note['id'],priority='high',due_at='2030-01-01T00:00:00Z')
        memory=c.post('/memories',headers=AUTH,json={'text':'Synthetic local preference','source':'manual','enabled':True}).json()
    with TestClient(configured(path,scheduler=False)) as c:
        c.app.state.resources.monitor=Monitor(memory_pressure='critical')
        assert c.get('/notes/'+old['id'],headers=AUTH).json()['content']=='Keep existing note.'
        restored=c.get('/library/notes/'+note['id'],headers=AUTH).json()
        assert restored['capture']==note['capture'] and restored['tags']==note['tags']
        restored_task=c.get('/productivity/tasks/'+task['id'],headers=AUTH).json()
        assert restored_task['note_id']==note['id'] and restored_task['priority']=='high' and restored_task['state']=='open'
        assert c.get('/memories/'+memory['id'],headers=AUTH).json()['text']=='Synthetic local preference'
        assert c.get('/memories/search',headers=AUTH,params={'q':'Synthetic local'}).json()['memories'][0]['id']==memory['id']
        assert c.app.state.ollama.calls==0
        assert c.app.state.database.connection.execute('PRAGMA user_version').fetchone()[0]== SCHEMA_VERSION


def test_schema5_upgrade_backfills_legacy_note_without_losing_base_tables(tmp_path):
    path=tmp_path/'upgrade.sqlite3';db=Database(path)
    with db.transaction() as conn:
        conn.execute("INSERT INTO notes VALUES('old-note','Before upgrade','Keep canonical data',NULL,'before','before')")
        for name in ('personal_note_insert','personal_note_update','personal_note_delete'):conn.execute('DROP TRIGGER '+name)
        for name in ('personal_calendar_events','personal_shortcut_runs','personal_text_sources','personal_shortcuts','personal_tasks','personal_note_documents','personal_library_settings','personal_note_revisions','personal_note_metadata','personal_notes_fts'):conn.execute('DROP TABLE '+name)
        conn.execute('PRAGMA user_version=5')
    db.close();upgraded=Database(path)
    with upgraded.transaction() as conn:
        assert conn.execute('SELECT content FROM notes WHERE id=?',('old-note',)).fetchone()[0]=='Keep canonical data'
        assert conn.execute('SELECT revision FROM personal_note_metadata WHERE note_id=?',('old-note',)).fetchone()[0]==1
        assert conn.execute('SELECT count(*) FROM personal_notes_fts').fetchone()[0]==1
        assert conn.execute('PRAGMA foreign_key_check').fetchall()==[]
    upgraded.close()


def test_semantic_edit_delete_invalidates_old_document_even_if_generic_status_reset(client):
    note=create_note(client)
    did=client.post('/library/notes/'+note['id']+'/semantic-index',headers=AUTH,json={'revision':1}).json()['document_id']
    client.put('/notes/'+note['id'],headers=AUTH,json={'title':'New revision','content':'New changed passage.'})
    with client.app.state.database.transaction() as conn:conn.execute("UPDATE knowledge_documents SET status='ready' WHERE id=?",(did,))
    result=client.portal.call(lambda:client.app.state.knowledge.search('NumPy',mode='keyword',documents=[did]))
    assert result['results']==[]
    client.delete('/notes/'+note['id'],headers=AUTH)
    with client.app.state.database.transaction() as conn:conn.execute("UPDATE knowledge_documents SET status='ready' WHERE id=?",(did,))
    result=client.portal.call(lambda:client.app.state.knowledge.search('NumPy',mode='keyword',documents=[did]))
    assert result['results']==[]


def test_duplicate_reminder_approval_revision_and_completion_block_reenable(client):
    service,clock=clocked(client);task=create_task(client,remind_at=display(clock.now+300))
    row=client.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':True}).json()
    assert client.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':True}).status_code==409
    assert len(service.store.list())==1
    done=client.post('/productivity/tasks/'+task['id']+'/complete',headers=AUTH,json={'revision':row['revision']}).json()
    a=service.store.get(row['automation_id'])
    assert client.put('/automations/'+a['id']+'/enable',headers=AUTH,json={'revision':a['revision']}).status_code==409
    assert client.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':done['revision'],'approved':True}).status_code==409


def test_rejected_or_past_ai_reminder_never_creates_enabled_work(client):
    service,clock=clocked(client)
    task=create_task(client,origin='ai_proposal',remind_at=display(clock.now-1))
    response=client.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':True})
    assert response.status_code==409 and not service.store.list()
    rejected=client.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':False}).json()
    assert rejected['state']=='rejected' and not service.store.list()
    assert client.post('/productivity/tasks/'+task['id']+'/complete',headers=AUTH,json={'revision':rejected['revision']}).status_code==403


def test_capture_import_cli_payload_retains_checkpoints_without_reading_paths_on_server(tmp_path,client):
    from app.capture_processing import NotesBundle
    from app.security.policy import ApplicationPolicy
    from scripts.import_capture_notes import payload
    session=tmp_path/'synthetic.capture';session.mkdir();sid=str(uuid4())
    rows=[{'kind':'session','session_id':sid,'record_sequence':1},
        {'kind':'raw_transcript','chunk':1,'text':'Synthetic Python notes.','epoch':0,'start_frame':0,'end_frame':16000,
         'wall_start_seconds':0,'wall_end_seconds':1,'warnings':[],'segments':[],'record_sequence':2},
        {'kind':'summary','state':'completed','record_sequence':3}]
    source=session/'transcript.jsonl';source.write_text(''.join(json.dumps(r)+'\n' for r in rows));before=source.read_bytes()
    bundle=NotesBundle.create(session,tmp_path/'derived.capture',ApplicationPolicy(TOKEN))
    body=payload(bundle,'Reviewed study',None,['Python'])
    assert body['capture']['raw_reference'].startswith('urn:mosaic:capture:') and str(tmp_path) not in json.dumps(body)
    result=client.post('/library/capture-imports',headers=AUTH,json=body)
    assert result.status_code==201 and source.read_bytes()==before
    assert result.json()['capture']['checkpoints'][0]['record_sequence']==2


def test_reminder_restart_recovery_does_not_repeat_notification(tmp_path):
    path=tmp_path/'reminders.sqlite3'
    with TestClient(configured(path)) as c:
        service,clock=clocked(c)
        # Future real-world instant avoids startup delivering before a test clock is installed.
        clock.now=datetime(2030,1,1,tzinfo=timezone.utc).timestamp()
        task=create_task(c,remind_at=display(clock.now+60))
        row=c.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':True}).json()
    with TestClient(configured(path)) as c:
        service,clock=clocked(c);clock.now=datetime(2030,1,1,tzinfo=timezone.utc).timestamp()
        dispatch(c,clock,120);wait_for(c,{'id':row['automation_id']},'succeeded')
        assert len(inbox(c))==1
    with TestClient(configured(path)) as c:
        service,clock=clocked(c);clock.now=datetime(2030,1,2,tzinfo=timezone.utc).timestamp()
        dispatch(c,clock);assert len(inbox(c))==1
        assert c.get('/productivity/tasks/'+task['id'],headers=AUTH).json()['reminder_state']=='notification_recorded'


def test_managed_reminder_definition_is_immutable_via_generic_mutations(client):
    from backend.tests.test_automation import definition
    service,clock=clocked(client)
    task=create_task(client,remind_at=display(clock.now+600))
    task=client.post('/productivity/tasks/'+task['id']+'/approve',headers=AUTH,json={'revision':1,'approved':True}).json()
    a=service.store.get(task['automation_id'])
    assert client.put('/automations/'+a['id'],headers=AUTH,json={'revision':a['revision'],'definition':definition()}).status_code==409
    assert client.delete('/automations/'+a['id'],headers=AUTH,params={'revision':a['revision']}).status_code==409
    assert service.store.definition(service.store.get(a['id'])).workflow[0].kind=='notify'


def test_export_escapes_html_and_new_private_reads_are_not_cacheable(client):
    note=create_note(client,content='<script>danger()</script> ![image](https://remote.invalid/)')
    result=client.get('/library/notes/'+note['id']+'/export',headers=AUTH)
    assert '&lt;script&gt;' in result.text and '<script>' not in result.text and '![image](' not in result.text
    for path in ('/library/notes','/library/notes/'+note['id'],'/productivity/tasks'):
        assert client.get(path,headers=AUTH).headers['Cache-Control']=='no-store'


def test_keyword_read_does_not_wait_for_shared_inference_slot(client):
    note=create_note(client)
    async def held():await client.app.state.inference_lock.acquire()
    client.portal.call(held)
    try:
        result=client.post('/library/notes/search',headers=AUTH,json={'query':'NumPy'})
        assert result.status_code==200 and result.json()['results'][0]['id']==note['id']
    finally:client.portal.call(lambda:client.app.state.inference_lock.release())


def test_compound_technical_keywords_preserve_punctuation(client):
    cpp=create_note(client,title='C++ reference',content='Use C++ in this passage.')
    create_note(client,title='C reference',content='Plain C language material.')
    result=client.post('/library/notes/search',headers=AUTH,json={'query':'C++'}).json()
    assert [n['id'] for n in result['results']]==[cpp['id']]


def test_note_edit_during_semantic_index_does_not_publish_stale_mapping(client):
    from app.personal.contracts import Note
    note=create_note(client);models=Models();original=models.embed;changed=[False]
    async def embed(texts,spec,query=False):
        values=await original(texts,spec,query)
        if not changed[0]:
            changed[0]=True
            client.app.state.library.update(note['id'],Note(title='Changed while indexing',content='Latest content stays.'),1)
        return values
    models.embed=embed;client.app.state.knowledge.models=models
    result=client.post('/library/notes/'+note['id']+'/semantic-index',headers=AUTH,json={'revision':1})
    assert result.status_code==409 and result.json()['detail']=='note_changed_during_index'
    current=client.get('/library/notes/'+note['id'],headers=AUTH).json()
    assert current['revision']==2 and current['content']=='Latest content stays.' and current['semantic_document_id'] is None
    assert client.app.state.database.connection.execute('SELECT count(*) FROM knowledge_documents').fetchone()[0]==0


def test_semantic_library_never_searches_unlinked_general_knowledge(client):
    from backend.tests.test_knowledge import collection,ingest,AUTH as KAUTH
    note=create_note(client)
    assert client.post('/library/notes/'+note['id']+'/semantic-index',headers=AUTH,json={'revision':1}).status_code==200
    with client.app.state.database.transaction() as conn:
        identity=str(uuid4());conn.execute("INSERT INTO knowledge_collections(id,name,created_at) VALUES(?,?,'now')",(identity,'Unrelated collection'))
    client.portal.call(lambda:client.app.state.knowledge.ingest(identity,'other.txt',b'NumPy supports arrays and unrelated external notes.'))
    result=client.post('/library/notes/search',headers=AUTH,json={'query':'arrays','mode':'semantic'})
    assert result.status_code==200 and all(r['note_id']==note['id'] for r in result.json()['results'])
