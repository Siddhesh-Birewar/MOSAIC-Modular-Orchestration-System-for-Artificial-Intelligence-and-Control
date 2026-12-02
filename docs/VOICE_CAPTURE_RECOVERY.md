# Microphone native shutdown recovery — UAT-10

This unreleased change follows `b57c158`. UAT-10 is **IMPLEMENTED,
OWNER_ACCEPTANCE_PENDING**. Phase 11 remains NO-GO. No physical microphone
test was performed by the coding agent.

## Evidence and cause limits

**Owner-reported:** one English turn had correct transcription, a correct
two-sentence reply and clear audio at approximately 6–8 seconds audible onset.
One Hindi turn had correct recognition/response, natural pronunciation and no
static at approximately 4–5 seconds. These are single samples, not broad
accuracy, distortion or latency acceptance. A later Hinglish attempt froze at
`Voice: listening`; repeated Ctrl+C did not restore the prompt. The owner
terminated only that CLI with SIGTERM and kept both backends running.
The owner also observed no Whisper process and a closed CLI backend socket
during the freeze, supporting a local capture/shutdown investigation.

**Native report verified:** the local macOS sample showed the main thread
blocked for all 4323 samples through CFFI, PortAudio `FinishStoppingStream`,
`AudioOutputUnitStop`, `AudioDeviceStop_mac_imp`, `StopIOProc` and a native
mutex wait. The CoreAudio IOThread simultaneously waited through
`startStopCallback`, `AudioUnitGetProperty` and a recursive mutex. This
establishes a persistent native stopping stall. It does not prove a circular
lock dependency or whether normal completion, cancellation or repeated capture
caused it. The raw report contains machine/process details and is not committed.

**Source verified:** `AudioDevice.record` previously ran native capture on
the CLI main thread and always called `stream.abort()` then `stream.close()`
in `finally`, including after normal endpoint detection. Installed sounddevice
0.5.6 maps those calls to `Pa_AbortStream` and `Pa_CloseStream`. The native
sample identifies this shutdown path without distinguishing the Python call.
PortAudio reports version 19.7.0-devel, revision unknown (numeric 1246976).
Neither library was changed, reinstalled or upgraded.

## Architecture

`scripts.voice.AudioDevice.record` now delegates to
`app.voice.capture.CaptureSupervisor`. The parent launches one fresh trusted
Python worker for each explicitly requested utterance. Only the worker calls
`AudioDevice._record_native` and sounddevice. Existing 16 kHz mono capture,
VAD threshold, 2-second silence default, initial-silence handling, pre-roll and
30-second frame cap are preserved. That frame cap alone cannot bound a native
`read`, `abort` or `close` that never returns.

The private stdin/stdout JSON-lines protocol carries only microphone index,
VAD settings, numeric amplitude, shutdown marker and a bounded WAV result.
The worker emits the result only after native stream cleanup. The parent
accepts success only after validating the WAV and observing clean worker exit.
Each utterance has fresh pipes and a fresh process, preventing stale packets.
Audio stays in memory. No recording file, transcript or credentials are sent
to this worker. Its environment is limited to HOME, PATH, TMPDIR and locale;
Python isolation disables user startup paths. Stderr is discarded. The worker
has no network/backend API function or arbitrary command protocol.

Default parent deadlines are 35 seconds for capture/delivery, 2 seconds from
the worker's native-shutdown marker, and a bounded exit wait. On Ctrl+C,
timeout or failure, the parent sends a cancellation packet and allows 0.25
seconds for cooperative exit, then signals only its own child with SIGTERM
and waits 0.5 seconds. If needed it sends SIGKILL and waits another 0.5 seconds.
Repeated Ctrl+C is ignored only during this short cleanup; the handler is
restored afterward. Startup interrupts are deferred until the child is owned
by the supervisor. No backend or unrelated PID is signalled.

An unreaped worker keeps the supervisor blocked from starting a new capture
and leaves the session in error rather than idle. `/voice-status` exposes
content-free capture state, outcome, escalation, elapsed time and reaping
status. A recovered worker is recreated for the next utterance. The parent
never transcribes or starts playback before capture and cleanup complete.

