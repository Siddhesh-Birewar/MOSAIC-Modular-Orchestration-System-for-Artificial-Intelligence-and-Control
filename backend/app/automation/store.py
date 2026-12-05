"""SQLite state transitions shared by the scheduler and authenticated API."""

from __future__ import annotations

import json
from uuid import uuid4

from app.automation.actions import Actions, definition_data
from app.automation.contracts import Definition, encoded
from app.automation.schedule import display, next_due
from app.knowledge.types import KnowledgeError

ACTIVE = ('queued', 'running', 'waiting_for_approval')
ACTIVE_SQL = "('queued','running','waiting_for_approval')"
MAX_DEFINITIONS = 100
HISTORY_LIMIT = 500
INBOX_LIMIT = 250


class Store:
    def __init__(self, actions: Actions, clock, timezone: str) -> None:
        self.actions, self.db, self.clock, self.timezone = actions, actions.db, clock, timezone

    def get(self, identity: str) -> dict:
        with self.db.transaction() as conn:
            row = conn.execute('SELECT * FROM automations WHERE id=?', (identity,)).fetchone()
        if row is None:
            raise KnowledgeError('automation_not_found', 404)
        return dict(row)

    def normalize(self, definition: Definition) -> Definition:
        definition = definition.model_copy(update={'timezone': definition.timezone or self.timezone})
        self.actions.clean(definition)
        return definition

    def definition(self, row: dict) -> Definition:
        return Definition.model_validate_json(row['definition'])

    def view(self, row: dict) -> dict:
        definition = self.definition(row)
        tz = definition.timezone
        return {'id': row['id'], **definition_data(definition), 'enabled': bool(row['enabled']),
                'revision': row['revision'], 'authorized': bool(row['grant']),
                'created_at': display(row['created']), 'updated_at': display(row['modified']),
                'next_run_at': display(row['next_due'], tz), 'next_run_utc': display(row['next_due']),
                'last_run_at': display(row['last_run'], tz), 'last_run_utc': display(row['last_run']),
                'poll_error': row['poll_error']}

    def list(self) -> list[dict]:
        with self.db.transaction() as conn:
            rows = conn.execute('SELECT * FROM automations ORDER BY created DESC,id').fetchall()
        return [self.view(dict(row)) for row in rows]

    def create(self, definition: Definition) -> dict:
        definition = self.normalize(definition)
        identity, now = str(uuid4()), self.clock()
        with self.db.transaction() as conn:
            if conn.execute('SELECT count(*) FROM automations').fetchone()[0] >= MAX_DEFINITIONS:
                raise KnowledgeError('automation_registry_limit', 409)
            conn.execute('INSERT INTO automations(id,definition,revision,created,modified) VALUES(?,?,1,?,?)',
                         (identity, encoded(definition_data(definition)), now, now))
        return self.view(self.get(identity))

    def edit(self, identity: str, definition: Definition, revision: int) -> dict:
        definition = self.normalize(definition)
        now = self.clock()
        with self.db.transaction() as conn:
            changed = conn.execute("""UPDATE automations SET definition=?,revision=revision+1,enabled=0,
                grant=NULL,modified=?,next_due=NULL,observation=NULL,last_edge=NULL,poll_error=NULL,last_slot=NULL
                WHERE id=? AND revision=?""", (encoded(definition_data(definition)), now, identity, revision))
            if not changed.rowcount:
                raise KnowledgeError('automation_revision_changed', 409)
            self.cancel_queued(conn, identity, now)
        return self.view(self.get(identity))

    def enable(self, identity: str, revision: int, enabled: bool) -> dict:
        row = self.get(identity)
        if row['revision'] != revision:
            raise KnowledgeError('automation_revision_changed', 409)
        definition = self.definition(row)
        now = self.clock()
        grant = self.actions.authorization(identity, revision, definition) if enabled else None
        if enabled and row['enabled']:
            if row['grant'] != grant:
                raise KnowledgeError('automation_pause_before_reauthorization', 409)
            return self.view(row)
        due = next_due(definition, max(now, row['last_slot'] or now),
                       inclusive=row['last_slot'] is None) if enabled else None
        with self.db.transaction() as conn:
            conn.execute("""UPDATE automations SET enabled=?,grant=?,modified=?,next_due=?,
                revision=revision+? WHERE id=?""",
                (int(enabled), grant, now, due, int(not enabled and row['enabled']), identity))
            if not enabled:
                self.cancel_queued(conn, identity, now)
        return self.view(self.get(identity))

    @staticmethod
    def cancel_queued(conn, identity: str, now: float) -> None:
        conn.execute("""UPDATE automation_runs SET state='cancelled',end=?,error='authorization_revoked'
            WHERE automation_id=? AND state='queued'""", (now, identity))

    def update_schedule(self, conn, row: dict, due: float, **changes) -> None:
        # Columns come only from the scheduler.
        values = {'last_slot': due, **changes}
        conn.execute('UPDATE automations SET '+','.join(key+'=?' for key in values)+' WHERE id=? AND revision=?',
                     (*values.values(), row['id'], row['revision']))

    def inbox(self, conn, row: dict, dedup: str, title: str, message: str, severity: str,
              *, run_id: str | None = None) -> None:
        policy = self.actions.policy
        title = policy.output(policy.context(title[:120]), 'Automation notification')
        message = policy.output(policy.context(message[:1200]), 'Automation notification')
        conn.execute("""INSERT OR IGNORE INTO automation_notifications
            (id,automation_id,run_id,dedup,title,message,severity,created) VALUES(?,?,?,?,?,?,?,?)""",
            (str(uuid4()), row['id'], run_id, dedup, title, message, severity, self.clock()))
        conn.execute("""DELETE FROM automation_notifications WHERE id NOT IN (
            SELECT id FROM automation_notifications ORDER BY rowid DESC LIMIT ?)""", (INBOX_LIMIT,))

    def queue(self, conn, row: dict, due: float, slot: str, now: float, state: str = 'queued',
              error: str | None = None) -> str | None:
        identity = str(uuid4())
        cursor = conn.execute("""INSERT OR IGNORE INTO automation_runs
            (id,automation_id,revision,slot,trigger_time,state,ready,end,error)
            VALUES (?,?,?,?,?,?,?,?,?)""", (identity, row['id'], row['revision'], slot, due, state, now,
                                          now if state == 'skipped' else None, error))
        if not cursor.rowcount:
            return None
        if state == 'queued':
            conn.execute('UPDATE automations SET last_run=? WHERE id=?', (now, row['id']))
        self.trim(conn)
        return identity

    @staticmethod
    def trim(conn) -> None:
        conn.execute(f"""DELETE FROM automation_runs WHERE state NOT IN {ACTIVE_SQL} AND id NOT IN (
            SELECT id FROM automation_runs WHERE state NOT IN {ACTIVE_SQL} ORDER BY rowid DESC LIMIT ?)""",
            (HISTORY_LIMIT,))

    def recover(self) -> int:
        now = self.clock()
        with self.db.transaction() as conn:
            rows = conn.execute(f"""SELECT id,external_inflight,steps FROM automation_runs
                WHERE state IN {ACTIVE_SQL}""").fetchall()
            for row in rows:
                state = 'unknown_outcome' if row['external_inflight'] else 'interrupted'
                steps = json.loads(row['steps'])
                if steps and steps[-1]['state'] == 'running':
                    steps[-1]['state'] = state
                    if steps[-1].get('approval') == 'pending':
                        steps[-1]['approval'] = 'revoked'
                conn.execute("""UPDATE automation_runs SET state=?,end=?,steps=?,error='backend_restarted',
                    external_inflight=0 WHERE id=?""", (state, now, encoded(steps), row['id']))
            self.trim(conn)
        return len(rows)

    def run(self, identity: str) -> dict:
        with self.db.transaction() as conn:
            row = conn.execute('SELECT * FROM automation_runs WHERE id=?', (identity,)).fetchone()
        if row is None:
            raise KnowledgeError('automation_run_not_found', 404)
        return dict(row)

    def history(self, identity: str | None = None) -> list[dict]:
        with self.db.transaction() as conn:
            rows = conn.execute("""SELECT r.*, a.definition FROM automation_runs r
                JOIN automations a ON a.id=r.automation_id WHERE (? IS NULL OR r.automation_id=?)
                ORDER BY r.rowid DESC LIMIT 100""", (identity, identity)).fetchall()
        return [self.run_view(dict(row), self.definition(row).timezone) for row in rows]

    def run_view(self, row: dict, timezone: str) -> dict:
        values = {key: row[key] for key in ('id','automation_id','revision','state','error','attempt','duration')}
        return {**values, 'trigger_at': display(row['trigger_time'], timezone),
                'trigger_utc': display(row['trigger_time']), 'started_at': display(row['start']),
                'ended_at': display(row['end']), 'steps': json.loads(row['steps']),
                'retry_at': display(row['ready']) if row['state'] == 'queued' and row['attempt'] else None}

    def notifications(self, unread: bool) -> list[dict]:
        with self.db.transaction() as conn:
            rows = conn.execute("""SELECT id,automation_id,run_id,title,message,severity,created,read
                FROM automation_notifications WHERE (?=0 OR read=0) ORDER BY rowid DESC LIMIT 100""",
                (int(unread),)).fetchall()
        return [{**dict(row), 'created': display(row['created']), 'read': bool(row['read'])} for row in rows]

    def notification(self, identity: str, delete: bool) -> None:
        sql = 'DELETE FROM automation_notifications' if delete else 'UPDATE automation_notifications SET read=1'
        with self.db.transaction() as conn:
            if not conn.execute(sql+' WHERE id=?', (identity,)).rowcount:
                raise KnowledgeError('automation_notification_not_found', 404)
