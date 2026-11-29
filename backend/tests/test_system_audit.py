"""Independent defensive boundary contracts using disposable data only."""

import asyncio
import os
import re
import secrets
import sqlite3
import sys
from unittest.mock import AsyncMock

import pytest
from starlette.requests import Request

from app.api.intelligence import stream_chat
from app.core.config import Settings
from app.database import Database
from app.main import create_app
from app.models.ollama_client import OllamaClient, StreamEvent
from app.projects.files import discover
from app.schemas import ChatRequest
from app.security.child_process import bounded_stdout, child_environment
from app.security.http_boundary import JSON_BYTES
from app.tools.builtin.files import FileAccess
from backend.tests.client import TestClient
from backend.tests.test_identity_policy import Model

PUBLIC = {('GET', p) for p in (
    '/health', '/health/ollama', '/models', '/models/running', '/models/{model_name}/availability', '/tools',
)}


@pytest.fixture
def private(tmp_path):
    token = secrets.token_hex(24)
    with TestClient(create_app(Settings(api_token=token, allowed_roots=(str(tmp_path),)), Model())) as client:
        yield client, token, tmp_path


def test_all_openapi_owner_routes_reject_missing_and_invalid_auth(private):
    client, _, _ = private
    seen = set()
    for template, methods in client.app.openapi()['paths'].items():
        for method in methods:
            pair = method.upper(), template
            seen.add(pair)
            if template == '/guest/chat':
                assert client.post(template, json={'message':'Hello'}).status_code == 503
                continue
            if pair in PUBLIC:
                continue
            path = re.sub(r'{[^}]+}', 'c9223210-e3bf-4ddb-99c8-d2968cb606e1', template)
            kwargs = {'json': {}} if method in {'post', 'put', 'patch'} else {}
            for headers in ({}, {'Authorization': 'Basic invalid'}, {'Authorization': 'Bearer invalid'}):
                result = client.request(method, path, headers=headers, **kwargs)
                assert result.status_code == 401, (method, template, result.status_code)
    assert PUBLIC <= seen
    assert len(seen) > 95


