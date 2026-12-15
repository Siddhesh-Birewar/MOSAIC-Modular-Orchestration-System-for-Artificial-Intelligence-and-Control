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
