"""Read a terminal submission before splitting lines can dispatch pasted output.

Keep the terminal's ordinary canonical editing and signals. Bracketed paste is
enabled for each prompt; queued unbracketed bursts are treated as one submission.
No input contents are logged. Non-terminal streams retain Python input semantics.
"""

import builtins
from collections.abc import Iterator
from contextlib import contextmanager
import os
import re
import select
import sys

MAX_INPUT_BYTES = 65536
QUIET_SECONDS = 0.05


def _paste_state(data: bytes, opened: bool = False) -> bool:
    for marker in re.finditer(rb'\x1b\[(200|201)~', data):
        opened = marker.group(1) == b'200'
    return opened


@contextmanager
def _draining(fd: int) -> Iterator[None]:
    import termios

    original = termios.tcgetattr(fd)
    attrs = termios.tcgetattr(fd)
    attrs[3] &= ~(termios.ICANON | termios.ECHO)
    attrs[6][termios.VMIN] = 1
    attrs[6][termios.VTIME] = 0
    try:
        termios.tcsetattr(fd, termios.TCSANOW, attrs)
        yield
    finally:
        termios.tcsetattr(fd, termios.TCSANOW, original)


def terminal_input(prompt: str) -> str:
    if os.name != 'posix' or not sys.stdin.isatty() or not sys.stdout.isatty():
        return builtins.input(prompt)
    fd = sys.stdin.fileno()
    sys.stdout.write('\x1b[?2004h' + prompt)
    sys.stdout.flush()
    try:
        first = os.read(fd, 4096)
        if not first:
            raise EOFError
        data = bytearray(first[:MAX_INPUT_BYTES])
        overflow = len(first) > MAX_INPUT_BYTES
        tail = first[-5:]
        paste_open = _paste_state(first)
        if paste_open or select.select([fd], [], [], QUIET_SECONDS)[0]:
            with _draining(fd):
                while paste_open or select.select([fd], [], [], QUIET_SECONDS)[0]:
                    chunk = os.read(fd, 4096)
                    if not chunk:
                        raise EOFError
                    markers = tail + chunk
                    paste_open = _paste_state(markers, paste_open)
                    tail = markers[-5:]
                    if len(data) + len(chunk) <= MAX_INPUT_BYTES:
                        data.extend(chunk)
                    else:
                        overflow = True
        if overflow:
            raise ValueError('Terminal input exceeded the safe size limit; submission was not executed.')
        return data.decode(sys.stdin.encoding or 'utf-8', errors='strict')
    finally:
        sys.stdout.write('\x1b[?2004l')
        sys.stdout.flush()
