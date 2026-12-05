/**
 * Procedural geometry ported from frontend/prototypes/avatar-orb-integration.html.
 * Random draws happen in the same order as the approved prototype so the seeded
 * avatar silhouette and the 8,000-particle orb distribution are reproduced exactly.
 */

export const ORB_PARTICLE_COUNT = 8000;
export const AVATAR_SEED = 98231;
const ORB_SEED = 41;

export const GRAIN_KIND = {
  skin: 0,
  lens: 1,
  gold: 2,
  hair: 3,
  hairFiber: 4,
} as const;

export interface Grain {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  fade: number;
  kind: number;
  r: number;
  phase: number;
  phaseCos: number;
  phaseSin: number;
  pulseRadius: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  bufferIndex?: number;
  orbIndex?: number;
  orbCarrier?: boolean;
  hairLight?: number;
  hairTone?: number;
  depth?: number;
  opacity?: number;
  size?: number;
  orbLight?: number;
  orbSize?: number;
  orbRibbon?: number;
  adaptiveRank?: number;
  motionSin?: number;
  motionCos?: number;
  hairSin?: number;
  hairCos?: number;
}

export interface AvatarGeometry {
  grains: Grain[];
  /** Index 0: skin, 1: hair, 2: lenses and gold hardware. Used by the Canvas 2D fallback. */
  layers: Grain[][];
}

export interface OrbSeed {
  x: number;
  y: number;
  z: number;
  p: number;
  s: number;
}

export type Rng = () => number;

