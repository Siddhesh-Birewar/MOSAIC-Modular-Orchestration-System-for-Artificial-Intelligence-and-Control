"""Schema 7: immutable desktop text sources and saved typed shortcuts in canonical SQLite."""
STATEMENTS=(
    '''CREATE TABLE personal_text_sources (
       id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, raw_text TEXT NOT NULL,
       digest TEXT NOT NULL, created_at TEXT NOT NULL)''',
    '''CREATE TABLE personal_shortcuts (
       id TEXT PRIMARY KEY, name TEXT NOT NULL COLLATE NOCASE UNIQUE,
       tool_id TEXT NOT NULL, arguments TEXT NOT NULL, binding TEXT UNIQUE,
       revision INTEGER NOT NULL, enabled INTEGER NOT NULL CHECK(enabled IN (0,1)))''',
)
