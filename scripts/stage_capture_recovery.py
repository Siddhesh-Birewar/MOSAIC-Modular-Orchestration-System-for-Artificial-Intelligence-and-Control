"""Explicitly snapshot an owner-approved Capture journal into the native recovery store."""
import argparse
import hashlib
import os
from pathlib import Path
import sys
from uuid import UUID
if __package__ in {None, ''}:
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from app.capture import CaptureError
from app.capture_session import inspect_session
from app.personal.capture_recovery import journal_bytes, private_directory


def stage(source: Path, database: Path, expected: str) -> str:
    """No overwrite/merge; never touches SQLite or discovers owner recordings."""
    raw = journal_bytes(source)
    digest = hashlib.sha256(raw).hexdigest()
    if digest != expected:
        raise CaptureError('capture_source_changed')
    # Validate a private snapshot, including interrupted/truncated final records.
    from tempfile import TemporaryDirectory
    with TemporaryDirectory(prefix='mosaic-stage-check-') as temporary:
        directory=Path(temporary); file=directory/'transcript.jsonl';file.write_bytes(raw);file.chmod(0o600)
        value=inspect_session(directory)
        identity=str(UUID(value['session_id']))
    parent=database.absolute().parent
    private_directory(parent)
    root=parent/'capture-sessions'
    root.mkdir(mode=0o700,exist_ok=True);private_directory(root)
    destination=root/identity
    if destination.exists():
        if journal_bytes(destination)!=raw:raise CaptureError('capture_stage_conflict')
        return identity
    # Validate first; exclusive creation never replaces another session.
    destination.mkdir(mode=0o700)
    fd=os.open(destination/'transcript.jsonl',os.O_CREAT|os.O_EXCL|os.O_WRONLY|os.O_NOFOLLOW,0o600)
    with os.fdopen(fd,'wb') as output:output.write(raw);output.flush();os.fsync(output.fileno())
    return identity


def main() -> int:
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,required=True)
    parser.add_argument('--database',type=Path,required=True,help='Existing selected profile database; never opened')
    parser.add_argument('--sha256',required=True)
    parser.add_argument('--approve',action='store_true')
    args=parser.parse_args()
    if not args.approve:parser.error('Explicit snapshot approval required')
    try:
        stage(args.source,args.database,args.sha256)
        print('Capture checkpoint snapshot staged. Source unchanged. No database writes.')
        return 0
    except (OSError,ValueError,CaptureError):
        print('Staging rejected. Check permissions, source digest and session identity. Nothing overwritten.')
        return 1
if __name__=='__main__':raise SystemExit(main())