export function createLcg(seed: number): Rng {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createOrbSeeds(): OrbSeed[] {
  const rand = createLcg(ORB_SEED);
  const seeds: OrbSeed[] = [];
  for (let i = 0; i < ORB_PARTICLE_COUNT; i++) {
    const y = rand() * 2 - 1;
    const angle = rand() * Math.PI * 2;
    const ring = Math.sqrt(1 - y * y);
    const radius = 0.81 + 0.19 * Math.pow(rand(), 0.25);
    seeds.push({
      x: Math.cos(angle) * ring * radius,
      y: y * radius,
      z: Math.sin(angle) * ring * radius,
      p: rand() * 6.28,
      s: rand(),
    });
  }
  return seeds;
}

function contour(y: number, points: ReadonlyArray<readonly [number, number]>): number {
  for (let i = 1; i < points.length; i++) {
    if (y >= points[i][0]) {
      const t0 = (y - points[i][0]) / (points[i - 1][0] - points[i][0]);
      const t = t0 * t0 * (3 - 2 * t0);
      return points[i][1] + (points[i - 1][1] - points[i][1]) * t;
    }
  }
  return points[points.length - 1][1];
}

function hash(n: number): number {
  let value = Math.imul(n, 374761393);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

function noise(v: number): number {
  const i = Math.floor(v);
  const t0 = v - i;
  const t = t0 * t0 * (3 - 2 * t0);
  return hash(i) * (1 - t) + hash(i + 1) * t;
}

function lensY(u: number): number {
  return 0.53 + 0.07 * u + 0.045 * u * u;
}

function lensH(u: number): number {
  return 0.14 * Math.pow(Math.max(0, 1 - u * u), 0.48);
}

function hairlineAt(x: number): number {
  const part = 0.24;
  const reach = x < part ? Math.min(1, (part - x) / 0.89) : Math.min(1, (x - part) / 0.55);
  const curve = reach * reach * (3 - 2 * reach);
  return x < part ? 1.22 - 0.48 * curve : 1.22 - 0.27 * curve;
}

const HEAD_WIDTH: ReadonlyArray<readonly [number, number]> = [
  [1.4, 0.055], [1.32, 0.32], [1.17, 0.53], [0.93, 0.63], [0.65, 0.67], [0.37, 0.68], [0.12, 0.69],
  [-0.08, 0.64], [-0.31, 0.55], [-0.5, 0.42], [-0.63, 0.28], [-0.71, 0.16], [-0.75, 0.045],
];
const HEAD_DEPTH: ReadonlyArray<readonly [number, number]> = [
  [1.4, 0.04], [1.32, 0.3], [1.17, 0.49], [0.93, 0.61], [0.55, 0.675], [0.25, 0.655], [-0.08, 0.6],
  [-0.36, 0.52], [-0.56, 0.39], [-0.68, 0.2], [-0.75, 0.045],
];
const HAIR_WIDTH: ReadonlyArray<readonly [number, number]> = [
  [1.48, 0.09], [1.39, 0.38], [1.23, 0.61], [1.02, 0.76], [0.77, 0.86], [0.32, 0.99], [-0.18, 1.03],
  [-0.53, 0.95], [-0.75, 0.76], [-0.9, 0.46],
];
const HAIR_DEPTH: ReadonlyArray<readonly [number, number]> = [
  [1.48, 0.12], [1.39, 0.38], [1.23, 0.61], [1.02, 0.72], [0.77, 0.73], [0.32, 0.68], [-0.18, 0.63],
  [-0.53, 0.54], [-0.75, 0.42], [-0.9, 0.3],
];

/**
 * Builds the avatar grains. `ratio` scales particle counts with render size and simulation quality.
 */
export function createAvatarGeometry(ratio: number): AvatarGeometry {
  const rnd = createLcg(AVATAR_SEED);
  const grains: Grain[] = [];
  const layers: Grain[][] = [[], [], []];

  const grain = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    fade: number,
    kind: number,
  ): Grain => {
    const r = rnd();
    const phase = rnd() * Math.PI * 2;
    const created: Grain = {
      x,
      y,
      z,
      nx,
      ny,
      nz,
      fade,
      kind,
      r,
      phase,
      phaseCos: Math.cos(phase),
      phaseSin: Math.sin(phase),
      pulseRadius: Math.hypot(x, y + 0.08),
      px: 0,
      py: 0,
      vx: 0,
      vy: 0,
    };
    grains.push(created);
    layers[kind === 0 ? 0 : kind === 3 || kind === 4 ? 1 : 2].push(created);
    return created;
  };

  for (let i = 0; i < Math.round(14500 * ratio); i++) {
    const yy = -0.75 + rnd() * 2.15;
    const a = rnd() * Math.PI * 2;
    const x = Math.cos(a);
    const z = Math.sin(a);
    const halfWidth = contour(yy, HEAD_WIDTH);
    const halfDepth = contour(yy, HEAD_DEPTH);
    const xx = x * halfWidth;
    const depth = z * halfDepth - 0.015 * Math.max(0, -yy);
    const lensU = (Math.abs(xx) - 0.33) / 0.27;
    const lensV = Math.abs(lensU) < 1 ? (yy - lensY(lensU)) / Math.max(0.01, lensH(lensU)) : 2;
    const fade = z > 0 && Math.abs(lensU) < 0.97 && Math.abs(lensV) < 0.94 ? 0.025 : 1;
    grain(xx, yy, depth, x, yy > 0.98 ? 0.7 : yy < -0.58 ? -0.5 : 0, z, fade, 0);
  }

  for (let j = 0; j < Math.round(2800 * ratio); j++) {
    const t = rnd() * Math.PI * 2;
    const v = rnd();
    const ny = -0.65 - v * 0.51;
    const rad = 0.315 + 0.075 * v * v;
    grain(Math.cos(t) * rad, ny, Math.sin(t) * (0.245 + 0.055 * v) - 0.16, Math.cos(t), 0.1, Math.sin(t), 1, 0);
  }

  for (let k = 0; k < Math.round(4700 * ratio); k++) {
    const th = rnd() * Math.PI * 2;
    const u = rnd();
    const shoulder = u * u * (3 - 2 * u);
    const width = 0.39 + 0.75 * shoulder;
    const shoulderY = -1.12 - u * 0.34;
    grain(
      Math.cos(th) * width,
      shoulderY,
      Math.sin(th) * (0.3 + 0.1 * u) - 0.14,
      Math.cos(th) * 0.55,
      0.4 + 0.35 * u,
      Math.sin(th),
      1 - 0.55 * Math.pow(u, 3),
      0,
    );
  }

  for (const side of [-1, 1]) {
    for (let n = 0; n < Math.round(2900 * ratio); n++) {
      const u = rnd() * 1.94 - 0.97;
      const v = rnd() * 1.88 - 0.94;
      const gx = side * (0.33 + 0.27 * u);
      const gy = lensY(u) + lensH(u) * v;
      const gz = 0.76 - 0.05 * u * u + (rnd() - 0.5) * 0.009;
      grain(gx, gy, gz, 0, 0, 1, 0.95, 1);
    }
    for (let n2 = 0; n2 < Math.round(1600 * ratio); n2++) {
      const a2 = rnd() * Math.PI * 2;
      const radial = 1 + (rnd() - 0.5) * 0.06;
      const ru = Math.cos(a2) * radial;
      const fx = side * (0.33 + 0.27 * ru);
      const fy = lensY(ru) + lensH(ru) * Math.sin(a2) * radial;
      grain(fx, fy, 0.77 - 0.05 * ru * ru + (rnd() - 0.5) * 0.012, Math.cos(a2) * 0.2, Math.sin(a2) * 0.25, 1, 1, 2);
    }
    for (let arm = 0; arm < Math.round(620 * ratio); arm++) {
      const q = rnd();
      const ax = side * (0.59 + 0.16 * q) + (rnd() - 0.5) * 0.01;
      const ay = 0.645 - 0.15 * q + (rnd() - 0.5) * 0.015;
      const az = 0.72 - 1.02 * q;
      grain(ax, ay, az, side * 0.6, 0.2, 0.7, 1, q > 0.78 ? 1 : 2);
    }
    for (let h = 0; h < Math.round(140 * ratio); h++) {
      grain(side * (0.6 + (rnd() - 0.5) * 0.035), 0.64 + (rnd() - 0.5) * 0.035, 0.72 + (rnd() - 0.5) * 0.02, 0, 0, 1, 1, 2);
    }
  }

  for (let b = 0; b < Math.round(520 * ratio); b++) {
    const bx = (rnd() * 2 - 1) * 0.055;
    const by = 0.5 + 0.055 * (1 - Math.pow(bx / 0.055, 2)) + (rnd() - 0.5) * 0.012;
    grain(bx, by, 0.775 + (rnd() - 0.5) * 0.014, 0, 0, 1, 1, 2);
  }

  for (const es of [-1, 1]) {
    for (let ei = 0; ei < Math.round(850 * ratio); ei++) {
      const ey = rnd() * 2 - 1;
      const ea = rnd() * Math.PI * 2;
      const er = Math.sqrt(Math.max(0, 1 - ey * ey));
      const en = er * Math.cos(ea);
      const ez = er * Math.sin(ea);
      const ex = es * (0.715 + 0.115 * en + 0.02 * ey);
      const eY = 0.285 + ey * 0.225;
      let eZ = -0.045 + ez * 0.105 - 0.035 * ey;
      const hollow = Math.exp(-Math.pow((ey - 0.1) / 0.55, 2) - Math.pow(en / 0.72, 2));
      if (ez > 0) eZ -= hollow * 0.035;
      grain(ex, eY, eZ, es * en, ey, ez, 0.91 - hollow * 0.21, 0);
    }
  }

  for (let hi = 0; hi < Math.round(18000 * ratio); hi++) {
    const hy = -0.9 + rnd() * 2.38;
    const rx = contour(hy, HAIR_WIDTH);
    const rz = contour(hy, HAIR_DEPTH);
    if (rnd() > Math.max(rx, rz) / 1.03) continue;
    const angle = rnd() * Math.PI * 2;
    const hx = rx * Math.cos(angle) * (Math.cos(angle) < 0 ? 1.04 : 0.97);
    const front = Math.sin(angle) > 0;
    const hairline = hairlineAt(hx);
    if (front && hy < hairline) {
      const edge = Math.max(0.32, contour(hy, HEAD_WIDTH) * 0.82);
      if (Math.abs(hx) < edge) continue;
    }
    const end = -0.88 + 0.07 * Math.pow(Math.abs(Math.cos(angle)), 2);
    if (hy < end) continue;
    const hz = rz * Math.sin(angle) - 0.055 + (rnd() - 0.5) * 0.025;
    const strand = grain(
      hx + (rnd() - 0.5) * 0.01,
      hy + (rnd() - 0.5) * 0.01,
      hz,
      Math.cos(angle),
      hy > 1.15 ? 0.45 : 0.05,
      Math.sin(angle),
      front ? 0.83 : 0.62,
      3,
    );
    strand.hairLight = front
      ? 0.27 * Math.exp(-Math.pow((hy - hairline - 0.045) / 0.075, 2)) +
        0.18 * Math.exp(-Math.pow((hy - hairline - 0.17) / 0.2, 2))
      : 0;
    const flow =
      angle +
      (angle > 1.23 ? 1 : -1) * (0.08 + 0.44 * Math.min(1, Math.max(0, (hy - 0.3) / 0.9))) * hy +
      0.025 * Math.sin(hy * 5 + angle * 2);
    strand.hairTone = 0.55 * noise(flow * 25) + 0.3 * noise(flow * 62) + 0.15 * noise(flow * 9);
  }

  for (let sweep = 0; sweep < Math.round(1700 * ratio); sweep++) {
    const bx = -0.69 + rnd() * 1.38;
    const base = hairlineAt(bx);
    const band = Math.pow(rnd(), 1.6) * 0.19;
    const by = base + band;
    const br = contour(by, HAIR_WIDTH);
    const bz = contour(by, HAIR_DEPTH) * Math.sqrt(Math.max(0, 1 - (bx * bx) / (br * br))) - 0.035;
    const sheen = grain(
      bx + (rnd() - 0.5) * 0.012,
      by + (rnd() - 0.5) * 0.009,
      bz,
      -bx * 0.4,
      0.25,
      0.9,
      0.6 * (1 - (0.25 * band) / 0.19),
      3,
    );
    sheen.hairLight = 0.2 * (1 - band / 0.19);
  }

  for (let fiber = 0; fiber < 360; fiber++) {
    const startAngle = 0.2 + rnd() * 2.74;
    const startY = -0.45 + rnd() * 1.8;
    const length = 0.12 + rnd() * 0.3;
    const travel = (startY > 0.72 ? 0.2 : 0.07) * (startAngle > 1.23 ? 1 : -1);
    const steps = 12 + Math.floor(rnd() * 20);
    for (let dot = 0; dot < steps; dot++) {
      const progress = dot / (steps - 1);
      const fy = startY - length * progress;
      const fa = startAngle + travel * progress;
      const fr = contour(fy, HAIR_WIDTH);
      const fx = fr * Math.cos(fa);
      const boundary = hairlineAt(fx);
      if (fy < boundary && Math.abs(fx) < Math.max(0.32, contour(fy, HEAD_WIDTH) * 0.82)) continue;
      const fz = contour(fy, HAIR_DEPTH) * Math.sin(fa) - 0.045;
      grain(
        fx + (rnd() - 0.5) * 0.007,
        fy + (rnd() - 0.5) * 0.007,
        fz,
        Math.cos(fa),
        0.08,
        Math.sin(fa),
        0.48 * (0.65 + 0.35 * Math.sin(Math.PI * progress)),
        4,
      );
    }
  }

  return { grains, layers };
}

export function baseParticleColor(grainToColor: Grain): number {
  switch (grainToColor.kind) {
    case 0:
      return 0xffd1e3;
    case 1:
      return grainToColor.r > 0.96 ? 0x42464b : grainToColor.r > 0.7 ? 0x22252a : 0x08090b;
    case 2:
      return grainToColor.r > 0.7 ? 0xffe5a0 : grainToColor.r > 0.25 ? 0xd6ac50 : 0x927037;
    case 3:
      return 0xf3aeca;
    default:
      return 0xffe0ed;
  }
}
