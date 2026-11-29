"""Nonblocking POSIX ownership for a private local companion file."""

import os
from pathlib import Path
import stat


def acquire_file_lock(path: Path) -> int:
    """Return a held descriptor. Closing it releases ownership without unlinking."""
    try:
        import fcntl
    except ImportError as exc:
        raise OSError('POSIX file ownership is unavailable') from exc
    flags = os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW | os.O_NONBLOCK
    fd = os.open(path, flags, 0o600)
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1:
            raise OSError('Unsafe ownership file')
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        named = path.lstat()
        if (named.st_dev, named.st_ino, named.st_nlink) != (info.st_dev, info.st_ino, 1):
            raise OSError('Ownership file changed')
        os.fchmod(fd, 0o600)
        return fd
    except BaseException:
        os.close(fd)
        raise
