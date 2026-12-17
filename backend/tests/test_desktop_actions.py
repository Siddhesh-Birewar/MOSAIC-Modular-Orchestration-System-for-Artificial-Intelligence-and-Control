from app.desktop_actions import route_intent
from app.resources import ResourceBudgets
from app.core.config import Settings
from app.main import create_app
from app.plugins.tools import MusicAssistantTool, MusicControl
from app.tools.base import ToolContext
from app.tools.executor import ToolExecutionError
from backend.tests.client import TestClient
import asyncio
import json
from pathlib import Path
from unittest.mock import patch
import pytest

TOKEN = 'desktop-fixture-' + 'x' * 32
AUTH = {'Authorization': 'Bearer ' + TOKEN, 'X-Mosaic-Action-Scope': 'a' * 64}


def test_explicit_music_and_system_commands_route_without_model():
    assert route_intent('Open Apple Music and play Dhat Tere Ki').arguments == {
        'action': 'play_named', 'title': 'Dhat Tere Ki'}
    assert route_intent('Set Apple Music volume to 35%').arguments == {'action':'volume','level':35}
    assert route_intent('Play my playlist Morning on Apple Music').arguments == {'action':'play_playlist','title':'Morning'}
    assert route_intent('Play music by Sample').arguments == {'action':'play_artist','title':'Sample'}
    assert route_intent('Play album Study').arguments == {'action':'play_album','title':'Study'}
    with pytest.raises(ValueError):
        MusicControl(action='volume',level=101)
    with pytest.raises(ValueError):
        MusicControl(action='play',level=50)
    assert route_intent('Pause music').arguments == {'action': 'pause'}
    assert route_intent('How much battery do I have?').tool_id == 'system_battery'
    assert route_intent('open Calculator').arguments == {'application': 'Calculator'}


def test_unknown_actions_refuse_instead_of_becoming_arbitrary_tools():
    assert route_intent('run rm -rf /').tool_id is None
    assert route_intent('open /Users/example/private').tool_id is None
    assert route_intent('Tell me about Music theory') is None
    assert route_intent('play a role in my story').tool_id is None


def test_named_titles_remain_data_not_script_source():
    title = 'Dhat Tere Ki"; do shell script "echo unsafe'
    intent = route_intent(f'play {title} in Apple Music')
    assert intent.arguments == {'action': 'play_named', 'title': title}
    assert intent.tool_id == 'music_control'


def test_desktop_actions_require_explicit_mode_token_scope_and_use_canonical_history(tmp_path):
    settings = Settings(api_token=TOKEN, desktop_actions_enabled=True,
                        database_path=str(tmp_path / 'actions.sqlite3'),
                        allowed_models=('qwen3:1.7b',), primary_model='qwen3:1.7b')
    with TestClient(create_app(settings)) as client:
        payload = {'text': 'Available memory', 'model': 'qwen3:1.7b'}
        assert client.post('/desktop/actions', json=payload).status_code == 401
        assert client.post('/desktop/actions', json=payload, headers={'Authorization': 'Bearer ' + TOKEN}).status_code == 403
        result = client.post('/desktop/actions', json=payload, headers=AUTH)
        assert result.status_code == 200, result.text
        body = result.json()
        assert body['status'] == 'completed' and 'Available memory is ' in body['reply']
        conversation = client.get('/conversations/' + body['conversation_id'], headers=AUTH).json()
        assert [row['role'] for row in conversation['messages']] == ['user', 'assistant']
        assert conversation['messages'][1]['content'] == body['reply']
        assert conversation['model'] == 'qwen3:1.7b'
        no_model = client.post('/desktop/actions', json={'text':'Available memory'}, headers=AUTH)
        assert no_model.status_code == 200 and no_model.json()['status'] == 'completed'
        assert client.app.state.resources.last_model_admission is None
        followup = client.post('/desktop/actions', json={'text': 'Battery status', 'conversation_id': body['conversation_id'], 'model': 'qwen3:1.7b'}, headers=AUTH)
        assert followup.status_code == 200, followup.text
        assert followup.json()['conversation_id'] == body['conversation_id']
        assert len(client.get('/conversations/' + body['conversation_id'], headers=AUTH).json()['messages']) == 4
        assert client.post('/desktop/actions', json={'text': 'Tell me a story'}, headers=AUTH).json() == {'handled': False, 'status': 'not_handled'}
    with TestClient(create_app(Settings(api_token=TOKEN, desktop_actions_enabled=False))) as client:
        assert client.post('/desktop/actions', json=payload, headers=AUTH).status_code == 404


