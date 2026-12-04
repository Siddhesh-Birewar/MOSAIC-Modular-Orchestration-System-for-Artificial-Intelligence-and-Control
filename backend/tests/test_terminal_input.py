"""Exercise actual terminal input boundaries, with no HTTP or microphone access."""

import os
from pathlib import Path
import select
import signal
import subprocess
import sys
import time

import pytest

pytestmark = pytest.mark.skipif(os.name != 'posix', reason='POSIX terminal regression')
ROOT = Path(__file__).resolve().parents[2]
CHILD = '''
from scripts.chat import MosaicCLI
cli = MosaicCLI('http://localhost', client=object())
cli._new_conversation = lambda: None
cli.help = lambda: None
cli.send_message = lambda message, **kw: print('DISPATCH:' + message, flush=True)
cli.run()
'''


class Terminal:
    def __init__(self, code=CHILD):
        import pty
        import termios

        self.master, self.slave = pty.openpty()
        self.original = termios.tcgetattr(self.slave)
        env = {**os.environ, 'PYTHONPATH': os.pathsep.join((str(ROOT), str(ROOT/'backend')))}
        self.process = subprocess.Popen([sys.executable, '-c', code], cwd=ROOT, env=env,
                                        stdin=self.slave, stdout=self.slave, stderr=self.slave,
                                        start_new_session=True)
        self.output = b''
        self.until(b'You> ')
        # Python may adjust terminal flags during startup (notably on macOS).
        # Compare with the actual prompt baseline, before paste draining starts.
        self.original = termios.tcgetattr(self.slave)

    def send(self, data):
        os.write(self.master, data)

    def until(self, marker, start=0):
        deadline = time.monotonic()+5
        while marker not in self.output[start:]:
            assert time.monotonic() < deadline, repr(self.output)
            if select.select([self.master], [], [], .05)[0]:
                self.output += os.read(self.master, 65536)
        return self.output[start:]

    def close(self):
        if self.process.poll() is None:
            self.process.terminate()
        self.process.wait(timeout=5)
        os.close(self.master)
        os.close(self.slave)


@pytest.fixture
def terminal():
    terminal = Terminal()
    try:
        yield terminal
    finally:
        terminal.close()


@pytest.mark.parametrize('bracketed', [False, True])
def test_atomic_multiline_paste_never_dispatches_any_line_and_next_submission_works(terminal, bracketed):
    payload = b'Voice: thinking\nVoice: error\nVoice request failed: HTTPStatusError.\n'
    if bracketed:
        payload = b'\x1b[200~'+payload+b'\x1b[201~\n'
    start = len(terminal.output)
    terminal.send(payload)
    terminal.until(b'unsafe paste was not executed.', start)
    terminal.until(b'You> ', start)
    assert b'DISPATCH:' not in terminal.output
    terminal.send(b'synthetic followup\n')
    terminal.until(b'DISPATCH:synthetic followup')
    terminal.send(b'/exit\n')
    assert terminal.process.wait(timeout=5) == 0


def test_fragmented_bracketed_paste_is_not_partially_submitted(terminal):
    start = len(terminal.output)
    terminal.send(b'\x1b[200~first pasted line\n')
    # Longer than the unbracketed quiet window: markers, not timing, delimit it.
    time.sleep(.12)
    assert terminal.process.poll() is None
    terminal.send(b'/exit\nsecond line\x1b[201~\n')
    terminal.until(b'unsafe paste was not executed.', start)
    terminal.until(b'You> ', start)
    assert b'DISPATCH:' not in terminal.output and terminal.process.poll() is None
    terminal.send(b'/exit\n')
    assert terminal.process.wait(timeout=5) == 0


def test_single_line_paste_and_canonical_backspace_still_work(terminal):
    terminal.send(b'\x1b[200~single pasted line\x1b[201~\n')
    terminal.until(b'DISPATCH:single pasted line')
    terminal.send(b'normalx\x7f\n')
    terminal.until(b'DISPATCH:normal\r\n')
    terminal.send(b'/exit\n')
    assert terminal.process.wait(timeout=5) == 0


def test_interrupt_restores_terminal_and_disables_bracketed_paste(terminal):
    import termios

    terminal.send(b'\x1b[200~incomplete pasted line\n')
    time.sleep(.1)
    terminal.process.send_signal(signal.SIGINT)
    assert terminal.process.wait(timeout=5) == 0
    terminal.until(b'Cancelled; closing the stream and exiting.')
    restored = termios.tcgetattr(terminal.slave)
    baseline = terminal.original.copy()
    # macOS sets PENDIN when canonical mode resumes; this is kernel bookkeeping.
    restored[3] &= ~getattr(termios, 'PENDIN', 0)
    baseline[3] &= ~getattr(termios, 'PENDIN', 0)
    assert restored == baseline
    assert b'\x1b[?2004l' in terminal.output
    assert b'DISPATCH:' not in terminal.output


def test_eof_exits_and_disables_bracketed_paste(terminal):
    terminal.send(b'\x04')
    assert terminal.process.wait(timeout=5) == 0
    terminal.until(b'\x1b[?2004l')


def test_guard_applies_to_approval_prompts_too():
    code = CHILD.replace('cli.run()', "print('RESULT:' + cli.input('You> '), flush=True)")
    terminal = Terminal(code)
    try:
        terminal.send(b'diagnostic line\ny\n')
        terminal.until(b'unsafe paste was not executed.')
        assert b'RESULT:' not in terminal.output
        terminal.send(b'n\n')
        terminal.until(b'RESULT:n')
        assert terminal.process.wait(timeout=5) == 0
    finally:
        terminal.close()


def test_oversized_paste_is_discarded_and_the_next_input_is_fresh():
    terminal = Terminal('import scripts.terminal_input as ti\nti.MAX_INPUT_BYTES = 64\n' + CHILD)
    try:
        terminal.send(b'\x1b[200~'+b'x'*100+b'\n/exit\x1b[201~\n')
        terminal.until(b'unsafe paste was not executed.')
        assert b'DISPATCH:' not in terminal.output
        terminal.send(b'/exit\n')
        assert terminal.process.wait(timeout=5) == 0
    finally:
        terminal.close()
