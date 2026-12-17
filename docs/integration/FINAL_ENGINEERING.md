# Autonomous desktop engineering checkpoint

Baseline `5efeb4d` on `feature/personal-alpha-native-shell`. This is the current evidence index for the desktop. The [56 historical defect descriptions](PA_STABILIZATION_01.md#defect-register), [next stabilization checkpoint](PA_STABILIZATION_02.md), [Obsidian Glass](PA_STABILIZATION_03.md), [Obsidian Cobalt](OBSIDIAN_COBALT.md) and [recovered feature inventory](FEATURE_INVENTORY.md) remain the underlying records.

## Completion matrix

| Scope and tracked defects | Current classification | Evidence or remaining gate |
| --- | --- | --- |
| Startup and backend reachability, BUG-001–003 | Implemented and verified through automation, with native startup observed | Separate real WKWebView startup reached authenticated readiness on the fixed disposable pair. A production-browser session also connected to the real backend with Ollama deliberately unavailable. Actual authorized Ollama startup and rediscovery were not exercised. |
| Models and exact recovery, BUG-004–005, BUG-029–030, BUG-033 | Implemented, awaiting current physical/model verification | Model status, history, resource deferral and draft controls are implemented. Prior owner Qwen3 1.7B native inference with streaming and reopened history remains historical evidence. No new real chat was submitted during this session without separate approval. No threshold or retention change. |
| System commands and authorization, BUG-006–011, BUG-024–025, BUG-028, BUG-031–032, BUG-040–041 | Implemented and verified through live local execution and automation | Offline browser RAM command succeeded. Real local battery, memory and CPU queries and an explicitly approved Calculator launch succeeded. Typed Hindi and Hinglish matched canonical actions. Owned keep-awake, refusal, approval and revocation have fixture and historical owner evidence. Physical mixed voice and restarted trust remain open. |
| Speaking, wake and microphone, BUG-012–019, BUG-034–039, BUG-042–046 | Implemented, awaiting physical verification | Existing voice, Carbon shortcut, wake, lease, cancellation and provider code was retained. Device-free Capture tests released their synthetic lease. Actual microphone release, wake and spoken cancellation on this build remain open. Siri coexistence remains unverified. The existing manual-only mode remains available. |
| Shortcuts, BUG-020–023 | Implemented and previously physically verified | The workspace opened in the browser. Creation, bindings, triggers, conflict, history and authorization have earlier owner and fixture evidence. Keyboard dispatch and restart were not reaccepted on this build. |
| Display capture, BUG-026 and prior grey recording | Blocked by platform permission and client access | Native process reached readiness. Screen capture preflight returned false and the app window could not be captured by ID. The raw Tauri binary was unavailable as a supported native UI target. This says nothing about user-side macOS permissions or the prior grey recording's cause. |
| Cobalt, Home, navigation and full-width workspaces, BUG-027 and subsequent visual follow-ups | Implemented and verified in a production browser | Inspected Home, Chat, Notes, Capture, Learning, Calendar, Tasks, Library, Memory, Projects, Shortcuts, Automations, Plugins, Music, Voice and Settings. Reproduced Home hover moving the nav target and Home submission hiding the answer. Stabilized the rail, revealed Home replies in Chat and continued the Home background across the split. |
| Floating orb, subsequent transparency requirement | Implemented, awaiting physical verification | Transparent host and independent orb control surfaces are preserved. Native bright/dark wallpaper inspection, dragging and playback remain open. Browser evidence cannot establish compositor transparency. |
| Notes, Memory and personal knowledge, BUG-047–049 | Implemented and verified through automation and live browser actions | Synthetic Note save/readback rendered in browser. The real private backend imported a synthetic Capture-derived note, returned it through deterministic Docker Notes search and reopened the exact source containing a generated value. Restart tests cover Notes, task, memory and source linkage. Model-based summarization and personal-profile restart remain open. |
| Durable Capture and transcript review, BUG-050–056 | Implemented and verified with real Whisper on file-backed synthetic input | A short and roughly four-minute file passed the durable live Capture path, without a physical microphone. Raw/source retention, final flush, Notes import and lease cleanup were observed. The last phrase was heard as “check some verification.” The same tail with the bounded “checksum” vocabulary hint corrected it. Physical lecture accuracy and indicator checks remain open. |
| Calendar, Tasks, reminders and inbox | Calendar and task CRUD verified in browser, reminders verified through automation | Schema 10 adds local, timezone-aware Calendar events with a revision check and confirmed deletion. Browser created an event, edited it, reloaded it and confirmed deletion. Browser also created and completed a task. Existing reminder scheduling and inbox tests passed. Native delivery and real-profile restart remain open. |
| Learning, Library, OCR and RAG | Partially verified | Learning and Library rendered in browser. OCR and semantic retrieval have earlier acceptance records and fixture coverage. Fresh embedded indexing, OCR and grounded model generation were not run in the offline browser session. |
| Projects, Plugins, Automations and Music | Partially verified | Existing workspaces rendered. Real authorization and receipts are enforced by the existing tools. Filesystem roots were intentionally empty in inspection. Music playback, authorized project-folder operations and real recurring schedules were not exercised. |
| Persistence, offline and performance | Implemented and verified through synthetic and scoped real service checks | SQLite restart and upgrade fixtures cover canonical records and Calendar. The real offline browser session verified local system actions and productivity. Physical app restart, minimized energy, WebView GPU and matched before/after comparisons remain open. |
| MOSAIC Connect | Planned, external integration not started | Calendar adds stable UUIDs, normalized UTC values, revisions and deletion markers to the existing local database. The app has no sync transport, enrolled remote trust, conflict reconciliation or cloud/Android deployment. |

## Resource evidence

The four-second point sample during parallel native sessions measured 24 GiB total, 8.23 GiB available, 4.79 GiB compressed, normal pressure, and zero additional swapouts or pageouts. The separate local Ollama residency query was empty. An offline browser command reported 7.34 GiB available at its later sampling time. These snapshots use different workloads and do not show a memory saving, inference peak or GPU allocation. The existing 7.50 GiB cold requirement and 4 GiB reserve remain unchanged.

## Safe native review

The normal personal launcher uses persistent local storage. Quit a prior personal session before rebuilding and relaunching it.

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
(cd frontend/particle-preview && NEXT_TELEMETRY_DISABLED=1 npm run build)
cargo build --manifest-path src-tauri/Cargo.toml
scripts/native/MOSAIC.command
```

For a separate synthetic inspection, the reviewed launcher supports `--desktop --disposable-data --inspect-window --alternate-ports`. Only this opt-in inspection profile can use the alternate real-service pair. Include `--voice` only for an authorized device test. The ordinary owner profile keeps its existing listener, origin and protection.

The remaining owner-specific check is a short native pass after granting the chosen capture tool macOS access. Inspect the orb over bright wallpaper and save a short window recording. Try microphone master-off with Hey MOSAIC enabled, then verify the indicator and Siri after release. One explicitly approved admitted Qwen3 1.7B round trip can reconfirm the current build.

## New defects and retest evidence

- **Home navigation** · Regular hover could expand the rail under the pointer. A click intended for Notes entered Chat. The rail now expands on explicit action. The rebuilt browser opened Notes directly from Home.
- **Hidden Home reply** · The Home composer sent to the shared Chat controller while leaving the dashboard in Home mode. On the rebuilt browser, the same offline memory command opened Chat and displayed its real result. Focus and orb retain their own presentation.
- **Offline recovery at narrow width** · The live narrow browser showed an unpadded runtime warning. Chat now groups the status and its two recovery actions with the same workspace inset. At the 800-pixel inspection width the expanded rail occupied 174 pixels, the page had no horizontal overflow, and the message thread ended above the composer.
- **Capture recognition** · The 239.06-second source reached frame 3,824,957 with 23 raw checkpoints, 12-second windows and 1.5-second overlap. The isolated final 8.06 seconds rendered “check some verification” despite containing the closing sentence. With the existing Whisper vocabulary extended by “checksum,” the same full file matched the 10 checked terms or phrases and saved to Notes. The file source ran faster than real time and did not exercise a physical microphone. This verifies the particular homophone, with broader language accuracy still open.

The reviewed suites passed 162 frontend tests, 195 backend and supervisor tests with one skipped, and 10 native Rust tests. TypeScript, the production frontend build, the debug native build and contract 1.0.3 verification passed. An initial cancellation fixture failed because its fake provider did not implement the advertised vocabulary argument. The fake now accepts that argument and the cancellation and lease assertions pass.
