# MOSAIC Capture Core — continuous English dictation

First owner case subsequently passed lifecycle/pause/resume; recognition remains
open. [Verified metadata and findings](audit/CAPTURE_FIRST_PHYSICAL.md).
[Separate cleaned/structured notes](CAPTURE_PROCESSING.md) never changes raw text.

Implemented on `codex/mvp-resource-foundation` after `83aeb40`, in the existing
isolated worktree. **Physical microphone acceptance is pending**. PR #10/#11 stay
draft; all existing release gates and Phase 11 NO-GO remain. No LLM rewriting,
model downloads, model budget changes or English latency comparisons.

## Start and control

Use an authorized **disposable localhost backend**, configured with the existing
Whisper executable/Small model. Never reuse or restart ports 8000/8001 for this case.
The CLI reads the owner token from `MOSAIC_API_TOKEN`, never a command argument.
The session path must be **new**, with an existing private parent directory.

From the isolated MVP worktree root, after disposable backend setup:

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/capture.py \
  --backend http://127.0.0.1:8002 --microphone --max-minutes 3 \
  --output "$CAPTURE_FIXTURE/physical-english.capture"
```

The CLI checks owner authentication, STT readiness, native host pressure, memory
and storage before opening a microphone. It starts **idle**. Type `start`, then
`pause`, `resume`, `stop`, `cancel` or `status`. Each is an explicit single command;
multiline pasted terminal output is rejected. Optional `--device INDEX` selects
an existing device. No audio begins before `start`. Pause closes the native input;
only its acknowledgment changes state to paused. Resume rechecks admission and
opens a new recording epoch. Stop closes/reaps the input and drains queued STT;
cancel closes/reaps input, cancels HTTP/STT and preserves completed transcripts.
Ctrl+C/EOF means cancel. A second Ctrl+C cannot skip the cleanup wait.

**Silence never endpoints a session.** Exact digital-zero windows are checkpointed
without inference; quiet/nonzero audio is kept and transcribed. Empty/annotation-only
results do not end recording. Session wall time, including pauses, is capped at
30 minutes; `--max-minutes` can shorten it. Default continuous chunks are 8 seconds
with 0.5-second overlap. Existing conversational VAD and 30-second/2-MB transcription
limits are unchanged. The existing `--audio` file mode remains available separately.

## Isolated backend setup for the first physical case

Owner-run commands, not an instruction to restart shared services. First confirm
port 8002 is unused (`lsof -nP -iTCP:8002 -sTCP:LISTEN` should show no listener).
Close any microphone client before testing. In a new terminal:

```bash
cd /Users/siddheshbirewar/Projects/MOSAIC-mvp-resource-foundation
export CAPTURE_FIXTURE="$(mktemp -d /private/tmp/mosaic-capture-owner.XXXXXX)"
chmod 700 "$CAPTURE_FIXTURE"
export MOSAIC_API_TOKEN="$(../MOSAIC/backend/.venv/bin/python -c 'import secrets; print(secrets.token_hex(32))')"
export MOSAIC_GUEST_API_TOKEN=''
export MOSAIC_DB_PATH="$CAPTURE_FIXTURE/disposable.sqlite3"
export MOSAIC_AUTOMATION_ENABLED=0 MOSAIC_MCP_CONFIG='' MOSAIC_GITHUB_ENABLED=0
export MOSAIC_GITHUB_TOKEN='' MOSAIC_ALLOWED_ROOTS=''
export MOSAIC_RESOURCE_ENABLED=1 MOSAIC_RESOURCE_EXCLUSIVE_OLLAMA=0
export MOSAIC_NEURAL_WARMUP=0
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python -m uvicorn app.main:app \
  --env-file ../MOSAIC/.env --host 127.0.0.1 --port 8002 --no-access-log &
CAPTURE_BACKEND_PID=$!
```

The explicit exports override the env-file's database, integrations, tokens and
resource switch. The existing env-file supplies installed Whisper paths; it is
read only. No production database or acceptance fixture is selected. This starts
only a new disposable backend; it does not restart Ollama or ports 8000/8001.
Do not post the token or transcript. Check health with
`curl --fail http://127.0.0.1:8002/health`, then run the Capture CLI above **in the
same terminal** so its private token/fixture variables remain available. If port
8002 is occupied, stop and choose another explicitly; do not terminate its owner.

### First single owner case — 2–3 minutes

1. Type `start`. Say: **“Capture test begins. The blue notebook has twenty-three
   pages. I will record a short explanation of how a Python function works.”**
2. Explain a familiar topic in English for about a minute. Include natural pauses
   and **ten seconds of silence**. Verify it keeps recording. Say a genuine repeat:
   **“Check the number. Check the number.”** This must remain in raw text, not be
   silently removed by overlap handling.
3. Type `pause`. Confirm `status` shows `paused`. Wait about ten seconds; say a
   distinctive sentence while paused (for example **“This paused sentence must
   not be recorded.”**). Type `resume`, then continue for another minute.
4. Say **“Capture test ends. The final number is forty-two.”** Type `stop` before
   the three-minute cap. Wait for `completed` and `worker_reaped=true`.
5. Review `"$CAPTURE_FIXTURE/physical-english.capture/transcript.jsonl"` locally.
   Check beginning/end, substantive words, numbers, genuine repeat, wall-time gap
   and absence of the paused sentence. Report omissions/extra words as failures;
   frame coverage does not pass linguistic completeness. Report duration, chunk
   count, state, release result, warnings and transcript accuracy without sending
   private content. This case does **not** also pass interruption/cancel recovery.

Keep interruption/cancel and longer sustained workload tests as subsequent, single
owner cases. Do not repeat successful RAG/OCR/multilingual tests. After this case,
stop only this created backend normally with `kill -TERM "$CAPTURE_BACKEND_PID"`
and `wait "$CAPTURE_BACKEND_PID"`. Review/private-export transcripts before manually
removing this task's fixture. Never remove user-owned source audio.

