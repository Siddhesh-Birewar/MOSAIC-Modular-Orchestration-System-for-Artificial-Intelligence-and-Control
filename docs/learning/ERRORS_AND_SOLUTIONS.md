# Errors and solutions

**Owner-reported false Notes claim:** tapping orb Listen produced a Chat answer that said the notes were in Notes, but the separate collection was empty. Source showed [sendForVoice](../../frontend/particle-preview/components/chat/state.tsx) had no I05 write. The [spoken-note handler](../../frontend/particle-preview/lib/voice/note-save.ts) now writes only for explicit note requests and verifies a record ID before the orb says saved; failure and interrupted writes have distinct truthful copy. The [prompt](../../backend/app/core/prompts.py) states Chat text is not a saved Note. The previous answer is not automatically migrated; physical native visibility still needs a new approved launch. Arm Hey MOSAIC remains failed and is hidden at the owner's request.

**Chat summary missing from Notes:** source review found no save operation between the two collections; the old debug native database was also disposable. The [Chat form](../../frontend/particle-preview/components/chat/view.tsx) now reviews and explicitly saves through the separate Notes grant; [Notes](../../frontend/particle-preview/components/productivity-workspace.tsx) labels its storage profile. **Wake phrase boundary:** the 2.5-second silent reset could split a phrase; [wake capture](../../frontend/particle-preview/lib/voice/wake-audio.ts) now keeps a rolling stream and short pre-roll. Both source fixes still need owner device verification, and deleted temporary records are not claimed recoverable.

**Orb hid the wake failure category (owner reported):** in the second native check, the owner saw an error after speaking but could not tell which stage failed. The [floating orb](../../frontend/particle-preview/components/mosaic-dashboard.tsx) now displays sample arrival, speech onset, phrase checking and sanitized error categories. Manually Disarm cancels; it does not transcribe a partial phrase. Root cause of the missing wake result remains pending a physical check with the visible stage.

**Armed mic with no wake result (owner reported):** macOS showed microphone use, but no deterministic command response, and the panel stayed “Microphone armed” rather than reaching “Checking.” Permission success does not prove that WKWebView delivered PCM samples or reached the local speech threshold. The [capture](../../frontend/particle-preview/lib/voice/wake-audio.ts) now checks/resumes its AudioContext during the arm click, fails with `wake_audio_inactive` if the first sample never arrives, and reports content-free sample/speech stages. The exact original cause is unresolved; inspect those stages in the next owner check before attributing it to Web Audio or speech detection.

**No wake service existed:** the native orb's automatic [speech endpoint](../../frontend/particle-preview/lib/voice/endpoint.ts) began only after a click, so “Hey MOSAIC” could not activate the assistant. The new [wake gate](../../frontend/particle-preview/lib/voice/wake.ts) listens only after an explicit owner arm, invokes existing Whisper for voiced snippets, and dispatches only a strict leading phrase. Permission/resource failure stops the stream with a short UI category; ordinary speech cannot silently trigger Chat. Hardware recognition is not yet proven. Separately, the 30-second Voice cap and missing long-form native Capture keep 4–5 minute voice notes unresolved.

**Task date gap:** the backend supported `due_at`, but the [frontend planner](../../frontend/particle-preview/lib/productivity/operations.ts) always sent `null`, making a visible due date impossible. The [helper](../../frontend/particle-preview/lib/productivity/task-date.ts) validates local input and sends UTC; the planner still rejects caller-provided `remind_at` and forces null. This fixes manual date storage without activating an automation or claiming owner acceptance.

**Archived-note recovery gap:** the backend already returned archived notes and supported revision-checked restore, but the private frontend only requested active notes. The [planner](../../frontend/particle-preview/lib/productivity/operations.ts) now validates and forwards `archived=true`; the [workspace](../../frontend/particle-preview/components/productivity-workspace.tsx) offers Restore using the returned revision. A stale revision still fails rather than overwriting a newer edit. No live owner data was touched.

**Current halo allocation defect:** [SilverParticleHalo](../../frontend/particle-preview/components/silver-particle-halo.tsx) updated `adaptiveScaleRef` but its `resize()` ran only on element resize, leaving the WebGL backing store at high resolution after quality reduction. Calling the existing resize when the adaptive tier changes, and passing lightweight scale from the existing Efficiency setting, addresses the source defect. The [fixture](../../frontend/particle-preview/tests/halo-canvas-size.test.mjs) checks pixel dimensions and restoration; it does not prove physical frame quality or host-memory recovery.

**2026-12-09 resource stop and worker lifecycle:** the [isolated preflight](../../scripts/acceptance/i02_owner.py) returned `memory_pressure_not_normal` and `available_memory_below_admission_threshold` with zero model requests; this is a protected stop, not an inference crash. The synthetic [Kokoro worker test](../../backend/tests/test_neural_voice.py) initially failed because `_idle` stopped its process but continued waiting on a long timeout. Returning after `_stop` fixed the lingering timer; the rerun passed. This does not establish actual memory savings or voice quality. Do not infer an OOM cause from a worker exit signal.

**Current Focus/drag follow-up, 2026-12-09:** [submitMessage/toggleMicrophone](../../frontend/particle-preview/components/mosaic-dashboard.tsx) changed presentation to Chat; removing those changes and rendering the shared [FocusConversation](../../frontend/particle-preview/components/chat/focus-conversation.tsx) addresses the source defect. The earlier native orb drag control issued an asynchronous Tauri request. In the installed macOS Tao implementation, `drag_window` uses `NSApp.currentEvent`; if absent, it can return success without movement. The new [drag_control](../../src-tauri/src/assistant.rs) observes native position and uses bounded pointer movement after a threshold, with a separate grip. Native motion remains unverified until owner observation. Read-only warning-pressure samples of 5.83–6.01 GiB available explain why *cold* 7.50 GiB Qwen admission would fail then; they do not identify the owner's prior exact rejection stage or justify changing policy.

**Current, 2026-12-09:** owner reported orb drag failed. Source showed a small pointer-down custom-navigation grip and discarded native control errors; a distinct Tauri drag region and fixed-action failure diagnostic now replace that path. This is an implementation correction, not a verified physical fix. Recurring `resource_memory_budget` cannot yet be assigned to Qwen, Whisper or Kokoro from the owner's prior report: Qwen had a decision record, voice gates did not. [ResourceManager](../../backend/app/resources.py) now records voice-stage arithmetic. A 6.27 GiB read-only point sample would block the unchanged 7.50 GiB *cold* Qwen profile; it is not the owner's admission-time trace.

