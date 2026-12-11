# I11 native personal alpha feasibility — 20-topic guide

**2026-12-10 native owner follow-up (topics 1–20 below):** the owner reported working orb Listen, failed Arm Hey MOSAIC, and short-note text in Chat but absent from Notes. The [orb UI](../../../frontend/particle-preview/components/mosaic-dashboard.tsx) hides Arm while keeping Listen. [Voice note saving](../../../frontend/particle-preview/lib/voice/note-save.ts) now waits for an I05 record-ID receipt and the orb offers View Notes. These are source and synthetic fixture changes; the previous native app was closed and the branch rebuilt after the owner said the test was finished. No fresh native launch, owner-record inspection, microphone, inference or playback occurred in this follow-up. A new synthetic owner check needs separate launch approval; do not infer that wake works.

**2026-12-09 personal-data profile continuation (topics 1–20 below):** the existing [owner launcher](../../../scripts/acceptance/i11_native_owner_launch.py) now offers an explicit `--desktop --personal-data` profile. The [supervisor](../../../scripts/acceptance/i11_native_services.py) retains temporary service credentials and runtime files while choosing the exact owner-held [database path](../../../scripts/native/personal_path.py); the [backend acceptance profile](../../../scripts/acceptance/i11_native_real_backend.py) checks that path and trusted desktop identity again. Symlinks and unsafe app directories fail closed in [synthetic security tests](../../../scripts/acceptance/test_i11_native_real_backend.py). The default launch remains disposable. Source and fixture verification do not prove a native restart or backup; no existing owner database was opened, and no old temporary notes were migrated. Rebuild by patching the synthetic home path in a fixture, launching only the reviewed service profile, and checking that the selected database matches the exact path. Owner approval is required for each actual native launch.

**2026-12-09 halo allocation continuation (topics 1–20 below):** the existing adaptive tier changed a shader quality input but did not resize the [silver canvas](../../../frontend/particle-preview/components/silver-particle-halo.tsx) until element dimensions changed. The current resize path now responds to scale changes, including the existing Efficiency graphics choice, without rebuilding particles or resetting orbit time. The pure [fixture](../../../frontend/particle-preview/tests/halo-canvas-size.test.mjs) calculates a 48.2% backing-pixel reduction at 1440×900/DPR 2. Native appearance, GPU/unified-memory effect and repeated model/voice workload comparison remain unmeasured after the prior warning-pressure preflight stop. This is a rendering allocation correction, not a revised admission policy or completed I11 milestone.

**Second owner-approved entry sample:** the newly approved benchmark stopped before native launch at 5.53 GiB available with warning macOS pressure, one pageout and zero swapouts in four seconds. This does not measure the new halo's host impact or Qwen/Whisper/Kokoro peaks. [Measurement record](../BENCHMARK_HISTORY.md).

**2026-12-09 resource continuation (topics 1–20 below):** an owner-authorized 60-second [Qwen preflight](../../../scripts/acceptance/i02_owner.py) in the isolated native worktree stopped at warning pressure and 4.99 GiB available, below the unchanged 7.50 GiB cold gate. A separate read-only [sampler](../../../scripts/native/resource_sample.py) labeled the already-running native shell, FastAPI and Next RSS but could not attribute WKWebView/GPU or prove a rendering saving. No native launch, context/KV allocation, physical microphone, model inference, owner-data access or before/after comparison occurred during this sprint. The owned [Kokoro worker](../../../backend/app/voice/neural.py) release improvement is fixture tested; the 20-topic native architecture and security discussion below remains applicable. Persistent native storage stays disposable pending explicit durable-data review.

## Core usability follow-up — owner gated

