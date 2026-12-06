# I03 voice integration preparation — fixture-only

Status: typed lifecycle and deterministic fixtures prepared on `feature/i03-voice-fixtures`.
Production microphone, playback, live chat and voice transport are **not connected**.
I02 real-model chat acceptance and the required physical/security gates remain blockers.

## Existing contracts inspected

The authenticated [voice API](../../backend/app/api/voice.py) already exposes bounded
`POST /voice/transcribe` (WAV, at most 2 MB), `POST /voice/synthesize` (text at most
1,000 characters), `POST /voice/cancel/{session_id}`, `GET /voice/status` and
`GET /voice/voices`. The API owns HTTP-disconnect cancellation, session-scoped task
cancellation and backend resource admission for transcription. Speech providers live in
[backend/app/voice](../../backend/app/voice). No new backend endpoint is needed for this
preparation. Existing [chat transport](../../frontend/particle-preview/lib/chat/transport.ts)
still sends `text_only: true` and `voice_mode: false`; this fixture does not bypass it.

## Prepared frontend boundary

[VoicePorts and VoiceSession](../../frontend/particle-preview/lib/voice/session.ts) define
injected permission, capture, transcription, response, synthesis and playback ports.
They contain no `getUserMedia`, `AudioContext`, `fetch`, browser permission prompt,
credential or device implementation. A later concrete adapter must use the existing
server-side credential boundary, send bounded WAV, map sanitized 503 admission failures
to `VoiceDeferredError`, and provide abort-aware cleanup. It must not send bearer tokens
to browser JavaScript or place transcripts in diagnostics.

The one-utterance state path is:

`idle → permission → listening → transcribing → thinking → synthesizing → playback_ready → speaking → idle`.

Denied permission ends in `error` before capture. An empty transcript or model answer
ends in `error` before later stages. Resource deferral ends in `deferred` without retry.
Explicit cancellation aborts the active signal and asks capture and playback ports to
stop. The session settles promptly even if an injected port has not yet settled, and
late capture results are released. A second run is refused while active. The
capture bound is 2 MB, and synthesized text is capped at the backend's 1,000-character
request limit. The future adapter remains responsible for WAV-format validation and
physical-device error categories. `Speaking` begins only after the playback port calls
`onStarted`; generating text or synthetic speech bytes leaves the assistant in Thinking.
The port must report the start of actual playback when implemented for hardware.

The pure [voicePresence](../../frontend/particle-preview/lib/voice/session.ts) mapping
uses existing [avatar moods](../../frontend/particle-preview/lib/particle-head.ts) and
[orb visual modes](../../frontend/particle-preview/lib/orb/orb-engine.ts): listening,
transcribing/thinking, speaking, idle and deferred/error. It does not mutate the
approved avatar, orb or halo. The [fixture panel](../../frontend/particle-preview/components/voice/fixture-panel.tsx)
uses the [same session state](../../frontend/particle-preview/components/voice/use-voice-fixture.ts)
to drive the existing dashboard avatar/orb presence. It offers synthetic push-to-talk,
permission denial, transcript preview, thinking, synthesis, playback-start/end,
stop/cancel, deferral, disconnection and error recovery. It uses fixed synthetic
text and bytes and explicit manual stage controls; no real mic, HTTP voice call,
model or sound runs. Leaving Voice cancels and clears the fixture. The normal
dashboard microphone button remains disabled for live use until I03 gates pass.

## Deterministic verification and remaining work

[Frontend fixtures](../../frontend/particle-preview/tests/voice-session.test.mjs)
exercise successful synthetic stage ordering, permission denial, resource deferral,
listening and speaking cancellation, late capture cleanup, duplicate-run rejection,
oversized/empty inputs and speech-text bounds. They use synthetic bytes and strings,
with no backend service, audio device or model request. The added
[fixture-flow tests](../../frontend/particle-preview/tests/voice-fixture-flow.test.mjs)
cover manual stage advancement, playback-gated Speaking, late-event suppression,
deferral, disconnection and recovery. **Current verification:** frontend integration
suite 34/34, TypeScript typecheck and Next.js production build passed. An isolated
localhost browser run displayed Listening, Thinking before playback, then Speaking
after the synthetic start event. No physical microphone or audible playback was tested.

