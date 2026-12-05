"""Launch isolated I01 services and verify read-only transport without printing credentials.
Run from repository root with the backend Python environment. Leaves services running
only with --serve for isolated browser verification; Ctrl-C cleans up both children.
"""
import argparse
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
FRONTEND = ROOT / 'frontend' / 'particle-preview'
BACKEND_PORT, FRONTEND_PORT = 18081, 3140

def free(port: int) -> None:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', port))

def request(path: str, *, port: int = FRONTEND_PORT, headers: dict | None = None) -> tuple[int, dict]:
    req = urllib.request.Request(f'http://127.0.0.1:{port}{path}', headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        return error.code, json.load(error)

def ready(port: int, path: str, headers: dict | None = None) -> None:
    last_status = None
    for _ in range(100):
        try:
            last_status = request(path, port=port, headers=headers)[0]
            if last_status == 200:
                return
        except (OSError, ValueError):
            pass
        time.sleep(.2)
    raise RuntimeError(f'Disposable service readiness failed on port {port}: HTTP {last_status}')

def main() -> None:
    parser = argparse.ArgumentParser(); parser.add_argument('--serve', action='store_true'); args = parser.parse_args()
    free(BACKEND_PORT); free(FRONTEND_PORT)
    token = secrets.token_urlsafe(40)
    env = dict(os.environ, MOSAIC_I01_FIXTURE_TOKEN=token, MOSAIC_API_TOKEN=token,
               MOSAIC_FRONTEND_ORIGIN=f'http://127.0.0.1:{FRONTEND_PORT}', MOSAIC_BACKEND_ORIGIN=f'http://127.0.0.1:{BACKEND_PORT}',
               PYTHONPATH=str(ROOT / 'backend') + os.pathsep + str(ROOT), NEXT_TELEMETRY_DISABLED='1')
    children: list[subprocess.Popen] = []
    with tempfile.TemporaryFile(mode='w+') as logs:
        def backend() -> subprocess.Popen:
            child = subprocess.Popen([sys.executable, '-m', 'uvicorn', 'scripts.acceptance.i01_backend_fixture:app', '--host', '127.0.0.1', '--port', str(BACKEND_PORT), '--no-access-log', '--log-level', 'warning'], cwd=ROOT, env=env, stdout=logs, stderr=logs)
            children.append(child); ready(BACKEND_PORT, '/health'); return child
        try:
            api = backend()
            def frontend(credential: str) -> subprocess.Popen:
                child_env = dict(env, MOSAIC_API_TOKEN=credential)
                child = subprocess.Popen(['node', 'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', str(FRONTEND_PORT)], cwd=FRONTEND, env=child_env, stdout=logs, stderr=logs)
                children.append(child)
                ready(FRONTEND_PORT, '/api/connection', {'X-Mosaic-Client': 'i01'})
                return child
            web = frontend(token)
            headers = {'X-Mosaic-Client': 'i01'}
            ready(FRONTEND_PORT, '/api/connection', headers)
            status, data = request('/api/connection', headers=headers)
            assert status == 200 and data['health']['ok'] and data['runtime']['ok']
            assert data['authentication'] == 'authenticated'
            assert data['models']['data'] == [{'name': 'i01-fixture:1', 'loaded': True, 'size': 1073741824}]
            assert data['resources']['data']['host']['cpu_percent'] == 12.5
            assert data['resources']['data']['host']['available_bytes'] == 8 * 1024**3
            assert data['resources']['data']['host']['backend_rss_bytes'] == 64 * 1024**2
            assert token not in json.dumps(data)
            assert request('/resources', port=BACKEND_PORT)[0] == 401
            assert request('/resources', port=BACKEND_PORT, headers={'Authorization': 'Bearer invalid-disposable'})[0] == 401
            assert request('/resources', port=BACKEND_PORT, headers={'Authorization': 'Bearer ' + token, 'Origin': 'http://untrusted.invalid'})[0] == 403
            assert request('/api/connection', headers={**headers, 'Origin': 'http://untrusted.invalid'})[0] == 403
            assert request('/api/connection')[0] == 403
            api.terminate(); api.wait(timeout=10)
            _, disconnected = request('/api/connection', headers=headers)
            assert not disconnected['health']['ok'] and disconnected['mode'] == 'live'
            api = backend()
            _, reconnected = request('/api/connection', headers=headers)
            assert reconnected['authentication'] == 'authenticated'
            for credential, authentication in [('', 'missing'), (secrets.token_urlsafe(40), 'rejected')]:
                web.terminate(); web.wait(timeout=10)
                web = frontend(credential)
                _, state = request('/api/connection', headers=headers)
                assert state['authentication'] == authentication and state['health']['ok']
                assert state['mode'] == 'live' and not state['resources']['ok']
            web.terminate(); web.wait(timeout=10)
            web = frontend(token)
            logs.flush(); logs.seek(0); assert token not in logs.read()
            for file in (FRONTEND / '.next/static').rglob('*'):
                if file.is_file():
                    assert token.encode() not in file.read_bytes()
            print('I01 HTTP checks passed: authenticated connection, discovery, exact fixture resources, auth rejection, same-origin, outage, reconnection, credential non-disclosure.', flush=True)
            if args.serve:
                print('Disposable browser fixture ready at http://127.0.0.1:3140 (synthetic runtime and telemetry).', flush=True)
                while True:
                    time.sleep(1)
        except Exception:
            logs.flush(); logs.seek(0)
            print(logs.read().replace(token, '[redacted]')[-2000:], file=sys.stderr)
            raise
        finally:
            for child in reversed(children):
                if child.poll() is None:
                    child.terminate()
                    try: child.wait(timeout=10)
                    except subprocess.TimeoutExpired: child.kill(); child.wait()

if __name__ == '__main__':
    try: main()
    except KeyboardInterrupt: pass
