# Phase 5A verification and remaining acceptance

This is an independent visual prototype, not a production release or backend
milestone. Visual polish is subjective; owner acceptance is still required.

## Observed and automated

- Original 3D geometry inspected frontally and at roughly 37° yaw before effects.
- Assembled silver grains, chest fade, scatter and localized vortex rendered in
  the Chromium-based in-app browser; saved real screenshots.
- Mouse click on the bust and drag across the face exercised through browser
  input. Dedicated GPU studies capture the disturbed states reproducibly.
- GPU readback: three scatter/return cycles and one vortex/return cycle; finite
  particle positions; original rest texture unchanged; negligible return error.
- Seventeen automated tests cover state priority, pause/resume, loop interruption,
  deterministic geometry and samples, parameter bounds, frame statistics, touch
  event routing, background clicks, drag-versus-click, cancel, second pointers,
  disabled interaction and listener teardown.
- Three successive browser destroy/remount cycles retained exactly one canvas.
  The renderer reported three geometries and seven textures after remount,
  matching its baseline. This is a resource-count check, not an OS GPU-memory
  leak proof. Explicit simulation-material cleanup was added after source review.
- Full animation cycle recorded from the canvas with browser MediaRecorder.
- TypeScript checking and Vite production build succeed. See PERFORMANCE.md for
  browser-specific measurements and remaining browser checks.

## Owner checks still required

1. Judge whether the faceless loft and silver grain surface meet the desired
   premium visual identity. It is an original stylized sculpture, not a licensed
   high-end sculpted anatomical scan. Further art direction may be worthwhile.
2. Test on a physical touchscreen and stylus. Synthetic touch event tests do not
   prove physical-device gestures or OS gesture cancellation.
3. Inspect subtle breathing, head tracking and vortex motion at native display
   scale. Tracking currently rotates the bust rigidly; a neck-weighted rig would
   be a separate geometry/interaction refinement.
4. Confirm comfort with motion, grain brightness and the default loop. Test the
   system reduced-motion preference and explicitly opt into motion only if wanted.
5. Test alongside the owner's normal workload if desired. No concurrent Ollama
   benchmark was started or configured. The present performance results do not
   guarantee 60 FPS during local inference.

## Accepted prototype limitations

- No Ultra preset. High stays at 100,000 rather than spending resources on an
  unproven 200,000-particle target.
- Float-unavailable fallback is lower-density analytical motion, not a physically
  equivalent solver. No WebGL1 implementation is included.
- Original surface normals remain attached to displaced particles; the grains do
  not tumble as individual rigid bodies. No self-shadow maps, bloom, or collision
  solver is used.
- Narrow phone-like aspect ratios favor keeping shoulder width visible, so the
  bust occupies less than the desktop target of roughly 65–75% viewport height.
- The tiny bottom-right Studio affordance is invisible until hovered/focused;
  use D or `?dev` to make controls immediately discoverable.
- A 60-second run is a sustained prototype check, not a thermal soak or battery
  life certification. Browser heap estimates exclude most GPU/unified memory.
- Native WebGL context loss reports an error and requires Remount; no silent
  automatic context-recovery loop is claimed.

No MOSAIC files, branches, databases, services, installed AI models or Ollama
configuration were changed. No GitHub repository was created or pushed.
