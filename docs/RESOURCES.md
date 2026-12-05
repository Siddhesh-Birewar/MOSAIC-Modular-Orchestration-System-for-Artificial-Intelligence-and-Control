# MVP resource foundation

Latest [bounded live evidence and budget breakdown](MVP_RESOURCE_ENGLISH_CAPTURE.md):
resource/auth/idle/background/synthesis verified in disposable data; cold chat
comparisons remain blocked. Budgets/shared-runtime behavior are unchanged.

Implementation on `codex/mvp-resource-foundation`, based on audit baseline
`5a2f88c`. Dependent **draft PR #11** targets the audit branch; it does not merge
PR #10, complete Phase 11 or clear outstanding physical acceptance.

## Modes and safety boundary

Default `MOSAIC_RESOURCE_ENABLED=0` preserves existing admission/retention behavior.
Owner-authenticated telemetry is available on demand; no new telemetry polling
loop starts. With `ENABLED=1`, fresh resource checks cover chat/streaming, embeddings,
OCR, Kokoro, local transcription and indexing. Shared-daemon retention stays unchanged; the older
model-switch unload shortcut is skipped in this mode. Existing resource floors,
local-only model/capability validation, authentication, approvals, request deadlines,
locks and cancellation remain in force. No automatic model switching/downloads.

`MOSAIC_RESOURCE_EXCLUSIVE_OLLAMA=1` additionally permits shorter request retention
and idle/pressure unload requests **only for cold models loaded by this backend**.
Preexisting residents are never adopted. This is an operator assertion of a dedicated
daemon, not proof that another application cannot use it. Keep it **0 on a shared
daemon**, including the owner's current runtime. No daemon configuration is changed.
Explicit OCR `keep_alive=0` is preserved. Active requests and the shared inference
lock prevent automatic eviction. Unload requests have a two-second deadline;
`unload_requested` does not mean physical memory has already been freed.

Kokoro retains its serialized worker and original memory floor. New startup and
in-flight reservations coordinate it with model admission. Idle pressure release
never interrupts pending synthesis. Stable playback remains default. No audio
pipeline, language decoder or tool-approval behavior is changed.

## Configuration

Startup-only variables are listed in [.env.example](../.env.example); actual `.env`
is not changed. All memory budgets use MiB, not decimal MB.

- `MOSAIC_RESOURCE_ENABLED=0`; `MOSAIC_RESOURCE_EXCLUSIVE_OLLAMA=0`.
- `MOSAIC_RESOURCE_RESERVE_MB=4096`: headroom for other applications, never below 1024.
- `MOSAIC_RESOURCE_REQUEST_MB=512`: per-active-request planning headroom.
- `MOSAIC_RESOURCE_VOICE_MB=1536`: cold local voice-worker planning budget (Kokoro and each Whisper process).
- `MOSAIC_RESOURCE_RESIDENT_LIMIT_MB=18432`: total reported Ollama residency cap.
- `MOSAIC_RESOURCE_MIN_DISK_MB=2048`: minimum free storage for background work.
- `MOSAIC_RESOURCE_BACKGROUND_CPU_PERCENT=80`: cold-load/background deferral threshold.
- `MOSAIC_RESOURCE_IDLE_SECONDS=120`; `MOSAIC_RESOURCE_POLL_SECONDS=30`.
- `MOSAIC_RESOURCE_MODEL_MB`: validated JSON mapping of exact local model names to
  conservative cold-load estimates. Defaults: GPT-OSS 16384, Qwen 7168, Nomic 512,
  existing GLM-OCR and verified native BF16 tag 4096 each. These are **assumptions,
  not measured peaks**. Unknown cold-model budgets fail closed. No automatic fallback.

Cold admission checks normal native pressure, fresh available memory minus other
in-flight reservations, CPU availability and total residency. Already resident
models need request headroom but still obey pressure/residency limits. Warning
pressure defers cold loads; critical/unknown pressure denies inference. Indexing
also checks CPU/storage before changing published state. Return categories are
safe `resource_*` codes (HTTP 503 or existing streaming error event), never raw
upstream content. Index callers retry explicitly; no hidden persistent job queue
is created. Cached duplicate documents remain readable. Optional automation
condition polling retries next tick without changing its due time. Due notifications,
approvals, expiry and replay safeguards are not deferred or repeated.

