# I11 personal alpha native WebView feasibility

The later [performance and app-owned lifecycle follow-up](I11_NATIVE_LIFECYCLE_PERFORMANCE.md)
updates the minimized CPU investigation and adds a disposable debug supervisor.
The measurements below remain the earlier checkpoint and should not be treated
as the final native acceptance result.

**Status:** isolated feasibility spike on `feature/personal-alpha-native-shell`,
based on candidate `5963925`. No main merge, release, owner data, model load,
microphone use, recording, or production acceptance. The previous
[prerequisite stop](I11_TAURI_FEASIBILITY.md) is historical: the owner has since
installed Rust.

## Native toolchain — current verification

On the owner's arm64 Mac, `rustc 1.100.1`, `cargo 1.100.1` and `rustup 1.29.3`
were on `PATH`; `rustup target list --installed` included
`aarch64-apple-darwin`. Xcode Command Line Tools were selected at
`/Library/Developer/CommandLineTools`, the SDK path was
`/Library/Developer/CommandLineTools/SDKs/MacOSX.sdk` (SDK 27.2), Node was
`v26.14.0`, and npm was `11.21.3`. No working tool was reinstalled. Tauri
crates were fetched by Cargo for this isolated build; no model was downloaded.

## Implementation and security

[The Rust shell](../../src-tauri/src/main.rs) creates one native WebView at the
fixed `http://127.0.0.1:3162` origin and denies top-level navigation to any
other scheme, host, port, or URL with userinfo. It denies new windows. The
[Tauri configuration](../../src-tauri/tauri.conf.json) has no renderer
capabilities, plugins, sidecars, filesystem, shell, microphone, or global
shortcut grant. The window also denies WebView permission requests and file
downloads.
`content_protected(false)` permits this disposable window to be captured and
must be reviewed again before any private production use. The existing Next
server remains dynamic; the backend is
intentionally unavailable on a disposable loopback port. No token or credential
was provisioned. The native process does not manage either server yet.

This fixed-port arrangement is only safe with a reviewed disposable server.
Another local process could bind the port before the intended Next server;
origin checks alone do not establish process identity. A production shell needs
app-owned server startup, health/identity checks, private credential transfer to
the server, process cleanup, and origin enforcement before owner data is used.
The current Next response does not establish a reviewed native CSP; remote
content policy requires a separate security review.

## Native rendering observations

Actual screenshots were captured from the Tauri macOS window in this task:
full presence at 1440×868 CSS pixels, rose orb after clicking its toggle,
and a compact 960×668 content viewport after a native 960×700 window resize.
The screenshots showed the same pink particle face, gold sunglasses, silver
halo, black gradient and glass UI as the browser. The compact view preserved
the composition but crowded the command bar. The screenshot capture interface
displayed images in the task; it did not expose a repository file export, so
no native PNG is claimed as committed evidence. A browser screenshot is not
substituted for these native observations.

The native accessibility tree showed one halo image, one presence container
and three canvas elements in the full view. The Orb control changed to
“Transform orb back into face” and the screenshot showed a real pink particle
orb. Notes navigation opened the synthetic I05 workspace; the halo remained
present. Restoring the window after minimizing succeeded. The native capture
interface timed out during one face-return interaction, while the WebKit
process remained running; that event does not establish a renderer crash.
WebGL compatibility is supported by actual face/halo pixels; isolated browser
`webgl2` detection also returned true. Precise mask/dimming pixel equivalence,
native reduced-motion behavior, origin-denial integration, renderer loop counts
and repeated restore cycles remain open.

## Matched frame-timing sample

Both runs used the same production Next build, 1440×868 CSS content viewport,
device pixel ratio 2, default visual quality, ambient animation, no inference
and no active chat. The [same opt-in probe](../../src-tauri/scripts/frame-probe.js)
recorded three 10-second `requestAnimationFrame` windows with a 2-second
warmup before the first window. These are scheduler cadence measurements, not
end-to-end GPU presentation times. Chrome was an isolated `agent-browser`
session, then closed before the native run. Other user apps and the shared
Next server stayed active. No randomized run order or repeat day was done.

- **Chrome:** 54.1, 55.2, 55.1 FPS; median frame interval 16.7 ms in each;
  p95 33.3 ms in each. The first is a warm browser sample; the latter two are
  the more settled observations.
- **Native WebKit:** 23.2, 42.8, 46.3 FPS; median intervals 28, 17, 17 ms;
  p95 128, 57, 54 ms. The first includes native startup/capture activity.
  The latter two improved but remained below the Chrome samples on this run.
- **One process snapshot:** the isolated Chrome main process was 210,816 KiB
  RSS; its sampled renderer was 384,944 KiB RSS at 102.4% CPU and a helper
  146,048 KiB RSS at 31.8% CPU. Native main was 119,488 KiB RSS at 2.8% CPU;
  the observed WebKit content process was 281,104 KiB RSS at 46.8% CPU.
  These process RSS values overlap with shared unified-memory accounting and
  are deliberately not summed into a host-memory claim. CPU readings are
  instantaneous process snapshots, not run averages.
- **Host context:** psutil available memory was 6.54 GiB during browser and
  6.72 GiB during native; macOS `memory_pressure -Q` reported 54% and 55%
  system-wide free respectively. `vm.swapusage` reported 2749.06 MiB used
  in both snapshots. These unsynchronized host readings do not show that
  either renderer caused the difference or was more memory efficient.
- **Minimize check:** after `Command-M`, the app's main window left the
  on-screen window inventory, but the WebKit content process still showed
  56.5% and 45.6% CPU in two short snapshots. This requires a focused
  visibility/renderer suspension investigation before a production choice.

No native efficiency advantage is claimed. The result is an initial
compatibility and performance warning, not a controlled benchmark.

## Next bounded decisions

Keep Tauri as a conditional shell candidate because the core frontend and
face-to-orb interaction rendered without a second UI implementation. Before
packaging or private-data use, fix or explain minimized WebKit CPU, repeat
matched frame/CPU/pressure tests in both face and orb modes, persist native
screenshots, verify reduced motion and navigation denial in the native process,
and implement a fixed-executable local Next/Python supervisor with per-launch
private credential provisioning. A transparent floating orb, always-on-top,
menu bar, global shortcuts and microphone permissions belong to later gated
spikes. I02 actual chat, I03 Voice, I04 Capture and I05 owner-data acceptance
remain open.
