# MOSAIC native WebView debug shell

This isolated Tauri 2 macOS shell uses the unchanged dynamic Next frontend at
`http://127.0.0.1:3162/native`. It supports an explicit disposable fixture and
an owner-controlled real-backend acceptance mode. It is based on personal
alpha `5963925`; owner data, Capture, signed packaging and release execution
remain disabled. Microphone permission is available only in the separate
explicit `--voice` debug acceptance mode; physical behavior remains unverified.
Real inference occurs only after the owner submits a text or released voice
request. The original
[feasibility record](../docs/spikes/I11_PERSONAL_ALPHA_NATIVE.md) is historical;
the [secure follow-up](../docs/spikes/I11_SECURE_DESKTOP_INTEGRATION.md) describes
current checks and limitations.

From the permanent isolated worktree, with `backend/.venv` created from
`backend/pyproject.toml` and frontend dependencies installed with
`pnpm install --frozen-lockfile`:

```sh
cd frontend/particle-preview && NEXT_TELEMETRY_DISABLED=1 pnpm run build
cd ../..
cargo test --manifest-path src-tauri/Cargo.toml
cargo build --manifest-path src-tauri/Cargo.toml
MOSAIC_NATIVE_MANAGED_FIXTURE=1 src-tauri/target/debug/mosaic-native-spike
```

The supervisor requires the ignored, persistent Python environment at
`backend/.venv/bin/python` inside this worktree and Homebrew Node. Recreate
the environment from `backend/pyproject.toml` using the
[owner procedure](../docs/integration/I11_NATIVE_REAL_ACCEPTANCE.md). Ports 3162 and
18082 must be free. It binds both loopback sockets, passes them to its children,
proves each child's identity with a fresh HMAC challenge and stops owned
children on exit. A missing prerequisite or occupied port opens a bundled,
accessible startup-failure view. The Homebrew executable checks remain **debug only**.

Optional content-free probes are `MOSAIC_NATIVE_FRAME_PROBE=1`,
`MOSAIC_NATIVE_LIFECYCLE_PROBE=1`, `MOSAIC_NATIVE_RESIZE_PROBE=1` and
`MOSAIC_NATIVE_SECURITY_PROBE=1`. `MOSAIC_NATIVE_SIGNAL_PROBE=1` simulates
visibility; `MOSAIC_NATIVE_REAL_MINIMIZE_PROBE=1` requests a native minimize
after eight seconds and restore after twenty more. The latter did not activate
the native minimized flag in the observed run, so it is a diagnostic, not a
passing lifecycle check. Keep probes off for ordinary visual review.

The [window boundary](src/main.rs) confines top-level navigation to `/native`
on the exact loopback origin, denies new windows, downloads and all permissions
except microphone in explicit `--voice` real debug mode,
and exposes no Tauri capabilities to the page. A native-only nonce CSP is in
the [Next proxy](../frontend/particle-preview/proxy.ts). The fixed debug
runtime and source tree are not a signed self-contained package.

For actual local FastAPI/Ollama acceptance, follow the separate
[owner launch and verification procedure](../docs/integration/I11_NATIVE_REAL_ACCEPTANCE.md).
The launcher prompts for distinct unlocks without echoing them. The real mode
uses a temporary SQLite database and stops if the runtime or Qwen3 1.7B tag is
unavailable; it never substitutes the fixture. Leave the window visible during
the single owner-triggered chat test.

The separate [I03 English voice procedure](../docs/integration/I03_VOICE_PREPARATION.md)
uses `backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --voice`.
It checks existing local speech components before launching and requests microphone
access only after the owner presses **Start talking**. The ordinary real-chat and
fixture modes retain microphone denial.
