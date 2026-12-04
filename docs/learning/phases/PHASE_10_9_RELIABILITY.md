# Phase 10.9: voice and tool reliability

This is unreleased work after `b62578b`. The owner observations are evidence
from individual physical samples. Software tests and synthetic local-model
trials have narrower scope. Phase 11 remains NO-GO. Read the
[engineering report](../../audit/PHASE_10_9_RELIABILITY_REPORT.md) alongside this guide.

## 1. Problem

Direct Music controls worked, but a voice resume request failed without an
approval. A compound Calculator request promised action without invoking a
tool. Background music, paste handling, language representation and several
timing clocks also needed investigation.

## 2. Why it matters

An assistant must accurately separate an intention, a permission request,
a submitted operation and a physically confirmed result. A fluent promise
does not prove any application opened or played audio.

## 3. Prerequisites

Study tool schemas, validation, authentication versus authorization, SSE,
single-use approvals, idempotence, VAD, STT/TTS, buffering and monotonic clocks.
The earlier voice, plugins and native-capture guides provide the foundations.

## 4. Technologies

Existing Python/FastAPI/Pydantic, Ollama GPT-OSS, Whisper Small, Kokoro,
sounddevice/PortAudio, SQLite, pytest and fixed local AppleScript commands.
No package, model, cloud API or frontend was added.

## 5. Selection rationale

Reuse the installed local stack so measurements apply to the owner's machine
and private data stays local. Use deterministic mocks for physical actions
and real cached models only for synthetic selection, generation and OCR.

## 6. Alternatives and trade-offs

An uncertain toggle can invert playback unexpectedly. Explicit play and pause
request a target operation and still require approval. Guessing alternate tool
names or replaying a failed action risks unintended effects, so failures are
terminal. Headphones reduce speaker leakage; VAD alone does not separate music.
AEC/native playback isolation require additional measured work before adoption.

## 7. Architecture and data flow

[MosaicCLI](../../../scripts/chat.py) sends a voice turn to
[stream_chat](../../../backend/app/api/intelligence.py). Enabled plugin tools
become structured schemas. The model proposes a call, but
[ToolExecutor.invoke](../../../backend/app/tools/executor.py) validates it and
requires a fresh approval before dispatch. Safe receipts/failures flow back as
SSE. Speech eligibility still waits for completed orchestration on tool turns.

## 8. Algorithms and concepts

An idempotent request targets the same operation when repeated; it does not
justify automatic retries after uncertain external effects. Exact approval
bindings prevent changing arguments or plugin generation after consent. Energy
VAD uses RMS and thresholds, which cannot establish whether a sound is speech.
Benchmark medians/ranges summarize a small sample without claiming percentiles.

## 9. Implementation chronology

A recorded owner samples. B reproduced hidden Music schemas and added explicit
approved operations, terminal failures, partial receipts and nonexecution notices.
C blocked whole non-speech transcript annotations. D separated timing clocks
and measured synthetic software stages. E reproduced bracketed paste dispatch.
F refined response vocabulary without rewriting transcripts. G reviewed native
playback risk. H added inert-indexing and condition-restart tests.

## 10. Important files and symbols

Read [MusicTool](../../../backend/app/plugins/tools.py),
[NATIVE](../../../backend/app/plugins/manager.py),
[action_requested and notices](../../../backend/app/tools/outcomes.py),
[stream_chat](../../../backend/app/api/intelligence.py),
[normalize_cli_line](../../../scripts/chat.py),
[language_issue and voice_instruction](../../../backend/app/voice/language.py),
[InferenceMetrics](../../../backend/app/models/metrics.py) and
[VoiceSession.once/_reply](../../../scripts/voice.py).

## 11. Component communication

The CLI/backend uses authenticated loopback HTTP and SSE. The model sees only
advertised tool schemas. Music dispatch uses a fixed `/usr/bin/osascript`
argument list under ToolExecutor, never arbitrary model code. Capture remains
a private supervised child process. A callback reporting success describes
only the confirmed submission/protocol outcome, not visual or audible proof.

