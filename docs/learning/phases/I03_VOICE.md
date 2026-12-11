# I03 voice preparation — 20-topic learning guide

**2026-12-10 owner voice correction (topics 1–20 below):** the owner confirmed orb tap-to-[Listen](../../../frontend/particle-preview/components/mosaic-dashboard.tsx) works but Arm Hey MOSAIC does not. The Arm controls were removed from the orb and [Voice settings](../../../frontend/particle-preview/components/voice/live-panel.tsx) without changing the approved audio pipeline or wake algorithm. Future always-on wake needs a separate design and physical acceptance. For explicit spoken note requests, [finishSpokenNote](../../../frontend/particle-preview/lib/voice/note-save.ts) waits for a private Notes receipt before a spoken success line; failure and uncertain completion have separate states. The [fixture](../../../frontend/particle-preview/tests/voice-note-save.test.mjs) uses synthetic content. No owner audio, model run, Bella output or device timing was measured in this follow-up. Rebuild the behavior with fake Chat and Notes responses, including a failed write; do not claim I03 complete.

**2026-12-09 long-dictation and wake continuation (topics 1–20 below):** trace [LongDictation](../../../frontend/particle-preview/lib/voice/dictation.ts) from owner Start to at most 20-second, 2 MB bounded WAV chunks, local Whisper, pause/stop/cancel, partial-text preservation on deferral and explicit Notes review. The [fixture](../../../frontend/particle-preview/tests/long-dictation.test.mjs) simulates five minutes without using a device. Trace the rolling [wake stream](../../../frontend/particle-preview/lib/voice/wake-audio.ts) across idle windows; the previous 2.5-second reset could split a phrase. The alternative of an unbounded recording was rejected because the voice endpoint accepts 30-second audio and resource use must be bounded. No actual sample rate, transcription latency, memory peak or physical recognition was measured; a fresh owner launch remains the acceptance gate. Rebuild by injecting PCM fixtures and asserting audio is cleared after cancellation.

**Second native check:** an owner-spoken wake attempt still yielded no result; the floating orb hid the error category. The [orb](../../../frontend/particle-preview/components/mosaic-dashboard.tsx) now shows content-free audio stages and a sanitized error. Disarm explicitly cancels a partial utterance. Hardware wake remains unaccepted until a fresh owner check identifies the failed stage and demonstrates an actual command response.

**First native wake check:** owner reported armed UI plus macOS mic indicator, but no answer to a deterministic phrase and no “Checking” state. The [capture](../../../frontend/particle-preview/lib/voice/wake-audio.ts) now checks Web Audio startup and first-sample delivery and reports content-free sample/speech stages, with a suspended-context [fixture](../../../frontend/particle-preview/tests/wake-voice.test.mjs). The exact failed stage and hardware outcome after this change remain pending; do not call I03 accepted.

**2026-12-09 owner-armed wake continuation (topics 1–20 below):** source review confirmed there was no persistent wake service; click-triggered endpointing was not “Hey MOSAIC.” The frontend now explicitly arms one [short-snippet PCM stream](../../../frontend/particle-preview/lib/voice/wake-audio.ts), invokes existing local Whisper only after speech, and uses the strict [WakeSession](../../../frontend/particle-preview/lib/voice/wake.ts) gate before the existing [VoiceSession](../../../frontend/particle-preview/lib/voice/session.ts) and Chat/ToolExecutor path. No new model, backend route, voice provider or native permission was added. The [synthetic test](../../../frontend/particle-preview/tests/wake-voice.test.mjs) covers ordinary-speech rejection, wake-plus-command, wake-only followed by command, cancellation and resource deferral; the user must separately verify WKWebView microphone permission, recognition quality, re-arming and audible Bella. Trade-off: existing Whisper may be too costly under warning pressure; no benchmark or lower admission policy is claimed. Rebuild with fixture audio and assert zero command calls without the phrase, then inspect stop cleanup. The 30-second native Voice cap and unconnected long-form Capture mean 4–5 minute voice notes remain open; do not mark I03 complete.

**2026-12-09 resource lifecycle continuation (topics 1–20 below):** the owner-approved [model preflight](../../../scripts/acceptance/i02_owner.py) stopped before any voice stage at warning pressure and 4.99 GiB minimum available. The app-owned [KokoroWorker._idle](../../../backend/app/voice/neural.py) now wakes after a request, stops promptly under low headroom and ends its polling task after the worker exits. A synthetic [test](../../../backend/tests/test_neural_voice.py) verifies shutdown and later restart, with no physical synthesis. This trades later cold-start time for releasing owned worker memory sooner when pressure persists. The actual Whisper/Kokoro peaks, generated-audio time, device playback and host-memory before/after are pending; Bella, resource admission and cancellation are unchanged.

