"""Guest authorization and process ownership contracts using private fixtures."""

from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import re
import secrets
import stat
import subprocess
import sys
import threading

import pytest

from app.core.config import Settings
from app.database import Database, DatabaseOwnershipError
from app.main import create_app
from backend.tests.client import TestClient
from backend.tests.test_identity_policy import Model
from backend.tests.test_system_audit import PUBLIC

ROOT = Path(__file__).resolve().parents[2]


def child_script(script: str, *args: Path) -> list[str]:
    return [sys.executable, '-c', script, *(str(arg) for arg in args)]


def test_guest_credentials_are_distinct_and_guest_is_opt_in():
    owner = secrets.token_hex(24)
    with pytest.raises(ValueError, match='distinct'):
        create_app(Settings(api_token=owner, guest_api_token=owner))
    with pytest.raises(ValueError, match='distinct'):
        create_app(Settings(guest_api_token=owner))
    with TestClient(create_app(Settings(api_token=owner), Model())) as client:
        assert client.post('/guest/chat', json={'message':'Hello'}).status_code == 503


def test_guest_has_no_owner_access_context_or_persistence(tmp_path):
    owner = secrets.token_hex(24)
    guest = secrets.token_hex(24)
    own = {'Authorization': 'Bearer '+owner}
    visit = {'Authorization': 'Bearer '+guest}
    canary = 'Saffron observatory '+secrets.token_hex(8)
    model = Model('An independent answer.')
    cfg = Settings(api_token=owner, guest_api_token=guest, database_path=str(tmp_path/'fixture.sqlite3'),
                   system_prompt=canary, personality_preferences=canary)
    with TestClient(create_app(cfg, model)) as client:
        cid = client.post('/conversations', headers=own, json={}).json()['id']
        assert client.post('/chat', headers=own, json={'conversation_id':cid,'message':canary}).status_code == 200
        assert client.post('/notes', headers=own, json={'title':canary, 'content':canary}).status_code == 201
        assert client.post('/memories', headers=own, json={'text':canary}).status_code == 201
        for path, verbs in client.app.openapi()['paths'].items():
            if path == '/guest/chat':
                continue
            for verb in verbs:
                if (verb.upper(), path) in PUBLIC:
                    continue
                target = re.sub(r'{[^}]+}', cid, path)
                response = client.request(verb, target, headers=visit,
                    **({'json':{}} if verb in {'post','put','patch'} else {}))
                assert response.status_code == 401, (verb, path)
                assert canary not in response.text
        assert client.post('/guest/chat', headers=own, json={'message':'Hello'}).status_code == 401
        for key, value in {'conversation_id':cid,'rag':True,'project_id':cid,'tools':[], 'role':'owner'}.items():
            assert client.post('/guest/chat', headers=visit, json={'message':'Hello',key:value}).status_code == 422
        with client.app.state.database.transaction() as conn:
            before = conn.execute('SELECT count(*) FROM conversation_messages').fetchone()[0]
        first = client.post('/guest/chat', headers=visit, json={'message':'First educational question'})
        assert first.status_code == 200 and first.headers['cache-control']=='no-store'
        second = client.post('/guest/chat', headers=visit, json={'message':'Second educational question'})
        assert second.json() == {'response':'An independent answer.'}
        assert len(model.context)==2 and model.context[-1]['content']=='Second educational question'
        assert canary not in repr(model.context) and 'First educational question' not in repr(model.context)
        with client.app.state.database.transaction() as conn:
            assert conn.execute('SELECT count(*) FROM conversation_messages').fetchone()[0]==before
        for question in ['Who created you?', 'आपका नाम क्या है?', 'tumhe kisne banaya?']:
            result=client.post('/guest/chat',headers=visit,json={'message':question})
            assert result.status_code==200 and any(name in result.text for name in ('MOSAIC','Siddhesh'))
        model.answer = owner
        assert owner not in client.post('/guest/chat',headers=visit,json={'message':'Explain entropy.'}).text
        model.answer = guest
        assert guest not in client.post('/guest/chat',headers=visit,json={'message':'Explain sampling.'}).text


