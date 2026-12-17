# PA-STABILIZATION-01

Implementation base `f083b40`. This checkpoint is for the existing personal native feature branch. Physical results below are either previously reported by the owner or outstanding. Automated results use synthetic data.

## Findings and boundaries

- The global shortcut registered Carbon event kind 6, the release event. It now uses SDK event kind 5 and filters by MOSAIC’s registered hotkey signature and ID. The app reports when global registration is unavailable and provides the focused-window chord and tray Listen action.
- Master-off formerly cancelled an active lecture, interrupting its transcription drain. It could leave a later-finishing lease blocked until someone opened Capture. It now stops input, drains received audio, and can finish the verified handoff during the microphone cleanup check. If directory staging succeeds before the release fails, a verified retry can still release that exact lease. Native shutdown voice commands can be completed by the backend monitor while the WebView is hidden.
- The shared workspace header and feedback components preserve the accepted Shortcuts layout. Notes drafts stay in the live trusted window across navigation. Entry from Chat follows the exact authorized source. These in-memory drafts do not persist when quitting or locking the app.
- The selected model is distinct from availability, residency and admission. The default waits for session assessment, and an explicitly changed conversation model becomes the preferred model for future chats. Existing conversations retain their own model. The reconnect loop and saved input recovery stay in place. No model budgets, reserve, runtime ownership, or trusted-tool policy changed.
- Native wake still uses the existing enrollment-based acoustic prefilter and candidate-only local Whisper. No external wake model or agent was installed. On-demand mode remains the supported alternative if passive wake and Siri interfere. A shared input configuration cannot establish whether Siri’s private wake detector is available.
- Existing Capture windows remain 12 seconds with a 1.5-second overlap. Raw provenance, safe deduplication, optional retained clips, and model-independent review remain. The owner’s reported incomplete speech needs comparison with retained audio to distinguish device loss from recognition errors. No original private recording was opened in this phase.
- The normal launch still uses persistent personal storage. The screenshot preference requests window-level protection on both native hosts. Physical capture behavior depends on the capture API. [Tauri ScreenCaptureKit limitation](https://github.com/tauri-apps/tauri/issues/14200).

## Defect register

“Existing” means the prior path was preserved and has code or fixture evidence. “Changed” means this sprint changed the path. Both labels leave any listed physical check open. “Open” means there is insufficient evidence to close the defect.

| ID | Evidence and disposition |
| --- | --- |
| BUG-001 | Existing. Desktop and deterministic actions can start with Ollama unavailable. Confirm on rebuilt native app. |
| BUG-002 | Changed. Connection shows backend reachability separately from Ollama, and hidden refresh clears the pending indicator. Physical recovery open. |
| BUG-003 | Existing. Runtime discovery retries after failure. Confirm installed models reappear after authorized Ollama start. |
| BUG-004 | Changed. An explicit model change reads back the canonical conversation and persists the preference. Physical switch open. |
| BUG-005 | Changed. Startup waits for assessment before choosing the default. Confirm reopened conversations and preference after restart. |
| BUG-006 | Previously accepted. Battery route and result formatting retained. |
| BUG-007 | Previously accepted. RAM routing retained with whole-command aliases. |
| BUG-008 | Previously accepted. CPU routing retained, with an additional Hinglish alias. |
| BUG-009 | Changed. Exact “available storage” and reviewed Hinglish input route to the existing storage tool. |
| BUG-010 | Previously accepted. Uptime and system volume stay on existing tools and authorization. |
| BUG-011 | Previously accepted. Keep-awake start, status and Stop still use the owned process. |
| BUG-012 | Existing. Actual playback and Stop remain covered by voice fixtures. Audible interruption on rebuilt app is open. |
| BUG-013 | Changed. Reviewed Hindi aliases and wake phrase normalization. Physical Hindi recognition open. |
| BUG-014 | Changed. Added bounded Hinglish aliases and automatic decoding for combined non-English wake commands. Physical mixed speech open. |
| BUG-015 | Changed. Reuse the local Whisper prompt for additional technical vocabulary. No global word substitutions. Physical recognition open. |
| BUG-016 | Changed. Actual input status and an owner-triggered microphone signal test in Voice. The test discards audio and starts no model. |
| BUG-017 | Open. Synthetic wake handoff passes. Detection reliability still needs physical trials. |
| BUG-018 | Existing. Single voice lifecycle and post-playback rearm with cancellation guards. Multiple physical turns open. |
| BUG-019 | Existing. Exact spoken Stop and master-off are routed before inference. Physical test open. |
| BUG-020 | Previously accepted. Shortcuts editor retained. Shared styles and IME-safe Notes search changed. |
| BUG-021 | Previously accepted. Shortcut creation, Run, Chat, voice and keyboard paths retained. |
| BUG-022 | Existing. Edit, delete, enabled state and stored revisions retained. Fresh restart verification open. |
| BUG-023 | Previously accepted. Focused custom bindings unchanged. Separate voice shortcut tracked in BUG-045. |
| BUG-024 | Existing. Fixed app launcher and policy retained. Confirm Calculator opens on the rebuilt app and revocation is enforced. |
| BUG-025 | Existing. Expiry and owned-process rules retained. Physical automatic expiry open. |
| BUG-026 | Existing. Authoritative native screen capture preference retained. Dashboard, Capture, Notes, orb and restart screenshots pending. |
| BUG-027 | Changed. Shared surfaces, focus contrast and control spacing, plus Notes draft retention across navigation. Native visual review open. |
| BUG-028 | Existing. Always allow, Ask, and Never enforced for approved supported actions. Re-test persisted trust and revocation. |
| BUG-029 | Open. One point sample collected. No calibration-based change to admission or reserve. |
| BUG-030 | Existing. Saved input, exact shortfall, refresh and explicit smaller-model choice retained. Re-test under real deferral. |
| BUG-031 | Existing. Known ambiguous phrases ask for a fresh exact request. No fuzzy state-changing execution. |
| BUG-032 | Changed. Expanded only reviewed whole Hindi and Hinglish command forms. |
| BUG-033 | Existing. Text-only repetition and canonical SSE guards retained. Cause of historical repetition remains unverified. |
| BUG-034 | Existing. Native background listener runs when opted in. Actual minimized behavior open. |
| BUG-035 | Existing. Protected derived enrollment profile and deletion / retraining retained. Native restart check open. |
| BUG-036 | Existing. Auto-arm uses restored preferences after native authorization. Verify on restart. |
| BUG-037 | Existing. Audible cue and visual state retained. Audible timing and reliability open. |
| BUG-038 | Changed. Backend can complete spoken privacy shutdown with the WebView hidden. Other wake responses still use the authorized frontend handoff. |
| BUG-039 | Changed. Wake status requests use a five-second idle cadence when wake is disabled or inactive. Hardware/energy comparison open. |
| BUG-040 | Existing. Exact RAM wake action uses canonical tool routing. Physical check after the backend lifecycle changes open. |
| BUG-041 | Existing. One ToolExecutor and permission path for native Chat, manual voice, wake and shortcuts. |
| BUG-042 | Changed. Local microphone ownership cleanup waits for verified WebView and native release evidence. Capture now drains. Indicator check open. |
| BUG-043 | Changed. Dashboard, orb and Voice display microphone ownership and preserve the master-off control. Physical shutdown check open. |
| BUG-044 | Open. Siri coexistence failed previously. Independent wake and on-demand mode need paired physical checks. |
| BUG-045 | Changed. Correct Carbon press event, validate registration identity and present fallback scope and feedback. Test focused and unfocused. |
| BUG-046 | Changed. Cleanup can retire a completed Capture lease without a mounted workspace. Confirm manual-only idle and the macOS indicator. |
| BUG-047 | Existing. Canonical SQLite title/body search retained. Verify synthetic note through restart. |
| BUG-048 | Changed. “Find my notes about Python” joins the exact deterministic Notes commands. |
| BUG-049 | Existing. Explicit personal synthesis uses bounded authorized source excerpts and source links. No duplicate index or background embedding. |
| BUG-050 | Existing. Start recording remains a primary Capture control. |
| BUG-051 | Changed. Capture shares header, feedback and focus styles with other workspaces. Actual level and timer paths retained. |
| BUG-052 | Open. Fixture coverage checks frames, pause, overlap and final flush. Physical accuracy and attribution with retained audio open. |
| BUG-053 | Existing. Recognized audio annotations remain in Raw and known non-speech tags are omitted from cleaned review. |
| BUG-054 | Existing. Deterministic structured drafts and optional source-based local generation retained. |
| BUG-055 | Existing. Distinct raw, cleaned, structured and editable drafts, with source-linked clips when retained. |
| BUG-056 | Changed. Authorized shutdown finishes a durable Capture handoff when possible. Verify longer recording and restart recovery on device. |

## Verification

171 focused backend and supervisor checks, 158 frontend integration checks, 9 Rust tests, contract 1.0.3 validation, and the Next.js and native builds passed. Both builds ran in disposable copies so the running app kept its existing frontend assets and executable.

## Measurements

A read-only four-second sample of the already running checkpoint reported 7.02 GiB available, 6.80 GiB compressed, 14.0% host CPU, normal pressure, and no additional swapouts or pageouts. Sampled process CPU was 0.1% for the native shell, 0.2% for FastAPI and 0.0% for Next.js. The sampler did not attribute WebView/GPU cost or establish which workspace was on screen. These are point readings on the running session, without a matched after measurement. No performance or memory-budget improvement is inferred.

## Grouped owner acceptance

Quit the current build through the app menu before rebuilding the installed artifacts. Use the permanent worktree.

```sh
cd ~/Projects/MOSAIC-worktrees/personal-alpha-native
(cd frontend/particle-preview && NEXT_TELEMETRY_DISABLED=1 npm run build)
cargo build --manifest-path src-tauri/Cargo.toml
scripts/native/MOSAIC.command
```

1. Navigate Home, Chat, Notes, Capture, Shortcuts, Voice and Settings. Type an unsaved synthetic Notes draft, navigate away and return. In **Settings → Privacy & display**, compare screenshots with protection on and off in the dashboard, Notes, Capture and floating orb using synthetic content. Leave the chosen preference set for restart.
2. In manual-only mode check that the macOS microphone indicator is idle. Test **Test microphone**, manual Listen, and **⌘⇧Space** with the dashboard focused, orb visible, and a different application focused. Ask for RAM, battery, CPU, storage, uptime and volume. Check Siri, Voice Memos, Dictation, FaceTime and Wispr Flow with MOSAIC idle. Repeat Siri while passive Hey MOSAIC is armed. Try a combined wake command and a wake-plus-follow-up, then minimize and repeat if authorized. Test spoken master-off in both manual and wake modes, verify the indicator clears, and verify it stays off. Try multiple continuous turns, normal spoken Stop, and a Hindi battery question and Hinglish RAM question.
3. With Ollama unavailable, run a deterministic command and search for a synthetic Note. Try authorized Ollama start, wait for rediscovery, switch models and reopen that conversation. Verify a deferred request preserves its draft. With a safe admitted model, ask to summarize the synthetic Note. Confirm source and output. Separately test trusted Calculator launch, then revoke the permission and check the next request. Edit, disable, enable and delete a synthetic Shortcut, check its history, and test one-minute display keep-awake expiry.
4. Record a four- to five-minute synthetic lecture, including a reference sentence near the start, a chunk boundary and the end. Explicitly retain input clips for this check and compare each reference with Raw and Cleaned. Pause and resume, navigate or minimize, stop and review, and save a Note. In a separate short test, use master-off during Capture and verify received audio becomes reviewable when cleanup finishes. Put the synthetic verification number supplied in the brief into a synthetic test note if testing exact retrieval. Find the Note by title/body, open its Chat source, and verify export and duplicate-save behavior.
5. After one approved restart, check the screen capture preference, actual microphone-off/auto-arm preference selected in the test, the saved model, trusted app setting, edited shortcut, and the same Note and recording linkage. Repeat an offline deterministic command. Keep screenshots and voice evidence synthetic.

An agent-run launch or restart requires fresh approval under [AGENTS.md](../../AGENTS.md). No native launch, inference, physical microphone access, or screen capture was performed in this implementation turn.
