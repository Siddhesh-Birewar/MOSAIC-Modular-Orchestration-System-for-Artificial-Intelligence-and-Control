"""Owner-staged Capture recovery. No device, arbitrary paths, model or new database."""
import hashlib
import os
from pathlib import Path
import stat
from tempfile import TemporaryDirectory
from uuid import UUID

from app.capture import CaptureError
from app.capture_processing import NotesBundle
from app.knowledge.types import KnowledgeError
from app.personal.contracts import CaptureImport
from app.personal.library import encoded
from app.security.policy import ApplicationPolicy

LIMIT = 16 * 1024 * 1024


def private_directory(path: Path) -> None:
    info = path.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise CaptureError('capture_store_permissions')


def journal_bytes(directory: Path) -> bytes:
    private_directory(directory)
    fd = os.open(directory / 'transcript.jsonl', os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, 'rb') as source:
        info = os.fstat(source.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1 or info.st_mode & 0o077 or info.st_size > LIMIT:
            raise CaptureError('capture_journal_permissions')
        value = source.read(LIMIT + 1)
    if len(value) > LIMIT:
        raise CaptureError('capture_journal_limit')
    return value


class CaptureRecovery:
    def __init__(self, root: Path, policy: ApplicationPolicy) -> None:
        self.root, self.policy = root, policy

    def _raw(self, identity: str) -> bytes:
        if str(UUID(identity)) != identity:
            raise CaptureError('capture_session_invalid')
        private_directory(self.root)
        return journal_bytes(self.root / identity)

    def sessions(self) -> list[dict]:
        if not self.root.exists():
            return []
        private_directory(self.root)
        rows = []
        # Bounded directory enumeration; no recursive filesystem search.
        with os.scandir(self.root) as entries:
            for index, entry in enumerate(entries):
                if index >= 100:
                    break
                try:
                    identity = str(UUID(entry.name))
                    raw = self._raw(identity)
                    value = self._review(identity, raw)
                    rows.append({key: value[key] for key in ('id', 'digest', 'status', 'partial_last_record', 'checkpoint_count')})
                except (OSError, ValueError, CaptureError):
                    continue
        return rows

    def _review(self, identity: str, raw: bytes) -> dict:
        # Work only on a private snapshot. Do not trust source manifests or expose paths.
        with TemporaryDirectory(prefix='mosaic-capture-review-') as temporary:
            base = Path(temporary)
            source = base / 'source'; source.mkdir(mode=0o700)
            file = source / 'transcript.jsonl'; file.write_bytes(raw); file.chmod(0o600)
            bundle = NotesBundle.create(source, base / 'derivatives', self.policy)
            if str(UUID(bundle.source.session_id)) != identity:
                raise CaptureError('capture_session_mismatch')
            from app.capture_session import inspect_session
            journal = inspect_session(source)
            result = {'id': identity, 'digest': bundle.source.digest, 'status': journal['status'],
                    'partial_last_record': journal['partial_last_record'], 'checkpoint_count': len(bundle.source.units),
                    'raw': list(bundle.source.units), 'cleaned': bundle.latest('cleaned'), 'notes': bundle.latest(),
                    'linguistic_completeness': 'unverified', 'processing': 'deterministic_no_inference',
                    'provider_metadata': [{k: r[k] for k in ('provider','model_file','language', 'sample_rate', 'window_frames', 'overlap_frames', 'maximum_seconds') if k in r} for r in journal['records'] if r.get('kind') in {'session','provider_metadata'}]}
            if self.policy.secret_data(result):
                raise CaptureError('capture_source_contains_secret')
            return result

    def review(self, identity: str) -> dict:
        return self._review(identity, self._raw(identity))

    def import_note(self, identity: str, digest: str, title: str, approved: bool, library) -> dict:
        if not approved:
            raise KnowledgeError('capture_import_approval_required', 403)
        raw = self._raw(identity)
        if hashlib.sha256(raw).hexdigest() != digest:
            raise KnowledgeError('capture_source_changed', 409)
        with TemporaryDirectory(prefix='mosaic-capture-import-') as temporary:
            base = Path(temporary); source = base / 'source'; source.mkdir(mode=0o700)
            file = source / 'transcript.jsonl'; file.write_bytes(raw); file.chmod(0o600)
            bundle = NotesBundle.create(source, base / 'derivatives', self.policy)
            if str(UUID(bundle.source.session_id)) != identity:
                raise CaptureError('capture_session_mismatch')
            notes, cleaned = bundle.latest(), bundle.latest('cleaned')
            content = '\n\n'.join(b['heading'] + '\n' + b['text'] for b in notes['blocks'])
            body = CaptureImport.model_validate({'title': title, 'content': content, 'approved': True, 'capture': {
                'session_id': identity, 'raw_sha256': digest, 'raw_reference': 'urn:mosaic:capture:' + identity + ':raw',
                'notes_revision': notes['revision'], 'cleaned_revision': cleaned['revision'],
                'notes_sha256': hashlib.sha256(encoded(notes).encode()).hexdigest(),
                'checkpoints': [{'source_id': u['id'], 'record_sequence': u['record_sequence'],
                    'start_frame': u['start_frame'], 'end_frame': u['end_frame'],
                    'text_sha256': hashlib.sha256(u['text'].encode()).hexdigest()} for u in bundle.source.units]}})
            receipt = library.import_capture(body)
            verified = library.get(receipt['id'])
            if verified['capture']['raw_sha256'] != digest or verified['capture']['session_id'] != identity:
                raise KnowledgeError('capture_readback_failed', 503)
            return {**verified, 'duplicate': receipt['duplicate']}
