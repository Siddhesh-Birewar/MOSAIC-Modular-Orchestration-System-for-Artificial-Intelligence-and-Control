# Architecture decisions for learners

**Current spoken-note boundary:** an explicit request to make notes authorizes a write through the separately authenticated [I05 client](../../frontend/particle-preview/lib/productivity/client.ts) after a Chat draft, with [record-ID verification](../../frontend/particle-preview/lib/voice/note-save.ts). Ordinary chat and tool commands do not auto-save. A failed write gets an unsaved reply, and an interrupted response is labeled uncertain rather than retried. The model [prompt](../../backend/app/core/prompts.py) also disallows unsupported saved-note claims. The trade-off is that source changes cannot retroactively save an older Chat answer, and a native owner check is required. The owner deferred hands-free wake, so Arm controls are hidden rather than claiming wake works.

**Current Notes/voice decision:** a Chat response is not automatically a private Note. The [save helper](../../frontend/particle-preview/lib/chat/save-note.ts) checks the separate productivity grant and requires review. [LongDictation](../../frontend/particle-preview/lib/voice/dictation.ts) bounds audio to 20-second local Whisper requests and five minutes total, retaining completed text on deferral; no backend capture route or model change is implied. The native [personal path](../../scripts/native/personal_path.py) is explicit opt-in, while disposable acceptance remains the default. Trade-offs: chunk boundaries may affect recognition and the owner-held SQLite database is not an automatic migration; both need physical review.

**Current wake decision:** no new wake model or privileged native listener was added. An explicit per-session switch opens [BrowserWakeCapture](../../frontend/particle-preview/lib/voice/wake-audio.ts); local PCM onset/end detection triggers only bounded existing Whisper transcription, and [wakeCommand](../../frontend/particle-preview/lib/voice/wake.ts) gates all Chat/ToolExecutor activity. The trade-off is Whisper cost and delayed wake recognition after speech ends; memory admission can defer the feature. The stream closes during response/stop/hidden state, and physical WKWebView re-arm/recognition remain unverified. This does not substitute for native long-form Capture.

**Current Task decision:** expose only the already-supported manual `due_at` through the [I05 planner](../../frontend/particle-preview/lib/productivity/operations.ts), converting local input in [task-date](../../frontend/particle-preview/lib/productivity/task-date.ts) to UTC with an explicit offset. Continue forcing `remind_at=null`; a calendar due date never grants scheduler authority. Trade-off: useful date ordering now, while reminders require their separate reviewed approval/inbox path.

**Current productivity decision:** extend the existing enumerated [I05 planner](../../frontend/particle-preview/lib/productivity/operations.ts) with a validated boolean `archived` filter and reuse the backend's revision-checked archive route. The [Notes view](../../frontend/particle-preview/components/productivity-workspace.tsx) keeps active and archived records separate. This avoids a new endpoint or model dependency; the trade-off is an explicit second view and continued disposable native data until its security gate is reviewed.

**Current renderer decision:** apply the already reviewed adaptive/Efficiency scale to the silver halo's canvas backing store through [resize](../../frontend/particle-preview/components/silver-particle-halo.tsx), preserving its particle buffer, time and silhouette mask. This reduces calculated pixel allocation without altering the approved disc shape. The trade-off is lower internal resolution while Efficiency is selected; normal Balanced/Cinematic quality is restored by the same resize path. Do not infer host memory savings or lower Qwen admission budgets from pixel arithmetic alone.

**Current resource decision, 2026-12-09:** retain the Qwen3 1.7B 3,072 MiB provisional estimate, 512 MiB request allowance and 4,096 MiB protected reserve because the owner-approved [preflight](../../scripts/acceptance/i02_owner.py) was denied before any model allocation. A smaller `num_ctx` changes the [Ollama request](../../backend/app/models/ollama_client.py), but cannot prove a smaller cold peak without a permitted run. Keep the shared Ollama daemon and other sessions untouched. Wake the app-owned [KokoroWorker](../../backend/app/voice/neural.py) on request completion to release it promptly under pressure; the trade-off is a later cold Bella startup if pressure persists.

**Current core-usability decision, 2026-12-09:** keep workspace navigation separate from conversation execution in [MosaicDashboard](../../frontend/particle-preview/components/mosaic-dashboard.tsx), and render the existing Chat state in [FocusConversation](../../frontend/particle-preview/components/chat/focus-conversation.tsx). For orb movement, reuse native `start_dragging` with a bounded pointer-position fallback through the fixed [native control](../../src-tauri/src/assistant.rs). The earlier Tauri drag capability is removed because macOS can report native drag success without a current mouse event in the asynchronous callback. Trade-offs: position fallback needs validated coordinates and physical owner verification; the existing [ResourceManager](../../backend/app/resources.py) budgets stay unchanged until cold/warm peaks are measured.

**Bounded desktop actions, 2026-12-08:** retain the ordinary text-only [Chat transport](../../frontend/particle-preview/lib/chat/transport.ts) for open-ended requests; send only exact [deterministic intents](../../backend/app/desktop_actions.py) to a separate, private [action route](../../backend/app/api/desktop_actions.py). Both paths share the canonical [ConversationStore](../../backend/app/conversations.py). `ToolExecutor` still owns validation, permission, audit and single-use approval. This avoids sending arbitrary model prose to macOS or treating an unverified Music state as success. Trade-off: supported phrases are narrow and catalog playback is unavailable. Owner physical acceptance is open.

