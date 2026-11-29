"""Migration 4. Secrets and live approvals remain outside SQLite."""
STATEMENTS = [
    """CREATE TABLE plugins (
        id TEXT PRIMARY KEY, provider TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 0,
        generation INTEGER NOT NULL DEFAULT 0, config TEXT NOT NULL DEFAULT '{}',
        config_key TEXT, checked_at TEXT, health TEXT NOT NULL DEFAULT 'unchecked',
        error TEXT, protocol TEXT, provider_version TEXT
    )""",
    """CREATE TABLE plugin_capabilities (
        plugin_id TEXT NOT NULL REFERENCES plugins(id) ON DELETE CASCADE,
        name TEXT NOT NULL, kind TEXT NOT NULL, metadata TEXT NOT NULL,
        digest TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 0,
        model_visible INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(plugin_id,name,kind)
    )""",
    """CREATE TABLE plugin_audit (
        id INTEGER PRIMARY KEY, timestamp TEXT NOT NULL, tool_id TEXT NOT NULL,
        decision TEXT NOT NULL, outcome TEXT NOT NULL, category TEXT, duration REAL
    )""",
]
