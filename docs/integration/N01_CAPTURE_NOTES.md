# N01 — recovery-first durable Capture to Notes

Base: b682cc7, feature/personal-alpha-native-shell. Implementation is a partial N01 increment using section 4's explicitly authorized recovery-first fallback. Physical acceptance and the complete live workflow remain blocked. No new STT engine, decoder, budget, microphone or application launch occurred.

## Delivered boundary

Before: CaptureSession journal → NotesBundle → CLI-only approved import; native long dictation held an unsaved browser draft.

After: explicitly staged immutable journal → authenticated recovery list/review → deterministic NotesBundle raw/cleaned/structured views → explicit approval → existing CaptureImport/Library → canonical readback → Notes list refresh → existing edit/revision/search/export. The previous dictation UI is explicitly labeled Temporary dictation draft; it is not the durable path.

[CaptureRecovery](../../backend/app/personal/capture_recovery.py) snapshots a bounded private journal before interpreting it, preserves raw source units/epochs/available segments/annotations, and uses existing NotesBundle. Source identity must match the UUID directory. It does not load an external manifest or follow a client path. No raw content is rewritten. Incomplete final lines use existing inspect_session behavior; only durable completed checkpoints can be reviewed. Missing timestamps/recognition remain unverified. Cleaned/structured derivatives are recreated deterministically for review, not a new persistent revision store; previously edited external NotesBundle files are not staged or silently imported. Corrections use the existing canonical Note editor after explicit save.

The server's root is exactly `capture-sessions` beside its configured SQLite database; `:memory:` profiles reject recovery. Private directories/files must be owned by the backend user, deny group/other access and reject symlinks; regular journal files are single-link, at most 16 MiB. List enumeration is bounded to 100 entries. Per-session parse failures are omitted from discovery; an explicitly selected unavailable session fails with a sanitized error. Large valid review payloads can still exceed the existing 2 MiB frontend bound and fail visibly; no truncation is presented as completeness.

[stage_capture_recovery.py](../../scripts/stage_capture_recovery.py) is an explicit owner-operated snapshot tool: requires source, selected database location, SHA-256 and --approve. It never opens SQLite, overwrites another journal or discovers owner recordings. Changing the approved digest rejects staging. An identical repeat is idempotent. The original source remains unchanged. Interrupted sessions are reviewable snapshots, never silently resumed.

## Live recording blocker

CaptureSession owns a subprocess microphone, whereas conversation VoiceSession owns getUserMedia inside WKWebView. There is no cross-process device lease binding those two existing implementations. Exposing CaptureSession.start before a shared revocable microphone lease, authenticated session cancellation bridge and owned-worker teardown are verified would permit competing recorders. This increment deliberately exposes no live start/pause/resume/stop/cancel endpoints and no recording fallback. Existing CaptureSession lifecycle/cancel/backpressure tests are retained; they do not prove new native live recording. Next authorized implementation slice must establish that ownership boundary before enabling controls. No fifth-minute native Capture acceptance can be claimed here.

## Versioned additive contract

Existing contract family 1.0.3 is retained for backward compatibility; regenerated `docs/contracts/openapi.v1.json` and `interface.v1.json` include an additive N01 recovery extension (105 paths/138 operations at this tree). No core I02 handshake requirement was changed.

- GET `/capture/recovery`: owner bearer; `{sessions:[{id,digest,status,partial_last_record,checkpoint_count}]}`. No recursive filesystem search.
- GET `/capture/recovery/{identity}`: owner bearer; UUID; same summary plus `raw`, `cleaned`, `notes`, `provider_metadata`, `linguistic_completeness:unverified`, `processing:deterministic_no_inference`. Only available session language/rate/window metadata is projected; no invented provider identity.
- POST `/capture/recovery/{identity}/import`: owner bearer; closed body `{digest,title,approved}`. Explicit boolean approval required. Digest must still match. Server builds CaptureImport; arbitrary client content/provenance is not accepted. Existing Library idempotency rejects changed-title/content collisions; readback verifies source association. Response is the canonical Note with duplicate flag.
- Same-origin `/api/productivity/operation` adds exactly `captureSessions`, `captureReview`, `captureImport`; separate existing productivity grant, desktop authority, request bounds, timeout and anti-replay remain. Import requires client confirmation; upstream errors project only safe `capture_*` categories. No generic forwarding or arbitrary path added.
- Browser client performs an additional canonical Note fetch before dispatching `mosaic-notes-changed`. The Notes list clears stale filters via the existing listener. If readback fails no successful receipt is shown; check Notes before another save. Canonical revision conflict protection remains in the Note editor.

