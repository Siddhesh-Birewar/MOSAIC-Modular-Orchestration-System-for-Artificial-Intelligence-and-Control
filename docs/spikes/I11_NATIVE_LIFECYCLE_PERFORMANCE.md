# I11 native lifecycle and rendering follow-up

**2026-12-06, isolated debug spike.** Base `9d72f2a` on
`feature/personal-alpha-native-shell`. This record describes disposable services
and the owner's MacBook Air M4. It does not close native, chat, voice, Capture,
or private-data acceptance. The earlier [native baseline](I11_PERSONAL_ALPHA_NATIVE.md)
remains separate.

## Owner verification after checkpoint `2355461`

**Owner-reported manual verification:** the production Next build and Rust
debug build passed; the managed native fixture opened. The owner completed
face/orb, halo, navigation, resize, minimize/restore and shutdown interactions.
This is visual and interaction acceptance of the disposable prototype, not
real-chat or production security acceptance.

**Owner-supplied content-free lifecycle samples:**

```text
native_lifecycle_probe 1,0,3,2,0,1,0
native_lifecycle_probe 1,0,0,0,0,1,0
native_lifecycle_probe 0,0,45,24,0,2,0
```

The columns are document hidden, native minimized flag, rAF callbacks,
WebGL draws, Canvas2D fills, visibility events and native-signal events.
Repeated hidden samples included zero rAF/draw activity. Restored samples
showed rendering resumed. The supplied native flag was **zero** throughout,
so this is evidence of document visibility suspension and recovery, not proof
that the native minimize bridge activated. The samples do not report sustained
WebContent CPU, memory pressure or loop uniqueness over a long run.

**Owner-reported shutdown:** `lsof` showed no listener on either
127.0.0.1:3162 or 127.0.0.1:18082 after app close. This supports owned
listener cleanup. It does not establish credential revocation for a future
production service or denial of malicious local listeners. Native runtime
security acceptance remains open.

## Visibility and minimized CPU

The opt-in [lifecycle probe](../../src-tauri/scripts/lifecycle-probe.js) counts
`visibilitychange`, animation frames, WebGL draws and Canvas2D fills without
recording UI text. In one actual native hide interaction, `document.hidden=1`,
the probe counted zero frames and draws, and the sampled WebContent process CPU
was 0.0%. This does not explain the earlier 56.5%/45.6% minimized snapshots.
A programmatic `minimize()` call from a background launch returned success but
left the window visible (`document.hidden=0`, about 300 rAF callbacks per two
seconds, WebContent CPU about 46–50%); it was not a valid minimize experiment.
Repeated physical minimize/restore with sustained CPU and native state capture
remains pending.

The fixed native [visibility bridge](../../src-tauri/scripts/native-visibility.js)
accepts only a boolean from the [Rust window poll](../../src-tauri/src/main.rs).
[Frontend visibility helpers](../../frontend/particle-preview/lib/native-lifecycle.ts)
pause the avatar, orb, halo, adaptive sampler, microphone visualization sampler,
CSS decoration and health polling when either the document is hidden or the
native minimized flag is set. They do not cancel an authorized chat operation.
An opt-in simulated native signal produced two pause/resume cycles: the paused
probe counted zero rAF callbacks and WebGL draws; resume restored animation
without a duplicate observed loop. This is a fixture result, not proof that a
real macOS minimize reaches the new signal.

## Same-build rendering comparison

One controlled sequence used the same production Next build, 1440×868 CSS
viewport, DPR 2, default quality, no inference, and three 8-second frame
samples per mode. Frame intervals reflect `requestAnimationFrame` scheduling,
not actual display presentation. Host apps varied; no randomized repetition
or production benchmark was done.

- Chrome expanded face: 60/60/60 FPS, median 16.7 ms and p95 about 16.7 ms;
  compact orb: 59.8/60/60 FPS. The isolated browser session was closed.
- Native combined face before the mask change: 13.1/17.2/32.6 FPS,
  medians 73/65/23 ms, p95 92/148/67 ms. Native orb: 57.5/60/60 FPS,
  medians about 17 ms and p95 27/19/19 ms.
- Native face without halo: 34.6/56.2/58.7 FPS. Native halo without face:
  60/60/60 FPS. Temporarily disabling mask upload raised combined-face
  samples to 35.2/53.1/54.9 FPS, implicating the cross-context silhouette
  transfer. The diagnostic was removed so approved occlusion remains.
- `texSubImage2D` instead of `texImage2D` did not help (13.1/15.1/27.2 FPS)
  and was reverted. The measured narrow change keeps 66 ms mask updates during
  interaction/morph/speech, but uses 180 ms when the face is settled. Native
  combined face then sampled 38/47.6/46.9 FPS, median about 17 ms, p95
  79/63/64 ms. This is an improvement in this sequence, still below Chrome.

