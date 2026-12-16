"""Terminal voice orchestration; imports audio hardware only after explicit activation."""

from collections.abc import Callable, Iterable
from dataclasses import dataclass
import json
import re
import queue
import threading
import socket
from uuid import uuid4
import time
import unicodedata
from typing import TYPE_CHECKING, Literal, Any

import httpx

from app.knowledge.errors import CLIHTTPError, cli_error, error_category

if TYPE_CHECKING:
    from scripts.chat import MosaicCLI

from app.voice.core_audio import shared_input_options
from app.voice.audio import Audio, VoiceError, amplitude, decode_wav, encode_wav, require_loopback
from app.voice.text import Segmenter, language_for
from app.voice.language import language_issue
from app.voice.diagnostics import CATEGORIES
from app.voice.playback import PlaybackLease

State = Literal["idle", "listening", "transcribing", "thinking", "speaking", "cancelling", "error"]


@dataclass(frozen=True)
class VoiceEvent:
    kind: str
    state: State
    elapsed_seconds: float
    segment_id: str | None = None
    amplitude: float | None = None
    playback_seconds: float | None = None
    # Timing is unavailable unless a future provider supplies actual alignment.
    phonemes: None = None
    visemes: None = None


@dataclass(frozen=True)
class PlaybackPacket:
    segment_id: str
    sequence: int
    audio: Audio


class AudioDevice:
    def __init__(self, microphone: int | None = None, threshold: float = 0.010,
                 silence_seconds: float = 2.0) -> None:
        if not 0 < threshold < 1 or not 0.2 <= silence_seconds <= 3:
            raise VoiceError("Invalid VAD threshold or silence duration")
        self.microphone, self.threshold, self.silence_seconds = microphone, threshold, silence_seconds

    @staticmethod
    def _driver():
        try:
            import sounddevice
            return sounddevice
        except (ImportError, OSError) as exc:
            raise VoiceError("Install backend[voice] and a working local PortAudio runtime") from exc

    def devices(self) -> list[dict]:
        try:
            return [{"index": index, "name": item["name"], "inputs": item["max_input_channels"]}
                    for index, item in enumerate(self._driver().query_devices()) if item["max_input_channels"]]
        except VoiceError:
            raise
        except Exception as exc:
            raise VoiceError("Cannot enumerate microphones; check macOS audio permissions") from exc

    def record(self, emit: Callable[..., None]) -> bytes:
        from app.voice.capture import CaptureSupervisor
        if not hasattr(self, 'capture'):
            self.capture = CaptureSupervisor()
        try:
            return self.capture.record({'microphone':self.microphone, 'threshold':self.threshold,
                                        'silence_seconds':self.silence_seconds}, emit)
        finally:
            self.last_speech_end_at = self.capture.last_speech_end_at

    def _record_native(self, emit: Callable[..., None]) -> bytes:
        """Worker-only VAD; its frame cap cannot bound a stalled native call."""
        stream = None
        try:
            driver = self._driver()
            stream = driver.RawInputStream(samplerate=16000, channels=1, dtype="int16",
                                           device=self.microphone, **shared_input_options(driver, 320))
            stream.start()
            frames: list[bytes] = []
            pre_roll: list[bytes] = []
            speech = False
            quiet = 0
            voiced = 0
            self.last_speech_end_at = None
            for index in range(1500):  # 30s hard cap, including initial silence, 20ms blocks
                data, overflowed = stream.read(320)
                if overflowed:
                    raise VoiceError("Microphone overflow; try again")
                block = bytes(data)
                level = amplitude(block)
                emit("input_amplitude", amplitude=level)
                if level >= self.threshold:
                    voiced += 1
                    self.last_speech_end_at = time.monotonic()
                    if not speech and voiced >= 3:  # 60ms activation rejects isolated noise spikes.
                        frames.extend(pre_roll)
                        pre_roll.clear()
                        speech = True
                    quiet = 0
                else:
                    voiced = 0
                    quiet += 1
                if speech:
                    frames.append(block)
                    if quiet * 0.02 >= self.silence_seconds:
                        break
                else:
                    pre_roll.append(block)
                    pre_roll = pre_roll[-10:]
                    if index >= 499:  # no sustained speech in 10s, even with noise spikes
                        break
            if not speech:
                raise VoiceError("No speech detected; check the microphone or VAD threshold")
            if quiet > 10:
                frames = frames[:-(quiet-10)]  # Keep 200ms trailing silence; omit endpoint wait from STT.
            return encode_wav(b"".join(frames))
        except (VoiceError, KeyboardInterrupt):
            raise
        except Exception as exc:
            raise VoiceError("Microphone unavailable; allow Terminal microphone access in macOS Settings") from exc
        finally:
            if stream is not None:
                try:
                    emit('capture_stopping')
                finally:
                    try:
                        stream.abort()
                    finally:
                        stream.close()

    def play(self, audio: Audio, emit: Callable[..., None]) -> None:
        self.play_sequence([PlaybackPacket('single:1',1,audio)],emit)

    def play_sequence(self, packets: Iterable[PlaybackPacket], emit: Callable[..., None]) -> None:
        """One device stream for an ordered turn; never reopen it at sentence boundaries."""
        lease = PlaybackLease()
        lease.__enter__()
        stream = None
        started = ended = False
        submitted = 0.0
        rate = None
        try:
            for packet in packets:
                audio = packet.audio
                if stream is None:
                    rate = audio.rate
                    stream = self._driver().RawOutputStream(samplerate=rate,channels=1,dtype='int16')
                    stream.start()
                    started = True
                    emit('playback_started',playback_seconds=0)
                if audio.rate != rate:
                    raise VoiceError('Playback sample rate changed; select one provider and retry')
                emit('segment_started',segment_id=packet.segment_id,playback_seconds=submitted)
                block_bytes = int(rate*0.02)*2
                for offset in range(0,len(audio.pcm),block_bytes):
                    block = audio.pcm[offset:offset+block_bytes]
                    emit('playback_amplitude',amplitude=amplitude(block),playback_seconds=submitted)
                    if stream.write(block):
                        emit('playback_underrun',playback_seconds=submitted)
                    submitted += len(block)/(rate*2)
                emit('segment_ended',segment_id=packet.segment_id,playback_seconds=submitted)
            if stream is not None:
                stream.stop()
                ended = True
                emit('playback_ended',playback_seconds=submitted)
        except (VoiceError,KeyboardInterrupt):
            raise
        except Exception as exc:
            raise VoiceError('Audio playback unavailable; check output device') from exc
        finally:
            try:
                if stream is not None:
                    try:
                        stream.abort()
                    finally:
                        stream.close()
                        if started and not ended:
                            emit('playback_ended',playback_seconds=submitted)
            finally:
                lease.__exit__()


