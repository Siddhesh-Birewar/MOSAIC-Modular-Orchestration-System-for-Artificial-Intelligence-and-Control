# Phase 10.9 voice and tool reliability

Starting application revision: `b62578b`. Branch: `audit/pre-phase-11-system-security`.
PR #10 stays draft. Phase 11 remains NO-GO. This is unreleased work.

## A. Owner evidence

The owner confirmed listening cancellation: capture state stopped, outcome
cancelled, escalation none, worker reaped true and capture releasing false.
The 2.563449-second metric measures the entire capture session, not cancellation
latency. A subsequent capture and multiple further captures completed without
native freezing. Ctrl+C during speech stopped playback and restored text.
Endpoint-shutdown cancellation still needs physical verification; UAT-10
remains OWNER_ACCEPTANCE_PENDING.

Individual English and Hindi recognition/response samples passed. Hindi static
was absent in the successful sample. Approximate audible onset was 6–8 seconds
English and 4–5 seconds Hindi. Hinglish intent survived recognition but English
technical terms became misspelled Devanagari, and the response was mostly Hindi.
Auto correctly switched English to Hindi within one conversation. Transcript
rejection worked. These are individual observations, not accuracy benchmarks.

A compound Calculator request produced a promise without a tool or approval.
A subsequent simple request selected `applications_launch`, requested fresh
approval and reported dispatch truthfully; actual Calculator opening was not
independently confirmed. A separate voice action was rejected once and the
assistant reported rejection without asking again.

Music was disabled by default. The owner enabled it, then approved two direct
`music_play_pause` calls and physically confirmed pause and resume. A voice
request during music produced a non-speech Music annotation. A quiet correctly
recognized resume request failed without visible approval; the exact cause is
unknown. Direct rejection was recorded, but continued physical playback after
rejection was not explicitly confirmed. The owner disabled the plugin afterward.
No physical application or Music operation is authorized unattended.

## Owner timing evidence (not comparable trials)

Fast: STT 0.924475 s, endpoint wait 2.134771 s, model load 0.013042 s,
first LLM chunk 3.059941 s, first answer token 8.293746 s, playback start
9.787152 s, capture completion to playback 7.652387 s, generated audio
33.1 s, first buffered audio duration 11.075 s, end-to-end 43.076698 s.

Balanced: STT 0.61636 s, endpoint wait 2.135493 s, model load 10.397282 s,
first LLM chunk 13.910733 s, first answer token 27.229321 s, playback start
32.360555 s, capture completion to playback 30.225064 s, Kokoro initialization
approximately 4.025619 s, generated audio 24.5 s, first buffered audio duration
15.9 s, end-to-end 57.107451 s. The owner's estimated heard delay of 8–9 s
used an unsynchronized reference point. Both modes reported zero duplicates,
sequence errors, underruns and buffer starvations. No relative mode speed claim
is justified by these different load and confirmation conditions.

## Package tracking

- A: owner evidence recorded; endpoint shutdown remains pending.
- B: implemented, owner verification pending; evidence below.
- C: annotation guard implemented; UAT-14 acoustic interference remains open.
- D: software timing measured; physical onset remains separate.
- E: single-line paste normalization implemented and regression verified.
- F: response vocabulary guidance verified in small trials; recognition remains limited.
- G: native risk reviewed; process isolation deferred without a playback-hang reproduction.
- H: disposable regression and cached OCR/voice integrations passed; live owner gates remain.

## B. Tool investigation and changes

Confirmed source mismatch: all historical Music tools had `expose_to_model=False`.
Enabling the plugin allowed direct calls but did not advertise Music to voice
or text orchestration. A model-selected hidden operation was explicitly refused.
The precise historical failed name/arguments are unavailable, so this is a
reproduced failure path, not a proven reconstruction of that turn.

Added fixed idempotent `music_play` and `music_pause`, and advertised them with
`music_status` only when Music is owner-enabled. Toggle and track changes remain
direct-only for compatibility. Every Music operation still needs fresh,
argument- and plugin-generation-bound approval. No uncertain state is used to
select a toggle, and no physical action was run unattended.

Action failures now end the orchestration turn and emit allowlisted diagnostic
categories without personal arguments. This prevents automatic action retries
after an uncertain failure. Text/voice retain prior confirmed dispatch receipts
and state unsupported Calculator control explicitly. Conservative imperative
request handling replaces an unexecuted promise with a nonexecution notice.
It is not a universal natural-language action detector. The base prompt also
instructs the model to distinguish unsupported and incomplete compound parts.

