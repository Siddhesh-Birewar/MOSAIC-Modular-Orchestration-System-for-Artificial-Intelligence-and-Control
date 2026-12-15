# I04 Capture integration matrix — preparation only

**Status:** typed projection and deterministic in-memory fixture. No recording, owner
data import, formatting inference, or production Capture UI is enabled. I02 real chat
and I03 physical voice acceptance remain open.

The existing [CaptureSession](../../backend/app/capture_session.py) is a local Python
controller used by [the Capture CLI](../../scripts/capture.py), not an HTTP service.
Its controls return a pending state; worker acknowledgments and sequenced events
confirm completion. The [typed frontend port](../../frontend/particle-preview/lib/capture/integration.ts)
describes a possible future native bridge without registering routes. The
[fixture](../../frontend/particle-preview/lib/capture/fixture.ts) uses synthetic data only.

| Capability | Existing backend contract | I04 adapter / gap |
| --- | --- | --- |
| Start | `CaptureSession.start()` / CLI `start` | Typed port; no HTTP route |
| Pause | `CaptureSession.pause()` / CLI `pause` | Pending `pausing` then worker `paused`; no HTTP route |
| Resume | `CaptureSession.resume()` / CLI `resume` | Pending `resuming` then worker `recording`; no HTTP route |
| Stop | `CaptureSession.stop()` / CLI `stop` | `stopping → draining → completed`; no HTTP route |
| Cancel | `CaptureSession.cancel()` / CLI `cancel` | Terminal cancellation and late-event rejection; no HTTP route |
| Duration | `CaptureEvent.elapsed_seconds` since start | Project from sequenced events; snapshots have no duration |
| Raw transcript | Private `transcript.jsonl` journal / `inspect_session()` | Explicit checkpoint read in fixture; live events contain references, not text; no HTTP route |
| Cleaned transcript | [NotesBundle](../../backend/app/capture_processing.py) derivative | Local file workflow; no direct HTTP derivative route |
| Uncertainty | Journal warning/review flags, `linguistic_completeness: unverified` | Preserve review state; no claim of word accuracy |
| Provenance | C#### checkpoint IDs, frame ranges, hashes and source links | Projection stores IDs only; [CaptureSource](../../backend/app/personal/contracts.py) validates imported provenance |
| Editable notes | `PUT /library/notes/{identity}` with revision | Existing authenticated endpoint after explicit import; no fixture mutation |
| Revision history | `GET /library/notes/{identity}/revisions` | Existing authenticated endpoint |
| Export | `GET /library/notes/{identity}/export` | Existing authenticated Markdown export |
| Formatting proposal | `POST /capture/format` | Existing resource-admitted, model-backed proposal; deliberately not called |
| Note import | `POST /library/capture-imports` | Existing authenticated, approval-gated import; deliberately not called |

The session event stream is an in-process callback and bounded `events_after()` query,
not SSE or HTTP. A future bridge must authenticate, authorize a narrow owner session,
preserve journal privacy, reject stale session IDs and sequence numbers, and retain
stop/cancel cleanup guarantees. It must not pass model text to a shell or grant broad
filesystem roots. [Fixture tests](../../frontend/particle-preview/tests/capture-fixture.test.mjs)
cover pending acknowledgments, duration/frame accounting, private checkpoint reads,
cancellation and stale events. They cannot establish device behavior or provenance
of a real recording.


## N01 recovery-first increment — 2026-12-15

[Implementation and acceptance boundary](N01_CAPTURE_NOTES.md): native Notes can review explicitly staged durable Capture journals and approve idempotent canonical Library imports without inference. Raw checkpoints/available timing/epochs and deterministic NotesBundle views are preserved; existing edit/history/search/export are reused. Live recording remains blocked on shared microphone ownership and an authenticated lifecycle bridge. No physical acceptance, device use, model/budget change, merge or tag.


## N01B live Capture — physical gate open

[Ownership, implementation and owner procedure](N01B_LIVE_CAPTURE.md): durable kernel-locked ownership now precedes browser and supervised Python input. Native Notes has live Capture controls, sequenced durable checkpoints and verified finalized review/import. Pause retains ownership; uncertain cleanup blocks acquisition. The existing explicit desktop voice profile opts in; generic settings remain disabled. Browser cleanup acknowledgment loss and physical five-minute/restart/permission checks remain open. No inference, device, native launch, model/budget change, merge or tag was performed during development.
