# MOSAIC feature inventory — 2026-12-07

## Personal persistence correction — 2026-12-11

F05/F06/F07/F02 now use the existing personal database by default for trusted desktop launch. F33 retains current local appearance/voice preferences in the personal WebView and validated explicit application selections in a 0600 profile; no Settings application-permission editor is claimed. Backup/recovery and synthetic backend restart tests are implemented. Actual native restart/preference checks remain open; the historical inventory counts below are not reclassified as physical acceptance. See [recovery evidence](I11_PERSONAL_DATA_RECOVERY.md).

**2026-12-10 owner correction:** F05 now has a fixture-tested explicit spoken-note handoff through the private Notes client with a verified record-ID receipt; the orb offers View Notes and shows failure/uncertain states. Actual native save visibility remains owner acceptance work. F09/F40 Arm controls are removed from the orb and Voice settings at the owner's request; tap-to-Listen remains, and hands-free wake is deferred. No completed-feature count changes.

**2026-12-09 owner Notes/voice continuation:** F05 now has an explicit Chat-answer-to-Note review/save path; F29 has a bounded five-minute local dictation draft; F09/F40 wake capture no longer resets at 2.5-second idle boundaries. An opt-in native persistent database profile is prepared, while disposable acceptance remains the default. Fixtures pass, but physical recognition, dictation, note saving and restart persistence are not owner accepted. No feature classification/count changes yet.

**2026-12-09 wake and dictation issue:** F09/F40 gain an off-by-default, session-only “Hey MOSAIC” listener using the existing local Whisper voice route and shared Chat/ToolExecutor path. Source/fixture tests do not establish physical WKWebView permission, wake accuracy, native re-arm or audible Bella; classification/count stay unchanged. F29 native Capture remains unconnected, so 4–5 minute dictation and automatic voice-to-note creation are open gaps. No new model or backend wake service was installed.

**2026-12-09 F12 manual Task date slice:** the existing backend `due_at` field is now connected through the private frontend. Local date/time is converted to offset-aware UTC and shown in the local view. `remind_at` remains null; F13 reminder/inbox scheduling and native durable storage remain gated. Synthetic tests pass; this is not an owner-accepted feature count change.

**2026-12-09 Notes recovery slice:** F05's existing backend archive/list/restore behavior is now exposed through the private frontend adapter and Notes workspace; fixture and backend synthetic critical-pressure tests pass. This is not owner-data acceptance, native durable storage, or a change to feature classification/count. Notes, Tasks and Memory still use the disposable native profile.

**2026-12-09 rendering efficiency correction:** the existing Efficiency graphics setting now resizes the silver halo framebuffer to the lightweight tier, and adaptive tier changes resize it without recreating the disc. Fixture calculation shows fewer backing pixels; native visual and host-memory outcomes remain unmeasured. This changes no feature classification or count.

**2026-12-09 core-usability follow-up:** Focus now presents the existing shared conversation in place, and the orb drag bridge uses validated pointer movement plus native position observation. These are implementation/fixture checks; owner Focus, native motion and daily-use memory acceptance remain open. The unchanged 7.50 GiB cold Qwen threshold exceeded three read-only warning-pressure samples (5.83–6.01 GiB). Feature classifications and counts do not change on this evidence alone.

**2026-12-09 owner update:** the owner confirmed the floating orb appears, dashboard hide/restore, click-to-listen and automatic speech endpoint detection. F40 remains **G** pending drag and full audible/standby acceptance; F09 remains partially accepted pending the complete spoken turn. The new native drag grip and voice-stage resource snapshots are fixture/build verified only. No feature count or model budget changed.

This is the current **native end-user** inventory, not the old roadmap percentage. The unit of counting is one separately usable capability in the [traceability matrix](FEATURE_TRACEABILITY_MATRIX.md). A backend endpoint, a sample screen, or a mock test does not make a native feature operational. Statuses are mutually exclusive. The original audit baseline is `2e03627`; the later trusted-desktop cleanup and floating-assistant implementation are recorded as narrow follow-ups on `feature/personal-alpha-native-shell`.

