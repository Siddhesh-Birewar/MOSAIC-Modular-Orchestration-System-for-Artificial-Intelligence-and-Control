"""One private microphone utterance. Native shutdown may hang; parent owns recovery."""

import base64
import json
import os
from pathlib import Path
import sys
import threading

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / 'backend')]


def record() -> None:
    config = json.loads(sys.stdin.buffer.readline(1024))
    if isinstance(config,dict) and config.get('mode')=='continuous':
        from app.voice.continuous import native_capture
        if config.get('wake_blocks') is True:
            import sounddevice as driver
        else:
            from scripts.voice import AudioDevice
            driver = AudioDevice._driver()
        def packet(value):
            sys.stdout.write(json.dumps(value,separators=(',',':'))+'\n');sys.stdout.flush()
        native_capture(config,driver,packet)
        return
    if not isinstance(config, dict) or set(config) != {'microphone', 'threshold', 'silence_seconds'}:
        raise ValueError()
    if config['microphone'] is not None and (type(config['microphone']) is not int or config['microphone'] < 0):
        raise ValueError()
    from scripts.voice import AudioDevice
    from app.voice.audio import VoiceError
    device = AudioDevice(**config)
    cancelled = threading.Event()
    def control() -> None:
        # No commands, paths, credentials or arbitrary executable input are accepted.
        if not sys.stdin.buffer.readline(1024):
            os._exit(2)  # The parent exited, even if the native stream is blocked.
        cancelled.set()
    threading.Thread(target=control, daemon=True).start()
    def send(packet: dict) -> None:
        sys.stdout.write(json.dumps(packet, separators=(',', ':')) + '\n')
        sys.stdout.flush()
    def emit(kind: str, **values) -> None:
        if kind == 'capture_stopping':
            send({'kind':'stopping'})
        elif cancelled.is_set():
            raise KeyboardInterrupt
        elif kind == 'input_amplitude':
            send({'kind':'amplitude', 'value':values['amplitude']})
    try:
        audio = device._record_native(emit)
        if cancelled.is_set():
            raise KeyboardInterrupt
        send({'kind':'result', 'audio':base64.b64encode(audio).decode('ascii'),
              'last_speech_end_at':device.last_speech_end_at})
    except VoiceError as exc:
        send({'kind':'error', 'category':'no_speech' if str(exc).startswith('No speech detected') else 'capture_failed'})
    except KeyboardInterrupt:
        pass


def main() -> None:
    from app.security.file_lock import acquire_file_lock
    directory=Path.home()/'.cache/mosaic-voice'
    directory.mkdir(mode=0o700,parents=True,exist_ok=True)
    if directory.is_symlink():raise ValueError()
    # Shared by utterance and continuous modes; OS ownership ends on worker exit.
    fd=acquire_file_lock(directory/'microphone.lock')
    try:record()
    finally:os.close(fd)


if __name__ == '__main__':
    try:
        main()
        # The native stream has closed. Avoid joining the daemon control reader
        # or re-entering third-party audio finalizers during interpreter shutdown.
        os._exit(0)
    except BaseException:
        # Do not emit third-party diagnostics, recordings or traceback contents.
        os._exit(1)
