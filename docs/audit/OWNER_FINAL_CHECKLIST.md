# Owner actions after automated Phase 10.6 checks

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
