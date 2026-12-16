"""Read-only macOS input routing and shared PortAudio configuration."""

import ctypes as ct
import sys
from dataclasses import dataclass
from functools import lru_cache


def _fourcc(value: bytes) -> int:
    return int.from_bytes(value, 'big')


class _PropertyAddress(ct.Structure):
    _fields_ = [('selector', ct.c_uint32), ('scope', ct.c_uint32), ('element', ct.c_uint32)]


@lru_cache(maxsize=1)
def _read_core_audio():
    library = ct.CDLL('/System/Library/Frameworks/CoreAudio.framework/CoreAudio')
    read = library.AudioObjectGetPropertyData
    read.argtypes = [
        ct.c_uint32, ct.POINTER(_PropertyAddress), ct.c_uint32, ct.c_void_p,
        ct.POINTER(ct.c_uint32), ct.c_void_p,
    ]
    read.restype = ct.c_int32
    return read


def _property(object_id: int, selector: bytes, output):
    address = _PropertyAddress(_fourcc(selector), _fourcc(b'glob'), 0)
    size = ct.c_uint32(ct.sizeof(output))
    if _read_core_audio()(object_id, ct.byref(address), 0, None, ct.byref(size), ct.byref(output)) == 0:
        return output.value
    return None


@dataclass(frozen=True)
class InputRoute:
    device: int | None
    sample_rate: float | None = None
    blocked: bool = False

    @property
    def available(self) -> bool:
        return bool(self.device) and not self.blocked


def input_route() -> InputRoute | None:
    """Inspect the system default, without opening capture or retaining a process identity."""
    if sys.platform != 'darwin':
        return None
    try:
        device = _property(1, b'dIn ', ct.c_uint32())
        if not device or _property(device, b'livn', ct.c_uint32()) == 0:
            return InputRoute(None)
        sample_rate = _property(device, b'nsrt', ct.c_double())
        hog = _property(device, b'oink', ct.c_int32())
        return InputRoute(device, sample_rate, blocked=hog is not None and hog > 0)
    except OSError:
        return None


def shared_input_options(driver, blocksize: int) -> dict:
    """Let Core Audio choose hardware buffering and convert to the app's PCM format."""
    if sys.platform == 'darwin' and hasattr(driver, 'CoreAudioSettings'):
        return {
            'blocksize': 0,
            'extra_settings': driver.CoreAudioSettings(
                change_device_parameters=False, fail_if_conversion_required=False,
            ),
        }
    return {'blocksize': blocksize}