**Trusted debug desktop (`025faaf`):** use the existing Next server as the credential boundary. [Keychain identity](../../scripts/native/keychain.py) derives a fresh launch authority; [native code](../../src-tauri/src/main.rs) puts it only in an HttpOnly cookie in a nonpersistent store. [Server validation](../../frontend/particle-preview/lib/integration/desktop-session.ts) enforces expiry; Chat/productivity scopes remain distinct. Keep owner data disposable until native provisioning, storage and signed-app security gates pass. Optional biometric application lock is still absent.

**Native voice policy:** code `8f71664` pins Kokoro `af_bella`/English/speed 1.0 in the app-owned native profile and same-origin transport. The proxy rejects a macOS or fallback receipt rather than silently changing the approved voice. The original [KokoroWorker](../../backend/app/voice/neural.py) retains admission, cancellation and a persistent owner-scoped lock while database/runtime data stay disposable. This is native acceptance policy, not a new TTS engine.

**Audit decision (2026-12-07):** classify capability at the complete native path—`FeatureWorkspace` or `ProductivityWorkspace` → enumerated Next route → FastAPI service → durable state or device → owner evidence. The [matrix](../integration/FEATURE_TRACEABILITY_MATRIX.md) keeps a backend endpoint from being mistaken for a native user feature. This is a tracking decision, not an architecture/runtime change.

**I11 recovery decision:** keep the Python venv inside the ignored, permanent native worktree and derive its path from Rust's compiled repository root in [start_managed_services](../../src-tauri/src/main.rs). The canonical Homebrew Python check and app-owned service boundary remain. Temporary directories stay limited to disposable per-launch data. [Owner procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 acceptance boundary:** keep one [supervisor](../../scripts/acceptance/i11_native_services.py) for fixture and real modes, selected by mutually exclusive explicit native flags. Real mode uses [closed settings](../../scripts/acceptance/i11_native_real_backend.py), an owned temporary database and the same Next transport. Missing Ollama/model metadata fails startup; there is no fixture fallback. This is debug acceptance, not signed packaging. [Procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**I11 debug choice:** pass prebound loopback sockets to the existing dynamic Next and FastAPI services so another process cannot take a released port between validation and launch. Require a separate signed runtime manifest before packaged release; the present [supervisor](../../scripts/acceptance/i11_native_services.py) checks only debug paths. [Rationale and limits](../spikes/I11_SECURE_DESKTOP_INTEGRATION.md).

This explains the decisions in [DECISIONS.md](../DECISIONS.md) and the source.
**Recorded** means an existing decision/PR states it. Alternatives below are
**reconstructed comparisons**, unless explicitly described as evaluated; they are not
claims that every alternative was experimentally tried.

## One modular backend (recorded, Phase 1)

[create_app](../../backend/app/main.py) assembles configuration, routes and adapters in
one process. Modules keep responsibilities separate without network services for every
feature. Microservices would add deployment, authentication and failure modes before
there is evidence they are needed. Trade-off: a backend crash affects all its modules.

## Adapter around local inference (recorded, Phases 1–2)

[OllamaClient](../../backend/app/models/ollama_client.py) owns HTTP details and translates
failures into typed exceptions. Routes need not know Ollama's wire format. Direct calls
scattered through routes would be shorter initially but harder to mock and change.
Local inference avoids an external processing dependency; it still consumes local memory.

## SSE and bounded context (recorded, Phase 2)

SSE carries named events over one HTTP response. It fits incremental server-to-client
answers; WebSockets would support bidirectional messaging but need more lifecycle logic.
[ConversationStore.context](../../backend/app/conversations.py) bounds message count,
not exact tokens. A fixed count is simple but does not guarantee a fixed memory/token cost.

## Executor as the action boundary (recorded, Phase 3)

[ToolExecutor](../../backend/app/tools/executor.py) validates and authorizes model-selected
and direct API calls alike. Model prose cannot become a command. Launch approvals are
short-lived, argument-bound and single-use. A permanent blanket approval would reduce
friction but lose per-action consent. OS process permissions still limit the strength of
this application boundary; it is not a full operating-system sandbox.

## SQLite and explicit memory (source/PR evidence, Phase 4)

[Database](../../backend/app/database.py) supplies one serialized connection, transactions
and schema versioning. SQLite removes the need for a database server. JSON files would
need custom atomic updates and relationships; a server database adds operations.
Keyword retrieval in [retrieve_memories](../../backend/app/api/personal_data.py) is small
and inspectable; embeddings add models/indexes and belong to later scope. Curated memory
requires an explicit API write rather than automatically promoting conversations.
SQLite is unencrypted; a thread lock does not coordinate multiple backend processes.

## Persistent isolated neural worker (recorded, Phase 6)

[KokoroWorker](../../backend/app/voice/neural.py) keeps the existing MLX environment
separate from backend dependencies. One child reuses model/pipelines over bounded private
JSONL pipes. A process per sentence repeats startup; an HTTP TTS service needs a new
authenticated boundary. Trade-offs: IPC validation, restart and cancellation complexity.
The worker is an adapter within the monolith, not a separately deployed microservice.

## Two explicit speech safety modes (recorded, Phase 6)

[stream_chat](../../backend/app/api/intelligence.py) emits tool-free segments during
generation only when tools are explicitly disabled. Tools-on waits for completed
orchestration. This costs latency but prevents a provisional model preface from sounding
like an executed action. Clients consume `speech_segment`, never raw token events.

