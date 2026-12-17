"""Synthetic text/action definitions and fake caffeinate only; no owner data or devices."""
import asyncio
from unittest.mock import patch
from uuid import uuid4
import pytest
from app.main import create_app
from app.core.config import Settings
from app.display_awake import DisplayAwake
from backend.tests.client import TestClient
from backend.tests.test_desktop_actions import AUTH,TOKEN


def app(path):return create_app(Settings(api_token=TOKEN,database_path=str(path),desktop_actions_enabled=True,neural_warmup=False,automation_enabled=False))


def test_desktop_text_is_durable_exact_and_review_import_needs_no_model(tmp_path):
    database=tmp_path/'db.sqlite3';request_id=str(uuid4());raw='  NumPy: 23 watts.\nRepeat. Repeat. हिन्दी English  '
    with TestClient(app(database)) as client:
        assert client.post('/capture/text',json={'request_id':request_id,'text':raw}).status_code==401
        response=client.post('/capture/text',headers=AUTH,json={'request_id':request_id,'text':raw});assert response.status_code==200,response.text
        review=response.json();identity=review['id']
        from backend.tests.test_resources import Monitor
        client.app.state.resources.monitor=Monitor(memory_pressure='critical')
        assert review['raw']==raw and review['timing_evidence'] is None and not review['provider_verified']
        assert client.post('/capture/text',headers=AUTH,json={'request_id':request_id,'text':raw}).json()['id']==identity
        assert client.post('/capture/text',headers=AUTH,json={'request_id':request_id,'text':'changed'}).status_code==409
        body={'digest':review['digest'],'title':'Synthetic desktop text','approved':False}
        assert client.post('/capture/text/'+identity+'/import',headers=AUTH,json=body).status_code==403
        body['approved']=True
        receipt=client.post('/capture/text/'+identity+'/import',headers=AUTH,json=body).json()
        again=client.post('/capture/text/'+identity+'/import',headers=AUTH,json=body).json()
        assert receipt['id']==again['id'] and again['duplicate']
        assert receipt['capture']['source_kind']=='desktop_text' and 'checkpoints' not in receipt['capture']
        assert client.get('/library/notes?q=NumPy',headers=AUTH).json()['notes'][0]['id']==receipt['id']
        exported=client.get('/library/notes/'+receipt['id']+'/export',headers=AUTH)
        assert exported.status_code==200 and 'Desktop text source' in exported.text
        assert client.app.state.resources.last_model_admission is None
    with TestClient(app(database)) as client:
        assert client.get('/capture/text/'+identity,headers=AUTH).json()['raw']==raw
        assert client.get('/library/notes/'+receipt['id'],headers=AUTH).status_code==200


def test_shortcuts_persist_conflicts_revision_and_never_store_authorization(tmp_path):
    path=tmp_path/'db.sqlite3'
    with TestClient(app(path)) as client:
        body={'name':'Available RAM','description':'Check available memory','tool_id':'system_memory','arguments':{},'binding':'Control+Alt+KeyM'}
        created=client.post('/desktop/shortcuts',headers=AUTH,json=body);assert created.status_code==200,created.text
        row=created.json()
        assert client.post('/desktop/shortcuts',headers=AUTH,json={**body,'name':'Other'}).status_code==409
        assert client.post('/desktop/shortcuts',headers=AUTH,json={**body,'binding':None}).status_code==409
        assert client.post('/desktop/shortcuts',headers=AUTH,json={'name':'Bad flags','tool_id':'display_awake_start','arguments':{'pid':1}}).status_code==422
        assert client.post('/desktop/shortcuts',headers=AUTH,json={**body,'tool_id':'shell','binding':None}).status_code==422
        assert client.post('/desktop/shortcuts',headers=AUTH,json={**body,'binding':'Meta+KeyQ'}).status_code==422
        assert client.put('/desktop/shortcuts/'+row['id'],headers=AUTH,json={**body,'revision':99}).status_code==409
        result=client.post('/desktop/actions',headers=AUTH,json={'text':'Run shortcut: Available RAM','shortcut_id':row['id'],'shortcut_revision':1,'source':'keyboard'}).json()
        assert result['status']=='completed' and 'memory' in result['reply'] and result['shortcut_outcome']=='verified'
        named=client.post('/desktop/actions',headers=AUTH,json={'text':'Run shortcut Available RAM'}).json()
        assert named['status']=='completed' and 'memory' in named['reply']
        assert client.app.state.resources.last_model_admission is None
    with TestClient(app(path)) as client:
        rows=client.get('/desktop/shortcuts',headers=AUTH).json()['shortcuts'];assert rows[0]['id']==row['id']
        assert rows[0]['description']=='Check available memory'
        assert set(rows[0])=={'id','name','description','tool_id','arguments','binding','revision','enabled','triggers'}
        runs=client.get('/desktop/shortcuts/history',headers=AUTH).json()['runs']
        assert [run['source'] for run in runs]==['chat','keyboard']
        assert all(run['shortcut_id']==row['id'] and run['status']=='verified' and 'memory' in run['result'] for run in runs)
        assert client.post('/desktop/shortcuts/'+row['id']+'/delete',headers=AUTH,json={'revision':1,'confirmed':False}).status_code==403


