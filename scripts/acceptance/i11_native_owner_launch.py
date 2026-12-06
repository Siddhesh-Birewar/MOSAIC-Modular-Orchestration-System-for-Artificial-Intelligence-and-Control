"""Owner-triggered native real acceptance launcher; no inference is started here."""
from getpass import getpass
from pathlib import Path
import argparse
import os
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / 'src-tauri' / 'target' / 'debug' / 'mosaic-native-spike'


def valid_unlocks(chat: str, productivity: str) -> bool:
    return (32 <= len(chat) <= 128 and 32 <= len(productivity) <= 128
            and chat.isascii() and productivity.isascii()
            and chat.isprintable() and productivity.isprintable()
            and chat != productivity)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description='Owner-controlled disposable native acceptance')
    parser.add_argument('--voice', action='store_true', help='enable English I03 physical voice acceptance')
    args = parser.parse_args(argv if argv is not None else [])
    if not APP.is_file():
        print('Build the debug native shell before launching acceptance.')
        return 2
    print('REAL VOICE ACCEPTANCE: microphone, model and playback require your actions.' if args.voice else
          'REAL AI ACCEPTANCE: actual local backend; temporary data; no inference until you submit.')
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
