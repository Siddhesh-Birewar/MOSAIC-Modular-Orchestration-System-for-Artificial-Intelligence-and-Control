# Instagram content ideas

**Safe verified-action lesson:** use the synthetic [spoken-note fixture](../../frontend/particle-preview/tests/voice-note-save.test.mjs) to contrast a model sentence saying saved with an actual private Notes record-ID receipt, then show the failed-write copy. Label it fixture evidence, not an owner device demonstration. Do not display owner conversations, notes, credentials or audio. Mention that Hey MOSAIC Arm was hidden at the owner's request and hands-free wake remains future work.

**Safe teaching demo:** use synthetic [Chat-to-Notes fixtures](../../frontend/particle-preview/tests/chat-note-save.test.mjs) to show separate authorization and a review-before-save step, and synthetic [dictation fixtures](../../frontend/particle-preview/tests/long-dictation.test.mjs) to show bounded chunks and cancellation. Label these code tests, not a verified physical five-minute recording, wake recognition, or recovered owner notes. Do not display personal text, audio or credentials.

**Safe hands-free demo idea:** drive [WakeSession](../../frontend/particle-preview/lib/voice/wake.ts) with synthetic “Hey MOSAIC” and ordinary-speech fixtures, showing that only the former reaches a fake command callback. Label it a code test, not verified microphone recognition, always-on product acceptance, or a 4–5 minute voice-note solution. Avoid recording owner speech or displaying transcripts.

**Safe time-zone lesson:** use a synthetic Task date in the [fixture](../../frontend/particle-preview/tests/productivity-fixture.test.mjs) to show local input, UTC storage and local display, then show `remind_at=null` in the [planner](../../frontend/particle-preview/lib/productivity/operations.ts). Do not claim that this schedules native notifications or uses personal records.

**Synthetic recovery lesson:** show a disposable note moving from Active to Archived and back through the [fixture](../../frontend/particle-preview/lib/productivity/fixture.ts), then point to the revision check in the [backend route](../../backend/app/api/personal_library.py). State that the demo uses no owner notes or model, and does not prove native durable storage or resource savings.

**Safe canvas lesson:** compare two synthetic backing grids for one unchanged silver particle disc using the [size fixture](../../frontend/particle-preview/tests/halo-canvas-size.test.mjs). Label 48.2% as calculated halo pixels at a stated CSS size/DPR; do not show it as a measured Mac memory saving, visual acceptance or a way around resource admission.

**Safe resource lesson:** compare a 7.50 GiB cold gate with the measured 4.99 GiB minimum in a synthetic chart, then show the [harness](../../scripts/acceptance/i02_owner.py) stopping before inference. Demonstrate the [KokoroWorker](../../backend/app/voice/neural.py) idle-wake test with fixture bytes only. Do not depict a model, microphone, Bella audio, memory saving or an OOM that this session did not measure.

**Safe core-usability lesson idea:** use synthetic Focus input and a separate [orb grip](../../frontend/particle-preview/components/mosaic-dashboard.tsx) to show navigation state versus shared conversation state and drag versus click-to-listen. Show only the bounded [native drag protocol](../../src-tauri/src/assistant.rs), no owner microphone or private screen. Pair it with a toy Whisper/Qwen/Kokoro admission table and label the real warning-pressure samples as read-only point observations, not workload calibration. Physical drag and speech remain unverified.

**Safe action demo idea:** use disposable Chat history to show `Available memory` answered by a registered read tool without an LLM, then `Open Calculator` stopped at an Allow once decision. Explain the reviewed allowlist, expiring grant and no arbitrary script. Label Music as fixture-only until owner Automation consent and audible playback are verified; never record private library names, prompts or credentials. [Tests](../../backend/tests/test_desktop_actions.py).

**Safe desktop lesson:** with disposable records, show one session opening Chat and Notes without two long passwords, then locking both scopes. Explain why the [native cookie](../../src-tauri/src/main.rs) is hidden from JavaScript and why cosmetic cleanup is independent of persistent-data acceptance. Show text/microphone converging on the same conversation; do not publish owner speech, credentials or private records.

