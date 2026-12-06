# ADR: Desktop shell for the existing MOSAIC integration

**Date:** 2026-12-06. **Status:** conditional architecture; an isolated Tauri
debug WebView and disposable service supervisor have been built, with no
production packaging or owner-data readiness. **Decision:** keep the current localhost Next.js server and Python
FastAPI backend for the first desktop shell spike. Evaluate Tauri 2 first as the native
window host, with Electron as a fallback if WebKit rendering or process management
fails measured acceptance. This is a conditional recommendation, not a framework
selection or a measured memory result.

## Current constraints

[Next.js connection](../../frontend/particle-preview/app/api/connection/route.ts)
and [chat operation](../../frontend/particle-preview/app/api/chat/operation/route.ts)
run at request time under Node. [Server transport](../../frontend/particle-preview/lib/integration/server.ts)
holds `MOSAIC_API_TOKEN` outside browser JavaScript, validates loopback origins and
same-origin requests, and decodes contract 1.0.3 diagnostics. [Python API](../../backend/app/api)
is independently hosted on localhost. A static export cannot execute the current
dynamic POST routes or hold this server-side credential boundary; Next.js documents
that export mode has no runtime server and only static GET route handlers
([Next.js guide](https://nextjs.org/docs/app/guides/backend-for-frontend)).

## Options

| Need | Tauri 2 | Electron |
| --- | --- | --- |
| Current Next transport | Run supervised local Next server; static export requires a reviewed replacement | Same; Electron renderer alone does not replace Next route handlers |
| Backend lifetime | Bundle and supervise narrow Python sidecar; handle startup, health, crash and clean shutdown | Main process supervises Python child; same lifecycle obligations |
| Credential boundary | Keep token in supervised server/backend environment, never renderer or URL; native command grants narrow operations only | Keep token in main/server, expose a narrow `contextBridge` API, never raw IPC/token |
| Floating orb, top window | Transparent, undecorated native window and always-on-top support | Transparent `BrowserWindow` with `setAlwaysOnTop` |
| Menu bar, shortcuts, notifications | Tray/global-shortcut/notification plugins | `Tray`, `globalShortcut`, `Notification` modules |
| Microphone | macOS usage description and explicit app permission gate; physical test pending | macOS usage description plus renderer permission request/check handlers; physical test pending |
| Apple Silicon | macOS WebKit host plus native sidecar builds; signed arm64/offline bundle needs a spike | Documented arm64 distribution; Chromium, Node and Python bundled/runtime footprint needs measurement |
| Memory | OS webview may avoid a bundled Chromium runtime; actual combined RSS/pressure unmeasured | Multi-process Chromium runtime; actual combined RSS/pressure unmeasured |

Tauri documents [sidecars](https://v2.tauri.app/develop/sidecar/),
[transparent/always-on-top window options](https://v2.tauri.app/reference/javascript/api/namespacewindow/)
and [macOS bundle permission keys](https://v2.tauri.app/distribute/macos-application-bundle/).
Electron documents its [process model](https://www.electronjs.org/docs/latest/tutorial/process-model),
[window layering](https://www.electronjs.org/docs/latest/api/browser-window/),
[permission handlers](https://www.electronjs.org/docs/latest/api/session) and
[arm64 installation target](https://www.electronjs.org/docs/latest/tutorial/installation).
Framework support does not prove acceptable orb quality or memory on the owner's Mac.

## Proposed process and trust boundaries

1. A signed native host starts one fixed Python executable from an app-owned location,
   binds FastAPI to loopback only, waits for health, then starts the existing Next server
   on a distinct loopback origin. No shell interpolation or arbitrary command text.
2. Provision a fresh API token privately per launch to those processes. Do not put it
   in URLs, browser storage, logs, prompts or renderer IPC. Reject requests from
   unrelated origins. Preserve the private-chat unlock and expiring grant lifecycle.
3. The host opens the dashboard and optional transparent orb window at the permitted
   origin. The orb reuses the same assistant lifecycle state; window visibility does
   not create a second inference/capture session.
4. On app quit, stop owned operations, revoke grants and terminate only owned child
   processes; do not unload shared Ollama models. Crash recovery must not silently
   grant filesystem/device access or relaunch an inference request.
5. Keep installation offline-capable: bundle app assets and compatible Python wheels;
   document signing/notarization and model installation separately. Never bundle or
   download a large model implicitly.

## Required spike before choosing a shell

With synthetic data and no microphone/model load, compare Tauri and Electron on
arm64: dashboard + transparent orb rendering, focus/always-on-top, tray/shortcut,
Next/FastAPI supervised startup and shutdown, offline launch, credential isolation,
and memory/CPU/pressure under the same workload. Verify App Translocation/signing,
microphone permission prompts with owner approval, and origin/IPC denial tests before
production. Record per-process RSS without summing overlapping unified-memory GPU
estimates into admission arithmetic. If the Next runtime proves too costly, separately
design and security-review a native same-origin transport before any static migration.

No I02/I03 gate closes through this ADR. No branch merge or release tag is due.

## Personal alpha spike update

The [native feasibility record](../spikes/I11_PERSONAL_ALPHA_NATIVE.md) confirms
that the existing frontend renders in a Tauri WebView. One matched run showed
lower settled WebKit frame cadence than Chrome and high WebKit content CPU after
minimizing. Treat Tauri as a viable visual host with unresolved performance and
process-security work, not a selected production shell. Floating orb, menu bar,
shortcuts remain architecture boundaries only.

## Native performance and lifecycle follow-up

The [measured follow-up](../spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md)
isolated expensive silhouette texture transfers in native combined-face mode.
The cadence adjustment improved the sampled face path but did not match
Chrome; orb cadence was close to Chrome. One actual hide sample suspended
animation, while repeated true minimize/restore remains pending. The
debug-only supervisor uses fixed paths, per-launch HMAC readiness and owned
child cleanup with synthetic data. It is not a signed or bundled production
process architecture. Keep Tauri conditional; Electron remains unmeasured.
Production selection requires sustained native performance, reviewed runtime
denials/CSP, launch identity and owner acceptance.
