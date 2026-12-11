"""Exact owner-held storage path for an explicitly opted-in native personal profile."""
import os
from pathlib import Path
import stat


def personal_database(home: Path, *, create: bool = False) -> Path:
    """Validate each path component; never follow an app-data symlink."""
    home = Path(home)
    parent = home
    for name in ('Library', 'Application Support', 'MOSAIC', 'personal-alpha'):
        parent = parent / name
        if create and not parent.exists() and not parent.is_symlink():
            parent.mkdir(mode=0o700)
        info = parent.lstat()
        if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o022:
            raise ValueError('invalid_personal_storage')
        if name in ('MOSAIC', 'personal-alpha') and info.st_mode & 0o077:
            raise ValueError('invalid_personal_storage')
    database = parent / 'mosaic.sqlite3'
    if database.is_symlink():
        raise ValueError('invalid_personal_storage')
    if database.exists():
        info = database.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1 or info.st_mode & 0o077:
            raise ValueError('invalid_personal_storage')
    return database