## Verification evidence

Baseline before application edits: 81 focused backend tests and 135 frontend integration tests passed. Current focused run: 143 backend tests passed, including five new recovery tests and three contract tests; 137 frontend tests passed including recovery authorization/route/projection checks. Seven Rust tests and the offline native build passed. TypeScript passed; TypeScript and production Next build passed. Contract regression regeneration exposed a stale expected SSE set missing the existing queue event; that assertion was corrected, without changing streaming behavior. Existing Starlette/httpx deprecation warning remains. No hardware/inference benchmark was run; test times are not transcription latency.

New tests cover auth/guest denial, missing/invalid sessions, no store creation on reads, explicit approval, digest mismatch, immutable raw, segment/epoch/repetition preservation, deterministic derivatives, interrupted/truncated journals, idempotent import, changed-title conflict, canonical readback, keyword search/Markdown export/revision history and synthetic backend restart. Existing Capture, Voice and I02 suites cover controller transitions, queue/cancel/overlap/isolation/resource deferral. These are reused evidence, not tests of an unimplemented live bridge. UI pixels and actual native interactions have not been verified in N01.

## Owner-controlled recovery acceptance — approval still required for launch

No owner records were opened or staged in development. Choose an explicitly approved nonprivate synthetic Capture journal. These are prepared commands; they were not executed against personal data:

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
# SOURCE must name the explicitly approved private Capture directory.
# DIGEST must be its reviewed transcript.jsonl SHA-256.
backend/.venv/bin/python scripts/stage_capture_recovery.py \
  --source "$SOURCE" \
  --database "$HOME/Library/Application Support/MOSAIC/personal-alpha/mosaic.sqlite3" \
  --sha256 "$DIGEST" --approve
# Only after fresh native-launch approval:
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --personal-data
```

The launcher retains app-owned frontend/backend processes, per-launch credentials and existing Ollama/resource protections. Do not stop an existing owner session without agreement. Staging retains a private raw snapshot until explicit owner cleanup; originals remain in place, no automatic deletion is added. The native app does not expose arbitrary filesystem browsing.

In Notes, open Recover durable Capture checkpoints → Find staged recordings. Review Raw, Cleaned and Structured views; check opening/closing markers, NumPy/API terms, numbers with units, genuine repetitions, epochs and uncertainty. Approve save, verify ID/revision receipt and immediate Note visibility; edit using the existing Note editor, inspect history, keyword-search and export Markdown. Repeating the identical import must return the same note; changed title requires review rather than a duplicate.

A separately approved restart must reopen the same profile and verify saved note/history/search and retained recovery snapshot. Use synthetic records; never silently merge prior owner collections. Test truncated final journal recovery with synthetic data only. Native save latency and restart persistence remain unmeasured.

## Prepared five-minute live test — blocked, not executable in this UI

After a shared microphone lease/live bridge is implemented and separately approved: five-minute English fixture with opening/closing markers, AI/ML terminology, 23 watts/42 pages, a repeated sentence twice, quiet speech, acknowledged pause/resume; verify pause closes the input, no concurrent orb microphone, Stop drains, durable checkpoints remain, review/approve/readback/search/export, then separate restart/recovery. Stop on resource deferral, pressure or cancellation; never infer missed speech from coverage. CaptureSession's existing 30-minute wall cap and bounds must remain. No new inference is required for deterministic Notes. No current launch approval authorizes this future test.

Keep N01 partial and draft; no N02, merge, tag or release gate closure.


## N01B live Capture — physical gate open

[Ownership, implementation and owner procedure](N01B_LIVE_CAPTURE.md): durable kernel-locked ownership now precedes browser and supervised Python input. Native Notes has live Capture controls, sequenced durable checkpoints and verified finalized review/import. Pause retains ownership; uncertain cleanup blocks acquisition. The existing explicit desktop voice profile opts in; generic settings remain disabled. Browser cleanup acknowledgment loss and physical five-minute/restart/permission checks remain open. No inference, device, native launch, model/budget change, merge or tag was performed during development.