class Process:
    def __init__(self):self.returncode=None;self.stops=0
    def terminate(self):self.stops+=1;self.returncode=0
    def kill(self):self.returncode=-9
    async def wait(self):return self.returncode


def test_caffeinate_is_exact_duplicate_safe_and_stops_only_owned_child():
    async def run():
        process=Process();calls=[]
        async def spawn(*args,**kwargs):calls.append((args,kwargs));return process
        with patch('app.display_awake.sys.platform','darwin'),patch('app.display_awake.asyncio.create_subprocess_exec',side_effect=spawn):
            manager=DisplayAwake(True)
            first,second=await asyncio.gather(manager.start(),manager.start())
            assert first['active'] and second['duplicate'] and len(calls)==1
            assert calls[0][0][:3]==('/usr/bin/caffeinate','-d','-w')
            assert not calls[0][1].get('shell',False)
            assert not (await manager.stop())['active'] and process.stops==1
    asyncio.run(run())


def test_power_start_requires_fresh_approval_shortcut_edit_invalidates_pending(tmp_path):
    with TestClient(app(tmp_path/'db.sqlite3')) as client:
        row=client.post('/desktop/shortcuts',headers=AUTH,json={'name':'Awake','tool_id':'display_awake_start'}).json()
        body={'text':'Run shortcut: Awake','shortcut_id':row['id'],'shortcut_revision':1}
        with patch('app.display_awake.asyncio.create_subprocess_exec') as spawn:
            pending=client.post('/desktop/actions',headers=AUTH,json=body).json()
            assert pending['status']=='approval_required' and 'Keep display awake' in pending['prompt'];spawn.assert_not_called()
            updated=client.put('/desktop/shortcuts/'+row['id'],headers=AUTH,json={'name':'Awake','tool_id':'display_awake_stop','revision':1}).json()
            assert updated['revision']==2
            assert client.post('/desktop/actions/decision',headers=AUTH,json={'ticket':pending['ticket'],'approved':True}).status_code==409
            spawn.assert_not_called()
            assert client.post('/desktop/actions',headers=AUTH,json=body).status_code==409


def test_cancelled_power_spawn_is_reaped_without_leaking_owned_process():
    async def run():
        entered=asyncio.Event();finish=asyncio.Event();process=Process()
        async def spawn(*args,**kwargs):entered.set();await finish.wait();return process
        with patch('app.display_awake.sys.platform','darwin'),patch('app.display_awake.asyncio.create_subprocess_exec',side_effect=spawn):
            manager=DisplayAwake(True);task=asyncio.create_task(manager.start());await entered.wait();task.cancel();finish.set()
            with pytest.raises(asyncio.CancelledError):await task
            assert process.stops==1 and not manager.status()['active']
    asyncio.run(run())