**Voice regression lesson:** with a synthetic response only, diagram “approved Kokoro/Bella config → native override → robotic macOS output → explicit provider receipt check.” Explain the distinction between a passing WAV transport test and an owner-confirmed voice identity; never include private utterances or recorded audio. [I03 record](../integration/I03_VOICE_PREPARATION.md).

**Audit lesson:** show three synthetic MOSAIC cards—Chat (owner-confirmed real stream), Notes (live adapter awaiting owner workflow acceptance) and Capture (sample timer). Explain why three polished screens have different evidence levels using the [matrix](../integration/FEATURE_TRACEABILITY_MATRIX.md), without showing private prompts, audio or credentials.

**I11 teaching idea:** show why a pushed Git checkpoint can recover code after a reboot but cannot restore ignored build artifacts. Demonstrate a permanent worktree, recreated venv and lockfile install using synthetic data only. [Recovery procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 teaching idea:** compare a clearly labeled synthetic fixture with a real local FastAPI/Ollama window. Show the model profile, separate chat/productivity unlocks and the pre-submit memory shortfall; explain why no generated text is claimed until the owner sends once. [Source](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 teaching idea:** show a synthetic port race with a bind-then-release check versus an inherited socket; explain why an HMAC readiness proof and a native visible crash alert are separate safeguards. Label the demo as a debug fixture and the true minimized CPU result as pending. [Source](../spikes/I11_SECURE_DESKTOP_INTEGRATION.md).

These are proposed educational pieces, not published posts or measured audience results.
Explain one concept per piece, show synthetic examples, and cite the source revision.
Review terminal screens for tokens, private paths, messages and database content before
recording. Do not show `.env`, personal chat history, recordings or audit records.

1. **A health check is not an AI test.** Trace `/health`, Ollama health and one mocked chat.
   Hook: “Which of these three checks actually runs inference?”
   [Phase 1 code](../../backend/app/api/health.py).
2. **Why an AI assistant has modules.** Walk from route to Ollama adapter. Show how a fake
   dependency lets a test run without a model. Avoid claiming this requires microservices.
3. **Streaming is more than printing tokens.** Animate JSONL → StreamEvent → SSE → CLI.
   Distinguish network chunks, tokens and sentences. [Phase 2 guide](phases/PHASE_02_INTELLIGENCE.md).
4. **Memory before a database.** Compare `git show v0.2.0:backend/app/conversations.py`
   with today's store. Explain context limits versus persistent history.
5. **The model proposes; the executor decides.** Demonstrate a fake tool with invalid
   arguments and a denied action. [ToolExecutor](../../backend/app/tools/executor.py).
6. **Why localhost still needs authentication.** Use controlled tests to contrast 401
   with a permitted request. Never display an actual token or teach bypassing policy.
7. **A path that looks safe may escape.** Use temporary directories/symlinks in tests to
   explain traversal and canonical paths. Keep security checks enabled.
8. **One approval cannot become permanent permission.** Explain expiry, argument digest
   and replay rejection with [approval tests](../../backend/tests/test_tools.py).
9. **Your note survives a restart: how?** Rebuild a tiny synthetic SQLite transaction.
   Explain stable IDs, timestamps and foreign keys. State that storage is unencrypted.
10. **Database memory is not model training.** Show explicit curated memory → keyword
    retrieval → untrusted prompt context. No weights change and no semantic search claim.
11. **Why I keep a speech model alive.** Contrast repeated startup work with a persistent
    worker conceptually; show actual measured cold/warm results with their conditions.
12. **An audio benchmark trap.** Compare first generated WAV with physical audible onset.
    Show [recorded values](BENCHMARK_HISTORY.md); mark audible timing “not measured.”
13. **Why my assistant sometimes waits before speaking.** Explain tools-on final speech
    versus explicit tool-free streaming. Demonstrate mocked rejection, not a real app launch.
14. **Hindi and English in one sentence.** Explain routing once per logical sentence before
    chunking. Include pronunciation/truncation limits; do not claim perfect multilingual AI.
15. **What RTF 0.2 actually means.** Compute generation/audio duration, then explain why
    it cannot promise a sub-three-second first response.
16. **A model named BF16 with F32 weights.** Explain metadata inspection and why a label
    is not proof of runtime precision. Do not silently convert shared cached models.
17. **The cancellation bug hiding behind a button.** Draw blocked receive → socket shutdown
    → queue cleanup. Separate the silent 0.050 s recovery probe from physical interruption.
18. **What a test result does not prove.** Use 116 deterministic tests, a separate real-model
    test and pending manual acceptance to explain three different kinds of evidence.

Before publication, reproduce the example, check the current symbol names and milestone
status, show units/sample limits for every performance claim, and disclose reconstructed
explanations. Phase 5 stays deferred. Phase 6 is accepted for practical use at v0.6.0,
with documented Phase 12 limitations; avoid claiming perfect multilingual quality.


Reliability follow-up ideas:

- **The model says Hindi, but the text is not Devanagari.** Show synthetic script counts,
  selected-versus-detected metadata and rejection. Do not claim the recognition issue is fixed.
- **The benchmark that failed is useful evidence.** Compare CPU/no-flash/greedy/prompt
  trials and explain why no unproven tuning was adopted. Use aggregate synthetic results.
- **One Python dictionary method hid a metric.** Reproduce `setdefault` on an existing
  None, then connect a corrected assignment to an actual playback-start event.
- **Why waiting longer can make voice feel better.** Explain a natural 1.2 s pause,
  VAD hangover and the extra endpoint latency, with simulated frames.
- **A killed worker does not prove out-of-memory.** Contrast admission, exit signal and
  intentional cleanup; demonstrate safe structured diagnostics without raw exception text.
- **Correcting an answer must not launch an app twice.** Show the no-tools recovery test
  and one persisted turn. Language fluency still needs human review.

Phase 6 closeout ideas (use synthetic recreations, never the owner's private recording):

- **0.905 seconds can still be the wrong answer.** Explain the same 9.495 s clip comparison,
  lost intent versus slower Small recognition, and why latency alone cannot rank STT.
- **Why I deliberately enabled tools for stable voice.** Draw completed-orchestration
  playback and approvals; describe symptom absence without inventing an echo root cause.
- **Clearing 1.14 GB without deleting the AI environment.** Separate Anaconda archives/
  indexes, installed packages and model weights; do not recommend broad deletion commands.
- **A Mac already has audio conversion.** Explain the afconvert choice without claiming
  FFmpeg is generally unnecessary for every project.
- **What closing a phase actually proves.** Show owner-reported acceptance, automated
  approval/cancellation tests and the remaining Phase 12 backlog as three evidence categories.


## Follow-up educational ideas (use synthetic demonstrations)

- “Why my assistant has its own identity”: contrast model provider with MOSAIC's creator;
  demonstrate deterministic answers before/after model switching, with truthful attribution.
- “A prompt is not a permission check”: show false ownership being refused and a fresh
  typed application-launch approval. Hide credentials, private app lists and personal paths.
- “First token is not first sound”: animate sentence buffering, synthesis, prebuffer and
  a single device stream. Label simulated clocks and show unknown physical latency honestly.
- “Fixing double speech with packet IDs”: use a synthetic duplicate/gap test and explain
  cancellation rather than replay. Do not claim this proves acoustic echo cancellation.
- “Why we keep a slower default”: compare Fast/Balanced/Stable trade-offs and pending
  listening acceptance; explain that one benchmark cannot establish p95 or a speedup.
- “Memory is data, not authority”: demonstrate protected-identity write rejection using
  fictional facts; explain heuristic limits and no universal prompt-injection guarantee.

## Phase 7 proposed lessons (synthetic examples only)

Explain RAG versus training with the Violet greenhouse fixture. Hand-compute cosine and
show why 0.8 is not “80% confidence.” Animate filtered FTS/semantic rankings joining through
RRF. Follow a PDF page number through extraction/chunk/vector/answer metadata. Compare
400/500/600 estimated-token chunks without calling one a universal optimum. Demonstrate
a malicious document asking to launch an application and show the hard no-tool boundary.
Show missing inline citations honestly: supplied context is different from a model-cited
source, and either is different from proven claim correctness. Benchmark labels must
state tiny synthetic corpus, warm/cold conditions and no physical voice test. Never show
personal documents, bearer headers, private paths or real transcripts in educational posts.


## Phase 8 project intelligence — 2026-11-29, draft

Proposed synthetic demos: Git versus GitHub; parse a class without importing it; follow a source line through vectors/citations; show zero embedding work on unchanged refresh; make a task dependency cycle and reject it; compare actual Git facts with model next-step suggestions. Demonstrate project history exclusion and malicious source/issue instructions failing to authorize actions. Explain why a clean Git view sacrifices full-status coverage for command safety. Use only disposable files/IDs, hide credentials/private roots, and label tiny-fixture/model versus physical/manual evidence honestly.

## Phase 9 plugin architecture

Show a disposable local MCP server returning a typed echo. Contrast enablement, capability review and approval with three separate actions. Demonstrate a changed schema and why the approval is stale, then compare graceful shutdown with cancellation. Explain the OS-user trust boundary and label local timings.

## Phase 10 ideas

1. “How my assistant remembers a reminder after restart” with a disposable SQLite fixture.
2. “One time, two different clocks” comparing UTC and local daily schedules across DST.
3. “Why I use two approvals” showing automation enablement and exact plugin dispatch.
4. “What happened to my action?” showing interrupted versus unknown external outcome.
5. “How much does a sleeping coroutine cost?” with the benchmark window and limits.


## Pre-Phase-11 audit

Show a diagram of the same request crossing the HTTP, owner approval and executable boundaries. Explain absence of a leak in a small fixture without claiming proof for every input.
See [the audit study guide](phases/SYSTEM_AUDIT.md).


## Phase 10.5 audit closure

Illustrate why recovery runs after acquiring a lease, and compare a guest learning request to an owner request that reaches private tools.
See [the study guide](phases/PHASE_10_5_AUDIT_CLOSURE.md).

## Phase 10.7 evidence-first ideas

Show a fake stalled SSE client and how producer closure frees a lock. Explain
why zero clipped WAV samples cannot prove a speaker sounded clear. Compare
one synthetic Hindi/English Whisper transcript with two language hints,
clearly labeling it a single sample and preserving the recognition error.

## Phase 10.8 live verification

Show a synthetic stream holding inference while SQL keyword search still returns scoped results. Explain why an HTTP 403 from the wrong collection is successful authorization, and why a first busy response after disconnect does not prove a leak. Demonstrate an exact SQLite backup comparison using synthetic data, without showing private records.

## UAT-10 native microphone recovery

Demonstrate a fake native worker that ignores cancellation, then compare a thread timeout with parent-owned process termination. Explain why no early success is reported before reaping. Label synthetic timings clearly and never show private recordings or raw machine diagnostics.

See [the 20-topic guide](phases/UAT_10_CAPTURE_RECOVERY.md). Physical owner acceptance remains pending.

## Phase 10.9 reliability

Demonstrate a hidden tool versus a denied approval, with no real side effects. Show why resume and toggle differ. Compare a Music annotation guard with actual acoustic separation. Draw a timing diagram including human transcript confirmation, model loading, first safe sentence and speaker onset without conflating clocks.

## Phase 10.9.1 RAG compatibility

Demonstrate why a ready source index may have incompatible vectors. Compare a model capacity field with an original RoPE field. Show why preserving HTTP 409 makes a safe refresh instruction possible, using synthetic data.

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

Show a synthetic "model discovered, model cannot load" debugging story. Draw
16 heads × 128 values flowing into a 2048 × 1536 output weight, then show the
loader's incorrect 1536 × 1536 expectation for this artifact. Contrast upstream
500 with safe application 503 and no partial index. Label the demo a confirmed
compatibility failure, not an OCR accuracy/speed success; redact local paths.

Source files, commands, measurements, limitations and owner exit criteria: [evidence report](../audit/PHASE_10_9_2_OCR_INVESTIGATION.md). Phase 11 remains NO-GO.

## Phase 10.9.3 — Stage 1 compatibility research

Create a synthetic debugging lesson: same friendly model name, different architecture and runner. Show why BF16 versus Q8 is a precision choice rather than a loader fix. Explain pinned hashes, HEAD size checks, measured versus estimated RAM and a reversible separate-tag trial. Label all proposed results unverified.

[Research, source links and approval gates](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 2 — verified isolated candidate

Demonstrate a reversible artifact correction: keep runtime and old tags,
verify the pinned native weight, then compare one genuine cold and warm OCR
request. Explain why a passing response and asynchronous unload are separate
events. Use synthetic text, hashes and timing only; label the one-image result
and sampled-memory limitations. Do not present standalone success as cited-RAG
or release acceptance.

[Source, full metrics, harness evidence and integration options](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 3 — configurable integration verified

Build a synthetic two-page demo showing image-only PDF → native OCR → exact
page text → keyword/vector/hybrid retrieval → supported K1/K2 citations. Explain
why an explicit startup selector is safer than silently replacing a shared
alias. Include the corrected in-memory test lesson and distinguish a real
integration PASS from still-pending physical voice acceptance. Do not show
credentials, private documents or raw personal speech.

[Implementation/source links, full evidence and physical handoff](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## 2026-12-04 — physical Test 1 HTTP and terminal boundary follow-up

Use a fictional notebook sentence and fake clients: (1) “The voice worker is ready,
so why did speech fail?” trace a pre-inference HTTP 422; (2) show an older metadata
contract and a narrow compatibility test, without blaming the model; (3) contrast a
passing whole-string test with a failing real-terminal paste, then show zero
pasted dispatches; (4) explain why HTTP 200 plus a speech segment is not proof that
anyone heard sound. Show no real prompts, tokens, .env, owner data or terminal history.

[Focused investigation and evidence](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md). Phase 11 remains NO-GO; PR #10 draft.

## 2026-12-04 — Hindi accuracy OPEN and paste display observation

Use the fictional Hindi book sentence to explain why “I accepted the preview”
and “the response looks right” do not prove recognition accuracy. Show Devanagari
script validation versus meaning. Separately show a fake-client paste-marker
reproduction where visible artifacts and correct one-command dispatch coexist.
Explain model identity using a small binary-header read, not a filename guess.
Never show real microphone recordings, .env, credentials or private conversations.

[Owner evidence, local inspection, primary sources and limits](../audit/PHYSICAL_HINDI_STT_OBSERVATION.md). PR #10 draft; Phase 11 NO-GO.


## Resource foundation teaching ideas

Use synthetic fixtures to show why 4 GiB reserve differs from available RAM;
animate a cancellation-safe reservation; compare monitoring with permission to
unload a shared model; explain native pressure and why size_vram is not GPU usage.
Show real sampler timing only with its isolated-interpreter scope. Do not advertise
unmeasured battery savings, voice speedups or production readiness.
[Guide and rebuilding exercises](phases/MVP_RESOURCE_FOUNDATION.md).


## Honest local-MVP demonstrations

Show the 7 + 0.5 + 4 GiB admission formula and why available RAM doesn't prove an
exact loading limit. Compare real cold-worker versus warm synthesis without claiming
heard onset. Demonstrate a repeated-source transcription failure beside successful
frame coverage; explain raw overlap versus silent deduplication. Use only generated
speech and private disposable artifacts. [Capture exercises](phases/MVP_CAPTURE.md).


## Capture Core educational demonstrations

Use synthetic drivers to show pause releasing input and silence continuing capture;
explain a bounded queue and cancellation during HTTP headers. Contrast exact shared
sample-span dedupe with unsafe repeated-string deletion. Show seven→one versus
smaller-window eight-count evidence without calling either exact accuracy. Explain
why raw journals are private artifacts, never content for public diagnostic screenshots.
[Exercises](phases/MVP_CAPTURE.md).


## Capture notes education

Show a synthetic wrong percentage and preserve/flag it instead of guessing a page
count. Compare raw, cleaned and edited revisions with source links. Demonstrate
an annotation being accounted for rather than lost; reject a fluent summary that
drops a repeated phrase. Explain why lifecycle PASS, lexical preservation and speech
completeness are different claims. Never display private owner transcripts.
[Exercises](phases/MVP_CAPTURE_PROCESSING.md).

## Personal knowledge/productivity demos

Use fictional Capture notes to show source-linked revisions, exact search while the
LLM is busy, a rejected stale edit, and a proposed task that cannot schedule until
approved. Explain why persistent inbox publication is not proof of a human seeing
an OS notification. Never display real notes, tokens or private paths.
[Technical guide](phases/MVP_PERSONAL_KNOWLEDGE_PRODUCTIVITY.md).

## Backend contract educational demos

Use synthetic notes to demonstrate a real migration, stale 409 and one-shot inbox
cancellation. Explain why SSE HTTP 200 can still contain an error; why EventSource
is not a POST-with-bearer client; and why local Capture callbacks are not routes.
Compare OpenAPI declarations with actual WAV/SSE wire behavior without displaying
owner data, private paths or tokens. No frontend demo is claimed in this increment.

## Cancellation demo

With a fake provider, show a lock-held request refusing to start after cancellation;
contrast cancel_requested with resources_released and explain idle guards. Never
substitute a simulation for a claim of microphone or native app recovery.

## I01 integration foundation (2026-12-05)

See the [20-topic source-linked I01 guide](phases/I01_INTEGRATION_FOUNDATION.md) and [integration evidence/security boundary](../integration/I01_FOUNDATION.md). Backend base e5b71a7, frontend 6e2db1e; only health/auth/runtime/discovery/resources are connected. No Phase 11 acceptance, merge or release is claimed.

## I02 local text chat (2026-12-05)

[Source-linked 20-topic guide](phases/I02_CHAT.md), [I02 evidence](../integration/I02_CHAT.md) and [resource admission investigation](../integration/I02_RESOURCE_ADMISSION.md). Safe educational idea: explain why a readable resource deferral should separate latest available memory, a backend-supplied requirement and an unmeasured peak.

19. **A 1.4 GB model is not a 1.4 GB runtime.** Derive the 448 MiB 4K KV cache, add a
    clearly provisional runtime allowance, and show the fresh 8.19 GiB host preflight.
    State that model peak memory remains unmeasured even after a token-rate report.
20. **A login error can happen before inference.** Show how a private-chat grant differs
    from an Ollama request, why refresh returns to locked state, and how sanitized local
    tests check expiry/revocation without exposing the unlock phrase.

- Explain the I02 empty-response debugging lesson using only safe counts: 128/128 tokens and no visible content timestamp; show how a thinking-capable model can consume a bounded allowance, and why a blank answer must never be stored as success. Label the owner observation separately from the unmeasured hidden-thinking count.

- Explain why two accurate macOS available-memory readings can differ across time, using the owner-reported 8.22 and 7.22 GiB as separately timestamped observations; show the 7.50 GiB cold gate and why RSS/GPU memory must not be added again. Keep process identities and private workloads out of the post.

I02 teaching idea: show why a correct 7.50 GiB admission gate can reject a 7.13 GiB host reading, and why one cold-load sample or JavaScript heap value cannot safely justify a smaller model budget. Use synthetic numbers from the [campaign](../integration/I02_CALIBRATION_CAMPAIGN.md), not private prompts.

I03 teaching idea: illustrate a synthetic voice lifecycle driving the existing pink face and orb states while microphone, speaker and private chat remain disconnected. Label the demo as a fixture, following the [I03 guide](phases/I03_VOICE.md).

- Explain why a speech animation must wait for playback-start, using the I03 synthetic fixture timeline and labeling every example as silent simulation rather than physical audible output.

- Show a synthetic Capture state timeline where `pausing` precedes `paused`; explain why the UI waits for a worker acknowledgment and why event references contain no transcript text. Label it fixture-only, not a microphone demo.

- Demonstrate a synthetic note revision conflict and manual task creation without an LLM; explain the separate private grant and why reminder approval is a different action. Keep all example text disposable.

- Show one alpha screen moving from pink particle face to orb while the same silver halo persists; use only synthetic visuals. Follow with an explainer that the Voice fixture's Speaking state begins on simulated playback-start and cannot establish physical audible latency. [Source guide](phases/PERSONAL_ALPHA.md).

- Compare the same synthetic MOSAIC face in Chrome and the actual Tauri
  WebView, then explain why one matched frame run and separate RSS snapshots
  cannot prove a memory advantage. Show the minimized CPU finding as an open
  engineering problem, not a finished native release. Use the [I11 guide](phases/I11_NATIVE_SHELL.md)
  and omit private prompts, credentials and owner records.
# I11 teaching idea — 2026-12-06

Show a synthetic pink face and rose orb in the same Chrome and WKWebView
viewport, then explain why the orb can be near 60 FPS while the face is slower.
Use only the sampled figures in the [native record](../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md),
label them as one sequence, and show that turning off the mask is an invalid
performance “fix” because it breaks the face/halo depth illusion.

## I03 voice development idea — acceptance pending

Explain, using the [state machine](../../frontend/particle-preview/lib/voice/session.ts), why an avatar should animate Speaking only after actual playback begins. A follow-up can show bounded 16 kHz WAV capture and explicit cancellation without recording private audio in a demo. Label all current tests synthetic; do not present an audible owner result before physical acceptance.

## I03 audio troubleshooting idea

Use synthetic WAV and [fake playback tests](../../frontend/particle-preview/tests/voice-playback.test.mjs) to show the difference between synthesis completed, playback started and audible sound. Explain `NotAllowedError` and direct-click recovery without exposing a private answer or claiming physical acceptance.
## Unreleased teaching idea: show the first failed native orb size probe (1440×900 CSS viewport in a compact host) beside the corrected 330×370 probe, then explain why one reparented WebView preserves Chat and VoiceSession. Use synthetic frames and label the figures as fixture measurements; do not present them as an owner screenshot or a measured memory saving. Source: [`Presentation::control`](../../src-tauri/src/assistant.rs).


## Personal persistence correction — 2026-12-11

Explain a real local-first failure using synthetic examples: durable SQLite cannot preserve files that a temporary runtime directory deletes. Show exclusive snapshots and separate Chat/Notes receipts without displaying private data. See [recovery procedure](../integration/I11_PERSONAL_DATA_RECOVERY.md), [source](../../scripts/native/recovery.py) and [focused fixtures](../../scripts/native/test_personal_recovery.py). Base revision: `9c0208a`; no owner import or native launch performed.


## Latency checkpoint A/B — 2026-12-11

[Chat controller](../../frontend/particle-preview/components/chat/state.tsx) now delivers the persisted completion before epoch-guarded background history refresh; [compatibility](../../frontend/particle-preview/lib/chat/compatibility.ts) validates service instance/revision before reusing schema checks. [Notes regression](../../backend/tests/test_latency_integration.py) verifies durable retry identity and backend restart readback; no physical latency measurement or owner record was used. Base `4c5edb8`; no main merge/tag. See [project state](../PROJECT_STATE.md).


**Sentence/scheduling continuation — 2026-12-11:** Use synthetic event timelines to explain first-sentence playback, bounded queues and cancellation. Label them as control-flow fixtures; do not present them as M4 audible benchmarks. Sources: [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts), [scheduler](../../backend/app/models/scheduling.py), [fixtures](../../frontend/particle-preview/tests/sentence-voice.test.mjs), [owner procedure](../integration/I03_VOICE_PREPARATION.md). Base `72f3633`; no main merge/tag.


**Native owner-session preparation — 2026-12-11:** Use a synthetic Calculator example to explain a dropped environment variable and why metadata handoff, permission eligibility and verified execution are three different stages. Sources: [launcher](../../scripts/acceptance/i11_native_owner_launch.py), [native supervisor](../../src-tauri/src/main.rs), [timing boundary](../../frontend/particle-preview/lib/voice/timing-transport.ts), [fixture](../../frontend/particle-preview/tests/voice-timing-transport.test.mjs). Base `9b14bc5`; one launch is approved but not yet used; no physical acceptance or main merge/tag.


## N00 audit — 2026-12-15

Educational idea: trace one synthetic sentence from microphone to raw checkpoint, edited derivative and approved Note; explain why a saved Chat answer is not a saved Note. Label the native durable bridge as proposed and avoid private audio/content.

See [N00 report](../audit/N00_NOTES_SPEECH_ARCHITECTURE.md) and [learning guide](phases/N00_NOTES_SPEECH.md).


## N01 recovery-first — 2026-12-15

Demonstrate a synthetic interrupted journal recovering its complete checkpoint while rejecting the incomplete trailing line; then review and import the Note. Explicitly label this recovery-only and avoid private content.

[Implementation](../integration/N01_CAPTURE_NOTES.md) · [source guide](phases/N01_CAPTURE_NOTES.md).


## N01B — live Capture ownership

Use fake input to demonstrate Bella-versus-Notes contention, pause retaining ownership and durable save readback. Explain why a timer must not free a microphone lease. Clearly label physical tests pending and never publish private audio or capability values.

[Implementation and boundaries](../integration/N01B_LIVE_CAPTURE.md) · [learning guide](phases/N01B_LIVE_CAPTURE.md).


## Independent product controls — 2026-12-16

Use synthetic text to show raw source → deterministic review → approved verified Note, then a typed memory shortcut and fake keep-awake approval/Stop. Label physical behavior pending; do not publish private notes, capabilities or credentials.

[Implementation/owner gates](../integration/INDEPENDENT_PRODUCT_CONTROLS.md) · [source guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md).

- 2026-12-16 · [Personal alpha recovery](phases/INDEPENDENT_PRODUCT_CONTROLS.md#personal-alpha-recovery) — Demonstrate the difference between an HTTP response, an authenticated dashboard and a visible window with synthetic labels only.


- PA-REPAIR-01 · Show a deterministic battery query and an approved volume change using synthetic data. [Repair evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01).


- Dedicated Shortcuts · Show one press captured in Test Shortcut and compare it with a verified tool receipt. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts).


- PA-REPAIR-02 · Use a synthetic Hindi battery request to demonstrate routing before Ollama. [Phase evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02).


- Persistent native wake · Show a synthetic wake event handing off to a deterministic available-memory command. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-native-wake).


- Wake routing and idle capture · Demonstrate how the words RAM status can route to the same local tool as Available memory. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#wake-command-routing-and-idle-capture).


## Master microphone shutdown

Show how one microphone-off command cancels browser and native capture. Explain the two release checks using a synthetic timeline instead of private speech or device recordings.


## macOS microphone coexistence

Show the privacy indicator during a synthetic owner test across independent wake and on-demand modes. Label fixture evidence separately from physical Siri activation.


## PA-REPAIR-03

Show the same synthetic passage in the Raw, Cleaned and Structured tabs. Then find the saved Note by keyword and open the exact source from the Chat reply.


## PA-STABILIZATION-01

Demonstrate a synthetic lecture ending through the master-off path. Show the difference between signal detection, local text, verified save and actual audible output.

## PA-STABILIZATION-02

Show the transition from the particle Home to Chat, then explain how a single retained renderer stays outside the reading surface. Use synthetic Chat and obtain native capture approval before recording. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-02).

## PA-STABILIZATION-03

Show synthetic Home, Chat and Notes side by side. Explain how the same live canvas appears beneath different glass densities. Record only in an approved disposable session. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-03).

## Obsidian Cobalt

With authorized synthetic content, film the orb over a bright wallpaper and demonstrate how individual controls remain readable when the desktop shows through. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#obsidian-cobalt).

## Autonomous desktop engineering checkpoint

Demonstrate the offline browser returning real memory and opening a synthetic Capture note. Use a new approved native recording for any on-desktop clip. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#autonomous-desktop-engineering-checkpoint).
