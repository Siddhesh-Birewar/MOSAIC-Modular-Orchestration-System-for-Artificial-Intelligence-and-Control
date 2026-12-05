# Independent MVP — Capture file foundation and continuous Core

**Current implementation/verification**, not a released phase. File foundation:
`83aeb40`. Continuous Core follows on the same independent MVP branch. PR #10/#11
draft, Phase 11 NO-GO; first 2–3 minute physical microphone case **pending**.

## 1. Problem

Long dictation needs continuous input, bounded processing and evidence of what
was actually recognized. Existing conversational silence endpointing is unsuitable.

## 2. Necessity

Raw Capture must work before structured notes. Never turn missing speech into
invented words or claim audio coverage is linguistic completeness.

## 3. Prerequisites

PCM frames, sample rate, iterators, process supervision, async cancellation,
producer/consumer queues, resource leases, HTTP auth and crash checkpoints.

## 4. Technologies

Existing wave/json/os/fsync, threading/queue/selectors, HTTPX, existing sounddevice
and Whisper.cpp Small. No package, model, decoder or shared-daemon change.

## 5. Selection rationale

Reuse the isolated worker and bounded terminate/kill/reap implementation. Keep
backend STT and its 30-second/2-MB validation. Python session/events are UI-independent.

## 6. Alternatives and trade-offs

No chaining silence-ended utterances, unbounded recording in memory, larger API
uploads, forced models, fuzzy text removal or LLM reconstruction. Eight-second
continuous windows cost more STT startups than 24-second file windows but reduce
checkpoint delay and repetitive-source exposure. No accuracy guarantee follows.

## 7. Architecture and data flow

Explicit CLI start → supervised continuous native input → bounded PCM IPC → private
spool → sequential authenticated English STT → fsynced raw transcript → remove owned
successful audio. Controls and UI events contain no transcript. Pause releases input;
stop drains work with a 30-second deadline; cancel closes input/transport and retains completed raw evidence.

## 8. Algorithms and mathematics

16 kHz PCM16 mono: 32,000 bytes/s. Default Core window 8 s = 128,000 frames;
overlap .5 s = 8,000 frames. Frame offset excludes pause time; wall offset includes
it. Queue four slots plus one active and bounded tail/refused work; backpressure
stops instead of dropping. Dedupe only exact whole-prefix segments matching global
bounds/text inside shared hash-verified audio; raw text never changes. All other
repetitions stay. Chunk times are not word alignment.

## 9. Chronological implementation

First built explicit file Capture at `83aeb40`, retaining a repeated-source failure.
For Core, inspected supervisor/VAD/provider; added separate continuous worker mode,
shared microphone ownership, session journal, cancellable transport and command loop.
Preserved valid Whisper JSON segment offsets without changing decoding flags.
Added synthetic driver/process/30-minute-frame/HTTP tests. Focused real installed
Small probe confirmed repeated-source collapse upstream, before deduplication.
Physical microphone tests were not run by the agent.

## 10. Important code

- [ContinuousSupervisor/native_capture](../../../backend/app/voice/continuous.py).
- [CaptureSession/CaptureEvent/inspect_session](../../../backend/app/capture_session.py).
- [overlap_view/timed_segments](../../../backend/app/capture_overlap.py).
- [WhisperCpp/transcript_spans](../../../backend/app/voice/providers.py).
- [CaptureTransport](../../../scripts/capture_transport.py) and [CLI](../../../scripts/capture.py).
- Existing [file reader/writer](../../../backend/app/capture.py) remains separate.

## 11. Communication

Strict JSON control/PCM IPC, heartbeat and shutdown deadlines. Microphone child
inherits no token/startup hooks; parent EOF ends a hung child's process. HTTP stays
local, authenticated, bounded and cancellable during response headers/body. Session
version/cursors support future desktop use without adding frontend or privileged API.

## 12. Commands

[Core setup/first owner commands](../../CAPTURE_CORE.md) isolate port 8002 and data;
explicit start/pause/resume/stop/cancel. [File command](../../CAPTURE.md) remains valid.
Focused tests from MVP root use existing venv and `PYTHONPATH=backend:.`:
`../MOSAIC/backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_continuous_capture.py backend/tests/test_capture_transport.py backend/tests/test_capture_overlap.py`.
No automatic service restart/model download. Do not post tokens or private transcripts.