## 12. Commands and purpose

From repository root, run `backend/.venv/bin/python -m pytest -c
backend/pyproject.toml -q`. Opt-in cached integrations use
`MOSAIC_TEST_NEURAL=1 MOSAIC_TEST_RAG=1` before that command and `-m integration`.
`backend/.venv/bin/python scripts/benchmark_reliability.py --tts --repeats 3`
measures synthetic local stages with no hardware/tool dispatch or model unload.
Owner-only commands are in the [checklist](../../audit/OWNER_FINAL_CHECKLIST.md).

## 13. Errors, causes and solutions

**Confirmed:** Music was hidden from model exposure even when enabled.
Bracketed-paste-wrapped `/voice` reached chat. Sequential first-answer timing
and human confirmation timing were missing. **Unconfirmed:** the exact old
Music call's failure category. A first benchmark script failed on a missing
policy constructor argument and was fixed before recording measurements.
Negative fixture selections in earlier phases remain documented separately.

## 14. Performance experiments

Three identical low-reasoning resident GPT-OSS prompts had raw content median
0.856 s, first released sentence 2.489 s and total 3.434 s. Three fresh Kokoro
workers had initialization median 0.542 s, cold pipeline 2.868 s and immediate
warm synthesis 0.155 s. These exclude human confirmation and physical playback.
The owner's Fast/Balanced trials had different loading conditions and are not
a controlled mode comparison. See [raw data](../../audit/phase_10_9_benchmark.json).

## 15. Security and privacy

Music is disabled by default. New play/pause/status requests need fresh approval;
toggle/track controls stay direct-only. Unknown names and extra arguments fail
without a side effect. Failure categories are allowlisted; raw private request
contents are not diagnostic logs. No production DB or normal backend was changed.
No physical action was automated. Indexed source is parsed, never executed.

## 16. Testing methodology

Mocked model calls exercise enabled/disabled Music, exact commands, rejection,
wrong schemas, unsupported promises and partial success. CLI tests cover paste
without dispatching batches. Language tests preserve transcript names/numbers.
Disposable SQLite tests cover condition restart edges and source isolation.
Cached-model integration verifies real scanned-page OCR and offline TTS. These
do not replace owner endpoint cancellation, Music approval or acoustic listening.
Final full suite: 526 passed, two optional skips. Both cached integrations
passed separately before the final tools-off-only guard.

## 17. Git and milestones

Package commits are listed in the [engineering report](../../audit/PHASE_10_9_RELIABILITY_REPORT.md).
All work remains on the audit branch and draft PR #10. No merge, tag, Phase 11
implementation or change to released v0.6.0 / 50% is claimed.

## 18. Remaining limitations

The model may choose no tool or a wrong tool; failure is reported safely rather
than silently substituted. Imperative nonexecution detection uses a narrow
English target vocabulary, not universal intent recognition. Hinglish STT still
misspells technical words. Whole annotation rejection does not suppress music.
Native playback/enumeration can still stall in the parent. Cold LLM/device and
physical onset measurements remain pending.

## 19. Rebuilding exercises

Create a scratch registry with play/pause and a separate toggle. Reject unknown
names and extra arguments, then bind one approval to exact arguments. Simulate
dispatch success followed by model failure and retain the receipt. Build a
single-line paste parser which never splits multiline text into commands.
Persist a condition's true observation and restart without firing it twice.

## 20. Educational content

Explain why tool visibility, permission and execution are different gates.
Compare speech detection, noise suppression and echo cancellation. Draw the
timeline from last speech through confirmation, model content, safe sentence,
WAV generation and device start. Use synthetic content and state which clocks
were measured instead of promising a universal response latency.

## Phase 10.9.1 compatibility addendum