def test_schema6_upgrade_preserves_existing_notes(tmp_path):
    from app.database import Database, SCHEMA_VERSION
    path=tmp_path/'legacy.sqlite3';db=Database(path)
    with db.transaction() as conn:
        conn.execute("INSERT INTO notes VALUES('legacy','Existing','Synthetic retained data',NULL,'before','before')")
        conn.execute('DROP TABLE personal_shortcut_runs');conn.execute('DROP TABLE personal_text_sources');conn.execute('DROP TABLE personal_shortcuts')
        conn.execute('DROP TABLE personal_calendar_events')
        conn.execute('PRAGMA user_version=6')
    db.close();restored=Database(path)
    with restored.transaction() as conn:
        assert conn.execute('PRAGMA user_version').fetchone()[0]== SCHEMA_VERSION
        assert conn.execute("SELECT content FROM notes WHERE id='legacy'").fetchone()[0]=='Synthetic retained data'
        assert conn.execute("SELECT count(*) FROM personal_note_revisions WHERE note_id='legacy'").fetchone()[0]==1
    restored.close()


@pytest.mark.parametrize('explicit_stop',[True,False])
def test_approved_power_receipt_status_stop_and_lifespan_cleanup(tmp_path,explicit_stop):
    process=Process();calls=[]
    async def spawn(*args,**kwargs):calls.append(args);return process
    with patch('app.display_awake.sys.platform','darwin'),patch('app.display_awake.asyncio.create_subprocess_exec',side_effect=spawn):
        with TestClient(app(tmp_path/'db.sqlite3')) as client:
            pending=client.post('/desktop/actions',headers=AUTH,json={'text':'Keep display awake'}).json()
            assert pending['status']=='approval_required' and not calls
            decision={'ticket':pending['ticket'],'approved':True}
            receipt=client.post('/desktop/actions/decision',headers=AUTH,json=decision).json()
            assert receipt['status']=='completed' and 'keeping the display awake' in receipt['reply']
            assert client.get('/desktop/power',headers=AUTH).json()['active']
            assert client.post('/desktop/actions/decision',headers=AUTH,json=decision).status_code==409
            assert len(calls)==1 and client.app.state.resources.last_model_admission is None
            if explicit_stop:assert not client.post('/desktop/power/stop',headers=AUTH,json={}).json()['active']
        assert process.stops==1


def test_settings_and_spoken_shortcuts_do_not_grant_execution(tmp_path):
    from scripts.native.personal_permissions import applications
    from app.desktop_actions import route_intent
    with TestClient(app(tmp_path/'db.sqlite3')) as client, patch(
        'app.tools.builtin.applications.installed_application_path',return_value='/synthetic'
    ), patch('app.main.installed_application_path',return_value='/synthetic'):
        client.app.state.personal_applications=lambda names:applications(tmp_path,names)
        path='/desktop/actions/applications'
        selection={'name':'Calculator','allowed':True,'confirmed':True}
        assert client.put(path,json=selection).status_code==401
        assert client.put(path,json=selection,headers=AUTH).status_code==200
        assert applications(tmp_path)==('Calculator',)
        pending=client.post('/desktop/actions',headers=AUTH,json={'text':'MOSAIC, please open Calculator.'}).json()
        assert pending['status']=='approval_required'
        assert client.put(path,json={**selection,'allowed':False},headers=AUTH).status_code==200
        assert applications(tmp_path)==()
        assert client.post('/desktop/actions/decision',headers=AUTH,json={'ticket':pending['ticket'],'approved':True}).status_code==409
        body={'name':'My timer','triggers':['Stay bright','Caffeinate yourself'],'tool_id':'display_awake_start','arguments':{'minutes':15}}
        assert client.post('/desktop/shortcuts',headers=AUTH,json=body).status_code==200
        assert client.post('/desktop/shortcuts',headers=AUTH,json={**body,'name':'Conflict'}).status_code==409
        response=client.post('/desktop/actions',headers=AUTH,json={'text':'MOSAIC, caffeinate yourself.'}).json()
        assert '15 minutes' in response['prompt'] and response['status']=='approval_required'
        assert not client.app.state.display_awake.status()['active']
        for phrase,tool in [('What’s my battery percentage?','system_battery'),('How much RAM is available?','system_memory'),
                            ('What time is it?','system_clock'),('Open VS Code','applications_launch'),('Pause the music','music_control')]:
            assert route_intent(phrase).tool_id==tool