def sentences(text: str) -> list[str]:
    """Bound chunks for sentence-level TTS; do not speak arbitrary unbounded replies."""
    result: list[str] = []
    for sentence in re.split(r"(?<=[.!?।])\s+|\n+", text[:12000]):
        while sentence:
            result.append(sentence[:500])
            sentence = sentence[500:]
    return result


class VoiceSession:
    def __init__(self, cli: "MosaicCLI", device: AudioDevice, *, language: str = "auto", voice: str | None = None,
                 speed: float = 1, event_sink: Callable[[VoiceEvent], None] | None = None) -> None:
        if language not in {"en", "hi", "hinglish", "auto"} or not 0.5 <= speed <= 2:
            raise VoiceError("Invalid voice language or speaking speed")
        require_loopback(cli.backend_url)
        self.cli, self.device = cli, device
        self.language, self.voice, self.speed = language, voice, speed
        self.state: State = "idle"
        self.continuous = False
        self.provider = None
        self.reasoning = "default"
        self.tools = True
        self.cancelled = threading.Event()
        self.active_stream = None
        self.pending_threads = []
        self.started = time.monotonic()
        self.event_sink = event_sink or (lambda event: None)
        self.metrics: dict[str, Any] = {}
        self.transcript_preview = False
        self.playback_mode = 'stable'
        self.prebuffer_seconds = 1.0
        self.prebuffer_segments = 2

    def emit(self, kind: str, **values) -> None:
        if kind == 'capture_cancelling':
            self.change('cancelling')
        if kind == 'playback_underrun':
            self.metrics['device_underruns'] = self.metrics.get('device_underruns',0)+1
        if kind == "playback_amplitude" and self.cancelled.is_set():
            raise VoiceError("Voice playback cancelled")
        if kind == "playback_started" and hasattr(self,"eos"):
            elapsed = time.monotonic()-self.eos
            if self.metrics.get("playback_started_seconds") is None:
                self.metrics["playback_started_seconds"] = elapsed
                self.metrics["time_to_first_audio_seconds"] = elapsed
                if hasattr(self,"capture_finished"):
                    self.metrics["capture_completed_to_playback_seconds"] = time.monotonic()-self.capture_finished
        self.event_sink(VoiceEvent(kind, self.state, round(time.monotonic() - self.started, 6), **values))

    def change(self, state: State) -> None:
        if self.state == state:
            return
        self.state = state
        self.emit("state")

    def once(self) -> None:
        if any(thread.is_alive() for thread in self.pending_threads):
            raise VoiceError("Previous voice transport is still cancelling; wait before retrying")
        self.started = time.monotonic()
        self.metrics = {"transcription_seconds": None, "time_to_first_audio_seconds": None,
                        "total_response_seconds": None}
        try:
            self.change("listening")
            try:
                audio = self.device.record(self.emit)
            finally:
                capture = getattr(self.device, 'capture', None)
                if capture is not None:
                    self.metrics['capture_worker'] = dict(capture.metrics)
            decode_wav(audio, microphone=True)
            self.capture_finished = time.monotonic()
            self.eos = getattr(self.device,"last_speech_end_at",None) or self.capture_finished
            self.metrics["endpoint_wait_seconds"] = self.capture_finished-self.eos
            self.change("transcribing")
            transcription_session = str(uuid4())
            try:
                response = self.cli.client.post(
                    f"{self.cli.backend_url}/voice/transcribe", content=audio,
                    params={"language": "hi" if self.language == "hinglish" else self.language},
                    headers={**self.cli._auth_headers(), "Content-Type": "audio/wav",
                             "X-Voice-Session": transcription_session},
                )
            except BaseException:
                # HTTP interruption closes the transport; explicitly retire any
                # registered/queued backend work too. Never retry transcription.
                try:
                    self.cli.client.post(f"{self.cli.backend_url}/voice/cancel/{transcription_session}",
                        headers=self.cli._auth_headers(), timeout=2)
                except Exception:
                    pass
                raise
            audio = b""
            response.raise_for_status()
            transcript = response.json()
            self.metrics['capture_to_transcript_ready_seconds'] = time.monotonic()-self.capture_finished
            self.metrics['transcript_confirmation_seconds'] = 0.0
            self.metrics["transcription_seconds"] = transcript.get("transcription_seconds")
            text = transcript.get("text", "").strip()
            if not text:
                raise VoiceError("No speech was transcribed")
            if self.transcript_preview:
                # Explicitly opted-in terminal display only. JSON escaping neutralizes terminal controls.
                detected = transcript.get("language")
                display = ''.join(c if not unicodedata.category(c).startswith('C') else f'\\u{ord(c):04x}' for c in text)
                self.cli.output("Transcript preview: " + json.dumps({"text":display,
                    "language":detected if detected in {"en","hi"} else "unsupported/unknown",
                    "language_source":transcript.get("language_source") if transcript.get("language_source") in {"selected","detected"} else "unknown"},ensure_ascii=False))
            issue = language_issue(text,self.language,transcript.get("language"))
            if issue:
                raise VoiceError(f"Transcription rejected [{issue}]. Re-record clearly or type your message; no conversation turn was sent.")
            if self.transcript_preview:
                confirmation_started = time.monotonic()
                confirmed = self.cli.input("Use this transcription? [y/N] ").strip().casefold() in {'y','yes'}
                self.metrics['transcript_confirmation_seconds'] = time.monotonic()-confirmation_started
                if not confirmed:
                    self.change('idle')
                    return
            # No slash-command interpretation: transcription is conversation input only.
            self.change("thinking")
            reply_started = time.monotonic()
            self._reply(text, transcript.get("language"))
            self.metrics["total_response_seconds"] = round(time.monotonic() - reply_started, 6)
            self.metrics["end_to_end_seconds"] = round(time.monotonic()-self.eos,6)
        except KeyboardInterrupt:
            if self.state != "cancelling":
                self.change("cancelling")
                self.emit("cancellation")
            raise
        except Exception:
            self.change("error")
            raise
        else:
            self.change("idle")

    def _reply(self, text: str, detected: str | None) -> None:
        # Two bounded stages: LLM -> text segments -> synthesis -> ordered main-thread playback.
        self.cancelled.clear()
        if self.playback_mode not in {'stable','fast','balanced'} or not 0 <= self.prebuffer_seconds <= 5 or not 1 <= self.prebuffer_segments <= 3:
            raise VoiceError('Invalid playback mode or bounded prebuffer settings')
        self.metrics.update(playback_mode=self.playback_mode,duplicate_segments=0,sequence_errors=0,
                            device_underruns=0,buffer_starvations=0,continuity_wait_seconds=0.0)
        session = str(uuid4())
        segments = queue.Queue(maxsize=3)
        audios = queue.Queue(maxsize=2)
        failures = []
        end = object()
        expected = [1]
        seen_segments = set()
        def put(target, value):
            while not self.cancelled.is_set():
                try:
                    target.put(value, timeout=0.05)
                    return
                except queue.Full:
                    pass
        def get(target):
            while not self.cancelled.is_set():
                try:
                    return target.get(timeout=0.05)
                except queue.Empty:
                    pass
            return end
        def accept(data):
            sequence = data.get('sequence')
            identity = data.get('segment_id') or f'{session}:{sequence}'
            if identity in seen_segments:
                self.metrics['duplicate_segments'] += 1
                raise VoiceError('Duplicate speech segment')
            if type(sequence) is not int or sequence != expected[0]:
                self.metrics['sequence_errors'] += 1
                raise VoiceError('Speech event ordering mismatch')
            seen_segments.add(identity)
            expected[0] += 1
            self.metrics.setdefault("first_safe_token_seconds",time.monotonic()-self.eos)
            if "first_segment_seconds" not in self.metrics:
                self.metrics["first_segment_seconds"] = time.monotonic()-self.eos
            put(segments, (identity,sequence,data["text"],data.get("language")))
        options = {"voice_mode":True, "voice_tools":self.tools, "voice_language":self.language, "reasoning":self.reasoning,"voice_playback":self.playback_mode}
        def token_received(data):
            self.metrics.setdefault('first_answer_token_seconds',time.monotonic()-self.eos)
        # Tool turns read approvals on the main thread and buffer only committed final speech.
        buffered = []
        sequential = self.tools or self.playback_mode == 'stable'
        if sequential:
            self.cli.send_message(text, speech_sink=buffered.append, voice_options=options, token_sink=token_received)
            if getattr(self.cli,"last_stream_failed",False):
                raise VoiceError("Voice conversation failed; reply was not spoken")
        def produce():
            try:
                if sequential:
                    for data in buffered:
                        accept(data)
                else:
                    self.cli.send_message(text, speech_sink=accept, voice_options=options,
                        cancelled=self.cancelled, stream_ready=lambda stream: setattr(self,"active_stream",stream),
                        token_sink=token_received)
                    if getattr(self.cli,"last_stream_failed",False):
                        raise VoiceError("Voice conversation stream failed")
            except CLIHTTPError as exc:
                self.metrics['http_error'] = {'status': exc.status_code, 'category': exc.category}
                failures.append('Voice ' + str(exc))
                self.cancelled.set()
            except Exception:
                failures.append("Voice generation failed; no further audio will play")
                self.cancelled.set()
            finally:
                put(segments, end)
        def synthesize():
            try:
                while not self.cancelled.is_set():
                    segment = get(segments)
                    if segment is end:
                        break
                    identity, sequence, segment, route = segment
                    started = time.monotonic()
                    response = self.cli.client.post(
                        f"{self.cli.backend_url}/voice/synthesize",
                        headers={**self.cli._auth_headers(),"X-Voice-Session":session},
                        json={"text":segment,"voice":self.voice,"speed":self.speed,
                              "provider":self.provider,"language":route if route in {"en","hi","hinglish"} else language_for(segment,self.language,detected),
                              "detected_language":detected if detected in {"en","hi"} else None})
                    if getattr(response,"status_code",200) >= 400:
                        try:
                            diagnostic = response.json().get("diagnostic",{})
                            category = diagnostic.get("category") or response.headers.get("x-voice-error-category")
                        except (ValueError,AttributeError):
                            category = None
                        self.metrics["synthesis_error_category"] = category if category in CATEGORIES else "synthesis_failure"
                    response.raise_for_status()
                    audio = decode_wav(response.content)
                    self.metrics["synthesis_seconds"] = self.metrics.get("synthesis_seconds",0)+time.monotonic()-started
                    self.metrics["audio_seconds"] = self.metrics.get("audio_seconds",0)+audio.duration
                    self.metrics["real_time_factor"] = self.metrics["synthesis_seconds"]/self.metrics["audio_seconds"]
                    if response.headers.get("x-tts-fallback") == "true":
                        self.cli.output("Voice fallback: macOS speech is active.")
                    self.metrics.setdefault("first_generated_audio_seconds",time.monotonic()-self.eos)
                    latencies = self.metrics.setdefault('synthesis_latencies_seconds',[])
                    latencies.append(time.monotonic()-started)
                    put(audios, PlaybackPacket(identity,sequence,audio))
            except Exception:
                if not self.cancelled.is_set():
                    category = self.metrics.get("synthesis_error_category","synthesis_failure")
                    failures.append(f"Voice synthesis unavailable [{category}]; check /voice-status")
                self.cancelled.set()
            finally:
                put(audios, end)
        threads = [threading.Thread(target=produce,daemon=True,name="mosaic-voice-llm"),threading.Thread(target=synthesize,daemon=True,name="mosaic-voice-tts")]
        self.pending_threads = threads
        for thread in threads:
            thread.start()
        def ordered_audio():
            initial = []
            finished = False
            while not self.cancelled.is_set():
                packet = get(audios)
                if packet is end:
                    finished = True
                    break
                initial.append(packet)
                duration = sum(p.audio.duration for p in initial)
                if (self.playback_mode != 'balanced' or
                    (len(initial)>=self.prebuffer_segments and duration>=self.prebuffer_seconds) or len(initial)>=3):
                    break
            self.metrics['prebuffered_segments'] = len(initial)
            self.metrics['prebuffered_audio_seconds'] = sum(p.audio.duration for p in initial)
            played = set()
            next_sequence = 1
            for packet in initial:
                if self.cancelled.is_set():return
                if packet.sequence != next_sequence or packet.segment_id in played:
                    raise VoiceError('Audio segment ordering mismatch')
                played.add(packet.segment_id);next_sequence+=1
                yield packet
            while not finished and not self.cancelled.is_set():
                wait_started = time.monotonic()
                packet = get(audios)
                waited = time.monotonic()-wait_started
                if packet is end:break
                if waited>0.02:
                    self.metrics['buffer_starvations']+=1
                    self.metrics['continuity_wait_seconds']+=waited
                if packet.segment_id in played or packet.sequence != next_sequence:
                    raise VoiceError('Audio segment ordering mismatch')
                played.add(packet.segment_id);next_sequence+=1
                yield packet
            self.metrics['played_segments'] = len(played)
        try:
            packets = iter(ordered_audio())
            first = next(packets,None)
            if first is not None:
                self.change('speaking')
                self.metrics.setdefault('first_audio_ready_seconds',time.monotonic()-self.eos)
                self.emit('speech_start',playback_seconds=0)
                def ready_packets():
                    yield first
                    yield from packets
                try:
                    if hasattr(self.device,'play_sequence'):
                        self.device.play_sequence(ready_packets(),self.emit)
                    else:  # Compatible injected/test devices; real hardware uses one stream.
                        for packet in ready_packets():self.device.play(packet.audio,self.emit)
                finally:self.emit('speech_end')
            if failures:
                raise VoiceError(failures[0])
        except BaseException:
            if self.state != "cancelling":
                self.change("cancelling")
                self.emit("cancellation")
            self.cancelled.set()
            if self.active_stream:
                # close() alone may leave another thread blocked in recv until keep-alive timeout.
                network = getattr(self.active_stream,"extensions",{}).get("network_stream")
                connection = network.get_extra_info("socket") if network else None
                if connection:
                    try:
                        connection.shutdown(socket.SHUT_RDWR)
                    except OSError:
                        pass
                self.active_stream.close()
            try:
                self.cli.client.post(f"{self.cli.backend_url}/voice/cancel/{session}",headers=self.cli._auth_headers())
            except Exception:
                pass
            raise
        finally:
            self.cancelled.set()
            for thread in threads:
                thread.join(timeout=3)
            self.active_stream = None
            self.metrics["llm"] = getattr(self.cli,"last_metrics",{})
            if any(thread.is_alive() for thread in threads):
                self.cli.output("Voice cancellation is still releasing a transport; wait for backend timeout before retrying.")

    def run(self, continuous: bool = False) -> None:
        self.continuous = continuous  # only an explicit /voice on sets this true
        try:
            while True:
                self.once()
                if not self.continuous:
                    break
        except KeyboardInterrupt:
            if self.state != "cancelling":
                self.change("cancelling")
                self.emit("cancellation")
            self.cli.output("Voice interrupted. Returned to text mode.")
        except VoiceError as exc:
            self.change("error")
            self.cli.output(str(exc))
        except CLIHTTPError as exc:
            self.change("error")
            self.metrics['http_error'] = {'status': exc.status_code, 'category': exc.category}
            self.cli.output('Voice ' + str(exc))
        except httpx.HTTPStatusError as exc:
            self.change("error")
            self.metrics['http_error'] = {'status': exc.response.status_code,
                                          'category': error_category(exc.response)}
            self.cli.output('Voice ' + cli_error(exc.response))
        except Exception as exc:
            self.change("error")
            # Do not echo request objects, bearer tokens, audio or transcript content.
            self.cli.output(f"Voice request failed: {type(exc).__name__}. Use /voice-status.")
        finally:
            self.continuous = False
            capture = getattr(self.device, 'capture', None)
            releasing = (capture is not None and capture.process is not None) or any(
                thread.is_alive() for thread in self.pending_threads)
            self.change('error' if releasing else 'idle')