Deterministic fixtures cover invalid names/arguments, disabled plugin, hidden
toggle, exact fresh approval, denial, compound no-call promises and confirmed
partial receipts. Focused tool/plugin/neural suite initially passed 92 with
one optional skip. Additional fixed-command tests cover play/pause dispatch.

A direct local GPT-OSS selection-only probe advertised no Music tools in the
historical condition: no call was selected (9.798 s including 5.361 s model
load). With explicit schemas, three probes chose `music_play` with empty valid
arguments in 3.310, 1.086 and 1.472 s. These use no ToolExecutor or real actions.
The first condition is cold and not comparable for speed. See
[selection evidence](phase_10_9_selection.json). Schema conversion and approval
worked in deterministic tests; the owner must recheck the quiet voice turn.

## C. Background audio (UAT-14)

Installed backend audio candidates: sounddevice 0.5.6 only; PortAudio 19.7.0-devel.
The inspected CoreAudioSettings signature has no voice-processing option.
Device selection remains the existing explicit `/mic INDEX`; no microphone was
opened or enumerated during unattended testing. A selected device can affect
acoustic exposure, but changing its index cannot remove music. Existing energy
VAD settings and microphone process isolation are preserved.

Whole recognized non-speech annotations `(Music)`, `[MUSIC]`, silence/noise and
blank-audio tags now fail validation before chat. Normal speech mentioning music
is unaffected. Four synthetic regression cases pass. This prevents an annotation
from reaching tools; it does not solve overlapping speech/music recognition.
The focused language/tool suite passed 55 tests.

Owner-controlled fallback: use existing headphones to reduce speaker leakage,
select the intended microphone with `/mic`, keep transcript preview on and reject
wrong words. Stop/re-record with Ctrl+C. If desired, pause Music through its
explicit approved control before capture. No application is muted automatically.

Alternatives for later approval (estimates, not installed or benchmarked):

- Existing headphones/quiet capture: no new software CPU/RAM; no change to VAD.
- A local speech VAD: extra dependency/model depending on choice; small-frame
  CPU processing is expected, but actual CPU/RAM is unmeasured. It detects likely
  speech and cannot separate speech from music already in the same signal.
- Noise suppression: a separate enhancement stage may distort pronunciation;
  requires quality and latency trials, and no installed suppressor was found.
- Native macOS voice processing/AEC: needs a new native binding or audio backend
  with access to playback reference and device routing. At 16 kHz mono 16-bit,
  each raw channel is 32 KB/s; one second of two-channel reference/input buffers
  is 64 KB before algorithm overhead. Compute, real buffering latency and
  framework memory are unmeasured. AEC targets correlated speaker echo, not
  arbitrary external music. It must retain process-supervised native recovery.

No new package, model or native architecture was installed. No manual-stop
protocol was added without device evidence; existing bounded capture, Ctrl+C
and preview rejection provide explicit fallback. UAT-14 remains OPEN.

## D. Latency and clocks

Current configured Ollama keep-alive is 5m. No Kokoro idle/admission overrides
were found, so code defaults are 180 s idle and a 1024 MiB admission floor.
No retention or safety threshold was changed. Model switching intentionally
unloads only other MOSAIC-managed models; this benchmark did not unload any
model or restart a backend. TTS trials closed only their test-owned worker.

Added explicit `transcript_confirmation_seconds` and capture-to-transcript-ready
metrics. Existing EOS-based offsets include endpoint wait and human confirmation.
The sequential path now records the first visible answer token as well as the
concurrent path. Backend metrics distinguish first raw model content, first
policy-released answer, prompt processing and model generation. The legacy
`time_to_first_chunk_seconds` remains the released-answer clock, not an upstream
thinking token. Tool-enabled speech still waits for completed orchestration.
First buffered audio duration is the length of a packet, not time to playback.

Reproduce from repository root with `backend/.venv/bin/python
scripts/benchmark_reliability.py --tts --repeats 3`. Three identical English
two-sentence requests used GPT-OSS, low reasoning, tools off, 5m retention and
fresh prompt context, with no microphone/speaker or human confirmation.
First raw content median/range: 0.856 s / 0.769–2.384 s. First released
sentence median/range: 2.489 s / 1.924–3.636 s. Total median/range: 3.434 s /
3.073–4.093 s. Reported load durations 0.023627/0.000770/0.001022 s indicate
resident-model trials, not a controlled cold LLM benchmark. A forced cold LLM
trial was deferred to avoid unloading a model shared with owner backends.