def test_boundary_rejects_non_ascii_bearer_unknown_host_cross_origin_and_limits(private):
    client, token, _ = private
    auth = {'Authorization': 'Bearer '+token}
    assert client.get('/health', headers={'Host': 'fixture.invalid'}).status_code == 400
    assert client.get('/health', headers={'Origin': 'https://fixture.invalid'}).status_code == 403
    assert client.get('/health', headers={'Origin': 'http://127.0.0.1'}).status_code == 200
    assert client.get('/notes', headers=[(b'authorization',b'Bearer \xff')]).status_code == 401
    assert client.get('/notes',headers=[('authorization','Bearer '+token),('authorization','Bearer denied')]).status_code==401
    assert client.post('/chat', headers=auth, content=b' '* (JSON_BYTES+1)).status_code == 413
    chunks = (b' '*8192 for _ in range(JSON_BYTES//8192 + 1))
    oversized = client.post('/chat', headers={**auth, 'Content-Type':'application/json'}, content=chunks)
    assert oversized.status_code == 413
    assert client.get('/notes', headers=auth).status_code == 200
    assert client.get('/health', headers={'Host':'[::1]:8000'}).status_code == 200
    with TestClient(create_app(Settings(), Model()), client=('192.0.2.10', 54321)) as remote:
        assert remote.get('/health').status_code == 403


def test_public_discovery_and_documentation_are_read_only(private):
    client, _, _ = private
    for path in ('/health', '/health/ollama', '/models', '/models/running', '/tools', '/openapi.json', '/docs', '/redoc'):
        assert client.get(path).status_code == 200
    assert client.delete('/health').status_code == 405


def test_tool_result_and_validation_errors_do_not_release_known_values(private):
    client, token, root = private
    auth = {'Authorization': 'Bearer '+token}
    (root/'report.txt').write_text('Disposable '+token)
    cid = client.post('/conversations', headers=auth, json={}).json()['id']
    result = client.post('/tools/invoke', headers=auth, json={
        'tool_id':'filesystem_read_text_file', 'arguments':{'path':str(root/'report.txt')},
        'conversation_id':cid,
    })
    assert result.status_code == 403 and token not in result.text
    audit = client.get('/audit', headers=auth).text
    assert 'secret_tool_result' in audit and token not in audit
    invalid = client.post('/automations',headers=auth,json={token:'unrecognized field'})
    assert invalid.status_code == 422 and token not in invalid.text


def test_filesystem_and_project_reject_multiply_linked_files(tmp_path):
    original = tmp_path/'source.txt'
    original.write_text('Harmless fixture content')
    link = tmp_path/'copy.txt'
    os.link(original, link)
    access = FileAccess((str(tmp_path),))
    with pytest.raises(PermissionError):
        access.read_text(str(link))
    with pytest.raises(ValueError):
        access.read_bytes(str(link), 1000)
    info = tmp_path.stat()
    assert discover(access, str(tmp_path), (info.st_dev, info.st_ino))['files'] == []


def test_newer_or_corrupt_database_is_left_intact(tmp_path):
    db = tmp_path/'future.sqlite3'
    with sqlite3.connect(db) as conn:
        conn.execute('create table marker(v text)')
        conn.execute("insert into marker values ('disposable')")
        conn.execute('pragma user_version=99')
    with pytest.raises(ValueError, match='newer'):
        Database(db)
    with sqlite3.connect(db) as conn:
        assert conn.execute('pragma user_version').fetchone()[0] == 99
        assert conn.execute('select v from marker').fetchone()[0] == 'disposable'
    corrupt = tmp_path/'corrupt.sqlite3'
    original = b'not a SQLite fixture'
    corrupt.write_bytes(original)
    with pytest.raises(sqlite3.DatabaseError):
        Database(corrupt)
    assert corrupt.read_bytes() == original


def test_database_migration_is_atomic_across_synthetic_failure(tmp_path, monkeypatch):
    import app.automation.schema
    database = tmp_path/'interrupted.sqlite3'
    monkeypatch.setattr(app.automation.schema, 'STATEMENTS', ('CREATE TABLE partial_fixture(id INT)', 'invalid statement'))
    with pytest.raises(sqlite3.DatabaseError):
        Database(database)
    with sqlite3.connect(database) as conn:
        assert conn.execute('pragma user_version').fetchone()[0] == 0
        assert conn.execute("select name from sqlite_master where name='partial_fixture'").fetchone() is None


def test_child_environment_and_stdout_budget(monkeypatch):
    monkeypatch.setenv('MOSAIC_API_TOKEN', secrets.token_hex(24))
    monkeypatch.setenv('MOSAIC_GITHUB_TOKEN', secrets.token_hex(24))
    assert 'MOSAIC_API_TOKEN' not in child_environment()
    assert 'MOSAIC_GITHUB_TOKEN' not in child_environment()

    async def run():
        child = await asyncio.create_subprocess_exec(sys.executable, '-c', 'print("x"*4096)',
            stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL,
            env=child_environment())
        try:
            with pytest.raises(ValueError, match='exceeds limit'):
                await bounded_stdout(child,None,128)
        finally:
            if child.returncode is None:
                await child.wait()

    asyncio.run(run())


def test_clients_accept_loopback_only_and_skip_environment_proxies(monkeypatch):
    from scripts.chat import MosaicCLI
    with pytest.raises(ValueError,match='loopback'):
        OllamaClient('http://fixture.invalid:11434')
    with pytest.raises(ValueError,match='loopback'):
        MosaicCLI('http://fixture.invalid:8000',token=secrets.token_hex(24))
    import httpx
    original = httpx.AsyncClient
    opened = []
    def instrument(**kwargs):
        opened.append(kwargs)
        return original(transport=httpx.MockTransport(lambda _: httpx.Response(200, json={'models':[]})), **kwargs)
    monkeypatch.setattr('app.models.ollama_client.httpx.AsyncClient',instrument)
    assert asyncio.run(OllamaClient('http://127.0.0.1:11434').list_models()) == []
    assert opened[0]['trust_env'] is False


def test_tool_turn_withholds_unsettled_and_rejected_success_claims(monkeypatch):
    from app.tools.builtin import applications
    token = secrets.token_hex(24)
    fake = Model()

    async def models(model, messages, keep_alive, tools=None):
        yield StreamEvent(content='The application was opened successfully. ')
        if messages[-1]['role'] == 'tool':
            yield StreamEvent(done=True)
        else:
            yield StreamEvent(done=True, assistant_message={'role':'assistant','content':''},
                tool_calls=[{'function':{'name':'applications_launch','arguments':{'application':'Finder'}}}])

    fake.stream_chat = models
    monkeypatch.setattr('app.main.installed_application_path',lambda _: '/fixture/Finder.app')
    launch = AsyncMock()
    monkeypatch.setattr(applications.LaunchApplicationTool,'execute',launch)
    app = create_app(Settings(api_token=token),fake)

    async def exercise():
        req = Request({'type':'http','app':app,'headers':[(b'authorization',('Bearer '+token).encode())]})
        response = await stream_chat(ChatRequest(message='Open Finder', voice_mode=True), req)
        import json
        seen = []
        async for value in response.body_iterator:
            seen.append(value)
            if value.startswith('event: approval_required'):
                approval = json.loads(value.split('data: ')[1])
                assert not any(part.startswith('event: token') or part.startswith('event: speech_segment') for part in seen)
                app.state.approvals.decide(approval['approval_id'],False)
        return ''.join(seen)

    with TestClient(app) as client:
        result = client.portal.call(exercise)
        assert 'opened successfully' not in result and 'was not completed' in result
        assert 'event: speech_segment' in result
        launch.assert_not_awaited()


def test_project_index_rejects_canary_filename(private, monkeypatch):
    client, token, root = private
    auth = {'Authorization':'Bearer '+token}
    (root/(token+'.py')).write_text('constant = 1\n')
    project = client.post('/projects',headers=auth,json={'name':'Fixture','root':str(root)})
    assert project.status_code == 201
    git_facts = AsyncMock(side_effect=AssertionError('Sensitive snapshot must stop before Git'))
    monkeypatch.setattr(client.app.state.projects, 'facts',git_facts)
    output = client.post('/projects/'+project.json()['id']+'/index',headers=auth)
    assert output.status_code in {403,422} and 'project_secret_content' in output.text
    assert token not in output.text
    git_facts.assert_not_awaited()


def test_abandoned_tool_turn_retires_pending_approval(monkeypatch):
    from app.security.approvals import ApprovalError
    token = secrets.token_hex(24)
    fake = Model()

    async def tools(*args, **kwargs):
        call = {'function':{'name':'applications_launch','arguments':{'application':'Finder'}}}
        yield StreamEvent(done=True, assistant_message={'role':'assistant','tool_calls':[call]}, tool_calls=[call])

    fake.stream_chat = tools
    monkeypatch.setattr('app.main.installed_application_path',lambda _: '/fixture/Finder.app')
    app = create_app(Settings(api_token=token),fake)

    async def exercise():
        import json
        req = Request({'type':'http','app':app,'headers':[(b'authorization',('Bearer '+token).encode())]})
        response = await stream_chat(ChatRequest(message='Open Finder'), req)
        iterator = response.body_iterator
        async for value in iterator:
            if value.startswith('event: approval_required'):
                aid = json.loads(value.split('data: ')[1])['approval_id']
                await iterator.aclose()
                assert app.state.approvals.pending() == []
                with pytest.raises(ApprovalError):
                    app.state.approvals.decide(aid,True)
                return
        pytest.fail('Approval must be requested before launch')

    with TestClient(app) as client:
        client.portal.call(exercise)
