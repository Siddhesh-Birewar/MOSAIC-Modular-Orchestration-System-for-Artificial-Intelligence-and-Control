"""Synthetic storage only: no native launch, Keychain, model or personal records."""
import os
from pathlib import Path
import sqlite3
from unittest.mock import patch

import pytest

from app.database import Database
from scripts.native import recovery
from scripts.native.personal_path import personal_database
from scripts.native.personal_permissions import applications
from scripts.acceptance import i11_native_owner_launch as launcher


def test_snapshot_includes_wal_never_overwrites_or_modifies_source(tmp_path):
    source = tmp_path / 'source.sqlite3'
    connection = sqlite3.connect(source)
    connection.execute('PRAGMA journal_mode=WAL')
    connection.execute('CREATE TABLE notes(id TEXT PRIMARY KEY,content TEXT)')
    connection.execute("INSERT INTO notes VALUES('synthetic','fixture')")
    connection.commit()
    output = tmp_path / 'review.sqlite3'
    report = recovery.snapshot(source, output)
    assert report['counts']['notes'] == 1 and report['integrity']
    assert output.stat().st_mode & 0o077 == 0
    with pytest.raises(FileExistsError): recovery.snapshot(source, output)
    link = tmp_path / 'link'; link.symlink_to(source)
    with pytest.raises(ValueError): recovery.inspect_database(link)
    assert connection.execute('SELECT count(*) FROM notes').fetchone()[0] == 1
    connection.close()


def test_permissions_persist_only_explicit_selections_and_revoke(tmp_path):
    assert applications(tmp_path) == ()
    assert applications(tmp_path, ['Calculator']) == ('Calculator',)
    assert applications(tmp_path) == ('Calculator',)
    with pytest.raises(ValueError): applications(tmp_path, ['/bin/sh'])
    assert applications(tmp_path) == ('Calculator',)
    assert applications(tmp_path, []) == ()
    path = personal_database(tmp_path).parent / 'applications.json'
    path.chmod(0o644)
    with pytest.raises(ValueError): applications(tmp_path)


def test_launcher_defaults_to_personal_and_explicit_disposable_has_no_profile_io():
    with patch.object(Path, 'is_file', return_value=True), patch.object(launcher, 'device_identity', return_value=b'x'*32), patch.object(launcher, 'applications', return_value=('Calculator',)) as profile, patch.object(launcher.subprocess, 'Popen') as spawn:
        spawn.return_value.wait.return_value = 0
        assert launcher.main(['--desktop']) == 0
        assert spawn.call_args.kwargs['env']['MOSAIC_NATIVE_PERSONAL_DATA'] == '1'
        assert spawn.call_args.kwargs['env']['MOSAIC_NATIVE_ALLOWED_APPLICATIONS'] == 'Calculator'
        profile.reset_mock()
        assert launcher.main(['--desktop', '--disposable-data']) == 0
        assert 'MOSAIC_NATIVE_PERSONAL_DATA' not in spawn.call_args.kwargs['env']
        profile.assert_not_called()


def test_invalid_profile_never_falls_back_to_temporary():
    with patch.object(Path, 'is_file', return_value=True), patch.object(launcher, 'device_identity', return_value=b'x'*32), patch.object(launcher, 'applications', side_effect=ValueError('invalid')), patch.object(launcher.subprocess, 'Popen') as spawn:
        assert launcher.main(['--desktop']) == 2
        spawn.assert_not_called()


def test_session_application_selection_does_not_modify_saved_permissions():
    with patch.object(Path,'is_file',return_value=True), patch.object(launcher,'device_identity',return_value=b'x'*32), patch.object(launcher,'applications',return_value=('Notes',)) as profile, patch.object(launcher.subprocess,'Popen') as spawn:
        spawn.return_value.wait.return_value=0
        assert launcher.main(['--desktop','--session-allow-app','Calculator'])==0
        assert profile.call_args.args[1] is None
        assert spawn.call_args.kwargs['env']['MOSAIC_NATIVE_ALLOWED_APPLICATIONS']=='Notes,Calculator'


def test_reviewed_conversation_import_preserves_target_and_rejects_conflict(tmp_path):
    from app.conversations import ConversationStore
    source = tmp_path / 'source.sqlite3'
    target = tmp_path / 'target.sqlite3'
    for path in (source, target):
        database = Database(path)
        store = ConversationStore(database)
        row = store.create('qwen3:1.7b')
        store.append_turn(row, 'Synthetic question', 'Synthetic answer')
        database.close()
    plan = recovery.conversation_plan(source)[0]
    with pytest.raises(ValueError): recovery.import_conversations(source, target, 'unreviewed')
    assert recovery.import_conversations(source, target, plan['sha256'])['messages'] == 2
    assert recovery.inspect_database(target)['counts']['conversations'] == 2
    with pytest.raises(ValueError): recovery.import_conversations(source, target, plan['sha256'])
    assert recovery.inspect_database(target)['counts']['conversation_messages'] == 4
    assert list((tmp_path/'backups').glob('pre-import-*.sqlite3'))


def test_note_task_memory_conversation_survive_backend_recreation(tmp_path):
    from backend.tests.test_personal_productivity import configured, AUTH
    from backend.tests.client import TestClient
    path = tmp_path / 'personal.sqlite3'
    with TestClient(configured(path, scheduler=False)) as client:
        note = client.post('/library/notes', headers=AUTH, json={'title':'Synthetic persistence','content':'Fixture only'}).json()
        task = client.post('/productivity/tasks', headers=AUTH, json={'title':'Synthetic task'}).json()
        memory = client.post('/memories', headers=AUTH, json={'text':'Synthetic memory'}).json()
        conversation = client.post('/conversations', headers=AUTH, json={}).json()
        store = client.app.state.conversations
        store.append_turn(store.get(conversation['id']), 'Synthetic question', 'Synthetic answer')
    snapshot = tmp_path / 'before-restart.sqlite3'
    recovery.snapshot(path, snapshot)
    with TestClient(configured(path, scheduler=False)) as client:
        assert client.get('/library/notes/'+note['id'], headers=AUTH).json()['content'] == 'Fixture only'
        assert client.get('/productivity/tasks/'+task['id'], headers=AUTH).json()['title'] == 'Synthetic task'
        assert client.get('/memories/'+memory['id'], headers=AUTH).json()['text'] == 'Synthetic memory'
        assert len(client.get('/conversations/'+conversation['id'], headers=AUTH).json()['messages']) == 2
    assert recovery.inspect_database(snapshot)['counts']['notes'] == 1