Three fresh cached-Kokoro workers (warmup disabled, same English sentence,
af_bella, speed 1) had initialization median 0.542 s (0.512–0.700), cold
pipeline request median 2.868 s (2.403–3.565), and immediate warm request
median 0.155 s (0.151–0.158). These are generated-WAV timings, not heard
audio. RSS samples were approximately 210–481 MiB and are not total unified
GPU/model memory. Available memory at the LLM/TTS boundary was 3.17 GB; no
claim of sustained concurrency headroom is made. Native device onset, STT and
physical acoustic latency were not measured in these trials. No percentiles
or historical improvement claim is made.

Raw content-free data: [software benchmark](phase_10_9_benchmark.json). An initial
benchmark invocation failed because its policy constructor omitted the empty
public-test token argument; it was corrected before measurements. Focused
backend, voice and playback regressions passed 73 tests.

## E. CLI input

Reproduced before changes: whitespace/trailing CR `/voice` dispatches correctly;
bracketed-paste-wrapped `/voice` is incorrectly sent as chat; multiline `/voice`
plus another command is passed as an invalid voice argument; concatenated command
names produce Unknown command. These reproduce possible paths, not every owner
terminal incident. The first synthetic reproduction used a client without a
stream method and failed when the bracketed input unexpectedly reached chat;
a safe no-network stub then confirmed that dispatch explicitly.

`normalize_cli_line` unwraps one complete bracketed-paste wrapper and accepts
one logical line. Embedded controls, partial wrappers and multiline text are
rejected before command/model dispatch; concatenated commands remain unknown
and are not guessed apart. No input is split into multiple actions. Seventeen
CLI regressions passed. Unbracketed lines delivered as separate `input()` calls
by a terminal cannot be distinguished from separately typed commands; paste
one command per prompt and do not rely on output/prompt text concatenation.

## F. Remaining language quality

Recognition, script, intent, answer language and pronunciation are separate
properties. The owner reports preserved Hinglish intent but misspelled English
terms in Devanagari. Phase 10.7 already compared installed Whisper Small auto/hi
hints, a generic prompt and beam size 8 on synthetic audio; none reliably
restored the English terms. Those negative trials are retained rather than
repeating them or replacing a model. No transcript word, name, number or
command is silently transliterated or rewritten. Preview remains the owner gate.

The response policy now explicitly requests Latin-script technical vocabulary
in Hinglish and exact names, identifiers, numbers and quoted commands. Three
local GPT-OSS low-reasoning synthetic responses contained Devanagari and both
Latin `machine learning` and `embedding` terms, with no unsupported script.
See [language trial](phase_10_9_language.json). This is a narrow policy trial,
not a fluency or STT/TTS guarantee. Forty-one voice reliability tests passed,
including raw transcript preservation and current-turn auto-switch behavior.

## G. Playback native resilience review

`AudioDevice.play_sequence` uses a single leased RawOutputStream for the ordered
turn. Its start/write/stop/abort/close calls are synchronous native calls. Device
enumeration similarly calls native query_devices on the parent. Python event
checks cannot guarantee interruption while either is blocked in CFFI/CoreAudio.
The microphone stall therefore identifies a plausible equivalent risk, not a
reproduced playback deadlock. The owner reports speech Ctrl+C worked.

No playback redesign was made without additional evidence. Future process
isolation would need one child holding the existing output lease, bounded
segment/WAV IPC with unique IDs, ordered acknowledgments, a sustained playback
deadline, native cancellation escalation and reaping before microphone restart.
Existing capture and ordered playback tests cover software cancellation and
lease/ordering, but not an output native stall. If it occurs, collect a native
sample and implement that focused architecture with synthetic hang tests.
Stable remains default; Fast/Balanced remain explicitly selected options.

## H. Remaining automated acceptance

Nine selected disposable-fixture checks passed: project exclusions, managed
collection/project isolation, inert Python indexing, source-instruction tool
denial, explicit scanned-page OCR metadata, document-instruction tool denial,
vector persistence, condition edge/cooldown and restart observation preservation.
New inert-source coverage proves indexing extracts a symbol without executing
top-level code that would create a marker. New condition-restart coverage uses
real SQLite/ownership/recovery with synthetic sensor values and deterministic
ticks, preserves the original run ID, suppresses the still-true duplicate, then
permits a later false-to-true edge after cooldown. No physical sensor action,
application launch or production database is involved.

Both installed cached-model integrations passed: synthetic raster-only PDF OCR
with real page-1 retrieval, and retained offline English/Hindi Kokoro synthesis.
This is model/software evidence, not physical listening or consent. The final
full automated suite passed **526 tests with 2 optional skips**; the separate
opt-in integration run passed **2**, with 525 deselected before the final tools-off guard (which does not change either integration). Compilation, pip
consistency and diff checks passed. The existing Starlette/httpx warning remains.