## Durable data and privacy

The explicitly requested session directory is 0700; `transcript.jsonl` and owned
spool files are 0600. `*.capture/` is Git-ignored. JSONL holds session/version,
ordered events, audio checkpoints, timestamped raw text and optional Whisper
segment offsets. Each record is flushed/fsynced. Audio windows are persisted
before STT; successful raw transcripts are fsynced **before** their owned WAV is
removed. Approximate wall offsets include pause gaps; media frame offsets exclude
pauses. Whisper segment timing is model-estimated, **not word alignment proof**.

Audio ownership and retention:

- Bounded private `pending-audio/` spool contains only this session's audio.
  One window is buffered; the transcription queue has four slots, plus one active
  request and bounded final/refused work. A slow backend stops with backpressure
  instead of dropping/continuing indefinitely.
- Successful checkpointed chunks are removed immediately. Default clean stop,
  cancel or error removes all remaining owned spool files. **Completed raw text
  stays.** If recovery audio matters, explicitly pass `--retain-pending-audio`;
  then only unsuccessful/untranscribed windows remain for manual recovery.
- After abrupt parent/process/system failure, private checkpointed pending audio
  may remain even with default policy. It is necessary for possible recovery and
  cannot be reliably deleted by a dead process. No automatic startup sweeper reads
  or deletes it. Inspect/recover locally, then delete only these owned files yourself.
  The final uncheckpointed window can be lost in an abrupt crash; it is never
  falsely marked transcribed. No automatic resume is implemented.
- No user-owned audio is deleted, no transcript goes to diagnostics/model prompts,
  and no credential is inherited by the microphone worker. Events contain progress
  and fixed categories, not transcript text. No cloud requests or tool actions.

`inspect_session(directory)` reads durable complete JSONL lines after interruption,
flags a partial final line and never repairs/rewrites the original. Keep private
transcript artifacts out of Git. Cancellation does not erase them.

## Session/event interface

[CaptureSession](../backend/app/capture_session.py) exposes `start/pause/resume/stop/
cancel`, `snapshot`, `events_after(cursor)` and `wait`. Controls return pending state;
worker acknowledgment confirms recording/paused. States: idle, starting, recording,
pausing, paused, resuming, stopping, draining, cancelling, completed, cancelled,
failed or releasing. **Releasing is not success** and blocks recapture while the
child is still owned. UI callbacks must be fast/nonblocking; persistence is separate.

Version-1 events have session UUID, monotonic sequence, kind, elapsed seconds and
bounded content-free data. Memory retains only the last 256; cursors report history
truncation, and the private journal is the durable history. `transcript_checkpoint`
identifies a chunk; a future desktop can explicitly read the private transcript
rather than receive personal words in generic telemetry. No frontend/server-session
endpoint or plugin authority is introduced.

## Conservative overlap and completeness

Raw `text`/segments are never edited. A derived `display_text` may omit only an exact
**whole prefix segment** whose global frame bounds/text match the previous segment,
are entirely inside actual shared audio, and whose overlapping PCM hash matches.
No fuzzy word matching, suffix-string deletion, cross-pause merge, repetition
collapse, guessed word timestamps or LLM repair. If times/hash are absent or
ambiguous, retain both and warn `overlap_uncertain`. Genuine repeats at different
source times remain. Always keep raw evidence even when a derived view deduplicates.

`audio_coverage_complete` says acknowledged captured frames reached durable transcript
checkpoints; it cannot prove every spoken word was recognized. `linguistic_completeness`
is always unverified until a human compares the source. Sparse/non-speech annotations
are review hints, not automatic proof of missing speech or permission to invent text.

## Repeated-source investigation and limits

[Actual focused fixture results](benchmarks/CAPTURE_CORE_REPETITION.json): installed
macOS synthetic voice, existing Whisper Small and unchanged decoder flags. One
3.315375-second sentence returned one occurrence in 0.926549 s. Seven identical
copies (23.207625 s) returned **one** occurrence/segment in 0.630798 s. Processing
the same audio in three ≤8-second requests returned **eight**, not seven, occurrences
in 2.252064 s. Thus longer repetitive input is lossy upstream, and shorter windows
help retain speech but do **not** prove exact completeness. Loss occurs in raw
Whisper output before this application copies timestamps or deduplicates; exact
model/decoder cause remains unconfirmed. Do not call this fixed or tune decoders
based on this one artificial waveform. Default eight-second continuous chunks
bound latency/exposure and improve checkpoint granularity, not an accuracy guarantee.

170 focused checks passed (12.07 s), covering simulated 30-minute frame streaming,
silence/pause/resume/stop, stalled-read/parent-loss cleanup, queue rejection,
resource denial, HTTP cancellation, raw/derived overlap and privacy. This is not a
30-minute physical run. Initial 0.25-second deadline fixture raced Python startup;
it was given a realistic startup allowance without changing production timeouts.
The newest deterministic CI evidence is in draft PR #11. Physical microphone,
2–3 minute linguistic coverage and crash/cancel recovery remain owner gates.


## N01B live Capture — physical gate open

[Ownership, implementation and owner procedure](integration/N01B_LIVE_CAPTURE.md): durable kernel-locked ownership now precedes browser and supervised Python input. Native Notes has live Capture controls, sequenced durable checkpoints and verified finalized review/import. Pause retains ownership; uncertain cleanup blocks acquisition. The existing explicit desktop voice profile opts in; generic settings remain disabled. Browser cleanup acknowledgment loss and physical five-minute/restart/permission checks remain open. No inference, device, native launch, model/budget change, merge or tag was performed during development.