**Current Focus follow-up, 2026-12-09:** [MosaicDashboard](../../../frontend/particle-preview/components/mosaic-dashboard.tsx) now invokes the existing [useVoiceLive](../../../frontend/particle-preview/components/voice/use-voice-live.ts) without changing workspace. [FocusConversation](../../../frontend/particle-preview/components/chat/focus-conversation.tsx) presents the same canonical Chat/VoiceSession, resource deferrals, Stop, approvals and playback-ready action. A synthetic sequential resource test verifies STT, model and TTS reservations release between stages; it does not measure actual Whisper/Qwen/Kokoro peaks. Source/test evidence is distinct from owner microphone, Bella audio and orb acceptance. The existing 20 topics below remain the full I03 guide; this update changes presentation only.

**Automatic endpoint follow-up after `6699bfe`:** [SpeechEndpoint](../../../frontend/particle-preview/lib/voice/endpoint.ts) consumes local PCM blocks only after an owner click/shortcut, rejects no-speech and very short bursts, and ends a bounded utterance after configurable silence. [browserAudio](../../../frontend/particle-preview/lib/voice/live-audio.ts) stops the microphone before Whisper; [VoiceSession](../../../frontend/particle-preview/lib/voice/session.ts) remains the single phase source and never enters Speaking until playback starts. Four new deterministic endpoint tests passed within the 88 frontend checks. Real microphone/noise conditions, natural turn completion, Bella self-trigger prevention and physical Stop remain owner tests. This is not a wake-word implementation or a measured voice-latency improvement.

