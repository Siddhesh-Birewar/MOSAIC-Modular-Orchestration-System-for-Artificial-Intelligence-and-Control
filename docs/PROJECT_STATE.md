# Project state

## Autonomous desktop engineering checkpoint

Calendar now supports local revisioned events on the existing database. Home navigation and response visibility were repaired after browser reproduction. A separate native inspection reached authenticated readiness without disturbing the existing session. A file-backed Capture run used the installed Whisper and completed its final checkpoint. [Current completion matrix and evidence](integration/FINAL_ENGINEERING.md).

## Obsidian Cobalt · native visual acceptance open

The workspace theme now uses neutral charcoal and shared cobalt accents. The floating orb uses individually styled controls, a Chat-triggered composer and a transparent shared layout. The existing transparent native host, microphone ownership and renderer are reused. [Visual review](integration/OBSIDIAN_COBALT.md).

## PA-STABILIZATION-03 · native visual acceptance open

Obsidian Glass replaces the blue workspace surfaces with translucent charcoal and a recognizable ambient particle stage. Home reads the authorized local agenda. Chat groups stored history, Notes opens verified saves in its reading pane, Settings persists scoped appearance controls, and Music reuses deterministic approvals. [Implementation and visual review](integration/PA_STABILIZATION_03.md).

## PA-STABILIZATION-02 · native acceptance open

Home retains its interactive particle stage. Chat and functional workspaces use a full-width Midnight Aurora shell. Chat includes searchable private history and exact resource recovery, including authenticated release of an idle MOSAIC-owned Bella worker. The resource budgets remain unchanged. Wake cancellation invalidates pending claims, microphone-off can retry a verified release, and the capture preference is reapplied after native reparenting. [Defect register, resource evidence and owner checks](integration/PA_STABILIZATION_02.md).

## PA-STABILIZATION-01 · physical acceptance open

The native voice shortcut now handles the registered Carbon press event. Master-off drains authorized Capture and can complete a verified lease release outside the Capture workspace. The owner can test mic signal in Voice without invoking Whisper or Ollama. Shared workspace controls, live Notes draft retention, explicit model preference, and exact multilingual and Notes routing were updated. [All 56 dispositions and grouped owner checks](integration/PA_STABILIZATION_01.md).

## PA-REPAIR-03 · physical acceptance open

The personal native dashboard and orb now share an owner-selected screen capture preference with a protected default. Capture uses backend-owned recording with measured levels, a bounded live preview, timed source-linked review, explicit audio retention, local export, and verified Note import. The earlier raw/cleaned view discarded the journal's verified boundary deduplication. Live Capture now uses 12-second windows and a 1.5-second overlap, and review distinguishes raw recognition from cleaned and structured drafts. The reported omissions have no independently verified audio or recognizer cause. Private Notes lookup and latest-recording lookup use the canonical local stores without inference. Explicit synthesis receives bounded authorized excerpts through the existing resource-aware model path. [Grouped owner check](integration/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-03-owner-check).

## macOS microphone coexistence · physical acceptance open