| Status | Meaning | Count |
| --- | --- | ---: |
| A | Real native path and owner-confirmed end-to-end use | 2 |
| B | Live native path exists; owner acceptance is still open | 8 |
| C | Backend exists; no reviewed native frontend path | 15 |
| D | Frontend exists; backend capability is absent | 0 |
| E | Only a native fixture/sample path is exposed | 4 |
| F | Only on an unincorporated branch | 0 |
| G | Partial native path; a required stage or behavior is missing | 12 |
| H | No implementation of the planned capability | 5 |
| I | Intentionally disabled for security/resource gating | 3 |
| **Total** | | **49** |

The two **A** items are real local text generation/streaming and canonical conversation history, supported by [owner confirmation](I11_NATIVE_REAL_ACCEPTANCE.md) and synthetic transport tests. The owner confirmed progressive text and reopening history; independent event timing was not captured. **B** is not a completion claim. Existing owner reports of microphone capture, STT and visible voice answer are partial pipeline evidence; audible Bella is now owner-confirmed at the previous checkpoint; new composer/session, cancellation and performance acceptance remain open. The separate productivity path was exercised with disposable data in a native real-mode launch, but owner end-to-end acceptance remains open. See [gaps](INTEGRATION_GAPS.md) and the [ordered slices](END_TO_END_ROADMAP.md).

**Approved I03 voice identity:** offline Kokoro `mlx-community/Kokoro-82M-bf16` on MLX/Metal, English `af_bella` (Bella), Hindi/Hinglish `hf_alpha`, speed 1.0; macOS speech only by explicit alternative configuration. The native English correction is implemented on the current branch, with owner-confirmed audible English Bella at `90c1cea`. F34 is **B** for the changed shared composer awaiting owner verification; F35 remains **G** for cancellation/replay acceptance. The [I03 follow-up](I03_VOICE_PREPARATION.md) records the regression and test boundary.

**Focused integration update:** Notes/Tasks/Memory/Library default to real adapters; separate internal scopes remain. Project/plugin/automation lists are connected, with path/permission fields projected out; their mutations are still missing, so F18/F24/F26 are **G**, not completed. Settings is **G** with real appearance/voice/diagnostics and pending persistent preferences/native lock. Developer-only Capture/calendar/activity/learning previews remain reachable in Settings → Advanced. No other rows were re-audited or silently enabled.

**Floating assistant follow-up (implementation verified, owner check open):** F38–F40 move from H to G. A fixed global shortcut and menu bar controls exist; one existing WebView is moved between a full dashboard host and a 330×370 transparent orb host. The fixture probe exposed and then verified a correction for a WebView reparenting size regression: native host/view are 660×740 physical and the page reports 330×370 CSS pixels with orb presentation active. This is not a native screenshot or owner interaction check. F09 also has a bounded automatic speech endpoint in the existing VoiceSession; its microphone/noise/device behavior remains unverified. No approval, action transport or named-song playback is counted as connected by these changes.

**Bounded action follow-up (implementation verified, owner check open):** F22, F23 and F28 move from C to G. The private Chat grant now carries deterministic system reads and scope-bound one-time approvals through a narrow Next route and `ToolExecutor`; the floating orb uses the same Chat controller. Music is local-library only and disabled until separate enable approval. The reviewed app allowlist is empty unless the owner starts the disposable desktop with `--allow-app`; every launch still requires a fresh approval. Fixtures and builds do not prove physical macOS Automation consent, Music sound, app launch, Bella speech or owner interaction. General arbitrary actions remain intentionally disabled.

## Recovered scope and source of truth

