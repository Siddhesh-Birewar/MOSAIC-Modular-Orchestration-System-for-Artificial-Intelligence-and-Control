# Independent product controls — implementation and open physical gates

[Text service](../../../backend/app/personal/text_notes.py), [source pipeline](../../../backend/app/capture_processing.py), [shortcut store](../../../backend/app/personal/shortcuts.py), [power owner](../../../backend/app/display_awake.py), [tests](../../../backend/tests/test_product_actions.py), [procedure](../../integration/INDEPENDENT_PRODUCT_CONTROLS.md).

## 1. Problem

Useful text/manual actions must proceed while real recording acceptance stays open.

## 2. Need

Preserve source material, require honest save receipts, and keep tool authority explicit.

## 3. Prerequisites

Baseline 1c7d73b and existing private grants, ToolExecutor, SQLite and NotesBundle.

## 4. Technologies

Existing Pydantic/FastAPI, SQLite, React and asyncio; no packages or models installed.

## 5. Selection rationale

Reuse the existing Notes pipeline and action approval transport rather than new recorders/databases/shells.

## 6. Alternatives and trade-offs

Desktop text insertion avoids a provider API but cannot prove source audio accuracy or make Wispr offline. In-app keybindings avoid changing global native controls.

## 7. Architecture/data flow

Exact inserted text → immutable source row → NotesBundle → explicit CaptureImport → Library/readback. Shortcut definition → ToolExecutor → current permission/fresh approval → receipt.

## 8. Algorithms/mathematics

SHA-256 binds raw text; request IDs make repeat staging idempotent; shortcut revisions invalidate stale decisions; a lock serializes owned power starts.

## 9. Chronology

Baseline tests; source/shortcut tables; reviewed text UI; typed actions/power controls; cleanup retry; regression/build checks; documentation. Failed fixtures are recorded separately.

## 10. Important code

TextNotes.create/review/save; NotesBundle.from_source; Shortcuts.save/get; DisplayAwake.start/stop; shortcutMatches; retryVerifiedMicrophoneCleanup.

## 11. Communication

Enumerated same-origin productivity operations for records/status, existing scoped desktop action decisions for execution. No generic forwarding.

## 12. Commands

Owner procedure lists the exact separately approved launch and deterministic phrases. No command was run against an owner record, Wispr process or real caffeinate.

## 13. Errors/root causes

Fixed an exception-shadowing branch and synthetic old-schema fixture; failed readback never emits saved status. Stale shortcut decisions cannot execute a changed definition.

## 14. Performance experiments

No physical WER/latency/RAM/power measurement. Critical-pressure fixtures verify saves do not require LLM admission.

## 15. Security

No credentials/approvals persisted in shortcuts, arbitrary shell/flags/PIDs, external API upload or force-clear of active microphones.

## 16. Testing

Synthetic restart/migration/search/export, permission/ticket/revision, fake owned process and client source-readback tests. Real insertion/hotkeys/screen effects remain open.

## 17. Git milestones

1c7d73b remains preserved as the N01B baseline; implementation is a later feature-branch checkpoint, with no main merge or release tag.

## 18. Limitations

Custom keys are focused-app Control+Option+letter only. No global key manager, Wispr audio ownership or forceful microphone recovery. Subject notes and document retrieval were added in the follow-up below.

## 19. Rebuild exercise

Use disposable fixtures to preserve mixed-language inserted text, reject a stale shortcut approval, cancel fake power spawn and replay only an ended-track acknowledgment.

## 20. Educational content

Explain why an action definition is not authorization and why a process receipt is not physical screen verification, using synthetic examples.

## Personal alpha recovery