1. **Problem:** Focus switched to Chat on submit/voice, orb dragging did not move, and resource protection repeatedly deferred normal use (owner report).
2. **Necessity:** the current workspace must show its own request outcome, the orb must move independently of Listen, and admission limits must be explainable.
3. **Prerequisites:** preserve the one-WebView native shell, private Chat, Bella, automatic endpoint and existing resource guards.
4. **Technologies:** React [MosaicDashboard](../../../frontend/particle-preview/components/mosaic-dashboard.tsx), shared [Chat state](../../../frontend/particle-preview/components/chat/state.tsx), Tauri [assistant](../../../src-tauri/src/assistant.rs), and Python [ResourceManager](../../../backend/app/resources.py).
5. **Selection rationale:** reuse the existing conversation and native window drag API instead of creating another chat engine or window implementation.
6. **Alternatives/trade-offs:** a Tauri drag region was previously tried in code; the installed macOS Tao implementation can return drag success without a current event. A bounded pointer-position fallback adds control validation and still needs physical verification.
7. **Data flow:** Focus text/voice → shared Chat/VoiceSession → [FocusConversation](../../../frontend/particle-preview/components/chat/focus-conversation.tsx); grip pointer → [nativeDragControl](../../../frontend/particle-preview/lib/native-assistant.ts) → native orb position.
8. **Algorithm:** require 7 CSS-pixel movement before drag updates; validate signed coordinate bounds and exact operation; scale screen delta to physical window coordinates. Cold Qwen admission remains 3,072+512+4,096=7,680 MiB with zero active reservations.
9. **Chronology:** owner report → source trace → keep Focus presentation → add shared Focus results → inspect native drag callback → add bounded position fallback → record read-only resources → request owner check.
10. **Important code:** [submitMessage/toggleMicrophone](../../../frontend/particle-preview/components/mosaic-dashboard.tsx), [drag_control](../../../src-tauri/src/assistant.rs), and [sequential reservation test](../../../backend/tests/test_resources.py).
11. **Communication:** Focus shows streaming answers, actionable errors, approvals, Stop and draft recovery; native diagnostic names contain no pointer coordinates or private content.
12. **Commands:** run focused test/build commands in [command reference](../COMMAND_REFERENCE.md); the [owner procedure](../../integration/I11_NATIVE_REAL_ACCEPTANCE.md#core-usability-owner-session--six-checks) alone launches the app/devices.
13. **Error/root cause:** unconditional navigation caused the Focus defect; asynchronous native drag can report `Ok` without actual motion. The owner's specific resource rejection stage is still unmeasured.
14. **Measurements:** three read-only four-second samples had 5.83–6.01 GiB available, warning pressure and zero new swapouts/pageouts. They are not cold/warm peaks or savings; see [benchmark history](../BENCHMARK_HISTORY.md).
15. **Security:** same local private grants, exact native controls and 4 GiB host reserve remain. No shell, broad filesystem IPC, model download or automatic inference.
16. **Tests:** Focus source regressions, Rust protocol/position arithmetic, backend sequential reservations and deterministic actions; physical Focus/drag/Bella remain pending.
17. **Git evidence:** this follow-up begins after `643f53a` on `feature/personal-alpha-native-shell`; no main merge/tag before manual verification.
18. **Limitations:** WKWebView/GPU memory, model/worker cold and warm peaks and real orb motion are unmeasured. No Eco/Performance admission policy is justified yet.
19. **Rebuild exercise:** start from the old `setMode('chat')`, observe the source regression test fail, then restore Focus presentation and trace the shared response panel.
20. **Educational idea:** illustrate the difference between an API reporting drag success and an observed window-position change; label fixture and physical evidence separately.

## Bounded desktop actions — implementation verified, owner gate open

1. **Problem:** a visible Chat or orb could answer with model text but could not prove a requested desktop action happened.
2. **Prior baseline:** the original [tool executor](../../../backend/app/tools/executor.py), [system tools](../../../backend/app/tools/builtin/system.py), application allowlist and Music plugin existed. The floating window foundation was pushed at `248d87d`.
3. **Chronology:** preserve the existing WIP, finish the orb/endpoint foundation, then add [intent routing](../../../backend/app/desktop_actions.py), a narrow backend API, a private Next route and shared Chat/orb decisions.
4. **Inputs:** exact reviewed phrases and bounded text; `route_intent` does no device or model work.
5. **Types:** Pydantic `Submit`/`Decision` and `MusicControl` validate action arguments before `ToolExecutor.invoke`.
6. **Transport:** [Next's action route](../../../frontend/particle-preview/app/api/desktop/action/route.ts) accepts the existing private Chat grant and forwards only two fixed backend paths.
7. **Authorization:** backend tickets are short-lived, single-use and tied to a hash of that grant; app launches also require an explicit launch allowlist plus fresh approval.
8. **Execution:** registered tools alone perform host reads, reviewed `/usr/bin/open` or fixed Music JXA; no user text becomes a script.
9. **Music scope:** [fixed script](../../../backend/app/plugins/music_control.js) searches the local Music library, not the Apple Music online catalog.
10. **Results:** the backend appends a canonical turn only after a verified or explicitly unverified tool result; Music playback is never claimed from a mere request.
11. **Voice:** the same [Chat controller](../../../frontend/particle-preview/components/chat/state.tsx) is used by voice and orb; Speaking remains driven by real playback, not tool dispatch.
12. **Alternatives:** model-directed tools were avoided for exact commands because they would add inference cost and could invent an action. The trade-off is narrow phrase coverage.
13. **Failure handling:** denial, expiry, wrong scope, disabled plugin, absent track and malformed receipts are explicit; a draft is retained for recoverable failures.
14. **Tests:** [backend fixtures](../../../backend/tests/test_desktop_actions.py) cover no-inference reads, approvals and canonical history; [Next fixtures](../../../frontend/particle-preview/tests/desktop-actions.test.mjs) cover boundary, projection and replay.
15. **Measurements:** no action latency, Music sound or memory saving was measured. A passing fixture is not a physical acceptance result.
16. **Failed checks:** a Next build failed on an exported two-argument route handler; a Python fixture imported outside its patched disposable environment. Both were corrected and rerun.
17. **Security:** default filesystem roots remain empty; the acceptance application allowlist starts empty; Music starts disabled and requires separate enable and operation decisions.
18. **Git evidence:** work started from `6699bfe`, recovered Phase 1 as `248d87d`; this action slice remains a separate reviewed checkpoint until committed and pushed. No main merge or tag is justified by fixtures.
19. **Rebuild exercise:** write a tiny parser for only `Battery status`, pass a synthetic tool result through a one-use ticket and prove a wrong scope cannot consume it.
20. **Teaching idea and next gate:** show the safe read versus approved app action with disposable history; owner must verify native controls, macOS consent, physical Music output and Bella speech before calling this complete.

## 2026-12-07 trusted session and shared product experience — 20-topic follow-up

1. **Problem:** the working native voice/chat path still required two long unlocks and exposed developer controls throughout the application.
2. **Necessity:** ordinary Chat/Notes navigation should use one trusted local launch while preserving separate internal authorities.
3. **Prerequisites:** permanent native worktree at `90c1cea`; existing Keychain, Next, FastAPI, Ollama, Whisper and Kokoro installations. Owner confirms earlier audible Bella, without cancellation/performance evidence.
4. **Technologies:** existing Python `ctypes`/Security.framework, Rust/Tauri cookie store, Node crypto, typed React adapters and the existing `VoiceSession`.
5. **Selection rationale:** reuse the same frontend/server transports, backend and neural worker. No second frontend, static-export conversion or new voice engine.
6. **Alternatives/trade-offs:** retaining two manual unlocks preserves developer tests but is inconvenient for normal use. A persistent owner DB or biometric lock would require additional storage/signing/security work; neither is silently enabled.
7. **Architecture/data flow:** [owner launcher](../../../scripts/acceptance/i11_native_owner_launch.py) → [Keychain identity](../../../scripts/native/keychain.py) → fresh native cookie → [server authority check](../../../frontend/particle-preview/lib/integration/desktop-session.ts) → separate Chat/productivity grants. Backend bearer credentials stay server-side. Text and microphone share canonical conversation → Kokoro → playback events.
8. **Algorithms/mathematics:** derive a new launch credential using HMAC-SHA256 with fresh 32-byte random input; scopes expire after 15 minutes and native authority after at most eight hours. Cold Qwen admission remains 3072+512+4096=7680 MiB; warm admission remains 4608 MiB. These are budgets, not measured allocations.
9. **Chronology:** record owner Bella confirmation (`86910e9`); add scoped native provisioning/cleanup (`025faaf`); simplify navigation and connect shared conversation/read lists (`7a13d49`); preserve Demo boundaries/presence labels (`9fddae7`); run fixtures/builds/browser checks and record remaining owner gates.
10. **Important code:** [native shell](../../../src-tauri/src/main.rs), [desktop validator](../../../frontend/particle-preview/lib/integration/desktop-session.ts), [SettingsWorkspace](../../../frontend/particle-preview/components/settings-workspace.tsx), [useVoiceLive](../../../frontend/particle-preview/components/voice/use-voice-live.ts), [VoiceSession](../../../frontend/particle-preview/lib/voice/session.ts), [productivity planner](../../../frontend/particle-preview/lib/productivity/operations.ts).
11. **Communication:** exact reviewed origins/client headers, fixed Next operations and projected responses. Normal errors are concise; audio/provider/resource details move under Settings → Advanced → Diagnostics. No private text/audio/credential logging.
12. **Commands:** see [consolidated owner procedure](../../integration/I11_NATIVE_REAL_ACCEPTANCE.md#trusted-desktop-follow-up--disposable-data) for build and `--desktop --voice`. `scripts/native/desktop_check.py` uses only fixture services; `resource_sample.py` only observes. All run from the permanent worktree with its venv.
13. **Errors/root causes:** profile/proxy voice overrides were already corrected. This task found SIGTERM cleanup risk, corrected a fixture backend-readiness race and a sampler method-name error. The historical occupied-port source remains unknown; no unrelated PID may be terminated.
14. **Performance experiments:** one four-second existing-process sample: 6.55 GiB available, normal pressure, CPU 10.1%, zero additional pageouts/swapouts. Rendering conditions and WebView/GPU attribution were unverified. Separating readiness from speaker synthesis prevents an unnecessary synthesis action by construction; it does not establish RAM savings.
15. **Security:** native cookie never appears in injected JavaScript/URLs, and scope headers alone fail. Lock/expiry reject future scoped operations; app exit destroys isolated cookie/runtime stores. Narrow filesystem/tool permissions, resource admission, fixed service identities and release prohibition remain. Keychain consent/native-cookie delivery, signed-app ACLs and persistent owner storage require owner/security acceptance.
16. **Tests:** 84 frontend, 168 focused Python/backend and four Rust tests passed; Next/TypeScript and Rust builds passed. Legacy I02 HTTP fixtures cover auth/stream/deferral/cancel. New desktop HTTP fixtures cover scoped refresh/CRUD/revocation. Isolated Chrome checked activity navigation and no normal sample-data/password prompts; no real model or audio was invoked.
17. **Git evidence:** original successful native checkpoint remains an ancestor; work stays on `feature/personal-alpha-native-shell`. Manual gates remain open, so no main merge or completion tag.
18. **Limitations:** collection data are temporary; incognito native preference persistence ends on close. Optional native biometric lock, privileged mutations, Capture bridge, reminders, OCR/RAG, project/MCP/Music execution, controlled cold/warm/component benchmarks and minimize/production packaging remain open.
19. **Rebuilding exercise:** inject a wrong cookie, expired launch time or Chat scope in the productivity adapter; prove no data request reaches FastAPI. Cancel typed/read-aloud generation and confirm late audio cannot start Speaking.
20. **Educational content:** diagram one trusted launch with separate scopes, then show the same canonical conversation accepting text/microphone and playback-driven Speaking. Use disposable records and distinguish fixtures from actual audible evidence.


**Status:** isolated Tauri debug spike; owner and production acceptance open.
The [secure native follow-up](../../spikes/I11_SECURE_DESKTOP_INTEGRATION.md)
updates all 20 topics below with owner evidence, security checks and the failed
minimize probe. It does not advance the milestone gate.
Read the [measured record](../../spikes/I11_PERSONAL_ALPHA_NATIVE.md) and the
[desktop ADR](../../architecture/I11_DESKTOP_SHELL_ADR.md). Base revision:
personal alpha `5963925`.

1. **Problem:** The candidate was browser-tested but had no actual macOS shell evidence.
2. **Necessity:** A native window must render the same frontend before investing in floating orb, packaging or process supervision.
3. **Prerequisites:** Verified `5963925`, owner-installed Rust/arm64 target, selected Command Line Tools and SDK, local Node, and a disposable 127.0.0.1 frontend.
4. **Technologies:** Tauri 2/Rust, macOS WKWebView, the existing Next.js/React app, Cargo tests and an isolated Chrome control. [Cargo manifest](../../../src-tauri/Cargo.toml).
5. **Selection rationale:** A small Tauri host tests WebKit compatibility while preserving Next server routes and the existing Python backend boundary.
6. **Alternatives/trade-offs:** A static Next export cannot run the current dynamic API routes. Electron would use a bundled Chromium runtime; this spike does not measure Electron. Tauri reused the UI but showed lower frame cadence in one run.
7. **Architecture/data flow:** The native [window builder](../../../src-tauri/src/main.rs) opens fixed 127.0.0.1:3162. Next still owns request-time same-origin transport; the intentionally absent Python backend yields disconnected fixture UI. No native command reaches the page.
8. **Algorithms/mathematics:** [allowed_navigation](../../../src-tauri/src/main.rs) checks scheme, exact IPv4 host, port and empty userinfo. The [frame probe](../../../src-tauri/scripts/frame-probe.js) computes FPS from summed `requestAnimationFrame` intervals, median and p95 from sorted intervals. RSS is not added to unified-memory availability.
9. **Chronological implementation:** Verify tools; create a worktree from `5963925`; add fixed-origin Tauri window; resolve missing icon; correct malformed test URL; build; launch the unchanged production Next app; capture full/orb/compact native views; compare frame cadence and inspect minimized CPU.
10. **Important code:** [main](../../../src-tauri/src/main.rs) creates the WebView and denies new windows; [allowed_navigation](../../../src-tauri/src/main.rs) confines origin; [tick](../../../src-tauri/scripts/frame-probe.js) collects optional timing. The existing [dashboard](../../../frontend/particle-preview/components/mosaic-dashboard.tsx) owns the face/orb mode and one halo.
11. **Communication:** The [spike record](../../spikes/I11_PERSONAL_ALPHA_NATIVE.md) labels screenshots, measurements and remaining checks. No private prompts, credentials or owner records were logged.
12. **Commands:** From repository root, `cargo test --manifest-path src-tauri/Cargo.toml` and `cargo build --manifest-path src-tauri/Cargo.toml`. From `frontend/particle-preview`, build Next and start it on 127.0.0.1:3162 with unavailable backend port 18978; exact command is in the [shell README](../../../src-tauri/README.md).
13. **Errors/root causes/solutions:** The first Tauri macro build lacked `icons/icon.png`; copying the existing app icon fixed it. The first URL test used a syntactically invalid port, so the malicious-host fixture was corrected. Initial CUA selection/capture failed before the window was ready; a later native window capture succeeded. Terminal screen capture did not export a file.
14. **Performance experiments:** Matched 1440×868 CSS/2× runs recorded Chrome 54.1/55.2/55.1 FPS and WebKit 23.2/42.8/46.3 FPS, with source/limits in the [record](../../spikes/I11_PERSONAL_ALPHA_NATIVE.md). Short minimized WebKit CPU snapshots remained high; no efficiency advantage is claimed.
15. **Security:** The [capability list](../../../src-tauri/tauri.conf.json) is empty and the WebView denies permission requests/downloads. No shell, filesystem, microphone, token, public listener, model or owner data was enabled. Capture protection is off only for disposable screenshots. The fixed port still requires app-owned server identity in production.
16. **Testing:** The Rust origin unit test and native build passed. The unchanged Next build passed. Native AX/screenshot observations showed face, orb, halo, synthetic Notes and compact resize; native reduced-motion and actual blocked navigation remain unverified.
17. **Git evidence:** Worktree branch `feature/personal-alpha-native-shell` began at `5963925`; the source and documentation stay isolated from main/candidate. No milestone merge/tag is authorized while manual gates remain open.
18. **Limitations:** The debug shell neither starts nor cleans up Next/Python, signs a bundle, saves native PNGs, validates a native CSP, nor closes I02/I03/I04/I05 gates. One run cannot establish representative hardware performance.
19. **Rebuilding exercise:** Start a disposable local Next server, run the fixed-origin test, open the Tauri window, compare its AX tree with the browser, and check the two `requestAnimationFrame` distributions without adding RSS to available memory.
20. **Educational content idea:** Show the same face and rose orb in Chrome and WKWebView, then explain why a native wrapper that looks correct can still have a minimized CPU problem. Use only synthetic content and label the frame samples as one-run observations.

## Follow-up at the current branch (2026-12-06)

The original 20 topics above describe checkpoint `9d72f2a`. This update is
unreleased work. Read the [bounded follow-up record](../../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md)
before using its measurements or instructions. Its source links describe this
branch, not the earlier checkpoint.

1. **Problem:** The first native run exposed slow combined-face cadence and two short high-CPU minimized snapshots.
2. **Necessity:** A native shell must preserve the approved visuals while stopping unnecessary hidden work and owning its local services.
3. **Prerequisites:** The verified personal alpha frontend, existing temporary Python runtime, local Next build, Rust target and disposable loopback ports. Real mode also requires a running local Ollama with installed Qwen3 1.7B and two new distinct unlocks.
4. **Technologies:** WKWebView, Tauri 2, WebGL, Next, FastAPI, Python subprocesses and HMAC-SHA256; see the [supervisor](../../../scripts/acceptance/i11_native_services.py).
5. **Selection rationale:** Keep the current server-side transport and a fixed-executable local test instead of changing the app architecture during a rendering spike.
6. **Alternatives/trade-offs:** `texSubImage2D` was measured and reverted; disabling masks improved FPS but violated occlusion. Electron was not installed or measured.
7. **Architecture/data flow:** [Rust](../../../src-tauri/src/main.rs) starts the selected debug supervisor mode, waits for authenticated readiness, then opens exact 127.0.0.1:3162/native. The [supervisor](../../../scripts/acceptance/i11_native_services.py) binds both listeners and passes inherited sockets. Fixture uses synthetic backend; explicit real mode uses [actual FastAPI](../../../scripts/acceptance/i11_native_real_backend.py), Ollama metadata and a temporary SQLite database. No fallback crosses modes.
8. **Algorithms/mathematics:** [silhouetteIntervalMs](../../../frontend/particle-preview/lib/orb/mask-cadence.ts) selects 180 ms at rest and 66 ms during movement. Readiness proofs are HMAC over service kind and random nonce. Real admission retains 3,072 MiB provisional model + 512 MiB request + 4,096 MiB host reserve = 7,680 MiB cold requirement before other reservations; process RSS is not added to host available memory.
9. **Chronology:** Add numeric probes; isolate face, orb and halo; test/revert failed rendering alternatives; retain cadence adjustment; add visibility, readiness and cleanup; record owner fixture checks; add inherited listeners, CSP and failure views; verify synthetic denials; record failed minimize probe; add explicit real mode, validate actual Ollama/model metadata, observe native real label and test disposable productivity without inference.
10. **Important code:** [createOrbEngine](../../../frontend/particle-preview/lib/orb/orb-engine.ts) updates the mask; [decorativeRenderingPaused](../../../frontend/particle-preview/lib/native-lifecycle.ts) gates renderers; [native readiness](../../../frontend/particle-preview/app/api/native/ready/route.ts) proves Next; [acceptance_settings](../../../scripts/acceptance/i11_native_real_backend.py) fixes the model/profile/data boundary; [ResourceAssessmentNotice](../../../frontend/particle-preview/components/chat/resource-deferred-notice.tsx) shows pre-submit numbers.
11. **Communication:** The [lifecycle record](../../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md) labels observed samples and failed experiments; the [owner procedure](../../integration/I11_NATIVE_REAL_ACCEPTANCE.md) separates actual read-only backend evidence from pending generated text. Diagnostics contain counts/categories, not credentials or prompts.
12. **Commands:** Use the [command reference](../COMMAND_REFERENCE.md) and [owner launch](../../integration/I11_NATIVE_REAL_ACCEPTANCE.md) from the isolated worktree. Run focused Python unit tests, `npm run test:integration`, Next build and `cargo test --locked`; the owner launcher prompts securely and does not initiate inference.
13. **Errors/solutions:** A later real `minimize()` probe again returned success without changing the native flag or stopping draws; the CPU gate stays open. An `about:blank` error window was blank; a data URL trial was removed. A [bundled static page](../../../src-tauri/error-pages/index.html) now gives an accessible startup failure, and a [crash alert](../../../src-tauri/scripts/service-failure.js) appears on owned-service exit.
14. **Performance:** Sampled native face cadence improved from 13.1/17.2/32.6 to 38/47.6/46.9 FPS after the mask change; Chrome face was 60/60/60. The [measurement record](../../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md) gives conditions and limitations.
15. **Security:** Fresh child-only secrets, exact `/native` navigation, empty capability list and release-disable guard preserve the boundary. Actual WKWebView probes denied external navigation, new windows, downloads and location; [nonce CSP](../../../frontend/particle-preview/proxy.ts) rendered the existing UI. Real mode keeps app-owned listeners, expiring distinct unlocks, temporary database, empty filesystem roots, no automation/voice warmup and no fixture fallback. Signed packaging and owner real-chat acceptance remain open; no owner data was used.
16. **Testing:** Rust origin tests, Python identity/collision/asset/profile tests, frontend fixture tests, typecheck/build and disposable service checks passed. Actual local real mode returned contract 1.0.3 and an authenticated resource assessment; synthetic private unlock/CRUD/revocation passed without inference. Native WebView showed the real-mode title and locked Chat. Owner streaming, native minimize, reduced motion and active-chat continuity remain open.
17. **Git evidence:** This follow-up stays on `feature/personal-alpha-native-shell`; owner evidence is `bdc3165` and the debug security implementation is `5aa1161`. Manual owner acceptance is outstanding, so no merge/tag.
18. **Limitations:** Owner-machine runtime paths, fixed debug ports, unsigned assets and unresolved native minimize signaling prevent production use. Real mode is owner-controlled and disposable; its grants end with Next and its database is temporary. The latest advisory was resource-blocked; no visible model stream is claimed. The [packaging checklist](../../spikes/I11_SECURE_DESKTOP_INTEGRATION.md) is preparation only.
19. **Rebuilding exercise:** With synthetic data, repeat a wrong HMAC proof, missing runtime, separate unlock, note revision and confirmed memory deletion check. Then inspect the real-mode advisory without sending a model request. Keep the prior mask-cadence exercise separate.
20. **Educational idea:** Show why an actual backend connection and a passing disposable CRUD check still do not prove streamed model acceptance; explain an advisory 7.5 GiB cold requirement versus a changing host-memory reading.

## Permanent workspace recovery after restart (2026-12-06)

The follow-up's 20 topics remain the I11 guide; this recovery updates its
prerequisites, implementation chronology, commands, tests, security and Git
evidence. The original `/private/tmp` checkout and venv disappeared after the
owner restarted macOS. The original persistent repository at `~/Projects/MOSAIC`
had unrelated local changes, so `git fetch` and `git worktree add` restored the
pushed native checkpoint `baea872` at
`~/Projects/MOSAIC-worktrees/personal-alpha-native` without changing that
checkout. Four registered temporary worktrees were pruned only after their
paths were verified missing; no branch was reset. The ignored Python
`backend/.venv` was recreated from [pyproject.toml](../../../backend/pyproject.toml)
and 350 frontend packages were reused from the tracked
[pnpm lockfile](../../../frontend/particle-preview/pnpm-lock.yaml). There is no
Python lockfile, so its manifest bounds, rather than exact historical package
versions, define the recovered environment.

The [Rust supervisor launch](../../../src-tauri/src/main.rs) now resolves
`backend/.venv/bin/python` under its compiled worktree instead of a temporary
absolute path. It still requires a real venv directory and canonical Homebrew
Python 3.14 executable. The [owner launcher](../../../scripts/acceptance/i11_native_owner_launch.py)
remains repository-relative. Next and Rust builds, 10 native Python checks,
85 focused backend tests, 57 frontend integration tests and 2 Rust tests passed.
A disposable no-inference launcher smoke reached `/native` with the real-mode
label and cleaned up both owned listeners. This is not a chat or performance
measurement. A test that overlapped the first Next build failed before
`.next/BUILD_ID` existed and passed when rerun after the build. Owner visible
streaming and native minimize acceptance remain open. Use the
[current command](../../integration/I11_NATIVE_REAL_ACCEPTANCE.md), not the
historical temporary paths above. A rebuilding exercise is to recreate only
ignored dependencies after cloning the pushed branch; never commit unlocks or
temporary SQLite. A teaching post can explain how Git restores source but a
lockfile or manifest is needed to recreate dependencies.

## Floating assistant follow-up after `6699bfe` — acceptance open

**2026-12-09 evidence correction:** the owner has now confirmed appearance, dashboard hide/restore, click-to-listen and automatic speech endpoint stopping. Drag, pin/hide controls under the new grip, Bella speech from the orb and standby after failure remain unverified. This updates topics 11, 14, 16 and 18 below; the older wording is the historical checkpoint, not the current acceptance statement.

**Historical implementation continuation (topics 1–10, 13 and 15):** the earlier pointer-down URL drag request fired before movement and discarded native errors. A Tauri drag-region/capability revision was fixture-checked but did not fix the owner's drag. The current [grip](../../../frontend/particle-preview/components/mosaic-dashboard.tsx) uses a bounded [native control](../../../src-tauri/src/assistant.rs) with movement observation; [on_navigation](../../../src-tauri/src/main.rs) reports only fixed action names. There is a separate hit area so dragging does not start listening. No second renderer, arbitrary shell bridge or microphone capability was added.

**Checks, evidence and rebuilding (topics 12, 14, 16–20):** `cargo test --manifest-path src-tauri/Cargo.toml` passed five tests and `cargo build` succeeded; Next typecheck/build passed. A read-only four-second host sample measured 6.27 GiB available, normal pressure and zero new pageouts/swapouts; it did not measure drag latency or idle WebView GPU cost. The branch remains unreleased pending the [three owner checks](../../integration/I11_NATIVE_REAL_ACCEPTANCE.md#orb-and-memory-follow-up--three-owner-checks). In a disposable fixture, compare a click on the orb with a drag from the grip and verify only the former starts a voice request; explain why a native permission can be narrow while its physical behavior still needs owner confirmation.

1. **Problem:** the approved in-window Orb did not give the owner a usable assistant with the dashboard hidden.
2. **Necessity:** one compact native presence should retain the same conversation, voice and service state.
3. **Prerequisites:** the existing trusted desktop debug session and app-owned loopback services; physical microphone and shortcut checks remain owner-controlled.
4. **Technologies:** existing Tauri 2/WKWebView, tray support, native macOS transparency, fixed Carbon shortcut and the existing Next renderer; no model or package was installed.
5. **Selection rationale:** move one WebView with [Presentation::control](../../../src-tauri/src/assistant.rs) rather than opening another React/browser session.
6. **Trade-off:** reparenting retains state but exposed a native sizing defect; a second WebView would duplicate renderer, session and audio state.
7. **Data flow:** menu/shortcut or fixed `mosaic-assistant://control/...` navigation → native control → one WebView in dashboard/orb host → existing Chat and VoiceSession.
8. **Algorithm:** cache the target window's physical bounds before reparenting, restore them after the move and resize the WebView to the same bounds. The speech endpoint is detailed in the [I03 guide](I03_VOICE.md).
9. **Chronology:** inspect WIP → add exact-mode Listen override and pin synchronization → build/test → run isolated native fixture → observe cropped 1440×900 viewport → restore target size → rerun at 330×370.
10. **Source:** [native host/control](../../../src-tauri/src/assistant.rs), [dashboard](../../../frontend/particle-preview/components/mosaic-dashboard.tsx), [native presentation hook](../../../frontend/particle-preview/lib/native-assistant.ts), and [orb engine](../../../frontend/particle-preview/lib/orb/orb-engine.ts).
11. **Communication:** the owner has not yet confirmed appearance, drag, menu, shortcut or automatic spoken turns. Frame-probe numbers are not screenshots or physical acceptance.
12. **Commands:** from the permanent worktree, use `cargo test --locked --offline --manifest-path src-tauri/Cargo.toml`, `cargo build --locked --offline --manifest-path src-tauri/Cargo.toml` and `(cd frontend/particle-preview && pnpm run test:integration && pnpm run typecheck && pnpm run build)`; the owner launcher is in [command reference](../COMMAND_REFERENCE.md).
13. **Error and solution:** WKWebView reparent enlarged the orb host to 2880×1800 physical pixels; retaining/restoring the pre-move 660×740 size fixed the CSS viewport. A separate React handler could pass a click event as an automatic-mode argument; an explicit `start()` wrapper fixed it.
14. **Measurements:** fixture frame probe gave three approximately 60 FPS ten-second samples at 330×370 CSS pixels and DPR 2. CPU, memory, GPU, physical audible time and comparative savings are unmeasured.
15. **Security:** control URLs have a fixed whitelist, no arbitrary path/parameter, no shell bridge, no second service stack and no microphone permission in fixture mode. Pinning is opt-in and session-only.
16. **Tests:** 88 frontend, 43 focused backend tool/plugin and five Rust tests passed, plus Next and Rust builds. The disposable fixture listeners closed on exit. Owner-device checks remain open.
17. **Git evidence:** work started from `feature/personal-alpha-native-shell@6699bfe`; this is an unreleased follow-up awaiting its own commit and push. No main merge or tag is justified.
18. **Limits:** actual native screenshot, owner shortcut/menu/drag/voice, minimized CPU, signed packaging and durable preferences are still pending.
19. **Rebuilding exercise:** in a disposable fixture, log the host/view physical size before and after moving the WebView; remove the target-size restoration temporarily only in an isolated copy to reproduce the crop, then restore it and rerun.
20. **Teaching idea:** use the failed and corrected viewport values to explain why a native window can be small while its embedded web content still uses dashboard geometry.


**2026-12-11 owner-session continuation (topics 1–20 above):** native acceptance on base 9b14bc5 exposed a dropped app-selection environment handoff. [forward_application_selections](../../../src-tauri/src/main.rs) forwards a bounded value to canonical supervisor validation; [session-only launcher selection](../../../scripts/acceptance/i11_native_owner_launch.py) leaves saved permissions intact. [Numeric timing projection](../../../frontend/particle-preview/lib/voice/timing-transport.ts) rejects content and retains eight bounded reports under the existing private boundary. Synthetic results: 135 frontend, 11 Python and 7 Rust tests, both builds pass; no physical run yet. The already-running owned session is temporary/older and is preserved pending owner closure consent; its DB was privately snapshotted without record inspection. Rebuild exercise: mock a selected app, clear the native child environment, and verify the exact value reaches canonical validation with no action execution. Trade-off: diagnostics POSTs add unmeasured local observation overhead. Initial nonce/path-alias validation rejections are recorded in the journal. Owner audible timing, tasks/notes visibility, cleanup and later restart remain gates; no completed milestone/tag.
