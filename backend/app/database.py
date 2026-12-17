"""Small, process-local SQLite database with atomic schema migrations."""

from contextlib import contextmanager
from pathlib import Path
import os
import sqlite3
import stat
import sys
import threading
from collections.abc import Iterator

from app.security.file_lock import acquire_file_lock


def default_database_path() -> Path:
    if os.name == "nt":
        base = Path(os.getenv("LOCALAPPDATA", Path.home() / "AppData/Local"))
    elif sys_platform() == "darwin":
        base = Path.home() / "Library/Application Support"
    else:
        base = Path(os.getenv("XDG_DATA_HOME", Path.home() / ".local/share"))
    return base / "MOSAIC" / "mosaic.sqlite3"


def sys_platform() -> str:
    return sys.platform


class DatabaseOwnershipError(RuntimeError):
    """Persistent startup could not obtain exclusive backend ownership."""


SCHEMA_VERSION = 10


class Database:
    """One writable SQLite connection under an exclusive backend lease."""

    def __init__(self, path: str | Path) -> None:
        self.path = str(path)
        self._lock = threading.RLock()
        self._lease: int | None = None
        connection = None
        try:
            if self.path != ":memory:":
                self.path = self._own_path(Path(self.path).expanduser())
            connection = sqlite3.connect(self.path, timeout=10, check_same_thread=False)
            self.connection = connection
            self.connection.row_factory = sqlite3.Row
            self.connection.execute("PRAGMA foreign_keys = ON")
            self.connection.execute("PRAGMA busy_timeout = 10000")
            self.migrate()
        except BaseException:
            try:
                if connection is not None:
                    connection.close()
            finally:
                self._release()
            raise

    def _own_path(self, location: Path) -> str:
        if os.name != 'posix' or not hasattr(os, 'O_NOFOLLOW'):
            raise DatabaseOwnershipError("Persistent MOSAIC storage requires POSIX file locking")
        location.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        # Resolve parent aliases such as /tmp on macOS. Never follow a DB leaf symlink.
        location = location.parent.resolve(strict=True) / location.name
        parent = location.parent.stat()
        if parent.st_uid != os.getuid() or parent.st_mode & 0o022:
            raise ValueError("MOSAIC_DB_PATH must be in an owner-held directory without shared write access")
        if location.is_symlink():
            raise ValueError("MOSAIC_DB_PATH must not be a symbolic link")
        lock = location.with_name(location.name + ".backend.lock")
        try:
            self._lease = acquire_file_lock(lock)
        except BlockingIOError:
            raise DatabaseOwnershipError("Another MOSAIC backend owns this database") from None
        except (OSError, AttributeError):
            raise DatabaseOwnershipError("Cannot acquire exclusive MOSAIC database ownership") from None

        flags = os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW | os.O_NONBLOCK
        descriptor = os.open(location, flags, 0o600)
        try:
            info = os.fstat(descriptor)
            if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_uid != os.getuid():
                raise ValueError("MOSAIC_DB_PATH must refer to an owner-held, singly linked regular file")
            current = location.lstat()
            if (current.st_dev, current.st_ino, current.st_nlink) != (info.st_dev, info.st_ino, 1):
                raise ValueError("MOSAIC_DB_PATH changed during startup")
            # macOS filesystems may resolve case and Unicode aliases to the same file.
            # Refuse configurations which do not name the actual directory entry.
            if not any(entry.name == location.name for entry in location.parent.iterdir()):
                raise ValueError("MOSAIC_DB_PATH must use the exact database filename")
            os.fchmod(descriptor, 0o600)
        finally:
            os.close(descriptor)
        for suffix in ('-journal', '-wal', '-shm'):
            sidecar = location.with_name(location.name + suffix)
            try:
                info = sidecar.lstat()
            except FileNotFoundError:
                continue
            if (not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_uid != os.getuid()
                    or info.st_mode & 0o077):
                raise ValueError("MOSAIC_DB_PATH has an unsafe SQLite sidecar")
        return str(location)

    def _release(self) -> None:
        if self._lease is not None:
            os.close(self._lease)
            self._lease = None

    @contextmanager
    def transaction(self) -> Iterator[sqlite3.Connection]:
        with self._lock:
            try:
                self.connection.execute("BEGIN IMMEDIATE")
                yield self.connection
                self.connection.commit()
            except BaseException:
                self.connection.rollback()
                raise

    def migrate(self) -> None:
        with self._lock:
            self.connection.execute("BEGIN IMMEDIATE")
            try:
                version = self.connection.execute("PRAGMA user_version").fetchone()[0]
                if version > SCHEMA_VERSION:
                    raise ValueError("Database schema is newer than this MOSAIC version")
                if version < 1:
                    script = """
                    CREATE TABLE conversations (
                        id TEXT PRIMARY KEY,
                        model TEXT NOT NULL,
                        created_at TEXT NOT NULL
                    );
                    CREATE TABLE conversation_messages (
                        conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
                        seq INTEGER NOT NULL,
                        role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
                        content TEXT NOT NULL,
                        PRIMARY KEY(conversation_id, seq)
                    );
                    CREATE TABLE notes (
                        id TEXT PRIMARY KEY, title TEXT NOT NULL, content TEXT NOT NULL,
                        category TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
                    );
                    CREATE INDEX notes_title_idx ON notes(title);
                    CREATE TABLE subjects (
                        id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, description TEXT,
                        created_at TEXT NOT NULL, updated_at TEXT NOT NULL
                    );
                    CREATE TABLE topics (
                        id TEXT PRIMARY KEY, subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
                        name TEXT NOT NULL, description TEXT, status TEXT NOT NULL DEFAULT 'not_started'
                            CHECK(status IN ('not_started', 'in_progress', 'completed')),
                        progress INTEGER CHECK(progress IS NULL OR (progress >= 0 AND progress <= 100)),
                        revision_date TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
                        UNIQUE(subject_id, name)
                    );
                    CREATE TABLE memories (
                        id TEXT PRIMARY KEY, text TEXT NOT NULL CHECK(length(text) <= 4000),
                        category TEXT, source TEXT, enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
                        importance INTEGER CHECK(importance IS NULL OR (importance >= 1 AND importance <= 5)),
                        created_at TEXT NOT NULL, updated_at TEXT NOT NULL
                    );
                    CREATE INDEX memories_enabled_idx ON memories(enabled, updated_at DESC);
                    PRAGMA user_version = 1;
                    """
                    for statement in script.split(";"):
                        if statement.strip():
                            self.connection.execute(statement)
                if version < 2:
                    from app.knowledge.schema import STATEMENTS
                    for statement in STATEMENTS:
                        self.connection.execute(statement)
                    self.connection.execute('PRAGMA user_version = 2')
                # A killed process cannot finish its indexing job; retain the old revision if any.
                if version < 3:
                    from app.projects.schema import STATEMENTS as PROJECT_STATEMENTS
                    for statement in PROJECT_STATEMENTS:self.connection.execute(statement)
                    self.connection.execute('PRAGMA user_version = 3')
                if version < 4:
                    from app.plugins.schema import STATEMENTS as PLUGIN_STATEMENTS
                    for statement in PLUGIN_STATEMENTS:
                        self.connection.execute(statement)
                    self.connection.execute('PRAGMA user_version = 4')
                if version < 5:
                    from app.automation.schema import STATEMENTS as AUTOMATION_STATEMENTS
                    for statement in AUTOMATION_STATEMENTS:
                        self.connection.execute(statement)
                    self.connection.execute('PRAGMA user_version = 5')
                if version < 6:
                    from app.personal.schema import STATEMENTS as PERSONAL_STATEMENTS
                    for statement in PERSONAL_STATEMENTS:self.connection.execute(statement)
                    self.connection.execute('PRAGMA user_version = 6')
                if version < 7:
                    from app.personal.product_schema import STATEMENTS as PRODUCT_STATEMENTS
                    for statement in PRODUCT_STATEMENTS:self.connection.execute(statement)
                    self.connection.execute('PRAGMA user_version = 7')
                if version < 8:
                    self.connection.execute("ALTER TABLE personal_shortcuts ADD COLUMN triggers TEXT NOT NULL DEFAULT '[]'")
                    self.connection.execute('PRAGMA user_version = 8')
                if version < 9:
                    self.connection.execute("ALTER TABLE personal_shortcuts ADD COLUMN description TEXT NOT NULL DEFAULT ''")
                    self.connection.execute('''CREATE TABLE personal_shortcut_runs (
                        id INTEGER PRIMARY KEY, shortcut_id TEXT NOT NULL, name TEXT NOT NULL,
                        source TEXT NOT NULL, tool_id TEXT NOT NULL, status TEXT NOT NULL,
                        result TEXT NOT NULL, created_at REAL NOT NULL
                    )''')
                    self.connection.execute('PRAGMA user_version = 9')
                if version < 10:
                    self.connection.execute("""CREATE TABLE personal_calendar_events (
                        id TEXT PRIMARY KEY, title TEXT NOT NULL, starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
                        created_at TEXT NOT NULL, updated_at TEXT NOT NULL, revision INTEGER NOT NULL,
                        deleted_at TEXT, CHECK(starts_at < ends_at), CHECK(revision > 0)
                    )""")
                    self.connection.execute(
                        'CREATE INDEX personal_calendar_start ON personal_calendar_events(starts_at, id) WHERE deleted_at IS NULL'
                    )
                    self.connection.execute('PRAGMA user_version = 10')
                self.connection.execute("UPDATE projects SET index_status='interrupted' WHERE index_status='indexing'")
                self.connection.execute('DELETE FROM knowledge_collections WHERE managed_project_id IS NOT NULL AND id NOT IN (SELECT collection_id FROM projects WHERE collection_id IS NOT NULL)')
                self.connection.execute("UPDATE knowledge_documents SET status=CASE WHEN revision>0 THEN 'ready' ELSE 'failed' END, error_code='interrupted' WHERE status='indexing'")
                self.connection.commit()
            except BaseException:
                self.connection.rollback()
                raise

    def close(self) -> None:
        with self._lock:
            try:
                self.connection.close()
            finally:
                self._release()


__all__ = ["Database", "DatabaseOwnershipError", "default_database_path"]
