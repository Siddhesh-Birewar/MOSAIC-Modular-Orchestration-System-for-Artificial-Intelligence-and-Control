# Owner actions after automated Phase 10.6 checks

## Strategy review checkpoint — completion known, gates unchanged

The owner confirmed attempt 2 speaking finished and returned idle, with reaped
capture and release flags false. Do not repeat it to establish completion. STT
remains failed; spoken language is Hindi rather than Hinglish; acoustic quality is unverified, with 4
reported underruns. [Completion evidence](PHYSICAL_HINGLISH_ATTEMPTS.md#attempt-2-completion-update--one-event-no-recognition-pass).
The latest request establishes an MVP-oriented sequence before implementation;
see [the proposal](../ROADMAP.md#proposed-mvp-development-sequence--planning-only).
No new physical case is launched in this assessment. Proposed next safety evidence
is the existing outstanding endpoint-shutdown recovery case, not previously
completed basic listening tests. Later language/acoustic/consent/automation and
other mandatory cases remain; lower priority does not waive them. No restart,
new model, decoding/endpoint change or broad cycle. PR #10 draft; Phase 11 NO-GO.

## Initial Hinglish owner report — superseded by completion evidence

Both recognition attempts failed terminology and Hindi spelling. Attempt 1 was
rejected and returned idle; attempt 2 was accepted despite errors. Its technically
correct but lengthy/Hindi-heavy answer triggered a correction warning; final
repair/audio/idle release remain unverified. [Evidence](PHYSICAL_HINGLISH_ATTEMPTS.md).
No fresh capture is requested here. Establish completion/release from existing
output/status before guiding another physical case; do not infer a PASS from
recovery entry. Auto switching, cancellation/endpoint recovery, remaining acoustic
and native approval cases stay pending. Hindi STT/acoustics, OBS-03 and independent
heard-onset requirements persist. Consolidate findings before fixes. PR #10 draft,
Phase 11 NO-GO; no service/model/decoder/endpoint changes.

## Current continuation — independent Hinglish case, PENDING

English functional Test 1 passed. Hindi STT UAT-07 and visible-marker OBS-03 stay
OPEN; Hindi acoustic quality and independent human heard onset stay outstanding.
The owner authorized collecting remaining physical evidence before consolidated
remediation. The language cases in manual acceptance are separate, so one tools-off,
fresh-conversation Hinglish attempt can proceed while those findings remain open.
[Present only this case now](MANUAL_ACCEPTANCE.md#next-single-physical-test-hinglish),
then wait for its result. Do not infer any pass from this plan.
Later auto switching, cancellation/endpoint recovery, playback and native approval
cases remain mandatory and must be presented one at a time. Preserve Small,
decoder/endpoint settings and Stable; resource optimization stays deferred.
Use the current port 8001 configuration. PR #10 draft; Phase 11 NO-GO.

## Guided execution — one test at a time

The owner acknowledged OCR acceptance; stop OCR development. Present only one
physical case and wait for its result before the next. Start with English
recognition, then Hindi/Hinglish. Follow with microphone cancellation/endpoint
recovery, Stable playback and physical latency, voice Music approval/outcomes,
Calculator/native application control and remaining mandatory UAT closure.
Do not expose the full checklist as a simultaneous batch, auto-approve actions,
or rerun successful retrieval/OCR checks without a regression reason. Use the
existing port 8001 backend/configuration. The detailed checklist below remains
reference material; it is not an instruction to run all cases together.

## Next owner step — physical acceptance after OCR PASS

Configured OCR is verified on restarted PID 99535; no further OCR cycle is
needed. [Stage 3 evidence](PHASE_10_9_3_OCR_RECOVERY.md) records exact pages,
retrieval, genuine supported citations and unchanged existing indexes/sources.
Continue the existing numbered voice/Music/cancellation checks below in the
owner terminal. Keep Stable, use synthetic speech and inspect transcript preview;
reject inaccurate recognition. Confirm Hindi/Hinglish/auto consistency, audible
quality, endpoint-shutdown Ctrl+C recovery and fresh voice Music approvals,
macOS consent and actual outcomes. Record measured physical onset separately
from software timing. Never auto-approve sensitive actions or save private audio.
PR #10 stays draft; Phase 11 remains NO-GO until mandatory gates pass.

## Historical OCR checklist — verified for the configured native candidate

- [x] Review/authorize a compatible runtime/artifact pair before installation or
  replacement. The current pair fails tensor loading; no timeout increase helps.
- [x] After supervised compatibility work, verify a standalone synthetic image
  and disposable port 8001 raster-PDF ingestion, expected page-1 text, scoped
  keyword/semantic/hybrid retrieval and factually supported page-1 citation.
- [x] Record cold and genuinely resident warm timings separately and remove only
  new synthetic records. Preserve normal backend/daemon coordination.

[Exact diagnosis, reproduction and exit criteria](PHASE_10_9_2_OCR_INVESTIGATION.md).
Phase 10.9.1 RAG checks are already verified. Existing audio, language, Music
consent/outcome and microphone cancellation gates are not bypassed.

Completed by Phase 10.9.3 Stages 2–3 for explicit native selection only.
[Actual verification and limits](PHASE_10_9_3_OCR_RECOVERY.md).

## Current Phase 10.9 owner verification

The prior listening-cancellation, repeated capture, English/Hindi sample, auto
language switch, speech Ctrl+C and direct Music pause/resume observations are
recorded in [the report](PHASE_10_9_RELIABILITY_REPORT.md). Endpoint-shutdown
cancellation and the new voice Music path are still pending. Keep port 8000
unchanged. New backend schemas/metrics require the existing supervised port
8001 restart procedure with the same disposable environment; start a fresh CLI
afterward. The agent did not restart either backend.

From repository root, load the existing owner token privately (`set -a`,
`source .env`, `set +a`), then run:

```sh
backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8001
```

1. Enter one command per prompt. Test `/voice`, including a single-line paste.
   Multiline/control paste must be rejected; concatenated commands must not
   be guessed apart or executed as a batch.
2. Set `/transcript-preview on`, `/voice-tools off`, `/playback stable`.
   Select `/language en`, then `hi`, `hinglish`, `auto` for separate `/voice`
   trials. Verify technical names/numbers and reject incorrect transcripts.
   Test auto English-to-Hindi switching again. Use existing headphones and
   `/mic` selection to compare background audio; no automatic muting occurs.
   A whole `(Music)` annotation must not reach chat. Speech/music separation
   itself remains unsupported.
3. Press Ctrl+C near endpoint shutdown, then make a fresh capture. Inspect
   `/voice-status`: worker reaped true, capture releasing false, truthful outcome.
   Repeat speech Ctrl+C and verify no stale audio. Capture-session duration is
   not cancellation latency. A native playback freeze needs a separate sample.
4. Restore `/voice-tools on`, `/rag off`, `/project off`. Request Calculator
   launch plus entering a calculation: verify fresh permission and a clear
   unsupported-control notice. Reject once; ask again before separately approving
   one launch. Visually check Calculator; dispatched does not mean physically open.
5. Explicitly enable `/plugin enable music` only for this test. In quiet audio,
   request resume/play, then pause through voice. Verify `music_play` or
   `music_pause` and fresh consent every time. Reject one request and confirm
   physically that no playback change occurred; a second attempt must be a new
   user request. Optional direct `/plugin call music_play {}` and
   `/plugin call music_pause {}` also need approval. Toggle remains direct-only.
   Confirm OS Music consent and actual audible outcome. If failure occurs,
   record only its safe category, not credentials or private arguments.
   Finish with `/plugin disable music`.
6. Optional Fast/Balanced trials must use the same prompt/model/language and
   warm/cold conditions. Record endpoint wait, confirmation time, model load,
   raw content, released answer, generated audio and device start separately.
   Measure physical heard onset with an explicit clock origin. Return to
   `/playback stable`; Stable remains the default.

Do not repeat the old broad acceptance cycle merely to clear hard-coded runner
REVIEW/SKIP entries. Automated project/RAG/condition evidence is in the current
report. Physical acoustic/consent and endpoint cancellation gates keep Phase 11
NO-GO.

## First: verify the UAT-10 microphone isolation fix

Keep both backends running and start a fresh CLI. Follow the
[four-step microphone procedure](../VOICE_CAPTURE_RECOVERY.md#owner-verification--restart-the-cli-only)
for English/Hindi/Hinglish, Ctrl+C at listening and endpoint shutdown, repeated
capture and no surviving worker. Inspect `/voice-status` for `worker_reaped`
and `capture_releasing`. Do not treat the synthetic hang tests as physical
verification. A playback freeze still needs its own native diagnostic.

## Current Phase 10.8 owner checklist

PID 30143 and disposable recovery were verified against `64275f5`. Do not
repeat the completed restart merely to clear the runner's hard-coded SKIP.
Current results and exact evidence limits are in
[Phase 10.8](PHASE_10_8_LIVE_VERIFICATION.md). Use only synthetic questions.

1. From repository root, load the existing token privately with `set -a`,
   `source .env`, `set +a`, then run
   `backend/.venv/bin/python scripts/chat.py --backend http://127.0.0.1:8001`.
2. Enter `/tts kokoro`, `/reasoning low`, `/transcript-preview on`,
   `/voice-tools off`, `/playback stable`, `/language en`, `/voice`.
   Repeat with `/language hi`, `/language hinglish`, `/language auto`.
   Reject wrong words; verify selected language persists and auto follows a
   real conversational language change. Do not accept a wrong transcript
   merely because its script is valid.
3. Test `/playback fast`, then `/playback balanced`, `/prebuffer 1.0`,
   `/buffer-segments 2`. Listen for Hindi static, echo, repeated or missing
   words and overlaps. Use `/voice-status` after each. Measure actual heard
   onset separately from device-stream start. Return to `/playback stable`.
4. Press Ctrl+C during listening, generation, synthesis and playback. Confirm
   prompt stop, accurate displayed state, no stale audio and a fresh working
   turn. Physical status remains unverified by API cancellation tests.
5. Set `/rag off`, `/project off`, `/voice-tools on`. Ask to launch an
   allowlisted application and reject once. Make a fresh request and approve
   only that prompt, then visually confirm the application. Repeat one voice
   rejection. Test Apple Music separately with its fresh consent prompts;
   record actual OS consent and outcome. No application or Music approval
   was automated in Phase 10.8.
6. Finish the remaining source exclusion/inert-file, RAG OCR/injection/page
   checks and condition-trigger recovery in the detailed
   [combined procedure](MANUAL_ACCEPTANCE.md). Use the existing fixture and
   reviewed scopes; physical and consent evidence cannot be inferred from CI.

The following older checklist is retained as historical context.

Phase 10.7 implementation has changed request streaming, speech normalization,
identity, citations and response-length guidance. The existing port 8001
process may still run older imported code. Follow the supervised disposable
restart below before using it to accept this revision. Check the
[remediation finding checklist](PHASE_10_7_REMEDIATION_REPORT.md) against
the observed behavior. Keep Phase 11 blocked until those checks pass.

For the manual B-tree answer comparison, normalize Unicode hyphen variants
before matching the word `B-tree` (H-01). The strict runner has no equivalent
answer-text matcher. Do not treat a spelling-only mismatch as a model defect.

Use the documented disposable fixture and backend on port 8001. Keep the
normal backend on port 8000 untouched.

1. The stale acceptance CLI connection has closed and model-backed project and
   guest checks passed. For supervised recovery, stop only the disposable
   backend on port 8001 normally, then restart it with the same fixture
   environment. Use the [restart procedure](MANUAL_ACCEPTANCE.md#10-restart-and-backup-recovery).
   Confirm collection, document, note, project, task, memory and milestone IDs,
   plus notification history. Confirm a competing backend cannot take the same
   database lease. Do not touch the normal backend on port 8000.
2. Listen to Stable, Fast and Balanced playback. Confirm actual audible onset,
   Hindi pronunciation, static, distortion, overlaps, repeated words, Markdown
   speech and cancellation recovery. Use [voice commands](MANUAL_ACCEPTANCE.md#3-voice-and-playback).
3. Speak short English, Hindi and Hinglish synthetic prompts into the microphone.
   Confirm transcript preview, selected language and rejection of wrong words.
4. Complete actual macOS application launch and Apple Music consent only through
   fresh individual approvals. Check explicit denial does not trigger a repeat.
Physical playback, microphone capture, consent, live side effects and supervised
process control require the owner. All other pending checks remain in the
[test matrix](ACCEPTANCE_TEST_MATRIX.md) for automation.

## Current RAG verification prerequisite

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

## Phase 10.9.3 proposed first authorization

Review the [concrete native candidate proposal](PHASE_10_9_3_OCR_RECOVERY.md).
First scope: one pinned official 2,219,298,752-byte download, new separate tag,
standalone cold/warm recognition and existing GPT-OSS/Nomic smoke checks.
Current tags/runtime remain unchanged. The later MOSAIC integration decision
requires explicit approval because OCR currently hardcodes a shared alias.
No download, installation or inference has occurred in Stage 1.

## Phase 10.9.3 Stage 2 completed; next decision

The authorized isolated download/import and standalone cold/warm OCR passed;
GPT-OSS/Nomic smoke checks passed. The candidate is retained; original tags and
runtime remain intact. No restart or backend/fixture mutation was performed.
Review [the preferred configuration option](PHASE_10_9_3_OCR_RECOVERY.md):
owner startup selector with default glm-ocr:latest unchanged. Application code,
port 8001 process configuration and targeted two-page ingestion/retrieval/cited
RAG verification require separate approval. Physical release gates remain open.
