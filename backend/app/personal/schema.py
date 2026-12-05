"""Additive schema 6. Canonical notes/subjects/automation remain the existing tables."""
STATEMENTS=(
    """CREATE TABLE personal_note_metadata (
        note_id TEXT PRIMARY KEY REFERENCES notes(id) ON DELETE CASCADE,
        subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
        tags TEXT NOT NULL DEFAULT '[]', archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1)),
        revision INTEGER NOT NULL DEFAULT 1, capture TEXT,
        import_key TEXT UNIQUE, import_hash TEXT)""",
    """CREATE TABLE personal_note_revisions (
        note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE, revision INTEGER NOT NULL,
        title TEXT NOT NULL,content TEXT NOT NULL,category TEXT,subject_id TEXT,tags TEXT NOT NULL,
        archived INTEGER NOT NULL,capture TEXT,created_at TEXT NOT NULL,
        PRIMARY KEY(note_id,revision))""",
    """CREATE TABLE personal_note_documents (
        document_id TEXT PRIMARY KEY REFERENCES knowledge_documents(id) ON DELETE CASCADE,
        note_id TEXT REFERENCES notes(id) ON DELETE SET NULL,note_revision INTEGER NOT NULL,
        UNIQUE(note_id,note_revision))""",
    """CREATE TABLE personal_library_settings (
        id INTEGER PRIMARY KEY CHECK(id=1),
        collection_id TEXT REFERENCES knowledge_collections(id) ON DELETE SET NULL)""",
    'INSERT INTO personal_library_settings(id) VALUES(1)',
    'CREATE VIRTUAL TABLE personal_notes_fts USING fts5(note_id UNINDEXED,title,content,tokenize="unicode61")',
    """INSERT INTO personal_note_metadata(note_id) SELECT id FROM notes""",
    """INSERT INTO personal_note_revisions
        SELECT n.id,1,n.title,n.content,n.category,NULL,'[]',0,NULL,n.updated_at FROM notes n""",
    'INSERT INTO personal_notes_fts SELECT id,title,content FROM notes',
    """CREATE TRIGGER personal_note_insert AFTER INSERT ON notes BEGIN
        INSERT INTO personal_note_metadata(note_id) VALUES(new.id);
        INSERT INTO personal_note_revisions VALUES(new.id,1,new.title,new.content,new.category,NULL,'[]',0,NULL,new.updated_at);
        INSERT INTO personal_notes_fts(note_id,title,content) VALUES(new.id,new.title,new.content); END""",
    """CREATE TRIGGER personal_note_update AFTER UPDATE ON notes BEGIN
        UPDATE personal_note_metadata SET revision=revision+1 WHERE note_id=new.id;
        INSERT INTO personal_note_revisions SELECT new.id,revision,new.title,new.content,new.category,
            subject_id,tags,archived,capture,new.updated_at FROM personal_note_metadata WHERE note_id=new.id;
        DELETE FROM personal_notes_fts WHERE note_id=new.id;
        INSERT INTO personal_notes_fts(note_id,title,content) VALUES(new.id,new.title,new.content);
        UPDATE knowledge_documents SET status='cancelled',error_code='personal_note_changed'
            WHERE id IN (SELECT document_id FROM personal_note_documents WHERE note_id=new.id); END""",
    """CREATE TRIGGER personal_note_delete BEFORE DELETE ON notes BEGIN
        DELETE FROM personal_notes_fts WHERE note_id=old.id;
        UPDATE knowledge_documents SET status='cancelled',error_code='personal_note_deleted'
            WHERE id IN (SELECT document_id FROM personal_note_documents WHERE note_id=old.id); END""",
    """CREATE TABLE personal_tasks (
        id TEXT PRIMARY KEY,title TEXT NOT NULL,description TEXT NOT NULL,
        note_id TEXT REFERENCES notes(id) ON DELETE SET NULL,note_revision INTEGER,
        origin TEXT NOT NULL CHECK(origin IN ('manual','ai_proposal')),
        state TEXT NOT NULL CHECK(state IN ('proposed','open','completed','cancelled','rejected')),
        priority TEXT NOT NULL CHECK(priority IN ('low','normal','high')),
        due_at REAL,remind_at REAL,revision INTEGER NOT NULL DEFAULT 1,
        automation_id TEXT UNIQUE REFERENCES automations(id) ON DELETE SET NULL,
        created_at REAL NOT NULL,updated_at REAL NOT NULL,approved_at REAL)""",
    'CREATE INDEX personal_tasks_due ON personal_tasks(state,due_at)',
    'CREATE INDEX personal_note_subject ON personal_note_metadata(subject_id,archived)',
)