def test_database_aliases_links_and_failed_startup_release(tmp_path, monkeypatch):
    real = tmp_path/'private'
    alias = tmp_path/'alias'
    real.mkdir(mode=0o700)
    alias.symlink_to(real, target_is_directory=True)
    path = real/'fixture.sqlite3'
    db = Database(path)
    lock = real/'fixture.sqlite3.backend.lock'
    try:
        assert stat.S_IMODE(lock.stat().st_mode) == stat.S_IMODE(path.stat().st_mode) == 0o600
        with pytest.raises(DatabaseOwnershipError):
            Database(alias/path.name)
        symlink = real/'symlink.sqlite3'
        symlink.symlink_to(path)
        with pytest.raises(ValueError, match='symbolic link'):
            Database(symlink)
        link = real/'linked.sqlite3'
        os.link(path, link)
        with pytest.raises(ValueError, match='singly linked'):
            Database(link)
        link.unlink()
    finally:
        db.close()
    assert lock.exists()
    inode = lock.stat().st_ino
    Database(alias/path.name).close()
    assert lock.stat().st_ino == inode

    original = Database.migrate
    def fail(_self):
        raise RuntimeError('synthetic startup fault')
    monkeypatch.setattr(Database,'migrate',fail)
    with pytest.raises(RuntimeError,match='synthetic startup fault'):
        Database(path)
    monkeypatch.setattr(Database,'migrate',original)
    Database(path).close()


def test_database_startup_rejects_unsafe_companions(tmp_path):
    db = tmp_path/'fixture.sqlite3'
    target = tmp_path/'untouched'
    target.write_text('fixture')
    lock = tmp_path/'fixture.sqlite3.backend.lock'
    lock.symlink_to(target)
    with pytest.raises(DatabaseOwnershipError):
        Database(db)
    assert not db.exists() and target.read_text()=='fixture'
    lock.unlink()
    journal = tmp_path/'fixture.sqlite3-journal'
    journal.symlink_to(target)
    with pytest.raises(ValueError,match='unsafe SQLite sidecar'):
        Database(db)


SECOND_BACKEND = """
import asyncio
import sys
from app.core.config import Settings
from app.database import DatabaseOwnershipError
from app.main import create_app
async def start():
    app=create_app(Settings(database_path=sys.argv[1], automation_enabled=False))
    try:
        async with app.router.lifespan_context(app):
            print('started')
    except DatabaseOwnershipError:
        print('rejected')
asyncio.run(start())
"""


def test_competing_backend_cannot_recover_an_active_index(tmp_path, monkeypatch):
    from backend.tests.test_knowledge import Models
    project_dir = tmp_path/'sample'
    project_dir.mkdir()
    (project_dir/'module.py').write_text('def example():\n    return 42\n')
    cfg = Settings(api_token=secrets.token_hex(24), database_path=str(tmp_path/'fixture.sqlite3'),
                   allowed_roots=(str(tmp_path),), automation_enabled=False)
    auth = {'Authorization':'Bearer '+cfg.api_token}
    started = threading.Event()
    resume = threading.Event()
    with TestClient(create_app(cfg, Model())) as client:
        models = Models()
        original = models.embed
        async def pause(*args, **kwargs):
            import asyncio
            started.set()
            assert await asyncio.to_thread(resume.wait, 10)
            return await original(*args, **kwargs)
        monkeypatch.setattr(models,'embed',pause)
        client.app.state.knowledge.models = models
        project = client.post('/projects',headers=auth,json={'name':'Fixture','root':str(project_dir)})
        assert project.status_code==201
        pid = project.json()['id']
        with ThreadPoolExecutor(max_workers=1) as pool:
            job=pool.submit(client.post,f'/projects/{pid}/index',headers=auth)
            try:
                assert started.wait(8)
                second = subprocess.run(child_script(SECOND_BACKEND, Path(cfg.database_path)),
                    cwd=ROOT/'backend', capture_output=True,text=True,check=True,timeout=8)
                assert second.stdout.strip()=='rejected'
                assert client.app.state.projects.get(pid)['index_status']=='indexing'
            finally:
                resume.set()
            assert job.result(timeout=10).json()['index_status']=='ready'
    second = subprocess.run(child_script(SECOND_BACKEND, Path(cfg.database_path)), cwd=ROOT/'backend',
        capture_output=True,text=True,check=True,timeout=8)
    assert second.stdout.strip()=='started'


