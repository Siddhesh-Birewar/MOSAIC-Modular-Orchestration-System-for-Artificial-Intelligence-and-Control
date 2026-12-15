# N01 recovery-first learning guide

[Recovery source](../../../backend/app/personal/capture_recovery.py), [API](../../../backend/app/api/capture_recovery.py), [panel](../../../frontend/particle-preview/components/capture-recovery.tsx), [tests](../../../backend/tests/test_capture_recovery.py), [procedure](../../integration/N01_CAPTURE_NOTES.md).

## 1. Problem

Browser long dictation has no durable Capture integration.

## 2. Need

Recover complete checkpoints without another recorder or Notes database.

## 3. Prerequisites

N00 accepted at b682cc7; physical recording requires separate approval.

## 4. Technologies

Existing Python/FastAPI/SQLite and React/Next; no installation.

## 5. Selection

Reuse CaptureSession journal, NotesBundle and Library rather than invent another pipeline.

## 6. Trade-offs

Recovery-first cannot record live; it avoids competing microphone owners.

## 7. Architecture

Staged journal → private snapshot → deterministic review → approved import → canonical readback.

## 8. Algorithms

SHA-256 binds approval to raw bytes; Library key binds session/digest/notes revision and rejects changed imports.

## 9. Chronology

Baseline tests, adapter/staging, frontend review, synthetic tests, contract regeneration and documentation. No hardware experiment.

## 10. Important code

CaptureRecovery.review/import_note; stage_capture_recovery.stage; CaptureRecoveryPanel; PrivateProductivityClient.captureImport.

## 11. Communication

Three authenticated recovery routes behind the existing separate productivity grant; no arbitrary paths.

## 12. Commands

Use the N01 owner procedure; staging never opens SQLite and launch still requires approval.

## 13. Errors

Changed source/conflicting import/no approval fail explicitly; old queue-event contract assertion was stale and corrected.

## 14. Performance

No measured device speedup, audio timing or memory improvement. Bounded private reads/review only.

## 15. Security

No-follow private single-link journals, UUID-only routes, no raw diagnostic logs or cloud fallback.

## 16. Tests

New recovery fixtures plus existing lifecycle/cancel/isolation/voice/chat tests. Physical tests remain pending.

## 17. Git

Base b682cc7; remain on native feature branch; PRs #5–#11 draft, no merge/tag.

## 18. Limits

No live device bridge, simultaneous microphone lease, external derivative edits or full physical acceptance.

## 19. Rebuild exercise

Create a synthetic journal in a disposable test, interrupt its final line and verify retained checkpoint metadata plus idempotent save.

## 20. Education

Explain why readback is needed before a saved message and why audio coverage is not word completeness.
