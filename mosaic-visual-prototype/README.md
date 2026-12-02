# MOSAIC · Silver Sand

A standalone, local Three.js sculpture: an original faceless head-and-shoulders
mesh sampled into 100,000 silver grains. There is no MOSAIC backend integration.
This folder is independent of the MOSAIC repository and its remediation branch.

## Run

Tested with Node **25.9.0**, npm **11.12.1**, Three.js **0.180.0**, TypeScript
**5.9.3**, and Vite **7.3.8** on an Apple M4 with 24 GiB unified memory.
Use Node 22.18+ (or a newer supported Node release) for the native TypeScript tests.

```sh
cd mosaic-visual-prototype
npm install
npm run dev
```

Open **http://127.0.0.1:5173/**. The server binds only to localhost. Dependencies
need network access during initial setup; all assets and runtime code are local
after installation. `npm ci` reproduces the lockfile exactly.

```sh
npm test
npm run build
npm run preview
```

Production preview: **http://127.0.0.1:4173/**. `dist/` contains the self-contained
static frontend. Serve it with HTTP; opening `index.html` with `file://` is not
supported by browser ES modules. No GitHub repository or deployment was created.

## Interaction

- Move over the sculpture: localized displacement and restrained tracking.
- Click/tap the sculpture: a curved boomerang scatter, then automatic spring-driven reconstruction.
- Press and drag: a localized vortex; release returns the grains without also
  triggering a scatter. Clicking background does not scatter.
- The always-visible left rail has **Pulse**, **Scatter**, **Rebuild**, **Loop**, and **Pause/Resume**, plus a **Pulse intensity** slider buttons. **Pulse** toggles a traveling wave through the whole bust. Studio also provides a speaking preview. It is a visual preview; no microphone or speech engine is connected.
- Press **D** for Studio controls; **Escape** hides them. A discreet Studio button
  appears on hover/focus at the bottom right. Cinematic mode otherwise has no UI.
- Focus the canvas: **Enter** scatters, **R** rebuilds, **Space** pauses/resumes.
- The automatic cycle is enabled initially: 6 s idle, 2 s dissolve, 1.5 s flow,
  2.5 s return. Interaction interrupts it and restarts its idle interval.
- Reduced-motion preference starts a still preview with loop, breathing and
  tracking disabled. Resume is an explicit opt-in to animation.

Open `/?dev` to start with the tuning panel visible. All requested material and
force parameters are bounded. Quality presets are Low (30,000), Medium (65,536),
and High (100,000). Ultra is deliberately unavailable without a measured need.

`/?geometry` shows the original solid mesh **only for geometry inspection**, with
front/three-quarter controls. The normal scene never renders a solid mesh.
`/?fallback&dev` exercises the 30,000-grain analytical fallback even on capable GPUs.

## Reusable API

```ts
import { ParticleHumanoid } from './src/animation/ParticleHumanoid';

const sculpture = new ParticleHumanoid({
  modelUrl: '/models/mosaic-bust.glb',
});
await sculpture.mount(container); // container must have a nonzero width and height
sculpture.addEventListener('statechange', event => {
  console.log((event as CustomEvent).detail.state);
});
sculpture.setLoop(true);
sculpture.setQuality('medium');
sculpture.setParameters({ repulsionRadius: 0.52, brightness: 0.84 });
sculpture.setSpeaking(true); // call when external speech playback actually starts
sculpture.setSpeaking(false); // call when it stops or is cancelled
sculpture.scatter();
sculpture.rebuild();
sculpture.pause();
sculpture.resume(); // start() is an alias
sculpture.setInteractionEnabled(false);
sculpture.resize(); // ResizeObserver also handles container changes
sculpture.destroy();
await sculpture.mount(container); // same instance can mount again
```

Importing the component does not create UI. The optional `DebugPanel` belongs to
the prototype shell. Destroy removes its owned canvas, listeners, observer, RAF,
render targets, materials, textures and renderer. Destroy the panel separately
when embedding it. Concurrent mounting on the same instance is rejected.

## Verification and artifacts

- [Architecture](docs/ARCHITECTURE.md)
- [Performance and verification](docs/PERFORMANCE.md)
- [Known limitations and owner checks](docs/ACCEPTANCE.md)
- [Sources, licenses and attribution](THIRD_PARTY_NOTICES.md)
- [GPU readback results](docs/gpu-verification.json)
- [12-second canvas recording](docs/silver-sand-cycle.webm)

![Assembled](docs/screenshots/assembled.jpg)
![Scattered](docs/screenshots/scattered.jpg)
![Vortex study](docs/screenshots/vortex.jpg)

The screenshots and recording are earlier visual checkpoints; they predate the
latest grain, pulse and side-control refinements. The scatter/vortex study images
use deterministic GPU steps exposed through the Studio verification controls. They are real rendered frames, not proof of a
physical touch-device test. The video records the actual autonomous canvas.

To reproduce the model: `npm run model`. The bundled GLB is already generated,
so this is not required for installation or startup. Original source and asset
provenance are documented in `THIRD_PARTY_NOTICES.md`.
