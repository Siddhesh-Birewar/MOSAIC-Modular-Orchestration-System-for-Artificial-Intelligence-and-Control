# UAT-10: recovering from native microphone stalls

Unreleased follow-up to `b57c158`. Physical owner verification is pending.
The [engineering record](../../VOICE_CAPTURE_RECOVERY.md) contains sanitized
native evidence, actual measurements and the exact owner procedure.

## 1. Problem

The owner CLI froze during a Hinglish capture. Repeated Ctrl+C did not restore
the prompt. A native sample showed sustained mutex waits while stopping audio.

## 2. Why recovery is needed

A terminal assistant must stay responsive even when a device library stalls.
Its cleanup must finish before new capture or assistant playback begins.

## 3. Prerequisites

Study processes, pipes, JSON, signals, `try/finally`, timeouts, PCM audio,
VAD and the difference between Python exceptions and native function calls.

## 4. Technologies

The implementation uses Python subprocesses, selectors, JSON, base64,
monotonic time and the existing sounddevice/PortAudio installation.

## 5. Selection rationale

A process is an OS isolation boundary. The parent can terminate its child
without requiring a Python exception to unwind the blocked native call.
Standard-library tools avoid installing another audio framework.

## 6. Alternatives

A thread timeout cannot safely kill a CFFI call waiting inside CoreAudio.
A persistent stream could reduce initialization but retains microphone
resources and damaged native state. One process per utterance trades launch
overhead for explicit capture lifetime and recovery. No persistent microphone
worker was selected.

## 7. Architecture and data flow

[AudioDevice.record](../../../scripts/voice.py) calls
[CaptureSupervisor.record](../../../backend/app/voice/capture.py). A fresh
[audio_capture_worker](../../../scripts/audio_capture_worker.py) receives
validated microphone/VAD settings, runs `_record_native`, closes the stream
and sends a WAV. The parent validates the result and waits for exit before STT.
The worker never needs an API token or backend connection.

## 8. Algorithms and timing

VAD remains energy based at 16 kHz with 20 ms frames, a 30-second frame cap,
pre-roll and silence endpointing. Process supervision adds wall-clock deadlines
because a frame counter cannot advance when `read` is stuck. Shutdown is
cooperative cancellation, then SIGTERM, then SIGKILL, each with a bounded wait.
The supervisor never releases another process's lock or signals an unrelated PID.

## 9. Implementation order

Verified the native stack and installed versions. Located unconditional
`abort`/`close` in the old capture `finally`. Added the parent supervisor,
private worker protocol and capture metrics. Retained low-level VAD tests and
added synthetic process stalls, cleanup failures and interrupt races. Ran
focused and full regressions, then documented evidence and owner gates.

## 10. Important source

Study `CaptureSupervisor.record`, `_cleanup` and `_wait` in
[capture.py](../../../backend/app/voice/capture.py), worker `main` in
[audio_capture_worker.py](../../../scripts/audio_capture_worker.py), and
`AudioDevice._record_native`, `VoiceSession.once`, `emit` and `run` in
[voice.py](../../../scripts/voice.py). CLI status is in
[MosaicCLI._voice_command](../../../scripts/chat.py).

## 11. Communication

Stdin contains settings and cancellation; stdout contains bounded numeric
amplitude events, a stopping marker and one final result/error. Recordings
stay in memory. Each worker has fresh pipes, so an old packet cannot enter
the next capture. The parent consumes pipes without blocking indefinitely.

## 12. Commands

From repository root run `backend/.venv/bin/python -m pytest -c
backend/pyproject.toml backend/tests/test_capture_isolation.py -q` for the
process tests. Remove the individual test path for the full suite. Use
`backend/.venv/bin/python -m compileall -q backend/app scripts backend/tests`
and `git diff --check`. Physical verification uses the fresh CLI command in
the [engineering record](../../VOICE_CAPTURE_RECOVERY.md).

## 13. Errors, causes and solutions

**Verified:** the sampled thread was inside native stopping code for all
4323 samples. **Unconfirmed:** whether endpoint completion, cancellation or
repeated initialization triggered the stall, and whether it is a circular
deadlock. Process isolation recovers control without claiming a repaired
PortAudio driver. Testing identified startup ownership and repeated Ctrl+C
as cleanup races worth covering before publication.

## 14. Measurements

Five minimal synthetic worker/IPC trials took 0.021166, 0.022699, 0.033626,
0.033336 and 0.020245 s (median 0.022699). An unresponsive synthetic worker
was killed/reaped in 0.406012 s with shortened test timeouts. These exclude
real device initialization, model work and audible onset. The owner separately
reported one clear English sample at 6–8 s and Hindi at 4–5 s before this fix.
Do not compare those different clocks as a before/after benchmark.
An actual-worker-entrypoint synthetic-driver repeat measured a median
0.043044 s over five runs, including imports and simulated VAD/IPC. Native
driver initialization and real-time audio capture remain unmeasured.

## 15. Security and privacy

Only a fixed local worker script executes. No arbitrary command protocol,
recording file, transcript or API credential is sent to the child. Its
environment is allowlisted and stderr is discarded. Microphone ownership
ends before transcription/playback. Existing tool approvals remain unchanged.

## 16. Testing

Synthetic workers simulate silence, crash, stalls, SIGTERM refusal, interrupted
startup and shutdown, repeated interrupts, fresh captures and cleanup failure.
The real worker protocol also runs with a synthetic driver. No hardware opens
during these tests. Final full suite: 484 passed, two optional skips. Existing
VAD tests assert the original behavior through the worker-only native method.

## 17. Git and milestones

The change follows `b57c158` on `audit/pre-phase-11-system-security` as work in
progress. It does not change v0.6.0, released roadmap progress or Phase 11
readiness. Publication commit is recorded by Git; no completion tag is created.

## 18. Limitations

Physical cancellation and recreation remain owner verified. Killing a worker
cannot guarantee CoreAudio immediately permits another stream. An OS process
that cannot be reaped blocks new capture and reports error. Playback and device
enumeration remain synchronous native calls and can require separate follow-up.

## 19. Rebuilding exercise

Create a scratch child process that prints a ready event then loops forever.
Make a parent with a timeout, cancellation message and bounded termination.
Test a child that ignores SIGTERM. Assert it is reaped before accepting another
request. Then simulate a result sent before the child hangs and reject success.

## 20. Educational content

Show why Ctrl+C can fail inside native audio code and why a thread timeout
does not stop that work. Animate parent/child ownership and cancellation
without claiming the OS driver is fixed. Compare synthetic launch timing,
actual microphone initialization and physical audible latency as separate clocks.