Chrome orb child-process CPU total averaged 30.8% across ten two-second samples;
Chrome face total averaged 105.3% across eleven helper processes. Native
WebContent averaged 10.8% for orb and 48.8% for combined face before the
change, with native main about 2.6% for face. These process groups differ and
cannot establish a shell CPU advantage. A Chrome snapshot recorded 7.08 GiB
host available memory and 59% free in `memory_pressure -Q`; these unsynchronized
host readings are not a causal memory comparison. No GPU/RSS totals are added
to unified-memory admission arithmetic.

## Visual and security checks

Actual WKWebView observations showed the pink face, sunglasses, silver halo,
glass/gradient and four reversible face↔orb transitions after the cadence
change, with one persistent halo. The 180 ms settled mask retained visible
silhouette occlusion in the inspected native view. A native screenshot was
observed through computer use but the interface could not export a PNG.
An attempted later screenshot hit a macOS ScreenCaptureKit capture error.
Native reduced-motion equivalence, pixel-level halo dimming, compact command
bar spacing, repeated physical minimize/restore and exact loop counts across
navigation remain open.

The [native builder](../../src-tauri/src/main.rs) still denies new windows,
downloads and unapproved permissions, and allows only exact
`http://127.0.0.1:3162` navigation. The unit origin test passed. Direct runtime
denial tests for those callbacks and a reviewed Next content security policy
remain open; current tests alone do not prove those runtime denials.

## Disposable app-owned service lifecycle

The debug-only [supervisor](../../scripts/acceptance/i11_native_services.py)
starts fixed Python/Next executables on `127.0.0.1:18082` and
`127.0.0.1:3162`, using the existing synthetic backend fixture. Rust starts
only that fixed supervisor path, clears the inherited environment and holds
an ownership pipe. The supervisor creates fresh per-launch API and readiness
secrets in child environments. It sets a temporary HOME/TMPDIR and leaves
filesystem/tool allowlists empty; it does not touch owner data, Ollama,
microphones or models. The secrets are absent from args, logs, frontend assets
and browser storage. The [Next readiness route](../../frontend/particle-preview/app/api/native/ready/route.ts)
and synthetic backend route prove possession with nonce-bound HMAC. The
supervisor checks child liveness, then opens the WebView only after both
proofs. A random unrelated listener cannot pass merely by occupying a port.

Manual disposable checks: both listeners became ready and returned HTTP 200;
an independent second launch returned `port_occupied` while the first stayed
alive. A synthetic backend child exit changed the native window title to
“Local service unavailable” and the supervisor removed the frontend listener.
Stopping the native parent removed both owned listeners through stdin EOF.
An occupied frontend port now makes Rust exit before creating a WebView with
the sanitized `native_startup_failed port_occupied` diagnostic. A trial static
error page was blank, and a `data:` page attempt required a broader WebView
feature and suffered a native capture failure; both approaches were removed.
No unrelated listener was killed. The current startup error is terminal-only,
so a production UX is still required.

This uses owner-machine paths to an existing temporary Python venv and Node;
it is **not** packaged or suitable for owner data. Production requires reviewed
bundled runtime identity, race-resistant socket ownership, signed assets,
credentials/grant revocation on shutdown, CSP review and an accessible startup
failure view. Release builds exit with a fixed `native_release_disabled` reason.
The fixed-port manual debug mode also remains unsuitable for owner data.

## Decision and next owner procedure

Tauri remains a **conditional** shell candidate: the current UI works, the orb
cadence is close to Chrome, and the face path improved with a measured mask
cadence change. The face still trails Chrome, native minimize acceptance and
runtime security checks are incomplete, and the service supervisor is only a
disposable debug prototype. Electron remains an architectural fallback; it
was not installed or benchmarked.

With a reviewed disposable build and no private data, the owner can next:

1. Launch the managed fixture with `MOSAIC_NATIVE_MANAGED_FIXTURE=1` from this
   worktree after building Next and Rust; confirm the title says Disposable Fixture.
2. Observe expanded face, compact orb, silhouette and one halo; resize to
   960×700, navigate Notes and back, toggle orb repeatedly and inspect command bar.
3. Use the macOS yellow minimize control, wait at least 20 seconds, restore,
   and repeat. Capture `document.hidden`, native minimized signal, rAF/draw
   counters and sustained WebContent CPU with the opt-in numeric probe.
4. Exercise unauthorized navigation, new window, download and permission
   attempts only with synthetic pages; confirm denials, then close the app and
   verify neither owned loopback listener remains.

Do not run inference, microphone or Capture acceptance as part of this check.
Do not use a private service or owner database. A native PNG export, genuine
minimize/restore measurements and runtime denial evidence are still required
before calling this spike accepted.