The previous strict live baseline remains 55 PASS/0 FAIL/5 REVIEW/1 SKIP and
was not repeated against a process holding older imported code. No running
backend was restarted. New backend schemas and metrics still require an
owner-supervised disposable restart for end-to-end voice acceptance. Package
B's local model probes did not invoke tools. No physical Music/app actions
were executed by the agent. Phase 11 remains NO-GO.

## Finding disposition and publication

- UAT-01/03/09/12/13: previous scoped verification retained; full regressions pass.
- UAT-02: owner auto English-to-Hindi switch passed; broad language consistency
  still owner acceptance pending.
- UAT-04: measured software cold/warm stages; physical onset and a controlled
  cold LLM/device comparison remain pending.
- UAT-05: prior brief-answer checks retained; teaching verbosity remains model dependent.
- UAT-06/07: intent can be correct while technical vocabulary/spelling is wrong;
  Small recognition limitations remain OPEN.
- UAT-08: owner successful Hindi sample had no static; broad acoustic acceptance
  remains pending.
- UAT-10: listening cancellation, subsequent capture and speech Ctrl+C owner
  confirmed; endpoint-shutdown cancellation remains pending.
- UAT-11: rejection is terminal; new Music paths and partial receipts have
  deterministic coverage and require physical owner verification.
- UAT-14: annotation guard implemented; background interference remains OPEN.
- OBS-01/02: earlier recovery/keyword independence retained; no new stale lock
  reproduction in this task. Playback native hangs remain a documented risk.

Package commits: A `a6c218b`; B `fbce496`, `8b08f4b`, `cf3ea9f`; C `4b13ecc`;
D `72195fd`; E `b9e12df`; F/G `64018d5`; H `5914e1d`. The final tools-off nonexecution guard is `2c4d8ef`; publication documentation follows in Git.
No merge, release tag or Phase 11 work.

## Final review and remaining gates

The installed `/System/Applications/Music.app/Contents/Resources/com.apple.Music.sdef`
declares separate pause, play and playpause commands (lines 112, 115 and 120).
This was inspected as text without launching Music. The old direct toggle
remains compatible. The final tools-off guard returns a deterministic notice
for known action targets before model generation. Safe Music receipts also
survive a later model stream error in the CLI.

No physical application/Music operation, microphone or speaker was opened by
the agent. No installed dependency, model, actual .env, production database,
CoreAudio service or running backend was changed. Current backend listeners
are still the owner-controlled processes; they have not imported the new
backend schemas/metrics. The owner checklist requires supervised disposable
restart and a new CLI for physical verification. Source exclusions and
condition recovery are software-verified; broad acoustic/consent acceptance
is not inferred. Phase 11 remains NO-GO; PR #10 remains draft.

## Phase 10.9.1 follow-up

Source fixes now read architecture-specific /api/show context metadata, preserve
project HTTP status, expose embedding compatibility separately from source
freshness and provide allowlisted actionable CLI/runner categories. RAG stays
bounded to 8192 with a 6000 estimated prompt / 2048 output budget. Full suite
passed 540 tests with two optional skips. No new-code live result is claimed
until the owner supervises port 8001 restart. Existing modified generated reports
(51 PASS, 9 REVIEW) remain untouched. Owner's successful vector/document migration
evidence is recorded without rewriting indexing. See [the targeted report](PHASE_10_9_1_RAG_REMEDIATION.md)
for exact restart, distinct runner output and research.pdf page-1 citation check.
Phase 11 remains NO-GO; all physical owner gates remain in force.

Cached Phase 10.9.1 integrations returned one pass (Kokoro) and one failure
(OCR HTTP 504 knowledge_model_timeout). The first reported restart still
served old PID 61360 without compatibility fields; new-code live verification
requires the requested second supervised restart. Neither gate is treated as
a pass. See the targeted report for provenance and exact remaining checks.

## Phase 10.9.1 targeted live verification completed

New disposable PID 78419 has verified source/startup/DB provenance for `3a6852c`
and exposes embedding_compatibility. Twelve targeted checks passed: both scoped
project semantic/hybrid paths, compatibility, original research.pdf page-1
evidence and correct cited ordinary/streamed RAG answers below 23 percent.
Read-only index/source table snapshots matched before/after. No index mutation,
broad runner repetition or production-service change occurred. Old modified
live_acceptance reports stay preserved as historical evidence. See
[the current report](PHASE_10_9_1_RAG_REMEDIATION.md) for OCR investigation and timing limits.
Physical release gates remain open; Phase 11 remains NO-GO.