def test_schema8_shortcut_preserves_binding_and_disabled_trigger_stays_local(tmp_path):
    from app.database import Database
    path = tmp_path / 'shortcut-upgrade.sqlite3'
    db = Database(path)
    with db.transaction() as conn:
        conn.execute('DROP TABLE personal_shortcut_runs')
        conn.execute('ALTER TABLE personal_shortcuts DROP COLUMN description')
        conn.execute('DROP TABLE personal_calendar_events')
        conn.execute('PRAGMA user_version=8')
        conn.execute("""INSERT INTO personal_shortcuts(id,name,tool_id,arguments,binding,enabled,revision,triggers)
            VALUES('0f111111-2222-4333-8444-555555555555','Read memory','system_memory','{}','Control+Alt+KeyC',0,2,'["read memory"]')""")
    db.close()
    with TestClient(app(path)) as client:
        row = client.get('/desktop/shortcuts', headers=AUTH).json()['shortcuts'][0]
        assert row['binding'] == 'Control+Alt+KeyC' and row['description'] == '' and row['revision'] == 2
        answer = client.post('/desktop/actions', headers=AUTH, json={'text':'Read memory'}).json()
        assert answer['handled'] and 'disabled' in answer['reply']
        assert client.get('/desktop/shortcuts/history', headers=AUTH).json()['runs'] == []
        assert client.app.state.resources.last_model_admission is None


def test_persistent_always_allow_stays_on_the_verified_desktop_path(tmp_path):
    from app.tools.base import ToolContext
    from app.tools.schemas import ObjectOutput
    from scripts.native.personal_permissions import applications, desktop_permissions

    async def launch(_tool, arguments, _context):
        return ObjectOutput(result={'application': arguments.application, 'status':'launch_requested'})

    with TestClient(app(tmp_path/'db.sqlite3')) as client, patch(
        'app.tools.builtin.applications.installed_application_path',return_value='/synthetic'
    ), patch('app.main.installed_application_path',return_value='/synthetic'), patch(
        'app.tools.builtin.applications.LaunchApplicationTool.execute',new=launch
    ):
        state=client.app.state
        state.personal_applications=lambda names:applications(tmp_path,names)
        state.personal_desktop_permissions=lambda modes:desktop_permissions(tmp_path,modes)
        path='/desktop/actions/applications'
        body={'name':'Calculator','mode':'always','confirmed':True}
        assert client.put(path,headers=AUTH,json=body).status_code==200
        assert desktop_permissions(tmp_path)=={'Calculator':'always'}
        result=client.post('/desktop/actions',headers=AUTH,json={'text':'Open Calculator'}).json()
        assert result['status']=='completed' and 'requested macOS to open' in result['reply']
        unrestricted=asyncio.run(state.tool_executor.invoke(
            'applications_launch',{'application':'Calculator'},ToolContext('other-entry',state.tool_services)))
        assert unrestricted.state=='approval_required'
        assert client.put(path,headers=AUTH,json={**body,'mode':'never'}).status_code==200
        denied=client.post('/desktop/actions',headers=AUTH,json={'text':'Open Calculator'}).json()
        assert 'review its permission' in denied['reply']


def test_persistent_task_command_always_and_revocation(tmp_path):
    from scripts.native.personal_permissions import applications, desktop_permissions

    with TestClient(app(tmp_path/'db.sqlite3')) as client:
        state=client.app.state
        state.personal_applications=lambda names:applications(tmp_path,names)
        state.personal_desktop_permissions=lambda modes:desktop_permissions(tmp_path,modes)
        payload={'name':'Task commands','mode':'always','confirmed':True}
        assert client.put('/desktop/actions/applications',headers=AUTH,json=payload).status_code==200
        action=client.post('/desktop/actions',headers=AUTH,json={'text':'Add Synthetic review to my tasks'}).json()
        assert action['reply']=='Task created.'
        assert client.put('/desktop/actions/applications',headers=AUTH,json={**payload,'mode':'never'}).status_code==200
        denied=client.post('/desktop/actions',headers=AUTH,json={'text':'Add Second synthetic review to my tasks'}).json()
        assert 'disabled' in denied['reply']
        assert len(state.tasks.listing())==1
        assert state.resources.last_model_admission is None
