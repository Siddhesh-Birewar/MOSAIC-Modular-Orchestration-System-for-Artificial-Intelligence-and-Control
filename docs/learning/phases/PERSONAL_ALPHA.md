# Personal alpha consolidation — 20-topic guide

**Status:** integration candidate; owner acceptance open. Read the [integration
record](../../integration/PERSONAL_ALPHA_CANDIDATE.md) and [acceptance checklist](../../integration/PERSONAL_ALPHA_ACCEPTANCE.md).

1. **Problem:** Separate I02, UI, I03, I04 and I05 branches made one coherent personal alpha difficult to verify.
2. **Necessity:** A single candidate can test shared state, routing, authorization and visuals without promoting unfinished work to main.
3. **Prerequisites:** Verified integration `6e1d55c`, reviewed branch plan, existing test environments, no model/device load.
4. **Technologies:** Git worktrees/cherry-picks, Next.js/React/TypeScript, FastAPI backend, deterministic Node/Python tests and isolated Chrome.
5. **Selection rationale:** Incremental cherry-picks retain commit provenance; selective UI port keeps newer I02 security and resource code.
6. **Alternatives/trade-offs:** A wholesale UI branch merge would replace newer backend/contract/auth files. Selective port required manual state reconciliation and extra checks.
7. **Architecture/data flow:** `ChatBoundary` in [chat state](../../../frontend/particle-preview/components/chat/state.tsx) owns text-chat state; `useVoiceFixture` in [voice hook](../../../frontend/particle-preview/components/voice/use-voice-fixture.ts) owns fixture voice events. The [dashboard](../../../frontend/particle-preview/components/mosaic-dashboard.tsx) chooses presence from the active mode; one memoized halo persists across workspaces.
8. **Algorithms/mathematics:** I05 grants expire after 15 minutes; resource admission retains 3072+512+4096 MiB cold base. No new memory formula or inference path was introduced.
9. **Chronological implementation:** Cherry-pick I02 campaign; port reviewed UI files and preserve newer chat guards; cherry-pick I03, I04 and I05; resolve independent documentation blocks and dashboard routing; add capability labels; run fixture browser checks.
10. **Important code:** `useController`/`send` in [chat state](../../../frontend/particle-preview/components/chat/state.tsx), `VoiceSession` in [voice lifecycle](../../../frontend/particle-preview/lib/voice/session.ts), `handle` in [I05 transport](../../../frontend/particle-preview/lib/productivity/transport.ts), and `capabilityFor` in [capability model](../../../frontend/particle-preview/lib/integration/capabilities.ts).
11. **Communication:** UI polish was reviewed at `5cbd406`; owner-only gates are stated in the candidate and checklist. No credentials, prompts or owner records were copied to documents.
12. **Commands:** From `frontend/particle-preview`, run `npm run test:integration`, `npm run typecheck`, `npm run build`; backend checks use the existing `/private/tmp/mosaic-i01-venv/bin/python -m pytest` from `backend`. Native commands are only documented for owner review.
13. **Errors/root causes/solutions:** System Python lacked pytest; existing project venv worked. Symlinked dependencies crossed the Next workspace root; an ignored local copy fixed build resolution. Git conflicts were independent appended histories except dashboard routing, which combined UI draft restore, Voice fixture and Productivity.
14. **Performance experiments:** Browser visual checks and 800×600 overflow check occurred; frame rate, host memory comparison, native WebView and physical audio are unmeasured.
15. **Security:** I02 and I05 grants remain separate, backend tokens server-only, no automatic model retry, no physical device access, no owner data, no new filesystem roots.
16. **Testing:** 71 focused I02 backend tests passed after the calibration pick; the final focused backend suite passed 91. The consolidated frontend passed 51 tests, typecheck and production build; contract 1.0.3 export check passed. Browser observed one halo, face↔orb and fixture Voice Speaking only after playback-start.
17. **Git evidence:** Candidate starts at `6e1d55c`; incremental commits and source hashes are listed in the [candidate record](../../integration/PERSONAL_ALPHA_CANDIDATE.md). No main merge/tag.
18. **Limitations:** I02 real-model completion, I05 private-data review, I03/I04 physical tests, native toolchain/build and performance comparison remain open.
19. **Rebuilding exercise:** Recreate the dashboard conflict from UI/I03/I05 tips and combine one chat draft restore, one Voice fixture controller and one Productivity route; run typecheck and inspect the resulting presence state.
20. **Educational content idea:** Show a fixture Voice session staying in Thinking until playback-start, then explain why a green test does not equal physical speaker acceptance.