## Dashboard contract

`GET /resources` requires the owner bearer token and registered `system_resource_status`
through `ToolExecutor`; guest/unauthenticated requests get 401, denied system-read
permission gets 403. It is not exposed to the LLM. Responses use `Cache-Control: no-store`.

`host` includes pressure/source, available/total/swap bytes, CPU percent and sample
window, backend's own RSS and free storage. CPU is nonblocking utilization since
the preceding sample; first sample is unknown, and enabled startup primes it.
Native pressure reads XNU's sysctl (dispatch flags **1 normal / 2 warning / 4 critical**)
using read-only ctypes. Unsupported/failed telemetry stays unknown, not healthy.

`residency` includes bounded managed-model names and reported size/size_vram, metadata
availability/age and only a count of unmanaged residents. Do not sum size and
size_vram on unified memory or interpret them as measured GPU utilization. Failed
metadata may leave last-known rows marked unavailable with age. `policy`,
`active_model_requests`, `reserved_bytes`, `counters` and `last_reason` explain
admission/defer decisions. Counters are process-local decisions, not unique jobs.
No transcripts, audio, process lists, source paths or environment values are exposed.
FastAPI native request tracing/logging/metrics and automatic exporter configuration
are explicitly disabled; ambient OpenTelemetry providers cannot activate them.
This private resource API and existing sanitized tool audit remain independent.

## Verification and remaining owner evidence

Focused affected-module checks: **360 passed, 2 integration cases deselected**.
New tests use synthetic transports/in-memory databases and temporary project files.
They cover auth/permission denial, unavailable pressure/CPU/residency, budgets,
cancellation cleanup, shared-model protection, original neural floor, OCR retention,
unchanged ready indexes and deferred condition polling without replaying notifications.
Local deterministic suite at `2c6cd5a`: **657 passed, 2 integration cases deselected**
(36.46 s). Fresh CI then exposed FastAPI 0.165.1 / OpenTelemetry API 1.46.0
logger-signature incompatibility (280 failed / 377 passed). A synthetic ambient
provider regression reproduced the TypeError before correction. Explicitly disabling
native request telemetry fixed it without package changes: **76 focused checks
passed** (1.41 s). Fresh-install verification is tracked in draft PR #11 checks.
See the [learning guide](learning/phases/MVP_RESOURCE_FOUNDATION.md) for remaining gates.

A read-only sampler microcheck in an isolated interpreter (10 calls after priming)
reported median **0.030 ms**, maximum **0.060 ms**, native pressure normal and all
requested host fields available. This is **not** live backend idle overhead,
coexistence, peak memory, pressure recovery, voice latency or physical audio proof.
No service/model was started, stopped, loaded or unloaded for this work.

Before activation, use a separately approved disposable backend/database and verify
realistic development workloads, budget rejections/recovery, cancellation and idle
behavior. Exclusive eviction needs a dedicated daemon plus explicit owner verification;
it is not approved against the shared acceptance/production runtime. Reserve estimates
are best-effort admission, not an OS memory reservation or OOM guarantee. Unified
GPU utilization/Metal allocations, automatic smaller-model selection and disk quotas
are not implemented. Current native pressure policy deliberately fails closed on
non-macOS hosts. No production/acceptance restart command is required for this PR.

Hindi/Hinglish STT/language mismatch, underruns, acoustic/onset evidence, endpoint
recovery and native approval gates remain tracked in the audit records. The
88.792-second RAG observation stays a future resource-performance measurement,
not reopened OCR work. Next MVP steps remain English latency, Capture, notes/tasks,
dashboard, avatar and separately scoped language improvements.

Primary references: [Apple XNU pressure conversion](https://github.com/apple-oss-distributions/xnu/blob/main/bsd/kern/kern_memorystatus_notify.c),
[Ollama running-model fields](https://docs.ollama.com/api/ps),
[Ollama retention](https://github.com/ollama/ollama/blob/main/docs/faq.mdx).
