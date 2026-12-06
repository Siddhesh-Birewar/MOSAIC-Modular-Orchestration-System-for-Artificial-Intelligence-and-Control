# Tauri desktop feasibility spike — prerequisite stop

**Date:** 2026-12-06. **Status:** native build blocked before execution. This is
not a production package or a measured Tauri/Electron comparison. Read the
[desktop ADR](../architecture/I11_DESKTOP_SHELL_ADR.md) first.

## Read-only local prerequisites observed

- Host architecture: `arm64`; macOS reports `27.2.1`.
- Xcode Command Line Tools are selected at `/Library/Developer/CommandLineTools`;
  `xcrun --find clang` resolves to the CLT compiler.
- `cargo`, `rustc` and `rustup` are not available on `PATH`.
- No `@tauri-apps/cli` dependency or Tauri source is present in this checkout.
- No framework, Rust toolchain, model or audio dependency was installed by this
  spike. `xcodebuild` does not run with the selected CLT directory; full Xcode is
  **not required** for a macOS desktop-only Tauri spike according to the
  [official prerequisites](https://v2.tauri.app/start/prerequisites/).

The missing Rust toolchain is the immediate blocker. The owner or a separately
authorized setup task can install Rust and the Tauri CLI after reviewing system
impact. There is no reason to alter the current Next.js app, backend, permissions
or resource budgets while this prerequisite is absent.

## Bounded spike once prerequisites exist

1. Use a new disposable `src-tauri` project that opens a fixed
   `http://127.0.0.1:<approved-port>` Next.js fixture origin. Keep the existing
   dynamic Next server and Python/FastAPI design; do not use static export.
2. Bind all local services to loopback, give the WebView no shell, filesystem,
   microphone, notification or global shortcut capability, and use a restrictive
   CSP/origin policy. Tauri's [CSP guide](https://v2.tauri.app/security/csp/)
   requires trusted sources only. Do not embed `MOSAIC_API_TOKEN` in the app bundle,
   WebView URL, JS or logs.
3. First run with a fixture server and no owner data. Load the same viewport,
   graphics settings, avatar, orb and halo in Chrome and the native WebView.
   Check WebGL rendering, resize, transparent-window feasibility and crash/quit
   cleanup. A later process supervisor spike must start/stop only app-owned local
   Next/Python processes and handle health failure without automatic inference.
4. Record each run's app version, viewport, display scale, graphics settings,
   browser/WebView engine, warmup duration, per-process RSS, host available memory,
   memory pressure, CPU and frame timing. Do not add process RSS or GPU allocation
   to host unified-memory accounting. Repeat under comparable idle and animated
   conditions before claiming a memory advantage.
5. Verify same-origin rejection, no remote navigation, no secret in renderer
   storage, no device permission prompt, and shutdown/cancellation behavior.
   The native floating orb remains a feasibility question, not an enabled feature.

## Observed outcome

No native WebView was launched; therefore native rendering, Apple Silicon binary
compatibility, transparent orb behavior, memory, CPU and startup/shutdown performance
are **unmeasured**. The existing browser frontend is not a valid comparative memory
baseline until the native run can be performed with identical conditions. I02/I03
real-model/physical/security gates remain open.

**Later follow-up:** The owner subsequently installed Rust. The isolated
[personal alpha native spike](I11_PERSONAL_ALPHA_NATIVE.md) supersedes this
prerequisite blocker. The observations above describe this earlier stop, not
the current toolchain.
