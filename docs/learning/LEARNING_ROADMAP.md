# Learning roadmap

**Current spoken-note exercise:** follow [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts) through [Chat.sendForVoice](../../frontend/particle-preview/components/chat/state.tsx), then an explicit note request through [finishSpokenNote](../../frontend/particle-preview/lib/voice/note-save.ts) and the separate private [Notes client](../../frontend/particle-preview/lib/productivity/client.ts). Inject a failed write and verify no save claim; then inject a record-ID receipt and inspect the fixture Notes list. Wake source is retained for future study but its Arm UI is hidden per owner request. Physical save visibility remains pending.

**Current owner issue exercise:** follow an orb answer into [Chat](../../frontend/particle-preview/components/chat/view.tsx), then the explicit [Save to Notes](../../frontend/particle-preview/lib/chat/save-note.ts) boundary and separate productivity grant. Trace 20-second [dictation chunks](../../frontend/particle-preview/lib/voice/dictation.ts) into Whisper and a reviewable Note draft. Explain why the old native disposable database did not survive restart and how the new opt-in [personal path](../../scripts/native/personal_path.py) differs. Physical acceptance remains open.

**Current wake exercise:** trace explicit owner arming from [Voice settings](../../frontend/particle-preview/components/voice/live-panel.tsx) to [WakeSession](../../frontend/particle-preview/lib/voice/wake.ts), local speech detection in [BrowserWakeCapture](../../frontend/particle-preview/lib/voice/wake-audio.ts), existing authenticated Whisper transcription and Chat/ToolExecutor dispatch. Explain why a matched phrase must precede any command and why physical accuracy remains unverified. Separately trace the 30-second [voice cap](../../frontend/particle-preview/lib/voice/live-audio.ts) and the unconnected native Capture UI; wake work does not solve 4–5 minute voice notes.

**Current dated-Task exercise:** trace the [local-time helper](../../frontend/particle-preview/lib/productivity/task-date.ts), [planner](../../frontend/particle-preview/lib/productivity/operations.ts) and existing backend [Task model](../../backend/app/personal/contracts.py). Explain why `due_at` stores an instant while `remind_at=null` prevents a scheduler side effect. The [fixture](../../frontend/particle-preview/tests/productivity-fixture.test.mjs) tests both values; physical/native acceptance is pending.