**Current source verification:** /api/tags omitted the context length expected
by RAG; /api/show architecture metadata supplies supported capacity. Uncached
verification fails closed and requests only 8192 tokens, not maximum capacity.
`OllamaClient.context_capacity`, `_rag_window`, `KnowledgeService.compatibility`,
`ProjectReadTool.execute` and `knowledge.errors.cli_error` are the study targets.
The existing flow and libraries above are retained; no new dependency, inference
status work or automatic mutation was added.

The regression module `backend/tests/test_rag_compatibility.py` covers GPT-OSS,
Qwen, missing/ambiguous metadata, refresh recovery, status and safe messages.
Full suite: 540 passed, two optional skips. Owner-reported migration preserved
IDs/hashes and incremented revisions; new-code live verification is pending.
No timing gain is claimed. Exercise: replace a synthetic embedding digest while
leaving source unchanged, then explain why keyword works and semantic must
request explicit refresh. Content idea: show source freshness versus vector
compatibility as two independent properties. Full decisions, commands, security
and remaining limits: [targeted report](../../audit/PHASE_10_9_1_RAG_REMEDIATION.md).

### Phase 10.9.1 live evidence after supervised restart

Twelve targeted checks passed on verified new PID 78419, including scoped
semantic/hybrid retrieval and both correct below-23-percent answers with
research.pdf page-1 citations matched to the original PDF. Index/source table
snapshots were unchanged. A separate disposable OCR chat-stage failure remains
open; metadata discovery succeeded, and its exact upstream cause is unknown.
See the targeted report for 60.951/11.975 s individual RAG timings and the
failed 28.178 s OCR trial. These are software observations, not physical
benchmarks. No new source code or dependency was needed in this follow-up.
The original modified runner reports remain untouched.

### Phase 10.9.2 — OCR compatibility investigation (verified 2026-12-04)

Problem: discovery passed but OCR failed. Necessity: unreadable scans must not
be published as trustworthy knowledge. Prerequisites: tensor dimensions, GGUF,
base64, HTTP errors, async locks, atomic transactions and cold/warm timing.
The existing Python/httpx/PDF renderer/Ollama architecture is retained; no new
algorithm, library, model or production implementation was introduced.

Chronology and all observed failures are in the
[targeted evidence report](../../audit/PHASE_10_9_2_OCR_INVESTIGATION.md).
Installed `glm4` weights require an attention width 16 × 128 = 2048, but the
Ollama 0.24.0 GLM4 loader expects embedding width 1536. Matching model/projector
checksums and identical image bytes across direct/ingestion paths narrow the
cause to this runtime/artifact pair. Earlier failures remain independently
unconfirmed. Increasing timeouts and weakening resource checks were rejected
as unrelated remedies. Compatible runtime/artifact selection needs owner review.

Study `LocalKnowledgeModels.ocr/request`, `KnowledgeService.ingest`,
`knowledge.extraction.render_page`, API `await_job` and
[test_ocr_contract.py](../../../backend/tests/test_ocr_contract.py). Follow the
image HTTP request and exception mapping before atomic page/vector publication.
Authentication, locks, memory admission and local-only capability checks remain.
Only a new synthetic fixture collection was added/deleted; existing index
snapshots matched afterward. Six new wire/privacy/capability cases join the
focused run: 91 passed, one optional real-model integration skipped.

Direct/mediated failed cold attempts took 1.283/2.630 s. No successful warm,
page accuracy, OCR retrieval or citation accuracy is claimed. No production
change/full-suite rerun was necessary. Base eeb6a60, existing audit branch and
draft PR #10; no merge/tag or Phase 11. Physical acceptance is still required.

Rebuild exercise: implement a mock OCR HTTP server returning a tensor error;
verify the client exposes a safe category, sends the exact base64 unchanged,
does not retry and never publishes partial source rows. Then calculate why
attention width may differ from embedding width. Educational content: contrast
a capability check with an execution check, using only synthetic images and
fixed diagnostic categories. Consult the report for exact commands, source
links, alternatives, measurement provenance and remaining owner actions.

