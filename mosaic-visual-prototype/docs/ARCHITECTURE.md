# Animation architecture

## Geometry first

No local GLB, glTF or OBJ humanoid appeared in the inspected Projects, Downloads,
or chat workspace. Instead of adopting an unlicensed scan, the prototype builds
an original continuous loft. Cross-sections describe the chest, shoulders,
trapezius, neck, jaw, cheek plane, forehead and cranium. Cubic interpolation joins
those sections; narrow smooth displacements imply a facial plane and clavicle
without eyeballs, lips or identity. The model is genuinely three-dimensional,
not an image or depth map. Front and three-quarter views were inspected before
adding the particle simulation.

`BustGeometry.ts` and `generate-model.mjs` produce a local glTF 2.0 binary. The
GLB has no external textures, skinning, animations or decoder dependency.
`ModelSampler.ts` loads all meshes using GLTFLoader, bakes world transforms into
geometry before merging, recenters and normalizes the vertical extent to 3.23
units. Sampling the merged world-space triangles makes allocation area-weighted
across all surfaces, including nonuniformly transformed input meshes. Surface
normals are transformed with the geometry and normalized after interpolation.
A seeded sampler gives repeatable rest positions and grain variation. No global
random-number generator is replaced. This prototype does not support animated
skinned/morph-target assets as sampling sources.

## GPU data and integration

High quality uses a 317×317 grid (100,489 texels); only 100,000 particles are
drawn. Unused texels have rest alpha -1 and are masked by both compute shaders.
Medium uses 256×256 and Low uses 174×174. Immutable rest position/seed occupy one
RGBA32F texture. Position and velocity each have two ping-pong render targets
and an initial-state texture. Position/normal/seed/lookup attributes live in one
BufferGeometry. One THREE.Points object submits all grains.

`ParticleSimulation` wraps the official GPUComputationRenderer. Dependencies
read the previous pair of textures, then write the next pair. A fixed 1/120 s
step, at most six steps per frame, bounds integration after stalls. Exponential
damping is independent of display frame rate. At normal frame rates 60/120 Hz,
the same number of simulation steps is integrated per elapsed second. Very long
stalls deliberately drop simulation time rather than accumulating unbounded work.

The velocity shader combines spring attraction, damping, pointer repulsion,
tangential flow and a small spatial sine flow field. A spatial threshold staggers
release. Each particle receives an impulse once as its release mask crosses
0.5; velocity alpha remembers this state. Returning restores spring strength.
Speeds are capped at 3 units/s, distant particles receive a restoring force, and
finite/bounds checks guard the state. The rest texture is never a render target.
Only explicit Reset restores textures immediately; normal Rebuild uses springs.

`verifyGpu()` intentionally performs GPU readback only on explicit developer
request. It checks finite values, displacement, reconstruction and unchanged
rest data over repeated cycles. Ordinary animation never reads positions back
or updates particle arrays on the CPU.

## Grain rendering

The particle vertex shader handles perspective size, subtle chest breathing,
small normal drift and directional silver lighting using original normals.
The fragment shader clips an irregular faceted grain shape. Depth testing and
depth writing are enabled, blending is opaque, and there is no bloom. Lower
chest density is dithered by stable seed rather than by transparent accumulation.
Only the particle cloud is visible; the interaction mesh material is invisible.

The lighting is an economical artistic approximation: normals are rest-surface
normals, not individually simulated grain orientations or a full microfacet
material. No grain-grain collisions or physically exact granular solver exists.
During scatter the camera pulls back gently to keep the cloud in frame, then
returns to the frontal composition.

## Interaction and state

`InteractionController` maps Pointer Events through a Raycaster to the hidden
mesh. The hit and camera axis are transformed to the same local frame as the
particles. This stays consistent with tracking rotation. Mouse, pen and touch
use the same path; pointer capture, cancellation, lost capture and secondary
pointers are explicitly handled. A 7-pixel movement threshold selects drag; a
shorter-than-500 ms tap can scatter only if it started on the bust.

`AnimationController` owns all phase transitions. A separate speaking flag holds the assembled idle state and interrupts autonomous dissolving through spring return. The renderer eases an adjustable normal-space wave and light variation through the whole bust; it does not change rest positions. The caller must explicitly set the speaking flag when playback starts and clear it when playback ends or is cancelled. The Studio control provides a silent preview.

A manual scatter uses a one-time radial and tangential impulse for a curved boomerang arc, releases for about 1.05 seconds, then pulls back over a 1.6-second return phase. The automatic dissolve retains its slower 2.5-second return. GPU velocity remains bounded and the same rest texture guides both.

`AnimationController` owns all phase transitions. Pause stops time and rendering.
User movement interrupts automatic dissolve. Vortex takes precedence over
scatter, and release reassembles. Automatic progression resumes after the return
and an idle interval. Tracking is a small rigid bust rotation (±10° yaw, ±5°
pitch), not skeletal head articulation; the scene and camera do not orbit.

The fallback requires WebGL2 but not floating-point render targets. It limits
sampling to 30,000 and computes reversible analytical offsets in the vertex
shader. It is visibly simpler and does not claim the primary path's persistent
velocity or spring physics. A browser without WebGL2 receives an explicit error.

## Lifecycle, performance and safety

`ParticleHumanoid` owns rendering and lifecycle; `DebugPanel` is optional. No
backend, microphone, local AI model, database, application launch or paid API is
connected. Geometry and shaders are served locally. Vite binds to localhost.

ResizeObserver adjusts projection and pixel ratio. Sustained slow frames reduce
DPR, and prolonged fast frames can cautiously restore it. DPR never exceeds
1.75 or the device's native value after adaptation. Visibility changes pause
rendering and resume only if visibility caused the pause. Reduced-motion users
start paused; explicit Resume opts into motion.

Destroy invalidates an in-flight load, cancels RAF, aborts listeners, disconnects
observers, releases capture, stops recording tracks and disposes the GL context.
The r180 GPU helper disposes targets and initial textures but not variable
materials; the wrapper explicitly disposes both simulation shader materials.
One geometry rebuild occurs on a quality/count change, never each frame.

The public model URL can be supplied for embedding. Runtime CSS and the Studio
panel are not imported by the reusable component. The embedding application
must supply a sized container and build support for GLSL `?raw` imports.
