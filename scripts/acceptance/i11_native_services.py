"""Disposable app-owned Next + synthetic backend services for the I11 debug shell.

The parent owns this process through stdin. Only fixed reviewed executables and
repository scripts are used. No owner database, model, device, or credential file.
"""
import hashlib
import hmac
import json
import os
from pathlib import Path
import secrets
import select
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
FRONTEND = ROOT / 'frontend' / 'particle-preview'
NODE = Path('/opt/homebrew/bin/node')
BACKEND_PORT = 18082
FRONTEND_PORT = 3162


def available(port: int) -> None:
    with socket.socket() as listener:
        listener.bind(('127.0.0.1', port))


def authenticated_ready(port: int, kind: str, secret: str, child: subprocess.Popen) -> None:
    for _ in range(100):
        if child.poll() is not None:
            raise RuntimeError(f'{kind}_exited')
        nonce = secrets.token_hex(16)
        expected = hmac.new(secret.encode(), f'{kind}:{nonce}'.encode(), hashlib.sha256).hexdigest()
        try:
            path = '/api/native/ready' if kind == 'frontend' else '/native/ready'
            with urllib.request.urlopen(f'http://127.0.0.1:{port}{path}?nonce={nonce}', timeout=0.5) as response:
                raw = response.read(1024)
                actual = json.loads(raw).get('proof', '')
                if response.status == 200 and isinstance(actual, str) and hmac.compare_digest(actual, expected):
                    return
        except (OSError, ValueError, KeyError):
            pass
        time.sleep(0.15)
    raise RuntimeError(f'{kind}_readiness_failed')


def stop(child: subprocess.Popen) -> None:
    if child.poll() is not None:
        return
    child.terminate()
    try:
        child.wait(timeout=5)
    except subprocess.TimeoutExpired:
        child.kill()
        child.wait(timeout=5)


def main() -> int:
    if not NODE.is_file() or not (FRONTEND / '.next').is_dir():
        print('STARTUP_FAILED prerequisites', flush=True)
        return 1
    try:
        available(BACKEND_PORT)
        available(FRONTEND_PORT)
    except OSError:
        print('STARTUP_FAILED port_occupied', flush=True)
        return 1

    children: list[tuple[str, subprocess.Popen]] = []
    with tempfile.TemporaryDirectory(prefix='mosaic-native-fixture-') as temp:
        token = secrets.token_hex(40)
        backend_secret = secrets.token_hex(40)
        frontend_secret = secrets.token_hex(40)
        base = {
            'PATH': '/usr/bin:/bin:/opt/homebrew/bin',
            'HOME': temp,
            'TMPDIR': temp,
            'PYTHONPATH': f'{ROOT / "backend"}{os.pathsep}{ROOT}',
            'NEXT_TELEMETRY_DISABLED': '1',
            'MOSAIC_API_TOKEN': token,
            'MOSAIC_I01_FIXTURE_TOKEN': token,
            'MOSAIC_FRONTEND_ORIGIN': f'http://127.0.0.1:{FRONTEND_PORT}',
            'MOSAIC_BACKEND_ORIGIN': f'http://127.0.0.1:{BACKEND_PORT}',
            'MOSAIC_ALLOWED_ROOTS': '',
            'MOSAIC_ALLOWED_APPLICATIONS': '',
            'MOSAIC_AUTOMATION_ENABLED': '0',
            'MOSAIC_NEURAL_WARMUP': '0',
        }
        try:
            backend = subprocess.Popen(
                [sys.executable, '-m', 'uvicorn', 'scripts.acceptance.i01_backend_fixture:app',
                 '--host', '127.0.0.1', '--port', str(BACKEND_PORT), '--no-access-log', '--log-level', 'warning'],
                cwd=ROOT, env={**base, 'MOSAIC_NATIVE_READY_SECRET': backend_secret},
                stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            children.append(('backend', backend))
            authenticated_ready(BACKEND_PORT, 'backend', backend_secret, backend)
            frontend = subprocess.Popen(
                [str(NODE), 'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', str(FRONTEND_PORT)],
                cwd=FRONTEND, env={**base, 'MOSAIC_NATIVE_READY_SECRET': frontend_secret},
                stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            children.append(('frontend', frontend))
            authenticated_ready(FRONTEND_PORT, 'frontend', frontend_secret, frontend)
            print('READY', flush=True)
            while True:
                for kind, child in children:
                    if child.poll() is not None:
                        print(f'SERVICE_EXIT {kind}', flush=True)
                        return 1
                readable, _, _ = select.select([sys.stdin], [], [], 1)
                if readable and not sys.stdin.buffer.read(1):
                    return 0
        except (OSError, RuntimeError) as error:
            # Error categories are fixed and never contain credentials or request data.
            reason = str(error) if isinstance(error, RuntimeError) else 'spawn_failed'
            print(f'STARTUP_FAILED {reason}', flush=True)
            return 1
        finally:
            for _, child in reversed(children):
                stop(child)


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        raise SystemExit(0)