After I02 real chat is accepted, a separate reviewed step can implement the concrete
credential-safe HTTP/audio adapters, real permission UI, streamed answer handoff and
canonical conversation reconciliation. Then run disposable HTTP fixtures and explicit
owner-supervised physical microphone, audible playback, cancellation and security
checks. Until then, I03 is architecture preparation only; no completion, merge or tag.

## 2026-12-07: isolated native English voice acceptance path

**Owner-reported prerequisite:** I02 native chat streamed visible `I02 OK` and its completed conversation reopened from history. No independent production event trace was captured. The earlier fixture-only description above remains historical.

**Implemented, not physically accepted:** [owner launcher](../../scripts/acceptance/i11_native_owner_launch.py) accepts `--voice` only for the real disposable native mode. [service supervisor](../../scripts/acceptance/i11_native_services.py) forwards this explicit flag to app-owned backend and frontend processes. [real backend profile](../../scripts/acceptance/i11_native_real_backend.py) checks the already-installed `/opt/homebrew/bin/whisper-cli` and owner-local Whisper Small path without loading a model at startup. It retains Qwen3 1.7B at 3072 MiB, request allowance 512 MiB, protected reserve 4096 MiB, 4096-token context, 128-token output, and text-only chat. `MOSAIC_ALLOWED_ROOTS` remains empty. No new model was downloaded.

The [native shell](../../src-tauri/src/main.rs) permits only microphone permission in explicit real `--voice` mode; all other WebView permissions remain denied. The [Info.plist](../../src-tauri/packaging/Info.plist) states why microphone access is requested. The [server voice proxy](../../frontend/particle-preview/lib/voice/transport.ts) requires the expiring private chat grant, exact loopback origin and fixed `i03` client; it accepts only bounded English WAV transcription, bounded macOS synthesis and active-session cancellation. The backend token never reaches browser code. The [audio adapter](../../frontend/particle-preview/lib/voice/live-audio.ts) encodes up to 30 seconds of 16 kHz mono PCM WAV and stops the microphone as soon as push-to-talk is released. The [live controller](../../frontend/particle-preview/components/voice/use-voice-live.ts) reuses [I02 streaming and canonical history](../../frontend/particle-preview/components/chat/state.tsx); it does not auto-retry. The [panel](../../frontend/particle-preview/components/voice/live-panel.tsx) shows readiness, resource assessment, transcript, answer, Stop and resource deferral. The existing `VoiceSession` remains the single phase source. Speaking is entered only on `HTMLAudioElement`'s actual `playing` event. The normal composer microphone control remains disabled; the live path is explicitly labeled in Voice.

**Current verification:** 63 frontend integration tests, TypeScript and Next production build; 14 disposable launcher/profile/supervisor tests; 66 focused backend voice tests; and three Rust tests plus debug build passed. These tests exercise no microphone, LLM inference or audible playback. The actual macOS permission prompt and WebView audio pipeline remain pending physical review. A production signed bundle is not claimed.

### Owner-controlled physical procedure (pending)

From the permanent worktree `/Users/siddheshbirewar/Projects/MOSAIC-worktrees/personal-alpha-native`:

```sh
cd /Users/siddheshbirewar/Projects/MOSAIC-worktrees/personal-alpha-native
cd frontend/particle-preview && pnpm run build && cd ../..
cd src-tauri && cargo build && cd ..
backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --voice
```

Choose two distinct new unlocks at the prompts. In the native window, confirm **REAL VOICE ACCEPTANCE · DISPOSABLE DATA**, backend connection and private chat unlock. Select `qwen3:1.7b`, review its resource assessment, then open Voice and click **Check voice readiness**. If unavailable, stop and report that state; do not load a model to work around it. With the application visible, click **Start talking**, respond to macOS microphone permission if offered, say a short English phrase, and click **Release and send** once. Observe Listening → Transcribing → Thinking → Synthesizing → Speaking only once actual audio starts, then Ready. Confirm the transcript, streamed chat response, audible output and canonical history. Test Stop once during listening and, separately, during playback if the first run succeeds; confirm microphone indicator and sound stop and no late Speaking state returns. A resource deferral should retain transcript and never retry automatically. Close the native app and verify app-owned processes stop. Do not perform Hindi/Hinglish acceptance in this English test. Record physical audible time separately from generated-audio timing. Native minimize and signed packaging remain separate open gates.

