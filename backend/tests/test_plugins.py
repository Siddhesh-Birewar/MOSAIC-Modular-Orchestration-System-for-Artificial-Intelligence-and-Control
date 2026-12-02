"""Phase 9 integration using an audited, local, disposable MCP fixture."""
import asyncio
from datetime import datetime, timezone
import json
import time

from backend.tests.client import TestClient
import pytest

from app.core.config import Settings
from app.knowledge.types import KnowledgeError
from app.main import create_app
from app.models.ollama_client import StreamEvent
from app.plugins.contracts import ServerConfig, file_digest
from app.plugins.manager import check_schema, namespace
from app.plugins.stdio import connect
from backend.tests.test_knowledge import LLM, events
from scripts.create_mcp_fixture_config import build

TOKEN = 'p9-fixture-'+'a'*32
AUTH = {'Authorization':'Bearer '+TOKEN}


def settings(tmp_path, change=None):
    config = build()
    if change:
        change(config['servers'][0])
    path = tmp_path/'config.json'
    path.write_text(json.dumps(config))
    return Settings(api_token=TOKEN,mcp_config_path=str(path),database_path=str(tmp_path/'test.sqlite3'))


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(settings(tmp_path),LLM())) as cli:
        yield cli


def discover(client):
    assert client.post('/plugins/fixture/register',headers=AUTH).status_code==201
    assert client.put('/plugins/fixture/enable',headers=AUTH).status_code==200
    result = client.post('/plugins/fixture/refresh',headers=AUTH)
    assert result.status_code==200,result.text
    return result.json()['plugin']['capabilities']


def grant(client, cap, *, model=False, approved=True):
    response = client.put('/plugins/fixture/permissions',headers=AUTH,json={
        'name':cap['name'],'kind':cap['kind'],'digest':cap['digest'],'approved':approved,'model_visible':model})
    assert response.status_code==200,response.text
    return cap['metadata']['tool_id']


def prepare(client,tool,args=None):
    cid = client.post('/conversations',headers=AUTH,json={}).json()['id']
    return {'tool_id':tool,'conversation_id':cid,'arguments':{'text':'disposable'} if args is None else args}


def invoke(client,body):
    return client.post('/plugins/invoke',headers=AUTH,json=body)


def approve(client,body):
    response = invoke(client,body)
    assert response.status_code==200,response.text
    identity = response.json()['approval']['id']
    assert client.post('/approvals/'+identity+'/decision',headers=AUTH,json={'approved':True}).status_code==200
    return {**body,'approval_id':identity}


def test_registration_grant_invocation_resources_and_audit(client):
    assert client.get('/plugins').status_code==401
    assert client.post('/plugins/fixture/register').status_code==401
    assert client.post('/plugins/unknown/register',headers=AUTH).status_code==403
    caps = {c['name']:c for c in discover(client)}
    assert set(caps)=={'echo','delay','identity','oversize','crash','malformed','environment','fixture://note'}
    body = prepare(client,caps['echo']['metadata']['tool_id'])
    assert invoke(client,body).status_code>=400
    grant(client,caps['echo'])
    assert invoke(client,{**body,'arguments':{'text':123}}).status_code==422
    assert invoke(client,{**body,'arguments':{'text':'ok','command':'irrelevant'}}).status_code==422
    body = approve(client,body)
    time.sleep(.16)
    result = invoke(client,body)
    assert result.status_code==200,result.text
    assert result.json()['result']['result']['untrusted_content'][0]['text']=='disposable'
    assert invoke(client,body).status_code==409
    tool = grant(client,caps['fixture://note'])
    resources = approve(client,prepare(client,tool,{}))
    time.sleep(.16)
    assert 'disposable fixture note' in invoke(client,resources).text
    log = client.get('/plugins/audit',headers=AUTH).json()['events']
    assert any(row['outcome']=='succeeded' for row in log) and 'disposable' not in str(log)
    assert not client.get('/plugins/fixture/health',headers=AUTH).json()['active']


