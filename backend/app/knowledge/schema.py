"""Schema 2 knowledge storage, applied within the existing atomic migration."""

STATEMENTS = [
    """CREATE TABLE knowledge_collections (
        id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL)""",
    """CREATE TABLE knowledge_documents (
        id TEXT PRIMARY KEY, collection_id TEXT NOT NULL REFERENCES knowledge_collections(id) ON DELETE CASCADE,
        filename TEXT NOT NULL, title TEXT NOT NULL, content_hash TEXT NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('indexing','ready','failed','needs_ocr','cancelled')),
        error_code TEXT, embedding_key TEXT, revision INTEGER NOT NULL DEFAULT 0,
        size_bytes INTEGER NOT NULL, page_count INTEGER NOT NULL DEFAULT 0,
        metrics TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        UNIQUE(collection_id,content_hash))""",
    """CREATE TABLE knowledge_pages (
        document_id TEXT NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
        ordinal INTEGER NOT NULL, page INTEGER, text TEXT NOT NULL, method TEXT NOT NULL,
        PRIMARY KEY(document_id,ordinal))""",
    """CREATE TABLE knowledge_embeddings (
        id TEXT PRIMARY KEY, model_key TEXT NOT NULL, model_name TEXT NOT NULL, model_digest TEXT NOT NULL,
        dimension INTEGER NOT NULL, text_hash TEXT NOT NULL, vector BLOB NOT NULL,
        UNIQUE(model_key,text_hash))""",
    """CREATE TABLE knowledge_chunks (
        id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
        ordinal INTEGER NOT NULL, text TEXT NOT NULL, page INTEGER, section TEXT, estimated_tokens INTEGER NOT NULL,
        method TEXT NOT NULL, embedding_id TEXT NOT NULL REFERENCES knowledge_embeddings(id),
        UNIQUE(document_id,ordinal))""",
    'CREATE INDEX knowledge_documents_collection_idx ON knowledge_documents(collection_id,status)',
    'CREATE INDEX knowledge_chunks_document_idx ON knowledge_chunks(document_id,ordinal)',
    'CREATE VIRTUAL TABLE knowledge_fts USING fts5(chunk_id UNINDEXED,text,tokenize="unicode61")',
    """CREATE TRIGGER knowledge_chunks_insert AFTER INSERT ON knowledge_chunks BEGIN
        INSERT INTO knowledge_fts(chunk_id,text) VALUES(new.id,new.text); END""",
    """CREATE TRIGGER knowledge_chunks_delete AFTER DELETE ON knowledge_chunks BEGIN
        DELETE FROM knowledge_fts WHERE chunk_id=old.id; END""",
]