**Current shared-composer follow-up:** owner confirms earlier native audible Bella at `90c1cea` (`86910e9` record). `7a13d49` moves voice into the canonical Chat composer, keeps read-aloud/replay/Stop in the same [VoiceSession](../../../frontend/particle-preview/lib/voice/session.ts), and separates cheap readiness from explicit preview synthesis. [The native shell's 20-topic follow-up](I11_NATIVE_SHELL.md) and [one owner session](../../integration/I11_NATIVE_REAL_ACCEPTANCE.md#trusted-desktop-follow-up--disposable-data) cover the current implementation. Physical cancellation and performance remain open; older pending-Bella descriptions below are historical.


**Native Bella restoration, 2026-12-07:** source-verified regression at [native profile](../../../scripts/acceptance/i11_native_real_backend.py) and [voice proxy](../../../frontend/particle-preview/lib/voice/transport.ts) forced macOS speech. Code `8f71664` restores the original [Kokoro worker](../../../backend/app/voice/neural.py), pins `af_bella`/speed 1.0, keeps `hf_alpha` for future Hindi/Hinglish review, and preserves the [playback lifecycle](../../../frontend/particle-preview/lib/voice/session.ts). Read-only host checks found the existing MLX environment and cached voice assets. 147 backend and 73 frontend deterministic checks passed; actual synthesis, memory samples, first playable audio, audibility and owner Bella rating are pending. The [I03 record](../../integration/I03_VOICE_PREPARATION.md) gives the exact owner procedure. The 20 topics below describe the earlier fixture milestone; use this update for current native status.

The numbered preparation and follow-up sections below are chronological records; their
fixture-only and macOS references describe earlier checkpoints. The current opt-in
native pipeline is implemented, with physical Bella acceptance still pending. Read
the [current integration record](../../integration/I03_VOICE_PREPARATION.md) and
the [typed session](../../../frontend/particle-preview/lib/voice/session.ts).

## Current Bella correction across the 20 learning topics

1. **Problem:** the owner heard macOS speech after native playback began; source inspection found two hardcoded macOS selections.
2. **Necessity:** the approved voice identity is part of the product behavior, so a valid WAV alone is insufficient.
3. **Prerequisites:** reuse the installed MLX runtime, cached Kokoro weights and Bella voice file; owner hearing is still required.
4. **Technologies:** the existing Python Kokoro/MLX worker, FastAPI route, Next same-origin proxy and WKWebView player.
5. **Selection rationale:** reuse the approved offline `af_bella` route and keep the [language map](../../../backend/app/voice/text.py) for `hf_alpha`.
6. **Alternatives/trade-offs:** macOS speech remains an explicit optional provider; automatic fallback would conceal a regression.
7. **Architecture/data flow:** native settings → Kokoro worker → WAV receipt → proxy validation → browser playback → avatar/orb Speaking on `playing`.
8. **Algorithms/mathematics:** three read-only memory samples provide a sampled minimum; MLX peak and host available memory overlap in unified memory.
9. **Chronology:** owner report → locate profile/proxy overrides → verify cache/runtime → restore policy and lock path → add receipt and UI tests → request physical owner check.
10. **Important code:** [native profile](../../../scripts/acceptance/i11_native_real_backend.py), [VoiceEngine](../../../backend/app/voice/neural.py), [proxy](../../../frontend/particle-preview/lib/voice/transport.ts), [panel](../../../frontend/particle-preview/components/voice/live-panel.tsx).
11. **Communication:** status exposes configured and last completed synthesis separately; sanitized errors and timing contain no speech text or audio.
12. **Commands:** run the bounded synthetic checks and owner-only launch listed in the [I03 record](../../integration/I03_VOICE_PREPARATION.md).
13. **Error and solution:** disposable `HOME` hid the original cache and lock; explicit owner-scoped paths restore both without changing disposable data storage.
14. **Measurements:** 147 backend and 73 frontend fixture tests passed; physical synthesis, first playable audio and audible onset have not been measured.
15. **Security:** private unlock, exact origin, backend token isolation, voice admission, cancellation and no automatic model loading remain in place.
16. **Testing:** synthetic receipts assert Kokoro/Bella/English/no fallback; mismatched provider and missing assets are rejected or surfaced.
17. **Git evidence:** implementation is `8f71664` on `feature/personal-alpha-native-shell`; I03 remains work in progress without a merge or tag.
18. **Limitations:** only the English native path is restored; Hindi/Hinglish quality, actual Bella sound and device cancellation require owner checks.
19. **Rebuild exercise:** inject a macOS synthesis receipt into the proxy fixture and verify it cannot produce a playable response.
20. **Educational idea:** show how a backend default can be overridden twice by integration code and why an explicit audio receipt prevents recurrence.

1. **Problem:** MOSAIC has backend speech endpoints, but the real frontend must not
   activate devices before its chat and security gates pass.
2. **Necessity:** A typed lifecycle lets future hardware integration be reviewed without
   confusing a mock animation with audible speech.
3. **Prerequisites:** I02 authenticated real chat and streaming acceptance, voice API
   contract review, and explicit physical owner consent remain pending.
4. **Technologies:** TypeScript ports and Node's deterministic test runner; existing
   FastAPI voice endpoints are inspected, not called.
5. **Selection rationale:** Injectable interfaces keep hardware and credentials outside
   the pure lifecycle. See `VoicePorts` and `VoiceSession`.
6. **Alternatives/trade-offs:** Wiring `getUserMedia` now would expand permissions and
   acceptance scope. A fixture cannot measure actual microphone/audio quality.
7. **Architecture/data flow:** Permission → bounded WAV capture → transcription →
   response → bounded synthesis → playback-ready → playback-start event → Speaking.
   Concrete device/network adapters are deliberately absent.
8. **Algorithms/mathematics:** At most 2×1024×1024 capture bytes and 1,000 speech-text
   characters match the existing backend request ceilings.
9. **Chronological implementation:** Inspected backend contracts and current avatar/orb
   modes; added pure ports, transition handling, deterministic fixtures, then a labeled
   dashboard panel driven by the same session state.
10. **Important code:** `VoiceSession.run`, `VoiceSession.cancel`, `voicePresence` in
    [session.ts](../../../frontend/particle-preview/lib/voice/session.ts),
    [fixture panel](../../../frontend/particle-preview/components/voice/fixture-panel.tsx)
    and the [API](../../../backend/app/api/voice.py).
11. **Communication:** `onState` emits phase and sanitized reason only. It never emits
    transcripts, generated answers, WAV bytes or credentials.
12. **Commands:** From this worktree, `cd frontend/particle-preview && npm run typecheck &&
    npm run test:integration`; tests never ask for microphone permission.
13. **Errors/root causes/solutions:** A first fixture run failed because Node's
    strip-only TypeScript mode does not accept parameter properties. Explicit fields
    fixed the fixture; this was a test-runtime syntax issue, not a voice service error.
14. **Performance experiments:** None. Synthetic stage timing is not device-stream,
    generated-audio or physical audible timing.
15. **Security:** No browser token, live device port or shell action. Permission denial
    stops before capture; cancellation releases late capture data.
16. **Testing:** Current verification: 34/34 frontend integration tests, typecheck,
    production build and isolated localhost UI flow. Fixtures cover stage order,
    denial, resource deferral, cancellation, late events, bounds and recovery; they
    do not verify real speech or audible playback.
17. **Git milestones:** This unreleased preparation branch starts from verified I02
    checkpoint `6e1d55c`. Manual acceptance remains open, so no merge or tag is due.
18. **Limitations:** No concrete HTTP adapter, real permission prompt, real model,
    physical device or canonical conversation handoff exists here. The UI is explicitly
    a synthetic preview.
19. **Rebuilding exercise:** Replace one injected port with a synthetic delayed port,
    cancel during it, and assert no later port runs or content is logged.
20. **Educational content idea:** Demonstrate how one state machine can drive an
    avatar and orb while the hardware integration remains safely off.

## 2026-12-07 native live adapter follow-up (physical acceptance pending)

1. **Problem:** The fixture could demonstrate states but could not carry owner-controlled microphone audio through the real local services.
2. **Necessity:** Owner-reported I02 completion permits a gated physical voice trial while preserving text chat admission and private unlock.
3. **Prerequisites:** The owner confirmed visible I02 streaming and reopened history. Local Whisper Small and `whisper-cli` are checked at debug launch; owner permission and audible tests remain pending.
4. **Technologies:** Existing React/Next, Tauri WKWebView, FastAPI `/voice` routes, Web Audio, HTML audio and local macOS `say`; no new package or model.
5. **Selection rationale:** [VoiceSession](../../../frontend/particle-preview/lib/voice/session.ts) already gives one lifecycle and playback-start gate, so concrete adapters were added around it.
6. **Alternatives/trade-offs:** A separate native microphone plugin would add another privilege boundary. Browser Web Audio is simpler for the debug spike; ScriptProcessor is deprecated and may need later replacement after physical measurements.
7. **Architecture/data flow:** User click → WebView microphone permission → bounded PCM WAV → authenticated same-origin [proxy](../../../frontend/particle-preview/lib/voice/transport.ts) → Whisper → existing I02 chat stream/admission → macOS synthesis → `playing` event → avatar/orb Speaking.
8. **Algorithms/mathematics:** [encodeWav](../../../frontend/particle-preview/lib/voice/live-audio.ts) projects sampled floats to 16 kHz mono signed 16-bit PCM; 30 seconds is about 960,044 WAV bytes, within the 2 MiB backend limit.
9. **Chronological implementation:** I02 owner confirmation was recorded; warm resource copy corrected; opt-in profile, fixed voice proxy, audio ports, live panel and explicit native permission scope were added; deterministic checks preceded any physical action.
10. **Important code:** [owner launcher](../../../scripts/acceptance/i11_native_owner_launch.py), [real profile](../../../scripts/acceptance/i11_native_real_backend.py), [native permission callback](../../../src-tauri/src/main.rs), [live controller](../../../frontend/particle-preview/components/voice/use-voice-live.ts), [chat handoff](../../../frontend/particle-preview/components/chat/state.tsx).
11. **Communication:** `VoiceState` conveys phase/reason; the UI shows transcript and answer to the owner. Server diagnostics remain content-free and do not expose unlocks, audio or backend tokens.
12. **Commands:** In the permanent worktree, `cd frontend/particle-preview && pnpm run test:integration && pnpm run typecheck && pnpm run build`; `cd src-tauri && cargo test`; `backend/.venv/bin/python -m pytest backend/tests/test_voice.py backend/tests/test_voice_reliability.py -q`. The separate owner launch command is in [the I03 record](../../integration/I03_VOICE_PREPARATION.md).
13. **Errors/root causes/solutions:** No physical failure has been observed for this adapter. The first updated launcher unit test received unittest's command arguments; giving `main` explicit arguments fixed that synthetic test. This says nothing about microphone behavior.
14. **Performance experiments:** None for the new path. Cold load, generated speech, device-stream start and physical audible delay are pending separate owner measurements.
15. **Security:** The mode requires `--voice`, the existing expiring chat grant and exact origin. Only microphone permission can be allowed in that debug mode. Fixed backend routes and bounded bodies preserve the bearer secret on the server; admission and empty filesystem roots remain unchanged.
16. **Testing:** Synthetic transport cases cover opt-in, grant, WAV bounds, fixed synthesis and unauthorized cancellation; existing lifecycle fixtures cover denial, late events, deferral and Speaking after playback start. Tests cannot prove the macOS permission prompt or audible output.
17. **Git milestones:** The native branch is work in progress. I02 owner closure was recorded separately; I03 physical acceptance remains open, so no main merge or milestone tag is due.
18. **Limitations:** English only, one utterance, debug native app, prebuilt local Whisper Small, no continuous streaming STT, no verified physical timing, no production package, and unresolved native minimize behavior.
19. **Rebuilding exercise:** With disposable fixtures, deny microphone, cancel while capture is pending and make the playback `playing` event late; assert no model call after denial and no late Speaking.
20. **Educational content idea:** Show how an actual playback event, rather than generated text, controls a single animated assistant state.

## 2026-12-07 silent-output follow-up (owner audible retest pending)

**2026-12-09 resource/lifecycle continuation (all 20 topics remain covered below):** the owner reported an automatic speech endpoint and visible orb listening, while audible orb output is still pending. [ResourceManager.transcription](../../../backend/app/resources.py) now records a distinct Whisper decision and `voice_check` records Kokoro's decision, including sampled available/required/shortfall, reserve, other reservations, pressure and cached Ollama residency; the model decision remains separate. [VoiceSession](../../../frontend/particle-preview/lib/voice/session.ts) returns terminal visual presence to standby but retains the failure reason, transcript and already completed answer. [useVoiceLive](../../../frontend/particle-preview/components/voice/use-voice-live.ts) allows exact typed desktop tools without a selected LLM; open-ended requests still take the model path. Backend and frontend fixtures passed, but no mic, TTS or inference was initiated for this follow-up. The 6.27 GiB read-only host point is not a Whisper/Kokoro peak or the owner's prior admission-time reading. The owner must check one real spoken turn and physical sound separately; source-linked [procedure](../../integration/I11_NATIVE_REAL_ACCEPTANCE.md#orb-and-memory-follow-up--three-owner-checks) gives the limited check. A rebuilding exercise is to inject a synthetic synthesis deferral after a completed tool reply and assert the reply remains visible while Speaking never begins; a lesson can contrast generated text, synthesized WAV, playback start and audible onset.

1. **Problem:** Owner heard no speech after a visible real Qwen3 answer; the Voice view ended `Ready · Stopped`.
2. **Necessity:** The previous adapter collapsed playback failures into `adapter_error`, obscuring whether synthesis, decoding, autoplay or output routing failed.
3. **Prerequisites:** Owner verified capture, transcription, admission and answer; no new microphone or STT work is needed for this focused follow-up.
4. **Technologies:** Existing `/usr/bin/say`, FastAPI WAV route, `HTMLAudioElement`, Blob URLs and WKWebView; no new TTS model.
5. **Selection rationale:** Reuse the [same VoiceSession](../../../frontend/particle-preview/lib/voice/session.ts) for playback gating and add content-free diagnostics at its concrete audio port.
6. **Alternatives/trade-offs:** Installed Wry already defaults autoplay on; changing native policy is unsupported by the evidence. A direct owner-click playback retry handles a specific `NotAllowedError` without policy changes. Pre-synthesizing a fixed speaker-test phrase lets its Test button call `play()` during the click.
7. **Architecture/data flow:** TTS response → [WAV summary](../../../frontend/particle-preview/lib/voice/audio-diagnostics.ts) → Blob URL → `play()` → `playing` → Speaking → `ended` → Ready. On `NotAllowedError`, Audio ready waits for Speak response.
8. **Algorithms/mathematics:** PCM16 mono RMS is the square root of the mean squared normalized samples; peak is the maximum absolute normalized sample. Duration equals data bytes divided by sample rate and two bytes/sample. The summary stores no speech content.
9. **Chronological implementation:** Inspected backend synthesis, native CSP and installed Wry code; added WAV validation/error taxonomy, blocked-playback retry, speaker test/replay, fixtures, then owner retest steps.
10. **Important code:** [MacOSTTS.synthesize](../../../backend/app/voice/providers.py), [synthesize route](../../../backend/app/api/voice.py), [browserAudio](../../../frontend/particle-preview/lib/voice/live-audio.ts), [useVoiceLive](../../../frontend/particle-preview/components/voice/use-voice-live.ts) and [LiveVoicePanel](../../../frontend/particle-preview/components/voice/live-panel.tsx).
11. **Communication:** Stage diagnostics contain event category, byte count, duration, rate and amplitude only; no transcript, answer, credential or raw audio is logged. Cancellation origin is sanitized.
12. **Commands:** From the worktree, `cd frontend/particle-preview && pnpm run typecheck && pnpm run test:integration && pnpm run build`; owner-only launch is in the [I03 record](../../integration/I03_VOICE_PREPARATION.md).
13. **Errors/root causes/solutions:** The actual earlier silent cause is unknown without playback telemetry. Source confirms `Stopped` is cancellation; Wry's default autoplay setting weakens the expired-activation hypothesis. `NotAllowedError`, if observed, is now recoverable with a direct click.
14. **Performance experiments:** No physical audible timing was measured by this change. WAV summary cost and generated-audio time are separate from device-stream and audible timing.
15. **Security:** Only the existing authenticated fixed synthesis route is used. Speaker test sends a fixed phrase; replay uses cached bounded WAV. CSP and native permissions are unchanged.
16. **Testing:** Deterministic fake audio tests exercise blocked autoplay, direct-click retry, unsupported/decoding failures, cancellation and playback-only session behavior. They cannot verify the owner output device.
17. **Git milestones:** The I03 native branch remains work in progress; audible owner acceptance is required before any milestone merge or tag.
18. **Limitations:** Output-device routing and sound reaching speakers cannot be inferred from `playing`; WKWebView behavior in the owner run remains to be observed.
19. **Rebuilding exercise:** Make fake `play()` reject `NotAllowedError`, then accept after a simulated click; assert one VoiceSession stays Audio ready and Speaking starts only on `playing`.
20. **Educational content idea:** Compare “WAV generated,” “player started,” and “sound heard” as three distinct evidence levels.


## Native sentence integration — 2026-12-11 (topics 1–20)

1. Problem: native speech waited for generation, history reads and complete response synthesis.
2. Scope: remove waits, reuse sentence events, preserve Bella and personal data; wake remains deferred.
3. Prerequisites: distinguish synthesis readiness, player start and actual audible onset.
4. Requirements: no tools/reasoning exposed by the native text-only speech extension.
5. Architecture: backend Segmenter → strict same-origin projection → shared VoiceSession → existing Kokoro → browser playback.
6. Trade-off: Stable is default; Balanced is per-session opt-in until native continuity acceptance.
7. Flow: transcribe → route → stream → bounded text jobs → admitted synthesis → ordered playback → standby.
8. Algorithms: sequence validation, three-job backpressure, one active WAV, PCM replay join; deferred concurrent TTS waits until generation ends once.
9. Chronology: A/B checkpoint 72f3633 → connect sentences → cancellation/order fixtures → priority slot → timing fields → production build.
10. Source: [session](../../../frontend/particle-preview/lib/voice/session.ts), [projection](../../../frontend/particle-preview/lib/chat/wire.ts), [scheduler](../../../backend/app/models/scheduling.py).
11. Communication: fixture success is not physical audio acceptance; no measured real latency gain is claimed.
12. Commands: existing [owner procedure](../../integration/I03_VOICE_PREPARATION.md) defines the exact launch, fixed prompt, modes and stopping conditions.
13. Failures: fixtures detected duplicate playback cleanup; TypeScript detected a missing queued label. Both were corrected.
14. Measurements: in-memory numeric stage timings, request UUID, actual cold/resident admission and configured context; no owner trial collected yet.
15. Security: fresh per-launch identity, private scopes, no model text to shell, no budget reduction, no new TTS/STT listener.
16. Tests: [sentence fixtures](../../../frontend/particle-preview/tests/sentence-voice.test.mjs), [scheduling fixtures](../../../backend/tests/test_inference_scheduling.py), existing auth/resource/empty-stream/cancellation suites and production build.
17. Git: continue feature/personal-alpha-native-shell from 72f3633, preserving 4c5edb8 persistence; no merge/tag while manual gates remain.
18. Limits: installed whisper-server needs reviewed ownership/authentication and calibrated residency; CLI startup per chunk remains. Native voice/Notes restart and performance remain owner-gated.
19. Rebuild exercise: defer the first synthetic synthesis during generation, then verify sequential fallback does not rerun generation or duplicate a played sentence.
20. Teaching idea: compare default Stable and admitted Balanced event ordering with synthetic data, then explain why genuine p95 needs enough comparable physical trials.
