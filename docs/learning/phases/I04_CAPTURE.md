# I04 Capture integration preparation — 20-topic guide

**Status:** fixture-only branch. Read the [matrix](../../integration/I04_CAPTURE_MATRIX.md)
and [CaptureSession](../../../backend/app/capture_session.py) with this guide. No
recording, owner data mutation, live backend bridge or milestone acceptance is claimed.

1. **Problem:** Capture has a local controller, while the frontend has no Capture session transport.
2. **Necessity:** A typed boundary exposes the missing transport before granting device or data access.
3. **Prerequisites:** I02 chat and I03 physical gates remain open; a reviewed native bridge and permission flow are future work.
4. **Technologies:** Python `CaptureSession`, TypeScript projections and Node's test runner; no new dependency.
5. **Selection rationale:** [CaptureSessionPort](../../../frontend/particle-preview/lib/capture/integration.ts) separates the existing Python controller from a future UI bridge.
6. **Alternatives/trade-offs:** Inventing HTTP controls would misstate the contract. A native bridge needs lifecycle/security review; a fixture cannot validate hardware.
7. **Architecture/data flow:** CLI → local controller → private journal → source-linked derivatives → explicit library import. There is no direct browser path to the journal.
8. **Algorithms/mathematics:** The fixture projects 16 kHz frame counts and monotonic event sequence/duration; it never infers linguistic correctness from audio coverage.
9. **Chronological implementation:** Inspected controller, CLI, format and library routes; then built projections, a memory-only fixture and tests.
10. **Important code:** `CaptureSession.snapshot`/`events_after`, [projectCaptureEvent](../../../frontend/particle-preview/lib/capture/integration.ts), and [CaptureFixture](../../../frontend/particle-preview/lib/capture/fixture.ts).
11. **Communication:** State events carry checkpoint references and elapsed time; transcript content requires an explicit private journal read.
12. **Commands:** From `frontend/particle-preview`, run `node --experimental-strip-types --test tests/capture-fixture.test.mjs` and `npm run typecheck`; neither opens a device.
13. **Errors/root causes/solutions:** No implementation defect is asserted here. Missing HTTP session routes are a documented integration gap, not a transient error.
14. **Performance experiments:** None. Fixture time/frame arithmetic is synthetic, not audio, device-stream or physical timing.
15. **Security:** No browser credentials, filesystem roots, microphone, import or inference. A later bridge needs narrow owner authorization and private journal isolation.
16. **Testing:** Deterministic tests cover pending worker acknowledgments, stale events, checkpoint privacy, cancel and rejected snapshots; physical behavior is untested.
17. **Git milestones:** Branch `feature/i04-capture-fixtures` starts at integration checkpoint `6e1d55c`. Acceptance open; no merge or tag.
18. **Limitations:** No HTTP start/pause/resume/stop/cancel; no live raw/cleaned transcript adapter or UI.
19. **Rebuilding exercise:** Create a synthetic session, project a late event after cancellation, and prove it cannot revive recording.
20. **Educational content idea:** Show the difference between a pending control response and a confirmed worker state, using synthetic events only.
