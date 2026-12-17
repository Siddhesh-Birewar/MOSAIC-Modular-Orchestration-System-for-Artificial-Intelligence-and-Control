# Concept glossary

**Verified Notes receipt:** a private Notes [createNote](../../frontend/particle-preview/lib/productivity/client.ts) response with a record ID, required before a spoken save claim. **Spoken note intent:** a bounded explicit request recognized by [requestsVoiceNote](../../frontend/particle-preview/lib/voice/note-save.ts); ordinary Chat answers are not written automatically. **Uncertain write:** a request interrupted or lacking a receipt; the owner must inspect Notes before retrying. **Deferred wake:** the owner chose to hide the failed Arm UI while keeping tap-to-Listen; no always-on wake is accepted.

**Chat answer:** a conversation message, not automatically a Note. **Explicit note import:** the reviewed [Save to Notes](../../frontend/particle-preview/lib/chat/save-note.ts) operation requiring the separate productivity grant. **Chunked dictation:** [LongDictation](../../frontend/particle-preview/lib/voice/dictation.ts) records for at most five minutes and sends bounded 20-second WAV segments to local Whisper. **Personal data profile:** an explicit native launch mode using owner-held SQLite instead of the default disposable acceptance directory; no old data is migrated.

**Wake phrase gate:** the strict leading “Hey MOSAIC” check in [wakeCommand](../../frontend/particle-preview/lib/voice/wake.ts) that permits a recognized short command to enter the existing assistant. **Owner arming:** a per-app-session control that starts local microphone sampling; it is off by default and stops on hidden state/auth loss. **Speech endpoint:** local energy/silence timing in [SpeechEndpoint](../../frontend/particle-preview/lib/voice/endpoint.ts), which is not itself word recognition. Whisper transcribes only a voiced snippet after that gate.

**Due date:** a stored instant for sorting and displaying a manual Task, converted from local input to offset-aware UTC by [task-date](../../frontend/particle-preview/lib/productivity/task-date.ts). **Reminder time:** a separate `remind_at` field in the [Task model](../../backend/app/personal/contracts.py) that can lead to an approved scheduler action; the current frontend explicitly sends null so a due date alone sends no notification.

**Archive filter:** a validated boolean passed by the [I05 plan](../../frontend/particle-preview/lib/productivity/operations.ts) to the existing note listing; it selects archived records without mixing them into active search. **Revision-checked restore:** the [backend archive route](../../backend/app/api/personal_library.py) flips that boolean only with the current revision, rejecting a stale update. These manual operations do not reserve a model.

**Canvas backing store:** the internal pixel grid of a displayed canvas, which can change while its CSS size and particle geometry stay fixed. **Adaptive tier:** the existing rendering-quality scale selected by frame timing; **Efficiency mode** is an explicit graphics choice that now caps silver-halo backing resolution. See [haloCanvasSize](../../frontend/particle-preview/lib/halo-canvas-size.ts). Fewer calculated pixels do not establish a measured reduction in Mac unified-memory pressure or Qwen's cold admission threshold.

**Cold admission gate:** a pre-load requirement including model estimate, one request allowance, other reservations and protected host reserve. **Warm admission gate:** the incremental request/reserve requirement when the named model is already resident. **KV cache:** context-dependent runtime allocation; changing `num_ctx` does not measure or automatically revise the cold estimate. **Owned-worker idle wake:** the app's [KokoroWorker](../../backend/app/voice/neural.py) checks pressure as soon as its request finishes and stops polling after its process exits. The 2026-12-09 [preflight](../../scripts/acceptance/i02_owner.py) measured admission conditions, not actual model or voice peaks.

**Stage-specific admission:** a fresh protected-memory decision at Whisper transcription, Qwen inference or Kokoro synthesis, each with its own incremental allowance and active reservations. **Point sample:** a read-only host reading taken outside a request; it does not establish the request's rejection stage or peak. **Native drag grip:** a separate orb hit region sending validated pointer coordinates to the existing native window drag call and bounded position fallback; it never invokes Listen. **Presentation state:** Focus or workspace selection, kept separate from the shared Chat execution state. See [ResourceManager](../../backend/app/resources.py), [orb grip](../../frontend/particle-preview/components/mosaic-dashboard.tsx) and [FocusConversation](../../frontend/particle-preview/components/chat/focus-conversation.tsx).

**Deterministic intent:** an exact reviewed phrase mapped to typed arguments without asking a model to invent a tool call. **Scope-bound ticket:** a short-lived pending approval tied to the private Chat grant; a different grant cannot decide it. **Execution receipt:** a result from the registered tool, with a truthful distinction between confirmed Music playback and an unverified operation. **Local Music library:** tracks visible to Music.app on this Mac; it is not the Apple Music online catalog. [Router](../../backend/app/desktop_actions.py), [action API](../../backend/app/api/desktop_actions.py).

**Device identity vs launch authority:** the Keychain seed identifies this local debug installation; a fresh random-derived credential authorizes one bounded launch. **HttpOnly:** browser code cannot read the native cookie, while same-origin requests can send it. **Scoped grant:** a separate expiring Chat or productivity capability, never blanket tool permission. **Normal presentation vs persistence:** removing developer clutter does not grant access to existing personal data. [Implementation](../../frontend/particle-preview/lib/integration/desktop-session.ts).