The owner reported that spoken Siri activation stopped while the MOSAIC microphone was active. Source inspection found continuously open shared PortAudio input during native wake and default-device WebView input during a requested capture. Neither path requests exclusive hardware access. A read-only Core Audio probe successfully read the shared default input on the development host outside the reported failure window. It does not establish Siri wake availability. The native worker now explicitly requests shared capture without device parameter changes. Passive wake releases and reopens on supported default-input, liveness, sample-rate and exclusive-use changes. Voice and dictation stop on a WebView track interruption. Voice settings offer an on-demand mode with no idle capture. [Owner checks](integration/INDEPENDENT_PRODUCT_CONTROLS.md#microphone-coexistence-owner-check).

## Master microphone shutdown · physical acceptance open

The dashboard, floating orb and Voice settings now share a microphone-off control. Five exact spoken commands enter the same cleanup path before model inference. Shutdown persists the wake and continuous listening lockout, cancels app-owned voice and active Capture, and keeps completed Capture checkpoints available for review. The app confirms shutdown only after WebView tracks report ended and the backend reports no microphone lease. The owner-visible macOS indicator and physical restart remain open. [Owner checks](integration/INDEPENDENT_PRODUCT_CONTROLS.md#master-microphone-shutdown-owner-check).

## Wake routing and idle sample

A targeted read-only check found “What is the RAM status?” in the reported failed turn. The previous deterministic parser did not recognize the wording and fell through to the conversational model. The router now recognizes it and routes wake through the canonical registered action path. Diagnostics expire in the UI after 60 seconds. The running build was left in place. Six wake phrases and approval handling passed synthetic checks. Physical verification of the repaired build remains open.

## Persistent native wake · physical acceptance open

The base WebView detector disarmed on minimize and depended on a page-local audio stream and in-memory examples. The native voice profile now uses the supervised capture worker and durable microphone lease. A protected owner-only file stores settings and two derived feature sequences. The listener starts only after authenticated application setup and stops at grant expiry or verified app cleanup. Synthetic fixtures cover enrollment storage, microphone handoff and both command shapes. Native device permission, wake accuracy, minimized and unfocused behavior, TTS isolation and full restart remain open.

- The desktop router now recognizes “caffeinate u r self” and its timed form as an exact alias. Focused checks confirmed the existing duration bound and tool routing. The running app requires a relaunch to pick up the change.

## PA-REPAIR-02 · 2026-12-17

Owner reported all 13 Shortcuts checks passed on e45fb2b, along with system actions, English voice cancellation, native dashboard and orb, and disposable screenshots. Editing and full personal restart are separate checks.

Personal conversations can select configured models independently of Ollama discovery. Ollama requests carry bounded context and output limits, and the personal launcher accepts a bounded retention setting. Shared runtime ownership remains unverified, so the desktop does not offer eviction. Admission excludes resident model weights from the incremental requirement and checks a reported shared context mismatch. One read-only point sample showed 24.00 GiB total, 10.33 GiB available and zero resident models. It establishes neither a peak allocation nor a revised budget. The earlier owner-reported 11.50 GiB cold threshold is 7 GiB model estimate, 0.5 GiB request and 4 GiB reserve prior to other reservations.

Reviewed Hindi and Hinglish aliases precede inference. A bounded recognition confusion prompts an exact restated command. Personal Settings persists explicitly confirmed Always allow, Ask every time and Never allow choices for supported apps, system volume, display keep-awake start and typed task commands. Existing app grants continue to ask. Separate Voice navigation exposes wake setup, sample verification, arm and disarm. Continuous rearm waits for the previous chat and audio turn. Native device and live model verification are open. See [owner checks](integration/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02-owner-checks).

## Dedicated Shortcuts · physical acceptance open

Shortcuts now has its own sidebar workspace. Schema 9 preserves saved bindings and adds descriptions and bounded execution history. Record and Test Shortcut use physical key codes and keep ordinary text editing separate. The local action path records trigger source and actual tool outcome. App launch requests are shown as submitted. The frontend and native builds and focused tests passed. Physical key delivery after dashboard and orb reparenting, operating-system shortcut conflicts and recognition quality remain open.

## PA-REPAIR-01 · owner verification open

Repaired desktop command routing, model discovery feedback and personal model selection, shortcut readback, timed keep-awake controls, voice cancellation and transcription language selection. The native debug launcher supports screenshot inspection only with disposable data. Focused automated checks and builds passed. The live session was left running. Physical inspection, typing, application launch, language quality, wake and five-minute Capture through restart remain open. Review the [owner procedure](integration/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01-owner-verification).

## Personal alpha startup check

2026-12-16 · One approved personal launch with the code recorded through `6ab53bc` produced `native_window_created` followed by `native_dashboard_authenticated`. macOS reported a 1440 × 900 on-screen dashboard and a 330 × 370 hidden assistant host. This verifies native startup once. The owner separately confirmed that the dashboard appeared, Float assistant opened the orb and Open MOSAIC returned to the dashboard. The window was on screen again at 1440 × 900. The check did not inspect screen content, personal records or trigger a voice or model request. A first window metadata query failed to unwrap a CoreGraphics array. A second, process-filtered query succeeded.

Focused synthetic transport, tool and wake checks, contract 1.0.3 verification, TypeScript, production frontend and debug Rust builds passed. Live wake recognition, Music control, physical Capture through save and restart, sustained minimize performance and packaging remain open. [Implementation and scope](learning/phases/INDEPENDENT_PRODUCT_CONTROLS.md#personal-alpha-recovery).

## Consolidated native acceptance preparation — 2026-12-11

The owner approved one native personal-data launch on base `9b14bc5`, with Stable default and owner-triggered physical/inference checks. Pre-launch ownership inspection found an already-running older native session: its authenticated backend lacks `/integration/session` and reports a temporary profile. The old session remains running pending owner confirmation that unsaved work is finished; the new launch approval has not been consumed. A private SQLite snapshot of that owned runtime passed integrity verification, without inspecting record contents or merging data. Its point telemetry was 6.957 GiB available, normal pressure, CPU 19.4%, no active model requests/reservations; this is not an admission result or benchmark.

Actual source defect: the owner launcher supplied application selections but `start_managed_services` dropped them at Rust `env_clear`. The corrected handoff preserves bounded selections for canonical Python validation. `--session-allow-app` adds an explicitly selected supported application for one launch without modifying saved selections; ToolExecutor approvals remain required. An owner-granted, bounded in-memory `/api/voice/timing` collector receives only validated UUIDs, numeric stage data and cold/context metadata. The VoiceSession posts these asynchronously to local diagnostics; no transcripts, audio or credentials are accepted. This enables later collection without reading Chat/Notes records.

Verification: 135 frontend tests, 11 focused Python tests, 7 Rust tests, Next production/TypeScript build and offline native build pass. No new native app, microphone, inference or playback has been started. Physical Bella/latency/Stop/replay, direct tools, synthetic Tasks/Notes visibility and restart gates remain open. No second launch/restart is authorized by this preparation. Main and milestone tags remain unchanged.

## Sentence voice and interactive scheduling — 2026-12-11

Checkpoint A/B is `72f3633` on the native branch, following permanent-data correction `4c5edb8`. The existing backend Segmenter now supplies a restricted English, text-only `speech_segments` extension (no tools, RAG, saved-memory retrieval or proposals). Stable remains the default: generate first, then synthesize/play bounded sentences. Experimental Balanced is explicit per-session opt-in in Advanced playback. The one VoiceSession queues at most three text jobs with one active synthesis/playback; segments remain ordered, replay combines validated PCM, and Stop aborts generation, synthesis and queued playback. A concurrent TTS admission denial is deferred once until generation completes; no model/action is retried. Spoken Notes bypass early speech so save/readback precedes any saved claim. Private Note readback/cancellation retain their idempotency identity.

Interactive waiters now receive the next shared inference slot before queued background work, without preemption. Wait status is visible and the existing 15-second ceiling remains. Endpoint silence remains 1.1 seconds by default with the existing 0.8/1.5/2-second choices now retained in personal preferences. Installed Whisper server 1.9.6 was discovered without starting it; current one-shot transcription is retained because a resident HTTP worker needs reviewed service authentication, cancellation and calibrated residency before replacing the bounded CLI path.

Content-free, correlated in-memory diagnostics cover endpoint silence estimate, STT, routing, preflight, queue delay, first visible token, generation, Note save, first WAV and player `playing`, plus full response completion. Cold/resident admission and context are attached when actually reported by the model lease. Browser playback start is not independently measured physical audible onset. There are no new real-model/device before/after measurements, medians or tail claims. Verification: 133 frontend integration tests, 281 focused backend tests (one optional integration deselected), TypeScript and the production Next build passed. Owner-controlled native testing remains pending. No main merge/tag, resource-budget change, wake work, model download or automatic fallback voice.

## Low-latency integration checkpoint A/B — 2026-12-11

On base `4c5edb8`, ordinary chat skips the desktop-action probe, canonical done events remove the post-stream conversation read, and epoch-guarded history refresh runs independently of speech. An authenticated instance/revision handshake caches OpenAPI validation until service restart/contract change; model admission remains fresh. Notes writes reuse durable request IDs, read back the saved record, and invalidate mounted Notes lists. A repeated save with changed content is a conflict, not a second Note. Synthetic backend recreation verifies persistence. Hey MOSAIC remains deferred; actual native Notes restart and audible latency are still owner gates. Verification: 123 frontend integration tests, 39 focused backend tests and TypeScript passed. Initial accumulated-context fixture used a prompt that no longer fit after earlier system-prompt growth; its bounded size was corrected while retaining overflow rejection.

## Personal data recovery correction — 2026-12-11

Verified at base `9c0208a`: `scripts/native/MOSAIC.command` omitted `--personal-data`; the desktop launcher defaulted to a temporary database. The personal database is schema 6 with 0 notes, 0 tasks, 0 memories, 1 conversation and 16 messages. Three surviving MOSAIC temporary databases contain respectively 1/20, 0/0 and 1/8 conversations/messages; all contain zero notes/tasks/memories. Original repositories, permanent worktrees and MOSAIC Application Support were scanned for SQLite files/backups using schemas and counts only. No note contents were displayed. The four original databases were snapshotted into the owner-only personal `backups/` directory and integrity-checked. Session conversation counts are not deduplicated totals. No records were merged or removed.

Desktop launch now selects personal storage by default; `--disposable-data` explicitly selects developer data. Invalid personal storage fails startup. Each existing personal DB is snapshotted before backend startup/migration. Personal native WebViews retain existing local appearance/voice preferences; developer views remain incognito. Explicit `--allow-app` selections persist in an owner-only validated profile; one-time tool approvals and credentials are never persisted there. Reviewed conversation-only import rejects changed fingerprints, duplicate IDs and project-linked data and takes a destination backup. No owner import was executed. See the [recovery procedure](integration/I11_PERSONAL_DATA_RECOVERY.md) and [synthetic regressions](../scripts/native/test_personal_recovery.py). Native two-launch preference/Notes acceptance remains open; no device, inference, main merge or tag.

## Owner-reported orb note-save gap and wake deferral — 2026-12-10

**Owner observation:** tapping Listen on the floating orb works. Arm Hey MOSAIC still does not activate a reliable wake response. The owner asked to remove Arm and postpone wake development. The owner also reported that an orb conversation produced short notes in Chat and MOSAIC said they could be viewed in Notes, but the Notes frontend showed no saved note. This is owner-reported UI behavior, not an independently inspected transcript or database record.

**Source finding and change:** orb speech previously called [Chat.sendForVoice](../frontend/particle-preview/components/chat/state.tsx), which persisted a Chat answer but did not call the separate Notes operation. The model's sentence was not a write receipt. The new [spoken-note handoff](../frontend/particle-preview/lib/voice/note-save.ts) recognizes only explicit note-making requests, waits for the Chat draft, uses the existing separately authorized private Notes client, and reports success only after [createNote](../frontend/particle-preview/lib/productivity/client.ts) returns a record ID. Failure says the answer is in Chat but not saved; interrupted or unverified writes ask the owner to check Notes before retrying. The [orb](../frontend/particle-preview/components/mosaic-dashboard.tsx), [Voice settings](../frontend/particle-preview/components/voice/live-panel.tsx) and Chat show the save state. The backend [system prompt](../backend/app/core/prompts.py) now explicitly forbids claims of a saved Note without a confirmed receipt. The nonworking Arm controls are hidden; no wake recognition work is claimed. Existing tap-to-Listen is preserved.

**Verification and limits:** 119 frontend integration tests, 122 focused backend/security tests, 6 Rust tests, TypeScript, Next production build and native Rust build passed with synthetic records. The Notes save helper fixture verifies the created note appears in the Notes collection; it does not prove a physical native save or recover the previously unsaved Chat answer. The owner finished the earlier test, and its app-owned services were closed before rebuilding. A separate fresh owner-approved native launch is required before physical acceptance; no microphone, inference or owner note was accessed by the coding agent in this follow-up. Wake remains deferred by owner choice; I03 remains open.

## Owner-reported wake, long dictation and missing Notes summary — source fixes prepared; native acceptance open (2026-12-09)

**Owner observation:** the orb microphone produced a summary visible in Chat, but no note appeared in Notes. Source review confirmed that Chat and Notes are separate collections; no Chat-to-Notes save action existed. The native `--desktop --voice` acceptance launcher also used a SQLite file inside a disposable directory that is deleted when the app closes. Existing deleted disposable records are not silently recoverable or migrated.

**Implemented for review:** completed Chat answers now offer an explicit [Save to Notes](../frontend/particle-preview/components/chat/view.tsx) review form using the separate productivity grant and the existing typed [note route](../frontend/particle-preview/lib/chat/save-note.ts). The Notes screen identifies demo, disposable and persistent storage. An explicit `--personal-data` native launch flag uses a new owner-held database under `~/Library/Application Support/MOSAIC/personal-alpha/`; [path validation](../scripts/native/personal_path.py), exclusive [database ownership](../backend/app/database.py), per-launch service authentication, and the existing disposable default remain in place. No old data is migrated or overwritten.

**Voice continuation:** [wake capture](../frontend/particle-preview/lib/voice/wake-audio.ts) now keeps one microphone stream across idle windows with a small pre-roll, avoiding the earlier 2.5-second boundary that could split “Hey MOSAIC.” The Notes workspace has a separate [five-minute dictation](../frontend/particle-preview/lib/voice/dictation.ts) flow using WAV chunks bounded by 20 seconds and the existing 2 MB voice limit through the existing authenticated local Whisper route. It reserves the shared voice lifecycle while recording, bounds queued chunks, stops on resource deferral, preserves completed text, and requires review plus explicit note save. It does not bypass voice admission or enable a new model.

**Verification:** synthetic tests passed: 113 frontend integration tests, 109 focused backend/security tests, 6 Rust tests, TypeScript, Next production build and native Rust build. These are code/fixture results. No native app, physical microphone, Whisper inference, Bella playback, owner data or persistent owner database was used by the coding agent in this continuation. Wake recognition, five-minute device capture, Chat-to-Notes save, and persistence across native restarts still require one bounded owner-controlled acceptance session. The old failed wake checks remain failed evidence; I03 is not closed.

## Hey MOSAIC owner-armed wake prototype — physical acceptance open (2026-12-09)

**First owner native check:** the owner reported that Arm Hey MOSAIC showed armed and macOS displayed the microphone indicator, but “Hey MOSAIC, available memory” produced no result; the Voice panel stayed “Microphone armed,” without reaching “Checking.” This proves permission/open state only and narrows the failure to before Whisper submission; whether Web Audio delivered samples or the speech threshold was reached was not observed. The [capture](../frontend/particle-preview/lib/voice/wake-audio.ts) now resumes/checks the Web Audio context during the owner click, reports `wake_audio_inactive` if no samples arrive within four seconds, and exposes content-free sample-arrival/speech-detection stages in Voice settings. The second native check still failed to produce a result and did not expose the category in the orb. Wake acceptance remains open.

**Second owner native check:** after the rebuilt app launched, the owner armed Hey MOSAIC and spoke the phrase. The microphone did not transition into a command response; manually disarming produced no output, and the owner saw an error but could not read its category from the floating orb. This does not establish which audio or transcription stage failed. The [floating orb](../frontend/particle-preview/components/mosaic-dashboard.tsx) now shows the content-free sample/speech/checking stage and a specific sanitized error category. Its Disarm control explicitly cancels listening rather than submitting a partial utterance. A fresh owner check of these visible stages is required; Hey MOSAIC is **not working to acceptance**.

**Recorded owner issue:** the current native Voice turn is capped at 30 seconds by [browser capture](../frontend/particle-preview/lib/voice/live-audio.ts) and backend WAV admission. Continuous 4–5 minute dictation and automatic voice-to-note creation do not work in the native UI. The longer Capture backend/CLI does not provide a connected native recording screen; manual Notes work only in the current disposable acceptance profile. This gap is not marked complete by wake-word work.

**Source-verified gap and correction:** there was no persistent wake listener or dedicated backend wake service. The existing authenticated local Whisper `/voice/transcribe` route, resource admission, 30-second audio contract and Chat/ToolExecutor path are reused. A new session-only [WakeSession](../frontend/particle-preview/lib/voice/wake.ts) accepts only a leading “Hey MOSAIC,” then sends a bounded command through the existing [voice controller](../frontend/particle-preview/components/voice/use-voice-live.ts). A wake-only phrase uses the same owner-armed microphone stream for the next utterance. The [browser capture](../frontend/particle-preview/lib/voice/wake-audio.ts) performs local PCM speech detection; silent periods do not call Whisper, and non-wake transcripts never call Chat/LLM/tools. The microphone closes during response and after stop, auth loss, hidden document, permission denial or resource deferral. Voice settings and the floating orb expose an explicit, off-by-default arm/stop control. No new model, cloud API, arbitrary execution, provider change or backend route was added.

**Verification boundary:** deterministic wake fixtures cover exact phrase matching, no false dispatch on ordinary speech, same-stream follow-up, cancellation, resource deferral, suspended Web Audio and no-sample cleanup. After the first owner check, frontend typecheck, 107 integration tests, 66 focused backend voice tests and production build passed. One owner-approved disposable native application was launched and closed with owned services cleaned up; the owner activated its microphone. The coding agent did not initiate inference or playback. Native sample delivery, real-word wake accuracy, re-arm, latency and hands-free Bella playback remain owner physical acceptance gates; warning memory pressure may defer Whisper. The 4–5 minute voice-to-note issue remains open.

## Manual task due dates — scheduling remains gated (2026-12-09)

The existing backend accepts an offset-aware `due_at` for manual Tasks. The private frontend now offers an optional local due-date field, converts it to a validated UTC timestamp, returns it through the typed transport, and displays it in the user's local time. Both planner and backend continue to force `remind_at=null`; selecting a due date does **not** schedule a notification. A disposable critical-pressure test confirms a dated manual task can be created and completed with no model call. TypeScript, 100 frontend integration tests, 26 personal-productivity backend tests and the Next build passed. Native owner acceptance and persistent personal storage remain open; no physical application launch or owner-data access occurred.

## Non-inference productivity continuation — archive/restore connected, owner gate open (2026-12-09)

The existing backend `GET /library/notes?archived=true` and `PUT /library/notes/{id}/archive` are now connected through the enumerated private productivity transport. Notes has Active and Archived views, and Restore uses the current revision. The disposable fixture follows the same behavior. A synthetic critical-pressure backend test confirms manual note archive/restore, task completion, and Memory create/search complete with zero Ollama calls. TypeScript, 99 frontend integration tests, 26 personal-productivity backend tests and the Next build passed. These checks use disposable records only; native owner-data storage and physical acceptance remain open. No inference, model download, device use or live personal database access occurred.

**Resource track:** the staged [calibration procedure](integration/I02_CALIBRATION_CAMPAIGN.md#staged-normal-pressure-campaign--not-yet-run) isolates shell/WebView/orb/rendering before Qwen, Whisper and Kokoro. The latest approved entry check remained warning at 5.53 GiB available and stopped before any workload. No incremental memory savings, 2048/4096 comparison or budget revision is established.

## Halo backing-store efficiency follow-up — owner visual and host-memory check open (2026-12-09)

**Verified source defect and code correction:** adaptive quality already passed a lower scale to the [SilverParticleHalo](../frontend/particle-preview/components/silver-particle-halo.tsx), but its canvas `resize()` ran only on element resize. The framebuffer therefore kept high-resolution dimensions when the adaptive tier changed. The halo now resizes its backing store on tier changes and the existing graphics **Efficiency** setting caps its scale at the lightweight tier. It preserves the existing particle buffer, orbit time, masking and silver geometry; the pink face's existing quality handling is unchanged. A pure [canvas-size test](../frontend/particle-preview/tests/halo-canvas-size.test.mjs) calculates 2,916,000 backing pixels at 1440×900 CSS/DPR 2/high versus 1,511,460 in Efficiency/lightweight, 48.2% fewer halo framebuffer pixels. This is a deterministic allocation calculation, **not** a measured reduction in unified memory, GPU allocation or host pressure. Native visual quality, WebView process attribution and before/after host measurements require an owner-approved app session.

**Resource boundary:** the previous owner-approved 2,048-token Qwen preflight stopped at warning pressure and 4.99 GiB minimum available, before inference, voice or native rendering comparison. It is not being repeated automatically. No admission estimate, reserve, model selection, KV-cache type, Bella setting or tool authorization changed. Existing deterministic tools and disposable productivity operations remain usable without model admission; native durable storage is still gated.

**Newly approved session stopped at entry gate:** a fresh owner approval permitted one bounded native/model/voice comparison. Its four-second read-only entry sample reported 5,940,445,184 bytes (5.53 GiB) available, warning macOS pressure, 10,132,488,192 compressed bytes, one pageout and zero swapouts during the interval. The agreed stop condition ended the session before any native app launch, inference, microphone or playback. The already-running native-shell process was merely observed, not controlled. No native before/after result or Qwen/Whisper/Kokoro allocation was measured.

## Resource optimization sprint — guarded preflight stopped; owned voice lifecycle improved (2026-12-09)

**Owner authorization and measured preflight:** the owner approved one bounded Qwen/Whisper/Kokoro/native session. The existing isolated 2,048-token Qwen3 1.7B preflight sampled one minute and blocked before inference: available memory was 5,983,764,480, 5,355,307,008 and 5,780,766,720 bytes; all samples had warning macOS pressure, zero swapouts/pageouts during the interval, zero active model requests/reservations and no Ollama resident model. Minimum available was 4.99 GiB against the unchanged 7.50 GiB cold gate, a 2.51 GiB shortfall. The same gate applies to the current 4,096-token profile, so it was not needlessly retried. The benchmark stop condition prevented real model, microphone, synthesis, playback and sequential voice measurements; no budget change, model switch or download is supported. A later four-second read-only sample with an existing native process showed 6,290,128,896 available bytes, warning pressure, zero new pageouts/swapouts, native-shell RSS 113,754,112, FastAPI 49,610,752 and Next 70,615,040 bytes. WebView/GPU attribution and controlled idle/active rendering comparison remain unmeasured; RSS values must not be added to unified-memory allocations.

**Code optimization:** the owned [KokoroWorker](../backend/app/voice/neural.py) now wakes its idle check when a synthesis request finishes. Under low headroom it stops the idle worker promptly after reservation release and stops polling once the worker exits; a later request still starts a fresh admitted worker. This does not unload Ollama or affect approved Bella identity. A synthetic [regression](../backend/tests/test_neural_voice.py) verifies release/restart without real synthesis. The previous up-to-five-second idle polling interval was source-observed; host memory savings and real release latency are unmeasured because the guarded session stopped. Existing temporary Whisper subprocess and sequential STT/LLM/TTS reservation release remain intact. The current 3,072 MiB model estimate and 4,096 MiB protected reserve are unchanged; even the historical single 1.76 GiB Ollama residency would not meet the measured 4.99 GiB availability plus reserve/request, and warning pressure independently blocks cold loading.

**Independent utility:** exact system tools and manual Notes/Tasks/Memory/keyword operations remain outside Qwen admission. The disposable SQLite restart fixture now verifies manual Memory retrieval/search alongside Notes/Tasks while synthetic resource pressure is critical and Ollama calls remain zero. Native personal storage remains intentionally disposable until an explicit durable-data security and owner acceptance gate. No owner record was read or migrated.

**Current verification:** 140 focused backend/calibration/acceptance fixture tests passed, one physical/model test was skipped, and the guarded 60-second preflight returned exit 2 as designed. The first new idle-worker fixture exposed a lingering polling task; returning immediately after worker stop corrected it and the rerun passed. No frontend or Rust source changed in this sprint. Documentation separates preflight, generated audio, device stream and physical audible measurements.

## Core usability follow-up — implementation checked, owner verification open (2026-12-09)

**Owner-reported blockers:** text or microphone use in Focus changed to Chat; the floating orb did not move on drag; protected memory admission repeatedly stopped ordinary use. The current branch keeps the successful separate orb, dashboard restoration, automatic speech endpoint, Bella configuration, private Chat and deterministic action path.

**Source and fixture verification:** [MosaicDashboard](../frontend/particle-preview/components/mosaic-dashboard.tsx) no longer changes workspace during text or microphone execution. [FocusConversation](../frontend/particle-preview/components/chat/focus-conversation.tsx) presents the shared canonical conversation, streaming text, approval, cancellation, recoverable input, voice state and memory errors in Focus. The native [drag control](../src-tauri/src/assistant.rs) first calls `start_dragging` and uses bounded pointer movement as a position fallback because macOS can return success with no current mouse event after an asynchronous Tauri callback. It checks the reparented orb window, reports position movement without coordinates and keeps the grip separate from Listen. The previous remote drag capability was removed. Physical window movement and Focus device behavior still require the owner check.

**Resource evidence:** three read-only four-second samples with an existing native process showed 6,458,408,960, 6,255,542,272 and 6,322,159,616 available bytes (6.01, 5.83 and 5.89 GiB), warning pressure, approximately 10.2 GiB compressed, and zero new pageouts/swapouts. `ollama ps` showed no resident model and no labeled Whisper/Kokoro worker appeared. Conditions and WKWebView/GPU allocation were not controlled. At those instants the unchanged 7.50 GiB cold Qwen threshold could not admit; these are not actual owner rejection snapshots or cold/warm peaks. Synthetic sequential reservation tests confirm that STT, LLM and TTS reservations release between stages; an exact system action succeeds with model admission blocked. No production budget, reserve, context, model or worker lifecycle was changed. [Consolidated owner checks and calibration limits](integration/I11_NATIVE_REAL_ACCEPTANCE.md#core-usability-owner-session--six-checks) remain open. Do not merge or tag this phase before physical confirmation.

**Current verification:** 96 frontend integration tests, TypeScript and Next production build, 72 focused backend tests, six Rust tests, Rust debug build and formatting check passed. The Focus navigation checks are source-level guards and the Rust drag tests validate protocol/position arithmetic; neither proves a physical native window moved. New local documentation links and `git diff --check` passed.

## Earlier orb drag and resource stage diagnostics — historical checkpoint (2026-12-09)

The drag-capability wording in this historical section describes the earlier revision; the current core-usability section above supersedes it.

**Owner-reported:** the separate orb appears, hides/restores the dashboard, starts listening on click, and stops capture automatically at the speech endpoint. Dragging, audible orb replies, standby after failure, and actual spoken tool execution were not confirmed. These observations supersede the older blanket “orb appearance unverified” note below, but do not complete I03 or F40.

**Source/fixture verification:** the orb now has a distinct native drag grip using Tauri's window drag command, with only `core:window:allow-start-dragging` for the app-owned loopback WebView; dashboard, pin/unpin and hide remain fixed controls. Native control failures are logged by fixed action name, without URLs or private content. Whisper transcription and Kokoro admission now record separate, content-free decision snapshots alongside the existing Qwen decision. The VoiceSession returns its visual presence to standby after terminal states while retaining its reason, and a completed answer remains visible if later synthesis is deferred. Exact typed system commands can reach the existing desktop action path without a selected LLM; open-ended text still needs a model. Physical drag and speech remain owner checks.

**Read-only host sample:** a four-second sample reported 6,729,482,240 bytes available (6.27 GiB), normal pressure, 14.4% CPU, 8,684,240,896 compressed bytes, and zero new pageouts/swapouts. `ollama ps` listed no resident model; no Whisper or Kokoro worker appeared in the labeled process sample. At that instant, a cold Qwen3 1.7B request with zero other reservations would need 7.50 GiB and fall short by 1,323,581,440 bytes (1.23 GiB). This is not an admission-time voice failure or a calibration peak. No inference, microphone or audio was initiated. The 3,072/512/4,096 MiB Qwen profile remains unchanged. [Owner checks and calibration gate](integration/I11_NATIVE_REAL_ACCEPTANCE.md#orb-and-memory-follow-up--three-owner-checks).

## Bounded desktop action slice — implementation verified, owner gate open

The native debug branch now offers a deterministic `/desktop/actions` path for exact battery, memory, CPU, disk, uptime and macOS-version questions. It uses the existing `ToolExecutor`, permissions and private Chat grant without inference. A short-lived approval ticket is bound to that grant. Fixed local-library Apple Music commands require session plugin enablement and then a separate fresh tool approval; an app name requires a reviewed `--allow-app` launch option and fresh approval. The same Chat state is available from the floating orb. Tool replies distinguish confirmed playback from failed/unverified results and never claim Apple Music catalog access. The normal text-only model chat path remains unchanged for requests the router does not handle.

**Current verification:** deterministic backend and Next transport fixtures, TypeScript and production build. Music execution, macOS Automation permission, real app launch, owner orb/Chat interaction, Bella speech of an action result and physical approval controls remain unverified. This is not a finished Siri-like assistant. The durable personal profile, capability-registry cleanup and later roadmap integrations remain open. No model, microphone, speaker, Music operation or application was started by the agent during the slice.

## Floating assistant and automatic speech endpoint — implementation check, owner gate open

On `feature/personal-alpha-native-shell` after `6699bfe`, the existing Tauri app now has a separate transparent 330×370 orb host, a single reparented WebView, a menu bar control set, fixed ⌘⇧Space activation and a session-only owner pin control. The same Chat grant, conversation, VoiceSession and app-owned services remain in use. The owner-activated orb forces automatic speech endpoint mode; the existing manual mode remains available. The PCM detector has bounded speech-onset, no-speech, silence and maximum-duration decisions. It does not run a microphone, Whisper or an LLM while idle and is not a persistent wake word.

**Verified now:** 88 frontend integration tests, 43 focused backend tool/plugin tests, five Rust tests, Next TypeScript/production build and Rust debug build passed. An isolated native fixture on alternate loopback ports exposed a WebView reparenting bug that enlarged the orb host to dashboard size; preserving the target host dimensions fixed it. The follow-up native probe reported a 330×370 CSS viewport, active floating presentation and three continuous 10-second frame samples around 60 FPS. This is a fixture measurement, not a screenshot, full performance comparison, physical shortcut, actual microphone or owner voice test. Disposable fixture listeners were absent after exit. Main, PRs and tags remain unchanged.

**Open:** owner checks of visible orb/halo, drag, menu, shortcut, pin, dashboard restore and natural speech endpoint; native minimize, cancellation and persistent profile gates. Music action transport and playback are not part of this checked slice. No real inference, microphone, audible audio or privileged action was initiated by the agent.

## Trusted desktop and shared conversation cleanup — owner check open

Code `025faaf` adds an opt-in `--desktop` debug flow: Keychain device identity, fresh per-launch HttpOnly native cookie, distinct short Chat/productivity grants, eight-hour maximum authority, refresh recovery and app-wide revocation. Database/runtime data remain disposable. `f0871b6` adds a fixed double-click owner launcher and keeps non-inference productivity available if optional Whisper is missing (manual acceptance still fails its prerequisite gate). Code `7a13d49` moves voice into Chat/Settings, uses the existing canonical conversation and VoiceSession for text/voice/read-aloud, splits readiness from sample synthesis, simplifies primary navigation and hides fixtures from normal presentation. Notes/Tasks/Memory default to real adapters; Library shows keyword sources; Projects/Plugins/Automations have enumerated read-only lists. No activation, broad file access, new model, resource-budget reduction or automatic unload was added.

Verification: 84 frontend tests, 168 focused backend tests (one real Kokoro test deselected), four Rust tests, TypeScript/Next build, legacy I02 HTTP regression and disposable desktop HTTP CRUD/revocation passed. Isolated Chrome checked normal navigation and automatic productivity connection with synthetic services; this is not native Keychain/cookie or physical voice acceptance. One four-second host sample found 6.55 GiB available, normal pressure, 10.1% CPU, zero additional pageouts/swapouts; no before/after saving or GPU/WebView attribution is established. The [native owner procedure](integration/I11_NATIVE_REAL_ACCEPTANCE.md#trusted-desktop-follow-up--disposable-data) consolidates the remaining check. Personal persistent storage, durable native preferences, optional native application authentication, full feature mutations, model/voice component benchmarks, minimized CPU and production packaging remain open. Main, PRs and milestone tags are unchanged.

## Owner-confirmed English Bella conversation — 2026-12-07

The owner reports a successful audible native English conversation using Kokoro Bella after restoration checkpoint `90c1cea`. This confirms the prior speaker-identity blocker is resolved by owner observation. No independent audio recording, audible timing or new benchmark was captured. Stop/cancellation, interruption, Hindi/Hinglish, sustained minimized CPU and production packaging remain open; this evidence does not close the whole I03 gate. The product-cleanup follow-up changes composer/session behavior and needs its own bounded owner check.

## I03 approved Bella native voice restoration — physical acceptance open

**Owner report, 2026-12-07:** native voice now reached audible playback, but the speech was the old robotic macOS voice rather than approved Bella. Source inspection found two exact overrides: `scripts/acceptance/i11_native_real_backend.py` forced `tts_provider='macos'`, and `frontend/particle-preview/lib/voice/transport.ts` required `macos` readiness and sent `provider:'macos'` on every synthesis. The normal backend still had the cached offline Kokoro/MLX worker, `af_bella`/`hf_alpha` routing, 1536 MiB cold neural admission and cancellation. The permanent environment also needed explicit owner cache and worker-lock paths because the native supervisor uses a disposable `HOME`.

The native English path at code commit `8f71664` now requests offline Kokoro `af_bella` at speed 1.0 with fallback disabled, checks the provider/voice receipt before forwarding audio, exposes configured versus last verified synthesis identity, and shows sanitized missing-runtime/assets or resource errors. The speaker sample, answer speech and replay keep the same validated WAV/playback lifecycle. 147 focused backend/resource tests, 73 frontend tests, TypeScript and Next build passed; see [the I03 follow-up](integration/I03_VOICE_PREPARATION.md). No agent-initiated Kokoro synthesis, audible playback, microphone use or LLM request occurred for this correction; memory/timing and physical Bella quality remain pending the owner's test. **Do not close I03** on fixture evidence.

## Native feature integration audit — 2026-12-07

The [authoritative native feature inventory](integration/FEATURE_INVENTORY.md) and [49-row traceability matrix](integration/FEATURE_TRACEABILITY_MATRIX.md) classify two bounded owner-verified paths, seven integrated paths awaiting acceptance, twenty-one backend-only paths, five fixture-only paths, three partial paths, eight unimplemented paths and three intentionally disabled paths; there are zero frontend-only or unincorporated-branch-only features under the stated counting rule. The [execution-path gaps](integration/INTEGRATION_GAPS.md) and [vertical-slice roadmap](integration/END_TO_END_ROADMAP.md) identify audible voice output as the immediate owner-controlled check, then independent Notes/Tasks/Memory work. This is a source and record audit at native commit `2e03627`, not a new device/model acceptance. No application code, resource policy, authorization, `main`, PR, or release tag was changed by the audit.

## I02 native real-model acceptance — owner confirmed

**Owner-reported, 2026-12-07:** in the real native application, private chat
authenticated, the owner submitted `Reply with exactly I02 OK.`, Qwen3 1.7B
displayed `I02 OK`, and the assistant returned to Ready. The owner subsequently
confirmed that it works. A later owner-observed warm resource advisory showed
8.11 GiB available and 4.50 GiB required. This is strong evidence of actual
model generation and a completed visible turn. No event trace was saved, and
the initial report omitted progressive-display and reopened-history details.
The owner subsequently confirmed **both**: the text appeared progressively
and the completed conversation reopened from history. Existing fixture tests
cover command-bar dispatch, SSE ordering and canonical reconciliation. This
closes the bounded I02 real native chat acceptance gate by combined owner and
fixture evidence; no independent production event trace or inference timing is
claimed. The [acceptance record](integration/I11_NATIVE_REAL_ACCEPTANCE.md)
separates these sources. I03 physical voice, native minimize and packaged
release gates remain open.

The frontend now labels a resident model's 3 GiB cold-load budget as
informational. Its warm 4.50 GiB admission total uses zero additional model
load + 0.50 GiB request allowance + 4 GiB protected headroom; actual resident
allocation bytes are not reported. This is a display correction only; backend
admission and budgets are unchanged.

## Permanent I11 development recovery — historical checkpoint

The persistent repository is `~/Projects/MOSAIC`, and the native branch was
restored from pushed `baea872` at
`~/Projects/MOSAIC-worktrees/personal-alpha-native`. Unrelated modifications
in the persistent repository were preserved. Four registered `/private/tmp`
worktrees were pruned only after their paths were confirmed absent; their Git
branches were not reset. The worktree now owns ignored `backend/.venv` and
lockfile-restored frontend dependencies. Rust resolves this venv relative to
its compiled checkout and still checks the canonical Homebrew Python identity.
Next/Rust builds, focused tests and a disposable no-inference real-mode launch
passed. Runtime records in the lost temporary directories cannot be recovered;
the pushed implementation was restored intact. See the
[current owner command](integration/I11_NATIVE_REAL_ACCEPTANCE.md). I02
visible streaming, native minimize and release packaging remain open.

## I11 real native assistant preparation — historical checkpoint

An explicit debug-only real acceptance mode now launches the actual FastAPI
backend with existing Ollama, Qwen3 1.7B, the approved 3,072/512/4,096 MiB
resource profile, expiring private unlocks and a disposable SQLite database.
It keeps the app-owned socket/readiness boundary and has no fixture fallback.
The actual native window and read-only contract 1.0.3 connection were observed;
synthetic manual productivity CRUD and lock/revocation checks passed without
inference. A later resource advisory reported 5,688,754,176 available versus
8,053,063,680 required bytes with warning pressure. I02 visible streaming and
canonical history acceptance require one owner-triggered request. The
[owner procedure](integration/I11_NATIVE_REAL_ACCEPTANCE.md) gives exact
commands. Native minimize and release packaging remain open; main is unchanged.

## I11 native performance and disposable lifecycle — acceptance open

**Follow-up after owner checkpoint `2355461`:** owner-reported manual visual,
navigation, resize and shutdown checks passed. The debug supervisor now uses
inherited loopback listeners, a per-request native CSP, a bundled accessible
startup error view and a visible service-crash alert. Synthetic identity,
collision, crash and runtime denial checks passed. Actual WKWebView displayed
the unchanged face, halo and orb. The native minimize bridge still did not
activate during an opt-in 20-second native `minimize()` probe; sustained
minimized CPU and backend-operation continuity remain open. Release execution,
real chat and packaging are disabled. See the
[secure integration record](spikes/I11_SECURE_DESKTOP_INTEGRATION.md).

On `feature/personal-alpha-native-shell`, an opt-in WKWebView numeric probe and
decorative visibility bridge were added. A real hide sample reached zero rAF,
WebGL draws and sampled WebContent CPU, but repeated true minimize/restore
remains unverified. A settled silhouette-mask cadence changed from 66 to 180 ms
after isolated profiling; one native face run improved from
13.1/17.2/32.6 to 38/47.6/46.9 FPS, while Chrome remained 60/60/60 FPS under
the sampled conditions. No memory/CPU shell advantage is claimed.

A debug-only app-owned supervisor now starts a synthetic Python fixture and
the existing Next server with per-launch readiness proofs, private child
environment secrets and owned-process cleanup. Port collision and child-crash
checks passed with disposable listeners; release launch remains disabled.
Native screenshot export, actual repeated minimize, packaged runtime identity,
full permission coverage, packaging and owner acceptance remain open. See the
[bounded record](spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md). I02–I05 gates,
resource policy and production data remain unchanged. No merge or tag is due.

## I02 resource admission — protection passed; real-model acceptance blocked

**Owner-reported:** the actual MacBook Air M4 Qwen3 8B attempt authenticated and
submitted a message, then returned `resource_memory_budget` before inference. The
frontend retained the message; no stream completion occurred. Read-only inspection
found a **11.5 GiB** cold admission threshold (7 GiB model estimate + 0.5 GiB request
allowance + 4 GiB system reserve), while nearby host snapshots showed 7.30–7.48 GiB
available. The backend does not retain exact denial-time required/available bytes.
Installed Qwen metadata was read without loading; no Apple Silicon peak calibration
exists. Budgets, floors, shared models and backend policy are unchanged.

The frontend now explains resource deferrals with latest available memory and
protected headroom, while labeling the required value and denial-time sample as
unreported. Read-only refresh does not retry inference. See the
[full calculation and limitations](integration/I02_RESOURCE_ADMISSION.md). I02
real-model acceptance remains blocked; this does not authorize I03 or a merge/tag.

## I02 lightweight Qwen3 profile — calibration owner-reported complete; frontend response acceptance open

**Owner-approved:** install `qwen3:1.7b` Q4_K_M, prepare an isolated 4,096-token /
128-output profile with a provisional 3,072 MiB model estimate, and collect a one-minute
preflight. Local metadata verified digest
`8f68893c685c3ddff2aa3fffce2aa60a30bb2da65ca488b61fff134a4d1730e7`, artifact
1,359,293,444 bytes, Qwen3 architecture and 40,960-token metadata ceiling. The model
was later cold-loaded for the owner-supervised calibration. The fresh one-minute baseline
passed: minimum available 8.19 GiB, normal pressure,
CPU 20.0–21.3%, no resident Ollama model, active request or reservation. This is host
baseline evidence, not a model peak measurement.

**Owner-reported calibration:** 128 generated tokens at 58.271 tokens/second. No visible
text was recorded; the runner discards token payloads, so content-event visibility remains
a separate open investigation. The subsequent frontend test reported `unlock_rejected`.
Source tracing places that response in the private-chat unlock POST, before conversation
submission. Authentication was tested separately with disposable credentials and a fake
runtime; no model was loaded for that test. A specific passphrase typo versus rate-limit
cause cannot be distinguished without credential data, which is intentionally not retained.

The candidate exists only in the isolated owner harness. Production primary model,
resource defaults, Qwen3 8B and GPT-OSS 20B budgets are unchanged. The owner-triggered
cold calibration is complete by owner report; separate frontend I02 acceptance remains
open after the later empty answer. Follow [the calibration and auth record](integration/I02_LIGHTWEIGHT_CALIBRATION.md);
do not treat the CLI calibration as frontend streaming acceptance. The auth fix passed 20
frontend integration tests, typecheck, production build and the synthetic HTTP fixture.

## Priority 1 lifecycle — code verified; deployment and physical gates open

Continues `80bcb09`: queued voice operations now register before lock/admission
waits; CLI transcription has a session tag and best-effort interrupt cancel; stale
transport cleanup retains error state rather than idle. Nine new deterministic
regressions plus affected selection 88 passed (10.13 s), stream/CLI/contract 11
passed (1.55 s). [Scope, evidence and one owner case](BACKEND_LIFECYCLE.md).
Contract 1.0.1 retains 99 paths/132 operations and existing request formats.
No owner service restart: port 8003 still runs `765421a`; queue fixes are not live
there. Physical continuous Capture cancel can be checked independently; endpoint/
transcription/thinking recovery and native approval/outcome gates remain open.
No frontend/model/budget/performance/recognition changes. PR #10/#11 draft;
Phase 11 NO-GO. Normal milestone CI results are recorded on PR #11.


## Targeted acceptance and frontend contract — note review confirmed

Current backend `765421a` runs in a newly isolated localhost port 8003 deployment.
Actual schema-5 fixture upgraded to 6 with synthetic legacy data/FK checks intact;
authenticated import/provenance/revisions/search/edit/export, stale 409 and one-shot
inbox delivery/cancellation passed. Owner then explicitly approved personal Capture
note import: revision 1, all 17 source links verified, search/history/private export
passed and original files unchanged. No personal content/IDs/DBs/exports enter Git.
Owner confirmed exported note content/source references match; personal note editing
and real reminders were not performed. [Content-free acceptance record](PERSONAL_PRODUCTIVITY_ACCEPTANCE.md).

[Integration contract 1.0.0](FRONTEND_BACKEND_CONTRACT.md) is source-generated from
actual routes/requests/local events, with response/wire gaps identified. No app or
frontend implementation changes; no competing API/CORS relaxation/desktop bridge.
Focused export checks pass; full 771-test CI at `765421a` remains prior application
evidence. New snapshot CI is recorded on draft PR #11. Existing 8000/8001/8002,
Ollama/budgets/fixtures unchanged. PR #10/#11 draft; Phase 11 NO-GO and physical
cancellation/recovery/native approval/multilingual/production gates remain open.


## Personal knowledge and productivity — initial implementation evidence at 765421a

From `80b1400`, the independent MVP branch now reuses notes/learning subjects,
KnowledgeService and the scheduler for approved Capture imports, source/revision
links, tags/timestamps, search/edit/archive/export and linked tasks/reminders.
Schema 6 backfills legacy notes and preserves old API writes. CRUD/keywords/tasks
need no LLM. Optional embeddings require explicit indexing and active resource policy;
AI proposals and reminders require separate explicit approval before activation.
One-shot notifications stay in the existing local inbox; no native delivery claim.
[API, commands and limits](PERSONAL_KNOWLEDGE_PRODUCTIVITY.md).

25 new synthetic tests; affected selection **268 passed, 1 integration deselected**
(18.04 s). No owner data imported, model invoked or existing backend migrated/restarted.
Actual import/delivery, semantic model quality and all prior recognition/cancellation/
physical gates remain pending. PR #10/#11 draft; Phase 11 NO-GO; no merge or tag.


## Capture processing and notes — implemented; recognition and intelligence gates open

Owner confirmed first physical lifecycle PASS: 122.2 s, 17 chunks, full frame coverage
and successful cleanup. Private journal confirms acknowledged pause/resume/new epoch
and a 31.553347 s captured wall gap; the owner reports paused test speech absent.
Recognition defects remain: missing opening, technical/unit substitutions, uncertain
boundary repeats and annotations; linguistic completeness unverified.
[Content-free evidence](audit/CAPTURE_FIRST_PHYSICAL.md).

[Separate processing/notes](CAPTURE_PROCESSING.md) now provides immutable raw
references, cleaned transcript/notes revisions, paragraph/topic organization,
uncertain-number/word flags, source coverage, owner edits and safe Markdown export.
No summary, guessed missing speech, fuzzy dedupe, task execution or auto notes-DB
mutation. Optional bounded local formatter reuses auth/policy/admission/locks and
rejects content-changing proposals. Private derivatives: 15 meaningful blocks +
2 annotation references, raw unchanged. One real resource path deferred with
resource_memory_budget, zero reservations and released lock; grammar inference not
claimed successful. 214 affected tests pass; final CI in draft PR #11.
Existing services/fixtures/model budgets untouched. Cancellation, recognition,
linguistic/production gates remain open; PR #10/#11 draft, Phase 11 NO-GO.

## Capture Core implementation evidence — first physical case subsequently passed lifecycle

Continued from `83aeb40` on the existing independent MVP branch/worktree. Continuous
English microphone mode reuses the supervised worker with explicit start/pause/
resume/stop/cancel, no silence endpoint, wall cap 30 min, bounded audio spool/queue,
resource admission, fsynced raw timestamped transcripts, cancellation and versioned
session/events. A shared microphone ownership lock prevents concurrent utterance/
continuous recording. [Core/privacy/owner commands](CAPTURE_CORE.md).

Raw transcripts are immutable; derived overlap removal requires matching whole
segment times/text and verified shared PCM. Uncertain overlap stays visible. Actual
repeated-source probe confirmed loss in raw Whisper output: seven identical copies
became one in a long request; eight-second requests returned eight, so this is **not
an accuracy fix**. Decoder/model unchanged; [content-free evidence](benchmarks/CAPTURE_CORE_REPETITION.json).
170 affected checks pass, including accelerated 30-minute frames and process cleanup;
this is not physical acceptance. Next owner gate: one 2–3 minute English session,
including silence/pause/resume and word/number/repeat review. No real microphone
opened by the agent. Cold model comparisons/English optimization deferred; budgets
unchanged. Ports 8000/8001, acceptance data and shared Ollama untouched. PR #10/#11
draft, Phase 11 NO-GO; no merge/tag or LLM note rewriting.

## Integrated MVP follow-up — resource checks and Capture development

Bounded isolated resource/English verification completed with normal development
apps open. [Evidence and budget accounting](MVP_RESOURCE_ENGLISH_CAPTURE.md): owner
resource API/auth PASS; idle 86.19 MiB / 0.32% mean CPU over 10 s; controlled
background deferral/recovery PASS; Kokoro cold-worker/warm pipeline 5.126/0.256 s.
Cold GPT-OSS/Qwen comparisons remain **BLOCKED by available resources**, not failed
quality. Budgets unchanged, no forced load, no automatic selection, exclusive=false.
Uncalibrated workspace overlap/in-flight reservation conservatism is documented.
English style is briefer by default with explicit detail preserved; explicit Qwen
reasoning off is capability-validated. No unmeasured LLM speedup is claimed.

Per owner steering, independent [Capture development](CAPTURE.md) now provides bounded
existing-WAV English transcription, private verbatim chunk artifacts, frame coverage,
partial/cancel handling and local STT admission. Nonrepeating 32.625 s synthetic
source processed in 1.898 s; repeated-source word completeness failed and stays a
limitation. This is a file foundation, not complete microphone Capture or word-accuracy
acceptance. 197 focused checks pass; final CI is recorded on dependent draft PR #11.
Original audit data/services/model tags are preserved. No new model/dependency;
PR #10/#11 draft, no merge/tag, all mandatory physical gates and Phase 11 NO-GO remain.

## Independent MVP Milestone 1 — implementation verified; live activation pending

Owner approved independent resource development from recorded baseline `5a2f88c`.
Branch `codex/mvp-resource-foundation` uses a separate worktree; dependent draft
PR #11 targets `audit/pre-phase-11-system-security`. Original dirty audit records,
ports 8000/8001, acceptance data and shared model state remain untouched.

[Resource foundation](RESOURCES.md): native macOS pressure, memory/CPU/storage and
own-RSS telemetry; private dashboard contract; validated budgets; coordinated
chat/embedding/OCR/Kokoro admission; opt-in owned-model retention/idle unloading;
prepublication indexing deferral and optional condition-poll deferral. Defaults off;
shared retention/eviction is not enabled. 360 focused checks pass (2 explicit real
model integrations deselected); final deterministic results are in the learning guide.
The initial local full suite passed 657 tests. A fresh-install CI logger API mismatch
was reproduced and fixed by disabling native FastAPI request telemetry; 76 focused
follow-up checks pass. Fresh CI status is in PR #11. No package/service change.
Real workload/coexistence and enabled-policy acceptance remain pending. No release
or live resource/memory improvement is claimed. Existing milestones/version unchanged.

The [MVP-first sequence](ROADMAP.md#approved-independent-mvp-development-sequence)
is approved for this resource foundation only. Faster English → Capture → structured
notes/reminders/tasks → functional desktop → avatar → Hindi/Hinglish remain subsequent
scoped work, not implemented here. Relevant safety proof precedes affected activation.
PR #10 stays draft; Phase 11 NO-GO; no main merge/tag or waived acceptance.

Owner Hinglish attempt 2 completed **10 segments** and returned idle; capture reaped,
releasing flags false. Spoken output was **Hindi, not Hinglish**. STT and final
language compliance fail; acoustic quality and independent heard onset remain
unverified. 93.375 s audio, 20.032484 s repair and 4 underruns remain open.
[Owner evidence](audit/PHYSICAL_HINGLISH_ATTEMPTS.md#attempt-2-completion-update--one-event-no-recognition-pass).
No separate language remediation/physical case was launched for this milestone.

## Hinglish initial report — two failed attempts (superseded by completion evidence)

The owner reported two inaccurate Hinglish previews, both failing CPU/RAM and
technical-vocabulary preservation, with Hindi spelling errors. Attempt 1 was
rejected and returned idle. Attempt 2 was accepted despite inaccuracies; the
answer was technically correct but lengthy and predominantly Hindi, followed
by a repair warning. Final correction, audible quality, idle/release state for
attempt 2 remain UNVERIFIED. [Separate attempt records](audit/PHYSICAL_HINGLISH_ATTEMPTS.md).
Source confirms Hinglish STT maps to hi, while LLM selection remains hinglish.
Its effect on recognition is a hypothesis, not a confirmed root cause. The warning
precedes rewrite completion and does not prove success. Add STT/terminology,
response consistency and voice brevity to consolidated findings; no remediation
started. Keep UAT-06/07, OBS-03, Hindi acoustics and remaining gates open. English
functional PASS is preserved; resource work deferred. PR #10 draft, Phase 11 NO-GO.

## Physical evidence collection continues — Hinglish next, no remediation yet

The owner authorized continuing independent physical cases one at a time before
a consolidated remediation cycle. Existing manual voice acceptance lists Hindi,
Hinglish and auto separately; a tools-off Hinglish case may proceed without
claiming the failed Hindi case passed. Next is one fresh-conversation Hinglish
attempt; result PENDING. UAT-07 Hindi recognition and OBS-03 display remain OPEN;
Hindi acoustic-quality verification and independent human heard onset remain
outstanding. English functional PASS is preserved.
[Exact next case](audit/MANUAL_ACCEPTANCE.md#next-single-physical-test-hinglish).
Automatic switching, cancellation/endpoint recovery, playback quality and fresh
native tool approvals retain separate mandatory cases, presented only after the
preceding result. Do not repeat passed cases without a regression reason. Keep
Small, decoder/endpoint settings, Stable and current backend configuration;
resource optimization and implementation changes stay deferred. PR #10 draft,
Phase 11 NO-GO. No new physical result or test run is claimed in this planning update.

## Hindi physical case — partial; STT accuracy OPEN

The owner accepted an imperfect Hindi preview; recognition does not pass.
Hindi response content/script were appropriate, with successful reported pipeline
completion and no fallback/order/underrun faults, but that cannot validate STT.
UAT-07 remains OPEN. Configured Whisper is Small multilingual ggml-small.bin
(487,601,967 bytes), whisper-cli 1.9.6; explicit -l hi is already used. No model,
decoder, endpoint or implementation change was made. OBS-03 separately tracks
visible paste-marker echo, reproduced with one fake-client status dispatch and
zero chat dispatches. [Findings and proposed options](audit/PHYSICAL_HINDI_STT_OBSERVATION.md).
Human-measured heard onset remains unmeasured; endpoint/loading/worker-startup
optimization is deferred to resource management. English functional PASS persists.
No new physical retry is requested. PR #10 draft, Phase 11 NO-GO.

## Physical English Test 1 — owner-confirmed functional PASS

On PID 21700, the owner confirmed correct English transcription and reply, clear
natural audio without static/distortion/echo/repeats/missing words, and return to
idle without freezing. Reaped capture, released transports, no Kokoro fallback
or error, and zero clipping/order/underrun/starvation counters were reported.
[Owner evidence and limits](audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-confirmed-physical-english-test-1).
Software playback-start/end-to-end metrics are 25.306228/28.477013 s; independent
human-measured audible onset was not recorded and remains pending. Do not equate
those clocks. Optimization is deferred to the planned resource-management milestone.
Next is one Hindi physical case with existing settings on the same backend.
No restart, implementation, inference probe or broad tests are needed for this
recording step. PR #10 draft; Phase 11 NO-GO until all mandatory gates pass.

## Targeted voice deployment PASS — pre-English checkpoint (historical)

Owner-supervised restart replaced PID 99535 with **21700** on port 8001.
Independent health/configuration/CLI-closure checks pass. One synthetic confirmed
transcription completed actual low-reasoning generation and Kokoro synthesis:
2.9 s of 24 kHz non-silent PCM, no fallback, one user/assistant turn, released
transports. Total through generated audio: 19.227860 s; no physical playback.
Safe live 401/422 CLI diagnostics and 8 real-PTY checks pass. Cleanup restored
all 31 logical table hashes with zero FK errors. Existing fixture/OCR selector
preserved; no port 8000/Ollama restart or repeated OCR/full suite/audit.
[Evidence and measurements](audit/PHYSICAL_TEST_1_VOICE_HTTP.md#owner-supervised-targeted-live-verification).
Next is one owner English microphone/Stable audible test. UAT-15 deployed/live
verified, physical acceptance pending; original findings remain. PR #10 draft,
Phase 11 NO-GO. The predeployment checkpoint below is historical.

## Physical Test 1 follow-up — confirmed HTTP 422, deployment pending (historical)

The owner confirmed capture/transcription, but English Test 1 failed before TTS.
Synthetic port 8001 requests isolate a legacy GPT-OSS reasoning-metadata mismatch:
voice low=422, ordinary text=200, explicit voice default=200. A minimal compatibility
fix and safe CLI status/category reporting are implemented, with real-PTY paste
protection after reproducing diagnostic lines dispatching as separate chats.
See the [targeted voice HTTP investigation](audit/PHYSICAL_TEST_1_VOICE_HTTP.md). No backend restart was performed; PID 99535
still runs the old backend method. New low-mode live/physical success is not claimed.
Focused regressions: 243 passed, 1 opt-in integration deselected; compile, pip and
whitespace checks pass. Original UAT-01–14 and OBS-01/02 persist; UAT-15/16 track
these additional defects.
PR #10 remains draft, Phase 11 NO-GO. No OCR change or broad acceptance repetition.

## Current activity — one physical owner test at a time

The owner acknowledged Stage 3 OCR acceptance and explicitly stopped OCR work.
Continue on the existing port 8001 backend with its verified OCR selector;
no restart or repeated successful RAG/OCR/project test is needed without a
specific regression. Guide one test, wait for its owner result, then advance.
English recognition is the first pending physical checkpoint; no new physical
PASS is claimed. Physical language, microphone cancellation/recovery, Stable
playback/audible latency, voice Music approvals/outcomes and native application
checks retain their mandatory gates. PR #10 stays draft; Phase 11 NO-GO.
The 88.792 s RAG sample is deferred performance work; future implementation
priorities are recorded in [the roadmap](ROADMAP.md).

## Phase 10.9.3 Stage 3 — configured OCR integration PASS

Startup-only MOSAIC_OCR_MODEL is implemented with default glm-ocr:latest intact.
The owner restarted only disposable port 8001 as PID 99535; process selector,
fixture lock and source/startup provenance were independently verified. Native
candidate ingestion returned 201; both raster-only pages matched exact text and
numbers. Six scoped keyword/semantic/hybrid checks and an actual page-1/page-2
cited RAG answer passed. Cleanup restored all 17 checked logical table hashes
and 45 existing project-file hashes; no foreign-key errors or model identity
changes. Ollama remains 0.24.0 without restart; port 8000 was untouched.

Final OCR module: 37 passed. Full deterministic suite: 577 passed, 2 optional
integrations deselected. [Report, limits and remaining physical checks](audit/PHASE_10_9_3_OCR_RECOVERY.md).
OCR development is stopped. Default old artifact incompatibility remains a
known limitation when the operator does not select the verified candidate.
PR #10 stays draft; no merge/tag. Phase 11 remains NO-GO pending mandatory
physical owner acceptance and the other existing release gates.

## Phase 10.9.3 Stage 2 — isolated candidate verified, integration pending

Owner-authorized native BF16 download matched the pinned 2,219,298,752 bytes
and SHA-256. Candidate `mosaic-glm-ocr:native-bf16-10-9-3` is retained, unloaded,
at context 4096. Exact synthetic OCR passed cold/warm in 6.820563/0.484688 s;
GPT-OSS and Nomic smoke tests passed. Original four tags, manifest hashes and
22 blob file stats are unchanged; daemon remains 0.24.0 without restart.
No backend calls, fixture mutations or application changes occurred. See
[results, memory limits and proposed startup-only selection](audit/PHASE_10_9_3_OCR_RECOVERY.md).
Default `glm-ocr:latest` stays unchanged. Configurable OCR selection and targeted
MOSAIC ingestion/retrieval/citation checks await separate approval. Physical
acceptance and Phase 11 NO-GO persist; PR #10 remains draft.

## Phase 10.9.3 — compatibility research, authorization pending

Stage 1 found an official native `glmocr` BF16 blob still available by pinned
SHA-256: 2,219,298,752 bytes, declared minimum Ollama 0.15.5. Current 0.24.0
registers its native engine. This is an untested recovery candidate, not a
verified fix. Current official BF16/latest remain the failing split `glm4`
payloads; current Q8_0 also uses that architecture. No model body, installation,
inference, alias change or restart was performed. See the
[separate-tag proposal and rollback](audit/PHASE_10_9_3_OCR_RECOVERY.md).
Stage 2 awaits explicit owner approval. PR #10 stays draft; Phase 11 NO-GO.

## Current targeted OCR investigation — 2026-12-04

Phase 10.9.2 confirmed an upstream model/runtime incompatibility: installed
GLM-OCR (`glm4`) fails Ollama 0.24.0 tensor loading, expecting 1536 × 1536
instead of the artifact's 2048 × 1536 attention tensor. Standalone HTTP 500
maps safely to MOSAIC 503. Two failed cold attempts took 1.283 / 2.630 s;
no successful warm inference or OCR accuracy is claimed. Model/projector
checksums match local manifests. Existing fixture indexes are unchanged.
No application implementation, model, timeout or backend was changed.
Focused regressions: 91 passed, 1 optional skip. See the
[diagnosis and owner actions](audit/PHASE_10_9_2_OCR_INVESTIGATION.md).
Phase 10.9.1 RAG remains verified; OCR and physical gates keep Phase 11 NO-GO.
Draft PR #10 remains unmerged; no release tag or next-phase work.

## Current milestone
Phase 6 — Voice Intelligence is complete for the owner-accepted practical configuration,
release v0.6.0, roadmap milestone 50%. Phase 5 dashboard/humanoid remains deferred with
existing work preserved. The Phase 10 implementation is stacked on Phase 9 draft PR #8,
which builds on drafts #7, #6 and #5. The implementation target is 88%.
Combined manual acceptance remains pending; none of the stacked PRs may merge yet.
The 50% milestone does not imply completion of deferred Phase 5.

## Phase 6 closeout — 2026-11-28
- Owner confirmed practical English, Hindi and Hinglish voice conversations, Small integration,
  voice-based system tools and a working current configuration. This is user-reported
  manual acceptance, not a claim that every scenario was individually tested.
- Recommended existing stack: Whisper Small multilingual, GPT-OSS 20B, Kokoro af_bella/en
  and hf_alpha/hi/hinglish, low reasoning and voice tools enabled. Preview remains optional.
- Active ignored configuration references `ggml-small.bin`; only voice-tools was aligned to 1.
  Credentials and unrelated configuration were preserved. Benchmark tooling now selects
  the configured model or Small instead of requiring Base. No download/install/model deletion.
- Owner's same 9.495 s Hindi clip: Base 141 MiB, total 0.905 s/internal 0.638 s, wrong English
  and lost question content; Small 465 MiB, total 3.268 s/internal 3.124 s, preserved Hindi
  and intent with phonetic spelling errors. This is one controlled clip, not a general accuracy score.
- Current Small smoke loaded the local model and returned nonempty English text from
  synthetic disposable audio in 0.616 s. Existing live Kokoro worker generated English/Hindi
  24 kHz audio with the same PID. The separate neural integration passed at closeout: 1 passed, 160 deselected.
- Full regression suite: 160 passed, one opt-in real-model test skipped by default; existing
  Starlette/httpx warning. Automated auth, permissions, traversal, approval expiry/replay,
  rejection, cancellation/recovery and persistent-memory tests remain passing. Individual
  new manual voice approval-accept/reject scenarios are not claimed as owner-verified.
- Initial standalone neural test encountered the running backend's per-model worker lock;
  no unrelated process was killed. Live-worker smoke verified reuse; after graceful project-backend
  stop, the isolated retry passed and the backend restarted healthy at API version 0.6.0.
- Owner reported approximately 1.14 GB of Anaconda package/index cache removed while
  mosaic-voice remained functional. afconvert was used instead of installing FFmpeg.
  No further cleanup occurred here; Base removal remains a separate explicit owner choice.
- API/package metadata is 0.6.0. Normal PR/merge/tag protections and learning-document
  verification apply. [VOICE_CLOSEOUT.md](VOICE_CLOSEOUT.md) records acceptance boundaries,
  commands, storage advice and the known Phase 12 backlog.

## Phase 12 voice optimization backlog — unresolved, not permanent fixes
- Static, repeated speech and echo-like artifacts occurred during overlapping generation/
  playback. Absent in a later tools-enabled test; cause unconfirmed. Tools-on is recommended.
- Auto-language detection and technical vocabulary remain imperfect; Hindi/Hinglish
  pronunciation and recognition need optimization; answers may be excessively long.
- Incorrect transcripts can cause incorrect/unsupported answers. Script checks do not verify meaning.
- End-to-end latency and sustained memory pressure need more testing; memory limits stay enabled.
- Cancellation needs clearer separation from unexpected errors in user-facing reporting.
- Earlier intermittent worker stop remains unconfirmed. No full-duplex, acoustic barge-in,
  echo cancellation or phoneme/viseme alignment is claimed.

## Learning documentation
All nine learning records plus Phase 1–4/6 guides are maintained in [learning](learning/README.md).
Historical Base failures, failed tunings and earlier test/benchmark results remain labeled
as history. The controlled Small selection, manual acceptance scope, cache cleanup and
engineering trade-offs are recorded for the post-development learning course.

## Phase 4 implementation status
- Added a standard-library SQLite database with transactional `user_version` migrations, foreign keys, a serialized connection, and restrictive file/directory permissions where supported.
- Replaced in-memory conversation storage with persistent ordered messages, model selection, reset, bounded listing, and deletion. Completed turns are written atomically only after successful synchronous or streaming inference.
- Added authenticated CRUD/search endpoints for notes; subject/topic learning records with status, progress, and revision dates; and explicit curated memories with enable/disable and bounded keyword retrieval.
- Retrieved memories are separate untrusted user-context data. Conversations are never automatically promoted to memories; memory API endpoints are authenticated.
- `MOSAIC_DB_PATH` can override the default OS application-data location outside the repository. Database files and sidecars are ignored by Git.

## Phase 4 verification history
- Existing Phase 1–3 behavior remains covered by regression tests.
- Phase 4 closeout tests: 53 passed, one Starlette/httpx deprecation warning.
- Tests cover repeatable migrations, restrictive permissions, conversation persistence across app recreation, ordering/model/reset/delete, notes CRUD/search and injection-safe queries, learning progress and cascade integrity, memory enable/edit/delete/context behavior, auth, and failed/aborted turn handling.
- Full suite, compile checks and `git diff --check` passed during closeout.
- User confirmed MacBook manual verification: bearer authentication works; unauthenticated personal APIs return 401; note creation returns 201; the original note retains its UUID, content and timestamps after a full backend restart.
- Conversation user/assistant ordering, curated memory, and learning topic status with 60% progress survived restart. A fresh conversation recalled a fictional verification value from saved memory without the value appearing in that conversation's user input. Subject/topic creation works and invalid subject IDs return 404.
- Closeout regression tests cover URL-log privacy, validation response privacy, safe learning-update errors, and conversation reset/queued-context synchronization. No real verification content or tokens were added to the repository.

## Known limitations
- SQLite has no application-level encryption at rest; protect the OS account and backups.
- Current migrations reach schema version 5. Future storage changes need numbered migrations.
- Keyword memory retrieval is intentionally simple; semantic retrieval belongs to Phase 7.
- There is no automatic personal-memory extraction, external vector server, UI, or cloud storage. Phase 7 adds separate document vectors inside SQLite.
- Use one backend worker; inference and conversation mutations use a process-local lock.
- A memory change affects subsequent retrieval; it cannot retract information already sent to an in-flight model request.

## Manual persistence check
Set `MOSAIC_DB_PATH` to a private local file in ignored `.env`, configure a strong `MOSAIC_API_TOKEN`, then start from `backend/` using:

```sh
.venv/bin/uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8000
```

Create a conversation or note through an authenticated API call, stop the backend, restart it with the same `.env`, and retrieve the same record. Use disposable test content; do not place credentials or sensitive personal information in test records.

## Active follow-up — playback buffering and identity (2026-11-28)

After Phase 6 was released, work continues separately on
`feature/voice-buffering-identity-guardrails`. Released milestone remains v0.6.0 / 50%;
Phase 7 implementation has not started and the deferred Phase 5 branch is preserved.
No existing release tag is rewritten and this follow-up is not approved for merge yet.
Implementation commit `361310c`; [draft PR #5](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/5)
contains the separate follow-up and manual verification checklist.

- Stable default; optional Fast first-sentence and Balanced bounded prebuffer modes.
  Tools-on always waits for completed orchestration. One output stream per turn, local
  playback lease, unique ordered IDs, duplicate/gap rejection and explicit metrics.
- Frozen identity/public creator profile, deterministic common multilingual identity
  responses, real selected-model attribution, shared context/output filtering, protected
  memory-write rejection and secret boundaries. No conversational/admin editing API.
- Current automated evidence: 249 passed, one opt-in test skipped in the ordinary suite;
  cached-neural integration separately passed (1 passed, 238 deselected). Compile and
  whitespace checks pass. Existing Starlette/httpx warning only. These counts supersede
  earlier follow-up development runs, not historical release verification.
- Silent warmed local-model samples produced first audio at 5.006 s Stable, 2.361 s Fast
  and 3.581 s Balanced; simulated playback at 5.006/2.361/4.943 s respectively. Inputs use
  the same synthetic request, but generated replies differ; these are not controlled
  speedups or physical latency measurements. Physical underruns/audible quality unmeasured.
- Static/echo/repetition root cause remains unconfirmed. Manual mode/language/cancellation/
  tool-approval/identity verification remains pending. Keep Stable and the PR draft until
  acceptance. Further acoustic/sustained optimization remains Phase 12 work.
- Existing unencrypted SQLite and keyword memory limits remain. Known-value/regex policy
  is defense in depth; arbitrary unknown secrets/private facts and all injection variants
  cannot be guaranteed detectable. No new downloads, dependency changes or actual `.env` edits.

References: [playback verification](VOICE_PLAYBACK.md), [identity threat model](IDENTITY_SECURITY.md),
[follow-up learning guide](learning/phases/POST_PHASE_06_GUARDRAILS.md).


## Phase 7 knowledge implementation — 2026-11-29, manual acceptance pending

- Safely fast-forwarded the existing Phase 7 branch to PR #5 `e35fd4c`; PR #5 remains
  draft/unmerged. Phase 7 will use a stacked draft PR against that follow-up branch.
- Added explicit authenticated PDF/TXT/Markdown/DOCX ingestion, bounded child parsing,
  page/heading provenance, hash duplicate detection, visible indexing states and optional
  existing local GLM-OCR for blank PDF pages. No automatic filesystem scan/default grant.
- Added 500/75 estimated-token chunking, verified Nomic/digest/prefix/dimension contracts,
  persistent compatible embedding reuse, schema 2 transactional pages/chunks/vectors/FTS,
  bounded exact cosine search, FTS5 and reciprocal-rank fusion with collection isolation,
  duplicate reduction, optional neighbors and evidence/prompt budgets.
- Added authenticated collection/document management, safe replacement/reindex/delete,
  CLI knowledge commands and explicit read-only RAG in ordinary/SSE/voice paths. Old
  history/memory is excluded from scoped RAG context; completed turns still persist once.
- Identity answers bypass retrieval; all model-driven ingestion/actions are blocked for
  RAG, in addition to existing ToolExecutor permissions and shared identity/disclosure guards.
  Sources/pages are server supplied; invalid labels are removed. Missing inline model
  citations get a visible provided-context warning, never invented successful attribution.
- Existing libraries were absent; added pypdf/NumPy/PDFium only (about 45.9 MB installed).
  Existing Nomic/GLM-OCR reused; no new model, frontend, actual env change or Phase 8 work.
- Six-document/six-query real fixture ranked expected source first in all three modes.
  Current samples and omitted-inline-citation/latency limitations are in the learning
  benchmark record; no general accuracy or physical voice claim. Automated checks and
  exact combined owner verification are recorded in KNOWLEDGE_ACCEPTANCE.md.
- Existing unencrypted SQLite, single-owner bearer access and keyword-only curated memory
  persist. Phase 7 is implemented for testing, not a completed 60% milestone. Latest
  released milestone is still v0.6.0 / 50%, Phase 5 deferred; no v0.7.0 tag or merge.

Details: [knowledge architecture/API](KNOWLEDGE.md), [combined acceptance](KNOWLEDGE_ACCEPTANCE.md),
[Phase 7 learning guide](learning/phases/PHASE_07_KNOWLEDGE.md).


### Phase 7 automated verification snapshot

Complete suite: **316 passed, 2 opt-in real-model tests skipped**, one existing Starlette/
httpx deprecation warning. Separately executed cached-neural integration passed (1 passed,
305 deselected at that run); separate real scanned-PDF/OCR/index integration passed
(1 passed, 64 deselected at that run). Backend/scripts compilation, neural-worker compile,
dependency consistency and git diff --check passed. Known configured-secret/token-pattern/
sensitive-artifact scan passed across 112 tracked/prospective files; actual .env remains
ignored. Documentation links, source symbols, all 20 guide subjects and no-overwrite demo
were verified. Counts are observations, not a coverage percentage or manual acceptance.


### Published Phase 7 draft evidence

Implementation commit `683f5a51b694a4c21976e7d676658ec46bf5c518` (`feat: add local knowledge
ingestion and hybrid RAG`) was pushed to `feature/phase-7-rag-knowledge-intelligence`.
[Draft PR #6](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/6)
is stacked against `feature/voice-buffering-identity-guardrails` (PR #5), not main. Both
PRs remain unmerged pending the combined manual checklist. After PR #5 passes/merges,
reconcile without destructive rewriting and retarget Phase 7 to main. No new milestone tag.


## Phase 8 implementation — 2026-11-29, acceptance pending

- Created `feature/phase-8-project-intelligence` from verified Phase 7 `3658def`. PR #5
  (`e35fd4c`) and #6 (`3658def`) remain draft/unmerged; no existing tag/main change.
- Schema 3 adds registry, source mappings, AST symbols/contains/import edges, project
  memories/tasks/milestones, GitHub cache and project-tagged conversation messages.
- Explicit narrow roots/device/inode/no-follow authorization; bounded code discovery,
  Python AST/fallback chunks, shared Phase 7 embedding/vector/FTS/RRF, atomic generations,
  unchanged-vector reuse and visible stale/failed/interrupted refresh state.
- Hidden registered tools mediate project reads. Model project turns are read-only and
  isolated from ordinary RAG, other projects and unrelated history. File/line/revision
  citations use actual indexed sources; recommendations remain unverified suggestions.
- Fixed Git read adapter uses sanitized bounded metadata/eligible-text snapshots; no
  original hooks/config/filter execution or runtime Git writes. Optional explicitly enabled
  GitHub GET provider has fixed host/resources, local-only token, cache/backoff and no writes.
- Owner records are explicit, with provenance, acyclic task dependencies and no inferred
  completion percentages. CLI selection is session-local. No background watcher/reminders.
- No new dependency/model/framework. Initial four-file real fixture indexed in 1.105 s,
  unchanged refresh 0.062 s/zero embeddings, changed refresh 0.423 s/two computed/seven
  reused. Three questions had top path 3/3 per retrieval mode. Tiny synthetic evidence only.
- Both existing real-model integration tests passed; physical voice/live GitHub and all
  combined owner checks remain pending. [Projects architecture](PROJECTS.md),
  [combined acceptance](PROJECTS_ACCEPTANCE.md), [learning guide](learning/phases/PHASE_08_PROJECT_INTELLIGENCE.md).
- Target implementation progress 70%; **released progress remains 50%, v0.6.0**. Phase 5
  remains deferred. Do not merge/tag accumulated milestones or begin Phase 9 prematurely.


### Phase 8 verification snapshot

Complete ordinary suite: **360 passed, two opt-in integrations skipped**, one pre-existing
Starlette/httpx deprecation warning. Both explicit existing-model integrations passed
in one selected run (2 passed, 357 deselected at that run). Compilation, neural-worker
compile, dependency consistency and git diff --check passed. Scan of 127 tracked/
prospective files found no known configured credential/token-pattern or sensitive-artifact
matches; actual .env is ignored. Local doc links, named source symbols, 20 guide subjects
and synthetic demo/no-overwrite behavior verified. No live GitHub/physical/manual owner
acceptance is inferred. Git snapshots/provider filters are bounded defense in depth.


### Published Phase 8 draft evidence

Implementation commit `af924ef82023ef83d6651e6b331aa678de049003` (`feat: add isolated read-only
project intelligence`) was pushed to `feature/phase-8-project-intelligence`.
[Draft PR #7](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/7)
is stacked against `feature/phase-7-rag-knowledge-intelligence` at `3658def`; that parent
remains on draft PR #6 above draft PR #5. All are unmerged pending combined owner acceptance.
No main/tag rewrite, v0.7.0/v0.8.0 tag or released-progress increase. Reconcile/retarget
safely only after the parent milestones are verified and merged.

## Phase 9 draft

Phase 9 branches from `62f8bc6` and adds schema 4, local MCP 2025-11-25 stdio, native tool groups, optional Music, exact approvals and a bounded content-free audit. Streamable HTTP and live Calendar, reminders and web search adapters are deferred. The implementation target is 80%. Released progress is v0.6.0 / 50%, with Phase 5 deferred and combined manual acceptance pending. [Plugin specification](PLUGIN_SPEC.md) and [combined checklist](PLUGINS_ACCEPTANCE.md).

Verification recorded 387 passing ordinary regressions and two passing opt-in existing-model integrations in a separate run. The normal run skipped those two integrations. Compilation, dependency consistency, whitespace, source/document links and known secret/artifact checks passed. Manual acoustic, personal Music and combined owner checks are pending.

Implementation commit `a34965b4b57e90a804ceeca217e74bffc02883bd` was published on
`feature/phase-9-plugins-mcp`. [Draft PR #8](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/8)
targets Phase 8 at `62f8bc6`. Drafts #5–#8 await the combined manual checklist.


## Phase 10 automation implementation — owner acceptance pending

- Started from verified Phase 9 `adca014`. SQLite schema 5 adds durable enablement,
  exact revision grants, schedule cursors, run and approval status, and a private inbox.
- Standard-library timezone handling, bounded polling and execution, and a kernel
  lock in a private companion file support due dispatch and takeover without duplicate
  slots. Interrupted operations are classified conservatively. External outcomes are
  never automatically retried, and the backend cannot run while the Mac is off.
- Added disabled-by-default templates, private inbox/CLI, and deterministic text/voice
  daily reminder proposals with separate owner confirmation and enablement. Project
  reads are scoped. MCP and Music keep their fresh once-per-run approval paths.
- No new dependencies or models. No startup service installed. Desktop delivery is
  deferred and the local inbox remains available.
- [Architecture and API](AUTOMATION.md), [combined manual acceptance](AUTOMATION_ACCEPTANCE.md),
  and [Phase 10 learning guide](learning/phases/PHASE_10_AUTOMATION.md).
- The loopback Uvicorn smoke test exercised authenticated creation, enablement,
  execution and inbox delivery with a disposable environment file. Both existing
  cached real-model integrations passed separately from the ordinary suite.
- A disposable simulated-time batch completed 24/24 workflows in 49.44 ms.
  One real idle reminder started 4.26 ms after its due time. Measurement details
  and the initial fixed-wait result are in [benchmark history](learning/BENCHMARK_HISTORY.md).
- Normal regression tests cover duplicate prevention, pause/resume, exact revisions,
  daylight saving transitions, project isolation, retention, real local MCP approval,
  permission changes and unknown external outcomes. Documentation includes a
  20-topic learning guide and updates to all nine permanent learning records.

Phase 10 verification passed with 421 normal tests and the two opt-in integrations
run separately. The normal run skips those two and reports the existing
Starlette/httpx warning. Backend, tests, scripts and isolated neural-worker
compilation, dependency consistency and whitespace checks passed. The staged-file
credential and artifact scan covered 155 paths. No manual acceptance is claimed.

The implementation commit `06b8e0b` is published on `feature/phase-10-automation`.
[Draft PR #9](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/9)
targets `feature/phase-9-plugins-mcp`. The latest released milestone is v0.6.0 / 50%.
Phase 5 remains deferred.

## Pre-Phase-11 system audit

The audit branch starts at verified Phase 10 `d5315ae`. Five High boundary issues
were addressed and retested with disposable fixtures. The readiness verdict is
NO-GO pending combined owner acceptance and the documented deployment evidence.
Latest released milestone remains v0.6.0 / 50%.
See [audit summary](audit/AUDIT_SUMMARY.md) and [manual acceptance](audit/MANUAL_ACCEPTANCE.md).

## Phase 10.5 audit closure

AUD-10 is fixed with exclusive persistent backend ownership before SQLite opens.
Guest chat is separate, stateless and disabled by default. Audit follow-up closes
approval decision and dispatch races and exposes a verified app launch submission
even if the model continuation fails. Runtime signature, advisory and dependency
evidence are recorded with the owner acceptance steps. Phase 11 remains NO-GO
pending owner verification. The implementation target is 88%, and the released
milestone is v0.6.0 / 50%. See [Phase 10.5](audit/PHASE_10_5_CLOSURE.md).
# Phase 10.7 remediation in progress

Package A has deterministic fixes for repeated approval after denial, keyword
retrieval while inference is busy, and interrupted stream cleanup. Focused
regression: 169 passed, 1 opt-in skip; compilation and diff check passed.
The old disposable backend has not been restarted into this code. The original
stale CLI cause remains unconfirmed. Packages B-E, live rechecks, owner audio
acceptance and Phase 11 gates remain open. See
[Phase 10.7 report](audit/PHASE_10_7_REMEDIATION_REPORT.md).

Packages A-E now have separate commits and the full deterministic suite passes
465 tests with two opt-in skips. Both cached-model integrations pass. Code
changes implement safe stream closure, keyword-lock independence, terminal
approval denial, Markdown speech normalization, PCM validation, combined
identity answers, citation normalization and requested-length guidance.
Whisper Small still misrecognizes the short synthetic Hinglish sample, and
physical Hindi static, latency, cancellation status and live new-code checks
remain open. The latest released milestone remains v0.6.0 / 50%, and the
implemented roadmap remains 88%; Phase 11 is NO-GO.
# Phase 10.8 verification — owner acceptance still pending

The owner restarted the disposable backend; PID 30143 and revision provenance
for `64275f5` were verified. Strict live results remain 55 PASS, 0 FAIL,
5 REVIEW, 1 SKIP; focused regression passed 285 tests with one opt-in skip.
Recovery, exact-table online backup restoration, guest privacy, live denial,
Markdown speech and keyword retrieval under contention passed. Physical
voice, Hindi/Hinglish recognition, consent and remaining acceptance categories
keep Phase 11 NO-GO. No application code, release tag or roadmap percentage
changed. See [Phase 10.8](audit/PHASE_10_8_LIVE_VERIFICATION.md).
# UAT-10 microphone native freeze — implemented, owner acceptance pending

After `b57c158`, a native sample confirmed a persistent PortAudio/CoreAudio
microphone stopping stall. Capture now runs in a fresh supervised subprocess,
with bounded cancellation/shutdown and reaping before success. The full suite
passes 484 tests with two opt-in skips. Physical microphone recovery remains
unverified. Owner-reported English/Hindi samples were clear, but are individual
observations. Existing backends were not restarted and roadmap percentages
remain unchanged. See [capture recovery](VOICE_CAPTURE_RECOVERY.md).
Phase 11 remains NO-GO.

## Phase 10.9 voice and tool reliability — unreleased

Starting from `b62578b`, recorded owner listening recovery, repeated captures,
speech Ctrl+C, individual English/Hindi success, auto switching and direct
approved Music pause/resume. Endpoint-shutdown cancellation is still pending.
Music's model-schema visibility mismatch is corrected with explicit approved
play/pause/status; toggle remains direct-only. Terminal categorized failures,
truthful compound outcomes, retained receipts, non-speech tags, single-line
paste, response vocabulary and timing clocks have focused coverage.
Full suite: 526 passed, 2 optional skips; both cached integrations passed
separately. Controlled software benchmarks and limits are in
[the report](audit/PHASE_10_9_RELIABILITY_REPORT.md). Physical voice Music,
background interference (UAT-14), broader recognition and native playback
recovery remain pending/open. Neither running backend was restarted.
Implemented roadmap stays 88%, released v0.6.0 / 50%. Phase 11 remains NO-GO.

## Phase 10.9.1 RAG compatibility

Source fixes now read architecture-specific /api/show context metadata, preserve
project HTTP status, expose embedding compatibility separately from source
freshness and provide allowlisted actionable CLI/runner categories. RAG stays
bounded to 8192 with a 6000 estimated prompt / 2048 output budget. Full suite
passed 540 tests with two optional skips. No new-code live result is claimed
until the owner supervises port 8001 restart. Existing modified generated reports
(51 PASS, 9 REVIEW) remain untouched. Owner's successful vector/document migration
evidence is recorded without rewriting indexing. See [the targeted report](audit/PHASE_10_9_1_RAG_REMEDIATION.md)
for exact restart, distinct runner output and research.pdf page-1 citation check.
Phase 11 remains NO-GO; all physical owner gates remain in force.

Cached Phase 10.9.1 integrations returned one pass (Kokoro) and one failure
(OCR HTTP 504 knowledge_model_timeout). The first reported restart still
served old PID 61360 without compatibility fields; new-code live verification
requires the requested second supervised restart. Neither gate is treated as
a pass. See the targeted report for provenance and exact remaining checks.

## Phase 10.9.1 targeted live verification completed

New disposable PID 78419 has verified source/startup/DB provenance for `3a6852c`
and exposes embedding_compatibility. Twelve targeted checks passed: both scoped
project semantic/hybrid paths, compatibility, original research.pdf page-1
evidence and correct cited ordinary/streamed RAG answers below 23 percent.
Read-only index/source table snapshots matched before/after. No index mutation,
broad runner repetition or production-service change occurred. Old modified
live_acceptance reports stay preserved as historical evidence. See
[the current report](audit/PHASE_10_9_1_RAG_REMEDIATION.md) for OCR investigation and timing limits.
Physical release gates remain open; Phase 11 remains NO-GO.

Separate OCR diagnostic remains FAIL: tags/show succeed, OCR chat fails after
28.178 s with knowledge_model_unavailable (503 mapping). Prior timeout 504 is
also retained. Exact upstream cause remains unconfirmed; see the targeted report.
No full release or physical acceptance is implied by the twelve live RAG passes.

## I01 integration foundation (2026-12-05)

Isolated branch `integration/mosaic-desktop-mvp` combines backend e5b71a7 with approved frontend 6e2db1e in `frontend/particle-preview`. A constrained same-origin adapter connects only health, authentication evidence, Ollama discovery and resources; other workspaces remain previews. See [I01 integration record](integration/I01_FOUNDATION.md). PR #10/#11 remain drafts; Phase 11 remains NO-GO. No merge or release tag.

## I02 private text chat integration (2026-12-05)

Conversation CRUD/model/context and ordered SSE text streaming are connected behind a separate expiring local owner grant. Global composer supports cancellation and preserves drafts on failure; explicit demo stays isolated. Optional text_only guard in contract 1.0.2 excludes tools, memory and proposals and requires resource admission. See [I02 verification and owner instructions](integration/I02_CHAT.md). Real-model supervised acceptance remains pending; no main merge/tag, PR #10/#11 draft and Phase 11 NO-GO.

## I02 empty assistant response — deterministic fix, owner retest open

The owner reports a successful unlock and submission followed by an empty assistant answer and idle UI. Earlier calibration reached its 128-token cap with no first visible content timestamp. Source inspection shows the isolated Qwen3 request omitted Ollama `think`, forwarded only `message.content`, and persisted a blank assistant turn on `done`. Thinking exhaustion is the leading source-supported explanation; hidden-reasoning length was not recorded in that owner run. The isolated profile now sends `think: false` on Ollama 0.24.0, whose installed qwen3:1.7b metadata advertises thinking. Backend and frontend reject empty completion, keep user input and restore authoritative history. No owner inference was initiated for this fix. Separate owner frontend acceptance remains open; I03, merge and milestone tag remain blocked.

## I02 resource admission reliability — diagnostic code verified; owner calibration open

The owner reported 8.22 GiB terminal available memory and a later 7.22 GiB frontend reading around a 7.50 GiB cold threshold. The samples were taken at different times; no paired historical admission record exists, so the 1.00 GiB change has no established process cause. Contract 1.0.3 now exposes versioned, sanitized admission decisions and fresh selected-model assessments. The frontend shows required/available/shortfall values, preserves drafts and refreshes without inference. The provisional 3072 MiB model estimate, 512 MiB request allowance and 4096 MiB reserve remain in force. See [measurement and calibration procedure](integration/I02_RESOURCE_RELIABILITY.md).

## I02 resource calibration campaign — owner trials pending

The owner reported a contract 1.0.3 cold admission at 7.13 GiB available against 7.50 GiB required. A new one-minute read-only preflight reached 7.242 GiB minimum, normal pressure and zero additional swapouts/pageouts, so inference remained blocked. Isolated owner commands can compare 2048 and 4096 context with bounded synthetic prompts; no model was loaded or queried. The 3072 MiB estimate, 512 MiB request allowance and 4096 MiB protected reserve are unchanged. Synthetic frontend measurements do not establish host RAM savings. See [the campaign](integration/I02_CALIBRATION_CAMPAIGN.md).

## I03 voice preparation — fixtures only

An isolated branch adds typed frontend voice ports, a one-utterance lifecycle, avatar/orb state mapping, cancellation and bounded-input fixtures. No device, live backend voice or production UI wiring was enabled. I02 real chat acceptance and owner physical/security checks remain blockers. See [I03 preparation](integration/I03_VOICE_PREPARATION.md).

## I03 frontend voice integration — fixture only

**Current verification:** isolated `feature/i03-voice-fixtures` has a labeled synthetic push-to-talk panel, permission/listening/transcription/thinking/synthesis/playback/cancel/resource/disconnect states and shared avatar/orb mapping. Speaking begins only after a simulated playback-start event. Frontend 34/34 integration tests, typecheck, build and local browser flow passed. No live microphone, model, backend voice call or sound was used. I02 and physical I03 acceptance remain open; no merge or tag. See [preparation record](integration/I03_VOICE_PREPARATION.md).

## Native I02 closure and I03 owner-controlled voice preparation (2026-12-07)

**Owner-reported:** In the disposable native application, actual `qwen3:1.7b` returned visible `I02 OK`, progressively displayed text, returned to Ready and reopened the completed conversation from history. The owner confirmed both remaining checks. The bounded I02 native chat gate is closed by owner testimony and prior deterministic transport tests; no production event trace or latency measurement was independently captured. **Current verification:** The isolated native branch now has an explicit `--voice` debug mode using the existing local Whisper Small file and macOS TTS, a 30-second bounded WAV capture, same-origin authenticated voice proxy, existing I02 chat admission, and playback-gated avatar/orb Speaking. Default native real-chat and fixture modes remain unchanged. Frontend, backend and Rust checks are recorded in [I03 voice preparation](integration/I03_VOICE_PREPARATION.md). No microphone, inference or playback was triggered by the agent. Physical English voice, audible timing, sustained cancellation, native minimize and packaging remain open; no main merge or tag.

## I03 physical voice follow-up — playback open

**Owner-reported:** Microphone capture, local transcription, Qwen3 1.7B generation, admission and visible Voice workspace response succeeded, but no audible speech occurred; UI showed `Ready · Stopped`. This does not establish whether synthesis returned WAV or whether WebView playback started. In source, `Stopped` is the cancelled `VoiceSession` phase, but the previous build did not record the cancellation origin. **Current fix:** the native voice path now records content-free synthesis and playback stages, validates WAV size/rate/duration/amplitude, distinguishes `NotAllowedError`, unsupported/decoding failure and cancellation, and offers owner-clicked Test speaker, Speak response and Replay response. Existing CSP permits `blob:` media; installed Wry defaults autoplay on, so an expired user activation is not established and appears less likely from source alone. No physical audio or inference was triggered by the agent for this fix. I03 audible acceptance remains open. See [I03 follow-up](integration/I03_VOICE_PREPARATION.md).

## I04 Capture integration preparation — fixture only

**Source-verified:** Capture controls exist on local `CaptureSession`/CLI, not HTTP. The authenticated API already has formatting, approved import, notes revision and export operations. **Implementation:** isolated branch `feature/i04-capture-fixtures` adds typed projections, an in-memory synthetic session and route-accurate [matrix](integration/I04_CAPTURE_MATRIX.md). No microphone, backend call, model load or owner-data mutation. I02/I03 acceptance remains open; no merge or tag.

## I05 productivity integration — fixture-first, private acceptance open

**Implementation:** isolated `feature/i05-productivity-fixtures` adds default empty synthetic Notes/Tasks/Memory/Knowledge UI, typed manual operations, and an enumerated same-origin server transport behind a separate 15-minute private-data unlock. The server retains the backend bearer token; no model, reminder approval or owner record was used in tests. Source-derived [capability matrix](integration/I05_PRODUCTIVITY_MATRIX.md) identifies unsupported and admission-gated operations. Private-data/security acceptance remains open; no main merge or tag.

## Personal alpha integration candidate — owner acceptance pending

`integration/mosaic-personal-alpha` starts at `6e1d55c` and incrementally incorporates the I02 calibration campaign, reviewed UI polish, I03 Voice fixture, I04 Capture adapter and I05 Productivity. One dashboard Voice fixture session controls fixture presence; the existing single halo and face/orb renderer remain shared across workspaces. The [candidate record](integration/PERSONAL_ALPHA_CANDIDATE.md) lists exact source/target commits and synthetic verification. The [owner checklist](integration/PERSONAL_ALPHA_ACCEPTANCE.md) leaves real-model, private-data, native and physical gates open. No main merge, milestone tag or production acceptance is claimed.

## I11 personal alpha native WebView feasibility — isolated spike

**Current verification:** `feature/personal-alpha-native-shell` begins at personal alpha `5963925`. The owner-installed Rust/Apple Silicon target and macOS SDK were verified. A Tauri 2 debug window loaded the unchanged dynamic Next frontend from fixed disposable `127.0.0.1:3162`, with no native capability grant or backend/model/device access. Actual native window captures showed full face, rose orb, halo and a compact resized view; the capture interface did not export PNG artifacts. Exact-origin navigation has a focused Rust unit test. Matched one-run frame probes found Chrome about 55 FPS settled and WebKit about 43–46 FPS settled; minimized WebKit CPU remained high in short samples. See [spike evidence](spikes/I11_PERSONAL_ALPHA_NATIVE.md). Production native, security, resource, chat and physical acceptance remain open; no main merge or release tag.


## N00 audit — 2026-12-15

N00 audit at a32281e is documented in [the Notes and Speech report](audit/N00_NOTES_SPEECH_ARCHITECTURE.md). Source review identifies disconnected durable Capture, memory-only browser dictation and discarded segment metadata. Proposed N01 awaits owner approval; no application changes/tests, physical trials, budget changes or release-gate closures.


## N01 recovery-first increment — 2026-12-15

[Implementation and acceptance boundary](integration/N01_CAPTURE_NOTES.md): native Notes can review explicitly staged durable Capture journals and approve idempotent canonical Library imports without inference. Raw checkpoints/available timing/epochs and deterministic NotesBundle views are preserved; existing edit/history/search/export are reused. Live recording remains blocked on shared microphone ownership and an authenticated lifecycle bridge. No physical acceptance, device use, model/budget change, merge or tag.

Verification: baseline 81 backend/135 frontend; focused N01 regression selection 143 backend/137 frontend and 7 Rust passed. TypeScript/Next production build passed. Synthetic restart is not physical native acceptance. Regenerated additive contract stays in the compatible 1.0.3 family; reviewed draft PRs #5–#11 remain open. No owner data or devices accessed.


## N01B live Capture — physical gate open

[Ownership, implementation and owner procedure](integration/N01B_LIVE_CAPTURE.md): durable kernel-locked ownership now precedes browser and supervised Python input. Native Notes has live Capture controls, sequenced durable checkpoints and verified finalized review/import. Pause retains ownership; uncertain cleanup blocks acquisition. The existing explicit desktop voice profile opts in; generic settings remain disabled. Browser cleanup acknowledgment loss and physical five-minute/restart/permission checks remain open. No inference, device, native launch, model/budget change, merge or tag was performed during development.

N01B verification: baseline 69 backend/137 frontend; focused final backend/native-service selection 197 passed (one existing Starlette/httpx deprecation warning), frontend 142 passed, Rust 7 passed. TypeScript, Next production build, offline native build and contract reproducibility passed. Follow-up provider-metadata/privacy edits passed the affected recovery/live/ownership/contract checks. These are synthetic checks; no physical recording/owner data/inference/native launch was performed.


## Independent product controls — 2026-12-16

[Implemented paths and acceptance boundaries](integration/INDEPENDENT_PRODUCT_CONTROLS.md): desktop-inserted text can enter durable Notes review/import without a recorder or LLM; typed named actions and focused-app key bindings persist in canonical schema-7 SQLite; fixed display-only caffeinate has approved Start, owned Status/Stop and duplicate prevention. Verified ended-track cleanup acknowledgments can be retried without overriding another lease. Base 1c7d73b and N01B are preserved; N01 physical recording/review/save/restart acceptance remains open and Hey MOSAIC deferred. No owner data, native launch, real power process, device or inference was accessed/executed during implementation.

Verification: baseline 26 focused backend tests; final broad selection 229 backend/native-service tests, 146 frontend tests and seven Rust tests passed. TypeScript/Next production build, offline native build and additive contract reproducibility passed (117 paths/154 operations, family 1.0.3). Follow-up schema/provenance and shortcut approval checks passed their affected selection. One existing Starlette/httpx warning remains. No physical acceptance or owner migration was executed; the pre-launch snapshot policy is retained for the prepared schema-7 upgrade.

### Personal startup recovery after bb7f3e8
Owner reported an invisible window and denied navigation. The bundled page previously fell outside the personal navigation rule. The new visible, one-use bootstrap finishes before the private cookie and loopback navigation. The dashboard opens first. Native startup and physical N01 verification remain separate.

### Desktop actions after 2827a99
Personal Settings now manages reviewed application eligibility. Launch approval is still per request. Schema 8 adds optional shortcut phrases to the same backed-up database. The shared desktop productivity grant survives component unmount. Native Notes exposes Markdown text because the WebView denies downloads. No physical launch of a target app or timed display assertion was tested.

### Agenda and study workflow after 35d4149
The personal profile enables only approved, one-time task inbox reminders. Generic automations remain gated. Tasks, the bell and Agenda use the same database. Learning uses existing subjects, topics and note links. No background delivery while the app is closed, external calendar sync or native notification claim.

### Local wake experiment and durable Capture
The earlier deferred detector is reopened by owner request. Two explicitly recorded and phrase-checked examples are held only in the current session. A local acoustic prefix filter gates Whisper. Synthetic tones verify filter dispatch only. Recognition accuracy, false positives, physical playback and recording through restart remain unverified. Personal Capture now opens the existing live recorder with a selectable 5–30 minute limit and source-linked review.

### Personal alpha · Library
The private Library now uses explicit, bounded single-file uploads to the existing Knowledge service. Collection creation, optional PDF OCR, and source-linked keyword, semantic and hybrid retrieval are connected. Synthetic transport and extraction checks passed. Local embedding and OCR availability still govern indexing. No personal document was accessed.

### Late wake cancellation
Stop invalidates the in-flight follow-up transcription. The synthetic late-result check confirmed no command was dispatched. Physical wake accuracy is open.

### Native integration controls
Music can request a named local playlist, a single matching track by artist or album, and bounded Music volume. Reviewed native plugin toggles reuse the existing grants and plugin manager. The system plugin owns clock access. Run history, content-free tool events and explicitly requested project status use the existing authorization checks. No new filesystem roots, execution providers or catalog credentials were granted. Music device verification is open.

### Wake enrollment feedback

The owner reported a generic detector error on 1371073. A read-only status check showed wake_repeat_phrase with zero enrolled examples and no outstanding microphone lease. The old diagnostic grouped phrase mismatches and sample-duration failures. The verifier now accepts a small set of whole-phrase transcription variants and the UI explains the specific failure. The owner's next physical recording is unverified.