### Phase 10.9.3 — Stage 1 compatibility research

**Verified research, not implementation or acceptance:** the current official
BF16/latest and Q8_0 tags use split glm4 artifacts. The older integrated native
glmocr BF16 blob remains available from the official registry (HEAD only),
2,219,298,752 bytes; retained config requires 0.15.5. Existing 0.24.0 source
registers the native engine. Native load and OCR accuracy are not yet tested.

The problem and architecture follow the 10.9.2 diagnosis. New prerequisites are
mutable tags, SHA-256 artifact pinning, registry manifests, integrated/split
vision formats and conditional KV-cache arithmetic. No dependency or algorithm
was added. Chronology: compare live manifests, inspect version-pinned source,
verify metadata/config hashes and HEAD sizes, preserve installed identities,
prepare separate-tag import/rollback and stop for explicit owner approval.

Current-runtime/native BF16 is the proposed smallest change. Current Q8_0 is not
an architecture correction; newest-runtime installation expands regression
scope without proof. Estimated small-image memory is 4–6 GiB, not a benchmark.
The full [proposal](../../audit/PHASE_10_9_3_OCR_RECOVERY.md) records source
functions, exact bytes/hashes, version evidence, upstream repetition risks,
installation API fields, two approval scopes, security and rollback. Existing
model/index/privacy/approval policies remain; all physical gates stay open.

Exercise: calculate a one-sequence F16 KV cache at 4096 and 131072 tokens, then
explain why those numbers exclude vision activations. Rebuild a metadata-only
artifact comparison without downloading a weight body. Educational content:
compare capability, architecture, declared support and measured execution.
Base ea38173, draft PR #10, no merge/tag/Phase 11. No past choice, experiment,
benchmark or recovery result has been invented.

### Phase 10.9.3 Stage 2 — native candidate execution

**Verified:** owner approved exactly one native BF16 download/import and isolated
probes. Download size and SHA matched; the same SHA was checked on the installed
blob after tests. Native glmocr on unchanged 0.24.0 recognized the visually
inspected synthetic sentence/23 exactly cold and warm, with no repetition or
truncation. Existing GPT arithmetic and Nomic vector smoke tests passed.
All four original model/manifest identities and 22 blob stats are preserved;
no backend, fixture data, application code or shared alias was changed.

Chronology, actual stage times, memory/residency and request options are in the
[Stage 2 report](../../audit/PHASE_10_9_3_OCR_RECOVERY.md). Cold/warm walls were
6.820563/0.484688 s with the same retained worker/context 4096. Process RSS was
sampled, GPU allocation was reported, and system swap is not exclusively
attributable to any one process. Do not add overlapping unified-memory values.
No algorithm/library was introduced. Original application/permission policy
is preserved; one exact synthetic image is not general OCR-quality evidence.

**Failed/aborted experiment:** the temporary harness asserted immediate GPT
unload after success and stopped before Nomic. Read-only metadata later showed
normal expiry. Passing OCR/GPT samples were not repeated; Nomic-only continuation
finished the authorized checks. Exercise: implement a bounded metadata wait
that never evicts a legitimate request, and distinguish response completion
from residency convergence. Content idea: turn that harness error into a lesson
on asynchronous cleanup without inventing an application defect.

The candidate is retained/unloaded. A startup-only OCR selector is proposed
through Settings.from_env → create_app → LocalKnowledgeModels.ocr, retaining the
old default and local/vision/timeout/locking checks. No shared-alias promotion,
code implementation or Stage 3 ingestion/retrieval/citation test is authorized
yet. Study the linked source and proposed regression list before rebuilding it.
Git base 67c49b1, draft PR #10; no merge/tag/Phase 11. All physical gates remain.

### Phase 10.9.3 Stage 3 — startup configuration and actual PDF acceptance

