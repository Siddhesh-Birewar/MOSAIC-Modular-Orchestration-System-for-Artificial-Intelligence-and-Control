"""One MOSAIC output owner per process and, on POSIX, per local user."""

import os
from pathlib import Path
import threading
from typing import Self

from app.voice.audio import VoiceError

_LOCK = threading.Lock()


class PlaybackLease:
    def __enter__(self) -> Self:
        if not _LOCK.acquire(blocking=False):
            raise VoiceError('Another playback stream is active')
        self.fd: int | None = None
        try:
            if os.name == 'posix':
                import fcntl
                directory = Path.home()/'.cache/mosaic-voice'
                directory.mkdir(mode=0o700,parents=True,exist_ok=True)
                self.fd = os.open(directory/'playback.lock',os.O_CREAT|os.O_RDWR|getattr(os,'O_NOFOLLOW',0),0o600)
                fcntl.flock(self.fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
            return self
        except (OSError,ImportError) as exc:
            if self.fd is not None:os.close(self.fd)
            _LOCK.release()
            raise VoiceError('Another playback owner is active or the local lease is unavailable') from exc

    def __exit__(self, *_args: object) -> None:
        if self.fd is not None:os.close(self.fd)
        _LOCK.release()