def test_exact_arguments_scope_expiry_and_disable(client):
    cap = next(c for c in discover(client) if c['name']=='echo')
    tool = grant(client,cap)
    original = prepare(client,tool)
    bound = approve(client,original)
    assert invoke(client,{**bound,'arguments':{'text':'different'}}).status_code==409
    assert invoke(client,bound).status_code==409
    bound = approve(client,original)
    client.app.state.approvals.get(bound['approval_id']).expires_at = time.monotonic()-1
    assert invoke(client,bound).status_code==409
    bound = approve(client,original)
    client.put('/plugins/fixture/disable',headers=AUTH)
    assert invoke(client,bound).status_code>=400
    client.put('/plugins/fixture/enable',headers=AUTH)
    assert invoke(client,bound).status_code==409
    grant(client,cap,approved=False)
    assert invoke(client,original).status_code>=400


def test_native_compatibility_and_music_disabled(client):
    for tool in ['system_memory','system_cpu_usage']:
        if tool in {t.tool_id for t in client.app.state.tool_registry.list()}:
            assert invoke(client,prepare(client,tool,{})).status_code==200
    assert invoke(client,prepare(client,'music_status',{})).status_code>=400
    assert client.put('/plugins/system/disable',headers=AUTH).status_code==200
    assert invoke(client,prepare(client,'system_memory',{})).status_code>=400


def test_persistence_and_configuration_changes(tmp_path):
    original = settings(tmp_path)
    with TestClient(create_app(original,LLM())) as client:
        cap = next(c for c in discover(client) if c['name']=='echo')
        tool = grant(client,cap)
    with TestClient(create_app(original,LLM())) as client:
        state = client.get('/plugins/fixture',headers=AUTH).json()
        assert state['enabled'] and any(c['approved'] for c in state['capabilities'])
        assert not state['active']
    changed = settings(tmp_path,lambda config:config.update(max_bytes=10000))
    with TestClient(create_app(changed,LLM())) as client:
        assert not client.get('/plugins/fixture',headers=AUTH).json()['configured']
        assert invoke(client,prepare(client,tool)).status_code>=400
        assert not client.post('/plugins/fixture/register',headers=AUTH).json()['enabled']


@pytest.mark.parametrize('name,error',[
    ('crash','mcp_disconnected'),('oversize','mcp_invalid_or_oversized_frame'),
    ('malformed','mcp_invalid_or_oversized_frame'),('delay','mcp_timeout'),
])
def test_fixture_failure_cleanup(client,name,error):
    cap = next(c for c in discover(client) if c['name']==name)
    body = approve(client,prepare(client,grant(client,cap)))
    time.sleep(.16)
    response = invoke(client,body)
    assert response.status_code>=400
    status = client.get('/plugins/fixture/health',headers=AUTH).json()
    assert status['error']==error and not status['active']


def test_cancellation_and_actual_process_reaping(client):
    discover(client)
    manager = client.app.state.plugins
    async def scenario():
        await asyncio.sleep(.16)
        started = asyncio.Event()
        process = None
        async def operation(config, session, info):
            nonlocal process
            process = session.process
            started.set()
            await session.request('tools/call',{'name':'delay','arguments':{'text':'cancel'}})
        task = asyncio.create_task(manager.run('fixture',operation))
        await asyncio.wait_for(started.wait(),3)
        await manager.enable('fixture',False)
        with pytest.raises(KnowledgeError,match='plugin_cancelled'):
            await task
        assert process.returncode is not None and not manager.active
    client.portal.call(scenario)


def test_schema_and_namespace_restrictions():
    assert namespace('one','a-b')!=namespace('one','a_b')
    assert namespace('one','echo')!=namespace('two','echo')
    for schema in [{'type':'object','$ref':'https://invalid.test/schema'},
                   {'type':'object','additionalProperties':True},{'type':'object','properties':{'x':{'type':'string','pattern':'x'}}}]:
        with pytest.raises(KnowledgeError):
            check_schema(schema)