The original [feature list](../FEATURES.md) and [roadmap](../ROADMAP.md) include learning, quizzes, local file/app tools, Apple Music, MCP, automations, model management and desktop customization. Several were omitted when I01–I05 concentrated on chat, fixture voice/Capture and private productivity. [Backend contracts](../FRONTEND_BACKEND_CONTRACT.md) enumerate 99 paths/132 operations at contract 1.0.3, but most have no native UI. `docs/FEATURES.md` still says persistence, frontend and voice are absent; that paragraph is historical and stale. The numbered percentages in `docs/ROADMAP.md` are historical milestone labels, not audited delivery percentages. This inventory supersedes those status statements for the native alpha.

## Repository and branch evidence

- Persistent original repository: `~/Projects/MOSAIC`, worktree branch `audit/pre-phase-11-system-security` at `5a2f88c`. Other registered worktree: `~/Projects/MOSAIC-mvp-resource-foundation` at `e5b71a7`. Active native worktree: `~/Projects/MOSAIC-worktrees/personal-alpha-native`, clean at `2e03627` before this audit. Remote native tip matched. `main` and tags `v0.1.0`, `v0.2.0`, `v0.3.0`, `v0.4.0`, `v0.6.0` were read, not changed.
- The original repository has pre-existing local modified audit reports and untracked local files. This audit did not edit, stage, clean or reset that worktree. The resource-foundation worktree is clean.
- GitHub has open **draft** PRs #5–#11. PR #10 is `audit/pre-phase-11-system-security` at `5a2f88c` targeting `feature/phase-10-automation`; PR #11 is `codex/mvp-resource-foundation` at `e5b71a7` targeting PR #10's branch. The earlier Phase 7–10 work is in a stacked draft chain. This is not a mainline release.
- Active native branch history contains backend productivity `765421a`, I01–I05 integration, personal alpha `5963925`, native shell, I02 owner acceptance `6fc6c9a`, and I03 playback follow-up `137bf33`/`2e03627`. `origin/integration/mosaic-personal-alpha` is an ancestor; other feature branches must not be wholesale merged over newer auth/resource state.
- No implementation is classified **F** because the audited backend modules and I03/I04/I05 fixture code are present in the active native tree. Separate branches still contain documentation, experiments, or older variants; inspect diffs before any selective reuse.

## Audit method and limits

Read the route registration in `backend/app/main.py`, API decorators in `backend/app/api/`, service/schema/tool modules, native shell `src-tauri/src/main.rs`, frontend screen routing in `components/mosaic-dashboard.tsx`, `FeatureWorkspace`, `ProductivityWorkspace`, chat/voice adapters and Next API routes. Cross-check with tests and existing acceptance records. No model, microphone, speaker, private database, or privileged tool was invoked. Files were inspected at a fixed Git checkpoint; no owner device flow was rerun. A passing fixture test is evidence of code behavior only. Each feature's exact path, authorization, evidence and missing link is in the matrix.


## N01B live Capture implementation — owner gate open

The [N01B bridge](N01B_LIVE_CAPTURE.md) connects F29/F05 with shared persisted device ownership, acknowledged live controls and finalized Notes review/import. Deterministic evidence does not reclassify this as owner-accepted. Existing historical feature counts are not revised. Browser cleanup loss, native permissions, five-minute recognition and restart checks remain open.


## Independent product controls — 2026-12-16

[Implemented paths and acceptance boundaries](INDEPENDENT_PRODUCT_CONTROLS.md): desktop-inserted text can enter durable Notes review/import without a recorder or LLM; typed named actions and focused-app key bindings persist in canonical schema-7 SQLite; fixed display-only caffeinate has approved Start, owned Status/Stop and duplicate prevention. Verified ended-track cleanup acknowledgments can be retried without overriding another lease. Base 1c7d73b and N01B are preserved; N01 physical recording/review/save/restart acceptance remains open and Hey MOSAIC deferred. No owner data, native launch, real power process, device or inference was accessed/executed during implementation.