def test_exact_system_action_remains_available_when_cold_model_cannot_be_admitted(tmp_path):
    settings = Settings(api_token=TOKEN, desktop_actions_enabled=True,
                        database_path=str(tmp_path / 'system.sqlite3'),
                        primary_model='qwen3:1.7b', allowed_models=('qwen3:1.7b',),
                        resources=ResourceBudgets(enabled=True,reserve_mb=81920,
                                                  model_mb={'qwen3:1.7b':3072}))
    with TestClient(create_app(settings)) as client:
        response=client.post('/desktop/actions',json={'text':'Available memory'},headers=AUTH)
        assert response.status_code==200 and response.json()['status']=='completed'
        assert 'Available memory is ' in response.json()['reply']
        assert client.app.state.resources.last_model_admission is None


def test_music_requires_two_bounded_approvals_and_rejects_wrong_scope(tmp_path):
    settings = Settings(api_token=TOKEN, desktop_actions_enabled=True,
                        database_path=str(tmp_path / 'music.sqlite3'))
    with TestClient(create_app(settings)) as client:
        request = client.post('/desktop/actions', json={'text': 'Pause music'}, headers=AUTH)
        assert request.status_code == 200, request.text
        enable = request.json()
        assert enable['status'] == 'approval_required'
        assert client.app.state.plugins.row('music')['enabled'] == 0
        other = {**AUTH, 'X-Mosaic-Action-Scope': 'b' * 64}
        assert client.post('/desktop/actions/decision', json={'ticket': enable['ticket'], 'approved': True}, headers=other).status_code == 409
        accepted = client.post('/desktop/actions/decision', json={'ticket': enable['ticket'], 'approved': True}, headers=AUTH)
        assert accepted.status_code == 200, accepted.text
        tool = accepted.json()
        assert tool['status'] == 'approval_required' and tool['ticket'] != enable['ticket']
        assert client.app.state.plugins.row('music')['enabled'] == 1
        denied = client.post('/desktop/actions/decision', json={'ticket': tool['ticket'], 'approved': False}, headers=AUTH)
        assert denied.status_code == 200 and 'declined approval' in denied.json()['reply']
        assert client.post('/desktop/actions/decision', json={'ticket': tool['ticket'], 'approved': True}, headers=AUTH).status_code == 409
        conversation = client.get('/conversations/' + denied.json()['conversation_id'], headers=AUTH).json()
        assert len(conversation['messages']) == 2


def test_fixed_music_process_receipt_and_argv_are_bounded_without_running_music():
    class Plugin:
        async def track(self, _identity, work):
            return await work()

    class Process:
        def __init__(self, receipt):
            self.stdout = asyncio.StreamReader()
            self.stdout.feed_data(json.dumps(receipt).encode())
            self.stdout.feed_eof()
            self.stderr = asyncio.StreamReader()
            self.stderr.feed_eof()
            self.returncode = None

        async def wait(self):
            self.returncode = 0
            return 0

        def kill(self):
            self.returncode = -9

    args = MusicControl(action='play_named', title='Dhat Tere Ki"; unsafe text')
    context = ToolContext('fixture-conversation', {'plugins': Plugin()})
    valid = {'operation': 'play_named', 'code': 'verified', 'running': True, 'state': 'playing',
             'track': {'id': '0123456789ABCDEF', 'name': 'Dhat Tere Ki', 'artist': 'Fixture', 'album': 'Fixture'}}
    calls = []

    async def invoke(receipt):
        async def fake_spawn(*command, **kwargs):
            calls.append(command)
            assert kwargs['env'] == {} and kwargs['stdin'] == asyncio.subprocess.DEVNULL
            return Process(receipt)
        with patch.object(Path, 'exists', return_value=True), patch('app.plugins.tools.sys.platform', 'darwin'), patch('app.plugins.tools.asyncio.create_subprocess_exec', fake_spawn):
            return await MusicAssistantTool().execute(args, context)

    assert asyncio.run(invoke(valid)).result['code'] == 'verified'
    assert calls[0][:5] == ('/usr/bin/osascript', '-l', 'JavaScript', str(Path(__file__).resolve().parents[1] / 'app/plugins/music_control.js'), 'play_named')
    assert calls[0][5] == args.title
    with pytest.raises(ToolExecutionError, match='receipt invalid'):
        asyncio.run(invoke({**valid, 'track': 0}))