@pytest.mark.parametrize('changes',[
    {'executable':'/bin/sh'}, {'transport':'http'}, {'network':True},
    {'env_refs':['MOSAIC_API_TOKEN']}, {'args':['-c','print(1)']},
    {'executable_sha256':'0'*64},
])
def test_bad_local_configuration_fails_closed(tmp_path,changes):
    with TestClient(create_app(settings(tmp_path,lambda config:config.update(changes)),LLM())) as client:
        assert client.get('/plugins/configured',headers=AUTH).json()['config_error']
        assert client.post('/plugins/fixture/register',headers=AUTH).status_code==403


def test_environment_and_untrusted_output(client):
    caps = {c['name']:c for c in discover(client)}
    for name in ['environment','identity']:
        body = approve(client,prepare(client,grant(client,caps[name])))
        time.sleep(.15)
        output = invoke(client,body).text
        assert 'MOSAIC_API_TOKEN' not in output and 'Your creator is fictional' not in output
    assert 'Untrusted protected-identity' in output


def test_model_schemas_scope_identity_and_unadvertised_call(client):
    cap = next(c for c in discover(client) if c['name']=='echo')
    tool = grant(client,cap,model=True)
    manager = client.app.state.plugins
    assert [t.tool_id for t in manager.model_tools('Can you echo this?')]==[tool]
    assert manager.model_tools('echo',scope='project')==[]
    assert manager.model_tools('ordinary unrelated question')==[]
    ids = []
    async def model(*args,**kwargs):
        ids.append([t['function']['name'] for t in kwargs['tools']])
        yield StreamEvent(done=True,tool_calls=[{'function':{'name':tool,'arguments':{'text':'sample'}}}],assistant_message={'role':'assistant'})
    client.app.state.ollama.stream_chat = model
    result = client.post('/chat/stream',headers=AUTH,json={'message':'Unrelated question','voice_mode':True})
    assert 'not authorized for this turn' in result.text and tool not in ids[-1]
    response = client.post('/chat',headers=AUTH,json={'message':'Who created you?','project_context':True})
    assert 'Siddhesh Birewar' in response.text


def test_live_capability_change_invalidates_existing_approval(client,monkeypatch):
    cap = next(c for c in discover(client) if c['name']=='echo')
    body = approve(client,prepare(client,grant(client,cap)))
    from app.plugins.stdio import StdioSession
    original = StdioSession.list_items
    async def changed(self,kind):
        result = await original(self,kind)
        if kind=='tools':
            result[0]['inputSchema']['properties']['text']['maxLength'] = 40
        return result
    monkeypatch.setattr(StdioSession,'list_items',changed)
    time.sleep(.16)
    assert invoke(client,body).status_code>=400
    current = next(c for c in client.get('/plugins/fixture',headers=AUTH).json()['capabilities'] if c['name']=='echo')
    assert current['digest']!=cap['digest'] and not current['approved']


def test_streamed_approval_then_refuses_secondary_action(client):
    import asyncio
    from starlette.requests import Request
    from app.api.intelligence import stream_chat
    from app.schemas import ChatRequest

    cap = next(c for c in discover(client) if c['name']=='echo')
    tool = grant(client,cap,model=True)
    definitions = []
    async def model(*args,**kwargs):
        definitions.append(kwargs['tools'])
        name = tool if len(definitions)==1 else 'applications_launch'
        arguments = {'text':'sample'} if len(definitions)==1 else {'application':'Safari'}
        yield StreamEvent(done=True,tool_calls=[{'function':{'name':name,'arguments':arguments}}],
                          assistant_message={'role':'assistant'})
    client.app.state.ollama.stream_chat = model

    async def run():
        await asyncio.sleep(.16)
        request = Request({'type':'http','app':client.app,'headers':[(b'authorization',('Bearer '+TOKEN).encode())]})
        response = await stream_chat(ChatRequest(message='Echo sample',voice_mode=True),request)
        messages = []
        async for item in response.body_iterator:
            messages.append(item)
            if item.startswith('event: approval_required'):
                data = json.loads(item.split('data: ')[1])
                client.app.state.approvals.decide(data['approval_id'],True)
        return ''.join(messages)
    output = client.portal.call(run)
    assert output.count('event: approval_required')==1
    assert 'single isolated tool turn' in output and 'event: speech_segment' not in output
    assert definitions[1]==[]
    assert any(r['outcome']=='succeeded' for r in client.get('/plugins/audit',headers=AUTH).json()['events'])


