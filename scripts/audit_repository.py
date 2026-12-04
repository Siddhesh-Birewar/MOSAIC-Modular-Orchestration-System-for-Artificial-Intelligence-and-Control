"""Local-only credential and artifact triage. Output fingerprints, never values."""

import argparse
import base64
import hashlib
import os
from pathlib import Path
import re
import subprocess

PATTERN = re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|'
                     rb'\b(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{25,}|\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}')
ARTIFACT = re.compile(r'(?:^|/)(?:\.venv|\.pytest_cache|node_modules|__pycache__|\.ssh|\.codex)(?:/|$)'
                      r'|(?:^|/)\.env(?!\.example$)(?:\.|$)|(?:^|/)\.mosaic-mcp\.local\.json$'
                      r'|\.(?:sqlite3?(?:-wal|-shm|-journal)?|db|wav|mp3|gguf|safetensors|pem|key|p12|log|(?:automation|backend)\.lock)$', re.I)


def git(*args: str) -> bytes:
    return subprocess.check_output(('git', *args))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--history', action='store_true')
    parser.add_argument('--local-env', action='store_true', help='Compare known local values privately')
    args = parser.parse_args()
    values = {}
    if args.local_env:
        from dotenv import dotenv_values
        values = {**dotenv_values('.env'), **os.environ}
    canaries = set()
    for name, value in values.items():
        if name.startswith('MOSAIC_') and re.search(r'(TOKEN|SECRET|PASSWORD|KEY)$', name) and value and len(value) >= 12:
            raw = value.encode()
            canaries.update((raw, base64.b64encode(raw), raw.hex().encode()))
    findings = set()
    seen_blobs = set()

    def check(label: bytes, blob: bytes) -> None:
        name = os.fsdecode(label)
        if ARTIFACT.search(name):
            findings.add(('artifact-name', hashlib.sha256(label).hexdigest()[:12]))
        if PATTERN.search(blob) or any(value in blob for value in canaries):
            findings.add(('credential-pattern', hashlib.sha256(label).hexdigest()[:12]))

    paths = [p for p in git('ls-files','-z').split(b'\0') if p]
    for path in paths:
        if Path(os.fsdecode(path)).is_file():
            check(path, git('show', ':'+os.fsdecode(path)))
    if args.history:
        for row in git('rev-list', '--objects', '--all').splitlines():
            oid, _, label = row.partition(b' ')
            key = oid.decode('ascii')
            if not label or git('cat-file','-t',key).strip() != b'blob':
                continue
            seen_blobs.add(key)
            check(label, git('cat-file','blob',key))
    print(f'{len(paths)} indexed names and {len(seen_blobs)} historical blobs checked')
    for kind, fingerprint in sorted(findings):
        print(kind, fingerprint)
    return bool(findings)


if __name__ == '__main__':
    raise SystemExit(main())
