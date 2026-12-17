"""Owner-triggered native real acceptance launcher; no inference is started here."""
from getpass import getpass
from pathlib import Path
import argparse
import os
import subprocess
import sys
import secrets
import time
import pwd

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'backend'))
from app.tools.builtin.applications import APPLICATION_CANDIDATES
from scripts.native.keychain import CredentialUnavailable, device_identity, launch_credential
from scripts.native.personal_permissions import applications

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / 'src-tauri' / 'target' / 'debug' / 'mosaic-native-spike'


def valid_unlocks(chat: str, productivity: str) -> bool:
    return (32 <= len(chat) <= 128 and 32 <= len(productivity) <= 128
            and chat.isascii() and productivity.isascii()
            and chat.isprintable() and productivity.isprintable()
            and chat != productivity)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description='Owner-controlled native MOSAIC; desktop data persists by default')
    parser.add_argument('--voice', action='store_true', help='enable English I03 physical voice acceptance')
    parser.add_argument('--desktop', action='store_true', help='trusted local desktop with Keychain identity and persistent personal data')
    storage = parser.add_mutually_exclusive_group()
    storage.add_argument('--personal-data', action='store_true', help='persistent owner-held collection (desktop default); no automatic migration')
    storage.add_argument('--disposable-data', action='store_true', help='explicit developer test: temporary collection and ephemeral preferences')
    parser.add_argument('--clear-app-permissions', action='store_true', help='forget saved application selections; action approvals are never saved')
    parser.add_argument('--allow-app', action='append', choices=tuple(APPLICATION_CANDIDATES), default=None,
                        help='explicitly permit a known app name for later separately approved launch')
    parser.add_argument('--session-allow-app', action='append', choices=tuple(APPLICATION_CANDIDATES), default=[],
                        help='permit a supported app for this launch only; never change saved selections')
    parser.add_argument('--model-idle-seconds', type=int, choices=range(5,301), default=60, metavar='5..300',
                        help='retention requested for personal conversational turns')
    parser.add_argument('--inspect-window', action='store_true', help='allow screen capture only in a disposable debug desktop session')
    parser.add_argument('--alternate-ports', action='store_true', help='use the fixed alternate loopback pair for disposable inspection')
    args = parser.parse_args(argv if argv is not None else [])
    if (args.allow_app or args.session_allow_app) and not args.desktop:
        print('--allow-app requires --desktop.')
        return 2
    if args.personal_data and not args.desktop:
        print('--personal-data requires --desktop.')
        return 2
    if args.clear_app_permissions and (not args.desktop or args.disposable_data or args.allow_app):
        parser.error('--clear-app-permissions requires a personal desktop session without --allow-app')
    if args.inspect_window and not (args.desktop and args.disposable_data):
        parser.error('--inspect-window requires --desktop --disposable-data')
    if args.alternate_ports and not args.inspect_window:
        parser.error('--alternate-ports requires --desktop --disposable-data --inspect-window')
    personal = args.desktop and not args.disposable_data
    if not APP.is_file():
        print('Build the debug native shell before launching acceptance.')
        return 2
    print('MOSAIC: trusted local session; persistent personal collection; no inference until your action.' if personal else
          'MOSAIC: trusted local session; temporary collection; no inference until your action.' if args.desktop else
          'REAL VOICE ACCEPTANCE: microphone, model and playback require your actions.' if args.voice else
          'REAL AI ACCEPTANCE: actual local backend; temporary data; no inference until you submit.')
    if args.desktop:
        try:
            desktop_session = launch_credential(device_identity())
        except CredentialUnavailable as error:
            print(f'Desktop credentials unavailable: {error}. Allow MOSAIC access in Keychain and launch again.')
            return 2
        chat, productivity = secrets.token_hex(32), secrets.token_hex(32)
        try:
            allowed = applications(Path(pwd.getpwuid(os.getuid()).pw_dir), [] if args.clear_app_permissions else args.allow_app) if personal else tuple(args.allow_app or ())
            allowed = tuple(dict.fromkeys((*allowed,*args.session_allow_app)))
        except (OSError, ValueError):
            print('Personal storage or saved application permissions are invalid. No temporary fallback was started.')
            return 2
    else:
        chat = getpass('Choose a new chat unlock (32–128 printable ASCII characters): ')
        productivity = getpass('Choose a different productivity unlock (32–128 characters): ')
        if not valid_unlocks(chat, productivity):
            print('Unlocks must be distinct, printable ASCII, and 32–128 characters.')
            return 2
    env = {name: os.environ[name] for name in ('PATH', 'HOME', 'TMPDIR', 'LANG', 'LC_ALL')
           if name in os.environ}
    env.update({'MOSAIC_NATIVE_REAL_ACCEPTANCE': '1',
                'MOSAIC_NATIVE_CHAT_UNLOCK': chat,
                'MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK': productivity})
    if args.desktop:
        env.update({'MOSAIC_NATIVE_DESKTOP_SESSION': desktop_session,
                    'MOSAIC_NATIVE_SESSION_EXPIRES': str(int(time.time()*1000) + 8*60*60*1000),
                    'MOSAIC_NATIVE_ALLOWED_APPLICATIONS': ','.join(allowed)})
    if personal:
        env['MOSAIC_NATIVE_PERSONAL_DATA'] = '1'
        env['MOSAIC_NATIVE_MODEL_IDLE_SECONDS'] = str(args.model_idle_seconds)
    if args.inspect_window:
        env['MOSAIC_NATIVE_INSPECT_WINDOW'] = '1'
    if args.alternate_ports:
        env['MOSAIC_NATIVE_INSPECTION_ALTERNATE_PORTS'] = '1'
    if args.voice:
        env['MOSAIC_NATIVE_VOICE_ACCEPTANCE'] = '1'
    child = subprocess.Popen([str(APP)], cwd=ROOT, env=env)
    try:
        return child.wait()
    except KeyboardInterrupt:
        child.terminate()
        try:
            return child.wait(timeout=10)
        except subprocess.TimeoutExpired:
            child.kill()
            return child.wait(timeout=10)


if __name__ == '__main__':
    raise SystemExit(main(sys.argv[1:]))