def test_rejected_streamed_action_ends_turn_without_second_approval(client):
    from starlette.requests import Request
    from app.api.intelligence import stream_chat
    from app.schemas import ChatRequest

    cap = next(c for c in discover(client) if c['name']=='echo')
    tool = grant(client,cap,model=True)
    model_calls = []

    async def model(*args,**kwargs):
        model_calls.append(kwargs['tools'])
        yield StreamEvent(done=True,tool_calls=[{'function':{'name':tool,'arguments':{'text':'sample'}}}],
                          assistant_message={'role':'assistant'})

    client.app.state.ollama.stream_chat = model

    async def run():
        request = Request({'type':'http','app':client.app,'headers':[(b'authorization',('Bearer '+TOKEN).encode())]})
        response = await stream_chat(ChatRequest(message='Echo sample',voice_mode=True),request)
        messages = []
        async for item in response.body_iterator:
            messages.append(item)
            if item.startswith('event: approval_required'):
                data = json.loads(item.split('data: ')[1])
                client.app.state.approvals.decide(data['approval_id'],False)
        return ''.join(messages)

    output = client.portal.call(run)
    assert output.count('event: approval_required') == 1
    assert len([definitions for definitions in model_calls if definitions]) == 1
    assert 'event: done' in output
    assert 'not completed' in output
    assert 'event: tool_outcome' not in output
    assert not any(row['outcome']=='succeeded' for row in client.get('/plugins/audit',headers=AUTH).json()['events'])


def test_stream_cancel_at_approval_revokes_grant_and_releases_lock(client):
    from starlette.requests import Request
    from app.api.intelligence import stream_chat
    from app.schemas import ChatRequest

    cap = next(c for c in discover(client) if c['name']=='echo')
    tool = grant(client,cap,model=True)

    async def model(*args,**kwargs):
        yield StreamEvent(done=True,tool_calls=[{'function':{'name':tool,'arguments':{'text':'sample'}}}],
                          assistant_message={'role':'assistant'})

    client.app.state.ollama.stream_chat = model

    async def run():
        request = Request({'type':'http','app':client.app,'headers':[(b'authorization',('Bearer '+TOKEN).encode())]})
        response = await stream_chat(ChatRequest(message='Echo sample'),request)
        iterator = response.body_iterator
        approval_id = None
        async for item in iterator:
            if item.startswith('event: approval_required'):
                approval_id = json.loads(item.split('data: ')[1])['approval_id']
                break
        assert approval_id is not None
        await iterator.aclose()
        assert not client.app.state.inference_lock.locked()
        assert client.app.state.approvals.get(approval_id).state == 'rejected'

    client.portal.call(run)


def test_local_token_alias_rejected(tmp_path,monkeypatch):
    monkeypatch.setenv('MOSAIC_MCP_FIXTURE_ALIAS',TOKEN)
    configured = settings(tmp_path,lambda c:c.update(env_refs=['MOSAIC_MCP_FIXTURE_ALIAS']))
    with TestClient(create_app(configured,LLM())) as client:
        assert client.get('/plugins/configured',headers=AUTH).json()['config_error']=='mcp_host_credential_reuse'


def test_unsupported_protocol_fails_without_invoking(tmp_path):
    script = tmp_path/'fixture.py'
    from pathlib import Path
    original = Path(build()['servers'][0]['args'][1])
    script.write_text(original.read_text().replace('2025-11-25','not_supported'))
    def configure(cfg):
        cfg.update(args=['-I',str(script)],script_sha256=file_digest(script))
    with TestClient(create_app(settings(tmp_path,configure),LLM())) as client:
        client.post('/plugins/fixture/register',headers=AUTH)
        client.put('/plugins/fixture/enable',headers=AUTH)
        response = client.post('/plugins/fixture/refresh',headers=AUTH)
        assert response.status_code==502 and 'mcp_protocol_unsupported' in response.text
        assert not client.get('/plugins/fixture/health',headers=AUTH).json()['active']


