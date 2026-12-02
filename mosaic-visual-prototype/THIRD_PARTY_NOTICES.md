# Third-party notices and provenance

Checked during this implementation on 2026-12-02. `package-lock.json` pins the
installed tree. There are no CDN scripts, remote fonts, hosted textures, runtime
APIs or downloaded humanoid assets.

## Software actually incorporated

- **Three.js 0.180.0**, three.js authors, MIT. Runtime renderer and official
  addons: GLTFLoader, MeshSurfaceSampler, BufferGeometryUtils,
  GPUComputationRenderer. These are installed imports, not copied reference
  project code. Full notice: [three-MIT.txt](docs/licenses/three-MIT.txt).
- **@types/three 0.180.0**, DefinitelyTyped contributors, MIT. Build-time type
  declarations. [Notice](docs/licenses/types-three-MIT.txt). A local declaration
  supplies `setRandomGenerator`, verified in Three r180's installed source but
  absent in these types.
- **Vite 7.3.8**, VoidZero Inc. and contributors, MIT. Development/build only.
  [License and bundled notices](docs/licenses/vite-LICENSE.md).
- **TypeScript 5.9.3**, Microsoft, Apache-2.0. Development/build only.
  [License](docs/licenses/typescript-Apache-2.0.txt).

Transitive development dependencies retain their package license files in
`node_modules`; their exact versions and declared licenses are in the lockfile.
The production JavaScript includes Three.js and its official addons. No other
reference project's source, textures, photographs, shaders or models were copied.

## Original local asset and shaders

`public/models/mosaic-bust.glb` is an original, deterministic anatomical loft,
created for this project by `src/animation/BustGeometry.ts` and
`scripts/generate-model.mjs`. It contains one untextured 3D mesh with 32,160
vertices and 64,000 triangles. It is not derived from a scanned person, photograph,
commercial model or reference repository asset. No third-party asset license is
required for this mesh. This notice does not assign a public license to the
owner's original project code or model.

All four files in `src/shaders/` are original project implementations of standard
rendering/simulation techniques. The project uses no external noise library.

## References inspected; no source or assets redistributed

- [Particle Face WebGL — Kelly Clovis](https://github.com/keldevca/Particle-face-webgl):
  inspected `src/FaceGeometry.ts`, `src/ParticleSystem.ts`, `src/main.ts` and
  `LICENSE`. MIT, copyright 2026 Kelly Clovis. Studied procedural anatomy,
  clamped tracking and shader assembly. Its feature-rich face, randomized grid,
  additive glow and HUD are not reused. Its code license was not treated as
  permission for any included model.
- [SandKit — Linkly AI](https://github.com/LinklyAI/SandKit) and
  [demo](https://linkly.ai/sandkit): inspected repository, `src/shaders.js` and
  `LICENSE`. MIT, copyright 2026 Linkly AI. Studied per-grain variation,
  staggered movement and gathering. Its image/depth-map engine is not included.
- [Dreamy Particle Effect — Dominik Fojcik, 2024-12-19](https://tympanus.net/codrops/2024/12/19/crafting-a-dreamy-particle-effect-with-three-js-and-gpgpu/):
  studied separate position/velocity textures, immutable originals, dependencies
  and raycast interaction. Original implementation here uses fixed time steps,
  exponential damping and bounded forces. No article code or assets copied;
  article publication does not establish a reusable asset license.
- [Phantom.land — Phantom Studios, 2025-06-30](https://tympanus.net/codrops/2025/06/30/invisible-forces-the-making-of-phantom-lands-interactive-grid-and-3d-face-particle-system/):
  studied depth-map silhouette and directional visual contrast. No face scans,
  depth maps, interface or React/GSAP implementation reused. Asset license not
  established; none imported.
- [Interactive Particles — Bruno Imbrizi](https://github.com/brunoimbrizi/interactive-particles)
  and [article, 2019-01-17](https://tympanus.net/codrops/2019/01/17/interactive-particles-with-three-js/):
  inspected README license and `TouchTexture.js`. Its stated license allows
  integration but restricts as-is redistribution and pluginized resale; this is
  not described as MIT. Studied interaction falloff and motion trails only.
  No code, textures or images copied.
- [Dissolve Effect — Jatin Chopra, 2025-02-17](https://tympanus.net/codrops/2025/02/17/implementing-a-dissolve-effect-with-shaders-and-particles-in-three-js/):
  studied spatial-noise thresholds and progressive release. No code, model or
  bloom pipeline copied; asset license not established.

References above were inspected from their live default branch/article, not
vendored at a pinned commit. Since no reference implementation was incorporated,
these are inspiration/source provenance, not third-party code dependencies.

Official API references checked against installed r180 source:
[GPUComputationRenderer](https://threejs.org/docs/pages/GPUComputationRenderer.html),
[MeshSurfaceSampler](https://threejs.org/docs/pages/MeshSurfaceSampler.html),
[GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html),
[Raycaster](https://threejs.org/docs/pages/Raycaster.html),
[BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html),
[ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial.html).