def test_desktop_task_approval_and_reminders_use_existing_personal_services(tmp_path):
    config=Settings(api_token=TOKEN,desktop_actions_enabled=True,database_path=str(tmp_path/'tasks.sqlite3'),
                    automation_enabled=True,reminders_only=True,neural_warmup=False)
    with TestClient(create_app(config)) as client:
        def ask(text):
            return client.post('/desktop/actions',headers=AUTH,json={'text':text}).json()
        def approve(pending):
            return client.post('/desktop/actions/decision',headers=AUTH,json={'ticket':pending['ticket'],'approved':True}).json()
        pending=ask('Add synthetic review to my tasks.')
        assert pending['status']=='approval_required'
        assert client.app.state.tasks.listing()==[]
        assert approve(pending)['reply']=='Task created.'
        assert 'synthetic review' in ask('Show my pending tasks.')['reply']
        assert approve(ask('Mark synthetic review complete.'))['reply']=='Task completed.'
        assert 'time' in ask('Remind me tomorrow.')['reply']
        assert 'scheduled' in approve(ask('Remind me to study tomorrow at 9 AM.'))['reply']
        row=client.app.state.tasks.listing(state='open')[0]
        assert row['reminder_state']=='scheduled'
        service=client.app.state.automation
        schedule=service.store.get(row['automation_id'])
        assert service.permitted_schedule(schedule,service.store.definition(schedule))
        assert not service.permitted_schedule({**schedule,'id':'unrelated'},service.store.definition(schedule))
        assert client.app.state.resources.last_model_admission is None

@pytest.mark.parametrize(("phrase","tool"), [
    ("What is my current battery percentage?", "system_battery"),
    ("How much RAM is available on my MacBook?", "system_memory"),
    ("What is my current CPU usage?", "system_cpu_usage"),
    ("Set my system volume to 30 percent.", "system_volume_set"),
    ("How long will my display stay awake?", "display_awake_status"),
    ("Stop keeping my display awake.", "display_awake_stop"),
    ("Start Ollama.", "applications_launch"),
])
def test_reported_native_phrases_use_registered_actions(phrase, tool):
    assert route_intent(phrase).tool_id == tool


@pytest.mark.parametrize(('phrase','tool','arguments'), [
    ('मेरी बेट्री कितनी है।', 'system_battery', {}),
    ('Battery percentage batao!', 'system_battery', {}),
    ('Kitni RAM free hai?', 'system_memory', {}),
    ('Calculator खोलो।', 'applications_launch', {'application':'Calculator'}),
    ('Screen ko 10 minute tak on rakho.', 'display_awake_start', {'minutes':10}),
])
def test_multilingual_whole_command_aliases(phrase,tool,arguments):
    intent=route_intent(phrase)
    assert intent.tool_id==tool and intent.arguments==arguments


def test_ambiguous_voice_requires_an_explicit_restated_command():
    from app.personal.command_aliases import clarify_voice_command
    assert route_intent('Internet yourself for 10 minutes.') is None
    assert 'Say “Keep display awake for 10 minutes”' in clarify_voice_command('internet yourself for 10 minutes')
    assert clarify_voice_command('I need the internet for 10 minutes') is None
    assert route_intent('What does calculator kholo mean?') is None


def test_caffeinate_shorthand_uses_the_existing_bounded_power_intent():
    shorthand = route_intent('caffeinate u r self')
    assert shorthand == route_intent('caffeinate yourself')
    assert route_intent('caffeinate u r self for 10 minutes') == route_intent('caffeinate yourself for 10 minutes')
    assert route_intent('caffeinate u r self for 25 hours').tool_id is None
    assert route_intent('what does caffeinate u r self mean?') is None