- **Observed failure and repair.** The owner reported a navigation denial despite a responding local server. In 2827a99 [desktop_navigation](../../../src-tauri/src/main.rs) permits the exact bundled startup document once. The WebView waits for its load, installs the scoped cookie and opens the local dashboard. [control](../../../src-tauri/src/assistant.rs) moves one view between hosts. This keeps conversation state together.
- **Actions.** 35d4149 [route_intent](../../../backend/app/desktop_actions.py) and 638e068 [task_command](../../../backend/app/personal/commands.py) recognize bounded phrases before model dispatch. A match identifies a request. Existing approvals still decide whether it can run. [StudyAgenda](../../../frontend/particle-preview/components/study-agenda.tsx) reads saved study and task data.
- **Voice and Notes.** 1c787f8 [PhraseMatcher](../../../frontend/particle-preview/lib/voice/phrase-match.ts) compares temporary examples with the input prefix before transcription. [WakeSession](../../../frontend/particle-preview/lib/voice/wake.ts) checks cancellation again after the follow-up in 9ef28a1. [CaptureWorkspace](../../../frontend/particle-preview/components/capture-recovery.tsx) uses the shared ownership path. Real recognition, transcription, saving and restart still need the owner.
- **Local services.** 9ab40ef [upload](../../../frontend/particle-preview/lib/productivity/transport.ts) accepts a selected file with a collection ID. Keyword retrieval avoids model work. Semantic retrieval needs embeddings. 6ab53bc [MusicControl](../../../backend/app/plugins/tools.py) validates actions and [ConnectedCollection](../../../frontend/particle-preview/components/connected-collection.tsx) exposes built-in access and history without executable registration.
- **Evidence and exercise.** The [startup check](../../PROJECT_STATE.md#personal-alpha-startup-check) records the one approved launch and failed first metadata query. Reproduce cancellation with the synthetic [wake test](../../../frontend/particle-preview/tests/wake-voice.test.mjs) and compare an approved and rejected plugin change in the [transport test](../../../frontend/particle-preview/tests/productivity-transport.test.mjs). Neither requires a device. From `frontend/particle-preview` run `node --experimental-strip-types --test tests/wake-voice.test.mjs tests/productivity-transport.test.mjs`.


## PA-REPAIR-01

- The baseline was 633f810. Owner reports establish the symptoms. [route_intent](../../../backend/app/desktop_actions.py) and [SetVolumeTool](../../../backend/app/tools/builtin/system.py) use bounded inputs and preserve fresh approvals.
- [useVoiceLive](../../../frontend/particle-preview/components/voice/use-voice-live.ts) stops playback and cancels scheduled listening. [VoiceSession](../../../frontend/particle-preview/lib/voice/session.ts) intercepts exact stop phrases during live recording. Whisper accepts a language and a short vocabulary prompt. Recognition quality still needs physical verification.
- The first regression run found a cancelled utterance left the phase at Transcribing. Two power assertions depended on old wording. The transition and assertions were corrected. Use the [owner procedure](../../integration/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01-owner-verification) for device checks. No physical timing or accuracy measurements were taken.


## Dedicated Shortcuts

- [ShortcutsWorkspace](../../../frontend/particle-preview/components/shortcuts-workspace.tsx) separates recording and testing from execution. [keyboardBinding](../../../frontend/particle-preview/lib/shortcut-binding.ts) uses the physical key code so the Option-modified character does not change the binding.
- [Shortcuts](../../../backend/app/personal/shortcuts.py) stores descriptions and the latest 100 terminal receipts in the personal database. Schema 9 adds a blank description to earlier records. Ordinary keystrokes are not stored. The activity list shows the most recent 25 receipts. [Tool execution](../../../backend/app/api/desktop_actions.py) continues to require the registered permissions and preserves the actual result category.
- The first regression run exposed stale schema fixtures and a React event composition type mismatch. Corrected fixtures cover a schema 8 upgrade, storage across restart and model-free execution. No physical latency or recognition accuracy measurement was made. Rebuild the synthetic keyboard test with KeyC, a changed character, and rejected Shift and Command modifiers. [Owner acceptance](../../integration/INDEPENDENT_PRODUCT_CONTROLS.md#dedicated-shortcuts-owner-check).


## PA-REPAIR-02

- The owner confirmed the baseline Shortcuts and device checks. [model_decision](../../../backend/app/resources.py) computes cold and warm admission from fresh telemetry. The sample totals were 24.00 GiB total and 10.33 GiB available, without residents. No inference, worker calibration or budget optimization was measured.
- [set_conversation_model](../../../backend/app/api/intelligence.py) stores selection before any model request. [canonical_alias](../../../backend/app/personal/command_aliases.py) maps whole commands and [clarify_voice_command](../../../backend/app/personal/command_aliases.py) requires a restated exact instruction for the reported recognition confusion.
- [desktop_permissions](../../../scripts/native/personal_permissions.py) reads legacy approvals as Ask and requires explicit choices for direct personal commands. [ToolExecutor](../../../backend/app/tools/executor.py) applies those choices only for the personal desktop command context. Other entry points retain approval requirements.
- [WakeSession](../../../frontend/particle-preview/lib/voice/wake.ts) preserves a second utterance and uses the selected input language for it. [repeats_sentence](../../../backend/app/models/repetition.py) rejects a sustained plain response loop before final persistence. The causes of the earlier Hindi output and wake recognition accuracy remain unverified.
- Knowledge and model recovery have separate ownership boundaries. Rebuild the offline model selection and synthetic permissions tests to see which actions can still work when Ollama is unavailable. Use the [owner checks](../../integration/INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-02-owner-checks) for physical evidence.


## Persistent native wake

- [NativeWake](../../../backend/app/voice/native_wake.py) supervises app-bound recording and brokers a one-shot command after reaping the device worker. [WakeProfile](../../../backend/app/voice/wake_profile.py) records owner-approved acoustic features and preferences. The worker emits bounded PCM blocks, which the service uses transiently. Whisper runs only on matched candidates, commanded follow-ups and explicit enrollment or testing.
- The app uses the existing durable lease for wake, Capture and browser audio. [Wake control](../../../frontend/particle-preview/lib/voice/native-wake.ts) uses same-origin authorized transport. The native shell receives a content-free activation signal and can bring the orb forward from a minimized window. No login service was installed.
- Existing acoustic matching uses Hann windows, spectral band features and bounded dynamic time warping. Apple [Sound Analysis](https://developer.apple.com/documentation/SoundAnalysis) supports a custom Core ML classifier after training. [openWakeWord](https://github.com/dscripka/openWakeWord) supports custom classifiers and optional voice verification. A reviewed custom model, runtime compatibility, and independent validation of redistribution terms are prerequisites for switching. This checkpoint adds no dependency or model download.
- Synthetic one-second tone checks measured 0.65 ms median and 0.69 ms p95 across 100 runs. RSS increased 0.19 MiB after imports and warmup. The quiet array calculation took 2.27 µs per block. These readings exclude the input worker, IPC, Whisper, and speaker. There were no physical accuracy, battery, or latency measurements. The first frontend check exposed two stale session references, which were removed. The restart fixture initially used a profile where the API accepts preferences. The fixture now exercises the same payload as the API. [Acceptance procedure](../../integration/INDEPENDENT_PRODUCT_CONTROLS.md#persistent-wake-owner-check).


## Wake command routing and idle capture

- The owner-reported RAM regression traced to an unmatched “What is the RAM status?” transcript. [canonical_alias](../../../backend/app/personal/command_aliases.py) recognizes it as available memory. [submit](../../../backend/app/api/desktop_actions.py) returns a bounded diagnostic for wake requests through the same authorization and tool execution path as other sources. Unmatched wake commands get a local clarification. Diagnostics live in memory for one minute and are not added to logs or storage.
- [native_capture](../../../backend/app/voice/continuous.py) reads 1,600 samples per passive worker call, replacing five 320-sample reads. The detector still sees 100 ms blocks. [record](../../../scripts/audio_capture_worker.py) loads the native audio driver directly for wake capture. Other capture modes retain their previous block size. The idle detector does not run continuous Whisper or Ollama.
- The pre-repair running build was armed throughout a 12-second read-only sample. Capture used 0.77% of one core and 50.1 MiB RSS. Backend used 0.56% and 90.6 MiB RSS. In a separate 10-second disabled sample there was no capture worker. The backend used 0.66% and 95.5 MiB RSS. These were observational samples under differing workloads. RSS is per process, so it is unsuitable for a summed unified-memory total. Energy and post-change savings were not measured. The system power utility requires administrator authority.
- Compare the wake fixtures against the physical checklist. Use the [wake owner check](../../integration/INDEPENDENT_PRODUCT_CONTROLS.md#wake-routing-and-efficiency-owner-check) for matched measurements, device privacy and recognition evidence.


## Master microphone shutdown

- On base `9bd6da6`, ordinary Stop ended one turn and wake could continue. The [session matcher](../../../frontend/particle-preview/lib/voice/session.ts) recognizes complete shutdown commands before inference. The [wake supervisor](../../../backend/app/voice/native_wake.py) makes these commands claimable even while the UI is waiting for a tool approval.
- The WebView invalidates late acquisitions and stops owned tracks first. The backend persists master-off, cancels the native detector and active Capture, preserves journaled transcript checkpoints, and checks the durable lease. This is stronger than updating a UI state or overriding another lease. The private service grant still applies.
- Rebuild the scenario with a delayed `getUserMedia` fixture and an existing lease. Assert the track ends before release, unconfirmed release stays visible, and a restarted service still rejects capture before profile restore. Compare the [native fixtures](../../../backend/tests/test_native_wake.py) and [browser fixtures](../../../frontend/particle-preview/tests/microphone-ownership.test.mjs). An initial fixture import failed before the fixed fixture reproduced the intended behavior.
- For an educational demo, diagram the two release checks and the separate manual reactivation and passive-wake controls. No physical microphone, privacy indicator timing or restart measurement was recorded in this phase. The [owner checklist](../../integration/INDEPENDENT_PRODUCT_CONTROLS.md#master-microphone-shutdown-owner-check) covers those observations separately.


## macOS microphone coexistence

- On base `19b7a9f`, the owner observed Siri voice activation fail while MOSAIC was capturing. Source review showed no exclusive flag in the native or WebView configuration. The [shared capture adapter](../../../backend/app/voice/core_audio.py) now explicitly avoids requests to change device parameters and lets Core Audio choose hardware buffering.
- The [native supervisor](../../../backend/app/voice/native_wake.py) waits for route stability and uses the existing lease and generation guards. The WebView ends captures on track loss or a reported WebKit interruption. The on-demand option preserves enrollment and avoids idle capture entirely. Manual input requires a fresh action after an interruption.
- Reproduce a busy device, a replacement device, and shutdown during recovery with [wake fixtures](../../../backend/tests/test_native_wake.py). For a browser exercise use [interruption fixtures](../../../frontend/particle-preview/tests/microphone-ownership.test.mjs) to dispatch track loss after cleanup and check that the callback cannot fire. Neither exercise records speech.
- A read-only host probe saw an available shared device outside the incident window. The [owner checklist](../../integration/INDEPENDENT_PRODUCT_CONTROLS.md#microphone-coexistence-owner-check) remains open for actual Siri, Dictation, FaceTime, Wispr Flow, route changes and restart. A demo can show the indicator before and after disabling wake without collecting other apps' input.


## PA-STABILIZATION-01

- The owner previously reported global activation and microphone release failures. The SDK and [assistant event bridge](../../../src-tauri/src/assistant.rs) showed a registration on release. The repair handles the exact registered press. A focused fallback and tray action are available when global registration fails.
- The [Capture handoff](../../../backend/app/personal/live_capture.py) stops device input and drains authorized audio before confirming the final lease state. The [native wake loop](../../../backend/app/voice/native_wake.py) can apply a recognized privacy command without a visible WebView.
- The [shared frontend elements](../../../frontend/particle-preview/components/workspace-ui.tsx) and live private Notes draft retention preserve the existing interaction design. Model selection stays separate from Ollama discovery and memory admission.
- Rebuild the shutdown race with the [live Capture test](../../../backend/tests/test_live_capture.py). Fail the first lease release after a finished capture. Verify the journal can be read after a successful exact cleanup retry. Use [wake fixtures](../../../backend/tests/test_native_wake.py) to verify hidden shutdown, normalized commands and persisted state.
- [The 56-entry record](../../integration/PA_STABILIZATION_01.md) distinguishes accepted history, changes, synthetic evidence and open physical results. Available host memory and pressure were sampled with the existing app running. There is no matched performance comparison, new speech-accuracy claim or native screenshot in this phase.

## PA-STABILIZATION-02

| Topic | Implementation and learning evidence |
| --- | --- |
| 1. Problem | Functional screens shared space with the interactive particle face. Long Chat turns competed with composer, history and resource controls. |
| 2. Need | Preserve the native assistant identity while giving readers and editors full width. Keep drafts usable during model resource deferral. |
| 3. Prerequisites | Start from `b072a7d`, the permanent native worktree, its existing frontend lockfile, and the authenticated native launcher. |
| 4. Technologies | React, CSS Grid, FastAPI, SQLite, the Kokoro subprocess supervisor and the existing Tauri shell. |
| 5. Selection rationale | Retaining the mounted particle view keeps the established renderer and state across workspace navigation. |
| 6. Alternatives and trade-offs | A cloned renderer would need separate state, GPU allocations and lifecycle coordination. A dimmed local blur keeps ambient depth, with compositor cost still to measure. |
| 7. Architecture and data flow | [Dashboard](../../../frontend/particle-preview/components/mosaic-dashboard.tsx) separates the ambient stage, navigation and page content. [Chat](../../../frontend/particle-preview/components/chat/view.tsx) reads the existing private history and owns the composer. |
| 8. Algorithms | History title projects the first user message in sequence with a SQL length bound. The Chat thread follows streaming only when the reader is near the end. |
| 9. Chronology | Build the shared shell and Chat first, then adapt review workspaces and settings. Follow with idle release, voice cancellation, language feedback and reparent protection. |
| 10. Source symbols | See [`KokoroWorker.release_idle`](../../../backend/app/voice/neural.py), [`ConversationStore.list`](../../../backend/app/conversations.py) and [`DisplayPrivacy::apply_to_host`](../../../src-tauri/src/display_privacy.rs). |
| 11. Communication | The Chat UI keeps exact rejection and refreshed advisory separate. Voice differentiates language mismatch and a command routing failure. |
| 12. Commands | Run `npm run typecheck` and `npm run test:integration` inside `frontend/particle-preview`. Run `cargo test --manifest-path src-tauri/Cargo.toml` at the worktree root. |
| 13. Errors and causes | A wake claim could resolve after Stop. The cancellation generation now changes before waiting for cleanup. The cause of the reported grey recording remains open. |
| 14. Measurements | A four-second separate development sample showed 9.55 GiB available, normal pressure and zero added swapouts or pageouts. No regression in the sample or resource savings can be inferred. See [provenance and unmeasured areas](../../integration/PA_STABILIZATION_02.md#resource-evidence). |
| 15. Security | Existing grants constrain private titles and speech-worker release. A lease is released only when receipt evidence confirms the matching tracks ended. Screen capture stays protected by default. |
| 16. Tests | 159 frontend tests, 189 focused backend tests, 9 Rust tests, TypeScript and both builds passed. The real cached neural-worker test was excluded. |
| 17. Git evidence | Baseline `b072a7d`. The implementation is on `feature/personal-alpha-native-shell`. |
| 18. Limitations | Native visual inspection, screen recording, physical mic release, Siri, language and cold/warm comparison remain pending. |
| 19. Rebuild exercise | Implement a two-column shell with an inert absolute background, then add a scroll-thread anchor that follows only near the end. |
| 20. Educational content | Use a synthetic thread to illustrate the difference between respecting scroll position and always jumping to the latest token. |

## PA-STABILIZATION-03

| Topic | Implementation and evidence |
| --- | --- |
| 1. Problem | Blue opaque workspace surfaces hid important parts of the procedural face and halo. |
| 2. Need | Keep the assistant recognizable while maintaining readable full-width workspaces. |
| 3. Prerequisites | Start at `7a814c9` with the existing native worktree, lockfile and launcher. |
| 4. Technologies | CSS custom properties and grid, React, local storage, and the existing Canvas/WebGL renderers. |
| 5. Selection rationale | Alpha on a card fill preserves sharp foreground text and allows a separately blurred background. |
| 6. Alternatives and trade-offs | Repeated backdrop filters would create more compositing work. Layered translucent fills reserve a single blur for the existing face. |
| 7. Architecture | [Dashboard](../../../frontend/particle-preview/components/mosaic-dashboard.tsx) mounts the shared stage and supplies workspace appearance attributes. [Stylesheet](../../../frontend/particle-preview/app/workspaces.css) defines layer ownership and surface colors. |
| 8. Algorithms | Group Chat history by local date. Validate persisted appearance options against a fixed set. Show only open tasks with a due date on the current local day. |
| 9. Chronology | Establish glass and ambient layers, then connect Home, Chat, Notes, Capture and Settings affordances, followed by regression verification. |
| 10. Source symbols | See [`readWorkspaceAppearance`](../../../frontend/particle-preview/lib/workspace-appearance.ts), [`HomeAgenda`](../../../frontend/particle-preview/components/home-agenda.tsx), and [`ProductivityWorkspace`](../../../frontend/particle-preview/components/productivity-workspace.tsx). |
| 11. Communication | Show private note titles only from local authorized records. Music actions enter Chat for approval and a real result. |
| 12. Commands | Use `npm run typecheck` and `npm run test:integration` in `frontend/particle-preview`. See [visual review](../../integration/PA_STABILIZATION_03.md#short-visual-review). |
| 13. Errors and causes | Dense blue fills and strong dim overlays visually obscured the identity layer. The four image references were absent from the supplied attachment. |
| 14. Performance | The existing canvases retain their lifecycle and quality controls. The ambient-off setting removes the stage from layout so its visibility observers can suspend drawing. See the [measurement record](../../integration/PA_STABILIZATION_03.md). |
| 15. Security | Notes and the agenda use existing private service grants. Music uses deterministic routing and authorization. Resource and microphone boundaries are preserved. |
| 16. Testing | TypeScript, both builds and contract verification passed. The test suites passed 161 frontend, 89 backend and 9 Rust tests. Appearance fixtures cover stored values and invalid data. |
| 17. Git evidence | Based on `7a814c9`. Implementation and verification are on `feature/personal-alpha-native-shell`. |
| 18. Limitations | Native visual comparison, live audio behavior, screen recording and measured rendering cost remain open. |
| 19. Rebuild exercise | Render a gradient and a blur on a background layer, then place two glass surfaces of different densities on top. Check that keyboard focus stays sharp. |
| 20. Educational content | Demonstrate a synthetic Note saved and reopened, followed by a change and reset of the theme. |

## Obsidian Cobalt

| Topic | Implementation and evidence |
| --- | --- |
| 1. Problem | The native transparent orb contained a painted rectangle around its frontend controls. Purple interface surfaces conflicted with the requested neutral palette. |
| 2. Need | Keep the desktop visible around the live orb and retain usable privacy, voice and conversation controls. |
| 3. Prerequisites | Start at `ba1168b`, using the permanent native worktree and installed build dependencies. |
| 4. Technologies | Tauri transparent window, WKWebView, CSS layer colors and React presentation state. |
| 5. Rationale | Remove the frontend wrapper fill while retaining individual surface contrast. |
| 6. Trade-offs | An always-visible composer is simpler but adds visual weight. A collapsed inert composer exposes text entry on demand. |
| 7. Architecture | [Native assistant host](../../../src-tauri/src/assistant.rs) reuses the existing WebView. [FloatingAssistant](../../../frontend/particle-preview/components/floating-assistant.tsx) calls the shared Chat and voice state. |
| 8. Algorithms | Hover and focus reveal the controls. Stop is exposed from active voice or generation state. Wake, ownership and cleanup state govern microphone-off visibility. |
| 9. Chronology | Trace host and web backgrounds, remove shared paint, reorganize controls, centralize colors, then verify focused suites. |
| 10. Source | See the [floating styles](../../../frontend/particle-preview/app/floating-assistant.css), [theme tokens](../../../frontend/particle-preview/app/globals.css) and [preferences parser](../../../frontend/particle-preview/lib/workspace-appearance.ts). |
| 11. Communication | Accessible labels and tooltips name the icons. The floating status uses live state. |
| 12. Commands | Run frontend TypeScript and integration tests in `frontend/particle-preview` and `cargo test --manifest-path src-tauri/Cargo.toml` from the worktree root. |
| 13. Root cause | The Obsidian Glass controls wrapper owned an explicit dark background. Source review confirms the host already asked for a transparent unshadowed window. |
| 14. Performance | No measured before/after. The floating controls no longer use backdrop filters. No canvas renderer was added. |
| 15. Security | Existing native bridges, authentication, microphone leases and ToolExecutor rules continue to apply. |
| 16. Tests | Appearance fixtures cover migration of old interface accents. Chat, voice, native drag and resource recovery remain covered by existing fixtures. |
| 17. Git | Baseline `ba1168b` on `feature/personal-alpha-native-shell`. |
| 18. Limitations | The screenshots were absent. Physical bright-wallpaper transparency and native interaction remain pending. |
| 19. Rebuild exercise | Put an inert composer in a transparent host, then expose it by toggle and return focus on Escape. |
| 20. Educational content | Contrast a transparent wrapper with a single legible glass control using synthetic data. |

## Autonomous desktop engineering checkpoint

| Topic | Implementation and evidence |
| --- | --- |
| 1. Problem | Home could select the wrong workspace on hover or hide a completed command. Calendar had an agenda without standalone events. |
| 2. Need | Verify the existing private app using synthetic records and close concrete usability gaps. |
| 3. Prerequisites | Use `5efeb4d`, the permanent worktree, the existing toolchains and authorized disposable inspection. |
| 4. Technologies | Tauri, WKWebView, React, FastAPI, SQLite, browser automation and local Whisper. |
| 5. Selection rationale | Reuse canonical data and local authorization. An isolated inspection pair lets the ordinary session keep its ownership. |
| 6. Alternatives and trade-offs | The fixed loopback pair permits parallel inspection with predictable navigation. Calendar remains local and supports a simple week view and explicit deletion. |
| 7. Architecture | [CalendarEvents workspace](../../../frontend/particle-preview/components/calendar-events.tsx) calls the fixed productivity transport. [CalendarEvents store](../../../backend/app/personal/calendar_events.py) writes to the shared database. |
| 8. Algorithms | Week queries use interval overlap in normalized UTC and stable ordering. Writes use UUIDs and optimistic revisions. A moved selection is prevented by requiring an explicit nav toggle. |
| 9. Chronology | Launch native isolation, reproduce browser faults, implement fixes and local events, verify real offline routing and synthetic Capture, then record open gates. |
| 10. Source symbols | See [`alternate_inspection`](../../../src-tauri/src/main.rs), [`CalendarEvents`](../../../backend/app/personal/calendar_events.py) and [`LiveCapture.start`](../../../backend/app/personal/live_capture.py). |
| 11. Communication | Browser screenshots, native readiness, file-backed transcription and physical behavior are reported individually. |
| 12. Commands | See [native review](../../integration/FINAL_ENGINEERING.md#safe-native-review). Use `scripts/export_frontend_contract.py --check` to verify artifacts. |
| 13. Errors | The Home rail reread pointer geometry during hover. The native screenshot host lacked capture permission. Whisper rendered a synthetic technical term as a homophone before a narrow hint corrected the same tail. |
| 14. Measurements | The four-second host sample and file-backed durations are in the [evidence index](../../integration/FINAL_ENGINEERING.md). No measured graphics improvement is claimed. |
| 15. Security | The alternate pair is fixed and limited to disposable inspection. Calendar retains private owner authentication and confirmation for deletion. |
| 16. Testing | Browser actions against the real offline backend, focused frontend/backend/Rust suites, and a real Whisper file-source test. |
| 17. Git evidence | Based on `5efeb4d`. Changes stay on `feature/personal-alpha-native-shell`. |
| 18. Limitations | Real conversational inference, native screenshot and physical speech, Siri and compositor acceptance remain open for this run. |
| 19. Rebuild exercise | Create an offset-aware event, update with the correct revision, and prove a stale write fails without changing the saved event. |
| 20. Educational content | Use a disposable environment to show a deterministic system result with Ollama unreachable, followed by a Calendar event save and reload. |
