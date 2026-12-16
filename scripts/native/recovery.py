"""Offline, content-free recovery inspection and exclusive SQLite snapshots.

Never overwrite records or snapshot files. Imports require an exact reviewed plan.
"""
import argparse
import json
import hashlib
import os
from pathlib import Path
import sqlite3
import stat
import secrets
from contextlib import contextmanager
from collections.abc import Iterator

TABLES = ('notes', 'conversations', 'conversation_messages', 'personal_tasks',
          'memories', 'personal_note_revisions')


def inspect_database(path: Path) -> dict:
    with readonly(path) as connection:
        tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        return {'schema': connection.execute('PRAGMA user_version').fetchone()[0],
                'integrity': connection.execute('PRAGMA integrity_check').fetchone()[0] == 'ok',
                'counts': {name: connection.execute('SELECT count(*) FROM ' + name).fetchone()[0]
                           for name in TABLES if name in tables}}


@contextmanager
def readonly(path: Path) -> Iterator[sqlite3.Connection]:
    path = Path(path).absolute()
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1:
        raise ValueError('unsafe_recovery_source')
    connection = sqlite3.connect(path.as_uri() + '?mode=ro', uri=True, timeout=5)
    connection.execute('PRAGMA query_only=ON')
    try:
        yield connection
    finally:
        connection.close()


def snapshot(source: Path, destination: Path) -> dict:
    """SQLite backup includes committed WAL data; O_EXCL forbids replacement."""
    destination = Path(destination).absolute()
    parent = destination.parent
    info = parent.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise ValueError('private_recovery_directory_required')
    with readonly(source) as original:
        fd = os.open(destination, os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
        os.close(fd)
        try:
            copy = sqlite3.connect(destination)
            try:
                original.backup(copy)
            finally:
                copy.close()
            result = inspect_database(destination)
            if not result['integrity']:
                raise ValueError('invalid_recovery_snapshot')
            return result
        except BaseException:
            # Preserve partial snapshots for diagnosis; never delete owner files.
            raise


def conversation_plan(source: Path) -> tuple[dict, list, list]:
    """Fingerprint exact rows without displaying contents; refuse linked project data."""
    with readonly(source) as connection:
        connection.execute('BEGIN')
        if connection.execute('PRAGMA user_version').fetchone()[0] not in {6,7,8,9}:
            raise ValueError('review_schema_before_import')
        rows = connection.execute('SELECT id,model,created_at FROM conversations ORDER BY id').fetchall()
        messages = connection.execute('SELECT conversation_id,seq,role,content,project_id FROM conversation_messages ORDER BY conversation_id,seq').fetchall()
        if any(row[4] is not None for row in messages):
            raise ValueError('project_data_requires_separate_review')
    digest = hashlib.sha256(json.dumps([rows, messages], ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()
    return {'sha256': digest, 'conversations': len(rows), 'messages': len(messages)}, rows, messages


def import_conversations(source: Path, target: Path, approved_digest: str) -> dict:
    """Explicit offline import only: all-or-nothing, conflicts rejected, no updates."""
    from app.database import Database
    plan, rows, messages = conversation_plan(source)
    if approved_digest != plan['sha256'] or source.resolve() == target.resolve():
        raise ValueError('recovery_review_mismatch')
    # Take a durable pre-migration copy; a live backend later fails exclusive ownership.
    backups = target.parent / 'backups'
    if not backups.exists() and not backups.is_symlink():
        backups.mkdir(mode=0o700)
    if target.exists():
        snapshot(target, backups / ('pre-import-' + secrets.token_hex(12) + '.sqlite3'))
    database = Database(target)
    try:
        with database.transaction() as connection:
            if any(connection.execute('SELECT 1 FROM conversations WHERE id=?', (row[0],)).fetchone() for row in rows):
                raise ValueError('conversation_conflict_review_required')
            connection.executemany('INSERT INTO conversations(id,model,created_at) VALUES(?,?,?)', rows)
            connection.executemany('INSERT INTO conversation_messages(conversation_id,seq,role,content,project_id) VALUES(?,?,?,?,?)', messages)
    finally:
        database.close()
    return plan


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('operation', choices=('inspect', 'backup', 'stage', 'plan-conversations', 'import-conversations'))
    parser.add_argument('--source', type=Path, required=True)
    parser.add_argument('--output', type=Path)
    parser.add_argument('--approve-sha256', help='exact fingerprint from reviewed plan; imports conversations only')
    args = parser.parse_args()
    try:
        if args.operation == 'inspect':
            result = inspect_database(args.source)
        elif args.operation == 'plan-conversations':
            result = conversation_plan(args.source)[0]
        elif args.operation == 'import-conversations':
            from scripts.native.personal_path import personal_database
            import pwd
            if not args.approve_sha256:
                parser.error('--approve-sha256 is required after reviewing plan-conversations')
            target = personal_database(Path(pwd.getpwuid(os.getuid()).pw_dir))
            result = import_conversations(args.source, target, args.approve_sha256)
        else:
            if args.output is None:
                parser.error('--output is required; it must not already exist')
            result = snapshot(args.source, args.output)
            # A stage is deliberately unchanged. No migration of the source or
            # import into the personal DB is authorized by making a copy.
        print(json.dumps(result, sort_keys=True))
        return 0
    except (OSError, ValueError, sqlite3.Error):
        print('Recovery refused: check file ownership, private output directory, integrity and a new output filename.')
        return 2


if __name__ == '__main__':
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'backend'))
    raise SystemExit(main())
