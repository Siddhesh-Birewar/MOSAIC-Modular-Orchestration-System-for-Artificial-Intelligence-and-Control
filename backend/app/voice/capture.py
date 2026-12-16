"""Supervise CLI-owned microphone processes without native audio in the parent."""

import base64
import json
import math
import os
from pathlib import Path
import selectors
import signal
import subprocess
import sys
import threading
import time
from collections.abc import Callable

from app.voice.audio import VoiceError, decode_wav


class CaptureSupervisor:
    lease_owner = 'cli'
    def __init__(self, *, capture_seconds: float = 35, shutdown_seconds: float = 2,
                 grace_seconds: float = 0.25, terminate_seconds: float = 0.5) -> None:
        if any(not math.isfinite(value) or value <= 0 for value in
               (capture_seconds, shutdown_seconds, grace_seconds, terminate_seconds)):
            raise ValueError('Capture supervision deadlines must be positive and finite')
        self.capture_seconds = capture_seconds
        self.shutdown_seconds = shutdown_seconds
        self.grace_seconds = grace_seconds
        self.terminate_seconds = terminate_seconds
        self.process: subprocess.Popen | None = None
        self.last_speech_end_at: float | None = None
        self.metrics: dict = {}
        self.microphone_owner=None
        self.microphone_lease=None
        self.externally_leased=False
        self.worker_python=sys.executable

    def _acquire_microphone(self) -> None:
        from app.voice.ownership import MicrophoneOwnership,device_root
        from uuid import uuid4
        self.microphone_owner=self.microphone_owner or MicrophoneOwnership(device_root())
        if self.externally_leased:
            with self.microphone_owner.locked():
                value=self.microphone_lease
                self.microphone_owner.validate(value['session'],value['id'],value['secret'])
        else:
            self.microphone_lease=self.microphone_owner.acquire(str(uuid4()),self.lease_owner)

    def _release_microphone(self, verified: bool) -> None:
        if self.microphone_lease and not self.externally_leased and verified:
            value=self.microphone_lease
            self.microphone_owner.release(value['session'],value['id'],value['secret'],cleanup_verified=True)
            self.microphone_lease=None

    def _command(self) -> list[str]:
        worker = Path(__file__).resolve().parents[3] / 'scripts/audio_capture_worker.py'
        if not Path(self.worker_python).is_absolute() or not os.access(self.worker_python,os.X_OK):raise VoiceError('capture_runtime_unavailable')
        return [self.worker_python, '-I', '-u', str(worker)]

    @staticmethod
    def _wait(process: subprocess.Popen, seconds: float) -> bool:
        deadline = time.monotonic() + seconds
        while True:
            try:
                if process.poll() is not None:
                    process.wait()
                    return True
                if time.monotonic() >= deadline:
                    return False
                time.sleep(0.01)
            except KeyboardInterrupt:
                # Further Ctrl+C cannot interrupt reaping a worker already cancelling.
                continue

    def _cleanup(self, process: subprocess.Popen) -> str:
        escalation = 'none'
        if process.poll() is None:
            try:
                process.stdin.write(b'{"cancel":true}\n')
                process.stdin.flush()
            except (OSError, ValueError):
                pass
            if not self._wait(process, self.grace_seconds):
                escalation = 'terminate'
                try:
                    process.terminate()
                except ProcessLookupError:
                    pass
                if not self._wait(process, self.terminate_seconds):
                    escalation = 'kill'
                    try:
                        process.kill()
                    except ProcessLookupError:
                        pass
                    if not self._wait(process, self.terminate_seconds):
                        raise VoiceError('Microphone worker is still releasing; capture is unavailable')
        return escalation

    def record(self, config: dict, emit: Callable[..., None]) -> bytes:
        if self.process is not None:
            if self.process.poll() is None:
                raise VoiceError('Previous microphone worker is still releasing; capture is unavailable')
            self.process.wait()
            self.process = None
        started = time.monotonic()
        self.last_speech_end_at = None
        self.metrics = {'state': 'starting', 'outcome':'failed', 'escalation': 'none', 'worker_reaped': False}
        # Audio has no need for owner credentials, Python startup hooks or backend settings.
        env = {key: value for key, value in os.environ.items()
               if key in {'HOME', 'PATH', 'TMPDIR', 'LANG', 'LC_ALL'}}
        selector = selectors.DefaultSelector()
        startup_interrupted = False
        def defer_interrupt(_signal, _frame) -> None:
            nonlocal startup_interrupted
            startup_interrupted = True
        startup_handler = None
        if threading.current_thread() is threading.main_thread():
            startup_handler = signal.signal(signal.SIGINT, defer_interrupt)
        try:
            self._acquire_microphone()
            process = subprocess.Popen(self._command(), stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                       stderr=subprocess.DEVNULL, env=env, start_new_session=True)
            self.process = process
            self.microphone_owner.attach_worker(self.microphone_lease,process.pid)
        except BaseException as exc:
            if self.process is not None:
                self._cleanup(self.process)
                self._release_microphone(self.process.poll() is not None)
                self.process.stdin.close();self.process.stdout.close()
            else:self._release_microphone(True)
            selector.close()
            if startup_handler is not None:
                signal.signal(signal.SIGINT, startup_handler)
            if isinstance(exc, OSError):
                raise VoiceError('Microphone worker could not start') from exc
            raise
        audio = None
        error = None
        stopping = None
        buffer = bytearray()
        try:
            # Restore Ctrl+C only once all exit paths own the child cleanup.
            if startup_handler is not None:
                signal.signal(signal.SIGINT, startup_handler)
            if startup_interrupted:
                raise KeyboardInterrupt
            process.stdin.write(json.dumps(config).encode() + b'\n')
            process.stdin.flush()
            os.set_blocking(process.stdout.fileno(), False)
            selector.register(process.stdout, selectors.EVENT_READ)
            while True:
                now = time.monotonic()
                if now - started >= self.capture_seconds or stopping is not None and now - stopping >= self.shutdown_seconds:
                    self.metrics['outcome'] = 'timeout'
                    raise VoiceError('Microphone worker timed out; retry with a fresh utterance')
                if not selector.select(timeout=0.05):
                    continue
                chunk = os.read(process.stdout.fileno(), 65536)
                if not chunk:
                    break
                buffer.extend(chunk)
                if len(buffer) > 1_400_000:
                    raise VoiceError('Invalid microphone worker response')
                while b'\n' in buffer:
                    line, _, tail = buffer.partition(b'\n')
                    buffer = bytearray(tail)
                    packet = json.loads(line)
                    if not isinstance(packet, dict):
                        raise ValueError()
                    kind = packet.get('kind')
                    if kind == 'amplitude':
                        value = packet['value']
                        if type(value) not in (int, float) or not math.isfinite(value) or not 0 <= value <= 1:
                            raise ValueError()
                        emit('input_amplitude', amplitude=value)
                    elif kind == 'stopping':
                        if stopping is None:
                            stopping = time.monotonic()
                            self.metrics['state'] = 'stopping'
                            emit('capture_stopping')
                    elif kind == 'result' and audio is None and error is None:
                        audio = base64.b64decode(packet['audio'], validate=True)
                        decode_wav(audio, microphone=True)
                        end = packet.get('last_speech_end_at')
                        if end is not None and (type(end) not in (int, float) or not math.isfinite(end) or not started <= end <= time.monotonic()):
                            raise ValueError()
                        self.last_speech_end_at = end
                    elif kind == 'error' and audio is None and error is None:
                        category = packet.get('category')
                        error = ('No speech detected; check the microphone or VAD threshold'
                                 if category == 'no_speech' else 'Microphone capture failed; check local audio permissions')
                    else:
                        raise ValueError()
            if buffer or not self._wait(process, self.shutdown_seconds) or process.returncode != 0:
                raise VoiceError('Microphone worker exited without a clean capture')
            if error:
                raise VoiceError(error)
            if audio is None:
                raise VoiceError('Microphone worker exited without audio')
            self.metrics['outcome'] = 'completed'
            return audio
        except KeyboardInterrupt:
            self.metrics['outcome'] = 'cancelled'
            self.metrics['state'] = 'cancelling'
            emit('capture_cancelling')
            raise
        except (ValueError, KeyError, TypeError, OSError) as exc:
            raise VoiceError('Invalid or unavailable microphone worker response') from exc
        finally:
            previous_handler = None
            if threading.current_thread() is threading.main_thread():
                previous_handler = signal.signal(signal.SIGINT, signal.SIG_IGN)
            try:
                selector.close()
                self.metrics['state'] = 'releasing'
                self.metrics['escalation'] = self._cleanup(process)
                self.metrics['worker_reaped'] = process.poll() is not None
                self._release_microphone(self.metrics['worker_reaped'])
                self.metrics['state'] = 'stopped'
                self.process = None
            finally:
                process.stdin.close()
                process.stdout.close()
                self.metrics['total_seconds'] = round(time.monotonic() - started, 6)
                if previous_handler is not None:
                    signal.signal(signal.SIGINT, previous_handler)
