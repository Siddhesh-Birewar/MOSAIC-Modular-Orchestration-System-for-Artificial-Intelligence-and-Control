"""Bounded English WAV dictation; explicit private artifact, no chat/tools or rewriting."""
from collections.abc import Callable, Iterator
from dataclasses import dataclass
import json
import math
import os
from pathlib import Path
import stat
import time
import wave

from app.voice.audio import encode_wav
from app.voice.language import language_issue

RATE = 16000
MAX_SECONDS = 1800

class CaptureError(RuntimeError):
    """Fixed category only; raw providers/input contents never become diagnostics."""

@dataclass(frozen=True)
class Chunk:
    sequence: int
    start: int
    end: int
    wav: bytes

class WavChunks:
    def __init__(self, path: Path, seconds: float = 24, overlap: float = .5) -> None:
        if not all(math.isfinite(v) for v in (seconds, overlap)) or not 5 <= seconds <= 28 or not 0 <= overlap <= 1:
            raise CaptureError('invalid_capture_window')
        self.path, self.window, self.overlap = path, int(seconds*RATE), int(overlap*RATE)
        self.raw = self.reader = None
        try:
            self.raw = open(path,'rb',opener=lambda name,flags:os.open(name,flags|os.O_NONBLOCK))
            info = os.fstat(self.raw.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_size > MAX_SECONDS*RATE*2 + 1_000_000:
                raise CaptureError('capture_source_limit')
            self.signature = (info.st_size, info.st_mtime_ns)
            self.reader = wave.open(self.raw, 'rb')
            self.frames = self.reader.getnframes()
            if (self.reader.getnchannels(), self.reader.getsampwidth(), self.reader.getframerate(), self.reader.getcomptype()) != (1,2,RATE,'NONE'):
                raise CaptureError('capture_requires_mono_16khz_pcm16')
            if not 0 < self.frames <= MAX_SECONDS*RATE:
                raise CaptureError('capture_source_limit')
        except CaptureError:
            self.close();raise
        except (OSError, wave.Error, EOFError, ValueError):
            self.close();raise CaptureError('capture_source_invalid') from None

    def __enter__(self) -> 'WavChunks':return self
    def __exit__(self, *args) -> None:self.close()
    def close(self) -> None:
        if self.reader:self.reader.close()
        if self.raw:self.raw.close()

    def __iter__(self) -> Iterator[Chunk]:
        start, sequence = 0, 1
        while start < self.frames:
            info = os.fstat(self.raw.fileno())
            if (info.st_size, info.st_mtime_ns) != self.signature:
                raise CaptureError('capture_source_changed')
            end = min(start+self.window, self.frames)
            self.reader.setpos(start)
            pcm = self.reader.readframes(end-start)
            if len(pcm) != (end-start)*2:
                raise CaptureError('capture_source_truncated')
            yield Chunk(sequence,start,end,encode_wav(pcm))
            if end == self.frames:break
            start, sequence = end-self.overlap, sequence+1


def capture(source: Path, output: Path, transcribe: Callable[[bytes], dict], *,
            seconds: float = 24, overlap: float = .5, max_run_seconds: float = 1800) -> dict:
    """Preserve verbatim chunk text/overlap; frame coverage is not word accuracy."""
    if not math.isfinite(max_run_seconds) or max_run_seconds <= 0:
        raise CaptureError('invalid_capture_deadline')
    with WavChunks(source,seconds,overlap) as audio:
        try:
            fd = os.open(output,os.O_WRONLY|os.O_CREAT|os.O_EXCL|getattr(os,'O_NOFOLLOW',0),0o600)
        except OSError:
            raise CaptureError('capture_output_unavailable') from None
        with os.fdopen(fd,'w',encoding='utf-8') as saved:
            def write(record: dict) -> None:
                try:
                    saved.write(json.dumps(record,ensure_ascii=False)+'\n');saved.flush();os.fsync(saved.fileno())
                except OSError:
                    raise CaptureError('capture_output_failed') from None
            write({'kind':'capture','version':1,'language':'en','sample_rate':RATE,
                   'expected_frames':audio.frames,'overlap_frames':audio.overlap})
            covered = count = sparse = 0
            state, reason = 'partial', None
            started = time.monotonic()
            try:
                for chunk in audio:
                    if time.monotonic()-started >= max_run_seconds:
                        raise CaptureError('capture_deadline')
                    if chunk.sequence != count+1 or chunk.start > covered:
                        raise CaptureError('capture_coverage_gap')
                    payload = transcribe(chunk.wav)
                    text = payload.get('text') if isinstance(payload,dict) else None
                    if (not isinstance(text,str) or not text.strip() or len(text)>20000
                            or payload.get('validation',{}).get('accepted') is not True
                            or language_issue(text,'en',payload.get('language')) is not None):
                        raise CaptureError('capture_transcript_rejected')
                    warning=(chunk.end-chunk.start)/RATE>=10 and len(text.split())<(chunk.end-chunk.start)/RATE*.5
                    sparse+=int(warning)
                    elapsed=payload.get('transcription_seconds')
                    elapsed=elapsed if type(elapsed) in (int,float) and math.isfinite(elapsed) and elapsed>=0 else None
                    write({'kind':'chunk','sequence':chunk.sequence,'start_frame':chunk.start,
                           'end_frame':chunk.end,'text':text,'detected_language':payload.get('language'),
                           'review_required':True,'transcription_seconds':elapsed,
                           'coverage_warnings':['sparse_transcript'] if warning else []})
                    covered, count = chunk.end, count+1
                state = 'complete' if covered == audio.frames else 'partial'
            except KeyboardInterrupt:
                state, reason = 'cancelled','cancelled'
                raise
            except CaptureError as exc:
                reason = str(exc);raise
            except Exception:
                reason = 'capture_request_failed'
                raise CaptureError(reason) from None
            finally:
                summary = {'kind':'summary','status':state,'category':reason,'chunks':count,
                    'covered_frames':covered,'expected_frames':audio.frames,
                    'audio_coverage_complete':covered==audio.frames,'word_accuracy_verified':False,
                    'overlap_deduplicated':False,'sparse_chunks':sparse,'elapsed_seconds':round(time.monotonic()-started,6)}
                write(summary)
            return summary