## Preserve measured reality (recorded, Phase 6)

The cached repository's BF16 name conflicts with its F32 tensor header. Preserve shared
assets and report dtypes rather than silently converting. Explicit reasoning levels are
validated against installed Ollama metadata; no unreliable automatic classifier was added.
Half-duplex capture avoids feedback while full-duplex/echo cancellation remains absent.


## Separate rejection, crash and cleanup (verified Phase 6 reliability change)

[VoiceDiagnosticError](../../backend/app/voice/diagnostics.py) carries fixed categories and
numeric evidence. Admission/queued-timeout rejection preserves a healthy worker, while
memory limits, idle release and in-flight cleanup remain. Unused MLX cache is released;
live model/pipelines stay reusable. This supports investigation without transcript logs
or assuming that an exit signal proves OOM.

## Validate input without inventing meaning (verified Phase 6 change)

The existing Base/runtime failed synthetic Hindi checks even with forced hi. Unproven
prompt/backend tuning was not adopted. Script validation and opt-in preview reject uncertain
input before chat. Trade-off: the user must re-record or type; script checks cannot establish
meaning. Evaluating a replacement needs separate evidence and model-download approval.

## Correct language outside action orchestration (verified Phase 6 change)

[repair_response](../../backend/app/voice/response.py) rewrites the withheld tail at most
once, with tools disabled, a 30 s bound and the remaining orchestration budget. The entire
correction is validated before speech. No tool/approval retry, history rewrite or duplicate
turn occurs; original chat text remains. Valid speech streams normally. A correction costs
latency and cannot guarantee semantic equivalence; deterministic action notices are localized.
VAD changes similarly trade pause tolerance for endpoint delay, with separate clocks.

## Prefer Small fidelity and completed-orchestration playback (Phase 6 closeout)

**Owner-provided experiment:** the same 9.495 s Hindi recording took Small 3.268 s total
versus Base 0.905 s, but Small retained Hindi and the intended question. Base returned
English and lost content. Small costs about 465 MiB instead of141 MiB; correctness on
this clip mattered more than faster wrong input. This does not prove universal accuracy.
Existing files are reused; the provider interface and fixed-argument boundary stay unchanged.

Tools-on with low reasoning is recommended for practical operation. It waits for completed
orchestration, preserving approvals and avoiding the overlap path where static/repetition/
echo-like symptoms were reported. Their absence in a later tools-on run is correlation,
not a confirmed root cause or permanent fix. Preview remains optional. Scope/performance
limits move to Phase 12 explicitly; no permissions, memory limits or tests are waived.


## Current follow-up: deterministic facts and conservative audio release

**Decision made in this update:** centralize reviewed identity facts in a frozen dataclass
and common identity questions in `identity_intent`/`identity_answer`. A model-only system
prompt can hallucinate its name/provider; deterministic routing gives exact facts without
reading private memories. Trade-off: finite paraphrase coverage. Style remains configurable,
identity editing requires reviewed source configuration, and no new admin API is invented.

Use `ApplicationPolicy.context`/`output` at shared boundaries rather than only a prompt.
Known secret redaction and identity heuristics complement deterministic authentication/
authorization; they cannot prove universal semantic or injection safety. A full multi-user
permission/classification engine is deferred. Private remains the default classification.

Reuse existing `Segmenter`, worker and queues. Add unique ordered packets, backpressure,
a bounded Balanced prebuffer, one stream per turn and an output lease. Rejected alternative:
reopening a stream per sentence. Large engine/callback/full-duplex refactoring would expand
scope without acoustic evidence. Stable remains default; tools-on waits for orchestration
in every mode. This trades startup latency for safe actions and conservative rollout.

## Phase 7 decisions made during this implementation

Use existing SQLite plus NumPy batches instead of a vector server or SQLite native
extension. Exact cosine is O(Nd) with a 128-vector batch/candidate heap and hard 50k-row
cap; simplicity matters for a personal KB, while cap-scale performance remains unmeasured.
Use FTS5 plus RRF (k=60) rather than adding unlike score units. No reranker needed by the
six-query sanity fixture; that is not evidence against all future reranking needs.

Keep extracted pages alongside chunks for reindex/traceability, but never copy original
binary files/paths. A model key includes digest, dimension and prefixes; changing it
requires reindex. Atomic publication and cascading FTS/cache cleanup preserve consistency.
Parser children allow timeout/RSS/CPU enforcement and avoid PDFium cross-thread calls.
Use pypdf first; explicitly opt into existing local OCR only for blank pages (max five).

Choose 500 estimated tokens/75 overlap as a starting point after synthetic 400/500/600
chunk trials, not an accuracy optimum. Use a fresh scoped RAG prompt, excluding automatic
memory/old collection replies, with evidence and 6000-input/8192-context bounds. Deterministic
identity still bypasses retrieval. RAG cannot execute tools; explicit path ingestion is a
hidden registered capability through the existing executor. Backend source metadata is
independent of model citation compliance; provided context is labeled separately from
model references. No heuristic alone grants permissions or proves semantic entailment.


## Phase 8 project intelligence — 2026-11-29, draft

Use Python AST without executing source; unsupported languages are labeled text. Store only extracted syntactic contains/import relationships, not a claimed complete call graph. Reuse Phase 7 cache/vectors/FTS and switch managed project generations atomically. Hash unchanged text for embedding reuse; changed refresh still reparses source, a documented trade-off. Isolate project collections, records and tagged history before prompt construction.

