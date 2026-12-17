"""App-owned fixture or explicit real-backend native acceptance.

The parent owns this process through stdin. Only fixed reviewed executables and
repository scripts are used. Owner storage requires an explicit profile flag.
"""
import hashlib
import hmac
import json
import os
import pwd
from pathlib import Path
import secrets
import select
import socket
import signal
import sqlite3
import subprocess
import sys
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'backend'))
from scripts.native.personal_path import personal_database
from scripts.native.recovery import snapshot
FRONTEND = ROOT / 'frontend' / 'particle-preview'
NODE = Path('/opt/homebrew/bin/node')
BACKEND_PORT = 18082
FRONTEND_PORT = 3162


def reviewed_applications() -> tuple[str, ...]:
    """Accept only explicit names from the fixed registered application tool."""
    from app.tools.builtin.applications import APPLICATION_CANDIDATES
    raw = os.environ.get('MOSAIC_NATIVE_ALLOWED_APPLICATIONS', '')
    values = tuple(name for name in raw.split(',') if name)
    if raw != ','.join(values) or len(values) > len(APPLICATION_CANDIDATES) or len(set(values)) != len(values) or any(name not in APPLICATION_CANDIDATES for name in values):
        raise ValueError('invalid_native_application_allowlist')
    return values


def validate_asset_paths(root: Path, frontend: Path, node: Path) -> bool:
    """Require the reviewed debug tree and a built Next app before starting services."""
    root = root.resolve(strict=True)
    expected_frontend = root / 'frontend' / 'particle-preview'
    expected_script = root / 'scripts' / 'acceptance' / 'i11_native_services.py'
    if frontend != expected_frontend or not expected_script.is_file():
        return False
    for asset in (expected_frontend, expected_frontend / 'native-server.mjs',
                  expected_frontend / '.next', expected_frontend / '.next' / 'BUILD_ID'):
        if asset.is_symlink() or not asset.resolve().is_relative_to(root) or not asset.exists():
            return False
    executable = node.resolve()
    return (node.is_file() and os.access(node, os.X_OK)
            and executable.is_relative_to(Path('/opt/homebrew/Cellar/node')))


def reserve(port: int) -> socket.socket:
    """Hold the exact loopback listener until the owned child inherits it."""
    listener = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        listener.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        listener.bind(('127.0.0.1', port))
        listener.listen(128)
        return listener
    except OSError:
        listener.close()
        raise


def authenticated_ready(port: int, kind: str, secret: str, child: subprocess.Popen,
                        attempts: int = 100, delay: float = 0.15) -> None:
    for _ in range(attempts):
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
        time.sleep(delay)
    raise RuntimeError(f'{kind}_readiness_failed')


def stop(child: subprocess.Popen, *, grace: float = 5) -> None:
    if child.poll() is not None:
        return
    child.terminate()
    try:
        child.wait(timeout=grace)
    except subprocess.TimeoutExpired:
        child.kill()
        child.wait(timeout=5)


def real_unlocks() -> tuple[str, str] | None:
    chat = os.environ.get('MOSAIC_NATIVE_CHAT_UNLOCK', '')
    productivity = os.environ.get('MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK', '')
    if (not 32 <= len(chat) <= 128 or not 32 <= len(productivity) <= 128
            or not chat.isascii() or not productivity.isascii()
            or not chat.isprintable() or not productivity.isprintable()
            or secrets.compare_digest(chat.encode(), productivity.encode())):
        return None
    return chat, productivity


def real_runtime_ready(port: int) -> None:
    """Read installed-model metadata only; never call generation or load APIs."""
    try:
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/health/ollama', timeout=3) as response:
            if response.status != 200:
                raise RuntimeError('runtime_unavailable')
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/models', timeout=3) as response:
            if response.status != 200:
                raise RuntimeError('runtime_unavailable')
            models = json.loads(response.read(128 * 1024)).get('models', [])
        if not isinstance(models, list) or not any(isinstance(row, dict) and row.get('name') == 'qwen3:1.7b' for row in models):
            raise RuntimeError('model_unavailable')
    except (OSError, ValueError, KeyError) as error:
        raise RuntimeError('runtime_unavailable') from error


