"""Durable microphone ownership for cooperating MOSAIC clients; never expires into reuse."""
from contextlib import contextmanager
import fcntl
import hashlib
import json
import os
from pathlib import Path
import secrets
import psutil
import pwd
import stat
from uuid import uuid4
from app.knowledge.types import KnowledgeError


def device_root() -> Path:
    # Trusted process configuration only; never a request-supplied path.
    configured=os.environ.get('MOSAIC_MICROPHONE_ROOT')
    if configured:return Path(configured)
    parent=Path(pwd.getpwuid(os.getuid()).pw_dir)/'Library'/'Application Support'/'MOSAIC'
    parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    info=parent.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid!=os.getuid() or info.st_mode & 0o077:
        raise KnowledgeError('microphone_store_unsafe',409)
    return parent/'device-control'


class MicrophoneOwnership:
    def __init__(self, directory: Path) -> None:
        self.directory = directory

    @contextmanager
    def locked(self):
        self.directory.mkdir(mode=0o700, parents=False, exist_ok=True)
        if self.directory.is_symlink() or self.directory.stat().st_mode & 0o077 or self.directory.stat().st_uid != os.getuid():
            raise KnowledgeError('microphone_store_unsafe',409)
        fd=os.open(self.directory/'microphone.lock',os.O_CREAT|os.O_RDWR|os.O_NOFOLLOW|os.O_NONBLOCK,0o600)
        try:
            info=os.fstat(fd)
            if not stat.S_ISREG(info.st_mode) or info.st_uid!=os.getuid() or info.st_mode & 0o077 or info.st_nlink!=1:raise KnowledgeError('microphone_store_unsafe',409)
            fcntl.flock(fd,fcntl.LOCK_EX)
            yield
        finally:
            os.close(fd)

    def _read(self) -> dict | None:
        path=self.directory/'microphone.json'
        if not path.exists():return None
        fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
        with os.fdopen(fd) as file:
            info=os.fstat(file.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_uid!=os.getuid() or info.st_mode & 0o077 or info.st_nlink!=1:raise KnowledgeError('microphone_store_unsafe',409)
            raw=file.read(4097)
        try:
            value=json.loads(raw)
            if len(raw)>4096 or not isinstance(value,dict) or not {'id','session','owner','secret','holder','device'}==set(value):raise ValueError()
            if value['owner'] not in {'conversation','dictation','wake','capture','cli','native_wake'} or any(not isinstance(value[k],str) or len(value[k])>128 for k in ('id','session','secret')):raise ValueError()
            return value
        except ValueError:raise KnowledgeError('microphone_cleanup_unverified',409) from None

    def attach_worker(self, lease: dict, pid: int) -> None:
        with self.locked():
            self.validate(lease['session'],lease['id'],lease['secret'])
            value=self._read();value['device']={'pid':pid,'created':psutil.Process(pid).create_time()}
            temporary=self.directory/('microphone-'+str(uuid4())+'.pending')
            fd=os.open(temporary,os.O_CREAT|os.O_EXCL|os.O_WRONLY|os.O_NOFOLLOW,0o600)
            with os.fdopen(fd,'w') as file:json.dump(value,file);file.flush();os.fsync(file.fileno())
            os.replace(temporary,self.directory/'microphone.json')

    @staticmethod
    def gone(identity: dict) -> bool:
        try:return psutil.Process(identity['pid']).create_time()!=identity['created']
        except psutil.NoSuchProcess:return True
        except (psutil.Error,KeyError,TypeError):return False

    def reconcile(self) -> bool:
        """Only prove dead Python holder AND recorded device; never reclaim browser leases."""
        with self.locked():
            value=self._read()
            if not value:return True
            if value['owner'] not in {'capture','cli','native_wake'} or not value['device']:return False
            if self.gone(value['holder']) and self.gone(value['device']):
                (self.directory/'microphone.json').unlink();return True
            return False

    def status(self) -> dict:
        with self.locked():
            value=self._read()
            return {'owner':value['owner'] if value else None,'session':value['session'] if value else None,
                    'blocked':bool(value),'timeout_takeover':False}

    def acquire(self, session: str, owner: str) -> dict:
        with self.locked():
            if self._read():raise KnowledgeError('microphone_busy',409)
            secret=secrets.token_hex(32)
            lease={'id':str(uuid4()),'session':session,'owner':owner,'secret':hashlib.sha256(secret.encode()).hexdigest(),'holder':{'pid':os.getpid(),'created':psutil.Process().create_time()},'device':None}
            # Atomic publication under a stable kernel lock; crashes remain blocked.
            temporary=self.directory/('microphone-'+str(uuid4())+'.pending')
            fd=os.open(temporary,os.O_CREAT|os.O_EXCL|os.O_WRONLY|os.O_NOFOLLOW,0o600)
            with os.fdopen(fd,'w') as file:json.dump(lease,file);file.flush();os.fsync(file.fileno())
            os.replace(temporary,self.directory/'microphone.json')
            directory_fd=os.open(self.directory,os.O_RDONLY)
            try:os.fsync(directory_fd)
            finally:os.close(directory_fd)
            return {'id':lease['id'],'secret':secret,'session':session}

    def validate(self, session: str, identity: str, secret: str) -> None:
        value=self._read()
        if not value or value['session']!=session or value['id']!=identity or not secrets.compare_digest(value['secret'],hashlib.sha256(secret.encode()).hexdigest()):
            raise KnowledgeError('microphone_lease_stale',409)

    def release(self, session: str, identity: str, secret: str, *, cleanup_verified: bool) -> None:
        with self.locked():
            if not cleanup_verified:raise KnowledgeError('microphone_cleanup_unverified',409)
            if self._read() is None:return  # lost acknowledgment: no active recorder to release
            self.validate(session,identity,secret)
            (self.directory/'microphone.json').unlink()
