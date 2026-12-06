# I03 voice preparation — 20-topic learning guide

Status: fixture-only branch. No production microphone, playback or real-model voice
acceptance. Read [the integration record](../../integration/I03_VOICE_PREPARATION.md)
with [the typed session](../../../frontend/particle-preview/lib/voice/session.ts).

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