## I03 physical follow-up: silent output (owner report, 2026-12-07)

**Owner-reported:** Real native microphone capture, local STT, Qwen3 1.7B generation, resource admission and visible answer succeeded. No audible speech was heard; the UI read `Ready · Stopped`. This is partial pipeline evidence. It does not show whether the synthesis request ran, WAV bytes arrived, `HTMLAudioElement.play()` rejected, the WAV decoded, or sound reached the selected macOS output device. In [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts), `Stopped` maps to `cancelled`, which can follow Stop or another cancellation path; the earlier UI did not record which path. No microphone investigation or STT rebuild is part of this follow-up.

**Source inspection:** [MacOSTTS](../../backend/app/voice/providers.py) runs the existing local `/usr/bin/say` into 22,050 Hz mono 16-bit PCM WAV and [the backend route](../../backend/app/api/voice.py) validates nonempty WAV before returning `audio/wav`. The [same-origin proxy](../../frontend/particle-preview/lib/voice/transport.ts) preserves `audio/wav` but previously checked only nonempty bytes. The [native CSP](../../frontend/particle-preview/proxy.ts) already allows `blob:` in `media-src`, and the client creates a WAV Blob URL. Installed Wry 0.58.2 defaults `autoplay: true`, and its WKWebView implementation sets no user action requirement when that flag is true; no override was found in the Tauri runtime path. This makes expired user activation a **weaker hypothesis**, not a confirmed root cause. `play()` errors, malformed/silent WAV, cancellation and macOS output routing still needed direct evidence. No physical audibility can be inferred from JavaScript alone.

**Implemented fix:** [audio diagnostics](../../frontend/particle-preview/lib/voice/audio-diagnostics.ts) validate RIFF/WAV PCM, MIME type, duration, sample rate, byte count, RMS and peak without retaining content in diagnostics. [live audio](../../frontend/particle-preview/lib/voice/live-audio.ts) distinguishes `NotAllowedError`, `NotSupportedError`, media decoding error and cancellation, and reports playback request/start/completion. A `NotAllowedError` leaves the same [VoiceSession](../../frontend/particle-preview/lib/voice/session.ts) at Audio ready; **Speak response** retries `play()` directly inside an owner click. The [Voice panel](../../frontend/particle-preview/components/voice/live-panel.tsx) shows sanitized stage events and cancellation origin. **Check voice & prepare speaker test** synthesizes only the fixed phrase “MOSAIC speaker test.” through the existing local macOS provider; it does not play audio. The subsequent **Test speaker** click starts the prepared WAV directly. **Replay response** uses the already synthesized answer bytes in a playback-only VoiceSession, without capture, transcription or LLM inference. Speaking still follows only the actual `playing` event; Stop aborts playback. No native autoplay permission or CSP relaxation was added.

**Current verification:** 69 frontend integration tests, TypeScript and Next production build passed. The focused backend voice suite passed 66 tests. The new [fake-player tests](../../frontend/particle-preview/tests/voice-playback.test.mjs) cover blocked autoplay and owner retry, unsupported/decoding failures, cancellation, WAV format/amplitude and playback-only sessions. No physical sound or model inference was initiated for this follow-up.

### Owner procedure for speaker and full pipeline

Rebuild the existing frontend and launch the same disposable native mode with the commands above. Unlock private chat and select `qwen3:1.7b`. Open Voice, click **Check voice & prepare speaker test**, and wait for **Test speaker** to enable. Click **Test speaker** once. In **Audio diagnostics**, note whether synthesis completed, the WAV byte count, duration, sample rate, RMS/peak, playback requested, playback started/completed, or a sanitized error category. If playback started but sound was inaudible, inspect macOS output device, volume and mute with the owner present; do not classify it as synthesis failure. If `NotAllowedError` appears, click **Speak response** while Audio ready. Then run one short English push-to-talk request. If the answer appears but sound does not, inspect the response synthesis and playback stages and click **Speak response** or **Replay response**; neither repeats inference. Click **Stop and cancel** during one subsequent playback and confirm the diagnostic marks `owner_stop`, sound stops and the avatar does not re-enter Speaking. Close the app and verify owned service cleanup as in the native acceptance record. Report sanitized categories and measurements only; do not copy transcripts, answers, raw WAV or unlocks into logs. Audible output and the cause of the earlier silent run remain pending this test.