**Configured TTS provider:** the reviewed provider/voice/speed that native speech requests will use (`kokoro`/`af_bella`/1.0). **Last verified synthesis:** provider and voice confirmed on a completed audio response; it is empty before a real synthesis. **First playable audio:** time until the browser has a complete WAV, not necessarily physical audible onset. See [Voice panel](../../frontend/particle-preview/components/voice/live-panel.tsx).

**End-to-end feature:** a native user action with a connected transport, enforced authorization, real service/persistence or device result, and suitable acceptance evidence. **Fixture-only:** a deterministic sample or in-memory simulation. **Backend-only:** implemented service with no reviewed native UI transport. See [classification rules](../integration/FEATURE_INVENTORY.md).

**Warm admission:** the model is already resident, so its cold-load budget is informational and the additional model-load term is zero. The backend's available-memory reading already reflects residency; actual resident allocation bytes are not reported. See [model_decision](../../backend/app/resources.py) and [UI breakdown](../../frontend/particle-preview/lib/chat/resource-deferred.ts).

**Persistent development worktree:** a Git-linked checkout under a stable project directory; unlike a temporary checkout, it survives a routine restart. **Disposable runtime data:** per-launch SQLite, tokens and socket state intentionally removed after the owned services stop. See the [native supervisor](../../scripts/acceptance/i11_native_services.py) and [recovery procedure](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**Disposable real acceptance:** a genuine local backend and model runtime with a temporary database and fresh unlocks, unlike a synthetic response fixture. **Advisory resource assessment:** a pre-submit estimate; the backend repeats admission at submission. See [mode and sample](../integration/I11_NATIVE_REAL_ACCEPTANCE.md).

**Inherited listener:** a server receives an already-bound loopback socket from its supervisor, avoiding the gap between port checking and binding. **Nonce CSP:** a per-response random script token that lets reviewed Next scripts run while blocking unapproved inline scripts. See [supervisor](../../scripts/acceptance/i11_native_services.py) and [proxy](../../frontend/particle-preview/proxy.ts).

- **Modular monolith:** one deployed backend with separate internal modules.
  [main.py](../../backend/app/main.py) connects them.
- **API / HTTP:** a structured interface and request/response protocol. A route such as
  `/chat` is one entry point, not a model itself.
- **ASGI:** interface used by Uvicorn to run asynchronous FastAPI request handling.
- **Async/await:** lets a task yield while waiting for I/O. It does not automatically
  make CPU-heavy work parallel or safe to share.
- **Adapter / protocol:** code translating an external component into a narrow interface;
  [STTProvider/TTSProvider](../../backend/app/voice/providers.py) describe speech contracts.
- **Dependency injection:** supplying a dependency instead of constructing it everywhere;
  [create_app](../../backend/app/main.py) accepts test substitutes.
- **Token / context window:** model text units and the information available to inference.
  Message-count bounds in [context](../../backend/app/conversations.py) are not exact token bounds.
- **SSE:** named server-sent events over HTTP. [parse_sse](../../scripts/chat.py) reconstructs
  events; HTTP chunk boundaries are not necessarily sentence or tool-call boundaries.
- **Authentication / authorization:** proving access with a token versus deciding which
  action is allowed. A valid token alone does not authorize every filesystem path.
- **Schema validation:** checking fields/types/bounds before acting. See
  [StrictInput](../../backend/app/tools/schemas.py).
- **Prompt injection / untrusted context:** text may contain instructions that should not
  gain authority. Tool results and retrieved memories are data, not system instructions.
- **Canonical path / symlink:** the resolved path versus a filesystem reference to another
  path. [FileAccess](../../backend/app/tools/builtin/files.py) also opens without following
  symlinks; prefix text comparison alone cannot enforce a root.
- **TOCTOU:** time-of-check/time-of-use; a resource can change after validation.
  Descriptor-relative no-follow opens reduce filesystem races; they do not isolate the OS.
- **Digest / replay:** a hash binds approval to validated arguments; single-use expiry
  prevents reusing an old approval. See [ApprovalManager](../../backend/app/security/approvals.py).
- **Transaction / atomicity:** related database writes commit together or roll back.
  [append_turn](../../backend/app/conversations.py) stores user and assistant messages together.
- **Primary key / foreign key:** unique row identity and a checked relationship between
  tables. Cascading deletion removes dependent rows.
- **Migration:** a versioned schema change. [Database.migrate](../../backend/app/database.py)
  uses SQLite `user_version`; version 1 is current.
- **Parameterized SQL:** user values are bound separately from SQL instructions;
  [personal_data.py](../../backend/app/api/personal_data.py) uses `?` placeholders.
- **Keyword retrieval / RAG:** current curated memory uses lexical matching. A semantic
  document retrieval/generation system is later scope; keyword search is not embeddings.
- **PCM / sample rate:** digital amplitude samples and samples per second. Mono16k int16
  uses about 32,000 bytes/second before WAV headers.
- **RMS:** root mean square amplitude: sqrt(sum(x²)/N). Used for level/VAD events;
  [AudioDevice](../../scripts/voice.py) does not infer words from energy alone.
- **VAD / STT / TTS:** voice-activity detection, speech-to-text and text-to-speech.
  Silence detection, transcription and synthesis solve different problems.
- **Phoneme / viseme:** speech sound unit / visual mouth-shape unit. Actual aligned timings
  are unsupported and null; amplitude is not phoneme alignment.
- **IPC / JSONL:** inter-process communication / one JSON message per line. The neural
  worker uses private bounded pipes, not a new public HTTP service.
- **Backpressure:** a full bounded queue makes a producer wait or reject work instead of
  growing memory without limit. See [VoiceSession](../../scripts/voice.py).
- **Cancellation / half-duplex:** stop pending work and release resources / listen and
  speak at different times. Ctrl+C is supported; acoustic barge-in is not implemented.
- **Warm-up / RTF:** initialize lazy computation before serving / synthesis time divided
  by audio duration. Faster-than-real-time throughput can coexist with slow first audio.
- **F32 / BF16 / unified memory:** 32-bit float / 16-bit floating format / CPU and GPU share
  physical memory on this hardware. Repository names are not proof of actual tensor dtype.
- **RSS / MLX peak / swap:** process resident memory / MLX allocator peak / OS-backed memory
  moved to storage. They measure different things; see [benchmarks](BENCHMARK_HISTORY.md).
- **Regression test / integration test:** a controlled check for known behavior / a check
  involving real components. Mocked sound output cannot establish audible quality.
- **Commit / PR / annotated tag:** source snapshot / reviewable proposed merge / named
  milestone with metadata. Phase 6 closes through PR #4 and annotated v0.6.0; a draft
  branch alone was not a release. Phase 5 remains deferred.


- **Selected versus detected language:** a forced decoder setting is an instruction;
  its returned language label is not independent recognition evidence.
- **Script versus meaning:** Latin/Devanagari/unsupported alphabet checks can reject an
  obvious mismatch, but cannot prove recognized words or their meaning are correct.
- **Decoder hint:** text used to bias recognition. A neutral Hindi prompt failed the
  measured sample and was not adopted; it is not a verified transcription repair.
- **Admission versus execution failure:** not enough available memory can reject new work
  without implying a retained worker crashed. A queued waiter does not own active work.
- **Exit code versus cause:** a signal identifies how a process ended, not why; deliberate
  cleanup can produce the same code as an external kill. Inspect numeric evidence/stop reason.
- **Allocator cache versus live parameters:** clearing unused MLX blocks differs from
  unloading model/pipeline data. Allocation snapshots are not total system memory.
- **Endpoint hangover:** silence allowed before recording ends. More pause tolerance costs
  latency; last active-frame and capture-completed timestamps measure different boundaries.
- **Idempotence and recovery:** repeating a request can repeat a side effect. Language
  correction instead uses tools-disabled text and no new history write; it is not action replay.
- **`setdefault` with None:** an existing key stays present even if its value is None;
  assigning on a null check fixes the first-audio metric without overwriting its first value.

- **Fidelity versus speed:** a faster wrong transcript can be less useful than slower
  input that retains intent. The controlled Base/Small example illustrates this trade-off.
- **Wall versus internal processing time:** different timer boundaries; subtracting them
  yields a difference, not a diagnosis of exactly where overhead occurred.
- **MiB versus GB:** a MiB is 1,048,576 bytes. Report model storage units consistently;
  the owner's ~1.14 GB cache figure remains approximate and is not model-file storage.
- **Package cache versus environment:** downloaded archives/indexes are different from
  installed packages/interpreters. Cache cleanup did not mean removing mosaic-voice.
- **Correlation versus cause:** symptoms absent with tools-on do not prove why tools-off
  overlap failed. Keep the observed workaround separate from a permanent-fix claim.
- **Accepted scope versus defect-free product:** practical acceptance at v0.6.0 preserves
  documented Phase 12 limits; security/permission gates remain mandatory.


## Follow-up concepts connected to code

- **Deterministic vs probabilistic:** `identity_answer` returns reviewed facts directly;
  an LLM predicts text. Neither is a substitute for deterministic tool permission checks.
- **Authentication vs authorization:** a bearer token permits existing owner API use;
  it does not allow conversational identity editing or skip fresh launch approval.
- **Instruction hierarchy:** application policy outranks untrusted history/memory/tool
  data. `build_system_prompt` expresses it; backend checks enforce specific boundaries.
- **Prompt injection:** untrusted data tries to become authority. `context` filters known
  hazards, but regex and prompts cannot prove all attacks impossible.
- **Disclosure classification:** approved public facts, owner-private data and secrets
  require different treatment. `DataClass` defaults to private, never inferred public.
- **Defense in depth:** auth, validated tools, private roots, bounded queues, output policy
  and tests protect different boundaries; no one layer gives universal protection.
- **Backpressure/prebuffer:** queues slow producers when full; Balanced waits for bounded
  ready audio before consuming. Duration threshold costs startup latency for continuity.
- **Segment identity/order:** UUID plus sequence distinguishes packets; duplicate/gap
  detection aborts rather than retrying tool actions or replaying speech.
- **Underrun vs starvation:** a device write underflow flag differs from waiting for a
  packet in software. Neither simulated start nor generated WAV proves audible onset.

## Phase 7 concepts

- **RAG:** retrieval-augmented generation; evidence is supplied at inference time, not
  learned into foundation-model weights. See `Evidence.messages`.
- **Embedding:** a numeric representation. Nearby cosine directions can indicate related
  meaning, but do not prove truth or a confidence percentage. See `LocalKnowledgeModels`.
- **Normalization/cosine:** divide each vector by its Euclidean norm; a normalized dot
  product gives cosine. Reject zero/NaN/infinite vectors before storage/search.
- **FTS5/BM25:** local indexed term matching/ranking, complementary to semantic similarity.
- **RRF:** sum reciprocal rank terms; combines list order instead of mixing score units.
- **Chunk/overlap/provenance:** a bounded original-text piece, optional repeated trailing
  context, and traceable document/page/section/ordinal metadata. Counts are byte estimates.
- **Model compatibility key:** digest/dimension/prefix identity prevents mixing embeddings
  that occupy incompatible spaces. Hash equality avoids duplicate work, not authorization.
- **Atomic index publication:** all pages, vectors, chunks and FTS rows become ready together;
  cancellation cannot expose a half-built new index. See `KnowledgeService.ingest`.
- **OCR:** image-to-text recognition with possible errors; ordinary text extraction comes
  first, and nonempty OCR output is not proof of correct recognition.
- **Context engineering:** selecting/scoping/budgeting untrusted evidence for the model;
  old collection history is excluded in RAG to protect scope boundaries.
- **Grounded generation/citation validation:** actual supplied source IDs/pages can be
  verified deterministically, while whether every generated claim follows remains semantic.
- **Read-only action boundary:** RAG never executes model tool calls, even if a document
  contains a persuasive permission claim. A prompt/regex is not the authorization layer.


## Phase 8 project intelligence — 2026-11-29, draft

**Repository/worktree/index/commit:** project files, current working files, Git's staged representation and immutable history objects are different. A commit is not automatic proof a task is complete. **Git versus GitHub:** local version control versus an optional hosting/REST service. **AST:** syntax tree, not executed code or a complete type/call graph. **Symbol/provenance:** qualified name, real file/line/hash/revision tying a retrieved chunk to its captured source.

**Incremental manifest:** path/content hashes identify changes and allow unchanged-vector reuse. **Atomic generation:** switch all source/vector relationships in one transaction, retaining the old valid snapshot on failure. **Project isolation:** owner selection scopes SQL, history and context before generation, not a prompt-only request. **Task dependency DAG:** no task can indirectly depend on itself; owner status remains explicit. **REST/backoff/cache:** fixed read requests, bounded pages, fresh/stale timestamps and delayed retry eligibility after rate limits. **Safe subprocess boundary:** fixed argv, clean environment/config and bounded snapshots; not arbitrary shell text or a perfect OS sandbox.

## Phase 9 plugin architecture

**Plugin lifecycle** covers explicit configuration, enablement, discovery, review, invocation and cleanup. **JSON-RPC** pairs request IDs with responses. **Stdio** uses process pipes. **Fingerprint** identifies the reviewed capability. **Approval binding** combines request, scope, arguments, schema identity and configuration generation. **Least privilege** limits launch config, environment, capability grants and per-call permission.

## Phase 10 concepts

- **Scheduling** maps trigger rules and the current time to due work.
- **Event-driven design** reacts to a signal. **Polling** makes repeated observations
  on a timer. They can coexist when a system has no sensor event stream.
- **Asyncio** cooperatively runs coroutines. **Concurrency** means several tasks
  can make progress across waits. It does not require each task to get its own thread.
- **Task queue** holds waiting work. A **state machine** describes valid progress
  through queued, running, waiting or terminal states.
- **UTC** names instants consistently. **IANA time zones** convert civil time and
  include changing offsets. **Cron** is a compact recurring calendar rule grammar.
- **Idempotency** means repeating an operation has the same effect. A distinct
  reservation key can prevent duplicate execution attempts locally.
- **Retry** is another attempt. **Backoff** is the wait before trying again.
  **Crash recovery** reconciles persisted state after a process exits mid-operation.
- **Conditional trigger** starts work when a typed observation crosses a boundary.
  **Workflow orchestration** connects validated actions and their results in order.
- **Persistent authorization** records who authorized a particular revision and
  scope. **Safe autonomy** keeps the action set and resource budgets narrow.
- **Notification inbox** is a persistent local record separate from delivery to a
  banner or external device. **Resource management** bounds wait time, tasks and data.


## Pre-Phase-11 audit

A canary is a unique synthetic marker used to see where data flows. Defense in depth means enforcing a security property at independently useful boundaries. A readiness gate is a decision based on required evidence and accepted residual risk.
See [the audit study guide](phases/SYSTEM_AUDIT.md).


## Phase 10.5 audit closure

An advisory lock coordinates programs that agree to use it. A capability grants a narrow scope. A launch receipt confirms a request was submitted and requires separate visual confirmation of the app.
See [the study guide](phases/PHASE_10_5_AUDIT_CLOSURE.md).

## Phase 10.7 terms

**Async producer closure** calls `aclose` on a streaming generator so its
`finally` blocks run when sending stops. **Queue wait deadline** bounds how
long a request waits to acquire a shared lock; it does not shorten an active
model request. **Clipped sample count** reports how many model audio values
exceeded the PCM range before conversion. **Citation validation** checks a
source label exists, not that the model's claim is entailed by that source.

## Phase 10.8 live verification

**Runtime provenance** connects a running process to a checkout using startup, working directory, unchanged source timestamps and observed behavior; it is weaker than cryptographic module attestation. **Online backup** creates a consistent SQLite snapshot while the backend stays active. **Eventual cleanup** allows a short cancellation interval before a later request obtains the resource; a completed guest response includes model generation time.

## UAT-10 native microphone recovery

**Native stall:** a call waiting inside compiled library code, where Python exception handling may not run. **Process supervision:** a parent owns a child, monitors its protocol/deadline and reaps it after exit. **Reaping:** waiting for the child exit status so it does not remain a zombie. **Escalation:** cooperative cancellation, then SIGTERM and finally SIGKILL with bounded waits.

See [the 20-topic guide](phases/UAT_10_CAPTURE_RECOVERY.md). Physical owner acceptance remains pending.

## Phase 10.9 reliability

**Visibility** means a model sees a tool schema; **authorization** means a validated request is permitted; **fresh approval** binds one dispatch. **Idempotence** does not justify retrying an uncertain external effect. **Raw model content** precedes policy-released sentences. **AEC** uses an echo reference; **denoising** enhances a signal; **VAD** estimates speech activity.

## Phase 10.9.1 RAG compatibility

Source freshness compares files/Git; embedding compatibility compares current name/digest/dimension/prefix key against stored vectors. Compatible is not the same as fresh. Unknown metadata fails semantic availability closed while keyword evidence can remain available.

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

**Tensor shape:** the dimensions a weight loader must agree on before multiplying
arrays. Here attention width is 16 × 128 = 2048, different from embedding width
1536; a loader assuming equality rejects the weight. **Capability vs
compatibility:** metadata can advertise vision even when the selected runner
cannot load that artifact. **Cold failure vs warm inference:** a failed load
has no successful resident inference time to benchmark.

Source files, commands, measurements, limitations and owner exit criteria: [evidence report](../audit/PHASE_10_9_2_OCR_INVESTIGATION.md). Phase 11 remains NO-GO.

## Phase 10.9.3 — Stage 1 compatibility research

**Immutable artifact identity:** a full SHA-256 identifies expected bytes even when latest/bf16 tags move. **Integrated vision vs split projector:** native glmocr contains its vision tensors; current glm4 artifacts use a separate projector. **Declared minimum runtime:** metadata describes a support floor, not proof of successful execution on every machine.

[Research, source links and approval gates](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 2 — verified isolated candidate

**Asynchronous expiry:** a finished response may precede the scheduler's
residency cleanup, so keep_alive=0 does not make an immediate ps snapshot an
atomic completion guarantee. **Reported allocation vs RSS:** Ollama's GPU size
and process resident pages overlap on unified RAM; adding them double counts.
**Exact OCR acceptance:** normalize whitespace only and require all original
words/numbers, stop completion and no duplication or tool calls.

[Source, full metrics, harness evidence and integration options](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## Phase 10.9.3 Stage 3 — configurable integration verified

**Startup-only configuration:** an owner process captures one setting at
creation; later environment edits or conversation text cannot change it.
**Fail closed:** unknown/remote/nonvision selection errors without pulling or
falling back. **Factual page citation:** correct label syntax is insufficient;
verify the actual claim against original source pixels/text on that exact page.
**Test isolation:** parsing environment settings does not make the resulting
storage safe for TestClient; explicitly override it to disposable memory.

[Implementation/source links, full evidence and physical handoff](../audit/PHASE_10_9_3_OCR_RECOVERY.md). Phase 11 remains NO-GO.

## 2026-12-04 — physical Test 1 HTTP and terminal boundary follow-up

**Capability versus option metadata:** a model may advertise that it thinks while
an older runtime omits the field listing allowed levels. Versioned contracts can
justify a narrowly checked compatibility path. **Pre-SSE HTTP failure:** a request
can fail validation before streaming starts; token parsers and TTS never see data.
**Bracketed paste:** a terminal marks a paste's start/end so embedded newlines stay
one submission. **Canonical terminal mode:** the kernel edits a line; temporarily
draining queued paste bytes requires restoring terminal flags on cancellation.
**PTY:** a pseudo-terminal tests real input boundaries that injected string tests
bypass. macOS PENDIN is pending-input bookkeeping, separate from editing/signal flags.

[Focused investigation and evidence](../audit/PHYSICAL_TEST_1_VOICE_HTTP.md). Phase 11 remains NO-GO; PR #10 draft.

## 2026-12-04 — Hindi accuracy OPEN and paste display observation

**Recognition versus script:** text can use Devanagari correctly yet contain
wrong words or numbers. **Reference leakage:** feeding the expected sentence into
a decoding prompt can make an accuracy test appear to pass without genuine
recognition. **Beam search:** explores competing token sequences; increasing its
width can cost compute and does not guarantee accuracy. **Terminal echo:** the
kernel can display incoming control markers before the app strips them from the
submitted command. **Configuration provenance:** a process's exec-time environment
may omit variables subsequently loaded from dotenv; inspect startup sources and
label reconstructed effective configuration rather than claiming memory inspection.

[Owner evidence, local inspection, primary sources and limits](../audit/PHYSICAL_HINDI_STT_OBSERVATION.md). PR #10 draft; Phase 11 NO-GO.

## 2026-12-04 — separate Hinglish failures and repair uncertainty

**Recovery entry versus outcome:** a warning can be emitted before a rewrite
runs or returns; it is not a success receipt. **Mapping versus causality:** code
proves that hinglish is sent as hi to STT, not that it caused a particular acoustic
recognition error. **Downstream comprehension:** an LLM can understand inaccurate
text while STT still fails. **Terminology/style versus script:** allowed character
scripts do not prove acronym retention, natural Hinglish or concise output.

[Owner provenance, source functions and limits](../audit/PHYSICAL_HINGLISH_ATTEMPTS.md). Findings only; PR #10 draft, Phase 11 NO-GO.


## Resource foundation concepts

**Pressure:** native OS stress signal, distinct from free bytes. **Reservation:**
in-process planned headroom; it does not allocate/protect physical pages.
**Residency:** models reported loaded by Ollama; not an exact GPU working set.
**Ownership:** only this backend's cold-loaded names on an operator-declared
exclusive daemon. **Deferral:** skip optional dispatch safely, preserving published
state/consent; it is not permission to retry actions. **TTL/keep_alive:** requested
retention; an unload request is not instant proof of freed memory.
[Worked formula and exercises](phases/MVP_RESOURCE_FOUNDATION.md).


## Budget components and Capture coverage

**Cold estimate:** total planned weights + KV/context + runtime, not just model file
size. **KV cache:** saved attention keys/values that grow with context; conditional
arithmetic is not measured allocation. **Double buffering:** conservative reservation
may coexist with already allocated memory during a load. **Frame coverage:** every
sample interval was submitted, with overlaps counted once. **Word coverage:** whether
speech was actually recognized; it needs separate evidence. **Checkpoint artifact:**
user-requested transcript, not a log. **Sparse hint:** low word density flags review,
not proof of missed speech. [Worked examples](phases/MVP_CAPTURE.md).


## Continuous Capture concepts

**Epoch:** contiguous recording interval; pause creates a wall-time gap and resume
starts another epoch. **Backpressure:** a full bounded work queue stops capture
instead of silently dropping samples. **Raw/derived view:** exact STT evidence
versus a separately recorded conservative overlap display. **Fsync checkpoint:**
flush a completed record before deleting its owned audio; abrupt power/disk failure
still needs recovery. **Linguistic completeness:** recognized words match speech;
frame submission cannot prove it. [Examples](phases/MVP_CAPTURE.md).


## Source-linked notes concepts

**Source ID:** stable raw chunk reference, not proof of accurate recognition.
**Lexical coverage:** conservative word/order/number retention versus saved text.
**Linguistic completeness:** source speech was faithfully recognized; separate and
still unverified. **Proposal:** admitted local formatting candidate, rejected if
content changes outside narrow grammar. **Owner edit:** explicit revision that
keeps raw/cleaned history and flags differences. **Annotation accounting:** retain
a raw reference while omitting nonspeech markers from reading prose.
[Worked implementation](phases/MVP_CAPTURE_PROCESSING.md).

## Personal knowledge/productivity concepts

**Idempotent import:** retrying the same approved Capture revision/payload returns
one canonical note. **Revision conflict:** an old edit receives 409 rather than
silently replacing a newer edit. **FTS token intersection:** all requested whole
words must occur, without LLM inference. **Proposal versus activation:** stored
AI task text has no scheduling authority. **Source attestation:** an owner supplies
checkpoint/digest links; that does not prove missing speech was recognized.
[Implementation](phases/MVP_PERSONAL_KNOWLEDGE_PRODUCTIVITY.md).

## Contract and acceptance concepts

**Definition snapshot:** versioned API descriptions exported without running the
application lifecycle. **Wire format:** actual bytes/media type/events, which can
be richer than generated OpenAPI. **Same-origin:** browser scheme/host/port must
match; localhost alone does not grant cross-origin access. **Local callback:** an
in-process event, not an HTTP subscription. **Owner acceptance:** explicit review
of meaningful behavior; synthetic success does not close physical delivery gates.
[Reference](../FRONTEND_BACKEND_CONTRACT.md).

## Lifecycle scope concepts

**Queued cancellation:** the request is tracked while waiting, so cancelled work
cannot start after capacity frees. **Admission lease:** reserved resources released
on every exit. **Truthful idle:** cleanup has completed, not just that an exception
returned. [Guide](phases/MVP_LIFECYCLE_RELIABILITY.md).

## I01 integration foundation (2026-12-05)

See the [20-topic source-linked I01 guide](phases/I01_INTEGRATION_FOUNDATION.md) and [integration evidence/security boundary](../integration/I01_FOUNDATION.md). Backend base e5b71a7, frontend 6e2db1e; only health/auth/runtime/discovery/resources are connected. No Phase 11 acceptance, merge or release is claimed.

## I02 local text chat (2026-12-05)

[Source-linked 20-topic guide](phases/I02_CHAT.md), [I02 evidence](../integration/I02_CHAT.md) and [resource admission investigation](../integration/I02_RESOURCE_ADMISSION.md). Here “available memory” is an OS estimate, “required” means the source-derived admission threshold, and neither is a measured model peak.


## Lightweight model calibration concepts (2026-12-05)

**Artifact size:** bytes stored for the GGUF model; it is not a runtime memory peak.
**KV cache:** per-layer key/value history used by attention; at Qwen3 1.7B, 4K context
and assumed FP16 values, the metadata dimensions imply 448 MiB.
**Provisional model allowance:** 3,072 MiB assigned to the candidate until a cold-load
measurement can calibrate weights, cache and runtime overhead.
**Prompt safety margin:** estimated input is capped below the 4,096 context window to leave
128 output tokens and 512 tokens for wrapper/tokenizer uncertainty.
**Unified-memory views:** host availability, process RSS and Ollama's size_vram can overlap;
report them separately and never sum them as independent physical allocations.
[Guide](phases/I02_LIGHTWEIGHT_MODEL.md).


## Private-chat authorization states (2026-12-06)

**`unlock_rejected`:** unlock POST did not issue a grant while private chat is enabled.
Current response intentionally does not distinguish exact passphrase mismatch from the
rate limit or full grant registry.
**`chat_locked`:** a private operation arrived without an active page grant, commonly after
expiry or revocation; unlock private chat again.
**Page-memory grant:** a random capability held only by the live browser controller. A full
page refresh loses its reference and starts locked; server-side grants still expire after
15 minutes unless revoked first. [I02 auth record](../integration/I02_CHAT.md).

**Reasoning-only completion:** an Ollama stream that ends with hidden `message.thinking` text and no visible `message.content`. MOSAIC now treats this as an unsuccessful chat turn and does not store a blank assistant message.

**Output-limit-without-content:** a terminal response that reaches the configured token cap without visible answer text. It is an explicit error, not a completed conversation.

**Admission decision:** the exact fresh host sample, resident status, configured model allowance, request allowance, protected reserve, other reservations and resulting reason at a model-request gate. A later dashboard sample can differ.

**Read-only assessment:** the same arithmetic applied to a current telemetry refresh before submission; it does not reserve memory or guarantee a later admission.

**Calibration peak:** lowest sampled available memory during a bounded owner-triggered run; a 0.5-second sampler may miss a shorter true peak. **Context profile:** explicit Ollama `num_ctx` limit, independently tested at 2048 and 4096 tokens in the isolated [campaign](../integration/I02_CALIBRATION_CAMPAIGN.md).

**Voice port:** an injected interface for one permission, hardware or backend action. **Voice phase:** a sanitized lifecycle state mapped to existing avatar/orb modes by [voicePresence](../../frontend/particle-preview/lib/voice/session.ts); neither term implies real device acceptance.

**Playback-ready:** synthetic or real speech bytes exist, but playback has not reported starting. The avatar remains Thinking. **Playback-start event:** the adapter signal that playback actually begins; only then can the session enter Speaking.

**Pending Capture control:** the controller has accepted a start/pause/resume/stop/cancel command but its worker has not yet acknowledged the resulting state. A returned pending snapshot is not proof of a completed device transition.

**Checkpoint reference:** a C#### identifier and frame coverage in a Capture event; transcript text remains in a separate private journal read.

**I05 private grant:** a process-local, expiring capability for enumerated productivity operations, issued only after a separate owner unlock. It cannot be obtained from the I02 chat header or stored in a cookie.

**Manual operation:** an explicit note, memory or task action that uses existing storage without inference; it does not grant approval for AI proposals or reminders.

**Alpha capability status:** a user-visible classification from [`capabilityFor`](../../frontend/particle-preview/lib/integration/capabilities.ts): verified live read-only diagnostics, live transport awaiting owner acceptance, explicit demonstration, disabled/locked, or resource deferred. It is descriptive and never grants access.

**Native WebView shell:** a Tauri macOS window hosting the existing Next page;
it is not a replacement for the dynamic Next server or Python backend.
**Origin allowlist:** [allowed_navigation](../../src-tauri/src/main.rs) permits only
the reviewed loopback scheme, host and port for top-level navigation. It does
not prove which local process bound that port.
**Frame cadence:** time between `requestAnimationFrame` callbacks. It helps
compare smoothness but is not direct GPU presentation time.
# I11 native terms — 2026-12-06

**Silhouette mask cadence:** the interval between transfers of the avatar
occlusion texture, selected by [silhouetteIntervalMs](../../frontend/particle-preview/lib/orb/mask-cadence.ts).
**Readiness proof:** an HMAC response to a fresh nonce showing a fixed child
has the per-launch secret, implemented by the [supervisor](../../scripts/acceptance/i11_native_services.py).
**Native visibility signal:** the boolean minimize hint from the
[Rust host](../../src-tauri/src/main.rs) to decorative frontend loops; it is
not authorization to stop a conversation or inference request.

## I03 voice terms

**Push to talk:** An explicit owner click starts a bounded utterance; Release stops the [microphone stream](../../frontend/particle-preview/lib/voice/live-audio.ts) before transcription. **Playback-start gate:** [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts) enters Speaking only after the audio element emits `playing`. **Voice grant:** The existing expiring private-chat grant authorizes the fixed same-origin voice proxy; it is distinct from the server-only backend bearer token. Physical behavior is pending verification.

## I03 playback terms

**User activation:** A browser gesture that may be required when calling `HTMLAudioElement.play()`. **Autoplay block:** `NotAllowedError` from `play()`; [browserAudio](../../frontend/particle-preview/lib/voice/live-audio.ts) now waits at Audio ready for an owner click. **RMS amplitude:** Content-free normalized measure of WAV signal energy, not proof that sound reached the selected speaker.
## Floating assistant terms: **WebView reparenting** moves the same browser view between native window hosts; see [`Presentation::control`](../../src-tauri/src/assistant.rs). **Speech endpoint** is the local PCM decision to stop an owner-started recording after bounded speech and silence; see [`SpeechEndpoint`](../../frontend/particle-preview/lib/voice/endpoint.ts). It does not recognize “Hey MOSAIC.” **Native fixture** is a disposable local service and window check, not owner microphone or visual acceptance.


## Personal persistence correction — 2026-12-11

Persistence profile: the choice of durable versus disposable storage. A backup copies data; migration changes schema; import inserts selected records into a destination. None automatically turns conversational text into a Note. See [recovery procedure](../integration/I11_PERSONAL_DATA_RECOVERY.md), [source](../../scripts/native/recovery.py) and [focused fixtures](../../scripts/native/test_personal_recovery.py). Base revision: `9c0208a`; no owner import or native launch performed.


## Latency checkpoint A/B — 2026-12-11

[Chat controller](../../frontend/particle-preview/components/chat/state.tsx) now delivers the persisted completion before epoch-guarded background history refresh; [compatibility](../../frontend/particle-preview/lib/chat/compatibility.ts) validates service instance/revision before reusing schema checks. [Notes regression](../../backend/tests/test_latency_integration.py) verifies durable retry identity and backend restart readback; no physical latency measurement or owner record was used. Base `4c5edb8`; no main merge/tag. See [project state](../PROJECT_STATE.md).


**Sentence/scheduling continuation — 2026-12-11:** Backpressure bounds queued speech by waiting for current work to drain. Non-preemptive priority changes who gets the next slot; it never interrupts active inference. Stable generates first; Balanced permits admitted speech overlap. Sources: [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts), [scheduler](../../backend/app/models/scheduling.py), [fixtures](../../frontend/particle-preview/tests/sentence-voice.test.mjs), [owner procedure](../integration/I03_VOICE_PREPARATION.md). Base `72f3633`; no main merge/tag.


**Native owner-session preparation — 2026-12-11:** Environment propagation: a parent selection has no effect if a clean child environment omits it. Session-only permission selection is distinct from remembered selection and exact one-time action approval. Sources: [launcher](../../scripts/acceptance/i11_native_owner_launch.py), [native supervisor](../../src-tauri/src/main.rs), [timing boundary](../../frontend/particle-preview/lib/voice/timing-transport.ts), [fixture](../../frontend/particle-preview/tests/voice-timing-transport.test.mjs). Base `9b14bc5`; one launch is approved but not yet used; no physical acceptance or main merge/tag.


## N00 audit — 2026-12-15

WER measures word edit errors; CER measures character edit errors; RTF is processing time divided by audio duration. Frame coverage does not prove linguistic completeness. A raw checkpoint is distinct from a cleaned revision and an approved library Note.

See [N00 report](../audit/N00_NOTES_SPEECH_ARCHITECTURE.md) and [learning guide](phases/N00_NOTES_SPEECH.md).


## N01 recovery-first — 2026-12-15

Recovery snapshot: immutable copy of completed journal bytes. Approval: explicit consent to import the reviewed digest. Readback: authoritative retrieval before presenting saved status. Device lease: missing shared ownership mechanism required before live Capture.

[Implementation](../integration/N01_CAPTURE_NOTES.md) · [source guide](phases/N01_CAPTURE_NOTES.md).


## N01B — live Capture ownership

Device lease: unique session capability preventing cooperating recorders from opening input together. Reaping: confirmation that an owned process exited. Birth time distinguishes PID reuse. A terminal phase is distinct from verified cleanup. Browser track-end evidence is trusted client evidence, not hardware attestation.

[Implementation and boundaries](../integration/N01B_LIVE_CAPTURE.md) · [learning guide](phases/N01B_LIVE_CAPTURE.md).


## Independent product controls — 2026-12-16

Inserted source text is the exact text received from an external app, not proof of raw speech. A saved action is typed data, not a permission grant. Focused-app keys differ from global shortcuts. An idempotent ended-track acknowledgment cannot override another active lease.

[Implementation/owner gates](../integration/INDEPENDENT_PRODUCT_CONTROLS.md) · [source guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md).

- 2026-12-16 · [Personal alpha recovery](phases/INDEPENDENT_PRODUCT_CONTROLS.md#personal-alpha-recovery) — A late event is a result delivered after its session stopped. Checking cancellation after the final transcription prevents the old command from running.


- PA-REPAIR-01 · Readback checks a saved revision or hardware setting before reporting a successful operation. [Repair evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01).


- Dedicated Shortcuts · A physical key code describes the key position. A character is the text it produces under the active layout. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts).


- PA-REPAIR-02 · Incremental admission cost is the requested new allocation plus safety headroom and active reservations. [Phase evidence](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02).


- Persistent native wake · Keyword spotting uses a constrained acoustic match to decide whether a short utterance should be transcribed. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-native-wake).


- Wake routing and idle capture · RSS describes one process and can contain shared pages. It does not establish incremental unified-memory use. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#wake-command-routing-and-idle-capture).


## Master microphone shutdown

A shutdown revision identifies one microphone lockout. A request using an older revision cannot turn the microphone back on after a later shutdown.


## macOS microphone coexistence

Exclusive audio use is a device hold visible through Core Audio on supporting hardware. A shared stream can still coexist poorly with another application’s wake detection.


## PA-REPAIR-03

Verified overlap deduplication removes text from a cleaned representation when the journal establishes shared audio and supporting segment evidence. The raw recognition remains available.


## PA-STABILIZATION-01

A hotkey event identifies the requested native chord. A microphone lease identifies authorized device ownership. A dark or idle UI alone does not establish that hardware is released.

## PA-STABILIZATION-02

**Incremental admission** is the additional memory needed at request time. **Ended-track receipt** is evidence that WebView capture tracks ended before the matching microphone lease is released. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-02).

## PA-STABILIZATION-03

**Translucent surface** means the background shows through a fill color while its text stays fully opaque. **Backing store** is the canvas's internal pixel buffer. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#pa-stabilization-03).

## Obsidian Cobalt

**Inert** prevents interaction and keyboard focus for a collapsed region. **Native window transparency** and DOM element transparency both affect what shows over the wallpaper. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#obsidian-cobalt).

## Autonomous desktop engineering checkpoint

**Deletion marker** is a persisted indication that a record was deleted. **Revision conflict** means a write used an older version than the stored record. [Phase guide](phases/INDEPENDENT_PRODUCT_CONTROLS.md#autonomous-desktop-engineering-checkpoint).
