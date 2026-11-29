"""Phase 10 durable registry, run ledger and private notification inbox."""

STATEMENTS = (
    """CREATE TABLE automations (
        id TEXT PRIMARY KEY, definition TEXT NOT NULL, revision INTEGER NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 0, grant TEXT, created REAL NOT NULL,
        modified REAL NOT NULL, next_due REAL, last_run REAL,
        observation TEXT, last_edge REAL, poll_error TEXT, last_slot REAL
    )""",
    'CREATE INDEX automation_due ON automations(enabled,next_due)',
    """CREATE TABLE automation_runs (
        id TEXT PRIMARY KEY, automation_id TEXT NOT NULL REFERENCES automations(id) ON DELETE CASCADE,
        revision INTEGER NOT NULL, slot TEXT NOT NULL, trigger_time REAL NOT NULL,
        state TEXT NOT NULL, start REAL, end REAL, duration REAL,
        steps TEXT NOT NULL DEFAULT '[]', error TEXT, attempt INTEGER NOT NULL DEFAULT 0,
        ready REAL NOT NULL, external_inflight INTEGER NOT NULL DEFAULT 0,
        UNIQUE(automation_id, revision, slot)
    )""",
    'CREATE INDEX automation_run_ready ON automation_runs(state,ready)',
    """CREATE UNIQUE INDEX automation_one_active ON automation_runs(automation_id)
       WHERE state IN ('queued','running','waiting_for_approval')""",
    """CREATE TABLE automation_notifications (
        id TEXT PRIMARY KEY, automation_id TEXT REFERENCES automations(id) ON DELETE SET NULL,
        run_id TEXT REFERENCES automation_runs(id) ON DELETE SET NULL,
        dedup TEXT NOT NULL UNIQUE, title TEXT NOT NULL, message TEXT NOT NULL,
        severity TEXT NOT NULL, created REAL NOT NULL, read INTEGER NOT NULL DEFAULT 0
    )""",
)
