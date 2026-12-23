/**
 * Keyframe timeline: turns a Motion's keys into a smooth, continuous pose over time.
 * - every channel is a monotone cubic (PCHIP): smooth, no overshoot, natural slow-in/slow-out at turning points
 * - `hold` keys rest in place (with optional breathing)
 * - `air` … `land` flights move the pelvis on one ballistic arc, and take-off/landing velocities carry into
 *   the neighbouring segments so jumps accelerate and land with momentum
 * - `loop: 'cycle'` motions wrap seamlessly
 * No three.js here: this is plain math shared with the content validator.
 */
import type { Key, Motion, Pose } from './types';

type Chan = Exclude<keyof Pose, never>;

/** channel layout inside a pose vector: [offset, size] */
export const LAYOUT: Record<Chan, readonly [number, number]> = {
  pos: [0, 3],
  rot: [3, 4],
  sp: [7, 3],
  ch: [10, 3],
  nk: [13, 3],
  scL: [16, 2],
  scR: [18, 2],
  shL: [20, 3],
  shR: [23, 3],
  elL: [26, 1],
  elR: [27, 1],
  prL: [28, 1],
  prR: [29, 1],
  wrL: [30, 2],
  wrR: [32, 2],
  hdL: [34, 1],
  hdR: [35, 1],
  hpL: [36, 3],
  hpR: [39, 3],
  knL: [42, 1],
  knR: [43, 1],
  anL: [44, 1],
  anR: [45, 1],
  toL: [46, 1],
  toR: [47, 1],
};
export const NCH = 48;
const POS_Y = 1;

