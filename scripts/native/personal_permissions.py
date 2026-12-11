"""Owner-held application selections; never credentials or per-action approvals."""
import json
import os
from pathlib import Path
import secrets
import stat

from app.tools.builtin.applications import APPLICATION_CANDIDATES
from scripts.native.personal_path import personal_database


def applications(home: Path, selected: list[str] | None = None) -> tuple[str, ...]:
    path = personal_database(home, create=True).parent / 'applications.json'
    if path.exists() or path.is_symlink():
        info = path.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1 or info.st_mode & 0o077:
            raise ValueError('invalid_application_permissions')
        if info.st_size > 4096:
            raise ValueError('invalid_application_permissions')
        stored = json.loads(path.read_text())
        if not isinstance(stored, dict) or set(stored) != {'version', 'applications'} or stored['version'] != 1:
            raise ValueError('invalid_application_permissions')
        values = stored['applications']
    else:
        values = []
    if selected is not None:
        values = selected
    if not isinstance(values, list) or any(not isinstance(v, str) or v not in APPLICATION_CANDIDATES for v in values):
        raise ValueError('invalid_application_permissions')
    values = list(dict.fromkeys(values))
    if selected is not None:
        temporary = path.with_name('applications-' + secrets.token_hex(8) + '.json')
        with open(temporary, 'x', opener=lambda p, flags: os.open(p, flags, 0o600)) as output:
            json.dump({'version': 1, 'applications': values}, output)
            output.flush()
            os.fsync(output.fileno())
        temporary.replace(path)
    return tuple(values)