Do not trust repository Git config. Copy bounded metadata/eligible text into a private temporary view with a generated config and fixed read-only argument lists; this costs disk/time and restricts supported Git layouts. Optional GitHub uses fixed HTTPS GET resources, numeric pagination, cache/backoff and configured local credentials; no automatic connection or writes. Keep a read-only provider Protocol for future MCP adapters, not an implemented Phase 9 feature. Owner task/memory provenance is explicit; no LLM completion or permissions inference.

## Phase 9 plugin architecture

Choose short-lived stdio sessions with pre-parse frame bounds. Pin reviewed executable/script content and expose a restricted final MCP 2025-11-25 handshake subset. Separate enablement from capability fingerprint review and fresh exact-argument approval. Limit model-visible tools and isolate an external call from secondary actions. Keep HTTP deferred until an endpoint/transport policy exists.

## Phase 10 — one scheduler and explicit action authority

Use a kernel lock beside the SQLite file for ownership, a unique occurrence key to
reserve each slot, and atomic schedule advancement to avoid replay. Use a small
sequential action vocabulary to keep validation and recovery understandable. External
calls require fresh approval and get a durable uncertainty marker. SQLite transactions
cannot promise exactly-once behavior outside SQLite. See [automation](../AUTOMATION.md).


## Pre-Phase-11 audit

Check authority at the transport, tool, approval and result boundaries. Keep a current schema guard and path checks on opened descriptors. A scheduler-only lock cannot safely promise full backend writer isolation.
See [the audit study guide](phases/SYSTEM_AUDIT.md).


## Phase 10.5 audit closure

A private POSIX companion inode coordinates the entire persistent backend. Guest chat uses a distinct bearer and stateless public prompt. A local-only Ollama daemon is a deployment prerequisite.
See [the study guide](phases/PHASE_10_5_AUDIT_CLOSURE.md).

## Phase 10.7 unreleased remediation

**Current decision:** bound stream delivery and close its async producer on
interrupted send, while each task releases only its own inference lock.
SQLite-only keyword retrieval does not need the model lock. Keep Stable
playback as default because short generated WAV checks do not establish
physical continuity. The negative Whisper prompt/beam trial did not justify
a decoding change. See [Phase 10.7](phases/PHASE_10_7_REMEDIATION.md).

## Phase 10.8 live verification

**Verification finding:** brief busy responses can occur immediately after a TCP client closes while producer cleanup completes. Check subsequent guest inference before declaring a leak, and keep an overall deadline. Keyword SQL retrieval stayed independent of the model lock, while project-managed collections remained inaccessible to the ordinary knowledge route. No architecture changed during Phase 10.8.

## UAT-10 native microphone recovery

Choose one fresh microphone process per utterance. A blocked native thread can outlive a Python timeout; the parent can terminate/reap a process it owns. A persistent stream retains microphone resources beyond the utterance and could preserve damaged native state. Success requires clean child exit. Playback isolation remains separate because this sample concerns microphone stopping.

See [the 20-topic guide](phases/UAT_10_CAPTURE_RECOVERY.md). Physical owner acceptance remains pending.

## Phase 10.9 reliability

Use explicit idempotent Music play/pause requests with fresh approval instead of inferring a toggle from uncertain state. Stop on a failed action and retain prior receipts. Keep narrow input normalization and no batch dispatch. Retain native playback architecture until an output stall is reproduced. Speech detection, enhancement and AEC require separate evidence.

## Phase 10.9.1 RAG compatibility

Use architecture-specific show metadata and no cache so model switches/replacement cannot retain stale verification. Preserve the 8192 window; reserve 2048 output and bound the assembled prompt. Metadata-only status does not run embeddings or mutate sources.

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

**Current decision:** retain the existing OCR architecture and safe public error
categories. The runner rejects a static tensor shape before inference, so a
larger timeout, unrelated model eviction or different segmentation is not a
justified fix. Prefer owner-reviewed upstream runtime/artifact compatibility
work. Do not relabel the model architecture or edit weights to bypass loading.

Source files, commands, measurements, limitations and owner exit criteria: [evidence report](../audit/PHASE_10_9_2_OCR_INVESTIGATION.md). Phase 11 remains NO-GO.

## Phase 10.9.3 — Stage 1 compatibility research

**Proposed, not executed:** keep 0.24.0 and import native glmocr BF16 separately. Current BF16/latest and Q8_0 use glm4, so precision changes alone are not justified. Use explicit renderer/parser metadata on local creation; a later shared-alias promotion needs its own approval. Avoid proxying or rewriting working application code.