/** relaxed standing pose; every motion starts from here */
export const REST: Required<Pose> = {
  pos: [0, 0.98, 0],
  rot: [0, 0, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [0, 0, 0],
  scL: [0, 0],
  scR: [0, 0],
  shL: [5, 90, 0],
  shR: [5, 90, 0],
  elL: 8,
  elR: 8,
  prL: 0,
  prR: 0,
  wrL: [0, 0],
  wrR: [0, 0],
  hdL: 0.3,
  hdR: 0.3,
  hpL: [2, 90, 0],
  hpR: [2, 90, 0],
  knL: 2,
  knR: 2,
  anL: 0,
  anR: 0,
  toL: 0,
  toR: 0,
};

export function poseToVec(p: Pose, base?: Float64Array): Float64Array {
  const v = base ? base.slice() : new Float64Array(NCH);
  for (const name of Object.keys(p) as Chan[]) {
    const lay = LAYOUT[name];
    if (!lay) continue;
    const val = p[name] as number | number[] | undefined;
    if (val === undefined) continue;
    if (typeof val === 'number') v[lay[0]] = val;
    else for (let i = 0; i < lay[1]; i++) v[lay[0] + i] = val[i];
  }
  return v;
}

export const REST_VEC = poseToVec(REST);

export interface Flight {
  /** knot indices of take-off and landing */
  a: number;
  b: number;
  apex: number;
}

export interface Timeline {
  /** natural duration in seconds */
  D: number;
  T: number[];
  V: Float64Array[];
  /** slopes per knot */
  S: Float64Array[];
  flights: Flight[];
  /** per segment: breathing hold */
  hold: boolean[];
  cycle: boolean;
}

/** apex offset for a ballistic arc so the top is `air` above the higher end */
const apexK = (y0: number, y1: number, air: number) => air + Math.max(y0, y1) - (y0 + y1) / 2;

export function compile(m: Motion): Timeline {
  const keys: Key[] = [...m.keys].sort((a, b) => a.t - b.t);
  const T: number[] = [];
  const V: Float64Array[] = [];
  const hold: boolean[] = [];
  const takeoff: { knot: number; apex: number }[] = [];
  const landing: number[] = [];
  let prev = REST_VEC;
  for (const k of keys) {
    const v = poseToVec(k, prev);
    prev = v;
    if (k.land) landing.push(T.length);
    T.push(k.t);
    V.push(v);
    if (k.hold && k.hold > 0) {
      hold.push(k.breathe !== false);
      T.push(k.t + k.hold);
      V.push(v);
    }
    if (k.air) takeoff.push({ knot: T.length - 1, apex: k.air });
    hold.push(false);
  }
  const n = T.length;
  hold.length = n - 1;
  const flights: Flight[] = takeoff
    .map(({ knot, apex }) => ({ a: knot, b: landing.find((l) => l > knot) ?? knot + 1, apex }))
    .filter((f) => f.b < n);
  const cycle = m.loop === 'cycle' && n > 2;
  const D = T[n - 1] - T[0];

  // monotone (Fritsch–Butland / PCHIP) slopes, channel by channel
  const S = V.map(() => new Float64Array(NCH));
  const offset = new Float64Array(NCH);
  if (cycle) for (let j = 0; j < NCH; j++) offset[j] = V[n - 1][j] - V[0][j];
  for (let j = 0; j < NCH; j++) {
    for (let i = 0; i < n; i++) {
      let tp: number, vp: number, tn: number, vn: number;
      if (i === 0) {
        if (!cycle) continue;
        tp = T[n - 2] - D;
        vp = V[n - 2][j] - offset[j];
      } else {
        tp = T[i - 1];
        vp = V[i - 1][j];
      }
      if (i === n - 1) {
        if (!cycle) continue;
        tn = T[1] + D;
        vn = V[1][j] + offset[j];
      } else {
        tn = T[i + 1];
        vn = V[i + 1][j];
      }
      const h0 = T[i] - tp;
      const h1 = tn - T[i];
      const d0 = (V[i][j] - vp) / (h0 || 1e-6);
      const d1 = (vn - V[i][j]) / (h1 || 1e-6);
      if (d0 * d1 <= 0) S[i][j] = 0;
      else S[i][j] = (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
    }
    if (cycle) S[n - 1][j] = S[0][j];
  }
  // holds are still at both ends
  for (let i = 0; i < n - 1; i++) {
    if (hold[i]) {
      S[i].fill(0);
      S[i + 1].fill(0);
    }
  }
  // flights: take-off and landing velocities carry into the neighbouring segments
  const pinned = new Set<string>();
  for (const f of flights) {
    const h = T[f.b] - T[f.a];
    for (const j of [0, 2]) {
      const d = (V[f.b][j] - V[f.a][j]) / h;
      S[f.a][j] = d;
      S[f.b][j] = d;
    }
    const y0 = V[f.a][POS_Y];
    const y1 = V[f.b][POS_Y];
    const k = apexK(y0, y1, f.apex);
    S[f.a][POS_Y] = (y1 - y0 + 4 * k) / h;
    S[f.b][POS_Y] = (y1 - y0 - 4 * k) / h;
    for (const j of [0, 1, 2]) pinned.add(`${f.a}:${j}`).add(`${f.b}:${j}`);
  }
  // keep carried velocities from overshooting the neighbouring keys (flight ends stay exact)
  for (let i = 0; i < n - 1; i++) {
    const h = T[i + 1] - T[i];
    if (h <= 0 || flights.some((f) => i >= f.a && i < f.b)) continue;
    for (let j = 0; j < NCH; j++) {
      const d = (V[i + 1][j] - V[i][j]) / h;
      const pa = pinned.has(`${i}:${j}`);
      const pb = pinned.has(`${i + 1}:${j}`);
      if (Math.abs(d) < 1e-9) {
        if (!pa) S[i][j] = 0;
        if (!pb) S[i + 1][j] = 0;
        continue;
      }
      const a = S[i][j] / d;
      const b = S[i + 1][j] / d;
      const r = a * a + b * b;
      if (r > 9) {
        const tau = 3 / Math.sqrt(r);
        if (!pa) S[i][j] = tau * a * d;
        if (!pb) S[i + 1][j] = tau * b * d;
      }
    }
  }
  return { D, T, V, S, flights, hold, cycle };
}

function seg(tl: Timeline, t: number): number {
  const { T } = tl;
  let lo = 0;
  let hi = T.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (T[mid] <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * Sample the timeline at natural time t (seconds from the first key; wraps for cycles, clamps otherwise).
 * Writes the pose vector into `out` and returns the breathing amount (0–1).
 */
export function sample(tl: Timeline, t: number, out: Float64Array): number {
  const { T, V, S, D } = tl;
  let tt = t;
  // a cycle's last key repeats the first (angles a whole turn apart look the same), so laps just wrap
  if (tl.cycle && D > 0) tt -= Math.floor(tt / D) * D;
  else tt = Math.min(Math.max(tt, 0), D);
  tt += T[0];
  const i = seg(tl, tt);
  const h = T[i + 1] - T[i];
  const u = h > 0 ? Math.min(Math.max((tt - T[i]) / h, 0), 1) : 0;
  const a = V[i];
  const b = V[i + 1];
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  for (let j = 0; j < NCH; j++) out[j] = h00 * a[j] + h10 * h * S[i][j] + h01 * b[j] + h11 * h * S[i + 1][j];
  for (const f of tl.flights) {
    if (i < f.a || i >= f.b) continue;
    const fu = (tt - T[f.a]) / (T[f.b] - T[f.a]);
    const fa = V[f.a];
    const fb = V[f.b];
    out[0] = fa[0] + (fb[0] - fa[0]) * fu;
    out[2] = fa[2] + (fb[2] - fa[2]) * fu;
    const k = apexK(fa[POS_Y], fb[POS_Y], f.apex);
    out[POS_Y] = fa[POS_Y] + (fb[POS_Y] - fa[POS_Y]) * fu + 4 * k * fu * (1 - fu);
  }
  if (!tl.hold[i] || h <= 0) return 0;
  const edge = 0.5;
  const into = tt - T[i];
  const left = T[i + 1] - tt;
  const s = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  return s(into / edge) * s(left / edge);
}

/** time of key `index` in natural seconds from the start */
export function keyTime(m: Motion, index: number): number {
  const keys = [...m.keys].sort((a, b) => a.t - b.t);
  const k = keys[Math.min(Math.max(index, 0), keys.length - 1)];
  return k.t - keys[0].t;
}