The worker's control reader is a daemon thread which requests cooperative
cancellation between native calls. Recovery does not depend on interrupting
that thread: the parent can terminate the entire worker. After normal native
cleanup and flushed IPC, the worker uses `os._exit(0)` to avoid Python joining
the blocked stdin reader or re-entering audio-library shutdown finalizers.

## Alternatives and remaining risks

A thread timeout leaves the native thread inside CoreAudio and cannot reclaim
its locks. A persistent microphone stream could reduce initialization overhead
but keeps capture resources alive beyond the utterance and preserves a damaged
native process after a stall. A fresh process was selected for privacy and
recovery. The OS may still deny or delay a new microphone stream after a killed
worker; recovery of CoreAudio itself is not promised.

Playback still uses native `start/write/stop/abort/close` on the parent thread
under its existing output lease. Equivalent native stalls are possible there.
The observed failure was microphone shutdown, so playback was not redesigned.
Any playback freeze needs a separate native sample and focused follow-up.
Device enumeration also remains synchronous. Stable remains the playback
default, and tool approvals/transcript preview/language policies are unchanged.

## Tests and measured overhead

Synthetic subprocesses exercise normal and repeated capture, silence, crash,
indefinite capture and shutdown stalls, SIGTERM refusal followed by SIGKILL,
Ctrl+C at listening/shutdown/startup, repeated Ctrl+C during cleanup, worker
recreation, no early success, unreaped-worker error state, settings preservation
and real production worker IPC with a synthetic driver. They never open a mic.
Existing VAD tests now call the worker-only capture method directly; their
behavior assertions remain intact. See `backend/tests/test_capture_isolation.py`.
Final automated suite: **484 passed, 2 opt-in skips**, with the existing
Starlette/httpx deprecation warning. The optional model integrations were not
repeated because this change concerns microphone process ownership, not models.

Five minimal synthetic worker/IPC launches measured 0.021166, 0.022699,
0.033626, 0.033336 and 0.020245 seconds; median 0.022699. These exclude
sounddevice/CoreAudio initialization and do not establish real added audible
latency. An intentionally unresponsive synthetic worker with shortened test
deadlines was killed and reaped in 0.406012 seconds. This is not the default
35-second capture deadline. Physical overhead is unmeasured.

Five further runs used the actual worker entrypoint and production VAD/IPC
with a synthetic driver: 0.045602, 0.042769, 0.043044, 0.043322 and 0.042591
seconds, median 0.043044. These include module imports and simulated capture,
but exclude native driver initialization and real-time microphone frames.
No capture worker remained after the process tests and measurement batch.

## Owner verification — restart the CLI only

Keep the running backends. From repository root, load the existing owner token
privately using `set -a`, `source .env`, `set +a`, then run:

```sh
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8001
```

1. Use `/transcript-preview on`, `/voice-tools off`, `/playback stable`.
   Select `/language en`, `/voice`. Speak one synthetic sentence. Repeat
   with `/language hi` and `/language hinglish`. Confirm or reject each preview.
2. Repeat several captures, including silence, quiet speech and natural pauses.
   Press Ctrl+C while listening and again near endpoint/stream shutdown. The
   prompt should return after bounded cleanup, with no later transcription or
   stale audio. The next `/voice` should use a fresh worker.
3. Inspect `/voice-status`: `capture_releasing` false, `worker_reaped` true,
   and a truthful completed/cancelled/failed/timeout outcome. Unexpected kill
   escalation is diagnostic evidence, not proof of a repaired CoreAudio driver.
4. Verify `pgrep -fl audio_capture_worker.py` finds no worker after capture or
   cancellation. If one remains, retain status and process metadata; do not
   signal unrelated audio or backend processes. Report a playback freeze with
   a new native sample. Do not restart CoreAudio services as part of this test.

UAT-10 physical acceptance remains pending until the owner repeats these checks.
