# Independent MVP Milestone 1 — adaptive resource foundation

**Current verification:** implemented in an isolated worktree from `5a2f88c`;
dependent draft PR #11. This is independent MVP work, not Phase 11 completion.
Real workload coexistence/enabled-policy acceptance is **pending**. PR #10 stays
draft and all original acceptance findings remain tracked.

## 1. Problem

A large local model, Kokoro and development applications share unified memory.
Existing individual floors cannot coordinate overlapping cold starts.

## 2. Necessity

The backend needs to defer optional work before the desktop becomes unusable,
without killing unrelated applications or silently changing models.

## 3. Prerequisites

Learn async context managers, locks, cancellation, RSS versus available memory,
MiB units, HTTP authentication and why a measured snapshot is not a guarantee.

## 4. Technologies

Existing Python asyncio/contextlib/ctypes, psutil, FastAPI and HTTPX. No dependency
or model was installed. Ollama's existing residency/unload methods are reused.

## 5. Selection rationale

Read-only native sysctl reports macOS pressure directly; available memory alone
cannot describe that signal. Nonblocking psutil CPU avoids sleeping on the event
loop. `ToolExecutor` keeps OS monitoring inside the established security boundary.

## 6. Alternatives and trade-offs

No shell pressure-testing commands, process scans, OS process killing or automatic
model replacement. A dedicated controller could force lower residency but a shared
daemon belongs to other callers too. Therefore shared retention is unchanged and
exclusive control requires an explicit operator assertion; defaults are off.

## 7. Architecture and data flow

Request → existing auth/policy/lock → resource lease → existing model transport →
release reservation in finally. Dashboard → owner auth → registered read tool →
content-free snapshot. Index guard runs before publication; optional condition
polling defers before dispatch while due notices and approvals proceed normally.

## 8. Algorithms and mathematics

Cold admission requires `available >= reserve + other reservations + estimated
model + request headroom`. Resident admission omits the cold estimate. Reported
Ollama sizes plus a cold estimate must fit the residency cap. Model estimates are
planning assumptions, not measured peak memory. Pressure flags are 1/2/4, not an
ordinal scale. Idle eviction requires no active requests and the inference lock.

## 9. Chronological implementation

Inspected Kokoro floors/lifecycle, inference serialization, Ollama APIs, index
publication and scheduler. Increment 1 added telemetry, immutable budgets and
private API (`682f4f4`). Increment 2 connected the existing adapters, voice startup
reservations, owned-model maintenance and optional background deferral. Added
synthetic regression cases, ran affected tests, then one final deterministic suite.
No live inference, service restart, model change or physical retest occurred.

## 10. Important files, classes and functions

- [resources.py](../../../backend/app/resources.py): `HostMonitor.read`,
  `macos_pressure`, `ResourceBudgets`, `ResourceManager.model/maintain/status`.
- [OllamaClient](../../../backend/app/models/ollama_client.py): `chat`, `stream_chat`.
- [LocalKnowledgeModels](../../../backend/app/knowledge/models.py): `model_request`.
- [KokoroWorker](../../../backend/app/voice/neural.py): `request`, `_memory_check`, `_idle`.
- [KnowledgeService](../../../backend/app/knowledge/service.py): `ingest`.
- [Projects](../../../backend/app/projects/service.py): `index`.
- [Scheduler](../../../backend/app/automation/scheduler.py): `tick`.
- [ResourceStatusTool](../../../backend/app/tools/builtin/system.py) and
  [resource endpoint](../../../backend/app/api/health.py).

## 11. Component communication

`create_app` injects one manager into existing services. They share in-process
reservations; the existing inference lock still serializes model work. Maintenance
uses inference-lock-then-resource-guard order. Cancellation unwinds leases; it does
not trigger retries or tool execution. Voice keeps its existing worker lock.

## 12. Commands

