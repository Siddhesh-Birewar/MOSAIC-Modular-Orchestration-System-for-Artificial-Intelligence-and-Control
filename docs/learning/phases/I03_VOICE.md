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
