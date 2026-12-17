# N01B learning guide — physical acceptance pending

[Ownership](../../../backend/app/voice/ownership.py), [live bridge](../../../backend/app/personal/live_capture.py), [browser adapter](../../../frontend/particle-preview/lib/voice/microphone.ts), [fake live tests](../../../backend/tests/test_live_capture.py), [acceptance procedure](../../integration/N01B_LIVE_CAPTURE.md).

## 1. Problem

Different microphone processes needed one authoritative ownership boundary.

## 2. Need

Prevent accidental concurrent recording without destroying durable checkpoints.

## 3. Prerequisites

Accepted N01 recovery slice a862b90; explicit physical launch approval remains required.

## 4. Technologies

Existing fcntl, psutil, asyncio, CaptureSession, browser media APIs and SQLite services.

## 5. Selection rationale

Persistent leases survive backend interruption; a kernel lock makes acquisition atomic.

## 6. Alternatives and trade-offs

React/backend mutexes reset; TTL takeover is unsafe. Native global exclusion is not claimed. Lost browser acknowledgment sacrifices availability to preserve exclusion.

## 7. Architecture/data flow

Authenticated acquisition → device adapter → durable active journal → verified cleanup → immutable recovery → explicit Library save/readback.

## 8. Algorithms/mathematics

Capability hashes bind releases; process PID plus birth time prevents reuse confusion; event sequences reject older snapshots.

## 9. Chronology

Baseline; device-path trace; ownership wrapper; supervised worker identity; live lifecycle; fake tests; contract/build checks. No physical test executed.

## 10. Important code

MicrophoneOwnership.acquire/release/reconcile, CaptureSupervisor._acquire_microphone, LiveCapture.start/control/status/close and ownedMicrophone/stopOwnedMicrophone.

## 11. Communication

Exact authenticated device/lifecycle routes; private chat transport for browser devices and productivity grant for Notes, never a generic proxy.

## 12. Commands

Prepared owner command and stopping conditions are in N01B_LIVE_CAPTURE. There is no command authorizing inference or deleting a lease marker.

## 13. Errors/root causes

Browser fixtures initially lacked fake authority; cancellation tests mistook a terminal label for cleanup. Both evidence limits are recorded; unknown cleanup stays blocked.

## 14. Performance experiments

No physical memory/latency/accuracy result. Bounded status polling and existing resource checks are implementation details, not measured speedups.

## 15. Security

No automatic takeover, unscoped paths, arbitrary commands, raw diagnostic content, cloud provider or altered budgets.

## 16. Testing

Cross-process/fake-device tests cover arbitration, controls, cancellation, handoff and recovery; reused controller tests cover overlap/backpressure. Hardware permission and closure remain unproven.

## 17. Git milestones

Baseline a862b90; draft PRs #5–#11 remain draft; no merge/tag. Final commit is reported at handoff.

## 18. Limitations

No OS-wide guarantee; old binaries/noncooperating clients are outside the protocol. Lost browser cleanup can require supervised recovery. Native physical gates remain open.

## 19. Rebuilding exercise

Use isolated fixtures to race two acquisitions, cancel a fake STT coroutine and recover an interrupted journal only after injected death proof. Never test by opening a real device without approval.

## 20. Educational content

Explain why ownership survives pause and why Cancelled is different from cleanup confirmed, using synthetic examples.


## PA-REPAIR-03

- Base `8fff811`. The owner reported incomplete recognizer output from a two-minute recording. The [capture session](../../../backend/app/capture_session.py) already tracked PCM frames, pending spools and final flush. The previous review used raw text even when checkpoint display text held verified deduplication. Twelve-second windows with a 1.5-second overlap give the existing recognizer more boundary audio. No original recording replay was authorized, so the earlier omissions cannot be attributed to a measured cause.
- The [review UI](../../../frontend/particle-preview/components/capture-recovery.tsx) reads bounded live state and an immutable review snapshot. Audio is retained per recording when requested. The verified frame coverage is independent of recognizing the full speech. Owner edits become Note content while the original journal stays available.
- [Native display privacy](../../../src-tauri/src/display_privacy.rs) defaults to protected and stores only an opt-in flag. [Private retrieval](../../../backend/app/personal/knowledge_commands.py) uses canonical Notes and recordings. Deterministic lookup works without Ollama. Explicit synthesis sends a bounded excerpt as data through the existing text-only path.
- Rebuild with synthetic fixtures. Cross a chunk boundary, retain one WAV, compare raw and deduplicated text, save one Note twice with the same request, verify one record, and test an altered import conflict. Verify scope enforcement on Chat synthesis. An initial test exposed Open being routed as an application request. Exact personal lookup now takes precedence over the application fallback.
- The [owner checklist](../../integration/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-03-owner-check) keeps screenshot behavior, physical transcription accuracy, live rendering and persistence distinct from build and fixture evidence. A simple demo can show synthetic notes searchable and source-linked without any model loaded.
