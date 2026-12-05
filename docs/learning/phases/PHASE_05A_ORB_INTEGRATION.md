# Phase 5A prototype: avatar to rose orb

Status: **integration prototype; manual visual acceptance pending**. This does not complete the deferred Phase 5 dashboard. Source: [`avatar-orb-integration.html`](../../../frontend/prototypes/avatar-orb-integration.html). The unchanged approved references are [`rose-particle-orb.html`](../../../frontend/prototypes/rose-particle-orb.html) at `70e66e5` and [`silver-sand-baseline.html`](../../../frontend/prototypes/silver-sand-baseline.html) at `fe2a7bd`.

1. **Problem:** the approved particle avatar needs a reversible compact identity.
2. **Necessity:** keeping two animated canvases active would duplicate rendering work.
3. **Prerequisites:** read both standalone HTML references and verify their pinned commits.
4. **Technologies:** browser WebGL2, GLSL point sprites, typed arrays, and Canvas 2D fallback; no new package.
5. **Selection rationale:** one particle buffer reuses the avatar renderer and keeps the orb's source seed and equations.
6. **Alternatives:** a second Canvas exactly reproduces the orb but runs two render loops. A generic shader sphere loses the approved ribbon currents. Both were rejected for this prototype.
7. **Data flow:** the avatar grains keep their rest coordinates; 8,000 carrier grains map to the orb seed; the remaining grains move toward the orb and fade. The visible carrier set alone updates at full compact size.
8. **Mathematics:** `orbRand` uses the reference seed 41 and sphere sampling. `ease` blends avatar targets with the reference orb's wave, projection, ribbon and lighting equations. A second ease phase reduces radius and moves the sphere to the top right. Spring velocity keeps particle positions continuous.
9. **Chronology:** fetched `feature/rose-particle-orb`, confirmed commit `70e66e5`, ran it on localhost, created `feature/rose-orb-avatar-integration` from that commit, then integrated the avatar renderer in a new standalone file.
10. **Important code:** `orbSeeds`, `setMorphTarget`, `setVoiceMode`, `uploadStatic`, and `animate` in the integrated HTML. The original baseline and reference files are unchanged.
11. **Communication:** voice buttons simulate states locally. No microphone, network or backend messages are sent.
12. **Commands:** from repository root, run `python3 -m http.server 5176 --bind 127.0.0.1 --directory frontend/prototypes`, then open `http://127.0.0.1:5176/avatar-orb-integration.html`.
13. **Errors:** a first prototype spent orb math on every expanded avatar grain, reducing sampled expanded FPS to about 49. Skipping orb math at zero morph restored about 60 FPS. The fallback path was separately checked with WebGL disabled.
14. **Performance:** on headless Chrome, 900×700 CSS pixels at DPR 2, a 120-frame requestAnimationFrame sample measured 60.0 FPS expanded and 60.0 FPS compact in WebGL2. The Canvas fallback measured 33.3 FPS expanded and 60.0 FPS compact. These are short samples, not sustained hardware guarantees.
15. **Security:** static local HTML uses no microphone access, API, remote script, credential or backend integration.
16. **Testing:** browser smoke exercised minimize, compact render, thinking, transcribing, error, click-to-expand, reassembly and uncaught errors in WebGL2 and Canvas fallback. `node --check` and `git diff --check` passed. Manual aesthetic acceptance remains pending.
17. **Git:** the new integration branch starts from the untouched orb reference commit. It is pushed as a prototype; no merge or release tag is planned before acceptance.
18. **Limitations:** no hoodie appears in the approved checked avatar source, so no hoodie asset was invented. Any future hoodie overlay should use the existing `.avatar-ui` fade. A long duration memory test and real device FPS test are pending.
19. **Rebuild exercise:** implement a third morph waypoint using the carrier grains while leaving `orbSeeds` and avatar rest positions unchanged; verify reverse continuity.
20. **Educational content:** show how a single particle buffer preserves two silhouettes and why seeded coordinates matter for an exact visual identity.