**2026-12-08 bounded-action development:** the first Next production build rejected exporting `POST = handle` because a test-only second `fetcher` parameter looked like route context. An explicit one-argument `POST(request)` wrapper fixed the build while retaining injected fetch in fixture tests. One Python test imported the real acceptance module outside its disposable patched environment and failed on a missing temporary root; the fixture now imports inside `patch.dict`. Neither failure was caused by resource admission or a device. [Next route](../../frontend/particle-preview/app/api/desktop/action/route.ts), [profile tests](../../scripts/acceptance/test_i11_native_real_backend.py).

**Conversation reuse fixture:** a strict Pydantic `UUID` field rejected the JSON string used by an existing Chat conversation with `is_instance_of`; the action schema now accepts only a UUID-shaped string and retrieves that canonical conversation. The regression test asserts the second action appends to the same history. [Backend action API](../../backend/app/api/desktop_actions.py), [test](../../backend/tests/test_desktop_actions.py).

**Cleanup follow-up evidence:** default SIGTERM could exit the supervisor before `finally`; its handler now runs owned-child cleanup (`025faaf`). The exact earlier occupied-port cause remains unobserved; never kill a process merely for owning the port. A first disposable HTTP smoke attempt failed because frontend readiness preceded backend readiness; waiting on backend health fixed that fixture race. The new sampler initially called `HostMonitor.sample` instead of `read`; that local harness error was corrected before measurement. An early browser click/wait timed out; refreshed DOM checks confirmed navigation and hit targets. None of these failures establishes a production memory or audio defect.

**Robotic voice regression, 2026-12-07:** the native debug [profile](../../scripts/acceptance/i11_native_real_backend.py) selected `macos`, and the [proxy](../../frontend/particle-preview/lib/voice/transport.ts) required/sent it. Restored Kokoro/Bella and rejected mismatched speech receipts at `8f71664`. A disposable native `HOME` would also hide the owner cache and isolate worker locks; the profile now supplies explicit cache and shared lock paths. Root cause is source verified; physical Bella outcome remains pending.

**Status drift found, 2026-12-07:** `docs/FEATURES.md` still described a Phase 2-only codebase, and `capabilityFor('chat')` says owner acceptance open despite bounded I02 closure. The first now links to the current [inventory](../integration/FEATURE_INVENTORY.md); the UI wording remains an explicit gap for a targeted slice. No audio root cause is claimed from the earlier silent owner run. [Gap record](../integration/INTEGRATION_GAPS.md).