From the isolated worktree root, use the existing Python with
`PYTHONPATH=backend:.` so its editable install cannot import the original audit tree.
See [command reference](../COMMAND_REFERENCE.md#resource-foundation-verification)
for exact commands. No backend restart/daemon command is required for verification.

## 13. Errors, causes and solutions

Unknown pressure/residency fails closed with safe categories. Cold budgets can
reject work even with some free memory because other workloads need headroom.
Do not solve rejection by disabling safeguards. Native pressure interpretation
was verified against Apple XNU; generic process errors never establish OOM.
Fresh CI installed FastAPI 0.165.1 / OpenTelemetry API 1.46.0 and failed in
FastAPI native telemetry: positional logger arguments conflict with a keyword-only
API. A synthetic provider regression reproduced the same TypeError before fixing
application construction to disable native tracing/logging/metrics and auto-export.
This also prevents ambient providers from activating request telemetry. No package
installation or running-service change. Existing Hindi/Hinglish and playback
findings remain open; this implementation does not claim to fix them.

## 14. Performance experiments and results

**Current verification:** 360 affected checks passed (17.85 s); final deterministic
suite at `2c6cd5a` **657 passed, 2 explicit model integrations deselected, 36.46 s**.
Fresh CI failed 280 tests (377 passed) due to the upstream logger-call mismatch,
not resource admission. Follow-up synthetic/API checks: **76 passed in 1.41 s**;
newest fresh-install results appear in PR #11 checks. One existing
Starlette/httpx deprecation warning; no dependency changes. Sampler microcheck:
10 nonblocking reads after priming, median 0.030 ms / maximum 0.060 ms, native
pressure normal and requested fields available. This isolated interpreter check
is not backend idle footprint, realistic coexistence or audible latency. No
model-performance benchmark was repeated. Real peak budgets remain unmeasured.

## 15. Security

Owner-only no-store telemetry uses ToolExecutor and existing system-read permission;
not exposed to LLM or guests. No source paths, transcripts, audio, environment
secrets or process lists. No foreign-model adoption/unload; exclusive mode is an
operator assertion, not interprocess isolation. Existing floors, local capability
checks, authentication, approvals and OCR unload-on-completion are preserved.

## 16. Testing

[Policy tests](../../../backend/tests/test_resources.py) and
[adapter tests](../../../backend/tests/test_resource_integrations.py) use fake
transports, in-memory databases and temporary sources. Check cancellation, shared
retention, admission failures, old neural floor, OCR zero retention, original
index preservation and no repeated notifications after deferral. Full deterministic
suite excludes explicit real-model integrations. Compilation, dependency consistency,
diff hygiene and staged credential/artifact checks supplement behavior tests.
Physical evidence cannot be supplied by these tests.

## 17. Git milestones

Baseline `5a2f88c`; telemetry commit `682f4f4`; integration `2c6cd5a`; native-telemetry compatibility follow-up remains on
`codex/mvp-resource-foundation`. [Draft PR #11](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/11)
targets the audit branch. Use `git log --oneline 5a2f88c..HEAD` for final integration
commit. No merge, tag or milestone-percentage increase.

## 18. Limitations

Best-effort admission, not OS memory reservation. No GPU-utilization estimator,
auto smaller-model selection, disk quota or persistent background job queue.
Non-macOS native pressure is unknown, so enabled policy denies model admission.
Poll interval is 30 s only for exclusive maintenance; empty idle never queries or
warms the daemon. Shared/default mode has no new polling loop. Real live footprint,
pressure recovery, workload coexistence and dedicated eviction await owner verification.

## 19. Rebuild exercises

Use a fake monitor to calculate cold versus resident headroom. Cancel a streaming
request and assert zero reservations. Defer a synthetic index and prove the old
row/source is unchanged. Show that a preexisting model cannot become owned. Never
stress production memory or kill unrelated apps for an exercise.

## 20. Educational content

Explain unified memory versus RSS; show safe rejection rather than an OOM demo;
compare a TTL with an immediate memory-free claim; demonstrate why mock timing
does not prove physical voice onset. Label assumptions, measurements and pending
manual evidence in every demonstration.


## Bounded live follow-up

[Actual resource/English results and component arithmetic](../../MVP_RESOURCE_ENGLISH_CAPTURE.md):
private API/idle/synthesis/controlled deferral verified, cold comparisons resource-blocked.
Budgets unchanged; explicitly document in-flight reservation overlap. English controls
preserve detail, no automatic model selection. Owner authorized independent
[Capture foundation](MVP_CAPTURE.md), with separate local transcription leases.
Existing release/physical gates remain open; no Phase 11 completion.
