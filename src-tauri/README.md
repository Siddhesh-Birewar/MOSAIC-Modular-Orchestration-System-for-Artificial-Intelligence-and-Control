# MOSAIC native WebView feasibility shell

This is an isolated macOS Tauri 2 spike, based on personal alpha `5963925`. It
loads the existing dynamic Next.js server at exactly `http://127.0.0.1:3162`.
It does not start a backend, load a model, bundle credentials, expose native
commands, or produce a distributable application.

From `frontend/particle-preview`, after installing the repository's existing
JavaScript dependencies, build and start the disposable frontend:

```sh
NEXT_TELEMETRY_DISABLED=1 npm run build
NEXT_TELEMETRY_DISABLED=1 MOSAIC_BACKEND_ORIGIN=http://127.0.0.1:18978 \
  ./node_modules/.bin/next start --hostname 127.0.0.1 --port 3162
```

The backend port is intentionally unused. The UI displays disconnected status;
fixture workspaces remain synthetic. From the repository root, run the shell:

```sh
cargo test --manifest-path src-tauri/Cargo.toml
cargo build --manifest-path src-tauri/Cargo.toml
./src-tauri/target/debug/mosaic-native-spike
```

For manual native visual checks, an ad hoc local `.app` can be assembled from the
debug binary and the tracked `packaging/Info.plist` in `src-tauri/target/`.
This is a development wrapper, not a signed or packaged release. It is ignored
by Git. The optional `MOSAIC_NATIVE_FRAME_PROBE=1` collects three content-free
10-second `requestAnimationFrame` samples. `MOSAIC_NATIVE_RESIZE_PROBE=1`
resizes the window to 960×700 logical pixels after five seconds. Neither option
is enabled by default or grants the renderer a native capability. The sample
script is [frame-probe.js](scripts/frame-probe.js).

The trust boundary is in [main.rs](src/main.rs): only exact loopback origin
navigation is allowed, new-window requests are denied, and the Tauri
WebView denies permission requests and downloads. The Tauri
[capability list](tauri.conf.json) is empty. Do not point port 3162 at an
unreviewed service. The fixed-origin check does not authenticate whichever
process binds that port; production must own the local server lifecycle and
credential provisioning before using this shell with private data.

See the [measured spike record](../docs/spikes/I11_PERSONAL_ALPHA_NATIVE.md).
# Disposable managed fixture follow-up

From the isolated worktree, build the existing Next frontend first with
`cd frontend/particle-preview && NEXT_TELEMETRY_DISABLED=1 npm run build`,
then return to the repository root and run
`cargo build --manifest-path src-tauri/Cargo.toml`. With 127.0.0.1 ports
3162 and 18082 free, `MOSAIC_NATIVE_MANAGED_FIXTURE=1
src-tauri/target/debug/mosaic-native-spike` starts a debug-only synthetic
Next/FastAPI pair. This uses the already-installed temporary Python venv at
`/private/tmp/mosaic-i01-venv` and local Node at `/opt/homebrew/bin/node`.
It does not use owner data, models, microphone or a release build. An occupied
port or missing prerequisite prints a sanitized startup error and exits.
`MOSAIC_NATIVE_LIFECYCLE_PROBE=1` emits numeric visibility/render counts;
`MOSAIC_NATIVE_SIGNAL_PROBE=1` simulates pause/resume and does not prove real
macOS minimization. The [record](../docs/spikes/I11_NATIVE_LIFECYCLE_PERFORMANCE.md)
contains measurements and remaining acceptance checks.