def main(mode: str = 'fixture') -> int:
    # SIGTERM must run the existing child/listener cleanup, including partial startup.
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    if mode not in {'fixture', 'real'}:
        print('STARTUP_FAILED invalid_mode', flush=True)
        return 1
    if not validate_asset_paths(ROOT, FRONTEND, NODE):
        print('STARTUP_FAILED prerequisites', flush=True)
        return 1
    desktop = mode == 'real' and len(os.environ.get('MOSAIC_NATIVE_DESKTOP_SESSION','')) == 64
    personal = mode == 'real' and os.environ.get('MOSAIC_NATIVE_PERSONAL_DATA') == '1'
    if personal and not desktop:
        print('STARTUP_FAILED personal_profile_requires_desktop', flush=True)
        return 1
    unlocks = real_unlocks() if mode == 'real' else None
    voice = mode == 'real' and os.environ.get('MOSAIC_NATIVE_VOICE_ACCEPTANCE') == '1'
    if voice and not desktop:
        whisper_cli = Path('/opt/homebrew/bin/whisper-cli')
        whisper_model = Path(pwd.getpwuid(os.getuid()).pw_dir) / 'AI-Models/Whisper/ggml-small.bin'
        if not whisper_cli.is_file() or not os.access(whisper_cli, os.X_OK) or not whisper_model.is_file():
            print('STARTUP_FAILED voice_prerequisites', flush=True)
            return 1
    if mode == 'real' and unlocks is None:
        print('STARTUP_FAILED unlocks_missing', flush=True)
        return 1
    try:
        applications = reviewed_applications() if desktop else ()
    except ValueError:
        print('STARTUP_FAILED invalid_native_application_allowlist', flush=True)
        return 1
    alternate_inspection = os.environ.get('MOSAIC_NATIVE_INSPECTION_ALTERNATE_PORTS') == '1'
    if alternate_inspection and not (desktop and not personal):
        print('STARTUP_FAILED invalid_inspection_profile', flush=True)
        return 1
    alternate_fixture = mode == 'fixture' and os.environ.get('MOSAIC_NATIVE_FIXTURE_ALTERNATE_PORTS') == '1'
    backend_port, frontend_port = (18083, 3163) if alternate_inspection or alternate_fixture else (BACKEND_PORT, FRONTEND_PORT)
    listeners: list[socket.socket] = []
    try:
        listeners.append(reserve(backend_port))
        listeners.append(reserve(frontend_port))
    except OSError:
        for listener in listeners:
            listener.close()
        print('STARTUP_FAILED port_occupied', flush=True)
        return 1

    children: list[tuple[str, subprocess.Popen]] = []
    try:
        with tempfile.TemporaryDirectory(prefix=f'mosaic-native-{mode}-') as temp:
            data = Path(temp) / 'data'
            data.mkdir(mode=0o700)
            try:
                personal_path = personal_database(Path(pwd.getpwuid(os.getuid()).pw_dir), create=True) if personal else None
                if personal_path is not None and personal_path.exists():
                    backups = personal_path.parent / 'backups'
                    if not backups.exists() and not backups.is_symlink():
                        backups.mkdir(mode=0o700)
                    # Snapshot committed SQLite/WAL data before backend migrations.
                    # Invalid/unwritable storage fails startup; never substitute temp.
                    snapshot(personal_path, backups / ('launch-' + secrets.token_hex(12) + '.sqlite3'))
            except (OSError, ValueError, sqlite3.Error):
                print('STARTUP_FAILED personal_storage_invalid', flush=True)
                return 1
            token = secrets.token_hex(40)
            backend_secret = secrets.token_hex(40)
            frontend_secret = secrets.token_hex(40)
            base = {
                'PATH': '/usr/bin:/bin:/opt/homebrew/bin',
                'HOME': temp,
                'TMPDIR': temp,
                'PYTHONPATH': f'{ROOT / "backend"}{os.pathsep}{ROOT}',
                'NEXT_TELEMETRY_DISABLED': '1',
                'MOSAIC_NATIVE_CSP': '1',
                'MOSAIC_NATIVE_MODE': mode,
                'MOSAIC_NATIVE_TRUSTED_DESKTOP': '1' if desktop else '0',
                'MOSAIC_NATIVE_VOICE_ACCEPTANCE': '1' if voice else '0',
                'MOSAIC_NATIVE_PERSONAL_DATA': '1' if personal else '0',
                'MOSAIC_API_TOKEN': token,
                'MOSAIC_FRONTEND_ORIGIN': f'http://127.0.0.1:{frontend_port}',
                'MOSAIC_BACKEND_ORIGIN': f'http://127.0.0.1:{backend_port}',
                'MOSAIC_ALLOWED_ROOTS': '',
                'MOSAIC_ALLOWED_APPLICATIONS': ','.join(applications),
                'MOSAIC_AUTOMATION_ENABLED': '0',
                'MOSAIC_NEURAL_WARMUP': '0',
            }
            try:
                backend_env = {**base, 'MOSAIC_NATIVE_READY_SECRET': backend_secret}
                if mode == 'real':
                    backend_env.update({
                        'MOSAIC_NATIVE_SESSION_EXPIRES': os.environ.get('MOSAIC_NATIVE_SESSION_EXPIRES','') if desktop else '',
                        'MOSAIC_NATIVE_TEMP_ROOT': temp,
                        'MOSAIC_NATIVE_DB_PATH': str(personal_path or data / 'mosaic.sqlite3'),
                    })
                else:
                    backend_env['MOSAIC_I01_FIXTURE_TOKEN'] = token
                backend_module = ('scripts.acceptance.i11_native_real_backend:app' if mode == 'real'
                                  else 'scripts.acceptance.i01_backend_fixture:app')
                backend = subprocess.Popen(
                    [sys.executable, '-m', 'uvicorn', backend_module,
                     '--fd', str(listeners[0].fileno()), '--no-access-log', '--log-level', 'warning'],
                    cwd=ROOT, env=backend_env,
                    pass_fds=(listeners[0].fileno(),),
                    stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                )
                children.append(('backend', backend))
                authenticated_ready(backend_port, 'backend', backend_secret, backend)
                if mode == 'real':
                    try:
                        real_runtime_ready(backend_port)
                    except RuntimeError:
                        if not desktop: raise
                        # Keep non-inference CRUD available. The UI reports runtime/model unavailability.
                        pass
                frontend_env = {**base, 'MOSAIC_NATIVE_READY_SECRET': frontend_secret,
                                'MOSAIC_NATIVE_LISTEN_FD': str(listeners[1].fileno())}
                desktop_cookie = os.environ.get('MOSAIC_NATIVE_DESKTOP_SESSION', '')
                expiry = os.environ.get('MOSAIC_NATIVE_SESSION_EXPIRES', '')
                if mode == 'real' and len(desktop_cookie) == 64 and expiry.isdigit():
                    frontend_env.update({'MOSAIC_NATIVE_DESKTOP_SESSION': desktop_cookie,
                                         'MOSAIC_NATIVE_SESSION_EXPIRES': expiry})
                if unlocks:
                    frontend_env.update({'MOSAIC_CHAT_UNLOCK': unlocks[0],
                                         'MOSAIC_PRODUCTIVITY_UNLOCK': unlocks[1]})
                frontend = subprocess.Popen(
                    [str(NODE), 'native-server.mjs'],
                    cwd=FRONTEND, env=frontend_env,
                    pass_fds=(listeners[1].fileno(),),
                    stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                )
                children.append(('frontend', frontend))
                authenticated_ready(frontend_port, 'frontend', frontend_secret, frontend)
                print('READY real' if mode == 'real' else 'READY fixture', flush=True)
                wake_activity = 0
                next_wake_probe = 0.0
                while True:
                    for kind, child in children:
                        if child.poll() is not None:
                            print(f'SERVICE_EXIT {kind}', flush=True)
                            return 1
                    if mode=='real' and desktop and voice and time.monotonic()>=next_wake_probe:
                        next_wake_probe=time.monotonic()+3.0
                        try:
                            request=urllib.request.Request(f'http://127.0.0.1:{backend_port}/voice/wake',
                                                           headers={'Authorization':f'Bearer {token}'})
                            with urllib.request.urlopen(request,timeout=.3) as response:
                                value=json.loads(response.read(4096))
                            if value.get('preferences',{}).get('enabled'):
                                next_wake_probe=time.monotonic()+.45
                            activity=value.get('activation')
                            if type(activity) is int and activity>wake_activity:
                                wake_activity=activity
                                if value.get('phase') in {'listening','command_ready','responding','checking'}:
                                    print('WAKE activity',flush=True)
                        except (OSError,ValueError,AttributeError):
                            pass
                    readable, _, _ = select.select([sys.stdin], [], [], .5 if voice and desktop else 1)
                    if readable and not sys.stdin.buffer.read(1):
                        return 0
            except (OSError, RuntimeError) as error:
                # Error categories are fixed and never contain credentials or request data.
                reason = str(error) if isinstance(error, RuntimeError) else 'spawn_failed'
                print(f'STARTUP_FAILED {reason}', flush=True)
                return 1
            finally:
                for kind, child in reversed(children):
                    if voice and kind=='backend':
                        stop(child,grace=16)
                    else:
                        stop(child)
    finally:
        for listener in listeners:
            listener.close()


if __name__ == '__main__':
    try:
        raise SystemExit(main(sys.argv[1] if len(sys.argv) == 2 else 'fixture'))
    except KeyboardInterrupt:
        raise SystemExit(0)
