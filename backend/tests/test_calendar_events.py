"""Local calendar acceptance using a disposable database and an inert model."""
from uuid import uuid4

from app.database import Database, SCHEMA_VERSION
from backend.tests.client import TestClient
from backend.tests.test_personal_productivity import AUTH, configured, create_note

PATH = '/productivity/calendar/events'
WEEK = {'start': '2030-01-07T00:00:00Z', 'end': '2030-01-14T00:00:00Z'}


def test_local_calendar_migration_restart_and_revision_checks(tmp_path):
    path = tmp_path / 'events.sqlite3'
    with TestClient(configured(path, scheduler=False)) as client:
        note = create_note(client)
    db = Database(path)
    with db.transaction() as conn:
        conn.execute('DROP TABLE personal_calendar_events')
        conn.execute('PRAGMA user_version=9')
    db.close()
    body = {'title': 'Synthetic study event', 'starts_at': '2030-01-07T05:00:00+05:30',
            'ends_at': '2030-01-07T06:30:00+05:30', 'request_id': str(uuid4())}
    with TestClient(configured(path, scheduler=False)) as client:
        assert client.get(PATH, params=WEEK).status_code == 401
        assert client.post(PATH, json=body).status_code == 401
        assert client.post(PATH, headers=AUTH, json={**body, 'ends_at': body['starts_at']}).status_code == 422
        assert client.post(PATH, headers=AUTH, json={**body, 'starts_at': 1800000000}).status_code == 422
        assert client.post(PATH, headers=AUTH, json={**body, 'title': AUTH['Authorization'].split()[-1]}).status_code == 422
        first = client.post(PATH, headers=AUTH, json=body)
        assert first.status_code == 201
        saved = first.json()
        assert len(client.get(PATH, params=WEEK, headers=AUTH).json()['events']) == 1
        assert client.post(PATH, headers=AUTH, json=body).json() == saved
        assert client.post(PATH, headers=AUTH, json={**body, 'title': 'Different event'}).status_code == 409
        assert saved['starts_at'] == '2030-01-06T23:30:00.000000+00:00'
        assert client.get('/library/notes/'+note['id'], headers=AUTH).status_code == 200
        assert client.app.state.database.connection.execute('PRAGMA user_version').fetchone()[0] == SCHEMA_VERSION
    with TestClient(configured(path, scheduler=False)) as client:
        assert client.get(PATH, params=WEEK, headers=AUTH).json()['events'] == [saved]
        edit = {key: value for key, value in body.items() if key != 'request_id'}
        updated_path = PATH + '/' + saved['id']
        assert client.put(updated_path, headers=AUTH, json={**edit, 'revision': 2}).status_code == 409
        updated = client.put(updated_path, headers=AUTH, json={**edit, 'title': 'Edited event', 'revision': 1})
        assert updated.json()['revision'] == 2
        assert client.post(updated_path+'/delete', headers=AUTH, json={'revision': 2, 'confirmed': False}).status_code == 422
        assert client.post(updated_path+'/delete', headers=AUTH, json={'revision': 1, 'confirmed': True}).status_code == 409
        assert client.post(updated_path+'/delete', headers=AUTH, json={'revision': 2, 'confirmed': True}).json() == {'deleted': True}
        assert client.get(PATH, params=WEEK, headers=AUTH).json() == {'events': []}
        assert client.post(PATH, headers=AUTH, json=body).status_code == 409
        assert client.app.state.ollama.calls == 0
