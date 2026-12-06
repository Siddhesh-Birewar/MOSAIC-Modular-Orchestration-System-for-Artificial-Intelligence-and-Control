# I11 native personal alpha feasibility — 20-topic guide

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
3. **Prerequisites:** The verified personal alpha frontend, existing temporary Python fixture runtime, local Next build, Rust target and disposable loopback ports.
4. **Technologies:** WKWebView, Tauri 2, WebGL, Next, FastAPI, Python subprocesses and HMAC-SHA256; see the [supervisor](../../../scripts/acceptance/i11_native_services.py).
5. **Selection rationale:** Keep the current server-side transport and a fixed-executable local test instead of changing the app architecture during a rendering spike.
6. **Alternatives/trade-offs:** `texSubImage2D` was measured and reverted; disabling masks improved FPS but violated occlusion. Electron was not installed or measured.
7. **Architecture/data flow:** [Rust](../../../src-tauri/src/main.rs) starts the debug supervisor, waits for authenticated readiness, then opens exact 127.0.0.1:3162/native. The [supervisor](../../../scripts/acceptance/i11_native_services.py) binds both listeners before launching its synthetic Next/FastAPI children and passes inherited sockets.
8. **Algorithms/mathematics:** [silhouetteIntervalMs](../../../frontend/particle-preview/lib/orb/mask-cadence.ts) selects 180 ms at rest and 66 ms during movement. Readiness proofs are HMAC over service kind and random nonce; process RSS is not added to host available memory.
9. **Chronology:** Add numeric probes; isolate face, orb and halo; test and revert texture-substitution and mask-removal diagnostics; retain cadence adjustment; add boolean native visibility; implement fixed-child readiness and cleanup; record owner manual fixture checks; add inherited listeners, native nonce CSP, static startup error and crash alert; verify synthetic security denials; attempt and fail the true minimize bridge probe.
10. **Important code:** [createOrbEngine](../../../frontend/particle-preview/lib/orb/orb-engine.ts) updates the mask; [decorativeRenderingPaused](../../../frontend/particle-preview/lib/native-lifecycle.ts) gates renderers; [GET](../../../frontend/particle-preview/app/api/native/ready/route.ts) proves the Next instance.
11. **Communication:** The [record](../../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md) labels observed samples, simulated signals, failed experiments and open physical/security checks. Diagnostics contain counts and categories, not private text.
12. **Commands:** Use the [command reference](../COMMAND_REFERENCE.md) from the isolated worktree; `node --test tests/*.test.mjs` runs frontend fixtures, while `cargo test` runs origin checks.
13. **Errors/solutions:** A later real `minimize()` probe again returned success without changing the native flag or stopping draws; the CPU gate stays open. An `about:blank` error window was blank; a data URL trial was removed. A [bundled static page](../../../src-tauri/error-pages/index.html) now gives an accessible startup failure, and a [crash alert](../../../src-tauri/scripts/service-failure.js) appears on owned-service exit.
14. **Performance:** Sampled native face cadence improved from 13.1/17.2/32.6 to 38/47.6/46.9 FPS after the mask change; Chrome face was 60/60/60. The [measurement record](../../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md) gives conditions and limitations.
15. **Security:** Fresh child-only secrets, exact `/native` navigation, empty capability list and release-disable guard preserve the boundary. Actual WKWebView probes denied external navigation, new windows, downloads and location; [nonce CSP](../../../frontend/particle-preview/proxy.ts) rendered the existing UI. Signed executable identity, release grant revocation and real-service review remain open; no owner data was permitted.
16. **Testing:** Rust origin tests, targeted Python identity/collision/asset tests, frontend fixture tests, typecheck/build and disposable service startup/crash/cleanup checks passed. Native WebView captured face/orb/halo under CSP and showed the crash alert. Native screenshot export, reduced-motion runtime, active-chat continuity and true repeated minimize/restore remain open.
17. **Git evidence:** This follow-up stays on `feature/personal-alpha-native-shell`; owner evidence is `bdc3165` and the debug security implementation is `5aa1161`. Manual owner acceptance is outstanding, so no merge/tag.
18. **Limitations:** Owner-machine runtime paths, fixed debug ports, unsigned assets, absent real-service grant revocation and unresolved native minimize signaling prevent production use. The [packaging checklist](../../spikes/I11_SECURE_DESKTOP_INTEGRATION.md) is preparation only.
19. **Rebuilding exercise:** With synthetic data, time a combined face, a face without halo and halo without face; then change only the settled mask interval and repeat. Verify the visual mask, not just FPS.
20. **Educational idea:** Demonstrate why a 60 FPS orb can coexist with a slower face, and why reducing a measured texture-transfer cadence is different from removing the visual effect.