def test_wake_instructions_use_canonical_authorized_actions_without_model_admission(tmp_path):
    from unittest.mock import AsyncMock
    from app.voice.native_wake import wake_instruction
    from app.tools.builtin.applications import LaunchApplicationTool
    from app.tools.schemas import ObjectOutput

    settings=Settings(api_token=TOKEN,desktop_actions_enabled=True,
        database_path=str(tmp_path/'wake-actions.sqlite3'),
        allowed_applications=('Calculator',),allowed_models=('qwen3:1.7b',),primary_model='qwen3:1.7b',
        resources=ResourceBudgets(enabled=True,reserve_mb=81920))
    with TestClient(create_app(settings)) as client:
        state=client.app.state
        runtime=AsyncMock(side_effect=AssertionError('No Ollama discovery for wake actions'))
        state.ollama.list_models=runtime
        state.permission_manager.application_available=lambda name:name=='Calculator'
        action=lambda text,**kwargs:client.post('/desktop/actions',headers=AUTH,json={
            'text':wake_instruction('Hey MOSAIC, '+text), 'source':'wake','model':'old-model',**kwargs}).json()
        first=action('What is the RAM status?')
        assert 'Available memory is ' in first['reply']
        assert first['wake_trace']['normalized']=='available memory'
        context={'conversation_id':first['conversation_id']}
        for phrase,tool in [
            ('check memory','system_memory'),('available memory','system_memory'),
            ('check battery','system_battery'),('check CPU usage','system_cpu_usage'),
            ('open Calculator','applications_launch'),('keep my display awake for 10 minutes','display_awake_start'),
        ]:
            result=action(phrase,**context)
            assert result['conversation_id']==first['conversation_id']
            trace=result['wake_trace']
            assert trace['action']==tool and not trace['llm_used'] and trace['duration_ms']>=0
            if tool in {'applications_launch','display_awake_start'}:
                assert result['status']=='approval_required' and trace['authorization']=='approval_required'
                if tool=='applications_launch':
                    async def accept_launch(_tool,arguments,_context):
                        return ObjectOutput(result={'application':arguments.application,'status':'launch_requested'})
                    with patch.object(LaunchApplicationTool,'execute',accept_launch):
                        decision=client.post('/desktop/actions/decision',headers=AUTH,json={'ticket':result['ticket'],'approved':True}).json()
                    assert decision['wake_trace']['outcome']=='submitted'
        denied=action('open Safari',**context)
        assert denied['wake_trace']['authorization']=='denied'
        unknown=action('A garbled request',**context)
        assert not unknown['handled'] and unknown['wake_trace']['outcome']=='unmatched'
        assert state.resources.last_model_admission is None
        runtime.assert_not_called()


def test_personal_notes_lookup_with_local_source_links_and_without_model_admission(tmp_path):
    settings=Settings(api_token=TOKEN,desktop_actions_enabled=True,database_path=str(tmp_path/'personal.sqlite3'),
                      resources=ResourceBudgets(enabled=True,reserve_mb=81920))
    with TestClient(create_app(settings)) as client:
        note=client.post('/library/notes',headers=AUTH,json={
            'title':'Docker learning','content':'Container image fixture for a lecture.',
        }).json()
        for request in ('Find my Docker notes.','Open my Docker learning notes.','Find my notes about Docker.'):
            result=client.post('/desktop/actions',headers=AUTH,json={'text':request}).json()
            assert result['status']=='completed'
            assert f'[Docker learning](mosaic-source://notes/{note["id"]})' in result['reply']
        partial=client.get('/library/notes?q=Dock',headers=AUTH).json()
        assert partial['notes'][0]['id']==note['id']
        assert client.app.state.resources.last_model_admission is None
        assert client.post('/desktop/actions',headers=AUTH,json={'text':'Summarize my saved Docker notes.'}).json()['handled'] is False
        from app.personal.knowledge_commands import bounded_context,synthesis_sources
        selected=synthesis_sources(client.app.state,'Summarize my saved Docker notes.')
        excerpts,used=bounded_context(client.app.state,selected,limit=24)
        assert excerpts==[{'title':'Docker learning','text':'Container image fixture ','excerpt':True}]
        assert used[0].identity==note['id']