**Verified implementation:** Settings.ocr_model defaults to glm-ocr:latest and
loads owner startup MOSAIC_OCR_MODEL. local_model_name validates bounded local
names at both settings and client boundaries. create_app injects it into
LocalKnowledgeModels.ocr for exact installed discovery/show/chat selection.
Cloud/remote/nonvision/missing choices fail without pulls or fallback. No API
selection surface, global alias change, new service, dependency or frontend.
Existing permission, resource, locking, timeout and privacy checks remain.

Chronology: implement the small setting/wiring change; correct a startup test's
accidental default storage to explicit memory and remove only its fresh empty
DB/lock; complete regressions; obtain owner restart; verify source/selector and
fixture lock; ingest two raster-only pages; check text/numbers/page mapping;
exercise three retrieval modes; inspect actual cited claims; clean up and
compare old logical data/source hashes. The interrupted test had 97 passes,
corrected focused 119/1 skip, final OCR 37 and full deterministic 577/2 deselected.

New private synthetic collection and conversation were deleted with 204/204.
17 checked table hashes and 45 project file hashes matched afterward, with zero
FK errors and unchanged model identities/runtime. Page 1 Violet 23 percent [K1]
and page 2 Amber 57 units [K2] were genuinely supported by original raster pages.
Ingestion took 11.129837 s; one cited RAG answer took 88.791964 s. Individual
software samples are not physical onset, statistical performance or general
OCR accuracy claims. No prior standalone benchmark or broad cycle was repeated.

Study [the report and exact commands](../../audit/PHASE_10_9_3_OCR_RECOVERY.md),
[local_model_name](../../../backend/app/security/local_service.py),
[Settings](../../../backend/app/core/config.py), [wiring](../../../backend/app/main.py)
and [OCR tests](../../../backend/tests/test_ocr_contract.py). Rebuild exercise:
keep an old default while injecting an explicit local candidate; prove that
remote metadata and missing tags cannot dispatch images or download anything.
Then inspect actual source pages before trusting citation formatting. Content
idea: show the entire two-page evidence path with only synthetic text.

Base 72024d3, owner PID 99535, draft PR #10. OCR integration is verified and
OCR development stops. The old default artifact's upstream incompatibility
is a documented opt-in configuration limitation. Remaining work is owner
physical language/audio/endpoint cancellation/Music approval and outcome checks.
Do not mark those gates PASS from these software results. No merge/tag/Phase 11.

### Owner physical acceptance sequence

Owner acknowledged Stage 3 OCR and ended OCR development. Guide one physical
case at a time and record owner observations separately from automated evidence.
First case is English recognition using a fictional notebook sentence with a
number; preview must preserve meaning before confirmation. Its result is still
pending. Do not infer general English/Hindi/Hinglish quality from one turn.
Cancellation, Stable acoustic/latency, Music consent and native application
cases follow only after the preceding result is reviewed. Preserve all UAT gates.
The 88.792 s cited-RAG sample is deferred to future resource management; no
benchmark repetition or new feature implementation is authorized here.

### Physical Test 1 follow-up — HTTP and terminal input, 2026-12-04

**Owner-reported failure:** confirmed English transcription then thinking error;
this does not pass Stable acoustics. **Verified source diagnosis:** a 422 rejects
explicit low because old model metadata lacks thinking.values. Text and explicit
default voice succeeded in synthetic comparisons. See
[full diagnosis, evidence and exact tests](../../audit/PHYSICAL_TEST_1_VOICE_HTTP.md).
Study [thinking_levels](../../../backend/app/models/ollama_client.py),
[stream_chat](../../../backend/app/api/intelligence.py),
[CLIHTTPError](../../../backend/app/knowledge/errors.py),
[terminal_input](../../../scripts/terminal_input.py),
[HTTP regressions](../../../backend/tests/test_voice_http_compatibility.py) and
[real PTY regressions](../../../backend/tests/test_terminal_input.py).

