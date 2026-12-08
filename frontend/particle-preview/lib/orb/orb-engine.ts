/**
 * Lifecycle-safe renderer ported from frontend/prototypes/avatar-orb-integration.html.
 * The animation equations, morph blending, pulse, scatter and drag behaviour are kept
 * from the approved prototype. Only the global state has been moved into a closure so
 * several lifecycles (for example React Strict Mode) can be created and disposed safely.
 */
import {
  AvatarGeometry,
  GRAIN_KIND,
  Grain,
  ORB_PARTICLE_COUNT,
  OrbSeed,
  baseParticleColor,
  createAvatarGeometry,
  createLcg,
  createOrbSeeds,
} from './orb-geometry';
import { decorativeRenderingPaused, observeDecorativeVisibility } from '../native-lifecycle';
import { silhouetteIntervalMs } from './mask-cadence';

export type OrbVisualMode = 'idle' | 'listening' | 'thinking' | 'speaking' | 'transcribing' | 'error';
export type OrbRendererName = 'WebGL2' | 'Canvas 2D';

export interface OrbEngineStats {
  renderer: OrbRendererName;
  particles: number;
  fps: number;
  averageFps: number;
  frameMs: number;
  width: number;
  height: number;
  devicePixelRatio: number;
}

export interface OrbEngineOptions {
  onStatusChange?: (label: string) => void;
  onRequestExpand?: () => void;
  onStats?: (stats: OrbEngineStats) => void;
  /** Receives a feathered mask built from the avatar's live projected particles. */
  silhouetteCanvas?: HTMLCanvasElement;
}

export interface OrbEngine {
  readonly renderer: OrbRendererName;
  setVoiceMode(mode: OrbVisualMode): void;
  setMorphTarget(target: 0 | 1): void;
  setSimulatedLevel(level: number): void;
  setSpinning(enabled: boolean): void;
  setContinuousDissolve(enabled: boolean): void;
  setPulsePower(power: number): void;
  setRenderScale(scale: number): void;
  setSimulationQuality(quality: number): void;
  setAdaptiveQuality(quality: number): void;
  setVisible(visible: boolean): void;
  setReducedMotion(enabled: boolean): void;
  setStatsEnabled(enabled: boolean): void;
  scatter(): void;
  rebuild(): void;
  pulse(power?: number): void;
  dispose(): void;
}

const AMPLITUDE: Record<OrbVisualMode, number> = {
  idle: 0.012,
  listening: 0.075,
  thinking: 0.04,
  speaking: 0.115,
  transcribing: 0.055,
  error: 0.09,
};

const VELOCITY: Record<OrbVisualMode, number> = {
  idle: 0.07,
  listening: 0.25,
  thinking: 0.7,
  speaking: 0.32,
  transcribing: 0.42,
  error: 0.12,
};

const COMPACT_ORB_RADIUS = 64;
const COMPACT_ORB_OFFSET_X = 110;
const COMPACT_ORB_Y = 115;
const COMPACT_ORB_HIT_RADIUS = 85;
const DRAG_THRESHOLD_PX = 7;
const SCATTER_SEED = 98231;

const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in float aSize;
layout(location=2) in float aAlpha;
layout(location=3) in vec3 aColor;
layout(location=4) in vec3 aOrbColor;
layout(location=5) in float aRank;
uniform float uMorph;
uniform vec2 uViewport;
uniform float uPixelRatio;
uniform float uAdaptiveQuality;
out vec4 vColor;
void main(){
  gl_Position=vec4(aPosition.x/uViewport.x*2.0-1.0,1.0-aPosition.y/uViewport.y*2.0,clamp(-aPosition.z*0.28,-0.95,0.95),1.0);
  float rank=aRank;
  float keep=uAdaptiveQuality>0.999?1.0:smoothstep(1.0-uAdaptiveQuality-0.08,1.0-uAdaptiveQuality+0.08,rank);
  gl_PointSize=max(1.0,aSize*uPixelRatio*mix(0.76,1.0,uAdaptiveQuality));
  vColor=vec4(mix(aColor,aOrbColor,uMorph),aAlpha*keep);
}`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision mediump float;
in vec4 vColor;
out vec4 fragColor;
void main(){fragColor=vColor;}`;

interface GpuResources {
  program: WebGLProgram | null;
  vao: WebGLVertexArrayObject | null;
  dynamicBuffer: WebGLBuffer | null;
  colorBuffer: WebGLBuffer | null;
  rankBuffer: WebGLBuffer | null;
  orbColorBuffer: WebGLBuffer | null;
  viewportUniform: WebGLUniformLocation | null;
  pixelRatioUniform: WebGLUniformLocation | null;
  morphUniform: WebGLUniformLocation | null;
  adaptiveQualityUniform: WebGLUniformLocation | null;
}

function ease(value: number): number {
  const v = Math.max(0, Math.min(1, value));
  return v * v * (3 - 2 * v);
}

function compileShader(context: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = context.createShader(type);
  if (!shader) throw new Error('Unable to create shader');
  context.shaderSource(shader, source);
  context.compileShader(shader);
  if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
    throw new Error(context.getShaderInfoLog(shader) ?? 'Shader compile failed');
  }
  return shader;
}

