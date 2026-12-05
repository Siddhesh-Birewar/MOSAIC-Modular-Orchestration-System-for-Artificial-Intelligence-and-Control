# Frontend particle checkpoint — 2026-12-05 (work in progress)

## Scope and evidence

Verified Git baseline: `v0/mosaic-premium-frontend` at `2212b86`. Download architecture differs, so exact export ancestry is not proven. Checkpoint `ca9863a` was pushed before optimization. The isolated app lives in [frontend/particle-preview](../../frontend/particle-preview/README.md). Existing backend, v0 app and approved prototypes are preserved. No merge or completion tag is authorized for this task.

## Profiling

Verified: Chrome trace exported with 342251 events, including V8 CPU samples. In the roughly 58.3 seconds of sampled stacks, avatar `animate` included about 30.7 seconds, with `updateSilhouetteMask` including 7.8 seconds. Self samples: animate 21.2s, mask function 3.4s, Canvas arc 3.5s, particleAlpha 1.7s. These are sampled CPU attribution, not whole-device CPU utilization. `program` samples are unattributed. Trace files remain local; generated profiling outputs are not tracked.

A 20-second before sample at 1280×633, DPR 1: 54.18 FPS, median 16.7ms, p95 33.3ms, zero long tasks, 45.4MB JS heap. Three canvases: avatar WebGL2, mask Canvas2D, halo WebGL2.

Failed experiment: rasterizing circles into a reused ImageData mask measured 27.53 FPS, median 33.3ms, p95 66.6ms, 80 long tasks totaling 4962ms, heap 55.9MB. Reverted the experiment. The second trace export failed with browser daemon resource error 35; doctor confirmed a browser launch communication failure.

Retained changes sample (20 seconds, same 1280×633, DPR 1): 39.17 FPS, median 16.7ms, p95 49.9ms, 8 long tasks totaling 498ms, heap 51.2MB, adaptive lightweight. This is not evidence of an improvement. Trace overhead differs, adaptive state and other active renderers confound comparison; no speedup or 60 FPS acceptance is claimed. System process snapshot showed multiple busy renderers, not proof of this app's specific utilization. GPU timing and GPU memory were not validly measured in this pass.

## Implementation and alternatives

[createOrbEngine](../../frontend/particle-preview/lib/orb/orb-engine.ts) retains approved face geometry and mask paths. Static sine/cosine terms are precomputed in `build` and combined with per-frame time using the angle-addition identity. Orb colors are not uploaded while morph is zero. Resizing scales existing particle positions and velocities instead of rebuilding geometry. Adaptive alpha transitions interpolate over time; internal resolution remains adaptive. [Grain](../../frontend/particle-preview/lib/orb/orb-geometry.ts) holds cached motion terms. GPU simulation migration is deferred because a full rewrite would risk changing approved interactions before a stable benchmark exists.

[useAdaptiveQuality](../../frontend/particle-preview/components/mosaic-dashboard.tsx) already uses measured frame pressure and hysteresis. Modes are labeled High, Balanced, Lightweight. Lightweight reduces backdrop blur while retaining glass. Existing halo remains paced near 30 FPS with one persistent instance and cached dim regions. No density reduction was added by this optimization. Three persistent animation callbacks in idle: avatar, halo, adaptive monitor. Listening adds microphone sampling; resize/layout use transient callbacks. These are source-level counts, not instrumented callback census. Visibility suspension was retained.

## Verification and limits

TypeScript checks passed during development. Browser resizing to 720×900 verified all four identity controls with elementFromPoint; minimize/restore and reversible Orb state worked, mask was 360×450 and one halo remained. This is browser viewport resizing, not an operating-system window drag. Full screenshot preserved face and halo appearance. Expanded/collapsed navigation, smaller desktop, final error check and final source typecheck are recorded when available. Longer comparable interactive benchmarking, valid GPU timing and physical MacBook Air M4 acceptance remain pending.

## Learning and rebuilding

The sine addition identity preserves motion while avoiding repeated transcendental calls. Typed buffers alone do not guarantee speed: Canvas raster paths can outperform JavaScript pixel loops. A checkpoint isolates accepted visuals before experiments. Rebuild exercise: compare direct sine and cached angle addition within floating-point tolerance, resize while preserving displacement, inspect hit targets through stacking contexts, then collect fixed-quality warmed measurements without profiler overhead. Keep synthetic content only; do not commit local traces, caches, credentials or environment files.

## Security and status

Frontend only; no backend changes or restarts, no API modifications, no large models, no secrets. Existing remote frontend/prototype branches are untouched. Performance acceptance remains open. Educational content idea: demonstrate why a visible button can still be blocked by an ancestor stacking context, and show an optimization rejected by measurement.

Verified follow-up: 980×740 browser viewport, all four identity controls passed pointer hit tests with navigation both collapsed and expanded; navigation retained the identical halo canvas with width 980px. Final `npx tsc --noEmit` passed.

Final desktop: 1440×1000, all four controls passed hit testing; one 1440px halo. The cached motion identity differed from direct sine by at most 1.4e-14 across 10000 browser samples. A screenshot exposed ghosted adaptive particles: CPU and GLSL had calculated pseudo-random ranks independently. They now share one precomputed Float32 rank attribute so skipped CPU particles are also fully hidden by the shader. A development browser recorded an unlocated Uncaught promise error; clean reload checking is pending.

Final settled sample after shared-rank fix at 1440×1000 (20 seconds, lightweight): 15.78 FPS, median 66.6ms, p95 100ms, 244 long tasks totaling 17355ms, JS heap 80.8MB. This larger initial viewport creates more avatar particles than the 1280×633 sample, so the result is not a comparable before/after pair. It fails the 60 FPS target. The final clean browser error check returned no errors. Remote verified `727c2cf6c9af078083fcbcf00bfa9c9370f1c400`; source checkout clean before this evidence-only update. Full performance acceptance and OS-window-drag verification remain incomplete.

### Orb halo mask orientation fix (2026-12-05)

Confirmed source defect: halo screen coordinates use a top-left origin but canvas texture upload enabled `UNPACK_FLIP_Y_WEBGL`. This mirrored the live silhouette vertically, clearing a blank circle opposite the visible orb. Upload now keeps row zero at texture v=0. Avatar geometry and orb animation are unchanged. TypeScript passes. Source: `frontend/particle-preview/components/silver-particle-halo.tsx`, mask upload in `SilverParticleHalo`. Browser visual verification follows a clean reload; performance acceptance remains open.