The chronological experiment record and alternatives are in the journal: metadata
comparison, synthetic HTTP comparison, actual paste reproduction, failed
readline-only experiment, narrow fixes, regression and terminal bookkeeping
correction. The architecture remains CLI → authenticated SSE → model gate →
inference → speech → existing bounded playback. No new audio algorithms or models
were added. Terminal memory and error-body bounds are 64 KiB and 8 KiB; unbracketed
burst assembly waits 50 ms for quiet, not a guarantee about slow paste streams.
The current backend was not restarted into the correction. Low-mode live/physical
acceptance remains pending; original UAT-01–14 and OBS-01/02 persist, UAT-15/16 are
additional records. Stable default, fresh tool approvals and privacy are unchanged.

Rebuild exercises: fake absent/explicit/malformed/remote model metadata and prove
that the exact requested level reaches the wire once; reject 401 before inference;
use a PTY to paste three diagnostic lines and assert zero model dispatches; cancel
an unfinished paste and compare restored terminal editing/signal attributes.
Content idea: demonstrate why testing the right input boundary matters, using
synthetic strings and no model action. Base e2d2e36, PR #10 draft; no release or
roadmap completion claim. Physical acceptance and Phase 11 NO-GO persist.

### Owner-supervised voice deployment — PID 21700

**Verified current fact:** low reasoning now completes real SSE and Kokoro synthesis
(no fallback) after owner restart. Generated 2.9 s of valid audio in a single
19.227860 s post-confirmation software trial; no microphone/speaker driver was
opened. One conversation turn, safe rejected-request diagnostics, 8 PTY tests and
restored 31 table fingerprints separate protocol correctness from physical sound.
The null physical-start metric is expected with a sink that never emits an actual
device event. No new implementation, model or broad suite was needed. Study the
[exact evidence and source links](../../audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-supervised-targeted-live-verification),
then perform only the next owner English case. Exercise: explain why a valid WAV
cannot close an acoustic gate, and identify the different clocks in this sample.
Content idea: demonstrate a pre-TTS 422, its deployment correction and the remaining
physical proof without showing any real private transcript. Original UAT/OBS
findings persist. PR #10 draft; Phase 11 NO-GO.

### Owner-confirmed physical English functional PASS

On PID 21700 the owner heard correct natural English without the listed acoustic
faults and confirmed clean idle recovery. Owner diagnostics show reaped capture,
released transports and zero clipping/order/underrun/starvation counters.
[The evidence](../../audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-confirmed-physical-english-test-1)
records every supplied timing with provenance. Software playback-start 25.306228 s
is not independently human-measured heard onset; that remains unmeasured. Model
loading was 11.727462 s, but this alone does not establish the cause of all latency
or a memory defect. Preserve the scope: one English case passed; Hindi/Hinglish
and other mandatory gates remain. Next is Hindi only, with no new implementation,
restart or test cycle. Exercise/content idea: explain how acoustic confirmation,
software diagnostics and a separately measured heard-onset clock answer different
questions. Optimization stays deferred. PR #10 draft; Phase 11 NO-GO.

### Hindi physical partial result and terminal display observation

**Owner-reported:** the synthetic Hindi preview was inaccurate but accepted;
subsequent Hindi reply content was appropriate. UAT-07 stays OPEN. Script and
response checks cannot certify STT. Exact recognition cause is unconfirmed.
Local startup/header/help/version inspection identifies Small multilingual/F16
weights (487,601,967 bytes) and whisper-cli 1.9.6; -l hi already reaches the adapter.
No model was loaded, changed or downloaded. Existing decoder defaults are not a
new tuning proposal; wider search/generic context/larger models need controlled,
held-out evaluation and approval where required, without answer leakage.

