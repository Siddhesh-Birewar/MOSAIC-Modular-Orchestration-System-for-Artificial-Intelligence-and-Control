# Phase 11 readiness gate

## Separate work priority from release readiness

**Phase 11 remains NO-GO; PR #10 stays draft.** The owner requested an English-first
MVP strategy assessment, not a gate waiver or implementation. The
[priority/branch proposal](../ROADMAP.md#proposed-mvp-development-sequence--planning-only)
classifies remaining gates by critical safety, MVP usability, production release
and noncritical impact. All mandatory checks retain their
status and release requirement. Relevant P0 safety/crash/integrity defects or
missing shared-path evidence block that integration/use; independent isolated
work can proceed after its scope is established without claiming release GO.
Existing source/auth/guest/project/OCR/persistence passes are not reopened just
because a runner has unconditional REVIEW/SKIP entries. Outstanding native consent,
endpoint recovery, timing, language/acoustic and deployment requirements remain.
Attempt 2 now completed speaking/idle with released transports, but 4 device
underruns and excessive speech/repair delay remain P1 findings. Spoken Hindi
rather than Hinglish is confirmed; acoustic quality remains unverified. No
implementation or application test run here.

## Initial Hinglish report — recognition FAIL, later completion recorded above

**NO-GO.** Both attempts had inaccurate recognition and technical terminology.
First rejected/idle confirmed; second accepted with a lengthy Hindi-heavy answer
and correction warning. Final repair, audio and recovery for attempt 2 remain
unverified. Source confirms hi mapping for STT, not its causality. Consolidated
findings include Hinglish STT, term preservation, response consistency and voice
brevity, with implementation deferred. [Evidence](PHYSICAL_HINGLISH_ATTEMPTS.md).
UAT-07, Hindi acoustic quality, OBS-03 and other mandatory gates persist. PR #10 draft.

## Hindi accuracy gate remains OPEN

**NO-GO.** The owner accepted an inaccurate Hindi transcript; this is not a
recognition PASS. Correct Hindi reply text does not close UAT-07. Visible paste
markers are separately tracked as OBS-03, with correct status-command dispatch.
English functional PASS is retained. Human heard-onset evidence and other
mandatory gates remain open; performance optimization is deferred to resource
management. [Current report](PHYSICAL_HINDI_STT_OBSERVATION.md). PR #10 draft.

## Physical Test 1 follow-up

**NO-GO.** The pre-synthesis HTTP 422 metadata correction is deployed on
owner-restarted PID 21700. Targeted synthetic low generation and actual Kokoro
synthesis pass, alongside safe HTTP diagnostics and real-PTY paste checks.
[UAT-15/16 and evidence](PHYSICAL_TEST_1_VOICE_HTTP.md#owner-supervised-targeted-live-verification).
The owner confirmed English functional Test 1 passed, including clear natural
speech and idle recovery. Independent human audible-onset timing and remaining
mandatory owner gates are pending. Next case Hindi only. PR #10 remains draft.

## Current gate after Phase 10.9.3 Stage 3

Configured native OCR integration passed targeted two-page text/page/retrieval
and factual citation checks. [OCR stop point and owner handoff](PHASE_10_9_3_OCR_RECOVERY.md).
This closes the targeted OCR recovery gate for explicit candidate selection;
it does not make the unchanged old default artifact compatible. Do not start
more OCR work to clear historical runner entries. **Phase 11 remains NO-GO**
pending mandatory physical voice/language/audio/cancellation/Music consent and
outcome acceptance, alongside existing documented deployment requirements.
No merge/tag or automatic approval follows from these software results.

## Historical OCR blocker — Phase 10.9.2 (configured recovery verified in Stage 3)

**NO-GO.** Installed GLM-OCR cannot load in Ollama 0.24.0 due to a confirmed
attention tensor shape mismatch. No application fix or model/runtime replacement
was attempted. Successful OCR extraction, page-accurate retrieval and citations
remain blocked until an owner-authorized compatible runtime/artifact is verified.
See [current evidence and exit gate](PHASE_10_9_2_OCR_INVESTIGATION.md).
Existing physical release gates remain mandatory.

Phase 10.9 remains **NO-GO**. Model tool visibility, truthful outcomes, input
parsing and software timing have focused fixes; see
[the reliability report](PHASE_10_9_RELIABILITY_REPORT.md). Endpoint microphone
shutdown, new voice Music consent/outcomes, background interference and broader
language/acoustic acceptance remain open. No release/merge is authorized by
automated regression or narrow synthetic model probes.

Phase 10.7 remediation is in progress. The full deterministic suite at the
Package E head passed 465 tests with two opt-in skips, and cached-model
integrations passed. The old disposable backend has not yet been restarted
into this code. Whisper mixed-language accuracy, physical Hindi audio,
supervised recovery and owner acceptance remain open. **NO-GO for Phase 11.**
See [the remediation report](PHASE_10_7_REMEDIATION_REPORT.md).

**NO-GO for Phase 11.** Phase 10.5 fixed AUD-10 for cooperating backends and added
a separate, default-off stateless guest capability. Exact-revision approval
decisions are rejected once a run is being cancelled or its grant is revoked.
These changes passed disposable verification. Owner acceptance is still pending.

Before reconsidering readiness:

1. Complete combined owner acceptance. Physical audio, Apple Music consent,
   the guest and owner smoke checks and the live approval flow need owner evidence.
2. Keep one writable backend per database and the data directory under the
   owner OS account. Third-party processes and pre-10.5 binaries cannot be
   coordinated by MOSAIC's companion lock.
3. Approve and run the targeted development-tool updates. Verify rules and
   required checks as the repository administrator. The Ollama listener was
   identified and its signed bundle verified. Independent installer archive
   verification and complete advisory coverage remain outside the evidence.
4. Re-evaluate executable sandboxing and permissions against any concrete proposal
   to expand automation or guest authority. SQLite encryption remains a future
   design decision.

See [closure evidence](PHASE_10_5_CLOSURE.md) and [manual acceptance](MANUAL_ACCEPTANCE.md).