**Current I05 exercise:** follow the archived flag from the [Notes view](../../frontend/particle-preview/components/productivity-workspace.tsx) through the enumerated [plan](../../frontend/particle-preview/lib/productivity/operations.ts) to the existing backend listing; restore a synthetic note with its latest revision. Explain why this manual operation is independent of model admission. The [staged resource campaign](../integration/I02_CALIBRATION_CAMPAIGN.md#staged-normal-pressure-campaign--not-yet-run) remains unmeasured.

**Current renderer exercise:** trace [MosaicDashboard](../../frontend/particle-preview/components/mosaic-dashboard.tsx) passing the Efficiency scale into [SilverParticleHalo](../../frontend/particle-preview/components/silver-particle-halo.tsx). Compare [haloCanvasSize](../../frontend/particle-preview/lib/halo-canvas-size.ts) at 1440×900/DPR 2/high and lightweight. Explain why 48.2% fewer backing pixels are a verified calculation while host/GPU memory and admission improvement remain unmeasured. The previous Qwen preflight remains stopped.

**Current resource exercise, 2026-12-09:** use the [owner preflight](../../scripts/acceptance/i02_owner.py) and [ResourceManager](../../backend/app/resources.py) to explain why a 2,048-token context alone cannot lower the existing 7.50 GiB admission threshold. Trace [KokoroWorker._idle](../../backend/app/voice/neural.py) waking at request completion and stopping after owned-worker release. Distinguish the measured 4.99 GiB preflight minimum from unmeasured inference, KV, Whisper, Bella and WebView/GPU allocations.

**Current exercise, 2026-12-09:** trace text and microphone handlers in [mosaic-dashboard.tsx](../../frontend/particle-preview/components/mosaic-dashboard.tsx) into the shared [FocusConversation](../../frontend/particle-preview/components/chat/focus-conversation.tsx). Trace the separate orb grip through [nativeDragControl](../../frontend/particle-preview/lib/native-assistant.ts) to [drag_control](../../src-tauri/src/assistant.rs); explain why the movement threshold avoids a click moving the window. Compare [ResourceManager.model_decision](../../backend/app/resources.py) with `record_voice_decision` and distinguish read-only warning-pressure samples from request-time admission and cold-load peaks. Physical drag, voice and calibrated daily-use memory remain pending.

**Current bounded-action exercise:** trace `route_intent` in [desktop_actions.py](../../backend/app/desktop_actions.py), private [Next action route](../../frontend/particle-preview/app/api/desktop/action/route.ts), and [ToolExecutor.invoke](../../backend/app/tools/executor.py). Explain why `Available memory` needs no inference and why `Open Calculator` needs an opt-in allowlist plus a fresh approval. Reproduce only disposable fixtures; physical execution remains owner-controlled.

**Current desktop follow-up:** study the [native session/cleanup guide](phases/I11_NATIVE_SHELL.md) and [one owner session](../integration/I11_NATIVE_REAL_ACCEPTANCE.md#trusted-desktop-follow-up--disposable-data). Trace Keychain identity → native HttpOnly cookie → separate short scopes, then canonical text/voice. Owner-confirmed Bella predates this changed composer; physical Stop and native provisioning remain pending.

**Current I03 exercise:** follow the [Bella restoration section](phases/I03_VOICE.md) from native settings through the [voice proxy](../../frontend/particle-preview/lib/voice/transport.ts), backend [VoiceEngine](../../backend/app/voice/neural.py), and playback session. Explain why owner audible confirmation remains necessary after 73 frontend and 147 backend fixture checks.

**Current study path (native integration audit):** read the [20-topic audit guide](phases/NATIVE_FEATURE_AUDIT.md), then trace F01 Chat, F05 Notes and F29 Capture in the [feature matrix](../integration/FEATURE_TRACEABILITY_MATRIX.md). Explain why owner-confirmed use, connected but unaccepted transport and a fixture timer have different statuses. No new physical or benchmark evidence was gathered.

**I02 acceptance update:** the owner confirmed a real `I02 OK`, progressive rendering and reopened canonical history. Study how owner observations and deterministic transport/command-bar tests combine to close the bounded native chat gate without inventing an independent timing trace. [Native record](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 recovery checkpoint:** study Git worktree registrations, ignored dependencies, `pyproject.toml`, `pnpm-lock.yaml` and the [repository-relative native runtime check](../../src-tauri/src/main.rs). Then follow the [permanent owner launch](../integration/I11_NATIVE_REAL_ACCEPTANCE.md); real streamed chat remains an owner gate.

**I11 next gate:** the [real native acceptance guide](../integration/I11_NATIVE_REAL_ACCEPTANCE.md) now launches actual FastAPI/Ollama with disposable storage. The owner must still verify one visible stream and history; fixture tests do not close I02.

**I11 debug follow-up (acceptance open):** study the [secure desktop record](../spikes/I11_SECURE_DESKTOP_INTEGRATION.md), then repeat synthetic readiness, CSP and crash checks. Signed packaging, real chat and native minimize acceptance are later gates.

Study in dependency order. The checkpoints below are study goals, not new product phases.
Use disposable synthetic examples; never export your real database into a tutorial.

For the active audit branch, read [Phase 10.7 remediation](phases/PHASE_10_7_REMEDIATION.md)
after streaming, trust-boundary and voice basics. Rebuild the stalled-sender
test in a scratch app before studying live acceptance. This work is unreleased.

1. **Python and HTTP foundations.** Learn modules, type hints, dataclasses, exceptions,
   async/await, JSON, request/response and status codes. Read
   [Phase 1](phases/PHASE_01_FOUNDATION.md), then trace `/health` through
   [health.py](../../backend/app/api/health.py). Checkpoint: explain why a running API
   does not prove Ollama can perform inference.
2. **State and streaming.** Learn UUIDs, context windows, async iterators, SSE and locks.
   Read [Phase 2](phases/PHASE_02_INTELLIGENCE.md),
   [OllamaClient.stream_chat](../../backend/app/models/ollama_client.py) and
   [stream_chat](../../backend/app/api/intelligence.py). Checkpoint: draw the difference
   between stored history and the bounded prompt sent to the model.
3. **Trust boundaries.** Learn authentication, authorization, schema validation, symlinks,
   approval replay and time-of-check/time-of-use risks. Read
   [Phase 3](phases/PHASE_03_SAFE_TOOLS.md) and
   [ToolExecutor.invoke](../../backend/app/tools/executor.py). Checkpoint: prove an
   outside-root read is rejected using a deterministic test, without asking an LLM.
4. **Durable state.** Learn SQL, transactions, primary/foreign keys, migrations, parameter
   binding and concurrency. Read [Phase 4](phases/PHASE_04_PERSISTENCE.md) and
   [Database.transaction](../../backend/app/database.py). Checkpoint: store one synthetic
   note, restart an isolated test app and retrieve the same ID and timestamps.
5. **Audio and concurrent pipelines.** Learn PCM, sample rates, RMS, VAD, STT/TTS,
   subprocess pipes, queues, cancellation and measurement. Read
   [Phase 6](phases/PHASE_06_VOICE.md). Checkpoint: explain why first generated audio is
   different from sound reaching a listener, and why tools-on speech waits longer.
6. **Teach from evidence.** Choose an idea from [the content list](INSTAGRAM_CONTENT_IDEAS.md),
   reproduce it in a disposable environment and name its limitations. Explain it aloud
   without reading the implementation. Then change one assumption and predict the result.

For each module: read its tests first, trace one successful path, trace one failure,
rebuild a smaller version in a separate scratch project, then compare. Do not remove
production permission checks to simplify an exercise. Keep exercises out of the active
feature branch unless separately requested.

The [product roadmap](../ROADMAP.md) remains authoritative for development scope.

For the unreleased I11 follow-up, read [the native guide](phases/I11_NATIVE_SHELL.md)
and [measured record](../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md). Trace a
visibility pause, then trace the fixed supervisor readiness and owned-child
cleanup with synthetic services only. Reproduce a mask cadence test before
interpreting frame-rate samples; no physical/device or owner-data gate closes.
Phase 5 stays deferred. Phase 6 closes at v0.6.0 after practical-use acceptance; Phase 7
implementation has not started. Studying a future phase does not authorize implementing it.


Phase 6 reliability study checkpoint: trace one rejected transcript from
[language_issue](../../backend/app/voice/language.py) through the CLI before chat. Explain
why selecting hi differs from detecting hi, and why script correctness is not meaning
correctness. Then trace a response-only repair and prove it cannot repeat a tool action.
Finally explain the difference between memory rejection, process exit and intentional
cleanup using [VoiceDiagnosticError](../../backend/app/voice/diagnostics.py), without guessing OOM.


## After the Phase 6 release: follow the safe streaming boundary

Study [the follow-up guide](phases/POST_PHASE_06_GUARDRAILS.md) after Phase 6. Trace a
recognized identity question through deterministic routing, storage, SSE and speech.
Then trace ordinary model text through `OutputBuffer`, `Segmenter`, bounded queues and
one output stream. Compare authentication, authorization and conversational ownership
claims. Rebuild tests before experimenting with audio hardware. This is current follow-up
work; the released roadmap remains 50%, with Phase 5 deferred and no Phase 7 implementation.

## Phase 7 study route (implementation, acceptance pending)

Read [the 20-topic Phase 7 guide](phases/PHASE_07_KNOWLEDGE.md). Follow one synthetic
PDF page from child extraction to chunks, float32 vector, filtered FTS/cosine results,
RRF, JSON evidence and server source metadata. Then prove that a document cannot invoke
a tool and that changing collections excludes old context. Study mathematical cosine
before interpreting model examples. Complete the owner checklist before any milestone.


## Phase 8 project intelligence — 2026-11-29, draft

Read [Phase 8](phases/PHASE_08_PROJECT_INTELLIGENCE.md) after Phase 7. Study Git objects/refs/index versus GitHub hosting/API, then AST syntax, source line provenance, project isolation and incremental manifests. Rebuild a two-project test before adding semantic search. Keep task facts, source/Git facts and model suggestions distinct. Implementation target 70% is not a released milestone.

## Phase 9 plugin architecture

After Phase 8, trace the explicit plugin lifecycle in [Phase 9](phases/PHASE_09_PLUGINS_MCP.md). Rebuild the disposable echo path and test approval reuse, schema changes and subprocess cleanup.

## Phase 10 study route

Learn UTC, time zones, asyncio lifecycles, transaction isolation, duplicate dispatch,
idempotency and safe retries. Build a local reminder before adding a condition or
plugin call. The [20-topic automation guide](phases/PHASE_10_AUTOMATION.md) follows that order.


## Pre-Phase-11 audit

Study the audit after Phase 10. Start with asset and actor mapping, then independent baselines, expected-denial contracts, incident triage and release gates.
See [the audit study guide](phases/SYSTEM_AUDIT.md).


## Phase 10.5 audit closure

Trace process locking before SQLite startup, capability authorization before inference and live validation before provider dispatch.
See [the study guide](phases/PHASE_10_5_AUDIT_CLOSURE.md).

## Phase 10.8 live verification

Read [the Phase 10.8 report](../audit/PHASE_10_8_LIVE_VERIFICATION.md) after the Phase 10.7 guide. Practice distinguishing source regression evidence, live protocol behavior and physical listening acceptance. Rebuild a cancellation probe and an online backup comparison using disposable data.

## UAT-10 native microphone recovery

Study [native microphone recovery](phases/UAT_10_CAPTURE_RECOVERY.md) after the voice and async lifecycle chapters. Rebuild a supervised synthetic child before experimenting with real audio hardware.

See [the 20-topic guide](phases/UAT_10_CAPTURE_RECOVERY.md). Physical owner acceptance remains pending.

## Phase 10.9 reliability

Read [Phase 10.9](phases/PHASE_10_9_RELIABILITY.md) after the tool/voice/capture guides. Trace schema exposure separately from approval and execution, then reconstruct the software versus physical timing timeline.

## Phase 10.9.1 RAG compatibility

Trace metadata verification, prompt budgeting, embedding version identity and source freshness separately. Study the new regression module with the RAG service open.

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

## Phase 10.9.2 — targeted OCR investigation, 2026-12-04

Study `KnowledgeService.ingest`, `LocalKnowledgeModels.ocr/request` and the new
`test_ocr_contract.py`. Follow a synthetic page through render, base64, HTTP,
runner load and atomic index publication. Explain why a capability label does
not establish runtime compatibility. OCR accuracy/warm timing remain blocked.

Source files, commands, measurements, limitations and owner exit criteria: [evidence report](../audit/PHASE_10_9_2_OCR_INVESTIGATION.md). Phase 11 remains NO-GO.

## Phase 10.9.3 — Stage 1 compatibility research

Study why a mutable model tag and a pinned blob hash answer different questions. Read the native-engine and create API source links in the proposal before approving a runtime change.

[Research, source links and approval gates](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 2 — verified isolated candidate

Study measured load versus prompt evaluation versus generation time, and
compare successful native OCR with the earlier glm4 load failure. Next exercise
is a proposed startup-only selector through Settings → create_app → models;
that implementation remains unapproved.

[Source, full metrics, harness evidence and integration options](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 3 — configurable integration verified

Study the implemented startup path: Settings.from_env/Settings.__post_init__ →
create_app → LocalKnowledgeModels.ocr. Contrast local name syntax validation
with exact installed lookup and runtime vision/remote checks. Next learning
work is physical voice acceptance, not another OCR benchmark.

[Implementation/source links, full evidence and physical handoff](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## 2026-12-04 — physical Test 1 HTTP and terminal boundary follow-up

**Study exercise:** trace the same synthetic sentence from confirmed transcription
through `VoiceSession._reply`, `MosaicCLI.send_message`, backend `stream_chat` and
`OllamaClient.thinking_levels`. Explain why authentication can succeed while
model-option validation fails with 422 before inference. Then compare a direct
multiline function test with a real PTY test; the input boundary changes the result.

[Focused investigation and evidence](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md). Phase 11 remains NO-GO; PR #10 draft.

## 2026-12-04 — Hindi accuracy OPEN and paste display observation

Study the difference between script validity, recognized meaning and an LLM's
response. A Devanagari typo is still a recognition error. Then identify a GGML
model by header dimensions, not filename alone, and compare startup-file
configuration with exec-time process environment. Reproduce one terminal display
issue with a fake client rather than a microphone or real model.

[Owner evidence, local inspection, primary sources and limits](../audit/PHYSICAL_HINDI_STT_OBSERVATION.md). PR #10 draft; Phase 11 NO-GO.


## Independent MVP resource study

Study [the resource guide](phases/MVP_RESOURCE_FOUNDATION.md) after async lifecycle
and tool permissions: telemetry → budgets/reservations → cancellation → shared
runtime ownership → safe background deferral. Implementation is tested; enabled
policy/workload acceptance remains pending. This is not Phase 11 completion.


## Bounded resource/English follow-up and Capture

Study the [budget analysis](../MVP_RESOURCE_ENGLISH_CAPTURE.md), then
[Capture guide](phases/MVP_CAPTURE.md): frame windows → authenticated STT → resource
lease → private checkpoints → coverage versus accuracy. Cold model comparisons
remain blocked; no forced load or automatic model switch. Microphone/physical gates stay.


## Capture Core study order

[Updated 20-topic guide](phases/MVP_CAPTURE.md): process controls → bounded PCM
queue/spool → fsync journal → cancellation → timestamp-safe overlap → separate
linguistic review. First physical 2–3 minute case remains pending.


## Capture processing study order

[New 20-topic guide](phases/MVP_CAPTURE_PROCESSING.md): immutable source/hash →
cleaned surface → coverage/uncertainty → notes revisions/export → admitted local
proposals. Physical lifecycle PASS is separate from recognition/grammar acceptance.

## Personal knowledge/productivity study order

[Guide](phases/MVP_PERSONAL_KNOWLEDGE_PRODUCTIVITY.md): schema migration/triggers →
Capture provenance/idempotency → exact FTS → optional admitted vectors → revision
conflicts → explicit approval → existing one-shot scheduler/inbox. Rebuild with
fictional notes first; native/physical and production gates remain separate.

## Backend acceptance → desktop contract

Read [targeted acceptance](../PERSONAL_PRODUCTIVITY_ACCEPTANCE.md), then
[contract](../FRONTEND_BACKEND_CONTRACT.md): real legacy migration → explicit owner
import → revisions/notifications → generated request definitions → runtime wire
exceptions → local versus HTTP events → same-origin/auth desktop boundaries.
No new phase, frontend code or mandatory gate waiver.

## Priority 1 lifecycle study

[Guide](phases/MVP_LIFECYCLE_RELIABILITY.md): request registration → queue lock →
admission lease → cancellation/finally → truthful idle → separate physical proof.

## I01 integration foundation (2026-12-05)

See the [20-topic source-linked I01 guide](phases/I01_INTEGRATION_FOUNDATION.md) and [integration evidence/security boundary](../integration/I01_FOUNDATION.md). Backend base e5b71a7, frontend 6e2db1e; only health/auth/runtime/discovery/resources are connected. No Phase 11 acceptance, merge or release is claimed.

## I02 local text chat (2026-12-05)

[Source-linked 20-topic guide](phases/I02_CHAT.md), [I02 evidence](../integration/I02_CHAT.md) and [resource admission investigation](../integration/I02_RESOURCE_ADMISSION.md). Owner-reported Qwen3 8B acceptance was protected before inference but remains blocked; do not start I03 until real-model acceptance can be completed safely.


## Current I02 study checkpoint — 2026-12-06

Read the [lightweight model guide](phases/I02_LIGHTWEIGHT_MODEL.md) and the
[auth investigation](../integration/I02_CHAT.md#owner-reported-unlock-failure--2026-12-06).
The owner reports Qwen3 1.7B calibration at 58.271 tokens/second for 128 generated tokens.
The separate frontend acceptance stopped at unlock; visible content and model peak memory
remain unverified. Resolve auth and complete frontend streaming acceptance before I03.

I02 2026-12-06 follow-up: owner reported a blank qwen3:1.7b answer after successful unlock. Source traced default thinking and blank `done` persistence; isolated `think: false` and empty-response rejection are code verified with fake streams. Owner real-model acceptance remains pending. See [I02 phase guide](phases/I02_CHAT.md).

I02 resource follow-up (2026-12-06): admission diagnostics and frontend shortfall presentation are code verified under contract 1.0.3; repeated physical cold/warm calibration remains pending. [Evidence](../integration/I02_RESOURCE_RELIABILITY.md).

I02 calibration study: compare [the read-only gate and owner campaign](../integration/I02_CALIBRATION_CAMPAIGN.md) before changing any provisional memory estimate.

I03 study: rebuild the [fixture-only voice lifecycle](phases/I03_VOICE.md) after I02 chat transport is understood; do not treat synthetic motion as physical speech acceptance.

## I03 voice frontend fixture (acceptance pending)

Read the [I03 guide](phases/I03_VOICE.md), then trace `VoiceSession.run` and the labeled fixture panel. Test the synthetic playback-start event before studying Speaking; no physical audio is exercised.

## I04 Capture preparation (fixture only)

After the voice boundary, read the [I04 guide](phases/I04_CAPTURE.md) and trace `CaptureSession.start` through pending worker acknowledgment, events and private journal checkpoints. Rebuild the in-memory fixture before considering a native bridge.

## I05 productivity integration (fixture-first)

Read [I05](phases/I05_PRODUCTIVITY.md) after I02 auth. Trace a manual note through the enumerated server route, synthetic fixture and revision conflict before considering real private records.

## Personal alpha consolidation

Follow the [20-topic personal alpha guide](phases/PERSONAL_ALPHA.md) after I03–I05. Rebuild the dashboard routing conflict and distinguish fixture verification from the [owner acceptance gates](../integration/PERSONAL_ALPHA_ACCEPTANCE.md).

## I11 native shell feasibility

After the personal alpha guide, follow the [native shell guide](phases/I11_NATIVE_SHELL.md).
Trace the fixed origin check and empty Tauri capabilities before comparing the
actual WKWebView frame samples with isolated Chrome. Rebuild only with a
disposable loopback Next server; owner chat and devices remain gated.

## I03 owner-controlled native voice (2026-12-07)

Study [I02 chat](phases/I02_CHAT.md), then [I03 live adapter and owner gate](phases/I03_VOICE.md). Trace the fixed [proxy](../../frontend/particle-preview/lib/voice/transport.ts), [WAV encoder](../../frontend/particle-preview/lib/voice/live-audio.ts), and [playback-gated state](../../frontend/particle-preview/lib/voice/session.ts). Rebuild with synthetic ports first. Physical English microphone and audible acceptance remain pending.

## I03 playback diagnosis

After the [I03 lifecycle](phases/I03_VOICE.md), trace [WAV validation](../../frontend/particle-preview/lib/voice/audio-diagnostics.ts), [browser playback](../../frontend/particle-preview/lib/voice/live-audio.ts) and playback-only replay. Keep synthesized bytes, player start and physical audibility as separate evidence. The owner audible retest is pending.
## Current unreleased exercise: trace the [floating WebView handoff](../../src-tauri/src/assistant.rs) and [speech endpoint](../../frontend/particle-preview/lib/voice/endpoint.ts) before attempting a real voice command. Fixture sizing is verified; physical owner acceptance is pending. See [I11 native shell](phases/I11_NATIVE_SHELL.md) and [I03 voice](phases/I03_VOICE.md).


## Personal persistence correction — 2026-12-11

Personal persistence follow-up: default desktop profile, SQLite snapshots and reviewed conversation recovery are implemented; physical native restart remains open. See [recovery procedure](../integration/I11_PERSONAL_DATA_RECOVERY.md), [source](../../scripts/native/recovery.py) and [focused fixtures](../../scripts/native/test_personal_recovery.py). Base revision: `9c0208a`; no owner import or native launch performed.


## Latency checkpoint A/B — 2026-12-11

[Chat controller](../../frontend/particle-preview/components/chat/state.tsx) now delivers the persisted completion before epoch-guarded background history refresh; [compatibility](../../frontend/particle-preview/lib/chat/compatibility.ts) validates service instance/revision before reusing schema checks. [Notes regression](../../backend/tests/test_latency_integration.py) verifies durable retry identity and backend restart readback; no physical latency measurement or owner record was used. Base `4c5edb8`; no main merge/tag. See [project state](../PROJECT_STATE.md).


**Sentence/scheduling continuation — 2026-12-11:** Next trace restricted sentence SSE into the same VoiceSession; keep physical native continuity and before/after timing open. Sources: [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts), [scheduler](../../backend/app/models/scheduling.py), [fixtures](../../frontend/particle-preview/tests/sentence-voice.test.mjs), [owner procedure](../integration/I03_VOICE_PREPARATION.md). Base `72f3633`; no main merge/tag.


**Native owner-session preparation — 2026-12-11:** Trace native permission metadata through env_clear, then numeric owner diagnostics before physical acceptance. Sources: [launcher](../../scripts/acceptance/i11_native_owner_launch.py), [native supervisor](../../src-tauri/src/main.rs), [timing boundary](../../frontend/particle-preview/lib/voice/timing-transport.ts), [fixture](../../frontend/particle-preview/tests/voice-timing-transport.test.mjs). Base `9b14bc5`; one launch is approved but not yet used; no physical acceptance or main merge/tag.


## N00 audit — 2026-12-15

Study CaptureSession → WhisperCpp → NotesBundle → Library before adding another speech engine. Proposed N01 is durable English Capture-to-Notes; implementation awaits approval.

See [N00 report](../audit/N00_NOTES_SPEECH_ARCHITECTURE.md) and [learning guide](phases/N00_NOTES_SPEECH.md).


## N01 recovery-first — 2026-12-15

N01 delivers the authorized recovery-first slice. Study immutable Capture snapshots, deterministic derivatives and explicit Library import. Live microphone ownership remains the next blocker.

[Implementation](../integration/N01_CAPTURE_NOTES.md) · [source guide](phases/N01_CAPTURE_NOTES.md).


## N01B — live Capture ownership

Study durable device arbitration before the live Capture bridge: flock, persistent capability, browser track cleanup, Python process identities, then Notes handoff. N01 remains physically gated; N02 is not started.

[Implementation and boundaries](../integration/N01B_LIVE_CAPTURE.md) · [learning guide](phases/N01B_LIVE_CAPTURE.md).


## Independent product controls — 2026-12-16

Independent work after 1c7d73b adds desktop text input, typed saved actions and managed display control. N01 physical acceptance stays open; no wake development or N02 acceptance is implied.

[Implementation/owner gates](../integration/INDEPENDENT_PRODUCT_CONTROLS.md) · [source guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md).

- 2026-12-16 · [Personal alpha recovery](phases/INDEPENDENT_PRODUCT_CONTROLS.md#personal-alpha-recovery) — Follow the personal alpha startup from bundled page to authenticated React readiness, then compare native visibility with owner verification.


- PA-REPAIR-01 · Trace a local command from a shared composer to its result. [Repair evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01).


- Dedicated Shortcuts · Trace a physical key code through the saved binding and tool receipt. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts).


- PA-REPAIR-02 · Trace an offline model choice and a separate inference admission. [Phase evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02).


- Persistent native wake · Trace the microphone lease through passive listening, wake confirmation and Capture handoff. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-native-wake).


- Wake routing and idle capture · Trace a recognized RAM question through canonical normalization and the action receipt. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#wake-command-routing-and-idle-capture).


## Master microphone shutdown

Study [the independent controls phase](phases/INDEPENDENT_PRODUCT_CONTROLS.md#master-microphone-shutdown) for shared device ownership, persistent preferences and cancellation races.


## macOS microphone coexistence

Use [the phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#macos-microphone-coexistence) to distinguish app device leases from the operating system’s shared input.


## PA-REPAIR-03

Trace the [Capture phase guide](phases/N01B_LIVE_CAPTURE.md#pa-repair-03) from native privacy and PCM capture through Note retrieval.


## PA-STABILIZATION-01

Trace [the stabilization phase](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-01) from the event bridge through durable microphone handoff.

## PA-STABILIZATION-02

Trace the dashboard's layout switch, then follow the Chat draft from resource rejection to explicit recovery. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-02).

## PA-STABILIZATION-03

Follow the dashboard's ambient stage into Chat and compare shared glass with the denser reading surface. Then trace a Notes save to its verified readback. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-03).

## Obsidian Cobalt

Trace a floating Chat action through the existing shared Chat state. Compare the native window and CSS root backgrounds. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#obsidian-cobalt).

## Autonomous desktop engineering checkpoint

Follow the Calendar event from its local date editor through the fixed private transport and revision-checked SQLite mutation. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#autonomous-desktop-engineering-checkpoint).