One fake-client PTY reproduced visible bracketed-paste marker echo while dispatching
status once and no chats. OBS-03 remains a separate display issue; do not remove
paste protection or alter approvals to hide it. No implementation or suite rerun
was needed. Endpoint/loading/worker-start optimization is deferred; human heard
onset remains unmeasured. [Evidence and primary sources](../../audit/PHYSICAL_HINDI_STT_OBSERVATION.md).
Exercise: explain why correct reply text cannot rescue failed STT, identify the
model header and design a held-out decoding comparison without leaking its answer.
Content idea: separate recognition, response and playback evidence with synthetic
speech. English functional PASS remains; PR #10 draft, Phase 11 NO-GO.

### Continued independent physical cases — Hinglish PENDING

The owner authorized finishing evidence collection before consolidated remediation.
The manual procedure lists language selections separately. A fresh-conversation,
tools-off Hinglish case can proceed while Hindi accuracy remains OPEN, with no
weakened acceptance. Study [the case](../../audit/MANUAL_ACCEPTANCE.md#next-single-physical-test-hinglish)
and [VoiceSession.once](../../../scripts/voice.py): Hinglish maps to hi for STT,
but selected response instructions request Hindi/English technical vocabulary.
A shared recognizer does not make the case an independent ASR algorithm. Its
success cannot close a failed Hindi recognition or outstanding Hindi acoustic
case. No new result or benchmark is claimed. Continue auto switching, cancellation,
playback and fresh approvals one case at a time after owner results; retain
unmeasured human timing and consolidate confirmed defects before fixes. PR #10
draft; Phase 11 NO-GO. No implementation or configuration change here.

### Hinglish attempts — failed STT, unresolved second repair

**Owner evidence:** attempt 1 inaccurate/rejected/idle; speech not reached.
Attempt 2 inaccurate/accepted, technically correct but lengthy/Hindi-heavy answer,
then a correction warning. Final correction/audio/idle are unverified. The owner
provided no new timing or full answer length; do not invent them. UAT-06 remains
OPEN. [The record](../../audit/PHYSICAL_HINGLISH_ATTEMPTS.md) preserves each preview.

Trace once/_reply and providers: STT hi mapping is separate from LLM hinglish.
A mapping-induced vocabulary problem is only a hypothesis without matched audio
comparison. Trace speech_events → voice_warning → repair_response → done and the
CLI: warning precedes outcome; original history may differ from repaired speech.
Three pure predicate observations show representation checks do not certify
terminology, semantic accuracy, natural code-switching or brevity. No model/network/
hardware or suite was used. Future checks/changes are proposed in
[consolidated findings](../../audit/REMEDIATION_PLAN.md#current-physical-voice-findings--consolidation-only),
not implemented. Preserve tools=[] repair, no action replay, factual receipts,
ordered segments, rejected-preview isolation and mandatory physical gates.
Exercise/content idea: contrast a rejected attempt, an accepted-but-inaccurate
preview and a rewrite-start warning using synthetic text; explain which facts
remain unknown. Hindi STT/acoustics, OBS-03 and timing requirements stay open.
PR #10 draft; Phase 11 NO-GO. No restart, model/decoder/endpoint change or remediation.

### Completion follow-up and MVP-first sequence proposal

Owner confirmed Hinglish 2 completed 10 segments/idle with capture reaped and
release flags false, but the spoken result was Hindi, not Hinglish. Keep STT and
language failures; acoustic/heard-onset evidence remains absent. One reported
repair took 20.032484 s, speech 93.375 s, with 4 device underruns. No new inference
or performance experiment was run. [All diagnostics/provenance](../../audit/PHYSICAL_HINGLISH_ATTEMPTS.md#attempt-2-completion-update--one-event-no-recognition-pass).
The owner's new MVP-first priorities separate independent engineering from final
acceptance. [Sequence and dependency boundaries](../../ROADMAP.md#proposed-mvp-development-sequence--planning-only)
retain safety, privacy, integrity, consent and all mandatory language/acoustic
requirements. No new code/branch/restart/model/tuning or audit cycle. Exercise:
explain why a lower work priority does not mean a failed release test passed.
PR #10 draft; Phase 11 NO-GO.