function particleAlpha(grainToDraw: Grain): number {
  if (grainToDraw.kind === GRAIN_KIND.lens) return Math.min(1, (grainToDraw.opacity ?? 0) * 1.55);
  if (grainToDraw.kind === GRAIN_KIND.hair) {
    const tone = grainToDraw.hairTone === undefined ? 0.5 : grainToDraw.hairTone;
    return Math.min(
      0.82,
      ((0.24 + (grainToDraw.opacity ?? 0) * 0.75 + (grainToDraw.hairLight || 0) * 0.26) * (grainToDraw.fade / 0.83)) *
        (0.79 + 0.42 * tone),
    );
  }
  if (grainToDraw.kind === GRAIN_KIND.hairFiber) return Math.min(0.65, 0.1 + (grainToDraw.opacity ?? 0) * 1.2);
  return grainToDraw.opacity ?? 0;
}

function canvasFill(grainToDraw: Grain): string {
  if (grainToDraw.kind === GRAIN_KIND.lens) {
    return grainToDraw.r > 0.96 ? '#42464b' : grainToDraw.r > 0.7 ? '#22252a' : '#08090b';
  }
  if (grainToDraw.kind === GRAIN_KIND.gold) {
    return grainToDraw.r > 0.7 ? '#ffe5a0' : grainToDraw.r > 0.25 ? '#d6ac50' : '#927037';
  }
  if (grainToDraw.kind === GRAIN_KIND.hair) return '#f3aeca';
  if (grainToDraw.kind === GRAIN_KIND.hairFiber) return '#ffe0ed';
  return '#ffd1e3';
}

/**
 * Creates the avatar/orb renderer for a canvas. Returns null when neither WebGL2 nor
 * Canvas 2D is available, so the caller can show a static fallback.
 */