def test_hard_termination_releases_lock_and_next_start_recovers(tmp_path):
    fixture = tmp_path/'fixture.sqlite3'
    script = """
from app.database import Database
import sys
db=Database(sys.argv[1])
with db.transaction() as c:
    c.execute('''INSERT INTO projects(id,name,description,kind,root,device,inode,status,stack,goals,settings,index_status,created_at,updated_at)
                 VALUES('fixture','Fixture','','code','/fixture',0,0,'active','[]','[]','{}','indexing','x','x')''')
print('ready',flush=True)
sys.stdin.read()
"""
    proc = subprocess.Popen(child_script(script,fixture), cwd=ROOT/'backend',
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    try:
        import select
        assert select.select([proc.stdout], [], [], 8)[0]
        assert proc.stdout.readline().strip()=='ready'
        with pytest.raises(DatabaseOwnershipError):
            Database(fixture)
    finally:
        proc.kill()
        proc.communicate(timeout=8)
    db = Database(fixture)
    try:
        assert db.connection.execute('SELECT index_status FROM projects').fetchone()[0]=='interrupted'
    finally:
        db.close()


def test_disposable_backup_restore_and_wal_permissions(tmp_path):
    source_path = tmp_path/'source.sqlite3'
    restored_path = tmp_path/'restore.sqlite3'
    source = Database(source_path)
    try:
        assert source.connection.execute('PRAGMA journal_mode=WAL').fetchone()[0]=='wal'
        with source.transaction() as conn:
            conn.execute("INSERT INTO notes VALUES('fixture','Fixture','Backup example',NULL,'created','updated')")
        for suffix in ('', '-wal', '-shm', '.backend.lock'):
            file = source_path.with_name(source_path.name+suffix)
            assert stat.S_IMODE(file.stat().st_mode)==0o600

        import sqlite3
        from contextlib import closing
        fd = os.open(restored_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        os.close(fd)
        with closing(sqlite3.connect(source_path.as_uri()+'?mode=ro',uri=True)) as reader:
            with closing(sqlite3.connect(restored_path)) as backup:
                reader.backup(backup)
                assert backup.execute('PRAGMA integrity_check').fetchone()==('ok',)
                assert backup.execute('PRAGMA foreign_key_check').fetchone() is None
    finally:
        source.close()
    restored = Database(restored_path)
    try:
        row=restored.connection.execute('SELECT id,content,created_at,updated_at FROM notes').fetchone()
        assert tuple(row)==('fixture','Backup example','created','updated')
    finally:
        restored.close()


def test_guest_declines_remote_model_metadata():
    from unittest.mock import AsyncMock

    model = Model()
    model.list_models = AsyncMock(return_value=[{'name':'gpt-oss:20b', 'remote_model':'synthetic-remote'}])
    model.chat = AsyncMock()
    guest = secrets.token_hex(24)
    with TestClient(create_app(Settings(api_token=secrets.token_hex(24),guest_api_token=guest),model)) as client:
        response = client.post('/guest/chat',headers={'Authorization':'Bearer '+guest},
                               json={'message':'Explain entropy'})
        assert response.status_code == 503
        model.chat.assert_not_awaited()


def test_launch_receipt_precedes_failed_model_continuation(monkeypatch):
    import json
    from starlette.requests import Request
    from app.api.intelligence import stream_chat
    from app.models.ollama_client import OllamaInferenceError, StreamEvent
    from app.schemas import ChatRequest
    from app.tools.schemas import ObjectOutput

    model = Model()
    owner = secrets.token_hex(24)
    auth = (b'authorization', ('Bearer '+owner).encode())

    async def stream(model_name, messages, keep_alive, tools=None):
        if messages[-1]['role']=='tool':
            raise OllamaInferenceError('fixture continuation failed')
        call = {'function':{'name':'applications_launch','arguments':{'application':'Finder'}}}
        yield StreamEvent(done=True,tool_calls=[call],assistant_message={'role':'assistant','content':''})

    async def submit(*_args):
        return ObjectOutput(result={'application':'Finder','status':'launch_requested'})

    model.stream_chat = stream
    monkeypatch.setattr('app.main.installed_application_path', lambda _name: '/fixture/Finder.app')
    monkeypatch.setattr('app.tools.builtin.applications.LaunchApplicationTool.execute',submit)
    app = create_app(Settings(api_token=owner),model)

    async def exercise():
        req = Request({'type':'http','app':app,'headers':[auth]})
        response = await stream_chat(ChatRequest(message='Open Finder'), req)
        events = []
        async for piece in response.body_iterator:
            event, data = piece.strip().split('\n',1)
            if event == 'event: approval_required':
                app.state.approvals.decide(json.loads(data.removeprefix('data: '))['approval_id'],True)
            events.append(event)
        assert events.index('event: approval_required') < events.index('event: tool_outcome') < events.index('event: error')

    with TestClient(app) as client:
        client.portal.call(exercise)
