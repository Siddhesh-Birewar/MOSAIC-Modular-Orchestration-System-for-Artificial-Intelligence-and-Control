"""Owner-held desktop preferences. Legacy application grants continue to ask."""
import json
import os
from pathlib import Path
import secrets
import stat

from app.tools.builtin.applications import APPLICATION_CANDIDATES, DESKTOP_ACTION_PERMISSIONS as ACTION_NAMES
from scripts.native.personal_path import personal_database

POLICY_NAMES = (*APPLICATION_CANDIDATES, *ACTION_NAMES)
MODES = ('always', 'ask', 'never')


def desktop_permissions(home: Path, selected: dict[str, str] | None = None) -> dict[str, str]:
    path = personal_database(home, create=True).parent / 'applications.json'
    values: dict[str, str] = {}
    if path.exists() or path.is_symlink():
        info = path.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1 or info.st_mode & 0o077 or info.st_size > 4096:
            raise ValueError('invalid_application_permissions')
        stored = json.loads(path.read_text())
        if not isinstance(stored, dict):
            raise ValueError('invalid_application_permissions')
        if set(stored) == {'version', 'applications'} and stored['version'] == 1:
            legacy = stored['applications']
            if not isinstance(legacy, list) or any(not isinstance(v, str) or v not in APPLICATION_CANDIDATES for v in legacy):
                raise ValueError('invalid_application_permissions')
            values = dict.fromkeys(legacy, 'ask')
        elif set(stored) == {'version', 'permissions'} and stored['version'] == 2:
            values = stored['permissions']
        else:
            raise ValueError('invalid_application_permissions')
    if not isinstance(values, dict) or any(k not in POLICY_NAMES or v not in MODES for k, v in values.items()):
        raise ValueError('invalid_application_permissions')
    if selected is not None:
        if any(k not in POLICY_NAMES or v not in MODES for k, v in selected.items()):
            raise ValueError('invalid_application_permissions')
        temporary = path.with_name('applications-' + secrets.token_hex(8) + '.json')
        with open(temporary, 'x', opener=lambda p, flags: os.open(p, flags, 0o600)) as output:
            json.dump({'version': 2, 'permissions': selected}, output)
            output.flush()
            os.fsync(output.fileno())
        temporary.replace(path)
        return selected.copy()
    return values


def applications(home: Path, selected: list[str] | None = None) -> tuple[str, ...]:
    values = desktop_permissions(home)
    if selected is not None:
        if any(name not in APPLICATION_CANDIDATES for name in selected):
            raise ValueError('invalid_application_permissions')
        values = desktop_permissions(home, {
            **{k: v for k, v in values.items() if k in ACTION_NAMES},
            **dict.fromkeys(selected, 'ask'),
        })
    return tuple(name for name, mode in values.items() if name in APPLICATION_CANDIDATES and mode != 'never')