export function createOrbEngine(canvas: HTMLCanvasElement, options: OrbEngineOptions = {}): OrbEngine | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: false });
  const ctx = gl ? null : canvas.getContext('2d');
  if (!gl && !ctx) return null;

  const silhouetteCanvas = options.silhouetteCanvas;
  const silhouetteContext = silhouetteCanvas?.getContext('2d') ?? null;
  const silhouetteScratch = document.createElement('canvas');
  const silhouetteScratchContext = silhouetteScratch.getContext('2d');
  let silhouetteLastRender = 0;
  let silhouetteRevision = 0;
  let silhouetteScaleX = 0.5;
  let silhouetteScaleY = 0.5;

  const renderer: OrbRendererName = gl ? 'WebGL2' : 'Canvas 2D';
  const orbSeeds: OrbSeed[] = createOrbSeeds();
  const scatterRandom = createLcg(SCATTER_SEED);
  const gpu: GpuResources = {
    program: null,
    vao: null,
    dynamicBuffer: null,
    colorBuffer: null,
    rankBuffer: null,
    orbColorBuffer: null,
    viewportUniform: null,
    pixelRatioUniform: null,
    morphUniform: null,
    adaptiveQualityUniform: null,
  };

  let W = 1;
  let H = 1;
  let S = 1;
  let CX = 0;
  let CY = 0;
  let simulationQuality = 1;
  let renderScale = 1;
  let adaptiveQuality = 1;
  let adaptiveQualityTarget = 1;
  let isVisible = true;
  let glDpr = 1;
  let geometry: AvatarGeometry = { grains: [], layers: [[], [], []] };
  let grains: Grain[] = geometry.grains;
  let layers: Grain[][] = geometry.layers;
  let orbCarriers: Grain[] = [];
  let orbColors = new Uint8Array(0);
  let glDynamic = new Float32Array(0);

  let time = 0;
  let last = 0;
  let yaw = 0;
  let spin = false;
  let continuousDissolve = false;
  let speaking = false;
  let reducedMotion = false;
  let burst = 0;
  let settle = 0;
  let pulseAge = -1;
  let pulsePower = 4;
  let activePower = 4;
  let nextLoop = 6;
  let nextTalk = 0;
  let morph = 0;
  let morphTarget: 0 | 1 = 0;
  let orbTime = 0;
  let orbAngle = 0;
  let orbAmp = 0.045;
  let orbSpeed = 0.25;
  let voiceMode: OrbVisualMode = 'listening';
  let simulatedLevel = 0.5;

  let rafId = 0;
  let disposed = false;
  let statsEnabled = false;
  let frameCount = 0;
  let frameTotal = 0;
  let frameWindowStart = 0;
  let lastFrameMs = 0;
  let lastStatus = '';
  let fpsNow = 0;

  const pointer = { x: -1000, y: -1000, active: false, down: false, drag: false, startX: 0, startY: 0 };

  const emitStatus = (label: string): void => {
    if (label === lastStatus) return;
    lastStatus = label;
    options.onStatusChange?.(label);
  };

  const compactCenter = (): { x: number; y: number } => document.documentElement.dataset.mosaicPresentation==='orb' ? {x:W/2,y:H*0.4} : ({ x: W - COMPACT_ORB_OFFSET_X, y: COMPACT_ORB_Y });

  function initWebGL(context: WebGL2RenderingContext): void {
    const vertex = compileShader(context, context.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
    const fragment = compileShader(context, context.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
    const program = context.createProgram();
    if (!program) throw new Error('Unable to create WebGL program');
    context.attachShader(program, vertex);
    context.attachShader(program, fragment);
    context.linkProgram(program);
    if (!context.getProgramParameter(program, context.LINK_STATUS)) {
      throw new Error(context.getProgramInfoLog(program) ?? 'Program link failed');
    }
    context.deleteShader(vertex);
    context.deleteShader(fragment);

    const vao = context.createVertexArray();
    context.bindVertexArray(vao);
    context.useProgram(program);

    gpu.program = program;
    gpu.vao = vao;
    gpu.viewportUniform = context.getUniformLocation(program, 'uViewport');
    gpu.pixelRatioUniform = context.getUniformLocation(program, 'uPixelRatio');
    gpu.morphUniform = context.getUniformLocation(program, 'uMorph');
    gpu.adaptiveQualityUniform = context.getUniformLocation(program, 'uAdaptiveQuality');

    gpu.dynamicBuffer = context.createBuffer();
    context.bindBuffer(context.ARRAY_BUFFER, gpu.dynamicBuffer);
    context.enableVertexAttribArray(0);
    context.vertexAttribPointer(0, 3, context.FLOAT, false, 20, 0);
    context.enableVertexAttribArray(1);
    context.vertexAttribPointer(1, 1, context.FLOAT, false, 20, 12);
    context.enableVertexAttribArray(2);
    context.vertexAttribPointer(2, 1, context.FLOAT, false, 20, 16);

    gpu.colorBuffer = context.createBuffer();
    context.bindBuffer(context.ARRAY_BUFFER, gpu.colorBuffer);
    context.enableVertexAttribArray(3);
    context.vertexAttribPointer(3, 3, context.UNSIGNED_BYTE, true, 3, 0);

    gpu.rankBuffer = context.createBuffer();
    context.bindBuffer(context.ARRAY_BUFFER, gpu.rankBuffer);
    context.enableVertexAttribArray(5);
    context.vertexAttribPointer(5, 1, context.FLOAT, false, 4, 0);

    gpu.orbColorBuffer = context.createBuffer();
    context.bindBuffer(context.ARRAY_BUFFER, gpu.orbColorBuffer);
    context.enableVertexAttribArray(4);
    context.vertexAttribPointer(4, 3, context.UNSIGNED_BYTE, true, 3, 0);

    context.bindVertexArray(null);
    context.enable(context.BLEND);
    context.blendFunc(context.SRC_ALPHA, context.ONE_MINUS_SRC_ALPHA);
    context.disable(context.DEPTH_TEST);
    context.clearColor(0, 0, 0, 0);
  }

  function uploadStatic(context: WebGL2RenderingContext): void {
    if (!gpu.colorBuffer || !gpu.dynamicBuffer || !gpu.orbColorBuffer) return;
    const order: Grain[] = [];
    for (const g of grains) if ((g.kind === 3 || g.kind === 4) && g.z < 0) order.push(g);
    for (const g of grains) if (g.kind === 0) order.push(g);
    for (const g of grains) if ((g.kind === 3 || g.kind === 4) && g.z >= 0) order.push(g);
    for (const g of grains) if (g.kind === 1 || g.kind === 2) order.push(g);

    const colors = new Uint8Array(grains.length * 3);
    const ranks = new Float32Array(grains.length);
    orbCarriers = order.slice(0, ORB_PARTICLE_COUNT);
    orbColors = new Uint8Array(grains.length * 3);
    glDynamic = new Float32Array(grains.length * 5);

    order.forEach((g, i) => {
      g.orbIndex = i % ORB_PARTICLE_COUNT;
      g.bufferIndex = i;
      const rankValue = Math.sin(i * 12.9898) * 43758.5453;
      ranks[i] = rankValue - Math.floor(rankValue);
      g.adaptiveRank = ranks[i];
      const color = baseParticleColor(g);
      colors[i * 3] = color >> 16;
      colors[i * 3 + 1] = (color >> 8) & 255;
      colors[i * 3 + 2] = color & 255;
    });

    context.bindBuffer(context.ARRAY_BUFFER, gpu.rankBuffer);
    context.bufferData(context.ARRAY_BUFFER, ranks, context.STATIC_DRAW);
    context.bindBuffer(context.ARRAY_BUFFER, gpu.colorBuffer);
    context.bufferData(context.ARRAY_BUFFER, colors, context.STATIC_DRAW);
    context.bindBuffer(context.ARRAY_BUFFER, gpu.dynamicBuffer);
    context.bufferData(context.ARRAY_BUFFER, glDynamic.byteLength, context.STREAM_DRAW);
    context.bindBuffer(context.ARRAY_BUFFER, gpu.orbColorBuffer);
    context.bufferData(context.ARRAY_BUFFER, orbColors, context.DYNAMIC_DRAW);
  }

  function placeOrbCarriers(): void {
    const ca = Math.cos(orbAngle);
    const sa = Math.sin(orbAngle);
    const center = compactCenter();
    for (const carrier of orbCarriers) {
      const o = orbSeeds[carrier.orbIndex ?? 0];
      const ox = o.x * ca - o.z * sa;
      const oz = o.x * sa + o.z * ca;
      const oy = o.y;
      const wave = Math.sin(9 * oy + 5 * ox + orbTime * 2.5) * Math.cos(oz * 5 - orbTime * 0.7);
      const r = COMPACT_ORB_RADIUS * (1 + orbAmp * wave + orbAmp * 0.32 * Math.sin(orbTime * 4 + o.p));
      const f = 1 / (1 - oz * 0.14);
      carrier.px = center.x + ox * r * f;
      carrier.py = center.y + oy * r * f;
    }
  }

  function build(): void {
    const ratio = Math.max(1, Math.min(3.5, Math.pow(S / 130, 2))) * simulationQuality;
    geometry = createAvatarGeometry(ratio);
    grains = geometry.grains;
    layers = geometry.layers;
    for (const g of grains) {
      g.px = CX + g.x * S;
      g.py = CY - g.y * S;
      g.motionSin = Math.sin(g.y);
      g.motionCos = Math.cos(g.y);
      const hairPhase = g.y * 1.7 + g.x * 0.9;
      g.hairSin = Math.sin(hairPhase);
      g.hairCos = Math.cos(hairPhase);
    }
    if (gl) {
      uploadStatic(gl);
    } else {
      orbCarriers = grains.slice(0, ORB_PARTICLE_COUNT);
      grains.forEach((g, i) => {
        g.orbIndex = i % ORB_PARTICLE_COUNT;
        g.orbCarrier = i < ORB_PARTICLE_COUNT;
      });
    }
    if (morph === 1) placeOrbCarriers();
  }

  function resize(forceBuild = false): void {
    const rect = canvas.getBoundingClientRect();
    const nextWidth = Math.max(1, rect.width);
    const nextHeight = Math.max(1, rect.height);
    const dpr = Math.min(3, window.devicePixelRatio || 1) * renderScale;
    if (
      nextWidth === W &&
      nextHeight === H &&
      canvas.width === Math.round(nextWidth * dpr) &&
      grains.length &&
      !forceBuild
    ) {
      return;
    }
    const oldS = S;
    const oldCX = CX;
    const oldCY = CY;
    W = nextWidth;
    H = nextHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (silhouetteCanvas && silhouetteContext && silhouetteScratchContext) {
      const maskWidth = Math.max(1, Math.round(W * 0.5));
      const maskHeight = Math.max(1, Math.round(H * 0.5));
      if (silhouetteCanvas.width !== maskWidth || silhouetteCanvas.height !== maskHeight) {
        silhouetteCanvas.width = maskWidth;
        silhouetteCanvas.height = maskHeight;
        silhouetteCanvas.dataset.revision = '';
      }
      if (silhouetteScratch.width !== maskWidth || silhouetteScratch.height !== maskHeight) {
        silhouetteScratch.width = maskWidth;
        silhouetteScratch.height = maskHeight;
      }
      silhouetteScaleX = maskWidth / W;
      silhouetteScaleY = maskHeight / H;
    }
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    } else if (gl) {
      glDpr = dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    S = Math.min(W * 0.31, H * 0.27);
    CX = W / 2;
    CY = H * 0.45;
    if (forceBuild || !grains.length) {
      build();
    } else {
      for (const g of grains) {
        const ratio = oldS > 0 ? S / oldS : 1;
        g.px = CX + (g.px - oldCX) * ratio;
        g.py = CY + (g.py - oldCY) * ratio;
        g.vx *= ratio;
        g.vy *= ratio;
      }
    }
  }

  function scatter(): void {
    burst = 1.2;
    settle = 0;
    nextLoop = time + 8;
    emitStatus('DISPERSING');
    for (const g of grains) {
      const a = scatterRandom() * 6.2831853;
      const f = (1.5 + scatterRandom() * 8) * Math.max(1, S / 130);
      g.vx = Math.cos(a) * f + g.x * 2;
      g.vy = Math.sin(a) * f - g.y * 2;
    }
  }

  function rebuild(): void {
    burst = 0;
    settle = 2;
    pointer.active = false;
    emitStatus('REASSEMBLING');
    nextLoop = time + 6;
  }

  function pulse(power: number = pulsePower): void {
    activePower = power;
    pulseAge = 0;
    emitStatus(speaking ? 'SPEAKING' : power === 1 ? 'TALK PULSE' : 'ENERGY PULSE');
    nextLoop = time + 6;
  }

  function setVoiceMode(next: OrbVisualMode): void {
    if (!Object.hasOwn(AMPLITUDE, next)) return;
    voiceMode = next;
    speaking = next === 'speaking';
    if (speaking && !reducedMotion) {
      pulse(1);
      nextTalk = time + 1.25;
    } else {
      emitStatus(next.toUpperCase());
    }
  }

  function setMorphTarget(target: 0 | 1): void {
    morphTarget = target;
    if (reducedMotion) morph = target;
    pointer.active = false;
    pointer.down = false;
  }

  function updateSilhouetteMask(active: Grain[], now: number, currentMorph: number, currentShrinkMix: number): void {
    const maskIntervalMs = silhouetteIntervalMs({
      pointerActive: pointer.active, pointerDown: pointer.down, burst,
      speaking, spinning: spin, morph: currentMorph, morphTarget,
    });
    if (!silhouetteCanvas || !silhouetteContext || !silhouetteScratchContext || now - silhouetteLastRender < maskIntervalMs) return;
    silhouetteLastRender = now;
    silhouetteScratchContext.setTransform(silhouetteScaleX, 0, 0, silhouetteScaleY, 0, 0);
    silhouetteScratchContext.clearRect(0, 0, W, H);
    silhouetteScratchContext.globalCompositeOperation = 'source-over';
    silhouetteScratchContext.fillStyle = '#fff';
    silhouetteScratchContext.beginPath();
    let pathGrainCount = 0;
    let grainIndex = 0;
    for (const grain of active) {
      if (grainIndex++ % 3 !== 0) continue;
      if (adaptiveQuality < 0.999 && !pointer.active && !pointer.down && burst <= 0 && !speaking && Math.abs(morphTarget - morph) < 0.001 && pulseAge < 0 && (grain.adaptiveRank ?? 1) < 1 - adaptiveQuality - 0.08) continue;
      if (currentShrinkMix > 0.55 && (grain.bufferIndex ?? 0) >= ORB_PARTICLE_COUNT) continue;
      if (currentMorph < 0.85 && (grain.opacity ?? 0) < 0.004) continue;
      // Build the soft occlusion from the live projected grains in one canvas fill.
      // The feathered pass below closes the tiny gaps between individual particles.
      const radius = Math.max(4.8, (grain.size ?? 1) * 3.1);
      silhouetteScratchContext.moveTo(grain.px + radius, grain.py);
      silhouetteScratchContext.arc(grain.px, grain.py, radius, 0, Math.PI * 2);
      pathGrainCount += 1;
      if (pathGrainCount >= 2200) {
        silhouetteScratchContext.fill();
        silhouetteScratchContext.beginPath();
        pathGrainCount = 0;
      }
    }
    silhouetteScratchContext.fill();
    silhouetteContext.setTransform(1, 0, 0, 1, 0, 0);
    silhouetteContext.clearRect(0, 0, silhouetteCanvas.width, silhouetteCanvas.height);
    silhouetteContext.filter = 'blur(5px)';
    silhouetteContext.drawImage(silhouetteScratch, 0, 0);
    silhouetteContext.filter = 'none';
    silhouetteCanvas.dataset.revision = String(++silhouetteRevision);
  }

  function animate(now: number): void {
    const actualFrameMs = last ? now - last : 16.7;
    const elapsed = reducedMotion ? 0 : Math.min(0.033, actualFrameMs / 1000);
    last = now;
    time += elapsed;
    const dt = elapsed * 60;
    adaptiveQuality += (adaptiveQualityTarget - adaptiveQuality) * (1 - Math.exp(-Math.max(elapsed, reducedMotion ? 1 : 0) * 2.5));

    const morphStep = 1 - Math.exp(-elapsed * 3.6);
    morph += (morphTarget - morph) * morphStep;
    if (Math.abs(morphTarget - morph) < 0.001) morph = morphTarget;

    const inputDriven = voiceMode === 'listening' || voiceMode === 'speaking' || voiceMode === 'transcribing';
    const targetAmp = AMPLITUDE[voiceMode] * (inputDriven ? 0.6 + simulatedLevel * 0.8 : 1);
    orbAmp += (targetAmp - orbAmp) * (1 - Math.exp(-elapsed * 2.7));
    orbSpeed += (VELOCITY[voiceMode] - orbSpeed) * (1 - Math.exp(-elapsed * 2.4));
    orbTime += elapsed;
    orbAngle += elapsed * orbSpeed;

    const sphereMix = ease(morph / 0.55);
    const shrinkMix = ease((morph - 0.55) / 0.45);
    const center = compactCenter();
    const orbRadius = Math.min(174, Math.min(W, H) * 0.25) * (1 - shrinkMix) + COMPACT_ORB_RADIUS * shrinkMix;
    const orbCX = CX * (1 - shrinkMix) + center.x * shrinkMix;
    const orbCY = CY * (1 - shrinkMix) + center.y * shrinkMix;
    const orbCA = Math.cos(orbAngle);
    const orbSA = Math.sin(orbAngle);

    if (ctx) ctx.clearRect(0, 0, W, H);
    else if (gl) gl.clear(gl.COLOR_BUFFER_BIT);

    if (spin) {
      yaw += 0.008 * dt;
    } else {
      const target = pointer.active ? (pointer.x / W - 0.5) * 0.45 : Math.sin(time * 0.55) * 0.06;
      yaw += (target - yaw) * 0.055 * dt;
    }

    if (continuousDissolve && !speaking && time > nextLoop && burst <= 0 && !pointer.down) scatter();

    if (burst > 0) {
      burst -= elapsed;
      if (burst <= 0) {
        burst = 0;
        settle = 2;
        emitStatus('REASSEMBLING');
      }
    }
    if (settle > 0) settle = Math.max(0, settle - elapsed);
    if (!reducedMotion && speaking && time >= nextTalk && burst <= 0 && !pointer.down) {
      pulse(1);
      nextTalk = time + 1.25;
    }
    if (pulseAge >= 0) {
      pulseAge += elapsed;
      if (pulseAge > 2.3) pulseAge = -1;
    }

    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const scale = Math.max(1, S / 130);
    const radius = (pointer.down ? 88 : 65) * scale;
    const radiusSquared = radius * radius;
    const motionSin = Math.sin(time * 1.35);
    const motionCos = Math.cos(time * 1.35);
    const hairSin = Math.sin(time * 0.85);
    const hairCos = Math.cos(time * 0.85);
    const breathing = motionSin * 0.008;
    const pulseRing = pulseAge * 1.65;
    const pulseDecay = Math.exp(-pulseAge * 0.65);
    const pulseStrength = activePower * 14 * scale;
    const friction = Math.pow(burst > 0 ? 0.979 : 0.83, dt);
    const activeGrains = morph === 1 ? orbCarriers : grains;
    const canSkipAdaptiveWork = Boolean(gl) && adaptiveQuality < 0.999 && !pointer.active && !pointer.down && burst <= 0 && !speaking && pulseAge < 0 && Math.abs(morphTarget - morph) < 0.001;

    for (const g of activeGrains) {
      if (canSkipAdaptiveWork && (g.adaptiveRank ?? 1) < 1 - adaptiveQuality - 0.08) continue;
      const x = g.x * cosYaw + g.z * sinYaw;
      const z = g.z * cosYaw - g.x * sinYaw;
      const projection = 1 + z * 0.14;

      let tx = CX + x * S * projection * (1 + breathing);
      let ty = CY - (g.y + (motionSin * g.motionCos! + motionCos * g.motionSin!) * 0.004) * S * projection;
      let glow = 0;

      if (sphereMix < 1 && (g.kind === 3 || g.kind === 4) && g.y < 0.05) {
        const endMotion = Math.min(1, (0.05 - g.y) / 0.83);
        tx += (hairSin * g.hairCos! + hairCos * g.hairSin!) * endMotion * 1.4 * scale;
      }

      if (sphereMix < 1 && pulseAge >= 0) {
        const distance = g.pulseRadius - pulseRing;
        if (Math.abs(distance) < 0.55) {
          const envelope = Math.exp((-distance * distance) / 0.06) * pulseDecay;
          const wave = Math.sin(distance * 14) * envelope * pulseStrength;
          const dx0 = tx - CX;
          const dy0 = ty - CY;
          const length = Math.max(0.01, Math.sqrt(dx0 * dx0 + dy0 * dy0));
          tx += (dx0 / length) * wave + g.phaseCos * wave * 0.25;
          ty += (dy0 / length) * wave + g.phaseSin * wave * 0.25;
          glow = envelope * activePower * 0.17;
        }
      }

      if (sphereMix < 1 && pointer.active) {
        const dx = g.px - pointer.x;
        const dy = g.py - pointer.y;
        const distSquared = dx * dx + dy * dy;
        if (distSquared < radiusSquared && distSquared > 0.01) {
          const dist = Math.sqrt(distSquared);
          const force = Math.pow(1 - dist / radius, 1.4) * 3.6 * dt;
          g.vx += (dx / dist) * force;
          g.vy += (dy / dist) * force;
          if (pointer.down && pointer.drag) {
            g.vx -= (dy / dist) * force * 2.8;
            g.vy += (dx / dist) * force * 2.8;
          }
        }
      }

      let orbLight = 0;
      let orbSize = 0;
      if (sphereMix > 0) {
        const os = orbSeeds[g.orbIndex ?? 0];
        const ox = os.x * orbCA - os.z * orbSA;
        const oz = os.x * orbSA + os.z * orbCA;
        const oy = os.y;
        const owave = Math.sin(9 * oy + 5 * ox + orbTime * 2.5) * Math.cos(oz * 5 - orbTime * 0.7);
        const orbR = orbRadius * (1 + orbAmp * owave + orbAmp * 0.32 * Math.sin(orbTime * 4 + os.p));
        const orbF = 1 / (1 - oz * 0.14);
        const orbPX = orbCX + ox * orbR * orbF;
        const orbPY = orbCY + oy * orbR * orbF;
        tx = tx * (1 - sphereMix) + orbPX * sphereMix;
        ty = ty * (1 - sphereMix) + orbPY * sphereMix;

        if ((g.bufferIndex ?? Infinity) < ORB_PARTICLE_COUNT || !gl) {
          const ribbon = Math.pow(0.5 + 0.5 * Math.sin(ox * 5 + oy * 4 - oz * 3 + orbTime * 0.85), 7);
          orbLight = (0.12 + 0.58 * ribbon + (0.11 * (oz + 1)) / 2) * (0.65 + 0.35 * os.s);
          orbSize = (0.65 + os.s * 1.1 + ribbon * 0.6) * Math.max(0.72, orbRadius / 174);
          if (!gl) {
            g.orbLight = orbLight;
            g.orbSize = orbSize;
            g.orbRibbon = ribbon;
          } else if (g.bufferIndex !== undefined) {
            const base = g.bufferIndex * 3;
            orbColors[base] = 255;
            orbColors[base + 1] = Math.floor(125 + 80 * ribbon);
            orbColors[base + 2] = Math.floor(186 + 48 * ribbon);
          }
        }
      }

      if (burst <= 0) {
        g.vx += (tx - g.px) * 0.044 * dt;
        g.vy += (ty - g.py) * 0.044 * dt;
      } else {
        g.vx += Math.cos(g.phase + time * 2.5) * 0.16 * dt;
        g.vy += Math.sin(g.phase + time * 2.5) * 0.16 * dt;
      }
      g.vx *= friction;
      g.vy *= friction;
      g.px += g.vx * dt;
      g.py += g.vy * dt;

      const nx = g.nx * cosYaw + g.nz * sinYaw;
      const nz = g.nz * cosYaw - g.nx * sinYaw;
      const light = 0.2 + 0.72 * Math.max(0, -nx * 0.35 + g.ny * 0.37 + nz * 0.78);
      const front = Math.max(0.06, Math.min(1, (z + 0.75) / 1.5));
      g.depth = z;
      g.opacity = Math.min(0.98, ((0.12 + front * 0.51) * light * 1.5 + glow) * g.fade);
      g.size = (0.4 + g.r * 0.7) * Math.max(0.65, projection) * (1 + Math.min(0.5, glow * 0.3));

      if (gl && g.bufferIndex !== undefined) {
        const offset = g.bufferIndex * 5;
        const isOrbCarrier = g.bufferIndex < ORB_PARTICLE_COUNT;
        const alpha = particleAlpha(g);
        glDynamic[offset] = g.px;
        glDynamic[offset + 1] = g.py;
        glDynamic[offset + 2] = z;
        glDynamic[offset + 3] = isOrbCarrier
          ? (g.size * (g.kind === 1 ? 1.3 : 1)) * (1 - sphereMix) + orbSize * sphereMix
          : g.size;
        glDynamic[offset + 4] = isOrbCarrier
          ? alpha * (1 - sphereMix) + Math.min(1, orbLight * (1 + 0.35 * shrinkMix)) * sphereMix
          : alpha * (1 - sphereMix) * (1 - shrinkMix);
      }
    }

    updateSilhouetteMask(activeGrains, now, morph, shrinkMix);

    if (gl && gpu.program && gpu.vao && gpu.dynamicBuffer && gpu.orbColorBuffer) {
      gl.useProgram(gpu.program);
      gl.uniform2f(gpu.viewportUniform, W, H);
      gl.uniform1f(gpu.pixelRatioUniform, glDpr);
      gl.uniform1f(gpu.morphUniform, sphereMix);
      gl.uniform1f(gpu.adaptiveQualityUniform, adaptiveQuality);
      gl.bindVertexArray(gpu.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gpu.dynamicBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, glDynamic, 0, morph === 1 ? ORB_PARTICLE_COUNT * 5 : glDynamic.length);
      if (sphereMix > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, gpu.orbColorBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, orbColors, 0, ORB_PARTICLE_COUNT * 3);
      }
      if (morph === 0) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.POINTS, 0, grains.length);
      } else {
        if (morph < 1) {
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArrays(gl.POINTS, ORB_PARTICLE_COUNT, grains.length - ORB_PARTICLE_COUNT);
        }
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.drawArrays(gl.POINTS, 0, ORB_PARTICLE_COUNT);
      }
      gl.bindVertexArray(null);
    } else if (ctx) {
      drawCanvas(ctx, sphereMix, shrinkMix, activeGrains);
    }

    if (burst <= 0 && settle <= 0 && !pointer.down) emitStatus(voiceMode.toUpperCase());

    frameCount++;
    frameTotal++;
    lastFrameMs = actualFrameMs;
    if (now - frameWindowStart > 500) {
      fpsNow = (frameCount * 1000) / (now - frameWindowStart);
      if (statsEnabled && options.onStats) {
        options.onStats({
          renderer,
          particles: morph === 1 ? orbCarriers.length : grains.length,
          fps: Number(fpsNow.toFixed(1)),
          averageFps: Number(((frameTotal * 1000) / now).toFixed(1)),
          frameMs: Number(lastFrameMs.toFixed(1)),
          width: canvas.width,
          height: canvas.height,
          devicePixelRatio: Number((window.devicePixelRatio || 1).toFixed(2)),
        });
      }
      frameCount = 0;
      frameWindowStart = now;
    }

    if (isVisible && !decorativeRenderingPaused() && !disposed) rafId = requestAnimationFrame(animate);
    else rafId = 0;
  }

  function drawCanvas(context: CanvasRenderingContext2D, sphereMix: number, shrinkMix: number, active: Grain[]): void {
    if (morph === 0) {
      for (let layer = 0; layer < 4; layer++) {
        const group = layer === 0 || layer === 2 ? layers[1] : layer === 1 ? layers[0] : layers[2];
        for (const p of group) {
          const depth = p.depth ?? 0;
          if ((layer === 0 && depth >= 0) || (layer === 2 && depth < 0) || (layer === 3 && depth < 0)) continue;
          context.fillStyle = canvasFill(p);
          if (p.kind === GRAIN_KIND.lens) {
            context.globalAlpha = Math.min(1, (p.opacity ?? 0) * 1.55);
            context.fillRect(p.px, p.py, p.size! * 1.3, p.size! * 1.3);
          } else {
            context.globalAlpha = particleAlpha(p);
            context.fillRect(p.px, p.py, p.size ?? 0, p.size ?? 0);
          }
        }
      }
      context.globalAlpha = 1;
      return;
    }

    context.globalCompositeOperation = 'lighter';
    for (const cp of active) {
      const carrier = cp.orbCarrier;
      const alpha = carrier ? (cp.orbLight ?? 0) * sphereMix : (cp.opacity ?? 0) * (1 - sphereMix) * (1 - shrinkMix);
      if (alpha < 0.005) continue;
      context.fillStyle = carrier
        ? `rgb(255,${Math.floor(125 + 80 * (cp.orbRibbon ?? 0))},${Math.floor(186 + 48 * (cp.orbRibbon ?? 0))})`
        : '#ffd1e3';
      context.globalAlpha = alpha;
      const size = carrier ? (cp.orbSize ?? 0) : (cp.size ?? 0);
      context.fillRect(cp.px, cp.py, size, size);
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
  }

  function onPointerMove(event: PointerEvent): void {
    locate(event);
    pointer.active = true;
    if (pointer.down && Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY) > DRAG_THRESHOLD_PX) {
      pointer.drag = true;
      emitStatus('VORTEX');
    }
  }

  function onPointerDown(event: PointerEvent): void {
    locate(event);
    pointer.active = true;
    pointer.down = true;
    pointer.drag = false;
    pointer.startX = pointer.x;
    pointer.startY = pointer.y;
    nextLoop = time + 7;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is an enhancement; the stroke still works without it.
    }
  }

  function onPointerUp(event: PointerEvent): void {
    locate(event);
    if (morphTarget === 1 && morph > 0.9 && !pointer.drag) {
      const center = compactCenter();
      const dx = pointer.x - center.x;
      const dy = pointer.y - center.y;
      if (dx * dx + dy * dy < COMPACT_ORB_HIT_RADIUS * COMPACT_ORB_HIT_RADIUS) {
        pointer.down = false;
        pointer.drag = false;
        options.onRequestExpand?.();
        return;
      }
    }
    if (
      morphTarget === 0 &&
      pointer.down &&
      !pointer.drag &&
      Math.abs(pointer.x - CX) < S * 1.5 &&
      Math.abs(pointer.y - CY) < S * 1.7
    ) {
      scatter();
    } else {
      settle = 1.5;
    }
    pointer.down = false;
    pointer.drag = false;
    pointer.active = event.pointerType === 'mouse';
  }

  function onPointerLeave(): void {
    if (!pointer.down) pointer.active = false;
  }

  function onPointerCancel(): void {
    pointer.active = false;
    pointer.down = false;
    pointer.drag = false;
    settle = 1.5;
  }

  function locate(event: PointerEvent): void {
    const bounds = canvas.getBoundingClientRect();
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
  }

  function onWindowResize(): void {
    resize();
  }

  function onVisibilityChange(): void {
    if (decorativeRenderingPaused() || !isVisible || disposed) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      last = 0;
    } else if (!rafId && !disposed) {
      last = 0;
      frameWindowStart = performance.now();
      rafId = requestAnimationFrame(animate);
    }
  }

  function onContextLost(event: Event): void {
    event.preventDefault();
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function onContextRestored(): void {
    if (!gl || disposed) return;
    initWebGL(gl);
    build();
    last = 0;
    onVisibilityChange();
  }

  let resizeFrame = 0;
  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          cancelAnimationFrame(resizeFrame);
          resizeFrame = requestAnimationFrame(() => resize());
        })
      : null;
  const visibilityObserver = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(([entry]) => {
        isVisible = Boolean(entry?.isIntersecting && entry.intersectionRatio > 0);
        onVisibilityChange();
      }, { threshold: 0.01 })
    : null;

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  window.addEventListener('resize', onWindowResize);
  const disposeVisibility = observeDecorativeVisibility(onVisibilityChange);
  resizeObserver?.observe(canvas);
  visibilityObserver?.observe(canvas);

  if (gl) initWebGL(gl);
  resize();
  setVoiceMode('listening');
  frameWindowStart = performance.now();
  rafId = requestAnimationFrame(animate);

  return {
    renderer,
    setVoiceMode,
    setMorphTarget,
    setSimulatedLevel(level) {
      simulatedLevel = Math.max(0, Math.min(1, level));
    },
    setSpinning(enabled) {
      spin = enabled;
    },
    setContinuousDissolve(enabled) {
      continuousDissolve = enabled;
      nextLoop = time + 3;
    },
    setPulsePower(power) {
      pulsePower = power;
    },
    setRenderScale(scale) {
      renderScale = scale;
      resize();
    },
    setSimulationQuality(quality) {
      simulationQuality = quality;
      resize(true);
    },
    setAdaptiveQuality(quality) {
      adaptiveQualityTarget = Math.max(0.6, Math.min(1, quality));
      renderScale = adaptiveQualityTarget > 0.9 ? 1 : adaptiveQualityTarget > 0.75 ? 0.86 : 0.72;
      resize();
    },
    setVisible(visible) {
      isVisible = visible;
      onVisibilityChange();
    },
    setReducedMotion(enabled) {
      reducedMotion = enabled;
      if (enabled) {
        pulseAge = -1;
        burst = 0;
        settle = 0;
        continuousDissolve = false;
      }
    },
    setStatsEnabled(enabled) {
      statsEnabled = enabled;
    },
    scatter,
    rebuild,
    pulse,
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
      cancelAnimationFrame(resizeFrame);
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', onWindowResize);
      disposeVisibility();
      if (gl) {
        if (gpu.dynamicBuffer) gl.deleteBuffer(gpu.dynamicBuffer);
        if (gpu.colorBuffer) gl.deleteBuffer(gpu.colorBuffer);
        if (gpu.rankBuffer) gl.deleteBuffer(gpu.rankBuffer);
        if (gpu.orbColorBuffer) gl.deleteBuffer(gpu.orbColorBuffer);
        if (gpu.vao) gl.deleteVertexArray(gpu.vao);
        if (gpu.program) gl.deleteProgram(gpu.program);
      }
      gpu.program = null;
      gpu.vao = null;
      gpu.dynamicBuffer = null;
      gpu.colorBuffer = null;
      gpu.rankBuffer = null;
      gpu.orbColorBuffer = null;
    },
  };
}
