# Independent MVP — Priority 1 lifecycle reliability

Current implementation evidence, 2026-12-05, parent `80bcb09`; not a new roadmap
phase or physical acceptance. [One-case guide](../../BACKEND_LIFECYCLE.md).

## 1. Problem

Queued voice requests were not cancellable until acquiring a shared lock. CLI
transcription lacked session tagging and unresolved transport cleanup could show idle.

## 2. Why needed

A cancelled request must not start work later, leak admission or encourage device
reuse before cleanup. A fast response is secondary to correct lifecycle behavior.

## 3. Prerequisites

Async tasks, cancellation/finally, locks, context-manager leases, threading, UUID
correlation and the difference between requested cancellation and completed cleanup.

## 4. Technologies

Existing asyncio, threading, HTTPX, FastAPI, UUIDs and pytest; no new dependency.

## 5. Selection rationale

Reuse `_connected` rather than inventing a second request registry or control API.
Reuse existing `/voice/cancel` and supervised Capture controller.

## 6. Alternatives/trade-offs

Shorter model timeouts would not fix queue visibility. Killing a shared backend
would affect unrelated data/work. Selected earlier registration and truthful state;
a best-effort remote cancellation is still not physical hardware-release proof.

## 7. Architecture/data flow

Authenticated voice request → registered operation → shared lock → admission →
provider → cleanup. Cancel/disconnect interrupts queue or active provider. CLI
interrupt → close request plus matching cancel; no automatic chat/tool replay.

## 8. Algorithms/concepts

A UUID identifies one request scope; cancellation tombstones last 60 s. Resource
leases and lock scopes release in finally. Idle requires no live old transport or
capture process; this is a lifecycle invariant, not a latency optimization.

## 9. Chronology

Read retained physical and synthetic evidence; reproduced seven queue/idle failures
and an interrupt failure; moved guarded scopes, tagged transcription and corrected
idle reporting; added active admission cleanup coverage; ran affected checks and
refreshed contract 1.0.1; prepared one independent physical Capture case.

## 10. Important files/functions

[voice.transcribe/voices/synthesize/_connected](../../../backend/app/api/voice.py),
[VoiceSession.once/run](../../../scripts/voice.py),
[new regressions](../../../backend/tests/test_lifecycle_cancellation.py).

## 11. Communication

Existing authenticated HTTP control and local callback states are unchanged. No
frontend, CORS change, bridge or new endpoint. Cancel response counts requests;
callers must still wait for cleanup and stop their own hardware.

## 12. Commands

From isolated MVP root, existing environment:

```bash
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python -m pytest -q -c backend/pyproject.toml backend/tests/test_lifecycle_cancellation.py
PYTHONPATH=backend:. ../MOSAIC/backend/.venv/bin/python scripts/export_frontend_contract.py --check
```

These use no microphone/model. The separate owner Capture command in the guide
only records after explicit `start`; private environment paths are not committed.

## 13. Errors/root causes/solutions

Before changes, registration assertions failed because the lock await preceded
_connected; idle guard ignored pending threads; interruption sent no correlated
cancel. Corrected these three paths. Active cancellation releases admission/lock.
The existing TestClient deprecation remains; dependencies were not reinstalled.

## 14. Performance/measurements

Affected 88 checks passed in 10.13 s; 11 stream/CLI/contract checks in 1.55 s. These
are synthetic runner durations, not voice latency. Local status read found normal
pressure/headroom; no sustained/idle benchmark. No real inference or optimization.

## 15. Security

Owner auth, local origins, resource floors, model/tool approval and single-use
argument-bound grants unchanged. No personal notes/audio/credentials in test data.
The 2 s timeout bounds only cancellation control; no model safety timeout reduced.

## 16. Testing

Controlled locked queues/provider fakes test cancel/disconnect, no late entry,
active cleanup and a fresh request. CLI interrupt correlates the tag; old transport
blocks idle and reuse. Existing synthetic child reaping, streaming, Capture and
native-command approval/replay tests pass. They do not prove CoreAudio recovery.

## 17. Git/milestones

Same codex/mvp-resource-foundation branch and dependent draft PR #11; PR #10 remains
draft. Use git log -- backend/tests/test_lifecycle_cancellation.py for the commit.
No merge/tag, new phase or production GO.

## 18. Remaining limits

Running owner backends were not restarted; queue fixes need authorized deployment.
Physical endpoint/transcription/thinking/Capture cancellation and native approval/
outcome gates remain. English performance and recognition are separate future work.

## 19. Rebuild exercise

Hold a fake voice lock, enqueue one tagged request, cancel it and prove the provider
was never entered. Then release the lock and show a fresh request works. Cancel
an active fake provider and check admission count zero without force-unlocking.

## 20. Educational content

Show how cancellation can miss work hidden behind a lock; explain why cancelling a
request is not equivalent to killing a process; demonstrate why idle must follow
cleanup. Use synthetic speech and never display private request data.
