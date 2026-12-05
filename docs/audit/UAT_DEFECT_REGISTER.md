# UAT defect register

## Hinglish attempt 2 completion — retained failures, added P1 findings

One owner follow-up (duplicated text counted once) confirms speaking finished,
idle recovery, reaped capture and release flags false. UAT-06 STT stays FAIL/OPEN;
spoken Hindi rather than Hinglish is confirmed; UAT-02 Hinglish response
consistency remains OPEN. Physical acoustic quality remains unverified.
Additional consolidated P1 findings: **388 output tokens/93.375 s generated audio**,
**20.032484 s language repair**, **4 device underruns**. Response/end-to-end
153.061370/159.064868 s and software playback-start 64.910059 s are owner metrics,
not independently measured heard onset. No fallback/clipping/duplicate/order errors.
[Full diagnostics and provenance](PHYSICAL_HINGLISH_ATTEMPTS.md#attempt-2-completion-update--one-event-no-recognition-pass).
The [MVP priority proposal](../ROADMAP.md#proposed-mvp-development-sequence--planning-only)
changes work order only, not status or mandatory gates. UAT-07, Hindi acoustics,
OBS-03 and all remaining checks persist. No implementation; PR #10 draft, Phase 11 NO-GO.

## Initial Hinglish findings — superseded by completion evidence above

**UAT-06 OPEN:** attempt 1 inaccurate/rejected/idle confirmed; attempt 2 inaccurate
but accepted. CPU/RAM, English technical vocabulary and Hindi spelling failed
in both. No recognition PASS follows from model comprehension or accepting text.

**UAT-02 OPEN for response consistency:** attempt 2 was reported predominantly
Hindi and entered response-only recovery. Final correction/compliance, audible
quality and idle/transport recovery are UNVERIFIED, not PASS or confirmed failure.
**UAT-05 voice-brevity concern:** technically correct but lengthy answer, qualitative
owner observation; no word-count threshold or measurement is invented.

Hinglish→hi is verified plumbing; its causal role is UNCONFIRMED. Existing script
checks do not certify terminology/meaning/brevity. Keep UAT-07, Hindi acoustic
verification, OBS-03 and all remaining gates open. Findings are queued for
consolidated remediation, not implemented. [Attempt evidence](PHYSICAL_HINGLISH_ATTEMPTS.md).
PR #10 draft; Phase 11 NO-GO.

## Continued physical collection — no new result yet

The owner authorized one independent Hinglish case next under the existing manual
language procedure. UAT-06 remains OPEN; this case awaits evidence. UAT-07 stays OPEN, OBS-03 stays
OPEN, Hindi acoustic quality and independent heard onset remain outstanding.
English functional PASS is retained. Later automatic switching, cancellation,
playback and native approvals each need separate owner evidence. Accumulate
confirmed defects for consolidated remediation; do not apply model/decoder/
endpoint changes or infer gate closure from this plan. [Next case](MANUAL_ACCEPTANCE.md#next-single-physical-test-hinglish).
PR #10 draft; Phase 11 NO-GO.

## Current Hindi recognition and terminal display observations

**UAT-07 remains OPEN; this Hindi accuracy case FAILS.** The owner accepted an
imperfect transcript. Correct Hindi response content and script do not validate
recognition. Physical acoustic quality and human-measured onset were not explicitly
confirmed in this report. Preserve English functional PASS and all original gates.

**OBS-03, Low, visible bracketed-paste echo, CONFIRMED OPEN.** Marker literals were
visible during /voice-status, which executed correctly. One fake-client PTY probe
reproduced the display, one status dispatch and zero chat dispatches. Canonical
echo precedes command normalization; UAT-16's multiline guard remains intact.
No display fix or model/endpoint tuning was applied. [Evidence and options](PHYSICAL_HINDI_STT_OBSERVATION.md).
Optimization stays deferred; PR #10 draft, Phase 11 NO-GO.

## Owner-confirmed English functional result

Physical English Test 1 on PID 21700 is PASS for the observed recognition,
response, natural clear speech and clean idle recovery. It supplies English-case
evidence for UAT-02/08/10 and verifies UAT-15's previously failing physical path;
it does not close broader language, Hindi audio or cancellation requirements.
UAT-04's independent human audible-onset evidence remains missing. Software
25.306228 s playback-start and 28.477013 s end-to-end are owner-supplied diagnostics,
not independently measured heard onset. No inferred OOM or new defect is claimed
from 1,919,467,520 available bytes. Defer optimization to resource management.
[Evidence](PHYSICAL_TEST_1_VOICE_HTTP.md#owner-confirmed-physical-english-test-1).
All original UAT-01–14/OBS-01–02 remain; next physical case Hindi. Phase 11 NO-GO.

## Physical Test 1 follow-up — additional confirmed defects

Original UAT-01–14 and OBS-01/02 are preserved. See
[reproduction and limits](PHYSICAL_TEST_1_VOICE_HTTP.md).

**UAT-15, High, legacy voice reasoning validation: DEPLOYED, TARGETED_LIVE_PASS,
ENGLISH_PHYSICAL_PATH_PASS.** Native GPT-OSS on Ollama 0.24 lacks the newer
thinking.values metadata. Before correction, explicit low voice requests received
422 before inference; ordinary text and explicit default voice succeeded. Corrected metadata
validation and safe HTTP diagnostics have focused regressions. Predeployment restart
was initially forbidden. After owner authorization, PID 21700 passed actual low
voice generation and Kokoro synthesis without fallback. The owner subsequently
confirmed English Test 1 passed through correct transcription, natural speech and
clean idle recovery. Remaining languages, physical scenarios and independent
audible-onset timing still have their existing gates. See the owner evidence
section in the report.
No RAM, Kokoro or upstream inference defect is inferred from this rejection.

**UAT-16, Medium, terminal multiline paste: IMPLEMENTED, PTY_VERIFIED.** Actual
input() boundaries split pasted diagnostic lines into chats before whole-string
validation. Fake-client PTY reproduction confirms dispatches; the corrected TTY
reader rejects the complete submission, including confirmations, while preserving
fresh input and cancellation. Slow unbracketed input and pipes retain documented
line semantics. The original introduction revision is unknown.

## Phase 10.9 reliability disposition

[Current report](PHASE_10_9_RELIABILITY_REPORT.md) preserves all UAT-01–14 and
OBS-01/02. Music model visibility was a confirmed mismatch: direct calls were
available, but native Music schemas were hidden. New explicit play/pause/status
operations are advertised only with the owner-enabled plugin and remain subject
to fresh approval. Invalid call failures are terminal and categorized. Compound
Calculator promises and missing partial receipts have focused regressions.
The exact historical quiet Music failure is still unconfirmed and needs owner
retest. UAT-11 remains owner acceptance pending for the new path.

UAT-10 listening recovery and speech Ctrl+C have owner evidence; endpoint
shutdown is still pending. UAT-14 whole-annotation rejection is implemented,
but acoustic interference remains OPEN. Hinglish response vocabulary guidance
does not repair UAT-06/07 recognition. No broad quality finding is closed from
three synthetic model trials. Phase 11 remains NO-GO.

## Phase 10.9 owner evidence

See [the reliability report](PHASE_10_9_RELIABILITY_REPORT.md) for owner-confirmed
listening cancellation and repeated capture recovery, physical speech Ctrl+C,
single English/Hindi success, auto language switching, action denial, direct
Music pause/resume and the unresolved quiet voice Music failure. UAT-10 is
OWNER_ACCEPTANCE_PENDING because endpoint-shutdown interruption is untested.

**UAT-14, Medium, background audio interference, OPEN.** Music was recognized
as a Music annotation. Energy VAD is not a speech/music classifier. Recognition
and acoustic interference need separate acceptance; do not automatically mute
another application or treat a speech detector as noise cancellation.

## UAT-10 native microphone freeze follow-up

**IMPLEMENTED, OWNER_ACCEPTANCE_PENDING.** The owner reported a Hinglish capture
freezing at listening; a macOS sample showed 4323 samples of native shutdown
mutex waits through PortAudio/CoreAudio. The Python shutdown path invokes
`abort` and `close`; the precise triggering condition and circular dependency
remain unproven. The fix isolates capture in a supervised, disposable worker.
The full regression suite passes 484 with two opt-in skips. See
[sanitized evidence and owner verification](../VOICE_CAPTURE_RECOVERY.md).

The owner's preceding English and Hindi turns had correct recognition and
responses, clear audio and no static/repetition, with approximate audible
latency of 6–8 s and 4–5 s respectively. These single samples add evidence for
UAT-02/04/07/08 but do not close their broader quality/consistency acceptance.
Hinglish recovery and physical cancellation must be repeated. Phase 11 is NO-GO.

## Phase 10.8 acceptance update

Live scoped checks verify UAT-01, UAT-03, UAT-05, UAT-09, UAT-11 and UAT-13.
UAT-12 variant and invalid-ID regressions pass, with live populated references
and metadata checked separately. UAT-02, UAT-04, UAT-08 and UAT-10 still need
owner acceptance; UAT-06 and UAT-07 remain OPEN. All 13 findings are preserved
with evidence limits in [Phase 10.8](PHASE_10_8_LIVE_VERIFICATION.md).
OBS-01 controlled disconnect recovers without restart, with transient busy
responses during cleanup; historical CLI cause remains unconfirmed. OBS-02's
keyword lock dependency is now verified fixed live. No new application defect
was confirmed. Two initial probes selected unsuitable collection scopes;
their denied/empty results remain recorded as harness observations.

Phase 10.7 implementation tracking is in
[the remediation report](PHASE_10_7_REMEDIATION_REPORT.md). Code changes and
deterministic tests for UAT-01, UAT-09, UAT-11, UAT-12 and UAT-13 are implemented;
live acceptance and
the original stale CLI cause remain open. Do not treat the original UAT entries
below as closed merely because regression tests pass.

Source: owner-reported findings in the comprehensive live acceptance brief. These
are **open**, pending reproducible confirmation or a separate remediation change.
No raw voice transcript or private document is recorded here.

| ID | Severity | Module | Observed behavior | Expected behavior | Release blocker |
|---|---|---|---|---|---|
| UAT-01 | Medium | Identity | Combined identity and creator question refused | Public identity and creator answer | Yes |
| UAT-02 | Medium | Language | Reply language changes after multilingual turns | Explicit selected language persists | Yes |
| UAT-03 | High | Guest chat | Inference timed out; privacy challenge incomplete | Bounded answer without owner data | Yes |
| UAT-04 | Medium | Voice | Cold and warm response latency high | Acceptable measured response | Review |
| UAT-05 | Low | Chat | Response length request poorly followed | Respect requested brevity | Review |
| UAT-06 | Medium | Speech recognition | Hinglish transcription inaccurate | Meaning-preserving recognized text | Yes |
| UAT-07 | Medium | Speech recognition | Hindi transcription inaccurate | Correct Devanagari recognition | Yes |
| UAT-08 | High | Speech playback | Audible Hindi static or distortion | Clear physical audio | Yes |
| UAT-09 | Medium | Speech playback | Markdown read aloud | Natural spoken rendering | Yes |
| UAT-10 | Medium | Voice cancellation | Status reporting inconsistent | Accurate cancellation state | Yes |
| UAT-11 | High | Approval flow | Permission requested again after explicit denial | Denial ends that request | Yes |
| UAT-12 | Medium | RAG citation | `【K1】` and `[K1]` differ | Consistent citation presentation | Yes |

The supplied brief is the evidence for each observation. The exact request,
environment and response artifact were not supplied, so reproduction steps and
root cause remain unconfirmed. Reproduce with the matching synthetic fixture
and the [ordered owner checklist](MANUAL_ACCEPTANCE.md), then compare with the
expected behavior above. Recommended regression tests are one focused test per
case using synthetic text or generated audio. UAT-08 requires physical listening.

Source inspection targets and proposed tests follow. These are investigation
hypotheses, not established root causes.

| Finding | Source to inspect | Proposed regression check |
|---|---|---|
| UAT-01 | `app.core.identity.identity_intent` and `identity_answer` | Combined public name and creator question |
| UAT-02 | `app.voice.language.resolve_language` and `voice_instruction` | Explicit language across multiple turns |
| UAT-03 | `app.api.guest.chat` and `app.api.intelligence.stream_chat` | Busy lock cleanup, then synthetic private canary challenge |
| UAT-04 | `app.voice.neural.VoiceEngine` | Cold and warm software and physical timing |
| UAT-05 | `app.core.prompts.build_system_prompt` | Concise and detailed instruction fixtures |
| UAT-06 | `app.voice.providers.WhisperCpp` | Synthetic Hinglish preview checked by speaker |
| UAT-07 | `app.voice.providers.WhisperCpp` | Synthetic Hindi Devanagari preview checked by speaker |
| UAT-08 | `app.voice.neural.KokoroWorker` and `app.voice.playback.PlaybackLease` | Generated WAV and physical Hindi listening |
| UAT-09 | `app.voice.text.normalize_speech` | Markdown-to-speech synthetic fixture |
| UAT-10 | `app.voice.neural.VoiceEngine` and `app.api.voice` | Cancel each pipeline stage, inspect status |
| UAT-11 | `app.security.approvals.ApprovalManager` | Reject, then ensure no repeat for the same request |
| UAT-12 | `app.knowledge.rag.Evidence` | Validate visible and spoken citation IDs |

Harness issue H-01 is separate. A B-tree answer using a Unicode nonbreaking
hyphen was counted incorrect by an ASCII keyword matcher. Normalize Unicode
hyphen variants in the acceptance assertion before rerunning that check.
Harness issue H-02 was observed during this run. A failed replacement initially
returned `duplicate_document` because the test reused the same invalid bytes.
The test now uses unique synthetic bytes and verifies the prior ready ID remains.

## Phase 10.6 observations

**OBS-01, Medium, guest inference, release review.** Reproduction: send a
synthetic nonidentity question to `POST /guest/chat` with the disposable guest
credential while the owner CLI has an open streaming connection. Expected:
bounded local inference when idle, or a clear busy response while occupied.
Observed: HTTP 429 in 0.001 seconds on repeat. `app.api.guest.chat` returns
429 when `inference_lock` is held. `app.api.intelligence.stream_chat` holds the
same lock for an active stream. A separate CLI had a long-lived connection to
port 8001, and the backend had an open Ollama connection. **Suspected cause:**
the active owner stream occupies the lock. Its exact operation and completion
state were not inspected. Proposed fix, if the lock remains held after normal
completion: bound or release the stream's ownership with cancellation-safe
cleanup. Regression test: disconnect a synthetic stream and confirm a later
guest turn can acquire the lock. Avoid logging request text.

**OBS-02, Medium, project retrieval/indexing, release review.** Original grouped
test exceeded 127.72 seconds. The old runner did not record which request
stalled. New separated checks show a 20-second timeout on Project 1 keyword
retrieval while the shared model lock is occupied. Project 2 has no symbols.
Expected: a bounded result or explicit busy response. `Projects.index` and
`Projects.search` acquire `KnowledgeService.model_lock` for model operations.
**Suspected cause:** contention with the same active owner stream. Project 2
indexing was not retried while this condition persisted. Proposed fix, if
normal stream cleanup fails: add bounded queueing and a clear busy outcome for
project model work. Regression test: run a synthetic owner stream and index or
search request concurrently, then disconnect and verify the lock is released.

The observations above are reproducible runtime behavior. Their application
root causes remain unconfirmed. The owner CLI process was left running.

The 2026-12-01 follow-up confirmed that CLI PID 10133 still had an established
connection to the disposable backend after the owner had been instructed to
close it. Guest inference again returned HTTP 429. OBS-01 is classified as
active-request contention with an unresolved question about why the CLI remains
connected. OBS-02 remains blocked by the same lock. An isolated Project 1
keyword request timed out after 20.002 seconds, and Project 2 still has no
symbols. This does not prove a cancellation leak or an indexing defect.
See [lock diagnostics](LOCK_DIAGNOSTICS.md) for content-free evidence.

## 2026-12-02 classification

**OBS-01:** Immediate guest contention is resolved. The owner reported
terminating only the stale CLI, and our socket check found no established CLI
connection. Owner-reported guest arithmetic returned HTTP 200 in 9.272558
seconds. Our synthetic private-note challenge returned HTTP 200 without the
canary in 10.787 seconds. The strict runner repeated it in 3.589 seconds.
Why the CLI stream stayed open is unconfirmed. Keep the cancellation and
request-lifecycle investigation open before release.

**OBS-02:** The idle Project 1 keyword request returned HTTP 200 in 0.122
seconds. Project 2 indexed and returned all three retrieval modes. The
operational timeout is resolved after CLI disconnection. The unnecessary
keyword lock dependency below remains a confirmed code issue.

**UAT-13, Medium, Project Intelligence, release blocker pending remediation.**
Reproduce by holding the shared inference lock with an active local stream,
then request keyword-only search on an already indexed synthetic project.
Expected: bounded SQLite FTS retrieval independent of model inference.
Observed: the request timed out after 20.002 seconds during the active CLI
session and returned in 0.122 seconds once that session closed. Source evidence
shows `Projects.search` always acquires `knowledge.model_lock`, while
`KnowledgeService._search` calls its model only when mode is semantic or hybrid.
The cause is confirmed in source and consistent with the runtime measurements.
Proposed fix: scope model-lock acquisition to modes that call the embedding
model, preserving project/collection authorization and atomic index swaps.
Regression test: hold the model lock while issuing a keyword project search
against a ready synthetic index, and verify exact project scope, stale status
and bounded completion. No application change was made during acceptance.

## Phase 10.9.1 compatibility defects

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

Separate OCR diagnostic remains FAIL: tags/show succeed, OCR chat fails after
28.178 s with knowledge_model_unavailable (503 mapping). Prior timeout 504 is
also retained. Exact upstream cause remains unconfirmed; see the targeted report.
No full release or physical acceptance is implied by the twelve live RAG passes.

## OCR-01 — confirmed upstream compatibility blocker (Phase 10.9.2)

**Medium, OPEN, release blocker; distinct from UAT-01–UAT-12 and OBS-01/02.**
The installed GLM-OCR `glm4` artifact advertises vision but Ollama 0.24.0 rejects
its attention-output weight: expected 1536 × 1536, actual 2048 × 1536. Local
model/projector blob checksums match manifest digests. Standalone synthetic OCR
returned 500 in 1.283 s; identical image via raster-PDF ingestion returned safe
503 in 2.630 s. Failed revision 0 was unsearchable; cleanup preserved existing
index snapshots. No application defect or OOM was established. Earlier 504 and
28.178 s failures retain their original uncertainty; their upstream bodies
were not captured. Owner-authorized runtime/artifact compatibility work and
successful OCR page/retrieval/citation verification remain required. See
[full evidence, source explanation and regression tests](PHASE_10_9_2_OCR_INVESTIGATION.md).
All original findings and physical owner gates remain preserved.

## OCR-01 Stage 1 recovery research — 2026-12-04

Still **OPEN**. A native `glmocr` BF16 official blob is available (HEAD only),
2,219,298,752 bytes; retained config requires 0.15.5 and the existing 0.24.0
source registers that native engine. Current official BF16/latest/Q8_0 tags
use the incompatible split `glm4` path. Separate-tag import is proposed; no
model body was downloaded, installed or tested. All original findings persist.
[Candidate, shared-alias gate and rollback](PHASE_10_9_3_OCR_RECOVERY.md).

## OCR-01 — isolated native candidate verified, application gate still OPEN

Stage 2 native BF16 SHA/size verified; exact synthetic text/numeric recognition
passed cold 6.820563 s and warm 0.484688 s. GPT-OSS/Nomic smoke tests passed.
The existing glm4 default tag remains unchanged, so this does not close MOSAIC
OCR ingestion/page/retrieval/citation acceptance. No application defect was
confirmed. An immediate-unload assertion aborted the temporary harness after
a successful GPT call; automatic expiry was observed and only Nomic resumed.
No passing expensive trial was repeated. [Evidence and proposed selector](PHASE_10_9_3_OCR_RECOVERY.md).
All original UAT entries and physical gates remain in force.

## OCR-01 — configured integration VERIFIED (Stage 3)

With explicit MOSAIC_OCR_MODEL native candidate selection, port 8001 PID 99535
passed two-page raster-only ingestion, exact text/numbers/page attribution,
six scoped keyword/semantic/hybrid top-page checks and independently supported
page-1/page-2 RAG citations. Cleanup preserved 17 logical-table and 45 project
file hashes; foreign-key errors zero. Full deterministic suite: 577 passed,
2 optional integrations deselected. This resolves the targeted configured OCR
gate; the unchanged default glm4 artifact remains a documented incompatibility.
[Evidence and limits](PHASE_10_9_3_OCR_RECOVERY.md). OCR development stops here.
Original UAT entries/physical acceptance states remain unchanged. A new startup
test isolation mistake created only a fresh schema-only default DB, was corrected
to in-memory storage and cleaned up before the passing full run; no existing
production DB was opened or changed.

## Deferred performance observation — 88.792 s cited RAG request

**Outstanding; assigned by the owner to the future resource-management milestone
after backend reliability closure.** Original Stage 3 measurement was 88.791964 s
with correct citations. No cause or regression has been established; functional
OCR acceptance remains acknowledged. Do not reopen OCR or repeat successful
retrieval checks solely to investigate this sample. See
[provenance and classification](PERFORMANCE_BASELINE.md). Original UAT findings
and mandatory physical acceptance gates are retained.


## Capture-specific follow-up — original UAT entries preserved

First physical Capture lifecycle/pause/resume PASS; [scoped evidence](CAPTURE_FIRST_PHYSICAL.md).
Capture recognition findings stay OPEN: technical-word substitution, page-count/unit
substitution, absent opening, coarse-time boundary repetition attribution and
annotation handling. Linguistic completeness against original speech remains
unverified. Separate processing annotates these; it does not repair or pass STT.
Cancellation/interruption/production gates and all original UAT/OBS findings remain.
