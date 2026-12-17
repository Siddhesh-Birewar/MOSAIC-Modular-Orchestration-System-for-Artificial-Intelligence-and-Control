"""Owner-staged Capture recovery. No device, arbitrary paths, model or new database."""
import base64
import hashlib
import os
from pathlib import Path
import stat
import shutil
from tempfile import TemporaryDirectory
from uuid import UUID

from app.capture import CaptureError, RATE
from app.capture_session import inspect_session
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

    @staticmethod
    def _metadata(directory: Path, journal: dict, note: dict | None = None) -> dict:
        records=journal['records']
        head=records[0]
        checkpoint=[r for r in records if r['kind']=='raw_transcript']
        summary=next((r for r in reversed(records) if r['kind']=='summary'),{})
        date=head.get('started_at_unix') or (directory/'transcript.jsonl').stat().st_mtime
        frames=summary.get('captured_frames',max((r.get('end_frame',0) for r in records if r['kind'] in {'audio_checkpoint','raw_transcript'}),default=0))
        return {'title':note['title'] if note else None,'created_at_unix':date,'duration_seconds':frames/RATE,
                'saved_note':{'id':note['id'],'title':note['title']} if note else None,
                'checkpoint_count':len(checkpoint),'audio_coverage_complete':summary.get('audio_coverage_complete',False),
                'audio_retained':head.get('retain_source_audio') is True}

    def sessions(self, library=None) -> list[dict]:
        if not self.root.exists():
            return []
        private_directory(self.root)
        rows = []
        with os.scandir(self.root) as entries:
            for index, entry in enumerate(entries):
                if index >= 250:
                    break
                try:
                    identity = str(UUID(entry.name))
                    raw = self._raw(identity)
                    directory=self.root/identity
                    if (directory/'.removed').exists():
                        continue
                    journal=inspect_session(directory)
                    if journal['session_id']!=identity:
                        continue
                    if not any(r.get('kind')=='raw_transcript' for r in journal['records']):
                        continue
                    note=library.capture_note(identity) if library is not None else None
                    rows.append({'id':identity,'digest':hashlib.sha256(raw).hexdigest(),
                                 'status':journal['status'],'partial_last_record':journal['partial_last_record'],
                                 **self._metadata(directory,journal,note)})
                except (OSError, ValueError, CaptureError):
                    continue
        return sorted(rows,key=lambda row:row['created_at_unix'],reverse=True)[:100]

    def delete_unsaved(self, identity: str, digest: str, library) -> None:
        if hashlib.sha256(self._raw(identity)).hexdigest()!=digest:
            raise KnowledgeError('capture_source_changed',409)
        if library.capture_note(identity):
            raise KnowledgeError('capture_saved_note_source',409)
        trash=self.root/'.deleted'
        trash.mkdir(mode=0o700,exist_ok=True)
        private_directory(trash)
        removed=trash/identity
        if removed.exists() or removed.is_symlink():
            raise KnowledgeError('capture_delete_conflict',409)
        (self.root/identity).rename(removed)
        shutil.rmtree(removed)

    def remove_from_recent(self, identity: str, digest: str) -> None:
        if hashlib.sha256(self._raw(identity)).hexdigest()!=digest:
            raise KnowledgeError('capture_source_changed',409)
        # Keep the source for linked Notes and recovery. No recursive destructive operation.
        marker=self.root/identity/'.removed'
        try:
            fd=os.open(marker,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600)
        except FileExistsError:
            return
        os.close(fd)

    def audio_clip(self, identity: str, chunk: int) -> dict:
        self._raw(identity)
        directory=self.root/identity
        journal=inspect_session(directory)
        if not journal['records'][0].get('retain_source_audio'):
            raise KnowledgeError('capture_audio_not_retained',404)
        if not any(r.get('kind')=='raw_transcript' and r.get('chunk')==chunk for r in journal['records']):
            raise KnowledgeError('capture_audio_not_retained',404)
        audio=directory/'pending-audio'
        private_directory(audio)
        fd=os.open(audio/f'{chunk:04d}.wav',os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
        with os.fdopen(fd,'rb') as file:
            statinfo=os.fstat(file.fileno())
            if not stat.S_ISREG(statinfo.st_mode) or statinfo.st_uid!=os.getuid() or statinfo.st_mode&0o077 or statinfo.st_nlink!=1:
                raise CaptureError('capture_audio_permissions')
            data=file.read(1_000_001)
        if len(data)>1_000_000 or not data.startswith(b'RIFF') or data[8:12]!=b'WAVE':
            raise CaptureError('capture_audio_invalid')
        return {'audio':base64.b64encode(data).decode('ascii')}

    def _review(self, identity: str, raw: bytes) -> dict:
        # Work only on a private snapshot. Do not trust source manifests or expose paths.
        with TemporaryDirectory(prefix='mosaic-capture-review-') as temporary:
            base = Path(temporary)
            source = base / 'source'; source.mkdir(mode=0o700)
            file = source / 'transcript.jsonl'; file.write_bytes(raw); file.chmod(0o600)
            bundle = NotesBundle.create(source, base / 'derivatives', self.policy)
            if str(UUID(bundle.source.session_id)) != identity:
                raise CaptureError('capture_session_mismatch')
            journal = inspect_session(source)
            result = {'id': identity, 'digest': bundle.source.digest, 'status': journal['status'],
                    'partial_last_record': journal['partial_last_record'], 'checkpoint_count': len(bundle.source.units),
                    'raw': list(bundle.source.units), 'cleaned': bundle.latest('cleaned'), 'notes': bundle.latest(),
                    'linguistic_completeness': 'unverified', 'processing': 'deterministic_no_inference',
                    'provider_metadata': [{k: r[k] for k in ('provider','model_file','language', 'sample_rate', 'window_frames', 'overlap_frames', 'maximum_seconds') if k in r} for r in journal['records'] if r.get('kind') in {'session','provider_metadata'}]}
            if self.policy.secret_data(result):
                raise CaptureError('capture_source_contains_secret')
            return result

    def review(self, identity: str, library=None) -> dict:
        raw=self._raw(identity)
        directory=self.root/identity
        journal=inspect_session(directory)
        note=library.capture_note(identity) if library is not None else None
        return {**self._review(identity,raw),**self._metadata(directory,journal,note)}

    def import_note(self, identity: str, digest: str, title: str, approved: bool, library, representation: str = "structured", edited: str | None = None) -> dict:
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
            if edited is not None:
                content=edited
            elif representation=='raw':
                content='\n\n'.join(f"[{u['start_frame']/RATE:.1f}s] {u['text']}" for u in bundle.source.units)
            else:
                blocks=cleaned['blocks'] if representation=='cleaned' else notes['blocks']
                last=None
                parts=[]
                for block in blocks:
                    heading=block['heading']
                    if representation=='structured' and last!=heading:
                        parts.append('## '+heading)
                    if block['text']:
                        parts.append(block['text'])
                    last=heading
                content='\n\n'.join(parts)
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