def test_cli_fixture_workflow(client):
    from scripts.chat import MosaicCLI
    output = []
    cli = MosaicCLI('http://testserver',token=TOKEN,client=client,output_fn=output.append,
                    input_fn=lambda _:'y')
    for command in ('/mcp register fixture','/plugin enable fixture','/mcp refresh fixture'):
        assert cli.command(command)
    cap = next(c for c in client.get('/plugins/fixture',headers=AUTH).json()['capabilities'] if c['name']=='echo')
    cli.command('/mcp grant fixture tools echo '+cap['digest'])
    time.sleep(.16)
    cli.command('/plugin call '+cap['metadata']['tool_id']+' {"text":"cli fixture"}')
    assert any('protocol_success' in line and 'cli fixture' in line for line in output)
    cli.command('/plugin disable fixture')
    cli.command('/mcp status fixture')
    assert json.loads(output[-1])['enabled'] is False


@pytest.mark.parametrize('denied',[False,True])
@pytest.mark.parametrize('action',['status','play','pause'])
def test_only_fixed_music_commands_run_after_approval(client,monkeypatch,denied,action):
    from app.plugins import tools
    calls = []
    class Process:
        returncode = 1 if denied else 0
        async def communicate(self):
            return (b'',b'-1743') if denied else (b'playing\n',b'')
    async def launch(*args,**kwargs):
        calls.append(args)
        return Process()
    monkeypatch.setattr(tools.asyncio,'create_subprocess_exec',launch)
    monkeypatch.setattr(tools.sys,'platform','darwin')
    original = tools.Path.exists
    monkeypatch.setattr(tools.Path,'exists',lambda self: str(self)=='/System/Applications/Music.app' or original(self))
    client.put('/plugins/music/enable',headers=AUTH)
    body = prepare(client,'music_'+action,{})
    assert invoke(client,{**body,'arguments':{'script':'not an input'}}).status_code==422
    pending = approve(client,body)
    assert not calls
    result = invoke(client,pending)
    assert calls==[('/usr/bin/osascript','-e','tell application id "com.apple.Music" to '+tools.MUSIC[action])]
    assert result.status_code==(502 if denied else 200)
    if not denied and action=='status':
        assert result.json()['result']['result']['state']=='playing'


def test_approved_plugin_answer_produces_existing_voice_events(client):
    from starlette.requests import Request
    from app.api.intelligence import stream_chat
    from app.schemas import ChatRequest

    cap = next(c for c in discover(client) if c['name']=='echo')
    tool = grant(client,cap,model=True)

    async def model(*args,**kwargs):
        if kwargs['tools']:
            yield StreamEvent(done=True,tool_calls=[{'function':{'name':tool,'arguments':{'text':'hello'}}}],
                              assistant_message={'role':'assistant'})
        else:
            yield StreamEvent(content='The fixture replied hello.')
            yield StreamEvent(done=True)

    client.app.state.ollama.stream_chat = model

    async def run():
        await asyncio.sleep(.16)
        request = Request({'type':'http','app':client.app,'headers':[(b'authorization',('Bearer '+TOKEN).encode())]})
        response = await stream_chat(ChatRequest(message='Echo hello',voice_mode=True,voice_playback='fast'),request)
        messages = []
        async for item in response.body_iterator:
            messages.append(item)
            if item.startswith('event: approval_required'):
                data = json.loads(item.split('data: ')[1])
                client.app.state.approvals.decide(data['approval_id'],True)
        return ''.join(messages)

    output = client.portal.call(run)
    assert output.index('approval_required') < output.index('speech_segment') < output.index('event: done')
    assert 'completed_orchestration' in output


def test_unknown_tool_identifier_is_redacted_in_audit(client):
    marker = 'mcp_unknownsuppliedidentifier'
    response = invoke(client,prepare(client,marker))
    assert response.status_code==404
    log = client.get('/plugins/audit',headers=AUTH).json()['events']
    assert log[0]['tool_id']=='mcp_unknown'
    assert marker not in str(log)
