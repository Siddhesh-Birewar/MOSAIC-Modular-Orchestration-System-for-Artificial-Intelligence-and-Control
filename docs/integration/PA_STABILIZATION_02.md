# PA-STABILIZATION-02

Baseline `b072a7d` on `feature/personal-alpha-native-shell`. This update supplements the [56-item defect register](PA_STABILIZATION_01.md).

| Area | Implemented | Verification still open |
| --- | --- | --- |
| Shell | Interactive Home and native orb retain the original particle renderer. Functional workspaces occupy the width beside the sidebar, with the face and halo on an inert, dimmed ambient layer. | Native appearance, resize, compositor behavior, reduced motion and transition cost. |
| Chat | Dedicated thread and composer, searchable history, compact controls and resource recovery. The canonical first user message provides the private conversation title. | Long rendered conversations, selection, source opening and scrolling in WKWebView. |
| Productivity | Notes reader and revision inspector, Capture review and recent recordings, Learning subject details, Calendar task agenda, collection cards and organized Settings. | Physical Capture, missing lecture sentences, Notes save and restart. Calendar uses existing task and reminder data. Standalone events remain unsupported. |
| Resources | Exact latest rejection and independent refreshed advisory. An authenticated control releases the idle MOSAIC-owned Kokoro worker when eligible. It reports busy when work is pending. | Actual memory recovered and cold/warm peak allocation. No budget or protected-reserve change. |
| Voice | Stop invalidates in-flight wake claims. Master-off can retry an ended-track receipt. Bounded English, Hindi and Hinglish privacy commands run before inference. The detected language and rejected recognition remain distinguishable from routing. | Physical cancellation, privacy indicator, Siri coexistence, and Hindi and Hinglish recognition. |
| Display | Apply the current personal capture preference to the destination native window on reparent. The default remains protected. | Short native recording in both hosts. The owner reported a grey prior recording and successful screenshots. The recording cause remains unconfirmed. |

The common workspace layout had reserved a particle column for functional screens. The new layout separates the retained presence stage from the interactive content and uses installed system fonts. The voice defect addressed in code was a wake claim that could finish after Stop and enter the action path. The new generation check invalidates its result. Track cleanup still requires verified ended-track evidence before releasing the WebView lease.

## Resource evidence

The owner reported 7.15–7.16 GiB available against 7.50 GiB required, a 0.34–0.35 GiB shortfall. The cold threshold includes a 3 GiB provisional model estimate, a 0.5 GiB request allowance and 4 GiB protected host memory before other reservations.

A separate four-second development-host read-only sample measured 24 GiB total, 9.55 GiB available, 5.19 GiB compressed, normal macOS memory pressure, and zero additional swapouts or pageouts. The separate local Ollama residency query returned no resident models. Indicative process RSS values were 52 MiB native shell, 53 MiB FastAPI, 58 MiB Next.js and 48 MiB Ollama runtime. These process values overlap unified memory and must remain separate. This was a point sample. WebView and GPU memory, Whisper, Kokoro, embedding and OCR workload peaks, and actual memory reclaimed by release were unmeasured. No new model runs support changing the current budget.

## Owner verification

1. Launch the rebuilt disposable inspection profile with synthetic content. Resize the dashboard, collapse and expand navigation, and move between Home, Chat, other workspaces and the floating orb. Confirm that a long Chat thread scrolls independently and that code, tables, resource actions and the last message remain reachable.
2. Review a short synthetic Capture in Raw, Cleaned and Structured Notes. Save one note, reopen it from Notes and verify its provenance. Restart only in an explicitly approved persistent test session when validating durability. Use the prior lecture procedure to test a suspected missing sentence with retained synthetic audio.
3. Try Stop during wake follow-up and during playback. Test microphone master-off while listening and verify the macOS indicator goes out after other microphone users are idle. Verify Siri separately with passive wake disabled and enabled. Test one bounded Hindi command and one Hinglish command, checking recognized wording before interpreting a routing failure.
4. With synthetic content, test a screenshot and a short screen recording separately. Enable screen capture explicitly and record first the dashboard, then the orb after reparent. Play the files back and record the selected capture source. Restore the preferred privacy setting. Compare full-display recording and window recording only if the selected capture tool supports both.

The inspection profile is described in [native inspection](INDEPENDENT_PRODUCT_CONTROLS.md#pa-repair-01-owner-verification).

## Automated verification

TypeScript, 159 frontend integration tests, 189 focused backend tests and 9 Rust tests passed. The production Next.js and debug native builds passed in separate build directories. The real cached neural-worker test was excluded. Native rendering and physical acceptance require the owner checks above.
