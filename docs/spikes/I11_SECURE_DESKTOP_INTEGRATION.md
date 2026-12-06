# I11 secure desktop integration — disposable verification

Status: debug fixture only; production service identity, packaging, real-chat and
native lifecycle acceptance remain open. This record follows owner checkpoint
`2355461` and owner evidence in [the lifecycle record](I11_NATIVE_LIFECYCLE_PERFORMANCE.md).
The owner evidence commit is `bdc3165`; the debug implementation is `5aa1161`.

## Verified changes and checks

- The [supervisor](../../scripts/acceptance/i11_native_services.py) binds exact
  IPv4 loopback listeners first and passes their file descriptors to the existing
  FastAPI fixture and dynamic Next server. It holds the listeners during startup.
  A second bind was rejected; a second supervisor reported `port_occupied`.
  A synthetic frontend-spawn failure stopped its already-started backend and
  closed both reserved listeners.
- Each child receives a fresh, child-only HMAC readiness secret. A nonce is
  challenged at each readiness route; a synthetic wrong proof was rejected.
  The frontend still uses the existing same-origin private transport. Tokens
  are generated per run, kept out of arguments, stdout and assets, and die with
  the disposable children. No persistent grant is created in this fixture.
- The debug asset guard requires the reviewed source tree, non-symlinked entry
  files, a built Next `BUILD_ID`, a Homebrew Node executable and a Python
  symlink resolving into the expected Homebrew Python 3.14 installation. This is a
  local debug prerequisite, **not** a signed packaged-runtime identity proof.
- On backend fixture termination, the native window displayed a `role=alert`
  message and changed title to “Local service unavailable.” Closing it left
  no listener on ports 3162 or 18082. The static bundled startup-failure page
  was also observed in the actual WKWebView during a port collision.
- The native top-level page is `/native`; navigation to other origins and other
  same-origin pages is denied. Runtime synthetic probes produced native denial
  logs for a new window, download and external navigation. A location request
  was denied without granting OS permission. No downloaded test file was kept.
- The [native Next route](../../frontend/particle-preview/app/native/page.tsx)
  renders the same UI dynamically. Its [proxy](../../frontend/particle-preview/proxy.ts)
  issued a per-request nonce CSP. An HTTP check returned 200 with 16 nonce script
  attributes and no `unsafe-inline` in `script-src`; the ordinary `/` route had
  no native CSP. Actual WKWebView displayed the existing face, halo, dashboard
  and reversible orb under this policy.

## Lifecycle finding

The owner supplied hidden samples with zero draws and restored samples with
active draws. A follow-up 20-second `ps` sample after UI minimize interaction
had median WebContent CPU 11.8% (10 readings), but the UI tool may have raised
the window and the native flag never changed, so this is **not** accepted as a
true minimized CPU value. A separate opt-in Rust `minimize()` probe returned
success, yet 2-second lifecycle samples continued with `document.hidden=0`,
`native_minimized=0` and nonzero WebGL draws during its 20-second interval.
Ten mixed-state WebContent samples had median 47.9%; they cannot establish a
minimized-only cost. The actual native minimized-state propagation is unresolved.
The rendering code gates on either `document.hidden` or the native hint; no
chat cancellation is wired to that decorative gate. An authorized in-flight
backend operation was not exercised, so operational continuity remains pending.
Reduced-motion runtime and unique renderer loop counts also remain pending.

## Secure local acceptance design — prepared, not enabled

The next owner-controlled mode should start the actual FastAPI backend and the
existing dynamic Next server from one signed application bundle. The supervisor
must verify a build-time manifest of canonical executable/asset paths and
cryptographic hashes **before** launch, reject symlink escapes and unexpected
ownership, inherit already-bound loopback sockets, and challenge both children
with fresh per-launch readiness secrets. The application should provision a
temporary private authorization grant through the current same-origin server
boundary, use an isolated disposable database, and revoke the grant and stop
both children on exit or crash. It must preserve contract 1.0.3, existing
Ollama integration, resource admission and cancellation. It must not put tokens
in browser storage, URLs, command arguments, logs or bundled files.

No real backend/model launch mode is present here. The debug launcher still
uses `/private/tmp/mosaic-i01-venv/bin/python` and `/opt/homebrew/bin/node`.
Those owner-machine paths are excluded from the proposed package. A security
review of runtime identity, grant revocation, localhost ownership and bundle
signing is required before enabling release execution or a real-chat test.
The debug WebView still has capture protection disabled for visual verification;
production must review this before displaying private content.
The I02 owner acceptance gate remains open; no inference was initiated.

## Floating orb plan

After the shared service boundary is accepted, a second transparent Tauri
window can host the same frontend presence component at a fixed native route.
One application controller should own dashboard/orb visibility and the single
assistant lifecycle; both windows should use the same authenticated Next and
FastAPI session. A draggable always-on-top orb, menu bar control and one global
shortcut require separate minimal capabilities and macOS permission review.
Hide or minimize suspended windows without stopping a live authorized backend
turn. No orb window or native shortcut is implemented in this checkpoint.

## Packaging checklist — preparation only

- Review app icon, bundle identifier and signed Apple Silicon `.app` layout.
- Bundle pinned Node/Next server output, Python interpreter/venv, FastAPI code,
  dependencies and a hash manifest; remove debug machine paths and test hooks.
- Keep mutable database/configuration in an app-owned local data directory,
  never inside the signed bundle; define backup and uninstall retention choices.
- Add first-launch local-only onboarding, explicit existing Ollama discovery,
  no automatic model download or inference, and resource profile selection.
- Define signed update flow, rollback, offline installation, clean shutdown and
  removal of temporary secrets/grants.
- Perform codesign, entitlement review, notarization and clean-machine testing
  before any public release. None of these release steps occurred here.

## Verification and gates

Focused Python supervisor tests, Rust URL tests, TypeScript and Next production
build passed in this worktree. Native runtime denials, CSP rendering, backend
crash alert and owned-port cleanup were observed with disposable services.
Still open: signed runtime identity, real minimize signal and sustained CPU,
reduced motion, active-chat continuity, credential/grant revocation for real
services, actual model streaming, private-data acceptance and physical devices.
