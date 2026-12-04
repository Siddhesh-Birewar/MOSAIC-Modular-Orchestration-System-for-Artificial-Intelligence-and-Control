# Acceptance test matrix

## Attempt 2 completion and MVP priority proposal

Owner confirmed Hinglish attempt 2 completed speaking/idle; capture reaped and
release flags false. STT FAIL remains; final spoken language is Hindi, not Hinglish; acoustic
quality remains UNVERIFIED. Repair attempts=1, repair=20.032484 s, audio=93.375 s,
segments=10, device underruns=4; no fallback/clipping/duplicates/order errors.
Software start=64.910059 s is not independently measured heard onset.
[Updated evidence](PHYSICAL_HINGLISH_ATTEMPTS.md#attempt-2-completion-update--one-event-no-recognition-pass).
All remaining gate groups are [prioritized](../ROADMAP.md#proposed-mvp-development-sequence--planning-only),
not waived/reclassified as passes. No tests or implementation in this strategy
assessment; PR #10 draft, Phase 11 NO-GO.

## Hinglish owner attempts — separate failed recognition cases

Attempt 1: STT/technical terminology FAIL; owner rejected; idle confirmed;
response/correction/audio NOT REACHED. Attempt 2: STT/terminology FAIL; owner
accepted despite errors; technical answer correct but lengthy/Hindi-heavy per
owner. Repair warning observed, final correction/compliance/audio/idle release
UNVERIFIED. No new latency data supplied. Do not transfer attempt 1 recovery to
attempt 2 or treat the warning as correction success. [Evidence](PHYSICAL_HINGLISH_ATTEMPTS.md).
Consolidate UAT-06, terminology, UAT-02 consistency and UAT-05 brevity before fixes.
UAT-07/OBS-03/Hindi acoustics remain open. PR #10 draft, Phase 11 NO-GO.

## Hindi physical case — owner-reported partial result

STT accuracy: FAIL for this case, UAT-07 OPEN, despite owner confirmation of the
imperfect preview. Hindi response content/script: appropriate; pipeline diagnostics:
completed/released without reported fallback/clipping/order/underrun faults.
Acoustic clarity is not independently inferred from counters. Human-measured
heard onset: NOT MEASURED. Visible marker display: reproduced in one isolated
fake-client PTY probe (status once, chat zero); OBS-03 OPEN. No suite/inference
rerun or tuning. [Evidence](PHYSICAL_HINDI_STT_OBSERVATION.md). Phase 11 NO-GO.

## Physical English Test 1 — owner-confirmed functional PASS

PID 21700: correct transcription/reply, clear natural sound, no observed acoustic
faults or missing words, and clean idle recovery. Owner diagnostics report reaped
capture, released transports, no fallback/error and zero clipping/order/underrun/
starvation counters. This single English case passes; Hindi/Hinglish, cancellation,
Music/native actions and other mandatory cases are not closed by it. Human-measured
heard onset remains NOT MEASURED despite populated software playback-start timing.
[Evidence](PHYSICAL_TEST_1_VOICE_HTTP.md#owner-confirmed-physical-english-test-1).
Performance optimization deferred; next case Hindi only. PR #10 draft, Phase 11 NO-GO.

## Targeted voice deployment — PID 21700

PASS: new PID, health, preserved fixture/OCR selector and closed CLI; actual
synthetic low-reasoning SSE generation; real Kokoro HTTP 200/no fallback/valid
2.9 s PCM; safe live 401/422 diagnostics; 8 actual-PTY paste checks; one stored
turn and cleanup restoring 31 table hashes/FK=0. No physical capture/playback
occurred. English audible acceptance remains PENDING, not PASS.
[Evidence](PHYSICAL_TEST_1_VOICE_HTTP.md#owner-supervised-targeted-live-verification).
No OCR, full-suite or unrelated acceptance rerun. PR #10 draft; Phase 11 NO-GO.

## Physical Test 1 follow-up — 2026-12-04

Owner physical English case: FAIL after confirmed transcript, before synthesis.
Targeted synthetic comparison: low voice 422; ordinary chat/default voice 200.
Fixed-client safe diagnostics against old backend: PASS. Legacy metadata API and
real-PTY multiline regressions: PASS. Corrected-backend live low-mode and physical
playback: PENDING; no service restart was permitted or performed. UAT-15/16 are
additional findings; all original findings/gates remain.
[Evidence and exact commands](PHYSICAL_TEST_1_VOICE_HTTP.md). No broad rerun.

## Phase 10.9.2 targeted OCR result

Standalone synthetic OCR: **FAIL**, upstream HTTP 500 tensor load mismatch.
Disposable port 8001 ingestion: **FAIL**, safe HTTP 503; no partial searchable
source, cleanup verified. Extraction accuracy, page accuracy, subsequent OCR
retrieval/citation and warm latency: **BLOCKED**, not PASS. Focused deterministic
OCR/knowledge/RAG regressions: 91 passed / 1 optional skip. No broad runner rerun.
[Evidence and owner exit gate](PHASE_10_9_2_OCR_INVESTIGATION.md).
Earlier successful cached integrations below are historical, not current OCR proof.

Phase 10.9 adds deterministic enabled/disabled Music schemas, explicit commands,
fresh approval/rejection, malformed calls, compound outcomes, retained receipts,
annotation rejection, input-paste boundaries, timing clocks, inert source and
condition-observation restart coverage. Both cached-model integrations passed.
See [the report](PHASE_10_9_RELIABILITY_REPORT.md) for final counts and evidence
limits. Direct local-model probes did not invoke ToolExecutor. Old strict live
counts remain historical; new backend behavior awaits the owner-supervised
disposable restart and physical checklist. No unattended physical action ran.

UAT-10 follow-up adds supervised microphone subprocess regressions, including
capture/shutdown hangs, startup interruption, SIGTERM refusal, reaping and
fresh capture. Full deterministic suite: 484 passed, 2 opt-in skips.
[Physical microphone acceptance](../VOICE_CAPTURE_RECOVERY.md) is pending.
Earlier live HTTP counts do not verify this new CLI/audio path.

Phase 10.8 ran the strict suite against restarted PID 30143 and `64275f5`:
55 PASS, 0 FAIL, 5 REVIEW, 1 SKIP, 0 BLOCKED, exit 1. Separate checks verified
persisted pre-restart records, exact backup restoration, controlled disconnect,
scoped keyword retrieval during inference, guest privacy, live approval denial,
Markdown speech and reviewed MCP cancellation. See
[Phase 10.8](PHASE_10_8_LIVE_VERIFICATION.md). The runner's unconditional
restart SKIP is retained; owner restart evidence is recorded separately.
Physical audio/consent and remaining condition-trigger/source/RAG categories
keep the release gate closed.

Phase 10.7 deterministic remediation is tracked in the
[finding report](PHASE_10_7_REMEDIATION_REPORT.md). The new-code full suite
passed 465 tests with two opt-in skips, and both cached-model integrations
passed. The strict live counts below still describe the earlier backend
revision. Do not transfer those counts to a remediated process until the
owner supervises the disposable restart and re-runs the fixture.

The [live runner](../../scripts/acceptance/run_all.py) checks loopback access,
owner and guest boundaries, fixture state, synthetic project records and Git
read operations. It emits [machine-readable results](live_acceptance.json) and
[per-check timing](live_acceptance.md). Local model inference and project indexing
require `--real-model`. `--strict-gate` fails if any mandatory item is still
REVIEW, BLOCKED or skipped. The runner checks the port 8001 process holds the
known disposable database and companion lock before mutation. It never approves
a tool action.

The existing `backend/tests/` suite supplies deterministic coverage for
project source indexing, task graph validation, knowledge failures, plugin
revocation, automation schedules, cancellation and backup ownership. Live
physical audio, macOS consent, restart of the owner-controlled process and
actual external side effects remain on [manual acceptance](MANUAL_ACCEPTANCE.md).

The runner also checks synthetic note API isolation, malformed PDF rejection,
real MCP fixture discovery, automation preview, and disposable SQLite backup
integrity. It also checks empty and malformed RAG uploads, failed revision
replacement and hard-link denial. It lists unfinished mandatory work explicitly. Results are recorded in
[LIVE_ACCEPTANCE_REPORT.md](LIVE_ACCEPTANCE_REPORT.md). Passing isolated API
checks do not resolve the owner-reported UAT defects.

Phase 10.6 follow-up added task-cycle rejection, disposable project removal
with intact Git HEAD, and a live local notification workflow with inbox
verification and cleanup. Model-backed Project 2 indexing, retrieval and the
guest canary challenge remain blocked by the active CLI connection. The
strict-gate report names these as BLOCKED and exits nonzero.

The 2026-12-02 targeted follow-up cleared model contention and recorded
**55 PASS, 0 FAIL, 5 REVIEW, 1 SKIP, 0 BLOCKED**. Live Project 1 keyword,
Project 2 index and three retrieval modes, line-checked symbols, incremental
refresh, unique-token isolation, guest private-note challenge, MCP echo
approval/rejection/revocation/timeout/cancellation and one-time automation
deduplication passed. The strict gate still exits nonzero for its five listed
REVIEW items and supervised restart SKIP. Previous deterministic knowledge
tests cover OCR, citation validation, unknown IDs and prompt-injection tool
denial. Their physical or real-model aspects remain pending as stated in the
[live report](LIVE_ACCEPTANCE_REPORT.md).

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

## Phase 10.9.3 Stage 1 only

Official manifests, native config minimum version, blob HEAD size, source engine
registration and unchanged installed model identities were verified without
inference. Recovery extraction, exact text/numbers, two-page attribution,
keyword/semantic/hybrid retrieval, cited RAG, cold/warm timing and smoke tests
remain **NOT EXECUTED — authorization pending**. No historical REVIEW/SKIP was
cleared. [Proposed gate sequence](PHASE_10_9_3_OCR_RECOVERY.md).

## Phase 10.9.3 authorized Stage 2

PASS: pinned download size/SHA, native import, exact text and number, no repeated
or truncated OCR, cold/warm residency/context, GPT-OSS arithmetic, Nomic finite
768-dimensional output and original model/fixture preservation checks.
Observed harness issue: immediate unload assertion aborted after GPT success;
no forced unload/restart or repeated OCR/GPT. Metadata showed normal expiry,
then Nomic-only continuation passed. Application ingestion, page accuracy,
scoped retrieval/citations remain NOT EXECUTED, separate approval pending.
[Stage 2 evidence](PHASE_10_9_3_OCR_RECOVERY.md). No broad runner repeat.

## Phase 10.9.3 Stage 3 — targeted PASS, OCR stop point

PASS: startup-only candidate selection/provenance; unauthorized upload 401;
raster-only two-page ingestion 201; exact OCR text/numbers and pages 1/2;
keyword/semantic/hybrid top-page retrieval for both pages; actual cited RAG
claims supported by original page text. Cleanup 204/204, 17 logical-table hashes
and 45 source-file hashes unchanged, zero foreign-key errors, model/runtime
preserved. Deterministic suite: 577 passed / 2 optional integrations deselected.
No broad runner or standalone benchmark repetition. [Raw results and scope](PHASE_10_9_3_OCR_RECOVERY.md).
Remaining physical gates stay unverified; no UAT REVIEW/SKIP was relabeled merely
to clear the gate. Stop OCR work and continue owner physical verification.
