# Owner actions after automated Phase 10.6 checks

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
