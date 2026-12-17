# Independent product controls — text Notes, saved shortcuts and display keep-awake

Base: 1c7d73b, preserved on feature/personal-alpha-native-shell. This is independent authorized implementation, not N02 and not completion of N01. N01 recording/transcription/review/save/restart physical acceptance stays open. Hey MOSAIC stays deferred. No native application, Wispr application, microphone, inference, real caffeinate process or owner database was opened by the agent.

## Desktop text input to durable Notes

Notes now has **Desktop dictation or pasted text**, an ordinary accessible multiline textarea. Focus it before using an already-configured Wispr Flow desktop shortcut, or paste/type normally. MOSAIC receives the resulting text; it does not call a Wispr API, install/invoke Wispr, request its credentials, manage its audio or add a recorder. This does not make Wispr offline: its own processing, permissions and privacy policy remain external. Stop MOSAIC recording before external dictation; unrelated apps do not participate in MOSAIC's microphone lease.

Official compatibility references: [Wispr text-insertion troubleshooting](https://docs.wisprflow.ai/articles/7971211038-Fix-text-not-pasting-after-dictation) and [field focus/keyboard-layout guidance](https://docs.wisprflow.ai/articles/1621472516-flow-fails-to-detect-text-fields-or-inserts-incorrectly-on-non-qwerty-keyboard-layouts), checked 2026-12-16. These describe focusing a receiving field and ordinary paste recovery; actual WKWebView insertion remains owner verification. No private text/audio was submitted for this research.

Explicit **Preserve source and review** writes exact received text with a request identity and SHA-256 into the existing SQLite database. It is not a claim that speech was transcribed verbatim: text may already have been edited by the external provider. No audio frames/timestamps/provider verification are invented. A source limit of 20,000 characters is explicit; oversize text is not silently truncated. The immutable source remains recoverable from the source list after frontend/backend restart, even if not imported as a Note. Request reuse with changed text is a conflict; unchanged retry returns the same source.

[TextNotes](../../backend/app/personal/text_notes.py) passes a bounded provided-text Source into [NotesBundle.from_source](../../backend/app/capture_processing.py), reusing deterministic cleaned/structured processing. There is no LLM, embedding or tool execution from source contents. Raw text, cleaned text and structured review are separate. User approval is required to import through existing CaptureImport/Library. The text provenance variant deliberately has no audio checkpoint/frame fields. Existing Note revisions preserve later corrections; raw source stays unchanged. Canonical ID/revision/source readback precedes the Notes-change event and saved receipt. Export labels desktop text provenance accurately. No previous Note is overwritten or merged.

## Persistent named actions and keyboard combinations

[Shortcuts](../../backend/app/personal/shortcuts.py) stores at most 64 typed definitions in the canonical SQLite database: name, allowlisted tool ID, validated arguments, optional binding, enabled flag and revision. Names and bindings cannot conflict; edits/deletion use revision checks. Definitions contain no authorization grants, executable strings, shell flags, scripts or arbitrary paths. No saved shortcut runs automatically at startup.

Settings → **Personal shortcuts & display keep-awake** supports create/edit/enable/disable/delete with confirmation, an explicit Run button, and editable Control+Option+letter bindings. Bindings work **only while MOSAIC is focused**, not as background/global hotkeys. Text inputs, textareas, editable content, IME composition, repeated and already-handled key events are excluded. The existing native global Listen shortcut is unchanged. OS-wide shortcut conflict discovery and arbitrary global remapping are not implemented.

Allowed targets are current battery/memory/CPU/disk/uptime/macOS reads, allowlisted application opening and three fixed display controls. **Run shortcut NAME** in Chat/orb resolves the same stored definition without inference. Keyboard/button invocation carries ID/revision. Existing private Chat scope, desktop action tickets, ToolExecutor schema validation and permissions apply. An application must still be explicitly allowed for the session and every launch needs a fresh approval. Saving a shortcut grants no authority. Approval prompts identify the actual operation/application, not merely the custom nickname. Editing/disabling/deleting its definition invalidates a pending approval before execution; stale callbacks cannot execute the revised definition using an old ticket. Current readbacks/results remain authoritative rather than generated success claims.

Keyboard bindings refresh on saved-definition changes and after reopening the app; a stale client revision is rejected. A conflict with another application's global shortcut is outside this in-app binding manager; choose another letter. New keyboard/launch physical behavior is unverified.

## Managed display keep-awake

[DisplayAwake](../../backend/app/display_awake.py) launches exactly `/usr/bin/caffeinate -d -w <owned-backend-pid>` after fresh ToolExecutor approval. The requested `-d` assertion affects display idle sleep. The fixed `-w` lifetime binding ends the assertion when the owned backend exits. The installed macOS manual was read to verify these meanings; no caffeinate process was started during development.

Start, Stop and Status are registered tools with typed empty arguments. No caller can supply a PID, flags, shell or executable. These controls are excluded from model exposure in their declarations and the native text-only profile remains unchanged. Settings also offers Status and Stop through ToolExecutor; Start routes through the existing Chat approval flow. Explicit Chat/orb commands: **Keep display awake**, **Keep awake status**, **Stop keeping display awake**.

An asynchronous lock prevents duplicate starts in the one app-owned backend. A second Start returns the already-owned process status. This is not a claim that MOSAIC adopts or excludes unrelated caffeinate processes or independent configured backends. Stop terminates/kills/reaps only the owned process with existing bounded waits; failure does not claim stopped. Spawn cancellation retains and reaps its child rather than losing the handle. App cleanup stops its child, and the fixed parent-lifetime argument provides an exit safeguard. No keep-awake assertion is automatically restored on restart. A running-process receipt is not physical verification of every power condition; lid closure, battery/system sleep and native minimize behavior remain separate.

## Safe uncertain-microphone recovery

N01B ownership is preserved. The browser now retains failed release acknowledgments only **after every owned track reported ended**. **Retry verified microphone cleanup** resends that same lease/session capability; it never opens a microphone or clears an active/unknown track. An absent backend lease accepts an idempotent no-op acknowledgment; a different active lease still fails exact validation and remains untouched. No timer, PID guess or forced reset is added.

Fresh authorization can retry a retained ended-track receipt using the current authenticated channel and the same lease proof. After a reload that loses that receipt, the retry cannot establish missing proof. Recording remains blocked as appropriate; there is still no unsafe reset/takeover endpoint. Python holder/worker reconciliation remains as in N01B. Do not delete ownership files to make acceptance pass.

## Storage and contracts

Schema **7** adds only `personal_text_sources` and `personal_shortcuts` to the existing SQLite database. No second database. Schema 6→7 and schema 5→current migrations are exercised with synthetic legacy records. Existing native launch snapshots remain before migration; recovery tooling accepts reviewed schema 6/7 snapshots without silently importing data. No owner migration/import was executed. Older schema-6 builds (including checkpoint 1c7d73b) cannot open a migrated schema-7 database; preserve the pre-launch backup and use a reviewed restore rather than downgrading in place. Local database encryption limitations and private backup requirements remain unchanged.

Additive contract family 1.0.3 exports 117 paths/154 operations:

- GET/POST `/capture/text`; GET `/capture/text/{identity}`; POST `/capture/text/{identity}/import`.
- GET/POST `/desktop/shortcuts`; PUT `/desktop/shortcuts/{identity}`; POST `/desktop/shortcuts/{identity}/delete`.
- GET `/desktop/power`; POST `/desktop/power/stop`.
- Existing POST `/desktop/actions` accepts optional shortcut ID/revision, while its existing scoped decision endpoint performs fresh approvals.

All require existing owner authentication; native text/definition/status transports use the separate same-origin productivity grant, and execution uses the private Chat/action scope. Frontend operation plans remain enumerated and bounded. No CORS relaxation, token exposure, allowed-root expansion or generic forwarding. Existing model budgets, host headroom and resource admission are unchanged. Manual Notes and deterministic actions remain independent of LLM availability.

## Verification and owner gates

The baseline selected tests passed before changes. New synthetic checks cover exact raw preservation, Unicode, duplicate/conflicting source requests, explicit import approval, source-associated readback, search/export/restart, critical-pressure independence, schema upgrade preservation, persistent shortcut definitions, key/name conflicts, typed-target denial, stale definitions/approvals, cancellation of a fake power spawn, duplicate power starts/owned Stop, in-app key filtering and ended-track acknowledgment retry. Existing Capture, voice, Chat, permissions/security, resource and native-service tests are retained. Final verification: 229 backend/native-service tests, 146 frontend tests and seven Rust tests passed; TypeScript, Next production build, offline native build and contract reproducibility passed. Subsequent required-text-provenance and approval-label checks passed the affected selection; one existing Starlette/httpx deprecation warning remains. No synthetic result proves physical dictation, keyboard delivery, application launch, display assertions, microphone closure or restart acceptance.

Two test failures during development were corrected: a duplicate-shortcut error branch shadowed its imported exception, and the historical schema-5 fixture incorrectly retained the newly added schema-7 tables when simulating an old database. The exception handling and fixture construction were fixed; no production records were reset.

A separate consolidated owner approval is needed before a fresh native launch or physical tests. Prepared command from the permanent worktree:

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
scripts/native/MOSAIC.command
```

Use only synthetic content/records. Finish an existing owner session before any approved replacement. In Notes, insert a synthetic sentence through Wispr or manual paste; preserve/recover raw text, review, approve save, confirm immediate visibility, keyword search and export. A failed Wispr insertion can use its own Copy/Paste recovery; MOSAIC cannot verify words it never received.

Create **Available RAM** with Control+Option+M; verify the Run button, exact spoken/typed command and focused-app binding yield a real system receipt without inference. Verify the key does nothing in text fields. Edit/disable/delete the definition; confirm stale revisions/approvals reject. An application shortcut requires its existing allowlist selection and an additional fresh approval; do not launch a different app silently.

Approve display keep-awake once, verify status, repeat Start to check duplicate prevention, Stop, and Quit cleanup. Physical screen-idle behavior needs observation; do not claim success from the fake process test alone. Stop on unexpected process ownership, cleanup uncertainty, device denial or owner cancellation. Do not kill shared processes or remove microphone lease records. No inference is needed for these tests. A restart/persistence check requires separate approval; N01's five-minute microphone acceptance remains its own open gate.

Main, milestone tags and existing draft PRs remain unchanged. On the approved follow-up launch the owner confirmed dashboard → floating orb → dashboard. Session-only wake matching is experimental. Physical N01 capture, save and restart verification remain open.


## PA-REPAIR-01 owner verification

Quit the existing app gracefully before launching a replacement. Each agent-run launch needs fresh owner approval. For screenshots with temporary records, run:

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --disposable-data --inspect-window
```

Quit inspection and run `scripts/native/MOSAIC.command` from the same worktree to return to protected persistent storage.

1. Screenshot the disposable dashboard and orb. In Shortcuts, type and edit a synthetic name and trigger, save it with an optional Control+Option letter, then try Run, Chat, keyboard, edit and disable.
2. In the personal profile, allow Calculator under Applications and approve the separate launch request. Test battery, RAM, CPU and system volume. Start a short keep-awake timer and check remaining time, Stop and expiry.
3. When Ollama is stopped, check Chat availability. Allow Ollama under Applications, request Start Ollama and approve the launch. Check model rediscovery and reopen a conversation after selecting a different installed conversational model.
4. Stop Bella mid-response. Try Hindi input and auto detection for Hinglish. Enable continuous listening and say “Stop listening” to exit. Enroll two wake examples and say “Hey MOSAIC, available memory.” Disable wake before Capture.
5. Record four to five minutes of synthetic speech in personal Capture, review the finalized transcript and explicitly save “MOSAIC lecture persistence test”. Open the new note immediately and reopen the same title and source after an approved restart.


## Dedicated Shortcuts owner check

1. Launch the disposable inspection profile for a synthetic **Show available memory** shortcut. Set a description, record Control + Option + C, and save. Search for it and edit the description. Use **Test Shortcut** and enable received modifier diagnostics. Press the chord and verify KeyC and both modifiers. Check a conflicting binding and an unsupported combination. Test feedback should say no action ran and history should stay empty.
2. Exit the test control, click a non-editing part of the dashboard, then press the registered chord. Verify immediate detection, the actual available memory result, and a Keyboard row in Recent shortcut activity. A binding must leave typing and paste alone. Repeat with the orb focused, then with a different app focused. Use Run, Chat, and Voice to check their source labels. Disable the shortcut and confirm no new action runs.
3. Request timed keep-awake and decline once. Verify an approved start and Stop separately. Verify the description, binding and history after an approved personal restart if using persistent test records. Voice hints do not turn a similar sounding word into an action. Check “Caffeinate” and “Docker” with real speech before marking recognition quality accepted.


## PA-REPAIR-02 owner checks

Quit and relaunch from the permanent worktree with `scripts/native/MOSAIC.command`. An alternative is the same owner launcher with `--desktop --voice --personal-data --model-idle-seconds 90`. Keep disposable inspection separate. Each agent launch requires fresh owner approval.

1. With Ollama stopped, run an approved deterministic battery or RAM command, then use Request Start Ollama and confirm rediscovery. Select a different model, reopen that conversation and check the shown model. Submit once only when resources allow. Verify streaming, cancellation, and preserved history. If deferred, check the breakdown and try the explicit lightweight selection with the same draft.
2. In Local action permissions set Calculator to Ask every time, then Always allow and then Never allow. Check both the permission prompt and actual window. Verify the same choices after restart. Use a synthetic manual task, confirm timed keep-awake expires and verify editing, disabling and restart persistence of an existing test shortcut.
3. In Voice, select Hindi and try a battery question. Try Roman Hinglish and technical vocabulary with auto detection. In Hey MOSAIC setup record two examples, test the phrase, then arm and try both the combined phrase and wake plus follow-up. Check rearming after Bella and stop with the button or spoken Stop listening. Test two turns in continuous mode separately. Disable wake before the five-minute Capture test, save explicitly to Notes, and reopen the note after a full restart.


## Persistent wake owner check

1. Quit cleanly and launch from the permanent worktree with `scripts/native/MOSAIC.command`. In Voice enable Hey MOSAIC and explicitly record two separate examples. Test the phrase, then arm as needed. Confirm the mic indicator and actual detector status.
2. Try “Hey MOSAIC, check memory”, then say “Hey MOSAIC” and follow with “Check memory”. Verify the orb, Bella and return to armed in both cases. Repeat while minimized and while another app has focus. During playback check that the detector does not listen to its own response.
3. Start a synthetic Capture recording while wake is enabled. Check microphone handoff and safe rearm after finalized capture. Confirm Stop listening ends the active conversation and Disable Hey MOSAIC releases passive capture. On a separately approved restart verify the retained enrollment and automatic arming preference. Test retrain and delete on the synthetic profile.
4. Once approved, sample quiet idle CPU and process memory with wake off and on. Log only counts and times across exact, missed and unrelated speech attempts. Measure confirmed activation separately from speaker output. An app that is fully quit or a Mac that is asleep is outside this test.


## Wake routing and efficiency owner check

1. On the updated personal build, leave wake armed in a quiet room. Compare a matched idle window with wake disabled at the same viewport, power state, and renderer setting. Record capture worker and backend CPU, memory and Activity Monitor energy impact. Use no active inference or playback. Confirm the mic indicator clears when wake is disabled.
2. Arm again and try Check memory, Available memory, Check battery, Check CPU usage, Open Calculator, and Keep my display awake for 10 minutes after Hey MOSAIC. Open Last wake command diagnostics in Voice. Verify recognized instruction, normalized form, matched tool, authorization, tool result, no LLM inference, duration and rearm after Bella. Use the existing local permission workflow before allowing a state-changing command.
3. With Ollama unavailable, verify read-only system replies and an unmatched wake phrase. An unmatched phrase should prompt a clarification. Check Stop and verify that a Capture session excludes wake recording.

For a future optional Siri activation path, use a user-created macOS shortcut containing a compiled App Intent named Activate MOSAIC. It should foreground the installed app and request Listen through the existing native action only after local session validation. Supply no command text or credentials to the intent. The current debug launcher is not a registered app with a compiled App Intent, so this prototype does not install the shortcut. Siri is a separate activation mode that needs no MOSAIC idle capture if independent wake is off. Refer to [Apple App Intents](https://developer.apple.com/documentation/appintents) and [App Shortcuts on macOS](https://developer.apple.com/design/human-interface-guidelines/app-shortcuts).

## Master microphone shutdown owner check

1. On the rebuilt native app, enable Hey MOSAIC and continuous listening. Say “Hey MOSAIC, stop listening completely.” Check for **Microphone off. Hey MOSAIC disabled.** in the dashboard and orb. With other recording applications closed, verify that the macOS microphone indicator clears. Wait through the usual rearm interval and repeat “Hey MOSAIC”. It should stay inactive.
2. Start a manual voice turn and say “Turn off your microphone.” The other exact commands are “Disable Hey MOSAIC,” “Stop wake detection,” and “Turn off voice detection.” Repeat with the dashboard, orb, and Voice buttons. On a synthetic Capture recording, use the master-off button and confirm previously completed transcription checkpoints remain reviewable. If MOSAIC reports unconfirmed release, check Voice for the verified cleanup control.
3. On a separately approved restart, check Voice settings before starting capture. Verify that passive wake and continuous listening stay disabled. Use the existing keyboard shortcut to start one manual turn. Then verify explicit Voice settings reactivation and use the Hey MOSAIC toggle only when passive wake is wanted.

## Microphone coexistence owner check

The owner reported that Siri stopped responding to the spoken wake phrase while MOSAIC was capturing. MOSAIC previously used PortAudio's default shared Core Audio capture and requested fixed application blocks. It now leaves hardware buffering to Core Audio and explicitly avoids requesting a hardware parameter change. A WebView requests the default input only for a voice or dictation session. The MOSAIC microphone lease is internal to MOSAIC. [PortAudio Core Audio settings](https://portaudio.com/docs/v19-doxydocs-dev/pa__mac__core_8h.html).

The supported Core Audio observations used here are the default input, its liveness, nominal rate and exclusive-use property. They do not identify Siri wake eligibility or whether shared use by Siri, Dictation, FaceTime or Wispr Flow interferes with another listener. MOSAIC responds to observed WebView track or context loss and native route changes. There is no app-specific guessing or monitoring of speech in other apps. Shared capture is not evidence that two wake listeners can coexist. [Apple Core Audio](https://developer.apple.com/documentation/coreaudio/audiohardwaresystem).

1. On the rebuilt native app, verify Siri voice activation with MOSAIC wake off. Then explicitly enable Hey MOSAIC, try “Hey MOSAIC, available memory,” and immediately try spoken Siri while MOSAIC displays Armed. Record each actual result. Repeat the Siri baseline after disabling Hey MOSAIC and checking the privacy indicator. Close other recording apps for this indicator check.
2. Repeat the armed/off comparison separately with macOS Dictation, FaceTime and Wispr Flow. Confirm that each delivers real input. For a route test, switch the default input in macOS to an available microphone. Verify the old wake worker exits and a new one starts only after the shared route settles. Switch again during a manual voice turn, verify the interruption message if WebKit reports loss, and use Listen to recover. Check that disabling wake during a pause and quitting during capture cause no restart.
3. Select **Use Siri or manual activation** and restart MOSAIC with owner approval. Verify that no MOSAIC input is active at idle and that Listen still works. This saves wake and continuous listening as off without clearing enrollment. If a registered installed MOSAIC app is offered by Shortcuts, create a shortcut named **Activate MOSAIC** with the **Open App** action targeting MOSAIC. Say “Hey Siri, activate MOSAIC,” allow it to open or foreground the app, and start Listen after Siri finishes. The shortcut accepts no command text or credentials and does not start input automatically. The present debug launcher is not distributed as an installed Shortcuts target. Use **Listen** or **⌘⇧Space** on that build. [Run shortcuts with Siri on Mac](https://support.apple.com/guide/shortcuts-mac/run-shortcuts-with-siri-apd07c25bb38/mac).

Physical coexistence, audible Siri activation, microphone-indicator timing, and restart behavior on the updated native app remain unverified.

## PA-REPAIR-03 owner check

1. On the rebuilt personal app, open **Settings → Privacy & display**. With synthetic text on screen, try the same macOS screenshot before enabling the setting, after choosing **Allow screen capture**, and after turning it off. Repeat on the orb and with an authorized recorder if relevant. Re-enable the setting, restart through the normal personal launcher, and check both the stored toggle and another screenshot. Do not use personal content in evidence. Window protection is a request to the host. Capture behavior varies by macOS API. [Tauri's upstream ScreenCaptureKit limitation](https://github.com/tauri-apps/tauri/issues/14200).
2. Open **Capture** and record a four- to five-minute synthetic English lecture. Include a known sentence at the start, several technical sentences through the recording, and a verification phrase immediately before Stop. Pause and resume once. Navigate to another workspace or minimize briefly, then return and check the actual timer and transcript. Enable retained audio for this test only if authorized. Compare a retained clip with Raw and Cleaned to separate capture loss from recognition error. Gaps already present in an earlier transcript cannot be diagnosed from recognized text alone.
3. Stop and let review open automatically. Check the raw timestamps, cleaned text, uncertainty flags, structured draft and Markdown export. Save a synthetic Note, confirm exact Note readback, and reopen it after the same approved restart. Create an additional short unsaved recording only if needed to verify deletion and ensure the saved source is preserved.
4. With Ollama unavailable, search Notes and ask Chat “Find my Docker notes,” “Open my Docker learning notes,” and “Show my latest lecture recording.” Open a cited source. If an installed model is safely admitted, explicitly try “Summarize my saved Docker notes” and **Generate lecture notes** in Capture. Check that the draft reflects the bounded source excerpts. On deferral, the recordings and deterministic review should remain available.

The sprint uses the existing personal database and authentication. Capture retains source audio only when selected for that recording. Playback loads one local WAV checkpoint at a time, with its original overlap. A recording linked to a saved Note can be removed from Recent recordings while preserving provenance. An unsaved recording can be explicitly deleted. The debug profile still provides disposable inspection. Siri coexistence, wake reliability, physical screenshot behavior, and real transcription accuracy remain separate acceptance checks.