## 13. Errors and solutions

Resource rejection/slow STT stops safely with partial raw checkpoints. Unclean
worker release never reports completed. Truncated journal inspection retains complete
lines and never edits artifacts. An accelerated fake initially failed to mark its
own finally/reaped state; corrected the fixture, not safety. A .25 s deadline raced
interpreter startup; the fixture got a realistic 1.5 s session cap, production limits
unchanged. One repeated-source synthetic probe remains inaccurate; no fabricated fix.

## 14. Performance evidence

File synthetic nonrepeating 32.625 s → 1.897636 s (historical current-branch record).
Core investigation: installed macOS synthetic 3.315375 s sentence recognized once;
seven identical copies/23.207625 s recognized once (0.630798 s). Three ≤8 s windows
returned eight occurrences (2.252064 s), **not exact seven**. This supports loss before
application dedupe and smaller-window mitigation only. Decoder cause unconfirmed.
[Content-free record](../../benchmarks/CAPTURE_CORE_REPETITION.json).
Accelerated 30-minute silence frames prove bounded mechanics, not physical runtime
or linguistic accuracy. No new English LLM or audible-onset benchmark.

## 15. Security and privacy

Private 0700 session / 0600 exclusive-create journal/audio, explicit owner token,
no shell/model text execution or raw diagnostics. Raw transcript is user-requested
private content, not a log. Remove successful owned spool after fsync; default cleanup
removes pending spool, opt-in retention allows recovery. Abrupt crashes can leave
owned private audio; manual recovery/cleanup, never a sweeper deleting user sources.
A shared lock covers new utterance/Core workers. Existing owner clients must still
be closed for acceptance. New resource admission never lowers configured margins.

## 16. Testing

Fake native driver and disposable real processes cover silence, pause closure,
resume epochs, auto wall cap, native stalls, parent loss, IPC validation and credential
exclusion. Fake HTTP proves immediate cancellation, no redirects, safe categories,
known-secret withholding (including escaped JSON). Session tests prove partial
transcripts, backpressure, resource rejection, truncated journal inspection and
full 30-minute frame flow. Raw/derived repetition tests retain genuine repeats.
Final focused/CI evidence is recorded in draft PR #11. Physical tests remain distinct.

## 17. Git evidence

Baseline `83aeb40`, `codex/mvp-resource-foundation`, isolated worktree; use
`git log 83aeb40..HEAD` for final Core commit. Dependent draft PR #11 targets audit
branch. No merge, release tag, roadmap-percentage increase or Phase 11 GO.

## 18. Limitations

No word-alignment certainty or linguistic completeness guarantee, no summarization,
translation, decoder tuning, auto resume, recovery UI or frontend. Current transcript
review and retained-audio recovery are manual. Abrupt crashes lose uncheckpointed
audio (up to a window); disk errors may leave a partial final JSONL line. Native
privacy/release, pause exclusion and 2–3 minute word coverage await the owner.

## 19. Rebuild exercises

Simulate 150 seconds of silence; prove capture continues without speech inference.
Cancel while HTTP headers hang and prove the task closes. Fill the STT queue and
prove recording stops without skipped frames. Match exact shared timestamps, then
move a genuine repeated sentence outside overlap and prove it remains. Inspect a
truncated journal without changing bytes. Never stress production memory/hardware.

## 20. Educational content

Show why silence is a user control rather than a dictation endpoint; explain PCM
versus transcript coverage, fsync checkpoints, bounded queues, strict overlap evidence
and raw versus derived views. Present the seven→one/eight repetition experiment
honestly. Use generated fixtures and never publish private session files.


## Subsequent physical evidence and notes increment

[First physical lifecycle/pause/resume PASS](../../audit/CAPTURE_FIRST_PHYSICAL.md),
recognition still open. [Source-linked processing/notes guide](MVP_CAPTURE_PROCESSING.md)
keeps raw bytes and all mandatory gates, with grammar deferred on resource admission.
Earlier pending statements above describe implementation-time status, not a new failure.