[Research, source links and approval gates](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 2 — verified isolated candidate

**Verified correction:** the native artifact works on existing Ollama 0.24.0
for the tested image. **Proposed next step:** owner startup-only OCR setting,
unchanged glm-ocr:latest default and existing local/vision/auth/lock safeguards.
This supersedes the initial shared-alias promotion idea. No selection API,
proxy, new service or application change was implemented.

[Source, full metrics, harness evidence and integration options](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 3 — configurable integration verified

**Implemented:** frozen owner startup setting with glm-ocr:latest default.
Selection is not writable through chat/memory/API and does not rewrite a shared
alias. A small shared local_model_name validator runs in Settings and the
knowledge-client boundary. Exact installed-name lookup, vision/local metadata,
locks, timeouts and output bounds stay intact. Names are not normalized or
silently replaced. Broader orchestration changes were unnecessary.

[Implementation/source links, full evidence and physical handoff](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## 2026-12-04 — physical Test 1 HTTP and terminal boundary follow-up

**Implemented decision:** explicit model metadata wins; only absent metadata may
use native GPT-OSS architecture plus advertised thinking capability to recover its
documented low/medium/high contract. A tag-name heuristic, silent fallback and
removing validation were rejected. HTTP failure bodies are read within their
stream context and bounded to 8 KiB, then reduced to safe categories. Terminal
submission assembly precedes normalization; otherwise input() has already split
pastes. Use existing standard-library termios/select, preserving canonical editing
and signals instead of adding a full editor or dependency. A 50 ms unbracketed
quiet boundary is conservative and cannot classify arbitrarily slow input.

[Focused investigation and evidence](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md). Phase 11 remains NO-GO; PR #10 draft.

## 2026-12-04 — Hindi accuracy OPEN and paste display observation

**Retained boundary:** accepting preview text authorizes a turn; it does not
certify STT accuracy. Script validation must not be advertised as semantic
validation. Never silently replace recognition with an LLM repair to claim a pass.
Recognition options and terminal marker rendering are separate issues; no new
implementation was chosen here. Keep language pinning, preview rejection, privacy
and whole-paste safety intact while planning later bounded comparisons.

[Owner evidence, local inspection, primary sources and limits](../audit/PHYSICAL_HINDI_STT_OBSERVATION.md). PR #10 draft; Phase 11 NO-GO.

## 2026-12-04 — separate Hinglish failures and repair uncertainty

**Retained distinction:** STT language mapping and LLM response language are
different controls. Existing hi mapping preserves the latter's hinglish selection;
its recognition effect remains a hypothesis. Response repair is bounded/tool-free
and does not replace original conversation history. Its warning is emitted before
completion, so outcome/played-audio evidence must be tracked separately. No policy,
identifier normalization or repair redesign was chosen here; proposed changes
belong to a later owner-authorized consolidated remediation task.

[Owner provenance, source functions and limits](../audit/PHYSICAL_HINGLISH_ATTEMPTS.md). Findings only; PR #10 draft, Phase 11 NO-GO.

## 2026-12-04 — completion evidence and MVP-first planning

**Proposed work boundary, not an implemented redesign:** independent resource/
English MVP modules may be developed on a dependent WIP branch with disposable
data after scope is established. Relevant security/privacy/integrity/crash proof
must precede affected integration; unverified privileged paths remain disabled.
The branch does not waive Phase 10/11 or production gates. Keep main/PR #10/release
tags unchanged. Resource scope overlaps Phase 11 and needs explicit scoped MVP
authorization, not a semantic bypass by renaming a branch. Reuse verified evidence
and focused checks; do not restart broad audits for documentation updates.

[Completion source](../audit/PHYSICAL_HINGLISH_ATTEMPTS.md#attempt-2-completion-update--one-event-no-recognition-pass); [short dependency roadmap](../ROADMAP.md#proposed-mvp-development-sequence--planning-only). PR #10 draft, Phase 11 NO-GO.


## Resource foundation — opt-in coordination, explicit ownership

**Current decision:** inject one ResourceManager into existing adapters; use
reservations and existing inference lock, not a new service. Keep shared-daemon
retention unchanged and never adopt preexisting models. Exclusive flag is an
operator assertion requiring dedicated-runtime verification before activation.
Return safe deferral codes before index publication; retry optional condition
polls without replaying actions. [Rationale/limits](phases/MVP_RESOURCE_FOUNDATION.md).


## Explicitly disable ambient native request telemetry

Confirmed CI logger-call incompatibility exposed implicit FastAPI instrumentation.
Use application-level `telemetry` configuration to disable native tracing, metrics,
logs, operation spans and automatic exporter setup. Do not pin/downgrade the owner's
packages or enable cloud instrumentation to fix it. MOSAIC's authenticated resource
API and sanitized tool audit are separate. Synthetic ambient-provider regression
ensures health/auth requests do not reach the incompatible request-logger path.


## No speculative budget reduction; file-first Capture

**Current decisions:** keep lumped model estimates/reserve while their runtime/KV
components are uncalibrated; document conservative in-flight double-buffering.
Do not subtract overlapping unified-memory views or pick a faster model without
measurements. Preserve default reasoning; explicit off requires verified local
boolean capability. Capture reuses the 30-second endpoint and gives each local
STT process its own reservation. Save verbatim overlap chunks in an explicitly
requested private artifact; audio coverage cannot stand for word completeness.
[Code/limits](phases/MVP_CAPTURE.md).


## Continuous Core: one input owner, raw evidence and strict derived overlap

Use existing worker cleanup/reaping, separate no-silence-endpoint loop and one
microphone lease for new utterance/Core workers. Bound queue to four; stop on
backpressure. Flush/fsync owned audio before STT, raw text before deleting success.
Default pending-audio cleanup, explicit recovery retention; crash leftovers require
manual cleanup. Dedupe only exact whole segment times/text with matching shared PCM,
never raw words or fuzzy suffix matches. Versioned content-free events stay separate
from private transcript reads. [Source/trade-offs](phases/MVP_CAPTURE.md).


## Raw evidence first, format proposals second

Keep source/hash references and immutable derivative revisions in private artifacts,
not another notes database. Reuse existing model/HTTP auth/policy/admission/locks;
no conversation, tools, memory/RAG or automatic tasks in formatting. Coverage counts
every source/annotation once; strict lexical checks preserve content/numbers/terms.
Large grammar changes need owner edits. Keyword topic headings organize full text,
never summarize it. Do not overwrite owner-edited notes with later formatting.
[Implementation](phases/MVP_CAPTURE_PROCESSING.md).

## Canonical personal library and approved notifications (current choice)

[Library](../../backend/app/personal/library.py) extends canonical notes through
companion tables/triggers so old and new APIs agree. Explicit semantic indexing
keeps save/search usable without model RAM. [Tasks.approve](../../backend/app/personal/tasks.py)
binds a disabled existing Notify definition before enabling it. Edits revoke the
grant; generic automation routes cannot bypass the task. This avoids duplicate
storage/background loops; inbox delivery is narrower than native notifications.
[Trade-offs](phases/MVP_PERSONAL_KNOWLEDGE_PRODUCTIVITY.md).

## Source-derived contract, no new runtime API (current choice)

[export_frontend_contract.build](../../scripts/export_frontend_contract.py) reads
OpenAPI/dependencies and source AST plus actual VoiceEvent/CaptureEvent dataclasses.
It never enters lifespan. Keep untyped response/schema gaps visible rather than
inventing a duplicate typed architecture. Same-origin transport stays unchanged;
a hosted v0 preview needs future reviewed desktop integration, not permissive CORS.
Native callbacks are not fictional HTTP endpoints. [Reference](../FRONTEND_BACKEND_CONTRACT.md).

## Register before waiting, keep idle truthful

Move existing _connected around voice lock/admission scopes; preserve serialization
and resource checks. Use a fresh transcription session tag and existing cancel API.
Retain error while transport/capture is still releasing. No second registry or
shortened inference deadline. [Code](../../backend/app/api/voice.py).

## I01 integration foundation (2026-12-05)

See the [20-topic source-linked I01 guide](phases/I01_INTEGRATION_FOUNDATION.md) and [integration evidence/security boundary](../integration/I01_FOUNDATION.md). Backend base e5b71a7, frontend 6e2db1e; only health/auth/runtime/discovery/resources are connected. No Phase 11 acceptance, merge or release is claimed.

## I02 local text chat (2026-12-05)

[Source-linked 20-topic guide](phases/I02_CHAT.md), [I02 evidence](../integration/I02_CHAT.md) and [resource admission investigation](../integration/I02_RESOURCE_ADMISSION.md). Decision: keep admission thresholds unchanged because the observed deferral was protective and there is no cold-load calibration evidence.


## Isolate a provisional lightweight model profile (2026-12-05)

Keep `Settings.model_profiles` empty by default. The owner harness supplies a temporary
Qwen3 1.7B profile and adds its 3,072 MiB estimate to a copied resource map, while the
4 GiB reserve and 512 MiB request budget remain enforced. Set `num_ctx` per request and
reject accumulated prompts before dispatch. This makes context explicit without changing
the production primary model or existing model budgets. The 3 GiB estimate includes a
calculated 448 MiB FP16 KV cache at 4K and about 1,328 MiB unmeasured runtime margin;
only cold-load measurement can calibrate it. [Trade-offs](phases/I02_LIGHTWEIGHT_MODEL.md).


## Present sanitized authentication recovery guidance (2026-12-06)

Keep the 256-bit page-memory grant, 15-minute expiry, same-origin checks, and explicit
revoke unchanged. Translate `unlock_rejected`, `chat_locked`, backend `unauthorized`, and
origin `forbidden` into distinct user actions. Clear stale local capability/history after
an authorization failure. If a stream ends incomplete, check the grant with a read-only
session request before labeling it expired; never retry inference automatically. Keep the
owner-supplied unlock subreason out of logs and recognize that the existing generic response
does not distinguish byte mismatch from rate-limit/capacity failure.

## I02 isolated direct-answer profile and empty-turn guard — 2026-12-06

For the owner Qwen3 1.7B conversational profile, set top-level Ollama `think: false` through `ModelRuntimeProfile.disable_thinking`. The default remains unchanged for other models. Reject a terminal stream with no visible assistant content before `ConversationStore.append_turn`; emit sanitized output-limit, reasoning-only or empty-response codes. This preserves the 128-token budget and keeps resource admission active. See [request profile](../../backend/app/core/config.py), [stream guard](../../backend/app/api/intelligence.py) and [I02 evidence](../integration/I02_CHAT.md).

## Versioned admission decisions — 2026-12-06

[ResourceManager.model_decision](../../backend/app/resources.py) is shared by the actual admission path and read-only advisory assessments. A decision records the fresh sample and all arithmetic terms; an assessment never reserves or loads. `admission_diagnostics.version=1` under owner-authenticated `/resources` is decoded through a bounded whitelist in [frontend server](../../frontend/particle-preview/lib/integration/server.ts). This exposes the exact reason without prompt or credential data. Keep current budgets until repeated cold/warm evidence supports a review.

I02 calibration decision (pending evidence): keep [ResourceManager](../../backend/app/resources.py) budgets intact while the isolated owner harness compares explicit context sizes and cold/warm requests. See [campaign](../integration/I02_CALIBRATION_CAMPAIGN.md).

I03 preparation decision: [VoicePorts](../../frontend/particle-preview/lib/voice/session.ts) inject hardware and network boundaries so the lifecycle can be tested without activating devices or exposing credentials. Concrete adapters wait for I02 acceptance.

## Playback-gated I03 Speaking state — 2026-12-06

[VoiceSession](../../frontend/particle-preview/lib/voice/session.ts) keeps `synthesizing` and `playback_ready` separate from `speaking`. Only the playback port's `onStarted` event may enter Speaking, so text or synthesized bytes cannot falsely animate audible output. The [fixture panel](../../frontend/particle-preview/components/voice/fixture-panel.tsx) uses the same state for avatar/orb while live device ports remain absent.

## I04 typed bridge without invented HTTP controls — 2026-12-06

[CaptureSessionPort](../../frontend/particle-preview/lib/capture/integration.ts) models the existing local Python lifecycle, but registers no route and grants no device access. A future reviewed native bridge must preserve authentication, private journal isolation, pending acknowledgments and cancel cleanup. The current [fixture](../../frontend/particle-preview/lib/capture/fixture.ts) is memory-only. See [integration matrix](../integration/I04_CAPTURE_MATRIX.md).

## Separate private productivity grant — 2026-12-06

I05 uses [auth.ts](../../frontend/particle-preview/lib/productivity/auth.ts) to require a separate 15-minute owner grant rather than broadening I02 chat authority. [operations.ts](../../frontend/particle-preview/lib/productivity/operations.ts) enumerates paths and fixes manual task origin and keyword-only Knowledge search. The default [fixture](../../frontend/particle-preview/lib/productivity/fixture.ts) is empty and in memory. No automatic AI proposal/reminder operation is exposed.

## Personal alpha state and capability boundary

The [dashboard](../../frontend/particle-preview/components/mosaic-dashboard.tsx) uses chat phase for real text presentation and one `useVoiceFixture` session for the explicitly active fixture, with playback-start controlling Speaking. The [capability model](../../frontend/particle-preview/lib/integration/capabilities.ts) labels status only; it cannot authorize actions. I02 chat and I05 productivity retain independent expiring grants. See [integration provenance](../integration/PERSONAL_ALPHA_CANDIDATE.md).

## Conditional native shell decision

Keep the existing dynamic Next/Python split and test Tauri as a narrow macOS
window host; [main.rs](../../src-tauri/src/main.rs) grants no native commands.
Do not choose a production shell yet: the [one-run comparison](../spikes/I11_PERSONAL_ALPHA_NATIVE.md)
shows WebKit frame cadence and minimized CPU need work. Electron remains an
unmeasured fallback. A native process supervisor must own fixed executables,
private credential flow and cleanup before private use.
# I11 conditional native decision — 2026-12-06

Keep Tauri as a conditional host for the existing Next/Python architecture.
The debug fixture supervisor and per-launch HMAC readiness demonstrate a narrow
process boundary, while the native face still measures below Chrome and the
runtime security checks remain open. Electron remains an unmeasured fallback.
See [ADR](../architecture/I11_DESKTOP_SHELL_ADR.md) and the
[follow-up record](../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md).

## I03 debug voice boundary — 2026-12-07

Reuse the [one-utterance VoiceSession](../../frontend/particle-preview/lib/voice/session.ts) and existing [I02 chat state](../../frontend/particle-preview/components/chat/state.tsx). The explicit `--voice` native mode permits only microphone access; the [same-origin proxy](../../frontend/particle-preview/lib/voice/transport.ts) keeps the backend bearer secret server-side and accepts fixed operations. Web Audio is sufficient for an owner-controlled English spike, with its deprecated ScriptProcessor and physical timing left for later evaluation. No production permission decision is implied.

## I03 playback recovery boundary

Keep native permissions and CSP unchanged. [browserAudio](../../frontend/particle-preview/lib/voice/live-audio.ts) retains Audio ready after `NotAllowedError` and retries `play()` only on an owner click; [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts) still enters Speaking from `playing`. A local fixed-phrase speaker test and cached response replay use the same authoritative session abstraction. Autoplay as the owner-run root cause remains unconfirmed.
## Unreleased native decision: [`Presentation::control`](../../src-tauri/src/assistant.rs) moves one WebView between two window hosts, preserving one React/Chat/VoiceSession instance and one service stack. A second renderer would split session and audio state. The compact window is transparent; always-on-top is an explicit session-only owner choice. [`SpeechEndpoint`](../../frontend/particle-preview/lib/voice/endpoint.ts) detects bounded speech energy only after owner activation; it is not a wake-word recognizer or an idle microphone service. Owner acceptance is pending.


## Personal persistence correction — 2026-12-11

Reuse the existing SQLite database and exclusive backend lease. Default trusted desktop sessions to personal storage; explicit developer data remains ephemeral. Personal WebViews retain existing preferences, while credentials and single-use approvals remain fresh. See [recovery procedure](../integration/I11_PERSONAL_DATA_RECOVERY.md), [source](../../scripts/native/recovery.py) and [focused fixtures](../../scripts/native/test_personal_recovery.py). Base revision: `9c0208a`; no owner import or native launch performed.


## Latency checkpoint A/B — 2026-12-11

[Chat controller](../../frontend/particle-preview/components/chat/state.tsx) now delivers the persisted completion before epoch-guarded background history refresh; [compatibility](../../frontend/particle-preview/lib/chat/compatibility.ts) validates service instance/revision before reusing schema checks. [Notes regression](../../backend/tests/test_latency_integration.py) verifies durable retry identity and backend restart readback; no physical latency measurement or owner record was used. Base `4c5edb8`; no main merge/tag. See [project state](../PROJECT_STATE.md).


**Sentence/scheduling continuation — 2026-12-11:** Keep one non-preemptive inference slot and one VoiceSession. Interactive waiters precede deferrable queued work; Stable remains default and Balanced is session-only opt-in. Reuse Segmenter and Kokoro, not a second engine. Sources: [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts), [scheduler](../../backend/app/models/scheduling.py), [fixtures](../../frontend/particle-preview/tests/sentence-voice.test.mjs), [owner procedure](../integration/I03_VOICE_PREPARATION.md). Base `72f3633`; no main merge/tag.


**Native owner-session preparation — 2026-12-11:** Preserve ephemeral per-launch app selections separately from durable owner selections. Reuse private Chat authority for local numeric diagnostics; no new action or model authority. Sources: [launcher](../../scripts/acceptance/i11_native_owner_launch.py), [native supervisor](../../src-tauri/src/main.rs), [timing boundary](../../frontend/particle-preview/lib/voice/timing-transport.ts), [fixture](../../frontend/particle-preview/tests/voice-timing-transport.test.mjs). Base `9b14bc5`; one launch is approved but not yet used; no physical acceptance or main merge/tag.


## N00 audit — 2026-12-15

Proposed decision: use native device ownership, an authenticated adapter around existing CaptureSession, existing Library/SQLite, and optional provider adapters. MCP is not the primary transcription or Notes storage path. Decision awaits implementation approval.

See [N00 report](../audit/N00_NOTES_SPEECH_ARCHITECTURE.md) and [learning guide](phases/N00_NOTES_SPEECH.md).


## N01 recovery-first — 2026-12-15

Use recovery-first scope because CaptureSession and WebView VoiceSession have no shared cross-process microphone lease. Do not expose live capture until ownership/cancellation is enforced. Reuse NotesBundle and Library; no new database.

[Implementation](../integration/N01_CAPTURE_NOTES.md) · [source guide](phases/N01_CAPTURE_NOTES.md).


## N01B — live Capture ownership

Use a persistent capability plus kernel lock across updated browser/Python paths; no TTL takeover. Browser cleanup is trusted ended-track evidence, not Python hardware attestation. Lost acknowledgments stay blocked. Python recovery needs holder and device PID/birth-time death proof.

[Implementation and boundaries](../integration/N01B_LIVE_CAPTURE.md) · [learning guide](phases/N01B_LIVE_CAPTURE.md).


## Independent product controls — 2026-12-16

Reuse NotesBundle.from_source plus CaptureImport/Library for externally inserted text; omit audio frame/timestamp claims. Store source rows and shortcut definitions in canonical schema-7 SQLite. Execution remains ToolExecutor-mediated with fresh approval, not saved authority.

[Implementation/owner gates](../integration/INDEPENDENT_PRODUCT_CONTROLS.md) · [source guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md).

- 2026-12-16 · [Personal alpha recovery](phases/INDEPENDENT_PRODUCT_CONTROLS.md#personal-alpha-recovery) — Start with one visible host. Delay orb reparenting until the trusted page authenticates. A service returning HTTP 200 alone cannot prove a window is usable.


- PA-REPAIR-01 · Inspect native screenshots using a disposable debug session. [Repair evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01).


- Dedicated Shortcuts · Use scoped keyboard recording and the same registered execution path for all sources. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts).


- PA-REPAIR-02 · Limit durable Always allow to the native personal command context. [Phase evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02).


- Persistent native wake · Use the existing supervised microphone worker and confirm only filtered candidates with Whisper. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-native-wake).


- Wake routing and idle capture · Keep optional Siri activation separate from independent wake capture and accept no external command payload. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#wake-command-routing-and-idle-capture).


## Master microphone shutdown

Use one [persisted lockout](../../backend/app/voice/wake_profile.py) with separate browser-track and native-lease evidence. Manual reactivation uses the current shutdown revision so an older request cannot undo a newer shutdown.


## macOS microphone coexistence

The [wake supervisor](../../backend/app/voice/native_wake.py) reacts to public device state. The on-demand option disables passive input and continuous rearming so coexistence does not depend on detecting another app.


## PA-REPAIR-03

Store the screen capture opt-in as an owner-only marker. Keep local Notes search and explicit synthesis on the same authorized library. Treat retrieved source text as untrusted data.


## PA-STABILIZATION-01

Use the native event identity to scope the global shortcut and the existing microphone lease for cleanup. Keep Notes editor drafts in the current trusted window. No new model, database or background process was added.

## PA-STABILIZATION-02

One mounted presence stage changes visual treatment across workspace navigation. The native orb remains a separate presentation host. Idle TTS release is an authenticated operation on the owned worker. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-02).

## PA-STABILIZATION-03

Use one live ambient stage for workspaces, with transparency on surfaces and blur only on the background face. Keep appearance choices separate from existing particle and voice state. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-03).

## Obsidian Cobalt

Keep the transparent native host and one mounted renderer. Collapse only the floating composer and its settings, with draft state owned by the dashboard. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#obsidian-cobalt).

## Autonomous desktop engineering checkpoint

Use the existing database and private productivity scope for Calendar. Preserve the native origin allowlist by selecting one fixed pair per authorized inspection launch. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#autonomous-desktop-engineering-checkpoint).