**I11 recovery:** a restart removed `/private/tmp` worktree and Python venv, while GitHub still held `baea872`. Fetching that commit into a permanent worktree and recreating ignored dependencies restored the build. One supervisor test failed because it ran concurrently with Next's initial `.next/BUILD_ID` creation; rerunning after the build passed. The Rust launcher now uses the worktree's [validated venv](../../src-tauri/src/main.rs). [Owner commands](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 preparation:** a test database path under macOS `/var` compared unequal to its canonical `/private/var` parent. Comparing resolved parent directories while retaining exact leaf-name and symlink checks fixed disposable-path validation in [acceptance_settings](../../scripts/acceptance/i11_native_real_backend.py). The first HTTP smoke returned 403 because its synthetic request omitted the required `X-Mosaic-Client: i01` boundary header; adding that header verified the existing contract without changing security. [Evidence](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 unresolved:** a native `minimize()` probe reported success but `is_minimized()` and the page's native visibility flag remained false while WebGL draws continued. Do not treat a successful API return as measured suspension; use native state, draw and CPU evidence together. A startup-failure `WebviewUrl::App` view required a bundled static `frontendDist`; the [error page](../../src-tauri/error-pages/index.html) then rendered accessibly. [Evidence](../spikes/I11_SECURE_DESKTOP_INTEGRATION.md).

This is an evidence-backed troubleshooting record, not a list of imagined incidents.
Historical entries are supported by tagged project state, PR descriptions and named fixes.
Explanations marked reconstructed describe why code works, not a witnessed old failure.

## Earlier Ollama HTTP 500 — cause unknown (Phase 1)

**Historical fact:** v0.1.0 project state records an earlier HTTP 500 followed by successful
user-verified GPT-OSS inference. **Root cause and specific fix: unknown.** Do not claim
restarting, changing a model or changing a timeout solved it. Current
[OllamaClient._request](../../backend/app/models/ollama_client.py) classifies transport,
timeout, malformed response and inference failures without returning private payloads.

## Tool calls dropped across chunks (Phase 3)

**Historical fact:** `687feb0`/PR #2 changed collection so calls arriving before `done`
are retained. Looking only at the final chunk loses earlier structured data. The client
now accumulates content/calls and merges identified fragments/snapshots by index or ID.
Calls without either remain separate; arbitrary prose is never parsed into execution.
Read [_merge_tool_value](../../backend/app/models/ollama_client.py) and
`test_stream_preserves_tool_calls_across_chunks_without_duplicates` in
[test_ollama_client.py](../../backend/tests/test_ollama_client.py).

## macOS /tmp spelling rejected (Phase 3 platform limitation)

**Documented behavior:** `/tmp` often resolves to `/private/tmp`. Mixing an alias with
a canonical allowlisted root can fail. Use `pwd -P` in a deliberately authorized scratch
directory and use that canonical spelling consistently. Do not disable no-follow checks
or broaden allowed roots. This is a documented boundary, not a security test failure.
See [FileAccess](../../backend/app/tools/builtin/files.py).

## Private error/log data and reset races (Phase 4)

**Historical fact:** `0f5f961`/PR #3 hardened URL access/transport logs, validation input
echoes and integrity errors. Search terms in URLs and invalid bodies can contain private
content even when the response fails. Current
[main.py](../../backend/app/main.py) suppresses those logs and sanitizes responses.

The same fix serialized reset/delete/model mutation with inference and refreshed queued
context. Otherwise an in-flight or queued turn could use stale pre-reset history or write
after reset. Read the lock boundaries in [intelligence.py](../../backend/app/api/intelligence.py)
and `test_reset_waits_for_inflight_turn_and_queued_chat_reads_latest_context` in
[test_persistence.py](../../backend/tests/test_persistence.py). No private failing input
is preserved in this record.

## Cached snapshot incomplete, required assets present (Phase 6)

**Recorded experiment:** whole-repository offline snapshot resolution failed because the
cached snapshot lacked 66 other files. Required weights/config/selected voices existed.
[cached_model](../../backend/app/voice/neural.py) validates the needed local files instead
of downloading the rest. Missing required files still fail closed; offline checks are not
removed. The BF16 repository label also differed from F32 weight metadata; report actual
loaded dtypes rather than silently converting shared assets.

## Hindi long text and unstable chunk routing (Phase 6)

**User-reported upstream warnings:** long-text truncation/chunking, mixed phonemes and
word counts. Short bounded segmentation mitigates these; it cannot promise perfect
pronunciation. **Verified fix `fd37407`:** route a logical sentence once before bounded
splitting, so an English-only chunk inside Hindi does not flip voices. Read
[Segmenter.feed_segments](../../backend/app/voice/text.py) and
`test_chunks_of_one_mixed_sentence_keep_the_same_voice_language` in
[test_neural_voice.py](../../backend/tests/test_neural_voice.py).

## Cancellation races (Phase 6, recorded silent HTTP experiments)

Closing a response from another thread left a blocked HTTP receive until keepalive
expired. [VoiceSession._reply](../../scripts/voice.py) now shuts down its own active
transport socket before closing, drains queues and refuses a new turn while old threads
are still releasing. Follow-up silent probe: 0.050 s join, zero remaining voice threads,
subsequent chat succeeded. This did not measure physical playback interruption.

A cancel could also arrive before synthesis registered its task. The API now remembers
cancelled session UUIDs for 60 seconds, bounded to 512, rejecting late work with 409.
Regression: `test_cancellation_before_synthesis_registration_prevents_late_work` in
[test_neural_voice.py](../../backend/tests/test_neural_voice.py).

Worker close also handles an idle task cancelled before it starts via cancellation-safe
gathering. Mock lifecycle tests cover orderly cleanup. Do not kill unrelated processes as
a workaround for a stuck adapter.

## Existing test warning (current)

The suite emits a Starlette/httpx deprecation warning. Tests pass; this warning is not
a benchmark or a claimed regression fix. Dependency maintenance should be evaluated
separately, without unrelated upgrades during phase documentation work.


## Rejected admission looked like a crash (Phase 6 reliability)

**Verified source defect:** generic handling stopped the worker on any request exception.
A rejected memory admission is not a crashed process, and a queued waiter's timeout must
not kill another active request. Admission still rejects below the configured floor;
in-flight failure/cancellation still reaps the child; idle pressure release remains.
[VoiceDiagnosticError](../../backend/app/voice/diagnostics.py) supplies fixed categories,
stages and numeric exit/memory evidence. Status separates deliberate stop reasons from
observed exits. A signal alone is not proof of OOM. Two mixed batches passed, but the
owner's earlier intermittent stop remains unexplained.

## Hindi selection did not guarantee Hindi script (Phase 6 reliability)

hi already reached `-l hi`; Hinglish used auto and was corrected. The local Base artifact
matches published metadata/checksum. Forced hi still produced wrong scripts on known
synthetic samples. CPU/no-flash/greedy did not fix them. A neutral prompt was still invalid;
a beam-10 trial failed without a captured exit cause. No tuning/replacement was adopted.
[language_issue](../../backend/app/voice/language.py) and the CLI reject invalid transcripts
before chat. Preview lets users reject incorrect words even when the script passes. Never
transliterate an uncertain transcript and claim its meaning is verified. Current-language
response instructions and one tools-disabled tail rewrite handle a separate output problem
without repeating actions or writing another turn. See [actual trials](BENCHMARK_HISTORY.md).

## Playback happened but first-audio stayed null (Phase 6 reliability)

**Verified cause:** `dict.setdefault` preserved an existing key whose value was None.
[VoiceSession.emit](../../scripts/voice.py) now assigns the first playback-start value
when it is null. Dequeued/generated audio has separate clocks; failure before device start
keeps playback unknown. Software stream start is still not physical audible onset.

## Natural pauses ended capture (Phase 6 reliability)

**Owner-reported improvement:** 0.010 / 2.0 s settings now replace 0.015 / 0.8 s defaults.
Three 20 ms voiced frames activate recording with bounded pre-roll; tests preserve quiet
speech and a 1.2 s pause. Initial wait remains 10 s, total capture 30 s, trailing audio
sent to STT 200 ms. Energy VAD still confuses sustained noise with speech. More silence
tolerance increases endpoint latency; existing local overrides remain untouched.

## Same-clip Small selection and overlap trade-off (2026-11-28)

**Owner-reported controlled evidence:** Base on the 9.495 s Hindi recording was fast but
returned English and lost part of the question. Small was slower but retained Hindi and
intent, with phonetic spelling errors; practical English/Hindi/Hinglish integration worked.
The accepted response is to select the existing Small file, not transliterate guessed
Base output. Script gates/preview still cannot prove semantic accuracy.

Intermittent static, repeated speech and echo-like output occurred during overlapping
LLM generation/playback. Not observed in a subsequent tools-enabled test. The underlying
cause is unconfirmed; tools-on is a current stable-mode recommendation, not a permanent
repair. Phase 12 retains overlap, vocabulary/language/pronunciation, long-answer, incorrect-
transcript answer, latency/sustained-pressure and cancellation-UX optimization.

A standalone real-model test initially failed while the live backend held the correct
per-model lock. Existing-worker HTTP smoke passed; after graceful project-backend stop,
the original isolated test passed and the same configured localhost backend was restarted.
No lock was weakened. This separates test-environment ownership from a synthesis defect.


## Current follow-up findings

- **Verified test failure:** mutation matching intercepted a legitimate creator question.
  Prioritize an exact recognized identity intent before applying mutation refusal.
- **Verified fixture stall:** cancellation awaited a partial token that the new complete-
  sentence release gate correctly withheld. Use a complete safe sentence in the fixture;
  retain coverage of interruption after a real release. No privacy bypass to satisfy a test.
- **Code-review corrections:** malformed personal JSON now returns safe 422; a final-only
  fragment records first release time; speech character overflow fails explicitly instead
  of silently dropping segments, and sequence values reject booleans.
- **Unconfirmed acoustic cause:** old sentence-level stream reopening was a plausible
  contributor, so one stream/lease, IDs and prebuffering replace it. No physical rerun
  establishes that static, repetition or echo is solved. Keep Stable until acceptance.
- **Benchmark lesson:** initial 20 ms packet consumption created software starvation even
  where audio duration could cover synthesis. Repeat with normal-rate consumption and
  separate worker warm-up, retaining initial figures instead of discarding failed trials.

## Phase 7 observed errors and boundaries

- Migration test failure was an outdated schema-1 expectation, not lost personal data.
  Schema 2 applies within the existing transaction; restart/personal-data tests remain.
- Initial overlap selected whole paragraphs; long paragraphs could produce no overlap.
  Use complete trailing sentences within the overlap budget. A whitespace-only fixture
  mismatch was corrected without rewriting original content into speech-normalized text.
- First benchmark's answer phase aborted because framework route introspection found no
  direct path entry. Direct handler timing is now explicitly labeled, excluding transport.
- A 50 ms polling sleep inflated fast keyword requests. Timed task waiting removes the
  floor; earlier runs are retained with their conditions, not presented as a fair speedup.
- Real GPT-OSS omitted inline references in initial probes. Stronger instructions may help,
  but cannot guarantee compliance. Server metadata marks provided context versus model
  references and warns on omission. A later sample cited one real label; no universal claim.
- `needs_ocr` means blank pages require a fresh explicit OCR upload, not a successfully
  indexed partial document. Model/digest changes cause `reindex_required`, never mixed vectors.
- Secret/malformed/unauthorized files fail with safe categories; a failed replacement keeps
  the old ready revision. Interrupted jobs recover visibly on restart; no automatic retries.


## Phase 8 project intelligence — 2026-11-29, draft

Changed-index unique collection-name failure was diagnosed by the actual SQLite constraint, not hidden by claiming success. Unique generation names preserve transactional publication; regression tests cover refresh, rename/delete and old-index retention on failure/cancellation. Schema-2 expectations became schema 3. A sensitive test-root name was denied correctly; only the fixture name changed. Long-line chunk citations and nested-function classification were corrected in source review.

Git config/helper execution is a threat addressed by clean snapshot design and a marker-file regression, not a claim that a real user's machine was compromised. Dot-path repository validation, GitHub cache invalidation/next-page metadata, bounded response/backoff and known credential filtering are explicit checks. Missing/offline Git or GitHub fails visibly; no destructive recovery, secret logging, model download or disabled safety limit.

## Phase 9 plugin architecture

Controlled MCP failures cover mismatched versions, expired/replayed approvals, malformed frames, excessive frames, crashes and timeouts. Treat these as safe error categories. Missing local configuration can leave a persisted entry unavailable. Re-register changed reviewed configuration and grant new fingerprints. Music Automation permission denial maps to a safe category and requires an explicit owner decision.

## Phase 10 observed development failures

- SQLite startup reported `database is locked` with the initial database-inode
  scheduler lock on macOS. A separate protected companion file resolved it.
- Fixture recovery opened a transaction from inside another one. Reading fixture
  rows before that transaction fixed the error. The scoped knowledge fixture also
  initially assumed a nonexistent column and now uses the actual schema.
- Existing GitHub fixtures changed only an in-memory copy of a project. The new
  repository consistency check rejected it. The fixtures now set the repository
  through the owner API before reading. Responses from an in-flight old scope
  cannot repopulate the cache after config changes.
- Initial normal-tick pickup took about four seconds. A deadline-aware wake-up
  retained periodic clock checks while reducing due-time delay in the repeat trial.


## Pre-Phase-11 audit

Intermediate failures came from subprocess mocks using the old interface, a fixture name caught by the sensitive path filter, invocation path setup and a package helper name clash. The recorded fixes retained the intended behavioral checks.
See [the audit study guide](phases/SYSTEM_AUDIT.md).


## Phase 10.5 audit closure

The focused review identified that the first database-ownership draft called a POSIX-only API before its diagnostic. Persistent startup now reports its platform requirement explicitly.
See [the study guide](phases/PHASE_10_5_AUDIT_CLOSURE.md).

## Phase 10.7 current findings

**Verified:** an interrupted ASGI send needed explicit async-generator
closure to release its model stream and lock. A denied action needed to break
both nested loops. Keyword retrieval unnecessarily waited for model inference.
An incomplete Markdown pair could leave asterisks for speech. Combined public
identity and non-ASCII citation brackets missed exact patterns.

**Unconfirmed:** the original CLI's long connection and audible Hindi static
root causes. Small-model synthetic Hinglish recognition lost English terms;
no safe decoder change was supported by the short comparison.

## Phase 10.8 live verification

**Harness observations:** an initial ordinary-knowledge probe used a managed project collection and correctly received 403. Another RAG probe used the deliberately empty isolation collection and returned insufficient evidence. Correcting the test collection returned three populated sources. An immediate post-disconnect guest 429 later cleared without restart; do not treat the first busy response alone as a persistent lock leak. No implementation fix was made during Phase 10.8.

## UAT-10 native microphone recovery

The verified failure is persistent native microphone shutdown, not a confirmed Whisper or inference failure. Ctrl+C cannot always unwind a CFFI/CoreAudio mutex wait. Supervision now sends cancellation, then bounded SIGTERM/SIGKILL only to its child. A result sent before worker exit is rejected if exit stalls. Do not claim the underlying driver is repaired or that playback has the same protection.

See [the 20-topic guide](phases/UAT_10_CAPTURE_RECOVERY.md). Physical owner acceptance remains pending.

## Phase 10.9 reliability

Confirmed: enabled Music was still hidden from model schemas; bracketed `/voice` could reach chat; confirmation time and sequential first-answer callbacks were missing. The exact old quiet Music failure remains unknown. A benchmark constructor mistake was corrected before measurements. Whole Music tags now stop before chat, but mixed speech/music is not separated.

## Phase 10.9.1 RAG compatibility

rag_model_context_unverified was caused by reading /api/tags for absent context length. reindex_required became 422 because project exception wrapping dropped its 409. Both source causes now have deterministic tests. Unknown error bodies are never printed.

See [the evidence report](../audit/PHASE_10_9_1_RAG_REMEDIATION.md). No release or Phase 11 completion claimed.

## Phase 10.9.1 targeted live follow-up — 2026-12-04

**Current verification:** disposable PID 78419 serves `3a6852c`, with new
compatibility metadata. Twelve scoped checks passed, including both projects'
semantic/hybrid isolation and a below-23-percent RAG answer genuinely citing
research.pdf page 1 in ordinary and streamed chat. Original PDF evidence and
unchanged index/source snapshots were checked. Ordinary/stream times were
60.951/11.975 s; these are individual software observations, not a controlled
performance comparison or physical onset.

**Separate failure:** a single disposable cached OCR diagnostic passed tags/show
and failed at OCR chat after 28.178 s with knowledge_model_unavailable. The
previous HTTP 504 is not erased. Precise upstream cause is unconfirmed. No
new model, timeout increase, backend restart or broad acceptance repeat was
performed. Study [the report](../audit/PHASE_10_9_1_RAG_REMEDIATION.md) and
content-free JSON evidence to distinguish model metadata, execution and
citation entailment. Physical release gates and Phase 11 NO-GO remain.

## CI fixture correction after targeted verification

GitHub run 47313273479 at `9f16a34` failed two Calculator receipt fixtures
(538 passed, two failed). Execution was mocked but application availability
still depended on the host: Linux correctly denied absent Calculator before
approval. The two success-path fixtures now explicitly mock availability for
Calculator only while retaining real permission evaluation and fresh approval.
No production policy or application code changed. Focused tool regression:
17 passed. The prior local full suite remains 540 passed/two optional skips;
new Linux CI must independently verify this fixture correction. OCR remains
open and physical release gates remain unchanged.

## Phase 10.9.2 — targeted OCR investigation, 2026-12-04

**Confirmed current failure:** runner `check_tensor_dims`, expected 1536 × 1536,
actual 2048 × 1536. Ollama HTTP 500 becomes safe `knowledge_model_unavailable`
503. The artifact uses 16 heads × 128 values = 2048; its runner expects the
1536 embedding width instead. No application workaround was applied. A compatible
upstream runtime/artifact remains pending owner review. Earlier 504/28.178 s
errors lack raw upstream evidence and are not retroactively attributed.

Source files, commands, measurements, limitations and owner exit criteria: [evidence report](../audit/PHASE_10_9_2_OCR_INVESTIGATION.md). Phase 11 remains NO-GO.

## Phase 10.9.3 — Stage 1 compatibility research

Current split glm4 incompatibility remains open. A pinned official native glmocr artifact is a credible first correction candidate for the existing runtime. Old native manifest lookup by digest returned 404, while official weight HEAD and retained config succeeded. No successful solution is claimed before load, exact recognition and end-to-end citation gates.

[Research, source links and approval gates](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 2 — verified isolated candidate

**Confirmed harness error:** immediately after a passing GPT request, the
model still appeared in ps despite keep_alive=0. An assertion aborted before
Nomic. A later read-only check showed automatic unload; no forced recovery or
restart was needed. Only the missing Nomic test resumed. OCR cold/warm passed;
the earlier application default incompatibility persists until an approved
selector integration. Do not confuse that harness error with candidate failure.

[Source, full metrics, harness evidence and integration options](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 3 — configurable integration verified

**New harness mistake, corrected:** startup-wiring tests originally used the
environment's default database path. A new schema-only default DB/lock was
created, with no personal/domain rows and no pre-existing DB modified. The run
was stopped after 97 passes, artifact ownership/creation and empty domain data
were verified, and only that new DB/lock were removed. TestClient now forces
:memory: with background features disabled. The corrected full run passed.
A root-relative Python command was once attempted from backend and failed
before cleanup; the corrected directory context succeeded. No OCR implementation
failure occurred during the targeted live trial.

[Implementation/source links, full evidence and physical handoff](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## 2026-12-04 — physical Test 1 HTTP and terminal boundary follow-up

**Confirmed UAT-15:** 422 `reasoning_mode_unsupported` was hidden as HTTPStatusError.
Ollama 0.24 omits the newer thinking.values field even for native GPT-OSS with
thinking capability. Add a narrow metadata compatibility path and preserve numeric
status/allowlisted category in the CLI; do not blame RAM or Kokoro or retry actions.
**Confirmed UAT-16:** input() split a pasted three-line diagnostic before validation;
whole-string tests missed this. Real PTY assembly rejects the whole paste, including
confirmation prompts. Import-only readline did not fix it. The initial PTY flag
comparison failure was a test-harness macOS PENDIN mismatch, not evidence of audio
failure. Both application fixes still require appropriate owner acceptance.

[Focused investigation and evidence](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md). Phase 11 remains NO-GO; PR #10 draft.

## 2026-12-04 — targeted voice deployment verification

**UAT-15 deployed/live verified:** PID 21700 accepted explicit low and completed
actual generation/Kokoro synthesis. The old 422 cause was the metadata parser,
not an established RAM or neural-worker failure. Separate deliberate 401 and
invalid-enum 422 requests now produced safe typed CLI errors. Physical acceptance
still matters; valid PCM bytes cannot prove that sound reached a listener.

[Evidence, source functions and limits](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-supervised-targeted-live-verification). PR #10 draft, Phase 11 NO-GO.

## 2026-12-04 — owner physical English functional PASS

**Owner-verified English path:** the previously failing post-transcription path
now completed natural English speech and returned idle on PID 21700. UAT-15 has
English physical-path evidence. Broader recognition/acoustics/cancellation gates
remain. A populated time_to_first_audio_seconds is a software event timestamp,
not an independent measure of sound reaching a listener; retain that evidence
limit and defer latency optimization rather than reopening unrelated OCR work.

[Owner evidence and provenance](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-confirmed-physical-english-test-1). PR #10 draft; Phase 11 NO-GO.

## 2026-12-04 — Hindi accuracy OPEN and paste display observation

**UAT-07 OPEN:** the Hindi synthetic reference was not accurately transcribed.
Owner confirmation and a correct Hindi reply do not resolve it. Exact acoustic or
model-decoding cause is not established without the discarded input audio.
**OBS-03 OPEN:** ^[[200~/^[[201~ markers appear visibly during pasted /voice-status.
A fake-client PTY confirmed the display but one correct command/zero chat dispatches.
Canonical echo occurs before normalization. No display fix was implemented; retain
whole-paste/approval/cancellation protections in any later scoped correction.

[Owner evidence, local inspection, primary sources and limits](../audit/PHYSICAL_HINDI_STT_OBSERVATION.md). PR #10 draft; Phase 11 NO-GO.

## 2026-12-04 — separate Hinglish failures and repair uncertainty

**UAT-06 remains OPEN in both Hinglish attempts.** Owner acceptance and model
comprehension do not repair inaccurate acronyms/spelling. Attempt 1 idle is verified,
attempt 2 recovery is not. Hinglish→hi may affect English-term preservation but
is not a confirmed root cause; response selection remains hinglish. A CLI warning
announces recovery entry, not final success. Current script predicates accept
Hindi-only text and do not certify technical vocabulary or brevity. Consolidate
UAT-02 consistency and UAT-05 voice-brevity concerns before fixes; do not repeat
or infer a completed second attempt. No model/configuration/service changes.

[Owner provenance, source functions and limits](../audit/PHYSICAL_HINGLISH_ATTEMPTS.md). Findings only; PR #10 draft, Phase 11 NO-GO.


## Resource deferral is not proof of a crashed model

**Current implementation:** `resource_memory_pressure`, budget/CPU/storage and
telemetry/residency-unavailable categories deny/defer without raw upstream errors.
Unknown measurements are not interpreted as healthy. Explicit retry follows
recovery; no automatic alternate model, download or sensitive-action retry.
Native sysctl flags are 1/2/4 (verified in XNU), not sequential enum values.
No new live OOM claim or language fix. [Tests/limitations](phases/MVP_RESOURCE_FOUNDATION.md).


## Confirmed fresh-install native telemetry incompatibility

CI resolved FastAPI 0.165.1 + opentelemetry-api 1.46.0; request dispatch raised
`TypeError: get_logger() takes 1 positional argument` inside FastAPI before MOSAIC
handlers. Existing local 0.165.0 / 1.45.2 had passed. Simulating the new logger
signature and a configured ambient provider reproduced the failure before fixing.
Explicit native telemetry disablement prevents that path and ambient request
instrumentation/export; 76 focused checks then pass. No package pin/downgrade or
install. [CI failure evidence](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/actions/runs/47405260315).
[Primary call site](https://github.com/fastapi/fastapi/blob/0.165.1/fastapi/telemetry/_asgi.py).


## Expected admission rejection and transcript completeness limit

Both chat loads were blocked at unchanged cold budgets, not by an Ollama failure.
The 7/16 GiB estimates include weights/KV/runtime but aren't calibrated component
measurements. In-flight reservations can conservatively overlap memory already
allocated; no unsafe subtraction was introduced. Repeated synthetic speech was
collapsed by STT; no decoder cause is asserted. Capture preserves returned words,
reports coverage/review hints and never invents missing speech. Wrong harness URL,
reused fixture name, oversized neural request and one mistyped test path were
corrected without changing application limits. [Recorded trials](../MVP_RESOURCE_ENGLISH_CAPTURE.md).


## Capture completeness and bounded failure paths

Focused synthetic Small evidence confirms repetition loss in raw provider output:
seven identical sentences became one in a long request; smaller requests counted
eight, so exact completeness is still unresolved. Do not blame application dedupe
or claim an accuracy fix. Sparse/uncertain-overlap warnings are review hints only.
Queue saturation, admission denial, invalid IPC and failed release stop safely;
partial raw checkpoints remain. Test-fixture cleanup/short-startup timing mistakes
were fixed without weakening native deadlines. [Evidence](../CAPTURE_CORE.md).


## Lifecycle success does not resolve recognition uncertainty

Owner reported missing opening/term/unit substitutions despite successful recording.
Private journal confirms coarse one-segment-per-chunk timing; that cannot identify
which repeated words lie inside .5 s overlap. Keep them. Whole annotations are
separately accounted for, not silently treated as recognized speech. Guarded local
formatting deferred at memory budget; preserve all deterministic artifacts and raw
source. Reject proposed number/negation/term loss or collapsed repeats.
[Scoped evidence](../audit/CAPTURE_FIRST_PHYSICAL.md).

## Personal library tests — confirmed setup failures, resolved

Schema-6 upgrade invalidated old schema-5 assertions; one synthetic schema-1 DB
omitted subjects that actual schema 1 includes. Corrected fixture/assertions and
verified legacy backfill/FKs. Two reminder tests used a token differing from their
reused inbox helper; fixture alignment fixed them without relaxing auth. Existing
TestClient deprecation remains. [Tests](../../backend/tests/test_personal_productivity.py).
Semantic resource rejection and disabled-scheduler denial are deliberate deferrals,
not reasons to force-load a model or activate an unapproved reminder.

A final negative-path probe confirmed a rejected AI task could be marked complete
without prior approval. Guard completion by AI origin plus missing approval, not
only the `proposed` state; the rejected-state regression now covers this path. No
reminder was executed by the failed synthetic probe.

## Contract extraction and inbox docs — confirmed findings, corrected

A direct `app.routes` APIRoute-only inventory initially returned no operations in
this installed FastAPI: included routers are deferred. The exporter traverses
original_router and fails visibly if unexpected inherited prefixes/dependencies
need review. Generated path inventory is checked against OpenAPI. Prior library
guide referenced `/automations/inbox`; actual route is `/notifications`, corrected
without adding a duplicate endpoint. OpenAPI SSE/raw body/422/untyped gaps remain
explicitly documented, not silently redefined. No production application defect
or runtime failure is inferred from these documentation issues.

## Confirmed cancellation scope and idle defects

Queued voice waits were outside _connected, CLI transcription lacked a matching
request tag, and run-finally ignored still-live transport threads. Pre-fix tests
failed; register before waiting, tag/control-cancel on interrupt and retain error
until cleanup. [Regressions](../../backend/tests/test_lifecycle_cancellation.py).

## I01 integration foundation (2026-12-05)

See the [20-topic source-linked I01 guide](phases/I01_INTEGRATION_FOUNDATION.md) and [integration evidence/security boundary](../integration/I01_FOUNDATION.md). Backend base e5b71a7, frontend 6e2db1e; only health/auth/runtime/discovery/resources are connected. No Phase 11 acceptance, merge or release is claimed.

## I02 local text chat (2026-12-05)

[Source-linked 20-topic guide](phases/I02_CHAT.md), [I02 evidence](../integration/I02_CHAT.md) and [resource admission investigation](../integration/I02_RESOURCE_ADMISSION.md). `resource_memory_budget` correctly stopped cold Qwen admission; the frontend now explains the condition and avoids presenting unavailable denial-time bytes as measured facts.


## 2026-12-05 — isolated model calibration preparation

**Verified preflight setup failure:** the first runner tried fixed port 18082 and received
macOS `EADDRINUSE`. It did not stop or contact the existing listener. The runner was
changed to select available loopback ports, then the one-minute read-only preflight passed.

**Verified test collection failure:** Python 3.13 evaluated annotations in class scope
where methods named `list` shadowed the builtin type in
[`automation/store.py`](../../backend/app/automation/store.py) and
[`conversations.py`](../../backend/app/conversations.py). Adding deferred annotations
resolved collection without changing application behavior. The first retry then passed
focused tests; the final test run is recorded in the calibration report. No model inference
was involved in either failure.

**Pending:** model allocation, cancellation during a real load, and generation performance
have not been measured. Do not infer them from the passing memory preflight.


## 2026-12-06 — owner private-chat unlock rejection

**Owner-reported error:** the lightweight-model frontend acceptance showed
`unlock_rejected`. Source tracing proves this is returned by the unlock POST when chat is
enabled but no grant is issued, before any conversation submission. The unlock endpoint
does not contact the backend. A later grant failure would return `chat_locked`; a bad
frontend origin returns `forbidden`; a backend credential mismatch returns `unauthorized`.

The generic unlock rejection intentionally collapses missing/invalid/overlong code,
exact-passphrase mismatch, the five-per-minute limit and a full grant registry. The owner
diagnostic contains no credential and cannot separate those internal causes. A new
disposable fixture verified environment propagation, paired frontend/backend operation,
locked state after refresh, successful grant, explicit revocation denial and no credential
logging; the frontend session unit test separately covers expiry denial. The first fixture
run aborted on occupied fixed port(s); it stopped before starting children or touching the
listener. Switching the test helper to free loopback ports let it pass. During this
follow-up, one rerun used the host system Python, which lacked the declared `uvicorn`
dependency and stopped at backend readiness; rerunning with the existing backend Python
environment passed. Neither failed run contacted or changed an unrelated listener.

The UI now tells the owner to unlock private chat again for expired/revoked grants and gives
separate origin/backend pairing guidance. No safety budget, token, expiry, authentication
boundary, or retry behavior was weakened. The 128-token/58.271-token-per-second model report
is tracked separately; content visibility is unverified because the calibration helper
discards token payloads by design.

## I02 blank assistant turn — 2026-12-06

Owner-observed: 128/128 generated tokens, no visible content timestamp, and a later completed frontend turn with blank assistant text. Source found omitted `think` on the isolated request, a parser that intentionally hides `message.thinking`, and backend completion that persisted an empty answer. The captured metrics do not prove the hidden-reasoning length. The isolated profile now sends `think: false`; empty, reasoning-only and output-limit-without-content streams become errors with content-free counters and no persisted blank turn. Frontend input remains available for an explicit retry and canonical history is reloaded.

## I02 admission numbers unavailable to frontend — 2026-12-06

The prior UI showed only a periodically refreshed host sample and “Memory required: Not reported by backend.” The admission path sampled memory later and did not export its decision, so the owner’s 8.22 and 7.22 GiB readings could not be reconciled. Added a versioned, sanitized last-decision snapshot and a separate current assessment; the UI labels their timestamps and shows required/available/shortfall values. The historical 1.00 GiB change remains unattributed. [Source and arithmetic](../integration/I02_RESOURCE_RELIABILITY.md).

The first synthetic long calibration prompt exceeded the test's 2500-token margin at
2577 estimated tokens. It was shortened before any model request. The test now checks
all three fixed profiles against the context bound.

The first HTTP contract fixture assertion looked for the backend's
`admission_diagnostics` key inside the frontend's projected snapshot. The frontend
intentionally names its decoded field `admission`; the assertion was corrected and
rerun. This was a fixture expectation error, with no owner request or model load.

Code review found that the first decision-record patch passed `context_window` to the
nonstream Ollama client but missed `OllamaClient.stream_chat`, which the I02 path uses.
The streaming call now carries context into `ResourceManager.model`; the resident-only
warm guard also prevents a residency race from becoming a cold load.

Owner-reported I02 `resource_memory_budget` at 7.13 versus 7.50 GiB was a correct protective rejection. The later read-only baseline also blocked. A synthetic 2048-context/long-prompt combination is rejected before service startup; use an eligible bounded prompt, not a raised output limit. See [campaign](../integration/I02_CALIBRATION_CAMPAIGN.md).

I03 fixture correction: Node strip-only TypeScript rejected a parameter-property constructor; explicit class fields resolved it. This is a test-runtime syntax limitation, not evidence about audio devices. See [session.ts](../../frontend/particle-preview/lib/voice/session.ts).

The first I03 Next.js build could not resolve `next/package.json` through a worktree-external `node_modules` symlink. A local APFS copy-on-write dependency copy inside the isolated worktree resolved the build; no package or source dependency changed.

I03 lifecycle risk: marking Speaking when answer text or synthesis completes misstates actual audio output. The session now waits for `playback.play(..., onStarted)`; deterministic tests reject a late start after cancellation and a completion without playback start. No real device defect is claimed.

I04 source inspection found no HTTP start/pause/resume/stop/cancel routes. This is an integration gap, not a failed API call; the typed `CaptureSessionPort` and route matrix keep future transport work explicit. No route was invented or enabled.

I05 first Node fixture run could not resolve a TypeScript import without `.ts`; explicit extensions fixed the isolated test runtime. The first production build rejected a route handler with an injectable second argument as Next route context; a one-argument wrapper kept test injection inside the transport. Both were code-shape errors, not backend or owner-data failures.

During personal alpha integration, I03/I04/I05 cherry-picks conflicted in independently appended learning/release text. Both histories were retained; the I05 dashboard conflict combined UI draft restore, Voice fixture state and Productivity routing. System Python lacked pytest, so the existing project venv was used. A node_modules symlink outside the worktree caused a Next workspace-root error; an ignored local copy resolved it. No owner operation failed or needed a safety-policy change. [Chronology](../integration/PERSONAL_ALPHA_CANDIDATE.md).

I11 native spike: Tauri `generate_context!` first failed because its required
`icons/icon.png` was absent; copying the existing public MOSAIC icon fixed the
build. The first origin unit test used an invalid URL with text in the port;
correcting it to a valid lookalike host made the intended denial test run.
Early native capture attempts failed before the WebView window was ready;
later CUA captures succeeded. Terminal `screencapture` could not export the
window, so no repository PNG is claimed. Minimized WebKit CPU remains an
unresolved performance finding, not an inferred OOM or renderer crash.
[Evidence](../spikes/I11_PERSONAL_ALPHA_NATIVE.md).
# I11 native follow-up errors — 2026-12-06

- The original short minimized WebContent CPU snapshots remain unexplained.
  A background `minimize()` call later left the window visible, so it was
  discarded as evidence. One actual hide suspended rendering; repeat true
  minimize/restore remains pending.
- Replacing `texImage2D` with `texSubImage2D` did not improve native combined
  face cadence and was reverted. Mask removal raised cadence but broke the
  approved occlusion; the retained change adjusts only settled cadence.
- A trial `about:blank` startup view rendered blank. A `data:` view required
  extra WebView support and was removed after capture trouble. Failed debug
  service startup now exits with a sanitized terminal reason before WebView
  creation. A production failure view remains pending.

See [measurements and provenance](../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md).

## I03 synthetic launcher argument issue — 2026-12-07

**Current verification:** The updated launcher test initially passed unittest's arguments to `argparse`, producing `unrecognized arguments`. `main` now receives explicit arguments and only the script entry point reads `sys.argv`. This was a test-invocation defect, not evidence of a native microphone failure. See [launcher](../../scripts/acceptance/i11_native_owner_launch.py) and [fixture](../../scripts/acceptance/test_i11_native_owner_launch.py). Physical voice errors remain unmeasured.

## I03 silent native playback — cause pending

**User-reported:** Voice answer appeared but no sound was heard; the UI read `Ready · Stopped`. The earlier client discarded `play()` rejection details. [New categories](../../frontend/particle-preview/lib/voice/audio-diagnostics.ts) distinguish blocked user activation, unsupported media, decoding, cancellation and output errors. A direct-click retry handles a confirmed `NotAllowedError`; the owner must provide new stage evidence before assigning the historical root cause.
## Unreleased diagnosed defect: Tauri/WKWebView reparenting enlarged the new orb host from 660×740 to 2880×1800 physical pixels. [`Presentation::control`](../../src-tauri/src/assistant.rs) now remembers the target size before moving the WebView, then restores both host and view bounds. The follow-up fixture reported 330×370 CSS pixels. The failed first probe and corrected result are recorded; native visual quality is still unverified. A separate callback bug passed a React click event as the optional automatic-mode argument; [LiveVoicePanel](../../frontend/particle-preview/components/voice/live-panel.tsx) now calls `start()` explicitly.


## Personal persistence correction — 2026-12-11

An empty collection can result from a temporary launch profile even when the SQLite implementation persists correctly. Another cause is a Chat answer never written as a Note. Found zero note rows in the four inspected original databases; no claim of restoring nonexistent Note records. See [recovery procedure](../integration/I11_PERSONAL_DATA_RECOVERY.md), [source](../../scripts/native/recovery.py) and [focused fixtures](../../scripts/native/test_personal_recovery.py). Base revision: `9c0208a`; no owner import or native launch performed.


## Latency checkpoint A/B — 2026-12-11

[Chat controller](../../frontend/particle-preview/components/chat/state.tsx) now delivers the persisted completion before epoch-guarded background history refresh; [compatibility](../../frontend/particle-preview/lib/chat/compatibility.ts) validates service instance/revision before reusing schema checks. [Notes regression](../../backend/tests/test_latency_integration.py) verifies durable retry identity and backend restart readback; no physical latency measurement or owner record was used. Base `4c5edb8`; no main merge/tag. See [project state](../PROJECT_STATE.md).


**Sentence/scheduling continuation — 2026-12-11:** Speech state follows playback, queued audio is cancelled, and a denied concurrent synthesis can wait for completed generation. Note readback failure remains uncertain rather than falsely saved. Never infer acoustic success from a playing event. Sources: [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts), [scheduler](../../backend/app/models/scheduling.py), [fixtures](../../frontend/particle-preview/tests/sentence-voice.test.mjs), [owner procedure](../integration/I03_VOICE_PREPARATION.md). Base `72f3633`; no main merge/tag.


**Native owner-session preparation — 2026-12-11:** The Rust clean environment omitted MOSAIC_NATIVE_ALLOWED_APPLICATIONS even when the launcher supplied it. Forward the bounded value and retain canonical Python allowlist validation/one-time ToolExecutor approval. Sources: [launcher](../../scripts/acceptance/i11_native_owner_launch.py), [native supervisor](../../src-tauri/src/main.rs), [timing boundary](../../frontend/particle-preview/lib/voice/timing-transport.ts), [fixture](../../frontend/particle-preview/tests/voice-timing-transport.test.mjs). Base `9b14bc5`; one launch is approved but not yet used; no physical acceptance or main merge/tag.


## N00 audit — 2026-12-15

Source finding: browser LongDictation keeps unsaved text in memory, lacks Capture overlap/journaling, and receives no backend segment timings through the native proxy. A durable integration is proposed, not implemented. Historical opening omission remains causally unresolved.

See [N00 report](../audit/N00_NOTES_SPEECH_ARCHITECTURE.md) and [learning guide](phases/N00_NOTES_SPEECH.md).


## N01 recovery-first — 2026-12-15

Regenerating the contract uncovered an older test omitting the existing queue SSE event; its expectation now matches the already-implemented event. Recovery rejects source-digest changes, missing approval and conflicting repeated imports; no silent retry.

[Implementation](../integration/N01_CAPTURE_NOTES.md) · [source guide](phases/N01_CAPTURE_NOTES.md).


## N01B — live Capture ownership

A terminal Cancelled state can precede finished worker/journal cleanup. The lease remains held until confirmed handoff. New tests initially asserted too early; they now wait for review_ready. Browser cleanup loss has no automatic reset and remains an explicit availability limit.

[Implementation and boundaries](../integration/N01B_LIVE_CAPTURE.md) · [learning guide](phases/N01B_LIVE_CAPTURE.md).


## Independent product controls — 2026-12-16

Duplicate shortcut error handling initially shadowed KnowledgeError; corrected. The schema-5 synthetic downgrade fixture initially retained new schema-7 tables; it now constructs a real older shape. A changed/deleted shortcut invalidates pending approvals and clears the frontend pending state rather than trapping the UI.

[Implementation/owner gates](../integration/INDEPENDENT_PRODUCT_CONTROLS.md) · [source guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md).

- 2026-12-16 · [Personal alpha recovery](phases/INDEPENDENT_PRODUCT_CONTROLS.md#personal-alpha-recovery) — A local server answered while the WebView rejected its initial navigation. Limit the bootstrap exception to one bundled page, wait for it to finish, then provision the cookie and navigate.


- PA-REPAIR-01 · The orb Stop button was disabled by the Chat busy flag. Transcription transport also hardcoded English. [Repair evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01).


- Dedicated Shortcuts · Read composition state from the native event and preserve physical key codes when Option changes characters. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts).


- PA-REPAIR-02 · Corrected runtime discovery gating on canonical model selection. Exact multilingual aliases handle the reported Hindi battery question. [Phase evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02).


- Persistent native wake · Minimizing the base WebView disarmed the listener. Separating detection and presentation removes this lifecycle coupling. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-native-wake).


- Wake routing and idle capture · The prior router missed “What is the RAM status?” and fell through to inference. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#wake-command-routing-and-idle-capture).


## Master microphone shutdown

When release is unconfirmed, inspect [the browser ended-track receipt](../../frontend/particle-preview/lib/voice/microphone.ts) and the [backend ownership check](../../backend/app/voice/native_wake.py). Cleanup can be retried only with proof about the original streams.


## macOS microphone coexistence

If Siri works only with MOSAIC wake off, select the on-demand mode. If a route change interrupts an active WebView recording, start Listen again after the shared input is available.


## PA-REPAIR-03

A transcript can omit words even with continuous captured-frame coverage. Compare an explicitly retained clip with the Raw tab before diagnosing audio loss. An authorized screen recorder can behave differently from a screenshot tool on newer macOS.


## PA-STABILIZATION-01

If master-off is still awaiting release, keep the microphone disabled and check the verified cleanup state. A lease is released only after device and worker cleanup evidence. If the global key is unavailable, use the focused chord or tray Listen.

## PA-STABILIZATION-02

An in-flight wake claim could return after Stop. Invalidate its generation before cleanup and suppress any obsolete result. The owner-reported grey recording remains unverified. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-02).

## PA-STABILIZATION-03

The previous blue opaque reading surfaces obscured particles and the ambient layer used strong blackout dimming. The revised workspace shell keeps dense glass confined to reading areas. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-03).

## Obsidian Cobalt

The floating controls wrapper had an almost opaque CSS background above a transparent native window. Move surface paint to individual controls and verify against a bright wallpaper. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#obsidian-cobalt).

## Autonomous desktop engineering checkpoint

Native screenshot capture failed at host authorization. The file-backed lecture reached the final frame and reproduced a Whisper homophone on the final clip. A narrow vocabulary hint corrected the same clip. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#autonomous-desktop-engineering-checkpoint).
