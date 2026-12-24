/**
 * Inversions and core: handstands (wall, free, presses, one-arm), headstands and forearm stands,
 * pike and handstand push-ups, hollow/arch work, planks, L-sits and V-sits, dragon flags.
 *
 * Supported positions are fitted to their contacts with a small forward-kinematics model of the rig
 * (the joint layout of rig.ts, pure math): `seat` moves the pelvis so posed hands or feet land exactly
 * where they are pinned, `ground` sets a lying or sitting body onto the floor, `balance` tips a body
 * until its centre of mass is over the hands. The keys stay plain data; only their pelvis positions
 * and a few angles are computed once at load.
 */
import { key, mirror, PALMS, pose, REST, STAND, sym } from '../kit.ts';
import type { Contact, Motion, Pose, V3 } from '../types';

// ---------------------------------------------------------------- forward kinematics (mirrors rig.ts)

type M3 = number[];
const D2R = Math.PI / 180;
const mm = (a: M3, b: M3): M3 => {
  const o = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) o[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j];
  return o;
};
const mv = (a: M3, v: V3): V3 => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];
const axis = (x: number, y: number, z: number, deg: number): M3 => {
  const n = Math.hypot(x, y, z) || 1;
  [x, y, z] = [x / n, y / n, z / n];
  const c = Math.cos(deg * D2R);
  const s = Math.sin(deg * D2R);
  const t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
};
const RX = (d: number) => axis(1, 0, 0, d);
const RY = (d: number) => axis(0, 1, 0, d);
const RZ = (d: number) => axis(0, 0, 1, d);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const spineR = (v: V3, k = 1, kt = 1) => mm(mm(RX(v[0] * k), RZ(-v[1] * k)), RY(v[2] * kt));
const swingR = (e: V3, side: number) => {
  const p = e[1] * D2R;
  return mm(axis(-Math.cos(p), 0, Math.sin(p) * side, e[0]), RY(-e[2] * side));
};

/** torso cross-sections [rest height, half width, front, back, centre z] and head sections, from rig.ts */
const TORSO: [number, number, number, number, number][] = [
  [0.865, 0.125, 0.07, 0.09, -0.015],
  [0.93, 0.171, 0.088, 0.115, -0.012],
  [1.01, 0.162, 0.094, 0.09, -0.005],
  [1.09, 0.145, 0.096, 0.077, 0],
  [1.18, 0.155, 0.106, 0.088, 0],
  [1.28, 0.175, 0.12, 0.102, 0],
  [1.375, 0.189, 0.118, 0.106, -0.004],
  [1.44, 0.178, 0.085, 0.09, -0.008],
];
const HEAD: [number, number, number, number, number][] = [
  [1.63, 0.07, 0.093, 0.08, 0.008],
  [1.695, 0.078, 0.1, 0.099, 0],
  [1.76, 0.07, 0.081, 0.093, -0.007],
];
const RING = [
  [1, 0],
  [0.75, 0.75],
  [0, 1],
  [-0.75, 0.75],
  [-1, 0],
  [-0.75, -0.75],
  [0, -1],
  [0.75, -0.75],
];

type Joints = Record<string, V3> & { surface: V3[] };
type Part = 'torso' | 'head' | 'arms' | 'legs';

/** world positions of joints and body-surface points for a pose (channels not given come from REST) */
export function fk(p: Pose, parts: Part[] = ['torso', 'head', 'arms', 'legs']): Joints {
  const P = pose(REST, p) as Required<Pose>;
  const out = { surface: [] as V3[] } as Joints;
  const surf = (o: V3, R: M3, rest: V3, pts: V3[]) => {
    for (const q of pts) out.surface.push(add(o, mv(R, sub(q, rest))));
  };
  const ringPts = (rings: typeof TORSO, x0 = 0) =>
    rings.flatMap(([y, rx, rf, rb, cz]) => RING.map(([cx, cs]): V3 => [x0 + cx * rx, y, cz + (cs > 0 ? cs * rf : cs * rb)]));
  const Rh = mm(mm(mm(RY(P.rot[0]), RX(P.rot[1])), RZ(-P.rot[2])), RY(P.rot[3]));
  const hips = P.pos;
  const Rs = mm(Rh, spineR(P.sp));
  const spine = add(hips, mv(Rh, [0, 0.12, 0]));
  const Rc = mm(Rs, spineR(P.ch));
  const chest = add(spine, mv(Rs, [0, 0.18, 0]));
  const Rn = mm(Rc, spineR(P.nk, 0.55, 0.5));
  const neck = add(chest, mv(Rc, [0, 0.205, -0.005]));
  const Rhd = mm(Rn, spineR(P.nk, 0.45, 0.5));
  const head = add(neck, mv(Rn, [0, 0.1, 0.01]));
  Object.assign(out, { pelvis: hips, spine, chest, neck, head });
  out.headTop = add(head, mv(Rhd, [0, 0.215, -0.01]));
  out.face = add(head, mv(Rhd, [0, 0.1, 0.1]));
  if (parts.includes('torso')) {
    surf(hips, Rh, [0, 0.98, 0], ringPts(TORSO.slice(0, 4)));
    surf(spine, Rs, [0, 1.1, 0], ringPts(TORSO.slice(4, 5)));
    surf(chest, Rc, [0, 1.28, 0], ringPts(TORSO.slice(5)));
  }
  if (parts.includes('head')) surf(head, Rhd, [0, 1.585, 0.005], [...ringPts(HEAD), [0, 1.805, -0.01]]);
  const limb = (a: V3, b: V3, r: number) => {
    for (const q of [a, b, scale(add(a, b), 0.5)]) out.surface.push([q[0], q[1] - r, q[2]]);
  };
  for (const side of [1, -1]) {
    const s = side > 0 ? 'L' : 'R';
    const sh = P[`sh${s}`];
    const sc = P[`sc${s}`];
    const scE = sc[0] + Math.max(0, Math.min(sh[0], 180) - 70) * 0.13;
    const Rsc = mm(Rc, mm(RZ(scE * side), RY(-sc[1] * side)));
    const scap = add(chest, mv(Rc, [0.035 * side, 0.15, -0.01]));
    const Ra = mm(Rsc, swingR(sh, side));
    const shoulder = add(scap, mv(Rsc, [0.15 * side, 0.01, 0.005]));
    const Rf = mm(Ra, mm(RX(-P[`el${s}`]), RY(-P[`pr${s}`] * side)));
    const elbow = add(shoulder, mv(Ra, [0, -0.29, 0]));
    const wrist = add(elbow, mv(Rf, [0, -0.255, 0]));
    const Rw = mm(Rf, mm(RZ(P[`wr${s}`][0] * side), RX(-P[`wr${s}`][1])));
    const knuckle = add(wrist, mv(Rw, [0, -0.095, 0]));
    const Rt = mm(Rh, swingR(P[`hp${s}`], side));
    const hip = add(hips, mv(Rh, [0.092 * side, -0.055, 0]));
    const Rk = mm(Rt, RX(P[`kn${s}`]));
    const knee = add(hip, mv(Rt, [0, -0.43, 0]));
    const Rfo = mm(Rk, RX(-P[`an${s}`]));
    const ankle = add(knee, mv(Rk, [0, -0.415, 0]));
    const ball = add(ankle, mv(Rfo, [0, -0.058, 0.148]));
    const Rto = mm(Rfo, RX(-P[`to${s}`]));
    const tip = add(ball, mv(Rto, [0, -0.01, 0.06]));
    const heel = add(ankle, mv(Rfo, [0, -0.08, -0.055]));
    Object.assign(out, { [`sh${s}`]: shoulder, [`el${s}`]: elbow, [`wr${s}`]: wrist, [`kk${s}`]: knuckle });
    Object.assign(out, { [`hp${s}`]: hip, [`kn${s}`]: knee, [`an${s}`]: ankle, [`ball${s}`]: ball, [`tip${s}`]: tip, [`heel${s}`]: heel });
    if (parts.includes('arms')) {
      limb(shoulder, elbow, 0.05);
      limb(elbow, wrist, 0.035);
      limb(wrist, knuckle, 0.015);
    }
    if (parts.includes('legs')) {
      limb(hip, knee, 0.075);
      limb(knee, ankle, 0.05);
      out.surface.push(heel, [ball[0], ball[1] - 0.022, ball[2]], [tip[0], tip[1] - 0.012, tip[2]]);
    }
  }
  return out;
}

/** approximate centre of mass (segment masses as fractions of the body) */
export function comOf(j: Joints): V3 {
  const lerp = (a: V3, b: V3, k: number) => add(a, scale(sub(b, a), k));
  const parts: [V3, number][] = [
    [lerp(j.headTop, j.chest, 0.25), 0.08],
    [lerp(j.pelvis, j.chest, 0.55), 0.5],
  ];
  for (const s of ['L', 'R']) {
    parts.push([lerp(j[`sh${s}`], j[`el${s}`], 0.45), 0.027], [lerp(j[`el${s}`], j[`wr${s}`], 0.55), 0.022]);
    parts.push([lerp(j[`hp${s}`], j[`kn${s}`], 0.45), 0.1], [lerp(j[`kn${s}`], j[`an${s}`], 0.45), 0.0465], [lerp(j[`an${s}`], j[`ball${s}`], 0.5), 0.0145]);
  }
  const c = parts.reduce((a, [p, w]) => add(a, scale(p, w)), [0, 0, 0] as V3);
  return scale(c, 1 / parts.reduce((a, [, w]) => a + w, 0));
}

const mean = (j: Joints, pts: string[]) => scale(pts.reduce((a, n) => add(a, j[n]), [0, 0, 0] as V3), 1 / pts.length);
const pelvisOf = (p: Pose): V3 => p.pos ?? REST.pos;

/** move the pelvis so the mean of the named points lands on target (null keeps that coordinate), then raise it by `lift` */
function seat(p: Pose, pts: string[], target: (number | null)[], lift = 0): Pose {
  const m = mean(fk(p), pts);
  const d = target.map((t, i) => (t === null ? 0 : t - m[i])) as V3;
  return { ...p, pos: add(add(pelvisOf(p), d), [0, lift, 0]) };
}

/** set a body on the floor: its lowest surface point (of the given parts) touches y = gap */
function ground(p: Pose, parts?: Part[], gap = -0.004): Pose {
  const low = Math.min(...fk(p, parts).surface.map((q) => q[1]));
  const pos = pelvisOf(p);
  return { ...p, pos: [pos[0], pos[1] - low + gap, pos[2]] };
}

/** root of f near x0 (secant steps) */
function solve(f: (x: number) => number, x0: number, x1 = x0 + 1): number {
  let [a, b, fa, fb] = [x0, x1, f(x0), f(x1)];
  for (let i = 0; i < 40 && Math.abs(fb) > 1e-6; i++) {
    const c = fa === fb ? b + 0.1 : b - (fb * (b - a)) / (fb - fa);
    [a, fa, b, fb] = [b, fb, c, f(c)];
  }
  return b;
}

/** tip a body forward or back (salto) until its centre of mass sits `ahead` metres along z from the mean of `over` */
function balance(p: Pose, over: string[], ahead: number): Pose {
  const rot = p.rot ?? REST.rot;
  const at = (s: number) => {
    const q = { ...p, rot: [rot[0], s, rot[2], rot[3]] as Pose['rot'] };
    const j = fk(q);
    return comOf(j)[2] - mean(j, over)[2] - ahead;
  };
  const s = solve(at, rot[1], rot[1] + 1);
  return { ...p, rot: [rot[0], s, rot[2], rot[3]] };
}

/**
 * arms resting on the floor: solve each arm's elevation (or its plane) so the knuckles sit at height y
 */
function restArms(p: Pose, y = 0.022, by: 'elevation' | 'plane' = 'elevation'): Pose {
  let q = p;
  for (const s of ['L', 'R'] as const) {
    const k = s === 'L' ? 'shL' : 'shR';
    const sh = q[k] ?? REST[k];
    const set = (x: number): V3 => (by === 'elevation' ? [x, sh[1], sh[2]] : [sh[0], x, sh[2]]);
    const x0 = by === 'elevation' ? sh[0] : sh[1];
    const x = solve((v) => fk({ ...q, [k]: set(v) }, [])[`kk${s}`][1] - y, x0, x0 + 2);
    q = { ...q, [k]: set(x) };
  }
  return q;
}

/** feet flat on the floor for a bent-knee pose: solve hip flexion so the heels touch, then the ankles so the soles lie flat */
function feetFlat(p: Pose, heel = 0.004): Pose {
  let q = p;
  for (let i = 0; i < 3; i++) {
    for (const s of ['L', 'R'] as const) {
      const hk = s === 'L' ? 'hpL' : 'hpR';
      const ak = s === 'L' ? 'anL' : 'anR';
      const hp = q[hk] ?? REST[hk];
      const e = solve((v) => fk({ ...q, [hk]: [v, hp[1], hp[2]] }, [])[`heel${s}`][1] - heel, hp[0], hp[0] + 2);
      q = { ...q, [hk]: [e, hp[1], hp[2]] };
      const a0 = q[ak] ?? REST[ak];
      const a = solve((v) => {
        const j = fk({ ...q, [ak]: v }, []);
        return j[`ball${s}`][1] - j[`heel${s}`][1] - 0.022;
      }, a0, a0 + 2);
      q = { ...q, [ak]: a };
    }
  }
  return q;
}

const SIDED = ['sc', 'sh', 'el', 'pr', 'wr', 'hd', 'hp', 'kn', 'an', 'to'];
/** a pose unknown: 'pos.1' (pelvis height), 'rot.1' (salto), 'shL.0', or a sided name like 'kn' / 'sh.0' for both sides */
function setVar(p: Pose, spec: string, x: number): Pose {
  const [c, i] = spec.split('.');
  const q = { ...p } as Record<string, unknown>;
  for (const n of SIDED.includes(c) ? [`${c}L`, `${c}R`] : [c]) {
    const cur = (p[n as keyof Pose] ?? REST[n as keyof Pose]) as number | number[];
    if (typeof cur === 'number') q[n] = x;
    else {
      const v = [...cur];
      v[Number(i ?? 0)] = x;
      q[n] = v;
    }
  }
  return q as Pose;
}
function getVar(p: Pose, spec: string): number {
  const [c, i] = spec.split('.');
  const n = (SIDED.includes(c) ? `${c}L` : c) as keyof Pose;
  const cur = (p[n] ?? REST[n]) as number | number[];
  return typeof cur === 'number' ? cur : cur[Number(i ?? 0)];
}

/**
 * fit a pose to its contacts: adjust the named unknowns (see setVar) until every residual is zero
 * (damped least squares; residuals in metres, from the pose's joints and surface points)
 */
export function fit(p: Pose, vars: string[], res: (j: Joints) => number[], parts: Part[] = []): Pose {
  const make = (x: number[]) => vars.reduce((q, v, k) => setVar(q, v, x[k]), p);
  const R = (x: number[]) => res(fk(make(x), parts));
  const cost = (r: number[]) => r.reduce((a, b) => a + b * b, 0);
  let x = vars.map((v) => getVar(p, v));
  let r = R(x);
  let c = cost(r);
  let lambda = 1e-3;
  const n = vars.length;
  for (let it = 0; it < 80 && c > 1e-12; it++) {
    const J = vars.map((v, k) => {
      const h = v.startsWith('pos') ? 1e-4 : 1e-2;
      const x2 = [...x];
      x2[k] += h;
      return R(x2).map((ri, m) => (ri - r[m]) / h);
    });
    const A = J.map((a) => J.map((b) => a.reduce((s, ai, m) => s + ai * b[m], 0)));
    const g = J.map((a) => a.reduce((s, ai, m) => s + ai * r[m], 0));
    // (A + λ·diag A) dx = −g, Gaussian elimination
    const M = A.map((row, a) => [...row.map((v, b) => v + (a === b ? lambda * (v + 1e-9) : 0)), -g[a]]);
    for (let col = 0; col < n; col++) {
      let piv = col;
      for (let rr = col + 1; rr < n; rr++) if (Math.abs(M[rr][col]) > Math.abs(M[piv][col])) piv = rr;
      [M[col], M[piv]] = [M[piv], M[col]];
      for (let rr = 0; rr < n; rr++) {
        if (rr === col || !M[col][col]) continue;
        const f = M[rr][col] / M[col][col];
        for (let k = col; k <= n; k++) M[rr][k] -= f * M[col][k];
      }
    }
    const dx = M.map((row, a) => (row[a] ? row[n] / row[a] : 0));
    const x2 = x.map((v, k) => v + dx[k]);
    const r2 = R(x2);
    const c2 = cost(r2);
    if (c2 < c) {
      [x, r, c] = [x2, r2, c2];
      lambda = Math.max(lambda / 3, 1e-7);
    } else lambda *= 4;
    if (lambda > 1e8) break;
  }
  // angles a whole turn apart are the same pose: keep each angle near its starting value so keys interpolate the short way
  const x0 = vars.map((v) => getVar(p, v));
  return make(x.map((v, k) => (vars[k].startsWith('pos') ? v : x0[k] + ((((v - x0[k] + 180) % 360) + 360) % 360) - 180)));
}

const lowest = (j: Joints) => Math.min(...j.surface.map((q) => q[1]));

/** where a pose puts a point (for pins that must match the posed limb exactly) */
export const pt = (p: Pose, name: string): V3 => fk(p)[name];

/** a wrist pin on the floor under the posed hand (keeps x and z) */
export const floorHand = (p: Pose, s: 'L' | 'R', y = 0.03): V3 => {
  const w = pt(p, `wr${s}`);
  return [w[0], y, w[2]];
};

// ---------------------------------------------------------------- base poses

/** legs straight and together, toes pointed (a slight adduction closes the gap between the hip joints) */
const LEGS_TOGETHER: Pose = sym({ hp: [4, -90, 0], kn: 0, an: -42, to: 0 });

/**
 * stacked handstand body: arms by the ears with the shoulders shrugged tall, elbow pits forward (external rotation),
 * forearms turned so the palms lie flat with the fingers toward the back side (as the engine's flat hand pins lay them),
 * ribs in, legs together, toes pointed
 */
const HS_BODY: Pose = pose(STAND, PALMS, LEGS_TOGETHER, sym({ sh: [146, 107, -60], el: 0, pr: -60, wr: [87, 0], sc: [20, 2] }), {
  rot: [0, 180, 0, 0],
  sp: [3, 0, 0],
  ch: [0, 0, 0],
  nk: [-14, 0, 0],
});

/** where a handstand balances: the centre of mass over the palm, this far from the wrists toward the fingers (+z) */
export const PALM = 0.04;
/** a handstand balanced over hands centred at z (centre of mass `ahead` toward the fingers), arms just at full reach */
export function onHands(body: Pose, ahead = PALM, z = 0, lift = 0.003): Pose {
  return seat(balance(body, ['wrL', 'wrR'], ahead), ['wrL', 'wrR'], [0, 0.03, z], lift);
}

const HS = onHands(HS_BODY);
const HAND_L = floorHand(HS, 'L');
const HAND_R = floorHand(HS, 'R');
export const handPins = (from: number, to: number, l = HAND_L, r = HAND_R, turn = 4): Contact[] => [
  { limb: 'hL', from, to, at: l, flat: true, turn },
  { limb: 'hR', from, to, at: r, flat: true, turn },
];

/**
 * thigh or upper-arm swing [elevation, plane, rotation] for a limb flexed `flex` degrees forward in the sagittal
 * plane and then tilted `open` degrees out to the side (− = in toward the midline)
 */
export function swing(flex: number, open = 0, rot = 0): V3 {
  const f = flex * D2R;
  const a = open * D2R;
  const e = Math.acos(Math.cos(a) * Math.cos(f)) / D2R;
  const plane = Math.atan2(Math.sin(a), Math.cos(a) * Math.sin(f)) / D2R;
  return [e, e < 1e-6 ? 0 : plane, rot];
}
/** straight legs together at a hip flexion angle (− = behind), toes pointed */
const legs = (flex: number, an = -40, open = -4): Pose => sym({ hp: swing(flex, open), kn: 0, an, to: 0 });

// ---------------------------------------------------------------- lying: hollow, arch and floor core

/** lying on the back, legs long and relaxed, arms overhead on the floor */
const SUPINE: Pose = restArms(
  ground(
    pose(STAND, legs(-2.5, -22), sym({ sh: [183, 24, 0], el: 2, pr: 10, hd: 0.1, sc: [0, 0] }), {
      pos: [0, 0.12, 0],
      rot: [0, -90, 0, 0],
      sp: [0, 0, 0],
      ch: [0, 0, 0],
      nk: [0, 0, 0],
    }),
    ['torso'],
  ),
);
/** the same with the arms long by the sides, palms down */
const SUPINE_ARMS_DOWN: Pose = restArms(pose(SUPINE, sym({ sh: [-8, 6, 0], el: 4, pr: 85, hd: 0.08 })));
/** on the back with the lower back pressed down: the pelvis tucked under, the shoulders curled off the floor */
const curl = (p: Pose, tuck: number, sp: number, ch: number, nk: number): Pose =>
  ground(pose(p, { rot: [0, -90 - tuck, 0, 0], sp: [sp, 0, 0], ch: [ch, 0, 0], nk: [nk, 0, 0] }), ['torso', 'head']);

/** full hollow: legs low and straight, arms past the ears, ribs down, chin tucked */
const HOLLOW: Pose = curl(pose(SUPINE, legs(16, -36), sym({ sh: [171, 22, 0], el: 0, sc: [8, 6], hd: 0.15 })), 9, 12, 13, 18);
const HOLLOW_LOW: Pose = curl(pose(HOLLOW, legs(13, -38), sym({ sh: [173, 22, 0] })), 9, 12, 14, 18);
/** tuck hollow: knees over the hips, shins floating, arms reaching toward the feet */
const TUCK_HOLLOW: Pose = curl(pose(SUPINE, sym({ hp: swing(84, -3), kn: 92, an: -30, sh: [32, 6, 0], el: 0, sc: [6, 10], hd: 0.2 })), 9, 11, 12, 18);
/** hook lying: knees bent, feet flat on the floor, arms long by the sides */
const HOOK: Pose = restArms(feetFlat(curl(pose(SUPINE_ARMS_DOWN, sym({ hp: swing(52, -3), kn: 104, an: 10 })), 2, 1, 0, 3)));
/** straight-leg hollow: legs at about 45 degrees, arms reaching along the sides toward the feet */
const LEG_HOLLOW: Pose = curl(pose(SUPINE, legs(38, -38), sym({ sh: [30, 6, 0], el: 0, sc: [6, 10], hd: 0.2 })), 9, 11, 12, 18);

/** rock the hollow shape on the floor: tip it by `d` degrees and roll it along the back (no sliding) */
const rock = (p: Pose, d: number): Pose => {
  const r = p.rot ?? REST.rot;
  const pos = pelvisOf(p);
  return ground(pose(p, { rot: [r[0], r[1] + d, r[2], r[3]], pos: [pos[0], pos[1], pos[2] + 0.42 * d * D2R] }), ['torso', 'head']);
};

/** lying face down, legs long, arms overhead */
const PRONE: Pose = restArms(
  ground(
    pose(STAND, legs(3, -62), sym({ sh: [180, 26, 0], el: 2, pr: 0, hd: 0.08, sc: [0, 0] }), { pos: [0, 0.12, 0], rot: [0, 90, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0] }),
    ['torso'],
  ),
);
/** arch hold: chest, arms and thighs lifted, glutes squeezed, eyes on the floor */
const ARCH_HOLD: Pose = ground(pose(PRONE, legs(-13, -36), sym({ sh: [170, 24, 0], el: 0, sc: [10, -4], hd: 0.1 }), { rot: [0, 92, 0, 0], sp: [-11, 0, 0], ch: [-12, 0, 0], nk: [2, 0, 0] }), [
  'torso',
]);

/**
 * log roll from the hollow over the left side onto the stomach into the arch: u = 0 hollow, 1 arch. The body turns as
 * one piece about its long axis and travels sideways by what its outline unrolls; arms and legs stay long and off the floor
 */
const logRoll = (u: number): Pose => {
  const mix = (a: number, b: number) => a + (b - a) * u;
  const shape = pose(
    SUPINE,
    legs(mix(16, -13), -36),
    sym({ sh: [mix(171, 170), mix(22, 24), 0], el: 0, sc: [mix(8, 10), mix(6, -4)], hd: 0.12 }),
    { rot: [0, mix(-99, -92), 0, 180 * u], sp: [mix(12, -11), 0, 0], ch: [mix(13, -12), 0, 0], nk: [mix(18, 2), 0, 0] },
  );
  const down = ground(shape, ['torso']);
  return { ...down, pos: [0.44 * u, pelvisOf(down)[1], pelvisOf(HOLLOW)[2]] };
};
const LOG = [0.25, 0.5, 0.75, 1].map(logRoll);

/** dead bug table top: arms straight up, hips and knees at 90 degrees, lower back flat */
const DEAD_BUG: Pose = curl(pose(SUPINE, sym({ sh: [86, 4, 0], el: 0, pr: 0, hd: 0.3, hp: swing(88, -3), kn: 90, an: -12 })), 5, 4, 2, 4);
const DEAD_BUG_REACH: Pose = curl(pose(DEAD_BUG, { shL: [172, 14, 0], hpR: swing(16, -3), knR: 6, anR: -30 }), 5, 4, 2, 4);
const DEAD_BUG_REACH_R: Pose = curl(pose(DEAD_BUG, { shR: [172, 14, 0], hpL: swing(16, -3), knL: 6, anL: -30 }), 5, 4, 2, 4);

/** lying with the hands tucked under the hips, head down: the base for leg holds and leg raises */
const HANDS_UNDER: Pose = pose(SUPINE_ARMS_DOWN, sym({ sh: [-5, 12, 0], el: 6, pr: 88 }));
/** a lying leg pose with the hands kept on the floor (or tucked under the hips) */
const handsDown = (p: Pose, y = 0.022) => restArms(p, y);

const CRUCIFIX_LONG: Pose = restArms(curl(pose(SUPINE, legs(14, -34), sym({ sh: [92, 98, 0], el: 2, pr: 80, hd: 0.08 })), 6, 4, 8, 18), 0.022, 'plane');

/** lying on the floor the whole time: the back (or belly) rests on it, the pelvis rising or settling to keep it there */
const onTheFloor = (m: Motion): Motion => ({ ...m, contacts: [...(m.contacts ?? []), { limb: 'trunk', from: 0, to: m.keys[m.keys.length - 1].t, y: 'floor' }] });
const LYING: Motion[] = (
  [
  {
    id: 'hollow',
    name: 'Hollow body hold',
    view: 84,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, SUPINE, { hold: 0.4 }), key(1.5, HOLLOW, { hold: 1.6 }), key(3.5, HOLLOW_LOW, { hold: 0.8 }), key(5.3, SUPINE)],
  },
  {
    id: 'tuck-hollow',
    name: 'Tuck hollow',
    view: 84,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, HOOK, { hold: 0.4 }), key(1.3, TUCK_HOLLOW, { hold: 2.4 }), key(4.8, HOOK)],
  },
  {
    id: 'straight-leg-hollow',
    name: 'Straight-leg hollow',
    view: 84,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, SUPINE_ARMS_DOWN, { hold: 0.4 }), key(1.4, LEG_HOLLOW, { hold: 2.4 }), key(5.0, SUPINE_ARMS_DOWN)],
  },
  {
    id: 'lying-leg-hold',
    name: 'Lying leg hold',
    view: 84,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, handsDown(curl(pose(HANDS_UNDER, legs(-1, -26)), 0, 0, 0, 2), 0.022), { hold: 0.4 }),
      key(1.2, handsDown(curl(pose(HANDS_UNDER, legs(9, -38)), 4, 3, 1, 4), 0.022), { hold: 2.6 }),
      key(4.8, handsDown(curl(pose(HANDS_UNDER, legs(-1, -26)), 0, 0, 0, 2), 0.022)),
    ],
  },
  {
    id: 'hollow-rocks',
    name: 'Hollow rocks',
    view: 86,
    tilt: 12,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, rock(HOLLOW, 13)), key(0.85, rock(HOLLOW, -13)), key(1.7, rock(HOLLOW, 13)), key(2.55, rock(HOLLOW, -13)), key(3.4, rock(HOLLOW, 13))],
  },
  {
    // the hollow and its mirror shape: hold the hollow, roll over in one piece into the arch, hold, and roll back
    id: 'hollow-arch-roll',
    name: 'Hollow to arch roll',
    view: 62,
    tilt: 18,
    loop: 'cycle',
    speed: 0.7,
    still: 0,
    keys: [
      key(0, HOLLOW, { hold: 1.4 }),
      ...LOG.slice(0, 3).map((p, i) => key(1.9 + i * 0.45, p)),
      key(3.35, LOG[3], { hold: 1.5 }),
      ...[LOG[2], LOG[1], LOG[0]].map((p, i) => key(5.35 + i * 0.45, p)),
      key(6.8, HOLLOW),
    ],
  },
  {
    // two rocks with the shape locked, then a log roll onto the stomach into the arch and back again
    id: 'hollow-rocks-log-roll',
    name: 'Hollow rocks and log roll',
    view: 62,
    tilt: 18,
    loop: 'cycle',
    speed: 0.7,
    still: 0,
    keys: [
      key(0, HOLLOW),
      key(0.45, rock(HOLLOW, 13)),
      key(1.3, rock(HOLLOW, -13)),
      key(2.15, rock(HOLLOW, 13)),
      key(3.0, rock(HOLLOW, -13)),
      key(3.6, HOLLOW, { hold: 0.35 }),
      ...LOG.slice(0, 3).map((p, i) => key(4.4 + i * 0.4, p)),
      key(5.7, LOG[3], { hold: 0.7 }),
      ...[LOG[2], LOG[1], LOG[0]].map((p, i) => key(6.85 + i * 0.4, p)),
      key(8.15, HOLLOW, { hold: 0.35 }),
      key(8.5, HOLLOW),
    ],
  },
  {
    id: 'arch-hold',
    name: 'Arch hold',
    view: 84,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, PRONE, { hold: 0.4 }), key(1.4, ARCH_HOLD, { hold: 2.6 }), key(5.2, PRONE)],
  },
  {
    // opposite arm and leg reach out low and come back, then the other side
    id: 'dead-bug',
    name: 'Dead bug',
    view: 70,
    tilt: 16,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, DEAD_BUG, { hold: 0.3 }),
      key(1.4, DEAD_BUG_REACH, { hold: 0.35 }),
      key(2.9, DEAD_BUG, { hold: 0.3 }),
      key(4.3, DEAD_BUG_REACH_R, { hold: 0.35 }),
      key(5.8, DEAD_BUG),
    ],
  },
  {
    id: 'leg-flutters',
    name: 'Leg flutters',
    view: 80,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [0, 1, 2, 3, 4].map((i) => {
      const up = i % 2 === 0;
      return key(i * 0.6, handsDown(curl(pose(SUPINE_ARMS_DOWN, { hpL: swing(up ? 16 : 5, -3), hpR: swing(up ? 5 : 16, -3) }, sym({ kn: 0, an: -38 })), 6, 6, 8, 16)));
    }),
  },
  {
    id: 'lying-leg-raises',
    name: 'Lying leg raises',
    view: 84,
    tilt: 12,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, handsDown(curl(pose(SUPINE_ARMS_DOWN, legs(3, -36)), 3, 2, 0, 3)), { hold: 0.25 }),
      key(1.35, handsDown(curl(pose(SUPINE_ARMS_DOWN, legs(86, -36)), 10, 6, 1, 4)), { hold: 0.3 }),
      key(3.5, handsDown(curl(pose(SUPINE_ARMS_DOWN, legs(3, -36)), 3, 2, 0, 3))),
    ],
  },
  {
    // arms out in a T, head held off the floor: knees and chest crunch together, then the legs reach long again
    id: 'crucifix-crunch',
    name: 'Crucifix crunch',
    view: 70,
    tilt: 18,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, CRUCIFIX_LONG, { hold: 0.25 }),
      key(1.0, restArms(curl(pose(SUPINE, sym({ hp: swing(108, -3), kn: 100, an: -30, sh: [92, 98, 0], el: 2, pr: 80, hd: 0.08 })), 14, 12, 16, 22), 0.022, 'plane'), { hold: 0.2 }),
      key(2.3, CRUCIFIX_LONG),
    ],
  },
  ] satisfies Motion[]
).map(onTheFloor);

// ---------------------------------------------------------------- planks

export const mid2 = (j: Joints, a: string, i: number) => (j[`${a}L`][i] + j[`${a}R`][i]) / 2;

/** forearm plank on the toes: elbows under the shoulders, one line from the head to the heels, eyes just ahead of the hands */
const FA_BODY: Pose = pose(STAND, sym({ sh: [82, 0, 0], el: 92, pr: 86, wr: [4, 0], hd: 0.15, sc: [0, 8], hp: swing(0, -3), kn: 0, an: -2, to: 58 }), {
  pos: [0, 0.3, -0.45],
  rot: [0, 80, 0, 0],
  sp: [1, 0, 0],
  ch: [1, 0, 0],
  nk: [-4, 0, 0],
});
/** fit a forearm support: elbows on the floor at z = 0 under the shoulders, plus more unknowns and residuals */
const onForearms = (p: Pose, vars: string[] = [], res: (j: Joints) => number[] = () => []) =>
  fit(p, ['pos.1', 'pos.2', 'rot.1', 'sh.0', ...vars], (j) => [mid2(j, 'el', 1) - 0.045, mid2(j, 'el', 2), j.shL[2] - j.elL[2], ...res(j)]);
/** toes bent at the ball so the tips rest on the floor */
const toesDown = (j: Joints) => mid2(j, 'tip', 1) - 0.013;
const PLANK: Pose = onForearms(FA_BODY, ['to'], (j) => [mid2(j, 'ball', 1) - 0.022, toesDown(j)]);
const PLANK_BALL = fk(PLANK).ballL[2];
const PLANK_SET: Pose = onForearms(pose(FA_BODY, { sp: [2.5, 0, 0], ch: [1.5, 0, 0], nk: [-2, 0, 0] }), ['to'], (j) => [mid2(j, 'ball', 1) - 0.022, toesDown(j)]);
/** knees down, toes tucked, hips in line between knees and shoulders (same forearms and feet as the plank) */
const KNEE_PLANK: Pose = onForearms(pose(PLANK, sym({ kn: 40, an: 2 }), { sp: [2, 0, 0] }), ['kn', 'an', 'to'], (j) => [
  mid2(j, 'kn', 1) - 0.055,
  mid2(j, 'ball', 1) - 0.022,
  mid2(j, 'ball', 2) - PLANK_BALL,
  toesDown(j),
]);
const KNEE_Z = fk(KNEE_PLANK).knL[2];
/** the knee plank with the hips still sitting back, before they press forward into line */
const KNEE_PLANK_BACK: Pose = fit(pose(KNEE_PLANK, sym({ hp: swing(26, -3) }), { sp: [6, 0, 0] }), ['pos.1', 'pos.2', 'rot.1', 'kn', 'an', 'sh.0', 'to'], (j) => [
  toesDown(j),
  mid2(j, 'el', 1) - 0.045,
  mid2(j, 'el', 2),
  mid2(j, 'kn', 1) - 0.055,
  mid2(j, 'kn', 2) - KNEE_Z,
  mid2(j, 'ball', 1) - 0.022,
  mid2(j, 'ball', 2) - PLANK_BALL,
]);
/** forearm support: both elbows pinned on the floor under the shoulders, the palms flat */
const forearmPins = (p: Pose, from: number, to: number): Contact[] => [
  { limb: 'eL', from, to, at: [pt(p, 'elL')[0], 0.04, pt(p, 'elL')[2]] },
  { limb: 'eR', from, to, at: [pt(p, 'elR')[0], 0.04, pt(p, 'elR')[2]] },
  { limb: 'hL', from, to, at: floorHand(p, 'L'), flat: true, turn: -4 },
  { limb: 'hR', from, to, at: floorHand(p, 'R'), flat: true, turn: -4 },
];
const toePins = (from: number, to: number, limb: ('fL' | 'fR')[] = ['fL', 'fR']): Contact => ({ limb, from, to, y: 'floor', on: 'toes' });
/** a ball-of-foot pin at the posed foot of p (for feet that leave the floor and come back) */
export const ballPin = (p: Pose, s: 'L' | 'R', from: number, to: number): Contact => {
  const b = pt(p, `ball${s}`);
  return { limb: `f${s}`, from, to, at: [b[0], 0.022, b[2]], on: 'toes' };
};

/** straight-arm plank: hands under the shoulders, elbows locked, a little push-away through the shoulder blades */
const HIGH_BODY: Pose = pose(STAND, PALMS, sym({ sh: [74, 0, 0], el: 0, pr: 88, wr: [84, 0], hd: 0, sc: [0, 8], hp: swing(0, -3), kn: 0, an: -8, to: 72 }), {
  pos: [0, 0.45, -0.45],
  rot: [0, 74, 0, 0],
  sp: [2, 0, 0],
  ch: [1, 0, 0],
  nk: [-6, 0, 0],
});
/** half the distance between the hands of a straight-arm plank: under the shoulders, whatever the shoulder blades do */
const PLANK_X = 0.165;
/** fit a straight-arm plank: wrists on the floor at z = 0 (arms just at full reach), shoulders over the wrists, balls of the feet down */
const onHandsPlank = (p: Pose, ballZ?: number) =>
  fit(p, ['pos.1', 'pos.2', 'rot.1', 'sh.0', 'sh.1'], (j) => [
    j.wrL[0] - PLANK_X,
    mid2(j, 'wr', 1) - 0.033,
    mid2(j, 'wr', 2),
    ballZ === undefined ? j.shL[2] - j.wrL[2] : mid2(j, 'ball', 2) - ballZ,
    mid2(j, 'ball', 1) - 0.022,
  ]);
export const HIGH_PLANK: Pose = onHandsPlank(HIGH_BODY);
const HIGH_BALL = fk(HIGH_PLANK).ballL[2];
/** hollow plank: tailbone tucked, ribs down, upper back pushed full (protracted) */
const HOLLOW_PLANK: Pose = onHandsPlank(pose(HIGH_BODY, sym({ sc: [2, 20] }), { sp: [9, 0, 0], ch: [6, 0, 0], nk: [2, 0, 0] }), HIGH_BALL);
/** feet wider for a stable base under one-hand work */
const WIDE_PLANK: Pose = onHandsPlank(pose(HIGH_BODY, sym({ hp: swing(0, 9) })));
const WIDE_BALL = fk(WIDE_PLANK).ballL[2];
export const handPinsOf = (p: Pose, from: number, to: number, side: ('L' | 'R')[] = ['L', 'R'], turn = 6): Contact[] =>
  side.map((s) => ({ limb: `h${s}` as const, from, to, at: floorHand(p, s), flat: true, turn }));

/** left hand lifts to tap the right shoulder while the weight shifts a little onto the right hand */
const TAP_L: Pose = fit(
  pose(WIDE_PLANK, { shL: [62, -38, 40], elL: 128, prL: 40, wrL: [12, 0], hdL: 0.35, scL: [0, 2] }, { rot: [0, (WIDE_PLANK.rot ?? REST.rot)[1], -3, 0] }),
  ['pos.0', 'pos.1', 'pos.2', 'shR.0'],
  (j) => [j.wrR[0] - floorHand(WIDE_PLANK, 'R')[0], j.wrR[1] - 0.033, j.wrR[2], mid2(j, 'ball', 2) - WIDE_BALL],
);
const TAP_R: Pose = fit(
  pose(WIDE_PLANK, { shR: [62, -38, 40], elR: 128, prR: 40, wrR: [12, 0], hdR: 0.35, scR: [0, 2] }, { rot: [0, (WIDE_PLANK.rot ?? REST.rot)[1], 3, 0] }),
  ['pos.0', 'pos.1', 'pos.2', 'shL.0'],
  (j) => [j.wrL[0] - floorHand(WIDE_PLANK, 'L')[0], j.wrL[1] - 0.033, j.wrL[2], mid2(j, 'ball', 2) - WIDE_BALL],
);
/** one-arm plank: weight over the left hand, right hand resting on the lower back */
const ONE_ARM_PLANK: Pose = fit(
  pose(WIDE_PLANK, { shR: [28, 150, -20], elR: 100, prR: 60, wrR: [10, 0], hdR: 0.4 }, { rot: [0, (WIDE_PLANK.rot ?? REST.rot)[1], 5, 0], sp: [2, 2, 0], ch: [1, 2, 0] }),
  ['pos.0', 'pos.1', 'pos.2', 'shL.0'],
  (j) => [j.wrL[0] - floorHand(WIDE_PLANK, 'L')[0], j.wrL[1] - 0.033, j.wrL[2], mid2(j, 'ball', 2) - WIDE_BALL],
);

/** side plank on the left forearm: body in one line, top hand on the hip, feet stacked */
const SIDE_BODY: Pose = pose(STAND, legs(0, -10), {
  pos: [0.3, 0.3, 0],
  rot: [0, 0, 72, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [0, 0, 0],
  shL: [72, 90, 0],
  elL: 90,
  prL: -10,
  wrL: [0, 0],
  hdL: 0.55,
  scL: [0, 6],
  shR: [26, 70, 0],
  elR: 88,
  prR: 30,
  wrR: [10, 0],
  hdR: 0.35,
});
/** where a hand rests on the side of the waist (just above the hip joint, on the outside of the body) */
const waist = (j: Joints, s: 'L' | 'R'): V3 => {
  const o = s === 'L' ? 'R' : 'L';
  const lat = scale(sub(j[`hp${s}`], j[`hp${o}`]), 1 / 0.184);
  const up = sub(j.spine, j.pelvis);
  const u = scale(up, 1 / Math.hypot(...up));
  return add(add(j[`hp${s}`], scale(lat, 0.075)), scale(u, 0.13));
};
/** put a hand on the waist: solve the shoulder and elbow so the wrist lands there, elbow pointing out to the side */
const handOnHip = (p: Pose, s: 'L' | 'R'): Pose =>
  fit(pose(p, { [`sh${s}`]: [40, 110, -70], [`el${s}`]: 100, [`pr${s}`]: 40, [`wr${s}`]: [10, 0], [`hd${s}`]: 0.3 }), [`sh${s}.0`, `sh${s}.1`, `sh${s}.2`, `el${s}`], (j) => {
    const w = waist(j, s);
    return [0, 1, 2].map((i) => j[`wr${s}`][i] - w[i]);
  });
const SIDE_PLANK: Pose = handOnHip(
  fit(SIDE_BODY, ['pos.0', 'pos.1', 'pos.2', 'rot.2', 'shL.0'], (j) => [j.elL[0], j.elL[1] - 0.045, j.elL[2], j.shL[0] - j.elL[0], j.anL[1] - 0.05]),
  'R',
);
const SIDE_ANKLE = fk(SIDE_PLANK).anL;
/** hips lowered: down on the floor (rest) or a few centimetres (hip dip) with the elbow and feet in place */
const sideHips = (drop: number | 'floor'): Pose =>
  fit(SIDE_PLANK, ['pos.0', 'pos.1', 'pos.2', 'rot.2', 'shL.0', 'sp.1', 'ch.1'], (j) => [
    j.elL[0],
    j.elL[1] - 0.045,
    j.elL[2],
    j.shL[0] - j.elL[0],
    j.anL[1] - 0.05,
    j.anL[0] - SIDE_ANKLE[0],
    drop === 'floor' ? lowest(j) : j.pelvis[1] - (pelvisOf(SIDE_PLANK)[1] - drop),
  ], drop === 'floor' ? ['torso'] : []);
const SIDE_DOWN = sideHips('floor');
const SIDE_DIP = sideHips(0.12);
const sidePins = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: pt(SIDE_PLANK, 'wrL') },
  { limb: 'fL', from, to, at: SIDE_ANKLE },
];

/**
 * the side plank reached from the forearm plank: the same body turned to lie along the plank's line (head to +z, chest to
 * the right), the left elbow where the plank has it, the feet stacked in the middle behind it
 */
const PL_EL = pt(PLANK, 'elL');
const PLANK_SIDE: Pose = fit(
  pose(SIDE_PLANK, { rot: [6, (SIDE_PLANK.rot ?? REST.rot)[2], 0, -90], pos: [0.1, 0.35, -0.5] }),
  ['pos.0', 'pos.1', 'pos.2', 'rot.0', 'rot.1', 'shL.0'],
  (j) => [j.elL[0] - PL_EL[0], j.elL[1] - 0.045, j.elL[2] - PL_EL[2], j.shL[2] - j.elL[2], j.anL[1] - 0.05, j.anL[0] - 0.03],
);
/** half way round: the right forearm just off the floor, the weight on the left elbow, the feet rolling onto their edges */
const PLANK_TURN: Pose = fit(
  pose(PLANK, {
    rot: [3, 76, 0, -42],
    pos: [0.09, 0.32, -0.45],
    shR: [58, 40, 0],
    elR: 100,
    prR: 60,
    hdR: 0.3,
    anL: -4,
    anR: -4,
    toL: 40,
    toR: 40,
    shL: [80, 40, 0],
    prL: 40,
  }),
  ['pos.0', 'pos.1', 'pos.2', 'rot.0', 'rot.1', 'shL.0', 'shL.1'],
  (j) => [j.elL[0] - PL_EL[0], j.elL[1] - 0.045, j.elL[2] - PL_EL[2], j.shL[2] - j.elL[2], j.shL[0] - j.elL[0] + 0.03, Math.min(j.ballL[1], j.tipL[1]) - 0.02, j.anL[0] - 0.04],
);

/** lowest point of a foot (heel, ball or toe tip) */
const footLow = (j: Joints, s: 'L' | 'R') => Math.min(j[`ball${s}`][1] - 0.022, j[`tip${s}`][1] - 0.012, j[`heel${s}`][1]);
/** mountain climbers: feet hip-width (hip swing kept in the flexion plane so the knee drives straight forward) */
const CLIMB_BASE: Pose = onHandsPlank(pose(HIGH_BODY, sym({ hp: [3, -3, 0] })));
/** one knee drives to the chest, its foot skimming a few centimetres over the floor; the other stays back on its toes */
const climb = (s: 'L' | 'R'): Pose =>
  fit(pose(CLIMB_BASE, { [`hp${s}`]: swing(112, -2), [`kn${s}`]: 118, [`an${s}`]: -24, [`to${s}`]: 10 }), [`kn${s}`], (j) => [footLow(j, s) - 0.05]);
const CLIMB_HANDS = [floorHand(CLIMB_BASE, 'L'), floorHand(CLIMB_BASE, 'R')];
/** the legs passing each other: both feet just clear the floor and the hips lift a little */
const CLIMB_PASS: Pose = fit(
  pose(CLIMB_BASE, sym({ hp: swing(58, -2), kn: 100, an: -30, to: 64 })),
  ['pos.1', 'pos.2', 'rot.1', 'sh.0', 'knL', 'knR'],
  (j) => [
    j.wrL[1] - 0.033,
    j.wrL[2] - CLIMB_HANDS[0][2],
    j.wrR[1] - 0.033,
    j.pelvis[1] - pelvisOf(CLIMB_BASE)[1] - 0.035,
    footLow(j, 'L') - 0.055,
    footLow(j, 'R') - 0.055,
  ],
);

/** reach plank: right arm long in front, left leg long behind; then right elbow to left knee under the body */
const holdLeft = (p: Pose, knee = false) =>
  fit(p, ['pos.1', 'pos.2', 'rot.1', 'shL.0', ...(knee ? ['knL', 'hpL.0'] : [])], (j) => [
    j.elL[1] - 0.045,
    j.elL[2],
    j.ballR[1] - 0.022,
    j.ballR[2] - PLANK_BALL,
    ...(knee ? [footLow(j, 'L') - 0.07, j.knL[1] - 0.13] : []),
  ]);
const REACH_A: Pose = holdLeft(pose(PLANK, { shR: [168, 8, 0], elR: 2, prR: 20, wrR: [0, 0], hdR: 0.2, hpL: swing(-14, -3), knL: 0, anL: -35, toL: 0 }, { pos: [0.025, 0.3, -0.45] }));
const CRUNCH_A: Pose = holdLeft(
  pose(PLANK, { shR: [64, -26, 10], elR: 128, prR: 30, hdR: 0.4, hpL: swing(112, -16), knL: 126, anL: -25, toL: 0 }, { pos: [0.02, 0.34, -0.45], sp: [14, 0, 0], ch: [8, 0, 0], nk: [6, 0, 0] }),
  true,
);
const holdRight = (p: Pose, knee = false) =>
  fit(p, ['pos.1', 'pos.2', 'rot.1', 'shR.0', ...(knee ? ['knR', 'hpR.0'] : [])], (j) => [
    j.elR[1] - 0.045,
    j.elR[2],
    j.ballL[1] - 0.022,
    j.ballL[2] - PLANK_BALL,
    ...(knee ? [footLow(j, 'R') - 0.07, j.knR[1] - 0.13] : []),
  ]);
const REACH_B: Pose = holdRight(pose(PLANK, { shL: [168, 8, 0], elL: 2, prL: 20, wrL: [0, 0], hdL: 0.2, hpR: swing(-14, -3), knR: 0, anR: -35, toR: 0 }, { pos: [-0.025, 0.3, -0.45] }));
const CRUNCH_B: Pose = holdRight(
  pose(PLANK, { shL: [64, -26, 10], elL: 128, prL: 30, hdL: 0.4, hpR: swing(112, -16), knR: 126, anR: -25, toR: 0 }, { pos: [-0.02, 0.34, -0.45], sp: [14, 0, 0], ch: [8, 0, 0], nk: [6, 0, 0] }),
  true,
);

/** rollout from the knees on an ab wheel: knees pinned, the hands' grip on the handles rolls out along the floor */
const ROLL_KNEE: V3 = [0, 0.055, 0];
/** the wheel's radius (its handles' height) and half the handles' width */
const WHEEL_Y = 0.095;
const WHEEL_X = 0.1;
/** the middle of the fist round a handle (where the engine puts the wheel's handle) */
const gripOf = (j: Joints, s: 'L' | 'R'): V3 => add(j[`wr${s}`], scale(sub(j[`kk${s}`], j[`wr${s}`]), 0.068 / 0.095));
/** u = 0 kneeling tall with the shoulders over the wheel, u = 1 rolled out long, the chest a forearm off the floor */
const rollout = (u: number): Pose =>
  fit(
    // the thighs tip forward from upright to 66 degrees, the trunk from 66 degrees to nearly level
    pose(STAND, PALMS, sym({ sh: [90 + 70 * u, 0, 0], el: 2, pr: 88, wr: [8, 0], hd: 1, sc: [0, 10], hp: swing(66 - 48 * u, -3), kn: 90, an: -55, to: 0 }), {
      pos: [0, 0.6, 0.1],
      rot: [0, 66 + 18 * u, 0, 0],
      sp: [10 - 4 * u, 0, 0],
      ch: [4, 0, 0],
      nk: [-4, 0, 0],
    }),
    ['pos.1', 'pos.2', 'kn', 'sh.0', 'sh.1'],
    (j) => [mid2(j, 'kn', 1) - ROLL_KNEE[1], mid2(j, 'kn', 2) - ROLL_KNEE[2], mid2(j, 'an', 1) - 0.06, gripOf(j, 'L')[1] - WHEEL_Y, gripOf(j, 'L')[0] - WHEEL_X],
  );

const ROLL = [0, 0.25, 0.5, 0.75, 1].map(rollout);
/** out and back: the body keys and, for the hands, the same times as waypoints (each pin rests at its ends) */
const ROLL_OUT: [number, Pose][] = [[0.3, ROLL[0]], [0.75, ROLL[1]], [1.2, ROLL[2]], [1.65, ROLL[3]], [2.3, ROLL[4]]];
const ROLL_BACK: [number, Pose][] = [[2.65, ROLL[4]], [3.15, ROLL[3]], [3.65, ROLL[2]], [4.15, ROLL[1]], [4.9, ROLL[0]]];
const ROLL_END = 4.9;
/** each hand pin's path also runs back to where the hands are at the loop point, which its fade across it reads */
const rollPins = (): Contact[] => [
  ...(['L', 'R'] as const).flatMap((s) => [
    { limb: `h${s}` as const, from: 0, to: 2.5, moves: [...ROLL_OUT, [ROLL_END, ROLL[0]] as [number, Pose]].map(([t, p]) => [t, pt(p, `wr${s}`)] as [number, V3]) },
    { limb: `h${s}` as const, from: 2.45, to: ROLL_END, moves: [[0, ROLL[0]] as [number, Pose], ...ROLL_BACK].map(([t, p]) => [t, pt(p, `wr${s}`)] as [number, V3]) },
    { limb: `k${s}` as const, from: 0, to: ROLL_END, at: pt(ROLL[0], `kn${s}`) },
    { limb: `f${s}` as const, from: 0, to: ROLL_END, at: pt(ROLL[0], `an${s}`) },
  ]),
];

/** plank to side plank: each elbow stays on its spot while it carries the body and its forearm swivels round it */
const turnPins = (): Contact[] => {
  const palm = floorHand(PLANK, 'L');
  const across = pt(PLANK_SIDE, 'wrL');
  const elbow: V3 = [PL_EL[0], 0.04, PL_EL[2]];
  const foot = pt(PLANK_SIDE, 'anL');
  return (['L', 'R'] as const).flatMap((s): Contact[] => {
    const on = (v: V3): V3 => (s === 'L' ? v : [-v[0], v[1], v[2]]);
    // the left side carries the first turn (to 2.8 s and back from 4.4 s), the right side the second one 5.2 s later
    const t = s === 'L' ? 0 : 5.2;
    const elbows: [number, number][] = s === 'L' ? [[0, 6.65], [10.95, 11]] : [[0, 1.45], [5.75, 11]];
    return [
      ...elbows.map(([from, to]): Contact => ({ limb: `e${s}`, from, to, at: on(elbow) })),
      ...([[0, 1.45], [5.75, 6.65], [10.95, 11]] as const).flatMap(([from, to]): Contact[] => [
        { limb: `h${s}`, from, to, at: on(palm), flat: true, turn: -4 },
        ballPin(PLANK, s, from, to),
      ]),
      { limb: `h${s}`, from: 2.8 + t, to: 4.4 + t, at: on(across) },
      { limb: `f${s}`, from: 2.8 + t, to: 4.4 + t, at: on(foot) },
    ];
  });
};

const PLANKS: Motion[] = [
  {
    // up from the knees into the plank, a long hold, back down
    id: 'plank',
    name: 'Forearm plank',
    view: 74,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, KNEE_PLANK, { hold: 0.4 }), key(1.3, PLANK, { hold: 1.6 }), key(3.3, PLANK_SET, { hold: 1.0 }), key(5.4, KNEE_PLANK)],
    contacts: [...forearmPins(PLANK, 0, 5.4), toePins(0, 5.4)],
  },
  {
    id: 'knee-plank',
    name: 'Knee forearm plank',
    view: 74,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, KNEE_PLANK_BACK, { hold: 0.4 }), key(1.2, KNEE_PLANK, { hold: 2.6 }), key(4.6, KNEE_PLANK_BACK)],
    contacts: [...forearmPins(PLANK, 0, 4.6), toePins(0, 4.6)],
  },
  {
    // from a flat plank the pelvis tucks, the ribs pull down and the upper back pushes full
    id: 'hollow-plank',
    name: 'Hollow plank',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, HIGH_PLANK, { hold: 0.4 }), key(1.2, HOLLOW_PLANK, { hold: 2.8 }), key(4.8, HIGH_PLANK)],
    contacts: [...handPinsOf(HIGH_PLANK, 0, 4.8), toePins(0, 4.8)],
  },
  {
    id: 'high-plank',
    name: 'Straight-arm plank',
    view: 66,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, HIGH_PLANK, { hold: 1.6 }), key(2.4, onHandsPlank(pose(HIGH_BODY, { sp: [3.5, 0, 0], nk: [-3, 0, 0] }), HIGH_BALL), { hold: 1.0 }), key(4.2, HIGH_PLANK)],
    contacts: [...handPinsOf(HIGH_PLANK, 0, 4.2), toePins(0, 4.2)],
  },
  {
    id: 'plank-shoulder-taps',
    name: 'Plank shoulder taps',
    view: 30,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, WIDE_PLANK, { hold: 0.2 }),
      key(0.75, TAP_L, { hold: 0.15 }),
      key(1.5, WIDE_PLANK, { hold: 0.2 }),
      key(2.45, TAP_R, { hold: 0.15 }),
      key(3.2, WIDE_PLANK),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 0.32, at: floorHand(WIDE_PLANK, 'L'), flat: true, turn: 6 },
      { limb: 'hL', from: 1.38, to: 3.2, at: floorHand(WIDE_PLANK, 'L'), flat: true, turn: 6 },
      { limb: 'hR', from: 0, to: 2.02, at: floorHand(WIDE_PLANK, 'R'), flat: true, turn: 6 },
      { limb: 'hR', from: 3.08, to: 3.2, at: floorHand(WIDE_PLANK, 'R'), flat: true, turn: 6 },
      toePins(0, 3.2),
    ],
  },
  {
    id: 'one-arm-plank',
    name: 'One-arm plank',
    view: 30,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, WIDE_PLANK, { hold: 0.3 }), key(1.2, ONE_ARM_PLANK, { hold: 2.6 }), key(4.8, WIDE_PLANK)],
    contacts: [
      ...handPinsOf(WIDE_PLANK, 0, 4.8, ['L']),
      { limb: 'hR', from: 0, to: 0.6, at: floorHand(WIDE_PLANK, 'R'), flat: true, turn: 6 },
      { limb: 'hR', from: 4.5, to: 4.8, at: floorHand(WIDE_PLANK, 'R'), flat: true, turn: 6 },
      toePins(0, 4.8),
    ],
  },
  {
    id: 'side-plank',
    name: 'Side plank',
    view: 12,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, SIDE_DOWN, { hold: 0.4 }), key(1.3, SIDE_PLANK, { hold: 2.8 }), key(5.1, SIDE_DOWN)],
    contacts: sidePins(0, 5.1),
  },
  {
    // both holds of the skill: the forearm plank, then a turn onto one forearm into the side plank, back, and to the other side
    id: 'plank-to-side-plank',
    name: 'Plank to side plank',
    view: -52,
    tilt: 10,
    loop: 'cycle',
    speed: 0.7,
    still: 0,
    keys: [
      key(0, PLANK, { hold: 1.4 }),
      key(2.1, PLANK_TURN),
      key(2.8, PLANK_SIDE, { hold: 1.6 }),
      key(5.1, PLANK_TURN),
      key(5.8, PLANK, { hold: 0.8 }),
      key(7.3, mirror(PLANK_TURN)),
      key(8.0, mirror(PLANK_SIDE), { hold: 1.6 }),
      key(10.3, mirror(PLANK_TURN)),
      key(11.0, PLANK),
    ],
    contacts: turnPins(),
  },
  {
    id: 'side-plank-dips',
    name: 'Side plank hip dips',
    view: 12,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, SIDE_PLANK, { hold: 0.3 }), key(1.1, SIDE_DIP, { hold: 0.15 }), key(2.1, SIDE_PLANK, { hold: 0.3 }), key(3.2, SIDE_DIP, { hold: 0.15 }), key(4.2, SIDE_PLANK)],
    contacts: sidePins(0, 4.2),
  },
  {
    id: 'mountain-climbers',
    name: 'Mountain climbers',
    view: 64,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => key(i * 0.3, i % 2 ? CLIMB_PASS : climb(i % 4 ? 'R' : 'L'))),
    contacts: [
      ...handPinsOf(CLIMB_BASE, 0, 2.4),
      ballPin(CLIMB_BASE, 'R', 0, 0.1),
      ballPin(CLIMB_BASE, 'L', 0.5, 0.7),
      ballPin(CLIMB_BASE, 'R', 1.1, 1.3),
      ballPin(CLIMB_BASE, 'L', 1.7, 1.9),
      ballPin(CLIMB_BASE, 'R', 2.3, 2.4),
    ],
  },
  {
    id: 'plank-reach',
    name: 'Reach plank with elbow-to-knee',
    view: 60,
    tilt: 12,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, PLANK, { hold: 0.2 }),
      key(0.9, REACH_A, { hold: 0.2 }),
      key(1.9, CRUNCH_A, { hold: 0.15 }),
      key(2.9, REACH_A, { hold: 0.15 }),
      key(3.8, PLANK, { hold: 0.2 }),
      key(4.7, REACH_B, { hold: 0.2 }),
      key(5.7, CRUNCH_B, { hold: 0.15 }),
      key(6.7, REACH_B, { hold: 0.15 }),
      key(7.6, PLANK),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 4.1, at: floorHand(PLANK, 'L'), flat: true, turn: -4 },
      { limb: 'hL', from: 7.52, to: 7.6, at: floorHand(PLANK, 'L'), flat: true, turn: -4 },
      { limb: 'hR', from: 0, to: 0.25, at: floorHand(PLANK, 'R'), flat: true, turn: -4 },
      { limb: 'hR', from: 3.72, to: 7.6, at: floorHand(PLANK, 'R'), flat: true, turn: -4 },
      ballPin(PLANK, 'L', 0, 0.25),
      ballPin(PLANK, 'L', 3.72, 7.6),
      ballPin(PLANK, 'R', 0, 4.1),
      ballPin(PLANK, 'R', 7.52, 7.6),
    ],
  },
  {
    id: 'ab-wheel',
    name: 'Rollout from the knees',
    view: 72,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'wheel' }],
    keys: [key(0, ROLL[0], { hold: 0.3 }), ...ROLL_OUT.slice(1).map(([t, p]) => key(t, p)), ...ROLL_BACK.slice(1).map(([t, p]) => key(t, p))],
    contacts: rollPins(),
  },
];

// ---------------------------------------------------------------- handstands: wall work, shapes, one arm

/** legs together written in the abduction plane, so opening a straddle from here is pure abduction */
const SHUT: Pose = sym({ hp: [-4, 90, 0], kn: 0, an: -42, to: 0 });
/** straddle legs, `open` degrees each side (with `flex`, the hips also pike, as in a press) */
const straddle = (open: number, flex = 0): Pose => sym({ hp: flex ? swing(flex, open) : [open, 90, 0], kn: 0, an: -42, to: 0 });
/** split legs: left forward toward the chest side (hip flexion), right back */
export const splitLegs = (front: number, back: number): Pose => ({
  hpL: swing(front, -3),
  hpR: swing(-back, -3),
  knL: 0,
  knR: 0,
  anL: -42,
  anR: -42,
  toL: 0,
  toR: 0,
});
export const HS_B: Pose = pose(HS_BODY, SHUT);
const WR_Y = 0.033;
type Res = (j: Joints) => number[];
const none: Res = () => [];
/** bend each foot's toes up so they lie level under the ball of the foot, as the engine's toe pins do (within what toes can do) */
export const levelFeet = (p: Pose): Pose => {
  let q = p;
  for (const s of ['L', 'R'] as const) {
    const k = s === 'L' ? 'toL' : 'toR';
    const x = solve((v) => {
      const j = fk({ ...q, [k]: v }, []);
      return j[`tip${s}`][1] - j[`ball${s}`][1] + 0.01;
    }, 40, 42);
    q = { ...q, [k]: Math.min(Math.max(x, -50), 110) };
  }
  return q;
};
/** fit an inverted pose: wrists on the floor at z (arms just at full reach), then more unknowns and residuals */
export const onFloor = (p: Pose, vars: string[], res: Res, z = 0): Pose =>
  fit(p, ['pos.1', 'pos.2', ...vars], (j) => [mid2(j, 'wr', 1) - WR_Y, mid2(j, 'wr', 2) - z, ...res(j)]);
/** balanced on both hands: centre of mass `ahead` metres toward the fingers (+z) of the hands */
const stack = (p: Pose, ahead = PALM, vars: string[] = [], res: Res = none): Pose =>
  onFloor(p, ['rot.1', ...vars], (j) => [comOf(j)[2] - mid2(j, 'wr', 2) - ahead, ...res(j)]);

/** chest-to-wall: the wall stands on the chest side, a hand length beyond the fingertips */
const WALL_C = -0.27;
const toeZ = (j: Joints) => Math.min(j.tipL[2], j.tipR[2]) - 0.012;
/** lean the inverted body until the toes rest on the chest-side wall (gap > 0 holds them just off it) */
const toWall = (p: Pose, gap = 0, vars: string[] = [], res: Res = none): Pose =>
  onFloor(p, ['rot.1', ...vars], (j) => [toeZ(j) - (WALL_C + gap), ...res(j)]);

/** solve one arm so its wrist reaches a point that moves with the body */
const handTo = (p: Pose, s: 'L' | 'R', target: (j: Joints) => V3, seed: Pose = {}): Pose =>
  fit(pose(p, seed), [`sh${s}.0`, `sh${s}.1`, `el${s}`], (j) => {
    const w = target(j);
    return [0, 1, 2].map((i) => j[`wr${s}`][i] - w[i]);
  });
const other = (s: 'L' | 'R'): 'L' | 'R' => (s === 'L' ? 'R' : 'L');
/** solve arm s so its wrist lands on `wrist`, the elbow swung toward the direction `pole` (it bends as much as the reach needs) */
export const armTo = (p: Pose, s: 'L' | 'R', wrist: V3, pole: V3): Pose => {
  const A = 0.29;
  const B = 0.255;
  const S = fk(p)[`sh${s}`];
  const d = sub(wrist, S);
  const len = Math.hypot(...d);
  const u = scale(d, 1 / len);
  const along = Math.min((A * A - B * B + len * len) / (2 * len), A);
  const out = Math.sqrt(Math.max(A * A - along * along, 0));
  const side = sub(pole, scale(u, pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2]));
  const elbow = add(add(S, scale(u, along)), scale(side, out / Math.hypot(...side)));
  const q = fit(p, [`sh${s}.0`, `sh${s}.1`], (j) => [0, 1, 2].map((i) => j[`el${s}`][i] - elbow[i]));
  return fit(q, [`sh${s}.2`, `el${s}`], (j) => [0, 1, 2].map((i) => j[`wr${s}`][i] - wrist[i]));
};
/** point hand s along the direction d with its wrist (flexion and deviation), the forearm turn kept */
export const aimHand = (p: Pose, s: 'L' | 'R', d: V3): Pose => {
  const u = scale(d, 1 / Math.hypot(...d));
  return fit(p, [`wr${s}.0`, `wr${s}.1`], (j) => {
    const h = sub(j[`kk${s}`], j[`wr${s}`]);
    const n = Math.hypot(...h);
    return [0, 1, 2].map((i) => h[i] / n - u[i]);
  });
};
/** both arms onto their hand spots, the elbows swung toward pole (mirrored for the right arm) */
const armsTo = (p: Pose, hands: V3[], pole: V3): Pose => armTo(armTo(p, 'L', hands[0], pole), 'R', hands[1], [-pole[0], pole[1], pole[2]]);

/** keep both wrists where they are in `base` while the body shifts (straight arms swing about the hands) */
const keepHands = (base: Pose): Res => {
  const l = pt(base, 'wrL');
  const r = pt(base, 'wrR');
  return (j) => [0, 1, 2].flatMap((i) => [j.wrL[i] - l[i], j.wrR[i] - r[i]]);
};
const ARM_VARS = ['shL.0', 'shL.1', 'shR.0', 'shR.1'];
/** shift the weight sideways toward hand s: the centre of mass moves `frac` of the way over that hand */
const shiftTo = (base: Pose, s: 'L' | 'R', frac: number, ahead = 0.035): Pose => {
  const hand = pt(base, `wr${s}`);
  const keep = keepHands(base);
  return fit(base, ['pos.0', 'pos.1', 'pos.2', 'rot.1', 'rot.2', ...ARM_VARS], (j) => [...keep(j), comOf(j)[0] - frac * hand[0], comOf(j)[2] - hand[2] - ahead]);
};
/** balanced over the single hand s; the free arm is posed by `free` */
const oneArm = (base: Pose, s: 'L' | 'R', free: Pose, ahead = 0.03): Pose => {
  const hand = pt(base, `wr${s}`);
  return fit(pose(base, free), ['pos.0', 'pos.1', 'pos.2', 'rot.1', 'rot.2', `sh${s}.0`, `sh${s}.1`], (j) => [
    ...[0, 1, 2].map((i) => j[`wr${s}`][i] - hand[i]),
    comOf(j)[0] - hand[0],
    comOf(j)[2] - hand[2] - ahead,
  ]);
};

// chest-to-wall
const CW: Pose = toWall(pose(HS_B, { sp: [2, 0, 0] }));
const CW_SET: Pose = toWall(pose(HS_B, { sp: [3.2, 0, 0], ch: [0.8, 0, 0], nk: [-12, 0, 0] }), 0.004);
/** the arms swing about their hands as the shoulder blades move: the palms and the shoulders stay where they are, only the trunk travels */
const SHRUG_VARS = ['sh.0', 'sh.1', 'sh.2', 'wr.0'];
const shrugged: Res = (j) => {
  const c = fk(CW);
  return [j.wrL[0] - c.wrL[0], mid2(j, 'sh', 2) - c.shL[2], j.kkL[0] - c.kkL[0], j.kkL[1] - c.kkL[1]];
};
/** shoulders let down (not shrugged) on locked arms: the body sinks between the arms */
const CW_SUNK: Pose = toWall(pose(HS_B, sym({ sc: [-10, 0] }), { sp: [2, 0, 0], nk: [-10, 0, 0] }), 0, SHRUG_VARS, shrugged);
/** and pushed as tall as they go, shoulders to the ears */
const CW_TALL: Pose = toWall(pose(HS_B, sym({ sc: [26, 2] }), { sp: [2, 0, 0] }), 0, SHRUG_VARS, shrugged);
/** weight on the fingers: the toes float a hand's width off the wall, the body balanced for a moment */
const CW_OFF: Pose = toWall(pose(HS_B, { sp: [2.5, 0, 0] }), 0.12);
const wallPins = (from: number, to: number, p: Pose = CW): Contact[] => handPinsOf(p, from, to, ['L', 'R'], 4);
/** shoulder taps need room between the chest and the wall for the crossing arm: the hands stand farther from it */
const WALL_T = -0.4;
const CW_T: Pose = onFloor(pose(HS_B, { sp: [2, 0, 0] }), ['rot.1'], (j) => [toeZ(j) - WALL_T]);
const CW_T_HANDS = [floorHand(CW_T, 'L'), floorHand(CW_T, 'R')] as const;
/**
 * chest-to-wall shoulder tap, weight onto hand s: the other hand peels off the floor, crosses in front of the face
 * (the elbow out toward the wall) and taps the top of the supporting shoulder
 */
const cwTap = (s: 'L' | 'R') => {
  const o = other(s);
  const sign = o === 'L' ? 1 : -1;
  const keep = pt(CW_T, `wr${s}`);
  const floor = pt(CW_T, `wr${o}`);
  const body = fit(
    pose(CW_T, { [`sh${o}`]: [140, 104, -60], [`el${o}`]: 14, [`pr${o}`]: -60, [`wr${o}`]: [80, 0], [`hd${o}`]: 0.3 }),
    ['pos.0', 'pos.1', 'pos.2', 'rot.1', 'rot.2', `sh${s}.0`, `sh${s}.1`],
    (j) => [...[0, 1, 2].map((i) => j[`wr${s}`][i] - keep[i]), toeZ(j) - WALL_T, comOf(j)[0] - 0.75 * keep[0]],
  );
  const lift = aimHand(handTo(body, o, () => [floor[0], floor[1] + 0.07, floor[2]]), o, [0, -0.2, 1]);
  const cross = armTo(pose(lift, { [`wr${o}`]: [40, 0], [`hd${o}`]: 0.35 }), o, [0, 0.33, -0.25], [0.6 * sign, -0.4, -0.7]);
  const tap = armTo(pose(cross, { [`wr${o}`]: [20, 0], [`hd${o}`]: 0.4 }), o, add(fk(body)[`sh${s}`], [0.03 * sign, -0.05, -0.05]), [0.1 * sign, -0.6, -1]);
  return { lift, cross, tap };
};
const CW_TAP_L = cwTap('R'); // left hand taps, weight on the right
const CW_TAP_R = cwTap('L');

// freestanding shapes
const SPLIT_HS: Pose = stack(pose(HS_B, splitLegs(98, 12), { sp: [6, 0, 0] }), 0.045);
const SPLIT_HS_2: Pose = stack(pose(HS_B, splitLegs(102, 9), { sp: [5, 0, 0] }), 0.03);
const SPLIT_HALF: Pose = stack(pose(HS_B, splitLegs(46, 10), { sp: [4.5, 0, 0] }), 0.04);
const SPLIT_SHUT: Pose = stack(pose(HS_B, splitLegs(2, 2), { sp: [3, 0, 0] }), 0.04);
const SPLIT_SHUT_SET: Pose = stack(pose(HS_B, splitLegs(2, 2), { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), 0.05);
export const STRADDLE_HS: Pose = stack(pose(HS_B, straddle(48), { sp: [5, 0, 0] }), 0.04);
const STRADDLE_SET: Pose = stack(pose(HS_B, straddle(52), { sp: [4, 0, 0], ch: [1, 0, 0] }), 0.025);
export const SHIFT_L = shiftTo(STRADDLE_HS, 'L', 0.7);
const SHIFT_R = shiftTo(STRADDLE_HS, 'R', 0.7);
/** the body with hand s only just peeled off the floor (the first part of its path): the palm still flat-ish, the forearm as it was on the floor */
export const peel = (p: Pose, s: 'L' | 'R', from: V3, up = 0.07, out = 0): Pose =>
  aimHand(handTo(pose(p, { [`sh${s}`]: [140, 104, -60], [`el${s}`]: 14, [`pr${s}`]: -60 }), s, () => [from[0] + out, from[1] + up, from[2]], { [`wr${s}`]: [80, 0], [`hd${s}`]: 0.2 }), s, [0, -0.2, 1]);
/** free arm out to the side, a little below horizontal, fingers relaxed */
const freeArm = (s: 'L' | 'R'): Pose => ({ [`sh${s}`]: [118, 92, -50], [`el${s}`]: 8, [`pr${s}`]: -40, [`wr${s}`]: [30, 0], [`hd${s}`]: 0.35, [`sc${s}`]: [14, 0] });
/**
 * offset handstand: the weight mostly over the left hand (a fraction `frac` of the way from the middle to it), the
 * body balanced over it in z
 */
export const offsetBody = (frac: number, ahead = 0.035, legs = 52): Pose => {
  const hand = pt(STRADDLE_HS, 'wrL');
  return fit(pose(STRADDLE_HS, straddle(legs), freeArm('R')), ['pos.0', 'pos.1', 'pos.2', 'rot.1', 'rot.2', 'shL.0', 'shL.1'], (j) => [
    ...[0, 1, 2].map((i) => j.wrL[i] - hand[i]),
    comOf(j)[0] - frac * hand[0],
    comOf(j)[2] - hand[2] - ahead,
  ]);
};
/**
 * the helper (right) hand out to the side on its fingertips, palm lifted: the arm almost straight, its wrist `y` above
 * the floor at `out` metres beside the shoulder, the fingers pointing down and out
 */
export const HELP_DIR: V3 = [-0.75, -0.65, -0.1];
export const helperOn = (p: Pose, y = 0.08, reach = 0.54): Pose => {
  const S = fk(p).shR;
  const dz = -0.03;
  const out = Math.sqrt(Math.max(reach * reach - (S[1] - y) ** 2 - dz * dz, 0.0001));
  const w: V3 = [S[0] - out, y, S[2] + dz];
  return aimHand(armTo(pose(p, { prR: 80, wrR: [18, 0], hdR: 0.55 }), 'R', w, [0, 1, -0.3]), 'R', HELP_DIR);
};
export const tipOf = (p: Pose, s: 'L' | 'R'): V3 => {
  const j = fk(p);
  const d = sub(j[`kk${s}`], j[`wr${s}`]);
  return [j[`kk${s}`][0] + d[0] * 0.8, 0.006, j[`kk${s}`][2] + d[2] * 0.8];
};
/** three fingers down: the helper takes a little weight */
export const OFFSET: Pose = helperOn(offsetBody(0.72));
export const HELP_TIP: V3 = tipOf(OFFSET, 'R');
/** finger tap: the helper lifts a few centimetres straight up off its spot while the body stays over the working hand */
const OFFSET_TAP: Pose = aimHand(armTo(pose(offsetBody(0.98, 0.03), { shR: OFFSET.shR, elR: OFFSET.elR, prR: 80, wrR: OFFSET.wrR, hdR: 0.55 }), 'R', add(pt(OFFSET, 'wrR'), [0.02, 0.045, 0]), [0, 1, -0.3]), 'R', HELP_DIR);
const OAH: Pose = oneArm(pose(STRADDLE_HS, straddle(54), { sp: [4, 0, 0] }), 'L', freeArm('R'), 0.03);
const OAH_PEEL: Pose = peel(oneArm(pose(STRADDLE_HS, straddle(53), { sp: [4, 0, 0] }), 'L', freeArm('R'), 0.03), 'R', pt(STRADDLE_HS, 'wrR'), 0.07, -0.03);
const OAH_SET: Pose = oneArm(pose(STRADDLE_HS, straddle(56), { sp: [4.8, 0, 0], ch: [0.6, 0, 0] }), 'L', freeArm('R'), 0.02);

const HANDSTANDS: Motion[] = [
  {
    // a calm chest-to-wall hold: one long line, a slow breath and small corrections through the fingers
    id: 'wall-handstand',
    name: 'Chest-to-wall handstand',
    view: 82,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_C }],
    keys: [key(0, CW, { hold: 1.2 }), key(2.4, CW_SET, { hold: 0.8 }), key(4.2, CW)],
    contacts: wallPins(0, 4.2),
  },
  {
    id: 'wall-shrugs',
    name: 'Chest-to-wall shrugs',
    view: 56,
    tilt: 6,
    // the shoulders are the exercise: from the floor to the hips
    frame: { min: [-0.42, 0, -0.3], max: [0.42, 1.3, 0.3] },
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_C }],
    keys: [key(0, CW_TALL, { hold: 0.4 }), key(1.3, CW_SUNK, { hold: 0.3 }), key(2.5, CW_TALL)],
    contacts: wallPins(0, 2.5),
  },
  {
    id: 'wall-toe-taps',
    name: 'Chest-to-wall toe taps',
    view: 88,
    tilt: 4,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_C }],
    keys: [key(0, CW, { hold: 0.5 }), key(1.2, CW_OFF, { hold: 0.8 }), key(2.8, CW, { hold: 0.3 }), key(3.9, CW_OFF, { hold: 0.8 }), key(5.5, CW)],
    contacts: wallPins(0, 5.5),
  },
  {
    id: 'wall-shoulder-taps',
    name: 'Chest-to-wall shoulder taps',
    view: 50,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_T }],
    keys: [
      key(0, CW_T, { hold: 0.3 }),
      key(0.75, CW_TAP_L.lift),
      key(0.98, CW_TAP_L.cross),
      key(1.2, CW_TAP_L.tap, { hold: 0.3 }),
      key(1.68, CW_TAP_L.cross),
      key(1.85, CW_TAP_L.lift),
      key(2.4, CW_T, { hold: 0.3 }),
      key(3.15, CW_TAP_R.lift),
      key(3.38, CW_TAP_R.cross),
      key(3.6, CW_TAP_R.tap, { hold: 0.3 }),
      key(4.08, CW_TAP_R.cross),
      key(4.25, CW_TAP_R.lift),
      key(4.8, CW_T),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 0.62, at: CW_T_HANDS[0], flat: true, turn: 4 },
      { limb: 'hL', from: 2.02, to: 4.8, at: CW_T_HANDS[0], flat: true, turn: 4 },
      { limb: 'hR', from: 0, to: 3.02, at: CW_T_HANDS[1], flat: true, turn: 4 },
      { limb: 'hR', from: 4.42, to: 4.8, at: CW_T_HANDS[1], flat: true, turn: 4 },
    ],
  },
  {
    // split-leg balance: the front leg low toward the floor as a safety, small fingertip corrections
    id: 'handstand-split',
    name: 'Split-leg handstand balance',
    view: 88,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, SPLIT_HS, { hold: 0.8 }), key(1.9, SPLIT_HS_2, { hold: 0.5 }), key(3.4, SPLIT_HS)],
    contacts: handPinsOf(SPLIT_HS, 0, 3.4, ['L', 'R'], 4),
  },
  {
    // from the split the low leg rises to meet the other over the hips, a long still line, and the split again
    id: 'split-to-handstand',
    name: 'Split to legs-together handstand',
    view: 88,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    keys: [
      key(0, SPLIT_HS, { hold: 0.7 }),
      key(1.5, SPLIT_HALF),
      key(2.3, SPLIT_SHUT, { hold: 1.0 }),
      key(4.0, SPLIT_SHUT_SET, { hold: 0.8 }),
      key(5.4, SPLIT_SHUT, { hold: 0.2 }),
      key(6.5, SPLIT_HALF),
      key(7.3, SPLIT_HS),
    ],
    contacts: handPinsOf(SPLIT_HS, 0, 7.3, ['L', 'R'], 4),
  },
  {
    // legs open slowly into a wide straddle, the hips settle toward the back to balance, and close again
    id: 'straddle-handstand',
    name: 'Straddle handstand',
    view: 20,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, HS, { hold: 0.6 }), key(2.0, STRADDLE_HS, { hold: 0.8 }), key(3.6, STRADDLE_SET, { hold: 0.6 }), key(5.2, STRADDLE_HS, { hold: 0.2 }), key(6.6, HS)],
    contacts: handPins(0, 6.6),
  },
  {
    id: 'straddle-weight-shifts',
    name: 'Straddle handstand weight shifts',
    view: 4,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, STRADDLE_HS, { hold: 0.3 }), key(1.3, SHIFT_L, { hold: 0.5 }), key(2.8, STRADDLE_HS, { hold: 0.3 }), key(4.1, SHIFT_R, { hold: 0.5 }), key(5.6, STRADDLE_HS)],
    contacts: handPinsOf(STRADDLE_HS, 0, 5.6, ['L', 'R'], 4),
  },
  {
    // most of the weight over the left hand, the right on its fingertips out to the side; it lifts briefly and sets back down
    id: 'offset-handstand',
    name: 'Offset handstand with finger taps',
    view: 4,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, OFFSET, { hold: 0.8 }), key(1.4, OFFSET_TAP, { hold: 0.25 }), key(2.1, OFFSET, { hold: 0.8 }), key(3.5, OFFSET)],
    contacts: [
      { limb: 'hL', from: 0, to: 3.5, at: floorHand(OFFSET, 'L'), flat: true, turn: 4 },
      { limb: 'hR', from: 0, to: 0.95, at: HELP_TIP, on: 'fingers' },
      { limb: 'hR', from: 2.2, to: 3.5, at: HELP_TIP, on: 'fingers' },
    ],
  },
  {
    // from a straddle handstand, shift over the left hand, float the right hand out to the side, hold, and return
    id: 'one-arm-handstand',
    name: 'Straddle one-arm handstand',
    view: 4,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [
      key(0, STRADDLE_HS, { hold: 0.4 }),
      key(1.4, SHIFT_L, { hold: 0.3 }),
      key(2.2, OAH_PEEL),
      key(2.9, OAH, { hold: 0.9 }),
      key(4.6, OAH_SET, { hold: 0.8 }),
      key(6.2, OAH, { hold: 0.2 }),
      key(7.0, OAH_PEEL),
      key(7.6, SHIFT_L, { hold: 0.2 }),
      key(8.8, STRADDLE_HS),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 8.8, at: floorHand(STRADDLE_HS, 'L'), flat: true, turn: 4 },
      { limb: 'hR', from: 0, to: 1.95, at: floorHand(STRADDLE_HS, 'R'), flat: true, turn: 4 },
      { limb: 'hR', from: 7.6, to: 8.8, at: floorHand(STRADDLE_HS, 'R'), flat: true, turn: 4 },
    ],
  },
];

// ---------------------------------------------------------------- kick-ups (freestanding and to the wall)

/** where the front (left) foot stands for a kick-up */
export const KICK_FRONT: V3 = [0.045, 0.08, -0.78];
/** wrist height of a flat hand: the kick-up poses keep their palms posed roughly flat (the pins lay them down exactly) */
const KK_Y = pt(HS, 'kkL')[1];
const palmsDown = (vars: string[], res: Res): [string[], Res] => [[...vars, 'wr.0'], (j) => [...res(j), mid2(j, 'kk', 1) - KK_Y]];
const wristPins = (p: Pose, from: number, to: number): Contact[] => (['L', 'R'] as const).map((s) => ({ limb: `h${s}` as const, from, to, at: floorHand(p, s) }));
/** both palms flat on the floor under the posed wrists, fingers a touch outward (toward the back side when inverted) */
export const flatHands = (p: Pose, from: number, to: number, turn = 4): Contact[] => handPinsOf(p, from, to, ['L', 'R'], turn);
/** straight arm length, shoulder joint to wrist */
const ARM = 0.545;
/** point straight arms at a spot (hands reaching for the floor): solve each arm's elevation and plane from a seed */
const aimArms = (p: Pose, spot: V3, seed: V3 = [100, 12, -60]): Pose => {
  let q = pose(p, sym({ sh: seed, el: 0 }));
  for (const s of ['L', 'R'] as const) {
    const at: V3 = [s === 'L' ? spot[0] : -spot[0], spot[1], spot[2]];
    q = fit(q, [`sh${s}.0`, `sh${s}.1`], (j) => {
      const d = sub(at, j[`sh${s}`]);
      const w = add(j[`sh${s}`], scale(d, ARM / Math.hypot(...d)));
      return [0, 1, 2].map((i) => j[`wr${s}`][i] - w[i]);
    });
  }
  return q;
};
/** arms overhead, shoulder-width, elbow pits forward: the handstand arms, ready to reach down */
const ARMS_UP: Pose = sym({ sh: [146, 107, -60], el: 0, pr: 30, wr: [20, 0], hd: 0.15, sc: [18, 2] });
const kickLegs = (front: number, frontKnee: number, back: number, frontAnkle = 0): Pose => ({
  hpL: swing(front, -3),
  knL: frontKnee,
  hpR: swing(-back, -3),
  knR: 0,
  anL: frontAnkle,
  anR: -30,
  toL: 0,
  toR: 0,
});
/** fit a kick-up pose by the front foot (left ankle on its spot), plus more unknowns and residuals */
const byFrontFoot = (p: Pose, vars: string[] = [], res: Res = none): Pose =>
  fit(p, ['pos.1', 'pos.2', 'anL', ...vars], (j) => [j.anL[1] - KICK_FRONT[1], j.anL[2] - KICK_FRONT[2], j.ballL[1] - 0.017, ...res(j)]);
/** lunge with the arms overhead: weight on the front foot, the back foot on its toes */
export const KICK_A: Pose = byFrontFoot(pose(STAND, ARMS_UP, kickLegs(26, 22, 14), { rot: [0, 6, 0, 0], sp: [2, 0, 0], ch: [2, 0, 0], nk: [-4, 0, 0], toR: 40 }), ['hpR.0', 'toR'], (j) => [
  j.ballR[1] - 0.022,
  j.tipR[1] - 0.013,
]);
const KICK_BALL_R = pt(KICK_A, 'ballR');
/**
 * the lever: trunk and back leg tip forward together while the hips stay over the bending front leg; the straight
 * arms reach forward and down at the hand spots, the hands half a metre above them
 */
export const KICK_B: Pose = aimArms(
  byFrontFoot(pose(STAND, ARMS_UP, kickLegs(84, 52, 10), { rot: [0, 74, 0, 0], sp: [2, 0, 0], ch: [1, 0, 0], nk: [-12, 0, 0] }), ['hpL.0'], (j) => [j.pelvis[2] + 0.85]),
  [0.19, WR_Y, 0],
);
/** hands down at z = 0, the front knee bent to push, the back leg swinging up */
export const KICK_C: Pose = byFrontFoot(
  pose(HS_B, kickLegs(118, 68, 46), { rot: [0, 128, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0] }),
  ...palmsDown(['rot.1', 'hpL.0'], (j) => [mid2(j, 'wr', 1) - WR_Y, mid2(j, 'wr', 2)]),
);
/** the push: the front leg straightens and leaves the floor while the back leg rises toward vertical */
export const KICK_D: Pose = onFloor(pose(HS_B, kickLegs(84, 24, 82, 12), { rot: [0, 160, 0, 0], sp: [3, 0, 0], nk: [-14, 0, 0] }), ...palmsDown([], none));
/** between the two: the hips rising over the hands with the arms locked */
export const KICK_CD: Pose = onFloor(
  pose(HS_B, kickLegs(104, 46, 64, 8), { rot: [0, 145, 0, 0], sp: [2.5, 0, 0], nk: [-14, 0, 0] }),
  ...palmsDown(['rot.1', 'hpL.0'], (j) => [j.anL[1] - KICK_FRONT[1] - 0.05, j.anL[2] - KICK_FRONT[2] - 0.04]),
);
export const KICK_DE: Pose = onFloor(pose(HS_B, kickLegs(68, 10, 76, -20), { rot: [0, 170, 0, 0], sp: [3.5, 0, 0], nk: [-14, 0, 0] }), ...palmsDown([], none));
/** nearly up: legs split over the hands, the hips arriving above the shoulders */
export const KICK_E: Pose = stack(pose(HS_B, splitLegs(48, 34), { sp: [4, 0, 0] }), -0.03);
const kickPins = (t: { c: number; d: number; up: number; down: number; c2: number; a2: number; end: number }): Contact[] => [
  { limb: 'fL', from: 0, to: t.c + 0.08, at: KICK_FRONT, flat: true },
  { limb: 'fL', from: t.c2 - 0.18, to: t.end, at: KICK_FRONT, flat: true },
  { limb: 'fR', from: 0, to: 0.55, at: [KICK_BALL_R[0], 0.022, KICK_BALL_R[2]], on: 'toes' },
  { limb: 'fR', from: t.a2 - 0.25, to: t.end, at: [KICK_BALL_R[0], 0.022, KICK_BALL_R[2]], on: 'toes' },
  ...flatHands(HS, t.c, t.c2),
];

/** legs together written as a hair of split, so the legs close from a split without crossing */
export const HS_K: Pose = onHands(pose(HS_BODY, { hpL: swing(2, -3), hpR: swing(-2, -3) }));
const HS_K_SET: Pose = onHands(pose(HS_K, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), 0.05);
/** back-to-wall: the wall stands behind the back, the fingertips about 15 cm from it, heels resting on it */
export const WALL_B = 0.34;
const heelZ = (j: Joints) => Math.max(j.heelL[2], j.heelR[2]) + 0.006;
export const BW: Pose = onFloor(pose(HS_K, { sp: [1, 0, 0], ch: [-1, 0, 0] }), ['rot.1'], (j) => [heelZ(j) - WALL_B]);
export const BW_LIGHT: Pose = onFloor(pose(HS_K, { sp: [2.5, 0, 0], ch: [0, 0, 0] }), ['rot.1'], (j) => [heelZ(j) - (WALL_B - 0.012)]);
/** the farthest a leg reaches toward the back side (its knee, heel and toe markers) */
const legFar = (j: Joints, s: 'L' | 'R') => Math.max(j[`kn${s}`][2] + 0.05, j[`heel${s}`][2] + 0.006, j[`tip${s}`][2] + 0.012, j[`ball${s}`][2] + 0.025);
/** keep a rising leg off a wall at z: if any part of it reaches past, close its hip until it only just comes up to it */
export const offWall = (p: Pose, s: 'L' | 'R', z: number): Pose => (legFar(fk(p), s) <= z ? p : fit(p, [`hp${s}.0`], (j) => [legFar(j, s) - z]));
/** kick-up to the wall: the kicking (right) leg rises short of the wall, its heel lands on it, then the left leg joins */
const KICK_WALL_LEGS = {
  d: offWall(KICK_D, 'R', WALL_B - 0.06),
  de: offWall(KICK_DE, 'R', WALL_B - 0.03),
  e: onFloor(pose(HS_B, splitLegs(46, 16), { sp: [3, 0, 0] }), ['rot.1', 'hpR.0'], (j) => [j.heelR[2] + 0.006 - WALL_B, comOf(j)[2] - 0.0]),
};

/**
 * a kick-up from a lunge: reach, hands down, kick, split, close, then the same path back down to the feet.
 * `top` is the held pose (freestanding or at the wall); `legs` replaces the rising keys (a kick-up to the wall)
 */
const kickUp = (top: Pose, hold: Pose, holdTime: number, legs = { d: KICK_D, de: KICK_DE, e: KICK_E }) => {
  const t = { a: 0, b: 1.0, c: 1.6, d: 2.05, e: 2.5, f: 3.05 };
  const back = t.f + 0.8 + holdTime + 0.8;
  const keys = [
    key(t.a, KICK_A, { hold: 0.5 }),
    key(t.b, KICK_B),
    key(t.c, KICK_C),
    key((t.c + t.d) / 2, KICK_CD),
    key(t.d, legs.d),
    key((t.d + t.e) / 2, legs.de),
    key(t.e, legs.e),
    key(t.f, top, { hold: 0.6 }),
    key(t.f + 0.8 + holdTime / 2, hold, { hold: holdTime / 2 - 0.2 }),
    key(back, top, { hold: 0.2 }),
    key(back + 0.75, legs.e),
    key(back + 1.02, legs.de),
    key(back + 1.3, legs.d),
    key(back + 1.58, KICK_CD),
    key(back + 1.85, KICK_C),
    key(back + 2.55, KICK_B),
    key(back + 3.45, KICK_A),
  ];
  const end = back + 3.45;
  return { keys, contacts: kickPins({ c: t.c, d: t.d, up: t.f, down: back, c2: back + 1.85, a2: back + 3.45, end }) };
};
const KICK_FREE = kickUp(HS_K, HS_K_SET, 2.4);
const KICK_WALL = kickUp(BW, BW_LIGHT, 2.2, KICK_WALL_LEGS);

const KICKS: Motion[] = [
  {
    id: 'handstand-kickup',
    name: 'Kick-up to handstand',
    view: 88,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    ...KICK_FREE,
  },
  {
    // facing the wall: kick up, let the heels land softly on it, find the stacked line, step down one leg at a time
    id: 'wall-kickup',
    name: 'Kick-up to the wall',
    view: 88,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_B }],
    ...KICK_WALL,
  },
  {
    // heels on the wall, press through the fingers to peel the feet off, balance a moment, then the wall catches you
    id: 'wall-push-off',
    name: 'Back-to-wall push-off',
    view: 88,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_B }],
    keys: [key(0, BW, { hold: 0.6 }), key(1.4, onHands(pose(HS_K, { sp: [2, 0, 0] }), 0.06), { hold: 0.2 }), key(2.3, HS_K, { hold: 1.0 }), key(4.0, BW_LIGHT, { hold: 0.2 }), key(4.8, BW)],
    contacts: handPins(0, 4.8),
  },
];

// ---------------------------------------------------------------- pike push-ups and handstand push-ups

// the hands are flat pins (fingers toward the back side, +z). Going down, the head travels to a spot in front of the
// hands toward the fingers, the shoulders follow it and the elbows bend back toward the chest side and a little out,
// as in a push-up; each arm is solved exactly onto its hand spot with the elbow swung that way

/** elbows back toward the chest side and a little out */
const ELBOWS_BACK: V3 = [0.5, 0.5, -1];
/** a pose part way down: the crown at (headY, headZ), the body fitted by `vars` to its residuals, then the arms bent onto the hands */
export const lowerTo = (p: Pose, hands: V3[], headY: number, headZ: number | null, vars: string[], res: Res): Pose => {
  let q = p;
  for (let k = 0; k < 2; k++) {
    q = fit(q, ['pos.1', 'pos.2', 'rot.1', ...vars], (j) => [j.headTop[1] - headY, ...(headZ === null ? [] : [j.headTop[2] - headZ]), ...res(j)]);
    q = armsTo(q, hands, ELBOWS_BACK);
  }
  return q;
};

/** pike: hands a little wider than the shoulders at z = 0, balls of the feet at z = feetZ (height feetY: floor or box top), hips high, legs straight */
export const PIKE_BODY: Pose = pose(STAND, PALMS, sym({ sh: [146, 107, -60], el: 3, pr: 30, wr: [70, 0], hd: 0, sc: [16, 4], hp: swing(100, -3), kn: 0, an: 18, to: 20 }), {
  pos: [0, 1.0, -0.4],
  rot: [0, 128, 0, 0],
  sp: [2, 0, 0],
  ch: [2, 0, 0],
  nk: [-16, 0, 0],
});
/** balls of the feet on their spot (levelFeet then lays the toes flat) */
export const feetAt = (feetZ: number, feetY = 0): Res => (j) => [mid2(j, 'ball', 1) - feetY - 0.022, mid2(j, 'ball', 2) - feetZ];
/** a pike on straight arms: solve the pelvis, salto and hip angle so hands and feet sit on their spots */
export const pike = (p: Pose, feetZ: number, feetY = 0): Pose => levelFeet(onFloor(p, ['rot.1', 'hp.0'], feetAt(feetZ, feetY)));
/** lower a pike: the crown to (headY, headZ), the feet kept on their spots, the hips opening as the shoulders travel forward */
export const pikeDown = (p: Pose, hands: V3[], headY: number, headZ: number, nk: number, feetZ: number, feetY = 0): Pose =>
  levelFeet(lowerTo(pose(p, { nk: [nk, 0, 0] }), hands, headY, headZ, ['hp.0'], feetAt(feetZ, feetY)));
const PIKE_FEET_Z = -0.92;
const PIKE: Pose = pike(PIKE_BODY, PIKE_FEET_Z);
/** pushing the floor away: shoulders lifted, back long */
const PIKE_PUSH: Pose = pike(pose(PIKE_BODY, sym({ sc: [22, 10] }), { sp: [3, 0, 0], ch: [3, 0, 0] }), PIKE_FEET_Z);
const PIKE_HANDS = [pt(PIKE, 'wrL'), pt(PIKE, 'wrR')];
/** bottom: the crown just off the floor a forearm's length in front of the hands, the hands and head a triangle */
const PIKE_LOW: Pose = pikeDown(PIKE, PIKE_HANDS, 0.03, 0.22, 10, PIKE_FEET_Z);
const PIKE_MID: Pose = pikeDown(PIKE, PIKE_HANDS, 0.14, 0.05, -3, PIKE_FEET_Z);
/** knees dropped to the floor to reset after a negative */
const PIKE_KNEES: Pose = levelFeet(
  lowerTo(pose(PIKE, sym({ kn: 100, an: 10 }), { sp: [6, 0, 0], nk: [0, 0, 0] }), PIKE_HANDS, 0.2, null, ['hp.0', 'kn'], (j) => [mid2(j, 'kn', 1) - 0.075, ...feetAt(PIKE_FEET_Z)(j)]),
);
export const pikeFeetPins = (p: Pose, from: number, to: number, feetY = 0): Contact[] =>
  (['L', 'R'] as const).map((s) => {
    const b = pt(p, `ball${s}`);
    return { limb: `f${s}` as const, from, to, at: [b[0], feetY + 0.022, b[2]] as V3, on: 'toes' as const };
  });

/** feet on a box: the hips stack over the hands and the push-up turns steep */
const BOX_H = 0.45;
const BOX_FEET_Z = -0.62;
const BOX_PIKE: Pose = pike(pose(PIKE_BODY, sym({ sh: [150, 107, -60], hp: swing(92, -3), an: -10, to: 10 }), { rot: [0, 168, 0, 0] }), BOX_FEET_Z, BOX_H);
const BOX_PIKE_PUSH: Pose = pike(pose(BOX_PIKE, sym({ sc: [24, 6] }), { sp: [3, 0, 0], ch: [2, 0, 0], nk: [-14, 0, 0] }), BOX_FEET_Z, BOX_H);
const BOX_HANDS = [pt(BOX_PIKE, 'wrL'), pt(BOX_PIKE, 'wrR')];
const BOX_PIKE_LOW: Pose = pikeDown(BOX_PIKE, BOX_HANDS, 0.03, 0.2, 6, BOX_FEET_Z, BOX_H);
const BOX_PIKE_MID: Pose = pikeDown(BOX_PIKE, BOX_HANDS, 0.17, 0.06, -6, BOX_FEET_Z, BOX_H);
const BOX = { kind: 'box' as const, z: BOX_FEET_Z - 0.06, h: BOX_H, d: 0.42 };

/**
 * back-to-wall handstand push-up: the heels stay on the wall while the head lowers in front of the hands, toward the
 * wall, so the hands stand farther from it than for a kick-up
 */
export const WALL_P = 0.42;
const onWallP: Res = (j) => [heelZ(j) - WALL_P];
export const HSPU_TOP: Pose = onFloor(pose(HS_K, { sp: [1, 0, 0], ch: [-1, 0, 0] }), ['rot.1'], onWallP);
const HSPU_HANDS = [floorHand(HSPU_TOP, 'L', WR_Y), floorHand(HSPU_TOP, 'R', WR_Y)];
const HSPU_LOW: Pose = lowerTo(pose(HSPU_TOP, { sp: [4, 0, 0], nk: [6, 0, 0] }), HSPU_HANDS, 0.012, 0.2, [], onWallP);
export const HSPU_MID: Pose = lowerTo(pose(HSPU_TOP, { sp: [3, 0, 0], nk: [-4, 0, 0] }), HSPU_HANDS, 0.26, 0.08, [], onWallP);
const HSPU_HOLD: Pose = lowerTo(pose(HSPU_TOP, { sp: [4, 0, 0], nk: [6, 0, 0] }), HSPU_HANDS, 0.05, 0.19, [], onWallP);
/** mini-range: down to a folded mat stack under the head and back up */
const MAT_H = 0.14;
const HSPU_MAT: Pose = lowerTo(pose(HSPU_TOP, { sp: [4, 0, 0], nk: [2, 0, 0] }), HSPU_HANDS, MAT_H + 0.006, 0.15, [], onWallP);
/** freestanding: the centre of mass stays over the palms all the way down, the legs tilting back as the head goes forward */
const FREE_HANDS = [floorHand(HS_K, 'L', WR_Y), floorHand(HS_K, 'R', WR_Y)];
const overPalms: Res = (j) => [comOf(j)[2] - PALM];
const FREE_LOW: Pose = lowerTo(pose(HS_K, { sp: [5, 0, 0], nk: [6, 0, 0], hpL: swing(8, -3), hpR: swing(4, -3) }), FREE_HANDS, 0.02, 0.16, [], overPalms);
const FREE_MID: Pose = lowerTo(pose(HS_K, { sp: [4, 0, 0], nk: [-4, 0, 0], hpL: swing(5, -3), hpR: swing(1, -3) }), FREE_HANDS, 0.26, 0.08, [], overPalms);

const PIKES: Motion[] = [
  {
    id: 'pike-hold',
    name: 'Pike hold',
    view: 84,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, PIKE, { hold: 0.8 }), key(1.8, PIKE_PUSH, { hold: 1.2 }), key(3.8, PIKE)],
    contacts: [...handPinsOf(PIKE, 0, 3.8, ['L', 'R'], 4), ...pikeFeetPins(PIKE, 0, 3.8)],
  },
  {
    id: 'pike-pushup',
    name: 'Pike push-up',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, PIKE, { hold: 0.4 }), key(1.0, PIKE_MID), key(1.7, PIKE_LOW, { hold: 0.2 }), key(2.5, PIKE_MID), key(3.2, PIKE)],
    contacts: [...handPinsOf(PIKE, 0, 3.2, ['L', 'R'], 4), ...pikeFeetPins(PIKE, 0, 3.2)],
  },
  {
    // slow lower, then the knees drop to the floor to reset instead of pressing up
    id: 'pike-negative',
    name: 'Pike negative',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, PIKE, { hold: 0.4 }), key(1.9, PIKE_MID), key(3.2, PIKE_LOW, { hold: 0.2 }), key(4.2, PIKE_KNEES, { hold: 0.6 }), key(5.8, PIKE)],
    contacts: [...handPinsOf(PIKE, 0, 5.8, ['L', 'R'], 4), ...pikeFeetPins(PIKE, 0, 5.8)],
  },
  {
    id: 'elevated-pike-pushup',
    name: 'Feet-elevated pike push-up',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [BOX],
    keys: [key(0, BOX_PIKE, { hold: 0.4 }), key(1.0, BOX_PIKE_MID), key(1.7, BOX_PIKE_LOW, { hold: 0.2 }), key(2.5, BOX_PIKE_MID), key(3.2, BOX_PIKE)],
    contacts: [...handPinsOf(BOX_PIKE, 0, 3.2, ['L', 'R'], 4), ...pikeFeetPins(BOX_PIKE, 0, 3.2, BOX_H)],
  },
  {
    // handstand hands on the floor, feet on the box, hips stacked: claw the fingers and push the shoulders to the ears
    id: 'elevated-pike-hold',
    name: 'Elevated pike hold',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [BOX],
    keys: [key(0, BOX_PIKE, { hold: 0.6 }), key(1.6, BOX_PIKE_PUSH, { hold: 1.4 }), key(3.8, BOX_PIKE)],
    contacts: [...handPinsOf(BOX_PIKE, 0, 3.8, ['L', 'R'], 4), ...pikeFeetPins(BOX_PIKE, 0, 3.8, BOX_H)],
  },
  {
    // strict wall handstand push-up: back to the wall, head lightly to the floor, press back along the same path
    id: 'hspu',
    name: 'Wall handstand push-up',
    view: 86,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_P }],
    keys: [key(0, HSPU_TOP, { hold: 0.4 }), key(1.0, HSPU_MID), key(1.8, HSPU_LOW, { hold: 0.2 }), key(2.7, HSPU_MID), key(3.4, HSPU_TOP)],
    contacts: handPins(0, 3.4, floorHand(HSPU_TOP, 'L'), floorHand(HSPU_TOP, 'R')),
  },
  {
    // as slow as possible down to the floor, a pause, then the rep fades out and starts again from the top
    id: 'hspu-negative',
    name: 'Wall handstand push-up negative',
    view: 86,
    tilt: 6,
    loop: 'fade',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_P }],
    keys: [key(0, HSPU_TOP, { hold: 0.6 }), key(2.4, HSPU_MID), key(4.0, HSPU_LOW, { hold: 1.0 })],
    contacts: handPins(0, 5.0, floorHand(HSPU_TOP, 'L'), floorHand(HSPU_TOP, 'R')),
  },
  {
    id: 'hspu-bottom-hold',
    name: 'Wall handstand push-up bottom hold',
    view: 86,
    tilt: 6,
    loop: 'fade',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_P }],
    keys: [key(0, HSPU_TOP, { hold: 0.4 }), key(1.4, HSPU_MID), key(2.3, HSPU_HOLD, { hold: 2.4 })],
    contacts: handPins(0, 4.7, floorHand(HSPU_TOP, 'L'), floorHand(HSPU_TOP, 'R')),
  },
  {
    id: 'hspu-partial',
    name: 'Mini-range wall handstand push-up',
    view: 86,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_P }, { kind: 'mat', z: pt(HSPU_MAT, 'headTop')[2], w: 0.36, d: 0.3, h: MAT_H }],
    keys: [key(0, HSPU_TOP, { hold: 0.4 }), key(1.2, HSPU_MAT, { hold: 0.15 }), key(2.3, HSPU_TOP)],
    contacts: handPins(0, 2.3, floorHand(HSPU_TOP, 'L'), floorHand(HSPU_TOP, 'R')),
  },
  {
    // freestanding: legs tilt back a touch as the head goes forward so the weight stays over the hands; press straight up
    id: 'freestanding-hspu',
    name: 'Freestanding handstand push-up',
    view: 88,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, HS_K, { hold: 0.5 }), key(1.2, FREE_MID), key(2.0, FREE_LOW, { hold: 0.2 }), key(2.9, FREE_MID), key(3.7, HS_K)],
    contacts: handPins(0, 3.7, floorHand(HS_K, 'L'), floorHand(HS_K, 'R')),
  },
];

// ---------------------------------------------------------------- presses: straddle and tuck, slowly up and slowly down
// hands stay on their spots (wrist pins with the palms solved flat), the shoulders lean away from the feet
// until the centre of mass is over the palms, then the hips rise over the shoulders

/** balls of the feet on the floor at feetZ (the chest side); levelFeet then bends the toes flat */
const feetOn = (feetZ: number): Res => (j) => [mid2(j, 'ball', 1) - 0.022, mid2(j, 'ball', 2) - feetZ];
/** shoulders `z` metres past the wrists, away from the feet */
export const shouldersAt = (z: number): Res => (j) => [mid2(j, 'sh', 2) - z];
/** lowest point of the feet at y */
const feetUp = (y: number): Res => (j) => [Math.min(j.heelL[1], j.heelR[1], j.tipL[1], j.tipR[1], j.ballL[1] - 0.022, j.ballR[1] - 0.022) - y];
export const both = (...r: Res[]): Res => (j) => r.flatMap((f) => f(j));
/** hands as wide as in the handstand */
const HAND_X = pt(HS, 'wrL')[0];
export const handsX: Res = (j) => [j.wrL[0] - HAND_X];
/**
 * the hands are flat pins: the engine lays the palms on the floor with the fingers toward the back side and the
 * forearm rolls to follow, so a fit only solves the arm's elevation and plane (its rotation stays externally
 * rotated, elbow pits forward, as posed)
 */
const palmsFlat = (vars: string[], res: Res): [string[], Res] => [vars, res];
/** balanced over the palms with the shoulders at sz: solve the trunk and arm angles (plus more unknowns) */
export const pressOn = (p: Pose, sz: number, vars: string[], res: Res = none): Pose =>
  stack(p, PALM, ...palmsFlat(['sh.0', 'sh.1', ...vars], both(shouldersAt(sz), handsX, res)));

/** the humeral rotation of each key taken the short way round from the key before (fits can land a whole turn apart) */
export const unwrap = (keys: Motion['keys']): Motion['keys'] =>
  keys.reduce<Motion['keys']>((out, k) => {
    const prev = out[out.length - 1];
    const o = { ...k };
    for (const c of ['shL', 'shR'] as const) {
      const a = prev?.[c];
      const b = o[c];
      if (!a || !b) continue;
      let r = b[2];
      while (r - a[2] > 180) r -= 360;
      while (r - a[2] < -180) r += 360;
      o[c] = [b[0], b[1], r];
    }
    out.push(o);
    return out;
  }, []);
/** a pose part way between two (every channel blended), refitted so the hands stay flat on their spots */
export const tween = (a: Pose, b: Pose, u: number): Pose => {
  const [A, B] = unwrap([key(0, pose(REST, a)), key(1, pose(REST, b))]) as unknown as Record<string, unknown>[];
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(A)) {
    if (k === 't') continue;
    const x = A[k];
    const y = B[k];
    o[k] = Array.isArray(x) ? x.map((v: number, i: number) => v + ((y as number[])[i] - v) * u) : typeof x === 'number' ? x + ((y as number) - x) * u : x;
  }
  return onFloor(o as Pose, ...palmsFlat(['sh.0', 'sh.1'], handsX));
};
const PRESS_BODY: Pose = pose(HS_BODY, sym({ sc: [14, 4], hp: swing(138, 34), an: -30, to: 30 }), { rot: [0, 132, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-6, 0, 0] });
const PRESS_FEET_Z = -0.32;
/** standing straddle folded over, hands flat between the feet, shoulders just past the hands */
const PR_STAND: Pose = levelFeet(onFloor(PRESS_BODY, ...palmsFlat(['rot.1', 'hp.0', 'sh.0', 'sh.1'], both(feetOn(PRESS_FEET_Z), shouldersAt(0.05), handsX))));
/** the straddle as wide as it stood, so the legs stay straight between the pinned feet and the hips */
const sameStance: Res = (j) => [j.ballL[0] - pt(PR_STAND, 'ballL')[0]];
/** lean: the shoulders travel away from the feet until the feet are light */
const PR_LEAN: Pose = levelFeet(onFloor(pose(PR_STAND, sym({ sc: [18, 4] })), ...palmsFlat(['rot.1', 'hp.0', 'hp.1', 'sh.0', 'sh.1'], both(feetOn(PRESS_FEET_Z), sameStance, shouldersAt(0.15), handsX))));
/** the full lean: the weight travels on until it is almost over the hands, the hips up and the feet only just touching */
const PR_LIGHT: Pose = fit(
  pose(PR_LEAN, sym({ sc: [20, 4], an: -34, to: 60 }), { sp: [12, 0, 0], ch: [6, 0, 0] }),
  ['pos.1', 'pos.2', 'rot.1', 'hp.0', 'hp.1', 'sh.0', 'sh.1'],
  (j) => [mid2(j, 'wr', 1) - WR_Y, mid2(j, 'wr', 2), ...feetOn(PRESS_FEET_Z)(j), ...sameStance(j), comOf(j)[2] + 0.03, ...handsX(j)],
);
/** feet float: a wide straddle pike lifting from beside the hands, the shoulders leaning far past them so the centre of mass is over the palms */
const PR_FLOAT: Pose = stack(
  pose(PR_LEAN, sym({ hp: swing(132, 44), an: -40, to: 0 }), { sp: [6, 0, 0], ch: [4, 0, 0] }),
  PALM,
  ...palmsFlat(['sh.0', 'sh.1', 'hp.0'], both(handsX, (j) => [mid2(j, 'ball', 2) - PRESS_FEET_Z - 0.16], feetUp(0.05))),
);
/** hips over the shoulders, legs opening wide and rising to the sides */
const PR_MID: Pose = pressOn(pose(PR_FLOAT, sym({ hp: swing(92, 47), an: -42 }), { sp: [6, 0, 0] }), 0.09, []);
/** straddle handstand: legs wide and level, ribs in */
const PR_TOP: Pose = pressOn(pose(HS_B, straddle(44, 14), { sp: [4, 0, 0] }), 0.03, []);
/** legs closed: the stacked handstand, solved flat on the same hand spots */
export const PR_HS: Pose = pressOn(pose(HS_B, { sp: [3, 0, 0] }), 0.0, []);
export const PR_HS_SET: Pose = pressOn(pose(HS_B, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), 0.004, []);

/** tuck press: from a crouch on the balls of the feet, knees float to the chest, hips rise, legs extend */
export const TUCK_BODY: Pose = pose(HS_BODY, sym({ sc: [14, 4], hp: swing(146, -3), kn: 132, an: 8, to: 40 }), { rot: [0, 112, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-4, 0, 0] });
const TUCK_FEET_Z = -0.3;
const TP_SQUAT: Pose = levelFeet(onFloor(TUCK_BODY, ...palmsFlat(['rot.1', 'hp.0', 'sh.0', 'sh.1'], both(feetOn(TUCK_FEET_Z), shouldersAt(0.06), handsX))));
const TP_LEAN: Pose = levelFeet(onFloor(pose(TP_SQUAT, sym({ sc: [18, 4] })), ...palmsFlat(['rot.1', 'hp.0', 'sh.0', 'sh.1'], both(feetOn(TUCK_FEET_Z), shouldersAt(0.14), handsX))));
/** tuck float on straight arms: knees tight to the chest, feet just off the floor */
export const TP_FLOAT: Pose = onFloor(pose(TUCK_BODY, sym({ sh: [110, 15, -60], el: 4, wr: [68, 0], hp: swing(145, -3), kn: 150, an: -20, to: 0, sc: [18, 4] }), { rot: [0, 116, 0, 0], pos: [0, 0.6, -0.15], sp: [16, 0, 0], ch: [8, 0, 0] }), ...palmsFlat(['sh.0', 'sh.1'], both(handsX, (j) => [comOf(j)[2] - PALM])));
/** tuck handstand: hips stacked over the shoulders, knees still folded in */
export const TP_TUCK: Pose = pressOn(pose(HS_B, sym({ el: 4, hp: swing(112, -3), kn: 140, an: -40 }), { sp: [8, 0, 0], ch: [2, 0, 0] }), 0.03, []);
/** knees lifting: thighs up, shins still folded */
export const TP_OPEN: Pose = pressOn(pose(HS_B, sym({ el: 2, hp: swing(40, -3), kn: 110, an: -42 }), { sp: [5, 0, 0] }), 0.01, []);

/** the way from the float to the hips over the hands, refitted in steps so the elbows stay locked all the way */
const [PR_R1, PR_RISE, PR_R3] = [0.25, 0.5, 0.75].map((u) => tween(PR_FLOAT, PR_MID, u));
const [TP_R1, TP_R2, TP_R3] = [0.25, 0.5, 0.75].map((u) => tween(TP_FLOAT, TP_TUCK, u));
export const TP_RISE: Pose = TP_R2;

const PRESSES: Motion[] = [
  {
    // straddle press from standing, a held handstand, and the press negative back down to the feet
    id: 'press-handstand',
    name: 'Straddle press to handstand',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.75,
    still: 5,
    keys: unwrap([
      key(0, PR_STAND, { hold: 0.6 }),
      key(1.5, PR_LEAN, { hold: 0.2 }),
      key(2.5, PR_FLOAT),
      key(2.8, PR_R1),
      key(3.05, PR_RISE),
      key(3.32, PR_R3),
      key(3.6, PR_MID),
      key(4.8, PR_TOP, { hold: 0.4 }),
      key(6.0, PR_HS, { hold: 0.5 }),
      key(7.2, PR_HS_SET, { hold: 0.4 }),
      key(8.4, PR_HS),
      key(9.6, PR_TOP, { hold: 0.3 }),
      key(11.0, PR_MID),
      key(11.32, PR_R3),
      key(11.6, PR_RISE),
      key(11.88, PR_R1),
      key(12.2, PR_FLOAT),
      key(13.2, PR_LEAN, { hold: 0.2 }),
      key(14.2, PR_STAND),
    ]),
    contacts: [...flatHands(PR_STAND, 0, 14.2), ballPin(PR_STAND, 'L', 0, 1.8), ballPin(PR_STAND, 'R', 0, 1.8), ballPin(PR_STAND, 'L', 13.1, 14.2), ballPin(PR_STAND, 'R', 13.1, 14.2)],
  },
  {
    id: 'press-negative',
    name: 'Press negative',
    view: 70,
    tilt: 6,
    loop: 'fade',
    speed: 0.75,
    still: 0,
    keys: unwrap([key(0, PR_HS, { hold: 0.6 }), key(1.6, PR_TOP, { hold: 0.3 }), key(3.4, PR_MID), key(3.82, PR_R3), key(4.2, PR_RISE), key(4.58, PR_R1), key(5.0, PR_FLOAT), key(6.2, PR_LEAN, { hold: 0.2 }), key(7.2, PR_STAND, { hold: 0.6 })]),
    contacts: [...flatHands(PR_STAND, 0, 7.8), ballPin(PR_STAND, 'L', 6.1, 7.8), ballPin(PR_STAND, 'R', 6.1, 7.8)],
  },
  {
    id: 'straddle-lean',
    name: 'Straddle lean',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: unwrap([key(0, PR_STAND, { hold: 0.5 }), key(1.3, PR_LEAN), key(2.2, PR_LIGHT, { hold: 1.2 }), key(4.3, PR_LEAN), key(5.1, PR_STAND)]),
    contacts: [...flatHands(PR_STAND, 0, 5.1), ballPin(PR_STAND, 'L', 0, 5.1), ballPin(PR_STAND, 'R', 0, 5.1)],
  },
  {
    id: 'tuck-press',
    name: 'Tuck press to handstand',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.75,
    still: 5,
    keys: unwrap([
      key(0, TP_SQUAT, { hold: 0.5 }),
      key(1.3, TP_LEAN, { hold: 0.2 }),
      key(2.3, TP_FLOAT, { hold: 0.5 }),
      key(3.08, TP_R1),
      key(3.3, TP_RISE),
      key(3.55, TP_R3),
      key(3.85, TP_TUCK, { hold: 0.3 }),
      key(5.0, TP_OPEN),
      key(6.0, PR_HS, { hold: 0.6 }),
      key(7.2, PR_HS_SET, { hold: 0.3 }),
      key(8.2, PR_HS),
      key(9.2, TP_OPEN),
      key(10.2, TP_TUCK, { hold: 0.3 }),
      key(10.84, TP_R3),
      key(11.1, TP_RISE),
      key(11.38, TP_R1),
      key(11.7, TP_FLOAT, { hold: 0.3 }),
      key(12.8, TP_LEAN, { hold: 0.2 }),
      key(13.8, TP_SQUAT),
    ]),
    contacts: [...flatHands(TP_SQUAT, 0, 13.8), ballPin(TP_SQUAT, 'L', 0, 1.6), ballPin(TP_SQUAT, 'R', 0, 1.6), ballPin(TP_SQUAT, 'L', 12.7, 13.8), ballPin(TP_SQUAT, 'R', 12.7, 13.8)],
  },
  {
    id: 'tuck-float',
    name: 'Tuck float on straight arms',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: unwrap([key(0, TP_SQUAT, { hold: 0.5 }), key(1.3, TP_LEAN, { hold: 0.2 }), key(2.4, TP_FLOAT, { hold: 1.6 }), key(5.0, TP_LEAN, { hold: 0.2 }), key(6.0, TP_SQUAT)]),
    contacts: [...flatHands(TP_SQUAT, 0, 6.0), ballPin(TP_SQUAT, 'L', 0, 1.6), ballPin(TP_SQUAT, 'R', 0, 1.6), ballPin(TP_SQUAT, 'L', 4.9, 6.0), ballPin(TP_SQUAT, 'R', 4.9, 6.0)],
  },
  {
    id: 'tuck-negative',
    name: 'Handstand to tuck negative',
    view: 70,
    tilt: 6,
    loop: 'fade',
    speed: 0.75,
    still: 0,
    keys: unwrap([key(0, PR_HS, { hold: 0.6 }), key(1.6, TP_OPEN), key(2.9, TP_TUCK, { hold: 0.3 }), key(3.58, TP_R3), key(3.95, TP_RISE), key(4.35, TP_R1), key(4.8, TP_FLOAT, { hold: 0.3 }), key(5.9, TP_LEAN, { hold: 0.2 }), key(6.9, TP_SQUAT, { hold: 0.6 })]),
    contacts: [...flatHands(TP_SQUAT, 0, 7.5), ballPin(TP_SQUAT, 'L', 5.8, 7.5), ballPin(TP_SQUAT, 'R', 5.8, 7.5)],
  },
];

// ---------------------------------------------------------------- headstand and forearm stands
// hands and forearms keep their spots through wrist pins; the palms are solved flat with the fingers toward
// the head side (+z) so the forearm, not the wrist, turns them

/** tripod: the crown on the floor at z = HEAD_Z, hands flat a forearm's height below the elbows, toward the chest side */
export const HEAD_Z = 0.1;
export const TRI_HAND: V3 = [0.2, WR_Y, -0.2];
/** palm flat, fingers pointing +z (toward the head in the tripod, along the forearm on the floor) */
const FINGERS_FWD: V3 = [0, -0.004, 0.095];
export const fingersFwd: Res = (j) => [0, 1, 2].map((k) => j.kkL[k] - j.wrL[k] - FINGERS_FWD[k]);
const TRI_BODY: Pose = pose(STAND, PALMS, LEGS_TOGETHER, sym({ sh: [92, 12, 0], el: 92, pr: 60, wr: [80, 0], sc: [8, 4] }), {
  pos: [0, 0.95, -0.05],
  rot: [0, 182, 0, 0],
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [-6, 0, 0],
});
/** solve a tripod pose: crown and hands on their spots, forearms vertical, centre of mass at comZ, plus more */
const tripod = (p: Pose, comZ: number | null, vars: string[] = [], res: Res = none): Pose =>
  fit(p, ['pos.1', 'pos.2', 'rot.1', 'nk.0', 'sh.0', 'sh.1', 'el', 'wr.0', 'pr', ...vars], (j) => [
    j.headTop[1] - 0.004,
    j.headTop[2] - HEAD_Z,
    j.wrL[0] - TRI_HAND[0],
    mid2(j, 'wr', 1) - TRI_HAND[1],
    mid2(j, 'wr', 2) - TRI_HAND[2],
    mid2(j, 'el', 2) - mid2(j, 'wr', 2),
    ...(comZ === null ? [] : [comOf(j)[2] - comZ]),
    ...fingersFwd(j),
    ...res(j),
  ]);
/** knees bent, pointed feet: the balls on the floor toward the chest side */
const HD_BASE: Pose = levelFeet(tripod(pose(TRI_BODY, sym({ hp: swing(120, -3), kn: 0, an: -10, to: 30 }), { rot: [0, 150, 0, 0] }), null, ['hp.0'], feetOn(-0.62)));
export const HD_WALK: Pose = tripod(pose(HD_BASE, sym({ hp: swing(135, -3) })), -0.1, ['hp.0', 'to'], (j) => [mid2(j, 'ball', 1) - 0.022, mid2(j, 'tip', 1) - 0.013]);
/** knees to the chest, feet off: the weight shared by the crown and both hands */
export const HD_TUCK: Pose = tripod(pose(TRI_BODY, sym({ hp: swing(132, -3), kn: 140, an: -36, to: 0 }), { rot: [0, 168, 0, 0], sp: [8, 0, 0] }), -0.06);
/** hips stacked, thighs rising with the knees still bent */
const stacked: Res = (j) => [j.pelvis[2] - mid2(j, 'sh', 2)];
/** seed for the stacked tripod: neck softly flexed so the shoulders sit between crown and hands */
const TRI_UP: Pose = pose(TRI_BODY, sym({ sh: [82, 25, 0], el: 84, pr: 63, wr: [93, 0] }), { rot: [0, 176, 0, 0], pos: [0, 0.78, -0.06], nk: [24, 0, 0] });
export const HD_KNEES: Pose = tripod(pose(TRI_UP, sym({ hp: swing(40, -3), kn: 105, an: -40, to: 0 }), { sp: [5, 0, 0] }), null, [], stacked);
/** straight headstand: legs together and pointed, ribs in */
export const HD_UP: Pose = tripod(pose(TRI_UP, LEGS_TOGETHER, { sp: [3, 0, 0] }), null, [], stacked);
export const HD_SET: Pose = tripod(pose(HD_UP, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), null, [], (j) => [j.pelvis[2] - mid2(j, 'sh', 2) - 0.006]);

/** forearms flat on the floor and parallel, elbows shoulder-width at z = 0, forearms pointing +z, palms flat */
const FS_ARMS: Pose = sym({ sh: [176, 6, -20], el: 92, pr: 86, wr: [6, 0], hd: 0.15, sc: [12, 6] });
const FS_ELBOW_X = 0.15;
export const onElbows = (p: Pose, vars: string[], res: Res): Pose =>
  fit(p, ['pos.1', 'pos.2', 'el', 'wr.0', 'pr', 'sh.1', 'sh.2', ...vars], (j) => [
    mid2(j, 'el', 1) - 0.045,
    mid2(j, 'el', 2),
    j.elL[0] - FS_ELBOW_X,
    mid2(j, 'wr', 1) - 0.035,
    j.wrL[0] - j.elL[0],
    ...fingersFwd(j).slice(0, 2),
    ...res(j),
  ]);
/** dolphin: hips high, straight legs to the balls of the feet, shoulders a little behind the elbows */
export const DOLPH: Pose = levelFeet(onElbows(pose(STAND, FS_ARMS, sym({ hp: swing(100, -3), kn: 0, an: -10, to: 30 }), { rot: [0, 150, 0, 0], pos: [0, 1.0, -0.3], sp: [4, 0, 0], nk: [-10, 0, 0] }), ['rot.1', 'sh.0', 'hp.0'], both(feetOn(-0.8), shouldersAt(-0.1))));
/** dolphin push-up: the shoulders glide forward past the elbows, hips lower */
const DOLPH_FWD: Pose = levelFeet(onElbows(pose(DOLPH, { sp: [2, 0, 0] }), ['rot.1', 'sh.0', 'hp.0'], both(feetOn(-0.8), shouldersAt(0.1))));
/** walked in: hips stacked over the shoulders, feet close */
export const FS_WALK: Pose = levelFeet(onElbows(pose(DOLPH, sym({ hp: swing(140, -3) })), ['rot.1', 'sh.0', 'hp.0'], both(feetOn(-0.42), shouldersAt(-0.01))));
/** forearm stand: centre of mass over the forearms, a long gentle line with the legs together and pointed */
const fsBal = (p: Pose, vars: string[] = [], res: Res = none): Pose =>
  onElbows(p, ['rot.1', 'sh.0', ...vars], both((j) => [comOf(j)[2] - 0.07, mid2(j, 'sh', 2) - 0.0], res));
export const FS_UP: Pose = fsBal(pose(STAND, FS_ARMS, LEGS_TOGETHER, { rot: [0, 182, 0, 0], pos: [0, 1.0, 0], sp: [-3, 0, 0], ch: [-2, 0, 0], nk: [-12, 0, 0] }));
const FS_SET: Pose = fsBal(pose(FS_UP, { sp: [-4.5, 0, 0], ch: [-2.5, 0, 0] }));
/** split forearm stand: front leg toward the chest side, back leg past vertical */
const FS_SPLIT: Pose = fsBal(pose(FS_UP, splitLegs(62, 48)));
/** tuck between the walk-in and the split: both feet just off the floor */
const FS_HOP: Pose = fsBal(pose(FS_UP, { hpL: swing(150, -3), knL: 90, anL: -30, hpR: swing(110, -3), knR: 20, anR: -30 }, { sp: [6, 0, 0] }));
/** wall forearm stand: fingers a hand from the wall on the back side, heels resting on it */
export const FS_WALL_Z = 0.5;
export const FS_WALL: Pose = onElbows(pose(FS_UP, { sp: [-8, 0, 0], ch: [-4, 0, 0] }), ['rot.1', 'sh.0'], (j) => [Math.max(j.heelL[2], j.heelR[2]) + 0.03 - FS_WALL_Z, mid2(j, 'sh', 2) - 0.02]);

/** forearms on the floor: both elbows pinned where the pose puts them, the palms flat ahead of them (fingers +z) */
export const elbowPins = (p: Pose, from: number, to: number): Contact[] => [
  ...(['L', 'R'] as const).map((s) => {
    const e = pt(p, `el${s}`);
    return { limb: `e${s}` as const, from, to, at: [e[0], 0.04, e[2]] as V3 };
  }),
  ...handPinsOf(p, from, to, ['L', 'R'], 2),
];
/** the crown on its spot on the floor (the whole body hangs from it) */
/** the crown as the player measures it lies 4 cm behind the top of the head in these poses */
const headPin = (from: number, to: number, z = HEAD_Z - 0.043): Contact => ({ limb: 'head', from, to, at: [0, 0, z], y: 'floor' });
/** wall forearm stand, coming down: the left leg lowers toward the floor while the right heel stays on the wall */
const FS_WALL_SPLIT: Pose = offWall(pose(FS_WALL, splitLegs(64, -4), { sp: [-4, 0, 0] }), 'R', FS_WALL_Z - 0.01);

/**
 * from the tripod to the forearms without leaving the spot: the hands stay down, the shoulders sit back over them and the
 * elbows lower to the floor behind the hands, so the forearm stand happens this much farther back than on its own
 */
const FS_BACK = TRI_HAND[2] - pt(FS_WALK, 'wrL')[2];
const back = (p: Pose): Pose => ({ ...p, pos: add(pelvisOf(p), [0, 0, FS_BACK]) });
/** half way: the crown just off the floor, the elbows sinking, one foot already stepped back */
const TRI_TO_FS: Pose = (() => {
  const near = pt(HD_WALK, 'ballR')[2];
  const far = pt(back(FS_WALK), 'ballL')[2];
  const body = fit(
    pose(DOLPH, { pos: add(pelvisOf(DOLPH), [0, 0.06, FS_BACK]), nk: [2, 0, 0], hpR: swing(140, -3), knL: 16, knR: 40 }),
    ['pos.1', 'pos.2', 'rot.1', 'hpL.0', 'hpR.0', 'knR'],
    (j) => [mid2(j, 'sh', 2) + 0.2, mid2(j, 'sh', 1) - 0.4, j.ballL[1] - 0.022, j.ballL[2] - far, j.ballR[1] - 0.022, j.ballR[2] - near],
  );
  const wr = pt(FS_WALK, 'wrL')[0];
  return levelFeet(armsTo(body, [[wr, WR_Y, TRI_HAND[2]], [-wr, WR_Y, TRI_HAND[2]]], [0.35, 0, -1]));
})();
/** both balances of the skill: the tripod headstand, then down, onto the forearms, and up into the forearm stand */
const HEAD_AND_ELBOWS = (() => {
  const keys = unwrap([
    key(0, HD_WALK, { hold: 0.2 }),
    key(1.4, HD_TUCK, { hold: 0.2 }),
    key(2.6, HD_KNEES),
    key(3.6, HD_UP, { hold: 1.2 }),
    key(5.8, HD_KNEES),
    key(6.9, HD_TUCK, { hold: 0.2 }),
    key(8.2, HD_WALK, { hold: 0.2 }),
    key(9.1, TRI_TO_FS),
    key(9.9, back(FS_WALK), { hold: 0.3 }),
    key(11.1, back(FS_HOP)),
    key(12.0, back(FS_SPLIT), { hold: 0.2 }),
    key(13.2, back(FS_UP), { hold: 0.7 }),
    key(14.4, back(FS_SET), { hold: 0.5 }),
    key(15.7, back(FS_SPLIT), { hold: 0.2 }),
    key(16.8, back(FS_HOP)),
    key(17.8, back(FS_WALK), { hold: 0.2 }),
    key(18.7, TRI_TO_FS),
    key(19.6, HD_WALK, { hold: 0.3 }),
    key(20, HD_WALK),
  ]);
  const end = 20;
  const fs = back(FS_WALK);
  const ball = (p: Pose, s: 'L' | 'R', lift = 0): V3 => {
    const b = pt(p, `ball${s}`);
    return [b[0], 0.022 + lift, b[2]];
  };
  const half = (s: 'L' | 'R'): V3 => scale(add(ball(HD_WALK, s, 0.05), ball(fs, s, 0.05)), 0.5);
  const contacts: Contact[] = [headPin(0, 8.22), headPin(19.78, end)];
  for (const s of ['L', 'R'] as const) {
    // each foot steps back on its own on the way to the forearms, and in again on the way back to the tripod
    const [o1, o2] = s === 'L' ? [8.45, 18.8] : [9.15, 18.05];
    const sign = s === 'L' ? 1 : -1;
    const e = pt(fs, `el${s}`);
    const h1 = floorHand(HD_WALK, s);
    const h2 = floorHand(fs, s);
    contacts.push(
      { limb: `f${s}`, from: 0, to: 0.65, at: ball(HD_WALK, s), on: 'toes' },
      { limb: `f${s}`, from: 8.0, to: 10.4, moves: [[o1, ball(HD_WALK, s)], [o1 + 0.3, half(s)], [o1 + 0.6, ball(fs, s)]], on: 'toes' },
      { limb: `f${s}`, from: 17.6, to: end, moves: [[o2, ball(fs, s)], [o2 + 0.3, half(s)], [o2 + 0.6, ball(HD_WALK, s)]], on: 'toes' },
      // the palms stay down; they only edge in to the forearms' width as the weight leaves them for a moment
      { limb: `h${s}`, from: 0, to: 13.5, moves: [[8.9, h1], [9.1, add(scale(add(h1, h2), 0.5), [0, 0.015, 0])], [9.3, h2]], flat: true, turn: 2 },
      { limb: `h${s}`, from: 13.4, to: end, moves: [[0, h1], [18.5, h2], [18.7, add(scale(add(h1, h2), 0.5), [0, 0.015, 0])], [18.9, h1]], flat: true, turn: 2 },
      { limb: `e${s}`, from: 9.8, to: 17.95, at: [sign * Math.abs(e[0]), 0.04, e[2]] },
    );
  }
  return { keys, contacts };
})();

const HEADSTANDS: Motion[] = [
  { id: 'headstand-to-forearm-stand', name: 'Headstand, then forearm stand', view: 72, tilt: 6, loop: 'cycle', speed: 0.85, still: 3, ...HEAD_AND_ELBOWS },
  {
    // tripod: crown and hands in a triangle, knees to the chest, hips over the head, legs up; then back down
    id: 'headstand',
    name: 'Tripod headstand',
    view: 72,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 5,
    keys: unwrap([
      key(0, HD_WALK, { hold: 0.6 }),
      key(1.5, HD_TUCK, { hold: 0.3 }),
      key(2.8, HD_KNEES),
      key(3.9, HD_UP, { hold: 0.8 }),
      key(5.4, HD_SET, { hold: 0.6 }),
      key(6.8, HD_UP),
      key(7.9, HD_KNEES),
      key(9.1, HD_TUCK, { hold: 0.3 }),
      key(10.5, HD_WALK),
    ]),
    contacts: [headPin(0, 10.5), ...wristPins(HD_WALK, 0, 10.5), ballPin(HD_WALK, 'L', 0, 0.75), ballPin(HD_WALK, 'R', 0, 0.75), ballPin(HD_WALK, 'L', 10.3, 10.5), ballPin(HD_WALK, 'R', 10.3, 10.5)],
  },
  {
    id: 'dolphin-pushup',
    name: 'Dolphin push-up',
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.65,
    still: 0,
    keys: unwrap([key(0, DOLPH, { hold: 0.4 }), key(1.4, DOLPH_FWD, { hold: 0.3 }), key(2.9, DOLPH)]),
    contacts: [...elbowPins(DOLPH, 0, 2.9), ballPin(DOLPH, 'L', 0, 2.9), ballPin(DOLPH, 'R', 0, 2.9)],
  },
  {
    // from the walked-in dolphin, a soft hop through the split into a long forearm stand, and back down
    id: 'forearm-stand',
    name: 'Forearm stand',
    view: 74,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 4,
    keys: unwrap([
      key(0, FS_WALK, { hold: 0.6 }),
      key(1.3, FS_HOP),
      key(2.3, FS_SPLIT, { hold: 0.4 }),
      key(3.6, FS_UP, { hold: 0.8 }),
      key(5.1, FS_SET, { hold: 0.6 }),
      key(6.5, FS_UP),
      key(7.6, FS_SPLIT, { hold: 0.3 }),
      key(8.8, FS_HOP),
      key(9.8, FS_WALK),
    ]),
    contacts: [...elbowPins(FS_WALK, 0, 9.8), ballPin(FS_WALK, 'L', 0, 0.75), ballPin(FS_WALK, 'R', 0, 0.75), ballPin(FS_WALK, 'L', 9.6, 9.8), ballPin(FS_WALK, 'R', 9.6, 9.8)],
  },
  {
    id: 'forearm-stand-split',
    name: 'Forearm stand, legs split',
    view: 74,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    keys: unwrap([key(0, FS_WALK, { hold: 0.6 }), key(1.3, FS_HOP), key(2.4, FS_SPLIT, { hold: 2.2 }), key(5.6, FS_HOP), key(6.6, FS_WALK)]),
    contacts: [...elbowPins(FS_WALK, 0, 6.6), ballPin(FS_WALK, 'L', 0, 0.75), ballPin(FS_WALK, 'R', 0, 0.75), ballPin(FS_WALK, 'L', 6.4, 6.6), ballPin(FS_WALK, 'R', 6.4, 6.6)],
  },
  {
    id: 'wall-forearm-stand',
    name: 'Wall forearm stand',
    view: 98,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    props: [{ kind: 'wall', z: FS_WALL_Z }],
    keys: unwrap([key(0, FS_WALK, { hold: 0.6 }), key(1.3, FS_HOP), key(2.3, FS_WALL_SPLIT), key(3.4, FS_WALL, { hold: 2.4 }), key(6.6, FS_WALL_SPLIT), key(7.6, FS_HOP), key(8.6, FS_WALK)]),
    contacts: [...elbowPins(FS_WALK, 0, 8.6), ballPin(FS_WALK, 'L', 0, 0.75), ballPin(FS_WALK, 'R', 0, 0.75), ballPin(FS_WALK, 'L', 8.4, 8.6), ballPin(FS_WALK, 'R', 8.4, 8.6)],
  },
];

// ---------------------------------------------------------------- dragon flags on a bench
// lying on a flat bench, hands gripping its side edges beside the head; the body pivots about the upper back,
// which stays on the bench at the same spot (a trunk pin on its top); the hands keep their grip (wrist pins,
// arms solved to them, fingers curled round the edge and under the pad)

const BENCH_H = 0.42;
const DF_SH_Z = -0.45;
const BENCH = { kind: 'bench' as const, z: 0.02, w: 0.3, d: 1.7, h: BENCH_H };
/** wrists just outside and above the bench's side edge, beside the ears */
const GRIP_L: V3 = [0.178, BENCH_H + 0.002, DF_SH_Z - 0.27];
const GRIP_R: V3 = [-GRIP_L[0], GRIP_L[1], GRIP_L[2]];
const DF_ARMS: Pose = sym({ sh: [150, 30, 0], el: 105, pr: 0, hd: 0.85, sc: [0, 4] });
/**
 * set a body on the bench: the lowest point of the trunk and head on the bench top, the shoulders over
 * their spot, then both hands to their grips
 */
const onBench = (p: Pose, arms: Pose = DF_ARMS): Pose => {
  const placed = fit(p, ['pos.1', 'pos.2'], (j) => [lowest(j) - BENCH_H - 0.002, mid2(j, 'sh', 2) - DF_SH_Z], ['torso', 'head']);
  // elbows up toward the ceiling and a little out, the forearms down to the grips
  const r = armsTo(pose(placed, arms), [GRIP_L, GRIP_R], [0.35, 1, 0.1]);
  // fingers down the outside of the edge, curling in under the pad
  return aimHand(aimHand(r, 'L', [-0.3, -1, 0.05]), 'R', [0.3, -1, 0.05]);
};
/** the trunk at `salto` (−90 lying, −180 straight up from the shoulders) with these legs; the neck bends so the head stays flat on the bench */
const dfAt = (salto: number, legs: Pose, sp = 2): Pose =>
  onBench(pose(SUPINE, DF_ARMS, legs, { rot: [0, salto, 0, 0], sp: [sp, 0, 0], ch: [2, 0, 0], nk: [8 + Math.max(0, -90 - salto) * 0.85, 0, 0] }));
const DF_STRAIGHT: Pose = sym({ hp: swing(0, -3), kn: 0, an: -40, to: 0 });
const DF_TUCKED: Pose = sym({ hp: swing(4, -3), kn: 115, an: -40, to: 0 });

/** lying, legs long and just off the bench */
const DF_LIE: Pose = dfAt(-90, sym({ hp: swing(8, -3), kn: 0, an: -40, to: 0 }), 4);
/** legs raised to vertical, lower back pressed down */
const DF_LEGS: Pose = dfAt(-92, sym({ hp: swing(90, -3), kn: 0, an: -40, to: 0 }), 6);
/** candlestick: hips over the shoulders, body straight up, weight on the upper back */
const DF_CANDLE: Pose = dfAt(-172, DF_STRAIGHT, 3);
const DF_CANDLE_SET: Pose = onBench(pose(DF_CANDLE, { rot: [0, -170, 0, 0], sp: [4, 0, 0], nk: [76, 0, 0] }), {});
/** straight body lowering, hinged only at the shoulders */
const DF_HIGH: Pose = dfAt(-145, DF_STRAIGHT, 3);
const DF_MID: Pose = dfAt(-125, DF_STRAIGHT, 3);
const DF_LOW: Pose = dfAt(-104, DF_STRAIGHT, 3);
/** the lowest a body with these legs goes: its feet a few centimetres above the bench */
const dfLowest = (legs: Pose, salto0: number): Pose => {
  const feet = (q: Pose) => {
    const j = fk(q);
    return Math.min(j.tipL[1], j.tipR[1], j.heelL[1], j.heelR[1]) - BENCH_H - 0.05;
  };
  return dfAt(solve((x) => feet(dfAt(x, legs, 3)), salto0, salto0 - 2), legs, 3);
};
/** tucked version: knees bent, hips open so the thighs stay in line with the trunk */
const DF_T_CANDLE: Pose = dfAt(-172, DF_TUCKED, 3);
const DF_T_MID: Pose = dfAt(-136, DF_TUCKED, 3);
const DF_T_LOW: Pose = dfLowest(DF_TUCKED, -112);
/** one leg straight, the other tucked with its thigh in line: one step longer than the tuck */
const DF_ONE: Pose = pose(DF_STRAIGHT, { knR: 115 });
const DF_O_CANDLE: Pose = dfAt(-172, DF_ONE, 3);
const DF_O_MID: Pose = dfAt(-132, DF_ONE, 3);
const DF_O_LOW: Pose = dfLowest(DF_ONE, -110);
/** knees pulled in to roll back up after a negative */
const DF_ROLL: Pose = dfAt(-112, sym({ hp: swing(120, -3), kn: 120, an: -40, to: 0 }), 10);

const gripsPins = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: GRIP_L },
  { limb: 'hR', from, to, at: GRIP_R },
  { limb: 'trunk', from, to, y: 'surface' },
];
const benchMotion = (id: string, name: string, keys: Motion['keys'], loop: 'cycle' | 'fade' = 'cycle', still = 0): Motion => ({
  id,
  name,
  view: 84,
  tilt: 10,
  loop,
  speed: 0.7,
  still,
  props: [BENCH],
  keys,
  contacts: gripsPins(0, keys[keys.length - 1].t + (keys[keys.length - 1].hold ?? 0)),
});

const DRAGON_FLAGS: Motion[] = [
  benchMotion('anchored-leg-raises', 'Anchored leg raises', [key(0, DF_LIE, { hold: 0.4 }), key(1.6, DF_LEGS, { hold: 0.4 }), key(3.8, DF_LIE)]),
  benchMotion('candlestick-hold', 'Candlestick hold', [key(0, DF_LEGS, { hold: 0.4 }), key(1.6, DF_CANDLE, { hold: 1.0 }), key(3.2, DF_CANDLE_SET, { hold: 0.8 }), key(4.6, DF_CANDLE, { hold: 0.2 }), key(6.0, DF_LEGS)], 'cycle', 2),
  benchMotion('tuck-dragon-flag', 'Tuck dragon flag negative', [key(0, DF_T_CANDLE, { hold: 0.5 }), key(2.8, DF_T_MID), key(5.5, DF_T_LOW, { hold: 0.4 }), key(6.9, DF_ROLL), key(8.4, DF_T_CANDLE)], 'cycle', 0),
  benchMotion('one-leg-dragon-flag', 'One-leg dragon flag negative', [key(0, DF_O_CANDLE, { hold: 0.5 }), key(2.8, DF_O_MID), key(5.5, DF_O_LOW, { hold: 0.4 }), key(6.9, DF_ROLL), key(8.4, DF_O_CANDLE)], 'cycle', 0),
  benchMotion('dragon-flag-negative', 'Dragon flag negative', [key(0, DF_CANDLE, { hold: 0.5 }), key(2.0, DF_HIGH), key(3.8, DF_MID), key(5.6, DF_LOW, { hold: 0.4 }), key(7.0, DF_ROLL), key(8.5, DF_CANDLE)], 'cycle', 0),
  benchMotion('dragon-flag', 'Dragon flag', [key(0, DF_CANDLE, { hold: 0.5 }), key(1.9, DF_HIGH), key(3.4, DF_MID), key(4.9, DF_LOW, { hold: 0.4 }), key(6.6, DF_MID), key(7.9, DF_HIGH), key(9.2, DF_CANDLE)], 'cycle', 2),
];

// ---------------------------------------------------------------- L-sits, V-sits and seated compression
// parallettes beside the hips: bars along z at x ±0.25, the wrists 5 cm above the grip (as on the dip bars)

const PAR_H = 0.13;
export const PAR = { kind: 'parallettes' as const, gap: 0.5, h: PAR_H };
export const PAR_WRIST: V3 = [0.25, PAR_H + 0.05, 0];
/** upright trunk, straight arms down beside the hips gripping, shoulders pushed down away from the ears, legs forward */
const SIT_BODY: Pose = pose(STAND, sym({ sh: [8, 90, 0], el: 0, pr: 0, hd: 0.9, sc: [-12, 4], hp: swing(90, -3), kn: 0, an: -38, to: 0 }), {
  pos: [0, 0.4, 0],
  rot: [0, 4, 0, 0],
  sp: [6, 0, 0],
  ch: [6, 0, 0],
  nk: [-6, 0, 0],
});
/** the same with the palms flat on the floor, fingers forward */
export const FLAT_SIT: Pose = pose(SIT_BODY, PALMS, sym({ sh: [8, 80, 0], pr: 88, wr: [80, 0] }));
/** straight legs ahead with the ankles `lift` metres above the hip joints */
export const legsAt = (lift: number): Res => (j) => [mid2(j, 'an', 1) - mid2(j, 'hp', 1) - lift];
/** knees pulled to the chest: the lowest point of the feet at footY (the hip angle absorbs it; the knee bend stays as posed) */
const tucked = (footY: number, s?: 'L' | 'R'): Res => (j) => {
  const sides = s ? [s] : ['L', 'R'];
  return [Math.min(...sides.flatMap((k) => [j[`heel${k}`][1], j[`tip${k}`][1], j[`ball${k}`][1] - 0.022])) - footY];
};
/**
 * a support hold on straight arms: wrists on their spot, the centre of mass `lean` ahead of the hands (the arm angle
 * and the body's place absorb it), then the leg rule; the trunk angle stays as posed unless 'rot.1' is in legVars
 */
export const supportOn = (p: Pose, wrist: V3, legVars: string[], legRes: Res, lean = 0): Pose =>
  fit(pose(p, sym({ el: 0 })), ['pos.1', 'pos.2', 'sh.0', 'sh.1', ...legVars], (j) => [
    j.wrL[0] - wrist[0],
    mid2(j, 'wr', 1) - wrist[1],
    mid2(j, 'wr', 2) - wrist[2],
    comOf(j)[2] - wrist[2] - lean,
    ...legRes(j),
  ]);
/**
 * sitting: the lowest torso point on the floor, wrists at x/y of `wrist` (and at its z when given, else wherever the
 * arm reaches). `seat` lifts this model's lowest torso point: the rig's seat reaches lower when it leans back
 */
export const seatedOn = (p: Pose, wrist: number[], vars: string[] = [], res: Res = none, seat = -0.004): Pose =>
  fit(
    p,
    ['pos.1', 'sh.0', 'sh.1', ...(wrist.length > 2 ? ['pos.2'] : []), ...vars],
    (j) => [
      j.wrL[0] - wrist[0],
      mid2(j, 'wr', 1) - wrist[1],
      ...(wrist.length > 2 ? [mid2(j, 'wr', 2) - wrist[2]] : []),
      lowest(j) - seat,
      ...res(j),
    ],
    ['torso'],
  );
export const gripPins = (from: number, to: number, w: V3 = PAR_WRIST): Contact[] => [
  { limb: 'hL', from, to, at: [w[0], w[1], w[2]] },
  { limb: 'hR', from, to, at: [-w[0], w[1], w[2]] },
];
const flatPins = (p: Pose, from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: floorHand(p, 'L'), flat: true, turn: 8 },
  { limb: 'hR', from, to, at: floorHand(p, 'R'), flat: true, turn: 8 },
];
export const anklePins = (p: Pose, from: number, to: number, side: ('L' | 'R')[] = ['L', 'R']): Contact[] =>
  side.map((s) => ({ limb: `f${s}` as const, from, to, at: pt(p, `an${s}`) }));

// on the parallettes
/** sitting between the parallettes, hands on the grips, elbows bent back */
const SEAT_PAR: Pose = seatedOn(
  pose(SIT_BODY, sym({ el: 60, sh: [20, 150, 0], sc: [0, 0] }), { rot: [0, -4, 0, 0], sp: [3, 0, 0], ch: [3, 0, 0] }),
  PAR_WRIST,
  ['el', 'hp.0'],
  (j) => [j.elL[0] - j.wrL[0] - 0.02, mid2(j, 'heel', 1) - 0.002],
  0.03,
);
const HEELS_Z = pt(SEAT_PAR, 'heelL')[2];
/** support lift-off: elbows locked, shoulders pushed down, hips up off the floor, heels where they were */
const LIFT_PAR: Pose = fit(pose(SEAT_PAR, sym({ el: 0, sc: [-14, 4] }), { rot: [0, 2, 0, 0] }), ['pos.1', 'pos.2', 'sh.0', 'sh.1', 'hp.0'], (j) => [
  j.wrL[0] - PAR_WRIST[0],
  mid2(j, 'wr', 1) - PAR_WRIST[1],
  mid2(j, 'wr', 2) - PAR_WRIST[2],
  mid2(j, 'heel', 1) - 0.002,
  mid2(j, 'heel', 2) - HEELS_Z,
]);
const ONE_FOOT: Pose = fit(pose(LIFT_PAR, { hpR: swing(120, -3), knR: 135, anR: -25 }), ['hpR.0'], tucked(0.06, 'R'));
const TUCK_PAR: Pose = supportOn(pose(SIT_BODY, sym({ hp: swing(125, -3), kn: 150, an: -12 })), PAR_WRIST, ['hp.0'], tucked(0.08), 0.0);
const TUCK_PAR_SET: Pose = supportOn(pose(TUCK_PAR, sym({ sc: [-16, 6], kn: 152 }), { sp: [7, 0, 0] }), PAR_WRIST, ['hp.0'], tucked(0.095), 0.0);
const L_PAR: Pose = supportOn(SIT_BODY, PAR_WRIST, ['hp.0'], legsAt(0), 0.0);
const L_PAR_SET: Pose = supportOn(pose(SIT_BODY, sym({ sc: [-16, 6], an: -44 }), { sp: [8, 0, 0], ch: [7, 0, 0] }), PAR_WRIST, ['hp.0'], legsAt(0.012), 0.0);
const ONE_LEG_PAR: Pose = supportOn(pose(SIT_BODY, { hpR: swing(125, -3), knR: 150, anR: -12 }), PAR_WRIST, ['hpL.0', 'hpR.0'], (j) => [j.anL[1] - j.hpL[1], ...tucked(0.08, 'R')(j)], 0.0);
export const V_PAR: Pose = supportOn(pose(SIT_BODY, sym({ hp: swing(120, -3), an: -44 }), { rot: [0, -20, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-10, 0, 0] }), PAR_WRIST, ['hp.0'], legsAt(0.64), 0.0);
/** feet-supported V-sit: heels on a box, hips lifted between the parallettes */
export const VS_H = 0.45;
export const V_SUPPORT: Pose = supportOn(pose(V_PAR, sym({ hp: swing(108, -3), an: -30 }), { rot: [0, -12, 0, 0] }), PAR_WRIST, ['hp.0'], (j) => [mid2(j, 'heel', 1) - VS_H - 0.002], 0.0);
export const VS_BOX = { kind: 'box' as const, z: pt(V_SUPPORT, 'heelL')[2] + 0.06, h: VS_H, w: 0.5, d: 0.3 };
const V_ONE: Pose = fit(pose(V_SUPPORT, { hpR: swing(122, -3), anR: -44 }), ['hpR.0'], (j) => [j.heelR[1] - VS_H - 0.16]);

// on the floor
/** floor L-sit: hands flat beside the hips, shoulders just ahead of the hands, hips and straight legs lifted */
const L_FLOOR: Pose = supportOn(pose(FLAT_SIT, sym({ sc: [-18, 6] })), [0.21, 0.033, 0], ['hp.0'], (j) => [mid2(j, 'heel', 1) - 0.065], 0.0);
/** sitting with straight legs, hands flat on the same spots beside the hips, elbows soft */
const SIT_FLOOR: Pose = fit(
  pose(FLAT_SIT, sym({ sh: [20, 40, 0], el: 20 }), { rot: [0, -12, 0, 0] }),
  ['pos.1', 'pos.2', 'sh.0', 'sh.1', 'el', 'hp.0'],
  (j) => {
    const w = pt(L_FLOOR, 'wrL');
    return [j.wrL[0] - w[0], mid2(j, 'wr', 1) - w[1], mid2(j, 'wr', 2) - w[2], lowest(j) + 0.004, j.pelvis[2] - pelvisOf(L_FLOOR)[2] - 0.06, mid2(j, 'heel', 1) - 0.002];
  },
  ['torso'],
);
const FLOOR_W = pt(SIT_FLOOR, 'wrL');
/** sitting, the trunk angle changed: hands and seat stay, the elbows give a little */
const reSit = (p: Pose, vars: string[], res: Res): Pose =>
  fit(p, ['pos.1', 'sh.0', 'sh.1', 'el', ...vars], (j) => [j.wrL[0] - FLOOR_W[0], mid2(j, 'wr', 1) - FLOOR_W[1], mid2(j, 'wr', 2) - FLOOR_W[2], lowest(j) + 0.004, ...res(j)], ['torso']);
const SIT_LIFT: Pose = reSit(pose(SIT_FLOOR, { rot: [0, -17, 0, 0] }), ['hp.0'], (j) => [mid2(j, 'heel', 1) - 0.14]);
/** straddle sit: legs wide on the floor, the trunk leaning a little forward, the hands flat on the floor between the thighs */
const STR_W: V3 = [0.09, 0.033, pelvisOf(SIT_FLOOR)[2] + 0.31];
const straddleSit = (p: Pose, heelY: number, wrist: V3 | null = STR_W): Pose =>
  fit(
    p,
    ['pos.1', 'hp.0', ...(wrist ? ['sh.0', 'sh.1', 'el'] : [])],
    (j) => [lowest(j) + 0.004, mid2(j, 'heel', 1) - heelY, ...(wrist ? [j.wrL[0] - wrist[0], mid2(j, 'wr', 1) - wrist[1], mid2(j, 'wr', 2) - wrist[2]] : [])],
    ['torso'],
  );
const STR_SIT: Pose = straddleSit(pose(SIT_FLOOR, sym({ hp: swing(86, 38), an: -30, sh: [48, -8, 0], el: 14, pr: 80 }), { rot: [0, 8, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-10, 0, 0] }), 0.004);
/** both legs up off the floor, the hands pressing, the seat still down */
const STR_LIFT: Pose = straddleSit(pose(STR_SIT, sym({ an: -40 }), { rot: [0, 4, 0, 0], sp: [17, 0, 0] }), 0.14);
/** on the way there: the legs sliding open, the hands lifted over the thighs */
const STR_HALF: Pose = straddleSit(pose(SIT_FLOOR, sym({ hp: swing(87, 17), an: -30, sh: [44, 8, 0], el: 34, pr: 70, wr: [40, 0] }), { rot: [0, -2, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], nk: [-8, 0, 0] }), 0.006, null);

/** knees pulled to the chest from sitting, feet off the floor, the seat still down */
const SIT_TUCK: Pose = reSit(pose(SIT_FLOOR, sym({ hp: swing(122, -3), kn: 135, an: -24 }), { rot: [0, -22, 0, 0], sp: [8, 0, 0], ch: [5, 0, 0] }), ['hp.0'], tucked(0.03));
const TUCK_FLOOR: Pose = supportOn(pose(FLAT_SIT, sym({ sc: [-18, 6], hp: swing(135, -3), kn: 155, an: -5 }), { rot: [0, -2, 0, 0], sp: [12, 0, 0], ch: [8, 0, 0] }), FLOOR_W, ['hp.0'], tucked(0.02), 0.0);

/** rear support: hands behind, body one straight line from shoulders to heels, face up */
const REAR: Pose = fit(
  pose(STAND, PALMS, LEGS_TOGETHER, sym({ sh: [-60, 10, 0], el: 0, pr: 88, wr: [80, 0], sc: [-8, -12] }), { pos: [0, 0.5, 0], rot: [0, -68, 0, 0], sp: [-2, 0, 0], ch: [-4, 0, 0], nk: [12, 0, 0] }),
  ['pos.1', 'pos.2', 'rot.1', 'sh.0'],
  (j) => [mid2(j, 'wr', 1) - 0.033, mid2(j, 'wr', 2), mid2(j, 'heel', 1) - 0.002, mid2(j, 'sh', 2) - mid2(j, 'wr', 2) - 0.03],
);
const REAR_W = pt(REAR, 'wrL');
const REAR_AN = pt(REAR, 'anL');
const REAR_DOWN: Pose = seatedOn(pose(REAR, sym({ hp: swing(70, -3) }), { rot: [0, -30, 0, 0] }), REAR_W, ['hp.0', 'rot.1', 'an'], (j) => [
  mid2(j, 'heel', 1) - 0.002,
  mid2(j, 'an', 1) - REAR_AN[1],
  mid2(j, 'an', 2) - REAR_AN[2],
]);

const sitMotion = (id: string, name: string, keys: Motion['keys'], contacts: Contact[], props: Motion['props'] = [PAR], view = 76): Motion => ({
  id,
  name,
  view,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 0,
  props,
  keys,
  contacts,
});

/** the seat on the floor over these spans (none while it is pressed up off it) */
const seatPins = (...spans: [number, number][]): Contact[] => spans.map(([from, to]) => ({ limb: 'trunk', from, to, y: 'floor' }));
const SITS: Motion[] = [
  // press up from the seat, lift the straight legs into the L, a long tight hold with a small press-down, and back
  sitMotion(
    'l-sit',
    'L-sit on parallettes',
    [key(0, LIFT_PAR, { hold: 0.5 }), key(1.5, L_PAR, { hold: 1.4 }), key(3.6, L_PAR_SET, { hold: 1.0 }), key(5.3, L_PAR, { hold: 0.3 }), key(6.6, LIFT_PAR)],
    [...gripPins(0, 6.6), ...anklePins(LIFT_PAR, 0, 0.55), ...anklePins(LIFT_PAR, 6.4, 6.6)],
  ),
  sitMotion(
    'tuck-lsit',
    'Tuck L-sit on parallettes',
    [key(0, LIFT_PAR, { hold: 0.5 }), key(1.4, TUCK_PAR, { hold: 1.2 }), key(3.2, TUCK_PAR_SET, { hold: 1.0 }), key(4.8, TUCK_PAR, { hold: 0.3 }), key(6.0, LIFT_PAR)],
    [...gripPins(0, 6.0), ...anklePins(LIFT_PAR, 0, 0.55), ...anklePins(LIFT_PAR, 5.8, 6.0)],
  ),
  sitMotion(
    'one-leg-lsit',
    'One-leg L-sit',
    [key(0, TUCK_PAR, { hold: 0.5 }), key(1.3, ONE_LEG_PAR, { hold: 1.8 }), key(4.0, TUCK_PAR, { hold: 0.4 }), key(5.3, mirror(ONE_LEG_PAR), { hold: 1.8 }), key(8.0, TUCK_PAR)],
    gripPins(0, 8.0),
  ),
  sitMotion(
    'support-lift-off',
    'Support lift-off',
    [key(0, SEAT_PAR, { hold: 0.6 }), key(1.3, LIFT_PAR, { hold: 1.2 }), key(3.4, SEAT_PAR)],
    [...gripPins(0, 3.4), ...anklePins(SEAT_PAR, 0, 3.4), { limb: 'trunk', from: 0, to: 0.55, y: 'floor' }, { limb: 'trunk', from: 3.3, to: 3.4, y: 'floor' }],
  ),
  sitMotion(
    'one-foot-tuck',
    'One-foot tuck',
    [key(0, LIFT_PAR, { hold: 0.4 }), key(1.1, ONE_FOOT, { hold: 1.0 }), key(2.8, LIFT_PAR, { hold: 0.4 }), key(3.9, mirror(ONE_FOOT), { hold: 1.0 }), key(5.6, LIFT_PAR)],
    [
      ...gripPins(0, 5.6),
      { limb: 'fL', from: 0, to: 3.22, at: pt(LIFT_PAR, 'anL') },
      { limb: 'fR', from: 0, to: 0.42, at: pt(LIFT_PAR, 'anR') },
      { limb: 'fR', from: 2.75, to: 5.6, at: pt(LIFT_PAR, 'anR') },
      { limb: 'fL', from: 5.55, to: 5.6, at: pt(LIFT_PAR, 'anL') },
    ],
  ),
  sitMotion(
    'floor-tuck-lsit',
    'Floor tuck L-sit',
    [key(0, SIT_TUCK, { hold: 0.5 }), key(1.3, TUCK_FLOOR, { hold: 2.4 }), key(4.8, SIT_TUCK)],
    [...flatPins(SIT_FLOOR, 0, 4.8), ...seatPins([0, 0.45], [4.75, 4.8])],
    [],
  ),
  sitMotion(
    'floor-lsit',
    'Floor L-sit',
    [key(0, SIT_FLOOR, { hold: 0.5 }), key(1.4, L_FLOOR, { hold: 2.4 }), key(4.9, SIT_FLOOR)],
    [...flatPins(SIT_FLOOR, 0, 4.9), ...anklePins(SIT_FLOOR, 0, 0.6), ...anklePins(SIT_FLOOR, 4.7, 4.9), ...seatPins([0, 0.45], [4.85, 4.9])],
    [],
  ),
  sitMotion(
    'seated-knee-tucks',
    'Seated knee tucks',
    [key(0, SIT_FLOOR, { hold: 0.4 }), key(1.2, SIT_TUCK, { hold: 0.7 }), key(2.8, SIT_FLOOR)],
    [...flatPins(SIT_FLOOR, 0, 2.8), ...anklePins(SIT_FLOOR, 0, 0.45), ...anklePins(SIT_FLOOR, 2.6, 2.8), ...seatPins([0, 2.8])],
    [],
  ),
  sitMotion(
    'seated-leg-lifts',
    'Seated straight-leg lifts',
    [key(0, SIT_FLOOR, { hold: 0.4 }), key(1.1, SIT_LIFT, { hold: 0.8 }), key(2.8, SIT_FLOOR)],
    [...flatPins(SIT_FLOOR, 0, 2.8), ...anklePins(SIT_FLOOR, 0, 0.45), ...anklePins(SIT_FLOOR, 2.6, 2.8), ...seatPins([0, 2.8])],
    [],
  ),
  sitMotion(
    // legs together with the hands beside the hips, then a straddle with the hands between the legs
    'compression-leg-lifts',
    'Compression leg lifts, pike and straddle',
    [
      key(0, SIT_FLOOR, { hold: 0.3 }),
      key(1.0, SIT_LIFT, { hold: 0.7 }),
      key(2.8, SIT_FLOOR, { hold: 0.2 }),
      key(3.7, STR_HALF),
      key(4.6, STR_SIT, { hold: 0.3 }),
      key(5.6, STR_LIFT, { hold: 0.7 }),
      key(7.4, STR_SIT, { hold: 0.2 }),
      key(8.3, STR_HALF),
      key(9.2, SIT_FLOOR),
    ],
    [
      ...flatPins(SIT_FLOOR, 0, 3.05),
      ...flatPins(SIT_FLOOR, 9.05, 9.2),
      { limb: 'hL', from: 4.45, to: 7.65, at: [STR_W[0], 0.03, STR_W[2]], flat: true, turn: 0 },
      { limb: 'hR', from: 4.45, to: 7.65, at: [-STR_W[0], 0.03, STR_W[2]], flat: true, turn: 0 },
      ...anklePins(SIT_FLOOR, 0, 0.35),
      ...anklePins(SIT_FLOOR, 2.7, 3.0),
      ...anklePins(SIT_FLOOR, 9.1, 9.2),
      ...anklePins(STR_SIT, 4.6, 4.95),
      ...anklePins(STR_SIT, 7.3, 7.6),
      ...seatPins([0, 9.2]),
    ],
    [],
    52,
  ),
  sitMotion('v-sit', 'V-sit', [key(0, L_PAR, { hold: 0.5 }), key(1.7, V_PAR, { hold: 2.2 }), key(4.8, L_PAR)], gripPins(0, 4.8), [PAR], 78),
  sitMotion('l-to-v', 'L-to-V raises', [key(0, L_PAR, { hold: 0.4 }), key(1.4, V_PAR, { hold: 0.5 }), key(3.1, L_PAR)], gripPins(0, 3.1), [PAR], 78),
  sitMotion(
    'supported-vsit',
    'Feet-supported V-sit',
    [key(0, V_SUPPORT, { hold: 1.0 }), key(1.8, V_ONE, { hold: 1.0 }), key(3.6, V_SUPPORT, { hold: 0.4 }), key(4.4, mirror(V_ONE), { hold: 1.0 }), key(6.2, V_SUPPORT)],
    [
      ...gripPins(0, 6.2),
      { limb: 'fL', from: 0, to: 4.02, at: pt(V_SUPPORT, 'anL') },
      { limb: 'fR', from: 0, to: 1.02, at: pt(V_SUPPORT, 'anR') },
      { limb: 'fR', from: 3.55, to: 6.2, at: pt(V_SUPPORT, 'anR') },
      { limb: 'fL', from: 6.15, to: 6.2, at: pt(V_SUPPORT, 'anL') },
    ],
    [PAR, VS_BOX],
    78,
  ),
  sitMotion(
    'rear-support',
    'Rear support hold',
    [key(0, REAR_DOWN, { hold: 0.4 }), key(1.4, REAR, { hold: 2.2 }), key(4.6, REAR_DOWN)],
    [...flatPins(REAR, 0, 4.6), ...anklePins(REAR, 0, 4.6)],
    [],
    84,
  ),
];

// ---------------------------------------------------------------- handstand shapes, walking and hopping on the hands
// every hand that bears weight is a flat pin; a hand that steps or hops leaves its pin, travels through a lifted key
// and lands on a new one (its direction is taken again when it lands)

const HS_WR_Y = pt(HS, 'wrL')[1];
const spot = (x: number, z: number, y = HS_WR_Y): V3 => [x, y, z];
/**
 * a handstand on straight arms with the wrists on wL and wR, the shoulders' midpoint shifted to x = comX (the weight
 * moves with them) and the centre of mass `ahead` toward the fingers of the hands' mean z; the body keeps the seed's
 * salto and rolls only as much as the arms need
 */
export const onTwo = (base: Pose, wL: V3, wR: V3, comX = (wL[0] + wR[0]) / 2, ahead = PALM): Pose => {
  // walked there in small steps from where the seed stands, so the solver stays on the nearby solution
  const j0 = fk(base);
  const [l0, r0, c0] = [j0.wrL, j0.wrR, comOf(j0)];
  const a0 = c0[2] - (l0[2] + r0[2]) / 2;
  const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
  let q = base;
  for (let k = 1; k <= 6; k++) {
    const u = k / 6;
    const L = [0, 1, 2].map((i) => lerp(l0[i], wL[i], u));
    const Rr = [0, 1, 2].map((i) => lerp(r0[i], wR[i], u));
    q = fit(q, ['pos.0', 'pos.1', 'pos.2', 'rot.2', ...ARM_VARS], (j) => [
      ...[0, 1, 2].flatMap((i) => [j.wrL[i] - L[i], j.wrR[i] - Rr[i]]),
      mid2(j, 'sh', 0) - lerp(c0[0], comX, u),
      comOf(j)[2] - (L[2] + Rr[2]) / 2 - lerp(a0, ahead, u),
    ]);
  }
  return q;
};
/**
 * hand s in the air, a fraction u of the way from `from` to `to` and `lift` above them; the other hand stays planted
 * on `plant` and takes the weight (the centre of mass `shift` of the way over it)
 */
const swingHand = (base: Pose, s: 'L' | 'R', plant: V3, from: V3, to: V3, u = 0.5, shift = 0.55, ahead = 0.05, lift = 0.05): Pose => {
  const o = other(s);
  const body = fit(base, ['pos.0', 'pos.1', 'pos.2', 'rot.1', 'rot.2', `sh${o}.0`, `sh${o}.1`], (j) => [
    ...[0, 1, 2].map((i) => j[`wr${o}`][i] - plant[i]),
    comOf(j)[0] - plant[0] * shift,
    comOf(j)[2] - plant[2] - ahead,
  ]);
  const w: V3 = [from[0] + (to[0] - from[0]) * u, from[1] + lift, from[2] + (to[2] - from[2]) * u];
  // the palm stays roughly level as the hand travels, fingers forward, as it was on the floor
  const up = handTo(pose(body, { [`el${s}`]: 10, [`wr${s}`]: [80, 0], [`hd${s}`]: 0.2 }), s, () => w);
  return fit(up, [`wr${s}.0`], (j) => [j[`kk${s}`][1] - j[`wr${s}`][1] - 0.005]);
};
type Step = { s: 'L' | 'R'; to: V3; turn?: number; dt?: number };
/**
 * a run of hand steps from (l0, r0): each step shifts the weight onto the standing hand, swings the other through the
 * air and puts it down; returns the keys and the hand pins (`body` gives the posture at each step)
 */
export const handSteps = (body: Pose, t0: number, l0: V3, r0: V3, steps: Step[], o: { dt?: number; ahead?: number; shift?: number; turn0?: [number, number] } = {}) => {
  const ahead = o.ahead ?? 0.06;
  const shift = o.shift ?? 0.55;
  const hands = { L: l0, R: r0 };
  const turn = { L: o.turn0?.[0] ?? 4, R: o.turn0?.[1] ?? 4 };
  const since = { L: 0, R: 0 };
  const keys: Motion['keys'] = [];
  const contacts: Contact[] = [];
  let t = t0;
  for (const st of steps) {
    const s = st.s;
    const k = other(s);
    const dt = st.dt ?? o.dt ?? 0.5;
    // weight onto the standing hand
    const mx = (hands.L[0] + hands.R[0]) / 2;
    keys.push(key(t, onTwo(body, hands.L, hands.R, mx + (hands[k][0] - mx) * shift * 0.6, ahead)));
    contacts.push({ limb: `h${s}`, from: since[s], to: t + 0.04, at: [hands[s][0], 0.03, hands[s][2]], flat: true, turn: turn[s] });
    keys.push(key(t + dt * 0.38, swingHand(body, s, hands[k], hands[s], st.to, 0.5, shift, ahead)));
    hands[s] = st.to;
    turn[s] = st.turn ?? 4;
    since[s] = t + dt * 0.72;
    t += dt * 0.72;
  }
  // the last hand down, the weight still a little toward it
  keys.push(key(t, onTwo(body, hands.L, hands.R, (hands.L[0] + hands.R[0]) / 2, ahead)));
  const end = { L: hands.L, R: hands.R, since, turn, t };
  return { keys, contacts, end };
};
export const closePins = (e: { L: V3; R: V3; since: { L: number; R: number }; turn: { L: number; R: number } }, to: number): Contact[] =>
  (['L', 'R'] as const).map((s) => ({ limb: `h${s}` as const, from: e.since[s], to, at: [e[s][0], 0.03, e[s][2]] as V3, flat: true, turn: e.turn[s] }));

// walking on the hands: a slight lean toward the fingers, short shoulder-width steps, the legs together and long
export const WALK_BODY: Pose = pose(HS_K, sym({ el: 3 }), { sp: [4, 0, 0], ch: [1, 0, 0] });
export const HX = pt(HS, 'wrL')[0];
const WALK_STEP = 0.15;
const WALK_SIDE = 0.12;
const WALK = (() => {
  const l0 = spot(HX, 0);
  const r0 = spot(-HX, 0);
  const steps: Step[] = [
    { s: 'R', to: spot(-HX, WALK_STEP) },
    { s: 'L', to: spot(HX, 2 * WALK_STEP) },
    { s: 'R', to: spot(-HX, 3 * WALK_STEP) },
    { s: 'L', to: spot(HX, 4 * WALK_STEP) },
    { s: 'R', to: spot(-HX, 4 * WALK_STEP) },
    // then to the side: the near hand reaches out, the other follows, twice
    { s: 'L', to: spot(HX + WALK_SIDE, 4 * WALK_STEP), dt: 0.8 },
    { s: 'R', to: spot(-HX + WALK_SIDE, 4 * WALK_STEP), dt: 0.8 },
    { s: 'L', to: spot(HX + 2 * WALK_SIDE, 4 * WALK_STEP), dt: 0.8 },
    { s: 'R', to: spot(-HX + 2 * WALK_SIDE, 4 * WALK_STEP), dt: 0.8 },
  ];
  const run = handSteps(WALK_BODY, 1.4, l0, r0, steps, { dt: 0.56, ahead: 0.075 });
  const t = run.end.t;
  const keys = [
    key(0, HS_K, { hold: 0.4 }),
    key(1.0, onTwo(WALK_BODY, l0, r0, 0, 0.07)),
    ...run.keys,
    key(t + 1.0, onTwo(HS_K, run.end.L, run.end.R, 2 * WALK_SIDE, PALM), { hold: 0.8 }),
  ];
  return { keys, contacts: [...run.contacts, ...closePins(run.end, t + 1.8)] };
})();

// two-hand hops: a shrug and a pop through the hips lift both hands, a short flight forward, a catch on straight arms
const HOP_BODY: Pose = pose(HS_K, sym({ el: 3 }), { sp: [3, 0, 0] });
const HOP_DIP: Pose = pose(HS_K, sym({ el: 4, sc: [8, 2] }), { sp: [6, 0, 0], ch: [2, 0, 0] });
const HOP_POP: Pose = pose(HS_K, sym({ el: 2, sc: [26, 2], hd: 0.15 }), { sp: [1, 0, 0], ch: [-1, 0, 0] });
const aimBoth = (p: Pose, d: V3): Pose => aimHand(aimHand(p, 'L', d), 'R', d);
const HOP_LEN = 0.1;
/** n hops from hands at z0 whose pins hold since s0, the first dip starting at t0; ends in a still handstand */
const hopRun = (t0: number, z0: number, s0: { L: number; R: number }, n: number) => {
  const keys: Motion['keys'] = [];
  const contacts: Contact[] = [];
  let since = s0;
  let z = z0;
  let t = t0;
  for (let i = 0; i < n; i++) {
    keys.push(key(t + 0.5, onTwo(HOP_DIP, spot(HX, z), spot(-HX, z), 0, 0.065)));
    contacts.push(...(['L', 'R'] as const).map((s) => ({ limb: `h${s}` as const, from: since[s], to: t + 0.62, at: [s === 'L' ? HX : -HX, 0.03, z] as V3, flat: true, turn: 4 })));
    // airborne: the hands 5 cm up, half way to the next spot
    keys.push(key(t + 0.78, aimBoth(onTwo(HOP_POP, spot(HX, z + HOP_LEN / 2, HS_WR_Y + 0.055), spot(-HX, z + HOP_LEN / 2, HS_WR_Y + 0.055), 0, 0.06), [0, -0.12, 1])));
    z += HOP_LEN;
    since = { L: t + 0.92, R: t + 0.92 };
    keys.push(key(t + 1.05, onTwo(HOP_BODY, spot(HX, z), spot(-HX, z), 0, 0.06)));
    t += 1.05;
  }
  keys.push(key(t + 0.9, onTwo(HS_K, spot(HX, z), spot(-HX, z), 0, PALM), { hold: 0.8 }));
  contacts.push(...(['L', 'R'] as const).map((s) => ({ limb: `h${s}` as const, from: since[s], to: t + 1.7, at: [s === 'L' ? HX : -HX, 0.03, z] as V3, flat: true, turn: 4 })));
  return { keys, contacts };
};
const HOPS = (() => {
  const run = hopRun(1.0, 0, { L: 0, R: 0 }, 3);
  return { keys: [key(0, HS_K, { hold: 0.4 }), key(1.0, onTwo(HOP_BODY, spot(HX, 0), spot(-HX, 0), 0, 0.065)), ...run.keys], contacts: run.contacts };
})();
/** both ways of moving on the hands: four small steps, the hands level, then two hops */
const WALK_HOPS = (() => {
  const l0 = spot(HX, 0);
  const r0 = spot(-HX, 0);
  const z = 3 * WALK_STEP;
  const walk = handSteps(WALK_BODY, 1.4, l0, r0, [
    { s: 'R', to: spot(-HX, WALK_STEP) },
    { s: 'L', to: spot(HX, 2 * WALK_STEP) },
    { s: 'R', to: spot(-HX, z) },
    { s: 'L', to: spot(HX, z) },
  ], { dt: 0.56, ahead: 0.075 });
  const t = walk.end.t + 0.7;
  const hops = hopRun(t, z, walk.end.since, 2);
  const keys = [
    key(0, HS_K, { hold: 0.4 }),
    key(1.0, onTwo(WALK_BODY, l0, r0, 0, 0.07)),
    ...walk.keys,
    key(t, onTwo(HOP_BODY, spot(HX, z), spot(-HX, z), 0, 0.065)),
    ...hops.keys,
  ];
  return { keys, contacts: [...walk.contacts, ...hops.contacts] };
})();

// hand width: a diamond (index fingers and thumbs close, fingers angled in), then the hands walk out to wide and back
const DIAMOND_X = 0.1;
const WIDE_X = 0.31;
const DIAMOND_BODY: Pose = pose(HS_K, sym({ sh: [150, 107, -40], el: 3 }), { sp: [3, 0, 0] });
const WIDTHS = (() => {
  const l0 = spot(DIAMOND_X, 0);
  const r0 = spot(-DIAMOND_X, 0);
  const DIA = onTwo(DIAMOND_BODY, l0, r0, 0, PALM);
  const out = handSteps(DIAMOND_BODY, 3.0, l0, r0, [
    { s: 'R', to: spot(-WIDE_X, 0), turn: 20 },
    { s: 'L', to: spot(WIDE_X, 0), turn: 20 },
  ], { dt: 0.7, ahead: PALM, shift: 0.6, turn0: [-28, -28] });
  const t1 = out.end.t;
  const WIDE = onTwo(pose(HS_K, sym({ el: 3 })), out.end.L, out.end.R, 0, PALM);
  const back = handSteps(WIDE, t1 + 2.4, out.end.L, out.end.R, [
    { s: 'L', to: l0, turn: -28 },
    { s: 'R', to: r0, turn: -28 },
  ], { dt: 0.7, ahead: PALM, shift: 0.45, turn0: [20, 20] });
  // the second run's pins start where the first run's end
  back.contacts[0].from = out.end.since.L;
  back.contacts[1].from = out.end.since.R;
  const t2 = back.end.t;
  const keys = [
    key(0, DIA, { hold: 0.6 }),
    key(1.6, onTwo(pose(DIAMOND_BODY, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), l0, r0, 0, 0.05), { hold: 0.4 }),
    key(2.6, DIA),
    ...out.keys,
    key(t1 + 0.4, WIDE, { hold: 0.6 }),
    key(t1 + 1.7, onTwo(pose(WIDE, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), out.end.L, out.end.R, 0, 0.05)),
    ...back.keys,
    key(t2 + 0.5, DIA),
  ];
  return { keys, contacts: [...out.contacts.slice(0, 2), ...back.contacts, ...closePins(back.end, t2 + 0.5)] };
})();

// fingertips: the palms lifted, the weight on spread, firm fingers; the balance point moves out to the finger pads
const FT_BODY: Pose = pose(HS_K, sym({ wr: [30, 0], hd: 0.3 }), { sp: [3, 0, 0] });
const onFingers = (p: Pose, ahead: number): Pose =>
  fit(p, ['pos.1', 'pos.2', 'rot.1', 'wr.0'], (j) => [mid2(j, 'kk', 1) - 0.098, mid2(j, 'wr', 1) - 0.168, mid2(j, 'wr', 2), comOf(j)[2] - mid2(j, 'kk', 2) - ahead]);
const FT_HS: Pose = onFingers(FT_BODY, 0.02);
const FT_SET: Pose = onFingers(pose(FT_BODY, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), 0.035);
const FT_BACK: Pose = onFingers(pose(FT_BODY, { sp: [2, 0, 0], ch: [-1, 0, 0] }), 0.005);
const FT_SPLIT: Pose = onFingers(pose(FT_BODY, splitLegs(64, 20), { sp: [5, 0, 0] }), 0.02);
const fingerPins = (p: Pose, from: number, to: number): Contact[] =>
  (['L', 'R'] as const).map((s) => {
    const k = pt(p, `kk${s}`);
    return { limb: `h${s}` as const, from, to, at: [k[0], 0.006, k[2] + 0.023] as V3, on: 'fingers' as const };
  });

// parallettes: the hands wrap the bars (fingers over the outside, thumbs inside), wrists straight over the grips
const PAR_HS_X = 0.2;
const PAR_HS_H = 0.13;
const PAR_HS = { kind: 'parallettes' as const, gap: 2 * PAR_HS_X, h: PAR_HS_H };
const PAR_GRIP_Y = PAR_HS_H + 0.05;
/** turn arm s about its long axis and set the wrist so the fingers point along d (wrapping a bar) */
const wrapHand = (p: Pose, s: 'L' | 'R', d: V3): Pose => {
  const u = scale(d, 1 / Math.hypot(...d));
  return fit(p, [`sh${s}.2`, `wr${s}.0`, `wr${s}.1`], (j) => {
    const h = sub(j[`kk${s}`], j[`wr${s}`]);
    const n = Math.hypot(...h);
    return [0, 1, 2].map((i) => h[i] / n - u[i]);
  });
};
const parGrip = (p: Pose): Pose => wrapHand(wrapHand(p, 'L', [1, -0.9, 0]), 'R', [-1, -0.9, 0]);
const PAR_BODY: Pose = pose(HS_K, sym({ pr: 0, hd: 0.85 }), { sp: [3, 0, 0] });
const parStand = (p: Pose, ahead: number): Pose => parGrip(onTwo(p, spot(PAR_HS_X, 0, PAR_GRIP_Y), spot(-PAR_HS_X, 0, PAR_GRIP_Y), 0, ahead));
const PAR_UP: Pose = parStand(PAR_BODY, 0.0);
const PAR_SET: Pose = parStand(pose(PAR_BODY, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), 0.012);
const PAR_SPLIT: Pose = parStand(pose(PAR_BODY, splitLegs(40, 34), { sp: [4, 0, 0] }), 0.0);
const parPins = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: [PAR_HS_X, PAR_GRIP_Y, 0] },
  { limb: 'hR', from, to, at: [-PAR_HS_X, PAR_GRIP_Y, 0] },
];

// bosu, flat side up: the hands as wide as the platform allows; the platform rocks, so the hips make small corrections
const BOSU_TOP = 0.245;
const BOSU_X = 0.235;
const BOSU_W = (s: 1 | -1, dz = 0): V3 => [s * BOSU_X, BOSU_TOP + HS_WR_Y, dz];
const BOSU_BODY: Pose = pose(HS_K, { sp: [3, 0, 0] });
const BOSU_HS: Pose = onTwo(BOSU_BODY, BOSU_W(1), BOSU_W(-1), 0, PALM);
const BOSU_L: Pose = onTwo(pose(BOSU_BODY, { hpL: swing(4, -1), hpR: swing(-2, -6) }), BOSU_W(1), BOSU_W(-1), 0.02, 0.035);
const BOSU_R: Pose = onTwo(pose(BOSU_BODY, { hpL: swing(-2, -6), hpR: swing(4, -1) }), BOSU_W(1), BOSU_W(-1), -0.02, 0.045);
const BOSU_SPLIT: Pose = onTwo(pose(BOSU_BODY, splitLegs(58, 24), { sp: [4, 0, 0] }), BOSU_W(1), BOSU_W(-1), 0, PALM);
const bosuPins = (from: number, to: number): Contact[] =>
  ([1, -1] as const).map((k) => ({ limb: (k === 1 ? 'hL' : 'hR') as 'hL' | 'hR', from, to, at: [k * BOSU_X, 0.03, 0] as V3, y: 'surface' as const, flat: true, turn: 6 }));

// scorpion: the knees bend and the feet travel over toward the head as the back arches and the shoulders open
/** open shoulders: the shoulders travel `open` metres toward the chest side of the wrists, the hands staying shoulder-width */
const openSh = (open: number): Res => (j) => [mid2(j, 'sh', 2) - mid2(j, 'wr', 2) + open, ...handsX(j)];
const SCORP_MID: Pose = stack(pose(HS_K, sym({ hp: swing(-18, -3), kn: 60, an: -40 }), { sp: [-14, 0, 0], ch: [-8, 0, 0], nk: [-24, 0, 0] }), 0.035, ['sh.0', 'sh.1'], openSh(0.02));
const SCORP: Pose = stack(pose(HS_K, sym({ hp: swing(-34, -3), kn: 105, an: -42 }), { sp: [-30, 0, 0], ch: [-16, 0, 0], nk: [-34, 0, 0] }), 0.03, ['sh.0', 'sh.1'], openSh(0.07));
const SCORP_SET: Pose = stack(pose(SCORP, sym({ kn: 115 }), { sp: [-33, 0, 0] }), 0.03, ['sh.0', 'sh.1'], openSh(0.075));

const SHAPES: Motion[] = [
  { id: 'handstand-walk-hops', name: 'Handstand walk and hops', view: 78, tilt: 6, loop: 'fade', speed: 0.6, still: 0, keys: WALK_HOPS.keys, contacts: WALK_HOPS.contacts },
  { id: 'handstand-walk', name: 'Handstand walk', view: 56, tilt: 8, loop: 'fade', speed: 0.6, still: 0, keys: WALK.keys, contacts: WALK.contacts },
  { id: 'handstand-hops', name: 'Two-hand handstand hops', view: 92, tilt: 6, loop: 'fade', speed: 0.6, still: 0, keys: HOPS.keys, contacts: HOPS.contacts },
  { id: 'diamond-wide-handstand', name: 'Diamond and wide-hand handstand', view: 20, tilt: 10, loop: 'cycle', speed: 0.6, still: 0, keys: WIDTHS.keys, contacts: WIDTHS.contacts },
  {
    id: 'fingertip-handstand',
    name: 'Fingertip handstand',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    // a short attempt: up through the split, the legs together, a few seconds on the finger pads, and down through the split
    keys: [key(0, FT_SPLIT, { hold: 0.3 }), key(1.4, FT_HS, { hold: 0.5 }), key(2.8, FT_SET, { hold: 0.4 }), key(3.9, FT_BACK), key(4.9, FT_HS, { hold: 0.2 }), key(6.2, FT_SPLIT)],
    contacts: fingerPins(FT_HS, 0, 6.2),
  },
  {
    id: 'parallette-handstand',
    name: 'Parallette handstand',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [PAR_HS],
    keys: [key(0, PAR_SPLIT, { hold: 0.3 }), key(1.3, PAR_UP, { hold: 0.6 }), key(2.8, PAR_SET, { hold: 0.6 }), key(4.2, PAR_UP, { hold: 0.3 }), key(5.4, PAR_SPLIT)],
    contacts: parPins(0, 5.4),
  },
  {
    id: 'bosu-handstand',
    name: 'Bosu handstand',
    view: 48,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'bosu', flip: true }],
    // one leg up first, the other follows it, the legs meet over the ball, then small corrections against the wobble
    keys: [
      key(0, BOSU_SPLIT, { hold: 0.3 }),
      key(1.4, BOSU_HS, { hold: 0.3 }),
      key(2.4, BOSU_L, { hold: 0.2 }),
      key(3.2, BOSU_HS, { hold: 0.2 }),
      key(4.1, BOSU_R, { hold: 0.2 }),
      key(5.0, BOSU_HS, { hold: 0.4 }),
      key(6.4, BOSU_SPLIT),
    ],
    contacts: bosuPins(0, 6.4),
  },
  {
    id: 'scorpion-handstand',
    name: 'Scorpion handstand',
    view: 92,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, HS_K, { hold: 0.8 }), key(1.6, SCORP_MID), key(2.8, SCORP, { hold: 0.6 }), key(4.2, SCORP_SET, { hold: 0.6 }), key(5.6, SCORP), key(6.8, SCORP_MID), key(8.0, HS_K)],
    contacts: handPins(0, 8.0),
  },
];


// ---------------------------------------------------------------- bent-arm floats, presses and transitions
// steep pike: feet walked in close so the hips are high over the hands; from its bottom the weight shifts forward
// until the feet float, then the legs rise over bent arms (bent-arm handstand) and the arms press to straight
const STEEP_FEET_Z = -0.55;
export const STEEP: Pose = levelFeet(onFloor(pose(PIKE_BODY, sym({ hp: swing(125, -3), an: 30 }), { rot: [0, 150, 0, 0] }), ['rot.1', 'hp.0', 'an'], both(feetAt(STEEP_FEET_Z), (j) => [mid2(j, 'heel', 1) - 0.03])));
const STEEP_HANDS = [pt(STEEP, 'wrL'), pt(STEEP, 'wrR')];
export const STEEP_MID: Pose = pikeDown(STEEP, STEEP_HANDS, 0.15, 0.06, -4, STEEP_FEET_Z);
export const STEEP_LOW: Pose = pikeDown(STEEP, STEEP_HANDS, 0.05, 0.2, 8, STEEP_FEET_Z);
const overSteep: Res = (j) => [comOf(j)[2] - STEEP_HANDS[0][2] - PALM];
/** the float: shoulders far past the hands, the feet a few centimetres up, the centre of mass over the palms */
export const BA_FLOAT: Pose = lowerTo(pose(STEEP_LOW, sym({ an: -30, to: 0 }), { sp: [10, 0, 0], nk: [10, 0, 0] }), STEEP_HANDS, 0.06, 0.25, ['hp.0'], both(overSteep, feetUp(0.04)));
/** legs rising over bent arms, the hips opening */
export const BA_RISE: Pose = lowerTo(pose(BA_FLOAT, sym({ hp: swing(62, -3), an: -40 }), { sp: [8, 0, 0] }), STEEP_HANDS, 0.055, 0.22, [], overSteep);
/** bent-arm handstand: elbows about 90 degrees, the head a few centimetres off the floor, legs straight up */
export const BA_HS: Pose = lowerTo(pose(HS_K, sym({ el: 80 }), { sp: [6, 0, 0], nk: [8, 0, 0] }), STEEP_HANDS, 0.05, 0.19, [], overSteep);
export const BA_SET: Pose = lowerTo(pose(HS_K, sym({ el: 80 }), { sp: [7.5, 0, 0], ch: [0.5, 0, 0], nk: [8, 0, 0] }), STEEP_HANDS, 0.05, 0.195, [], (j) => [comOf(j)[2] - STEEP_HANDS[0][2] - PALM - 0.008]);
/** pressing up: the head rises back between the hands */
export const BA_MID: Pose = lowerTo(pose(HS_K, { sp: [4, 0, 0], nk: [-2, 0, 0] }), STEEP_HANDS, 0.18, 0.09, [], overSteep);
export const BA_TOP: Pose = lowerTo(pose(HS_K, sym({ el: 3 }), { sp: [3, 0, 0] }), STEEP_HANDS, pt(HS_K, 'headTop')[1] - 0.004, null, [], overSteep);
export const steepFeet = (from: number, to: number) => pikeFeetPins(STEEP, from, to);
const steepHands = (from: number, to: number) => flatHands(STEEP, from, to);

// clapping handstand push-up: an explosive press from the bottom, the hands leave the floor and clap, the catch on slightly bent arms
const CLAP_DRIVE: Pose = lowerTo(pose(HS_K, { sp: [3, 0, 0], nk: [-6, 0, 0] }), FREE_HANDS, 0.24, 0.07, [], overPalms);
const CLAP_OFF: Pose = onTwo(pose(HS_K, sym({ el: 6, sc: [26, 2] }), { sp: [2, 0, 0] }), FREE_HANDS[0], FREE_HANDS[1], 0, PALM);
const CLAP_UP: Pose = (() => {
  const b = pose(CLAP_OFF, { pos: [CLAP_OFF.pos![0], CLAP_OFF.pos![1] + 0.085, CLAP_OFF.pos![2]] });
  const l = handTo(pose(b, sym({ el: 20, pr: 0, wr: [10, 0], hd: 0.1 })), 'L', (j) => [0.025, j.shL[1] - 0.46, 0.0]);
  return handTo(l, 'R', (j) => [-0.025, j.shR[1] - 0.46, 0.0]);
})();
const CLAP_CATCH: Pose = lowerTo(pose(HS_K, sym({ el: 14 }), { sp: [3, 0, 0], nk: [-10, 0, 0] }), FREE_HANDS, 0.27, null, [], overPalms);

// pike press, legs together: from a standing pike with the feet close behind the hands
const PK_BODY: Pose = pose(PRESS_BODY, sym({ sh: [128, 30, -60], hp: swing(150, -3), an: -30, to: 30 }), { rot: [0, 128, 0, 0] });
const PK_FEET_Z = -0.27;
const PK_STAND: Pose = levelFeet(onFloor(PK_BODY, ['rot.1', 'hp.0', 'sh.0', 'sh.1'], both(feetOn(PK_FEET_Z), shouldersAt(0.05), handsX)));
const PK_LEAN: Pose = levelFeet(onFloor(pose(PK_STAND, sym({ sc: [18, 4] })), ['rot.1', 'hp.0', 'sh.0', 'sh.1'], both(feetOn(PK_FEET_Z), shouldersAt(0.17), handsX)));
const PK_FLOAT: Pose = stack(
  pose(PK_LEAN, sym({ hp: swing(150, -3), an: -40, to: 0 }), { sp: [10, 0, 0], ch: [6, 0, 0] }),
  PALM,
  ['sh.0', 'sh.1', 'hp.0'],
  both(handsX, (j) => [mid2(j, 'ball', 2) - PK_FEET_Z - 0.04], feetUp(0.04)),
);
const PK_MID: Pose = pressOn(pose(PK_FLOAT, sym({ sh: [150, 95, -60], hp: swing(98, -3), an: -42 }), { sp: [8, 0, 0] }), 0.08, []);
const PK_HIGH: Pose = pressOn(pose(HS_B, sym({ hp: swing(42, -3) }), { sp: [5, 0, 0] }), 0.035, []);
const [PK_R1, PK_RISE, PK_R3] = [0.25, 0.5, 0.75].map((u) => tween(PK_FLOAT, PK_MID, u));

// momentum press: from the straddle lean a small knee dip and a hop off the toes carry the hips up over the hands
const MP_DIP: Pose = levelFeet(onFloor(pose(PR_LEAN, sym({ el: 4, kn: 36, an: 6 })), ['rot.1', 'hp.0', 'sh.0', 'sh.1'], both(feetOn(PRESS_FEET_Z), shouldersAt(0.11), handsX)));
const MP_AIR: Pose = onFloor(pose(tween(PR_FLOAT, PR_MID, 0.35), sym({ el: 5 })), ['sh.0', 'sh.1'], handsX);

// frog stand (crow): bent arms, the knees resting on the backs of the upper arms just above the elbows, feet up
const FROG_BODY: Pose = pose(TUCK_BODY, sym({ sh: [100, 20, -60], el: 40, hp: swing(128, 32), kn: 140, an: -30, to: 0 }), { rot: [0, 118, 0, 0], sp: [18, 0, 0], ch: [8, 0, 0], nk: [-12, 0, 0] });
export const FROG: Pose = onFloor(FROG_BODY, ['rot.1', 'sh.0', 'sh.1', 'el', 'hp.0', 'hp.1'], both(handsX, (j) => [
  comOf(j)[2] - PALM,
  j.knL[1] - j.elL[1] - 0.06,
  j.knL[2] - j.elL[2] + 0.01,
  j.knL[0] - j.elL[0] - 0.05,
]));
/** knees peeling off the arms, hips rising toward the stack, arms straightening */
export const FROG_LIFT: Pose = onFloor(pose(FROG, sym({ el: 16, hp: swing(130, 8), kn: 140 }), { sp: [14, 0, 0] }), ['rot.1', 'sh.0', 'sh.1'], both(handsX, (j) => [comOf(j)[2] - PALM]));
const FROG_FEET = (from: number, to: number) => [ballPin(TP_SQUAT, 'L', from, to), ballPin(TP_SQUAT, 'R', from, to)];

// one-arm handstand, closing the straddle: the legs come together overhead and the free hand goes to the hip
const OAH_MIDLEGS: Pose = oneArm(pose(STRADDLE_HS, straddle(30), { sp: [4, 0, 0] }), 'L', freeArm('R'), 0.03);
const OAH_CLOSED: Pose = oneArm(handOnHip(pose(STRADDLE_HS, straddle(3), { sp: [3.5, 0, 0] }), 'R'), 'L', {}, 0.03);
const OAH_CLOSED_SET: Pose = oneArm(handOnHip(pose(STRADDLE_HS, straddle(3), { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), 'R'), 'L', {}, 0.022);

// fingertip helper: from three fingers out to the side to a single fingertip that barely touches
/** one fingertip: nearly all the weight over the working hand, the helper only just touching */
export const OFFSET_FAR: Pose = helperOn(offsetBody(0.9, 0.032, 53), 0.072, 0.544);
const OFFSET_SLIDE: Pose = aimHand(armTo(pose(offsetBody(0.97, 0.03, 53), { prR: 80, wrR: OFFSET.wrR, hdR: 0.6 }), 'R', add(scale(add(pt(OFFSET, 'wrR'), pt(OFFSET_FAR, 'wrR')), 0.5), [0, 0.05, 0]), [0, 1, -0.3]), 'R', HELP_DIR);

// forearm stand to handstand: a kick from the hips, and at the light moment the elbows leave the floor and the arms press straight
const FS_HANDS_AT = [pt(FS_UP, 'wrL'), pt(FS_UP, 'wrR')];
const overFs: Res = (j) => [comOf(j)[2] - FS_HANDS_AT[0][2] - PALM];
const FS_KICK: Pose = fsBal(pose(FS_UP, sym({ hp: swing(34, -3) }), { sp: [8, 0, 0] }));
const FH_LOW: Pose = lowerTo(pose(HS_K, sym({ el: 95 }), { sp: [2, 0, 0], nk: [-6, 0, 0] }), FS_HANDS_AT, 0.06, 0.08, [], overFs);
const FH_MID: Pose = lowerTo(pose(HS_K, sym({ el: 50 }), { sp: [3, 0, 0], nk: [-8, 0, 0] }), FS_HANDS_AT, 0.17, 0.17, [], overFs);
const FH_TOP: Pose = onTwo(pose(HS_K, sym({ el: 3 })), [FS_HANDS_AT[0][0], HS_WR_Y, FS_HANDS_AT[0][2]], [FS_HANDS_AT[1][0], HS_WR_Y, FS_HANDS_AT[1][2]], 0, PALM);
const FH_SET: Pose = onTwo(pose(HS_K, sym({ el: 3 }), { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), [FS_HANDS_AT[0][0], HS_WR_Y, FS_HANDS_AT[0][2]], [FS_HANDS_AT[1][0], HS_WR_Y, FS_HANDS_AT[1][2]], 0, 0.05);
const fsHands = (from: number, to: number) => handPinsOf(FS_UP, from, to, ['L', 'R'], 2);
const fsElbows = (from: number, to: number, y = 0.04): Contact[] =>
  (['L', 'R'] as const).map((s) => ({ limb: `e${s}` as const, from, to, at: [pt(FS_UP, `el${s}`)[0], y, pt(FS_UP, `el${s}`)[2]] as V3 }));

const TRANSITIONS: Motion[] = [
  {
    id: 'pike-lift-off',
    name: 'Pike lift-off',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: unwrap([key(0, STEEP, { hold: 0.4 }), key(1.3, STEEP_MID), key(2.3, STEEP_LOW, { hold: 0.2 }), key(3.5, BA_FLOAT, { hold: 1.0 }), key(5.6, STEEP_LOW, { hold: 0.2 }), key(6.6, STEEP_MID), key(7.6, STEEP)]),
    contacts: [...steepHands(0, 7.6), ...steepFeet(0, 2.55), ...steepFeet(5.6, 7.6)],
  },
  {
    id: 'bent-arm-handstand',
    name: 'Bent-arm handstand',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: unwrap([
      key(0, STEEP, { hold: 0.4 }),
      key(1.3, STEEP_MID),
      key(2.3, STEEP_LOW, { hold: 0.2 }),
      key(3.5, BA_FLOAT, { hold: 0.3 }),
      key(4.7, BA_RISE),
      key(5.8, BA_HS, { hold: 0.8 }),
      key(7.4, BA_SET, { hold: 0.8 }),
      key(8.9, BA_HS, { hold: 0.2 }),
      key(10.1, BA_RISE),
      key(11.2, BA_FLOAT, { hold: 0.2 }),
      key(12.4, STEEP_LOW, { hold: 0.2 }),
      key(13.4, STEEP_MID),
      key(14.4, STEEP),
    ]),
    contacts: [...steepHands(0, 14.4), ...steepFeet(0, 2.55), ...steepFeet(12.4, 14.4)],
  },
  {
    id: 'bent-arm-press',
    name: 'Bent-arm press to handstand',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: unwrap([
      key(0, STEEP, { hold: 0.4 }),
      key(1.3, STEEP_MID),
      key(2.3, STEEP_LOW, { hold: 0.2 }),
      key(3.5, BA_FLOAT, { hold: 0.3 }),
      key(4.7, BA_RISE),
      key(5.8, BA_HS, { hold: 0.3 }),
      key(7.0, BA_MID),
      key(8.0, BA_TOP, { hold: 1.2 }),
      key(10.2, BA_MID),
      key(11.3, BA_HS, { hold: 0.2 }),
      key(12.5, BA_RISE),
      key(13.6, BA_FLOAT, { hold: 0.2 }),
      key(14.8, STEEP_LOW, { hold: 0.2 }),
      key(15.8, STEEP_MID),
      key(16.8, STEEP),
    ]),
    contacts: [...steepHands(0, 16.8), ...steepFeet(0, 2.55), ...steepFeet(14.8, 16.8)],
  },
  {
    id: 'clap-hspu',
    name: 'Clapping handstand push-up',
    view: 92,
    tilt: 6,
    loop: 'cycle',
    speed: 0.5,
    still: 0,
    keys: unwrap([
      key(0, HS_K, { hold: 0.5 }),
      key(1.5, FREE_MID),
      key(2.4, FREE_LOW, { hold: 0.25 }),
      key(2.95, CLAP_DRIVE),
      key(3.2, CLAP_OFF),
      key(3.38, CLAP_UP),
      key(3.56, CLAP_OFF),
      key(3.86, CLAP_CATCH),
      key(4.6, HS_K, { hold: 0.6 }),
      key(5.6, HS_K),
    ]),
    contacts: [...flatHands(HS_K, 0, 3.12), ...flatHands(HS_K, 3.58, 5.6)],
  },
  {
    id: 'pike-press',
    name: 'Pike press to handstand',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: unwrap([
      key(0, PK_STAND, { hold: 0.5 }),
      key(1.4, PK_LEAN, { hold: 0.3 }),
      key(2.8, PK_FLOAT, { hold: 0.2 }),
      key(3.4, PK_R1),
      key(3.8, PK_RISE),
      key(4.2, PK_R3),
      key(4.7, PK_MID),
      key(5.9, PK_HIGH),
      key(7.0, PR_HS, { hold: 0.6 }),
      key(8.0, PR_HS_SET, { hold: 0.4 }),
      key(9.0, PR_HS, { hold: 0.2 }),
      key(10.2, PK_HIGH),
      key(11.4, PK_MID),
      key(11.88, PK_R3),
      key(12.3, PK_RISE),
      key(12.72, PK_R1),
      key(13.2, PK_FLOAT, { hold: 0.2 }),
      key(14.5, PK_LEAN, { hold: 0.2 }),
      key(15.6, PK_STAND),
    ]),
    contacts: [...flatHands(PK_STAND, 0, 15.6), ballPin(PK_STAND, 'L', 0, 1.8), ballPin(PK_STAND, 'R', 0, 1.8), ballPin(PK_STAND, 'L', 14.5, 15.6), ballPin(PK_STAND, 'R', 14.5, 15.6)],
  },
  {
    id: 'momentum-press',
    name: 'Momentum press',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: unwrap([
      key(0, PR_STAND, { hold: 0.5 }),
      key(1.4, PR_LEAN, { hold: 0.3 }),
      key(2.3, MP_DIP, { hold: 0.1 }),
      key(2.75, MP_AIR),
      key(3.0, pose(PR_R3, sym({ el: 2 }))),
      key(3.25, PR_MID),
      key(4.3, PR_TOP, { hold: 0.3 }),
      key(5.5, PR_HS, { hold: 1.0 }),
      key(7.3, PR_TOP, { hold: 0.2 }),
      key(8.9, PR_MID),
      key(9.32, PR_R3),
      key(9.7, PR_RISE),
      key(10.08, PR_R1),
      key(10.5, PR_FLOAT),
      key(11.7, PR_LEAN, { hold: 0.2 }),
      key(12.7, PR_STAND),
    ]),
    contacts: [...flatHands(PR_STAND, 0, 12.7), ballPin(PR_STAND, 'L', 0, 2.5), ballPin(PR_STAND, 'R', 0, 2.5), ballPin(PR_STAND, 'L', 11.6, 12.7), ballPin(PR_STAND, 'R', 11.6, 12.7)],
  },
  {
    id: 'frog-tuck-lift',
    name: 'Frog to tuck lift',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: unwrap([
      key(0, TP_SQUAT, { hold: 0.4 }),
      key(1.2, TP_LEAN),
      key(2.2, FROG, { hold: 0.8 }),
      key(3.8, FROG_LIFT),
      key(4.9, TP_TUCK, { hold: 0.8 }),
      key(6.6, FROG_LIFT),
      key(7.6, FROG, { hold: 0.5 }),
      key(8.7, TP_LEAN),
      key(9.6, TP_SQUAT),
    ]),
    contacts: [...flatHands(TP_SQUAT, 0, 9.6), ...FROG_FEET(0, 1.6), ...FROG_FEET(8.4, 9.6)],
  },
  {
    id: 'crow-to-handstand',
    name: 'Crow to handstand',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: unwrap([
      key(0, TP_SQUAT, { hold: 0.4 }),
      key(1.2, TP_LEAN),
      key(2.2, FROG, { hold: 0.8 }),
      key(3.8, FROG_LIFT),
      key(4.9, TP_TUCK, { hold: 0.2 }),
      key(6.0, TP_OPEN),
      key(7.2, PR_HS, { hold: 0.8 }),
      key(8.6, PR_HS_SET, { hold: 0.4 }),
      key(9.6, PR_HS, { hold: 0.2 }),
      key(10.8, TP_OPEN),
      key(11.9, TP_TUCK, { hold: 0.2 }),
      key(13.0, FROG_LIFT),
      key(14.0, FROG, { hold: 0.4 }),
      key(15.1, TP_LEAN),
      key(16.0, TP_SQUAT),
    ]),
    contacts: [...flatHands(TP_SQUAT, 0, 16.0), ...FROG_FEET(0, 1.6), ...FROG_FEET(14.8, 16.0)],
  },
  {
    id: 'candlestick-one-arm-handstand',
    name: 'Candlestick one-arm handstand',
    view: 4,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [
      key(0, STRADDLE_HS, { hold: 0.4 }),
      key(1.4, SHIFT_L, { hold: 0.3 }),
      key(2.2, OAH_PEEL),
      key(2.9, OAH, { hold: 0.5 }),
      key(4.2, OAH_MIDLEGS),
      key(5.4, OAH_CLOSED, { hold: 0.8 }),
      key(6.9, OAH_CLOSED_SET, { hold: 0.6 }),
      key(8.2, OAH_CLOSED, { hold: 0.2 }),
      key(9.4, OAH_MIDLEGS),
      key(10.6, OAH, { hold: 0.2 }),
      key(11.4, OAH_PEEL),
      key(12.0, SHIFT_L, { hold: 0.2 }),
      key(13.2, STRADDLE_HS),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 13.2, at: floorHand(STRADDLE_HS, 'L'), flat: true, turn: 4 },
      { limb: 'hR', from: 0, to: 1.95, at: floorHand(STRADDLE_HS, 'R'), flat: true, turn: 4 },
      { limb: 'hR', from: 12.0, to: 13.2, at: floorHand(STRADDLE_HS, 'R'), flat: true, turn: 4 },
    ],
  },
  {
    id: 'fingertip-offset-handstand',
    name: 'Offset handstand, one fingertip',
    view: 4,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [key(0, OFFSET, { hold: 1.0 }), key(1.6, OFFSET_SLIDE), key(2.3, OFFSET_FAR, { hold: 1.6 }), key(4.6, OFFSET_SLIDE), key(5.3, OFFSET, { hold: 0.4 }), key(6.2, OFFSET)],
    contacts: [
      { limb: 'hL', from: 0, to: 6.2, at: floorHand(OFFSET, 'L'), flat: true, turn: 4 },
      { limb: 'hR', from: 0, to: 1.05, at: HELP_TIP, on: 'fingers' },
      { limb: 'hR', from: 2.3, to: 3.9, at: tipOf(OFFSET_FAR, 'R'), on: 'fingers' },
      { limb: 'hR', from: 5.3, to: 6.2, at: HELP_TIP, on: 'fingers' },
    ],
  },
  {
    id: 'forearm-to-handstand',
    name: 'Forearm stand to handstand',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: unwrap([
      key(0, FS_UP, { hold: 0.8 }),
      key(1.6, FS_KICK),
      key(2.05, FS_UP),
      key(2.35, FH_LOW),
      key(2.75, FH_MID),
      key(3.3, FH_TOP, { hold: 0.8 }),
      key(4.8, FH_SET, { hold: 0.4 }),
      key(5.8, FH_TOP, { hold: 0.2 }),
      key(7.0, FH_MID),
      key(7.8, FH_LOW),
      key(8.4, FS_UP),
    ]),
    contacts: [...fsHands(0, 8.4), ...fsElbows(0, 2.15), ...fsElbows(8.25, 8.4)],
  },
];


// ---------------------------------------------------------------- chest-to-wall walk-up
// from a push-up with the feet against the wall, the feet walk up the wall and the hands walk back toward it, one limb
// at a time (moving pins: each hand or foot lifts, travels and lands while the other three hold), into the chest-to-wall
// handstand, then the same way back down
const WW_WALL = WALL_C;
const WW_FOOT_Z = WW_WALL + 0.025;
/** the toes bent back along the wall: their tips just off it */
const WW_TOE_Z = WW_WALL + 0.028;
/** the toe bend (searched in its range, where the tips move away from the wall as the toes bend up) that lays them along the wall */
const toesOnWall = (p: Pose, off = 0): Pose => {
  let q = p;
  for (const s of ['L', 'R'] as const) {
    const gap = (to: number) => fk({ ...q, [`to${s}`]: to }, [])[`tip${s}`][2] - WW_TOE_Z - off;
    let [lo, hi] = [-45, 100];
    if (gap(lo) >= 0) hi = lo;
    else if (gap(hi) <= 0) lo = hi;
    for (let k = 0; k < 30 && hi - lo > 0.01; k++) {
      const m = (lo + hi) / 2;
      if (gap(m) < 0) lo = m;
      else hi = m;
    }
    q = { ...q, [`to${s}`]: (lo + hi) / 2 };
  }
  return q;
};
/** past this the heel comes off the wall and the feet stay on their balls */
const WW_AN_MAX = 25;
/** how far the hands start from the wall line (z), the zero of the walk's progress measure */
const WW_H0 = 1.23;
/**
 * a stage of the walk, fitted from the one before: shoulders over the hands (leaning `lean` toward the wall), the
 * hips piked by `hp`, the balls of the feet on the wall, and progress `c` = foot height + how far the hands have
 * come in. Early on the progress is mostly the feet climbing, later mostly the hands walking in, as it is for a
 * real athlete. The soles stay flat on the wall until the ankle would point past WW_AN_MAX.
 */
const wallStage = (seed: Pose, c: number, lean: number, hp: number): Pose => {
  const res = (heel: boolean) => (j: Joints) => [
    mid2(j, 'wr', 1) - WR_Y,
    mid2(j, 'sh', 2) - mid2(j, 'wr', 2) + lean,
    j.wrL[0] - HX,
    mid2(j, 'ball', 2) - WW_FOOT_Z,
    mid2(j, 'ball', 1) + (WW_H0 - mid2(j, 'wr', 2)) - c,
    ...(heel ? [mid2(j, 'heel', 2) - WW_WALL - 0.02] : []),
  ];
  let p = fit(pose(seed, sym({ hp: [hp, -2, 0] })), ['pos.1', 'pos.2', 'rot.1', 'sh.0', 'sh.1', 'an'], res(true));
  if ((p.anL ?? 0) > WW_AN_MAX) p = fit(pose(p, sym({ an: WW_AN_MAX })), ['pos.1', 'pos.2', 'rot.1', 'sh.0', 'sh.1'], res(false));
  return toesOnWall(levelFeet(p));
};
/** a push-up with the feet low on the wall */
const WW_BODY: Pose = pose(HS_BODY, sym({ el: 8, sh: [90, 20, -60], hp: [5, -2, 0], kn: 8, an: 0, to: 30 }), { rot: [0, 85, 0, 0], pos: [0, 0.5, 0.45], sp: [2, 0, 0], nk: [-6, 0, 0] });
/** ten stages: the feet climb about 29 cm at first and 11 cm at the end, the hands come in 2 cm at first and 16 cm at the end */
const WW_N = 10;
const WW_STAGES: Pose[] = Array.from({ length: WW_N }).reduce<Pose[]>((out, _, k) => {
  const u = k / (WW_N - 1);
  const hp = 4 + 30 * Math.sin(Math.PI * Math.min(1, u * 0.8));
  return [...out, wallStage(out[out.length - 1] ?? WW_BODY, 0.25 + 2.45 * u, 0.03 * Math.sin(Math.PI * u), hp)];
}, []);
/** the top: the chest-to-wall handstand with a soft lock in the elbows (the hands are still walking) */
const WW_TOP: Pose = toWall(pose(HS_B, sym({ el: 8 }), { sp: [2, 0, 0] }));
/** one hand step from the top: the feet come off the wall for a moment as the ankles turn from flexed to pointed */
const WW_NEAR: Pose = levelFeet(
  fit(pose(WW_STAGES[WW_N - 1], sym({ an: -10, el: 6, to: 0 })), ['pos.1', 'pos.2', 'rot.1', 'sh.0', 'sh.1', 'hp.0'], (j) => [
    mid2(j, 'wr', 1) - WR_Y,
    mid2(j, 'wr', 2) - (pt(WW_STAGES[WW_N - 1], 'wrL')[2] + pt(WW_TOP, 'wrL')[2]) / 2,
    j.wrL[0] - HX,
    mid2(j, 'ball', 2) - WW_FOOT_Z - 0.05,
    mid2(j, 'sh', 2) - mid2(j, 'wr', 2),
  ]),
);
/** from the fourth stage on the hands walk in first (that lifts the hips) and the feet follow: the legs could not reach higher before */
const wwHandsFirst = (i: number) => i >= 3;
type WallLimb = 'hL' | 'hR' | 'fL' | 'fR';
/** where each limb is on its line: the hands' z on the floor, the feet's height on the wall */
type WallState = Record<WallLimb, number>;
const wallState = (p: Pose): WallState => ({ hL: pt(p, 'wrL')[2], hR: pt(p, 'wrR')[2], fL: pt(p, 'ballL')[1], fR: pt(p, 'ballR')[1] });
/** the body over any mix of old and new spots (each side's arm and leg on its own, no roll or turn of the body) */
const wallFit = (seed: Pose, st: WallState): Pose => {
  const heel = { L: (seed.anL ?? 0) < WW_AN_MAX - 0.5, R: (seed.anR ?? 0) < WW_AN_MAX - 0.5 };
  const vars = ['pos.1', 'pos.2', 'rot.1', 'shL.0', 'shL.1', 'shR.0', 'shR.1', 'hpL.0', 'hpR.0', ...(heel.L ? ['anL'] : []), ...(heel.R ? ['anR'] : [])];
  const p = fit(seed, vars, (j) => [
    j.wrL[1] - WR_Y,
    j.wrR[1] - WR_Y,
    j.wrL[2] - st.hL,
    j.wrR[2] - st.hR,
    j.wrL[0] - HX,
    j.wrR[0] + HX,
    j.ballL[2] - WW_FOOT_Z,
    j.ballR[2] - WW_FOOT_Z,
    j.ballL[1] - st.fL,
    j.ballR[1] - st.fR,
    ...(heel.L ? [j.heelL[2] - WW_WALL - 0.02] : []),
    ...(heel.R ? [j.heelR[2] - WW_WALL - 0.02] : []),
  ]);
  return toesOnWall(p);
};
/** the order the limbs step in from stage i to i + 1 and when each starts (s from the stage's start) */
const wwSteps = (i: number): [WallLimb, number][] =>
  wwHandsFirst(i) ? [['hR', 0], ['hL', 0.46], ['fL', 0.92], ['fR', 1.38]] : [['fL', 0], ['fR', 0.46], ['hR', 0.92], ['hL', 1.38]];
/** how long a step takes: a foot leaving the wall goes a little slower than a hand */
const wwDur = (limb: WallLimb) => (limb[0] === 'f' ? 0.4 : 0.36);
/** the body after each of the first three steps from stage i to i + 1, each fitted from the one before */
const WW_MID: Pose[][] = WW_STAGES.slice(1).map((next, i) => {
  const goal = wallState(next);
  let st = wallState(WW_STAGES[i]);
  let p = WW_STAGES[i];
  return wwSteps(i).slice(0, 3).map(([limb]) => {
    st = { ...st, [limb]: goal[limb] };
    p = wallFit(p, st);
    return p;
  });
});
const WW = (() => {
  type Limb = 'hL' | 'hR' | 'fL' | 'fR';
  const spotOf = (p: Pose, limb: Limb): V3 => {
    // the feet are pinned at the ankle: a ball-of-the-foot pin lays the toes level as on a floor, into the wall
    return limb[0] === 'h' ? floorHand(p, limb[1] as 'L' | 'R') : pt(p, `an${limb[1]}`);
  };
  const T = 1.8;
  const keys: Motion['keys'] = [];
  const moves: Record<Limb, [number, V3][]> = { hL: [], hR: [], fL: [], fR: [] };
  const n = WW_STAGES.length;
  const cur: Record<Limb, V3> = { hL: spotOf(WW_STAGES[0], 'hL'), hR: spotOf(WW_STAGES[0], 'hR'), fL: spotOf(WW_STAGES[0], 'fL'), fR: spotOf(WW_STAGES[0], 'fR') };
  /** one step of a limb to the spot it has in pose p (skipped when it is under 3 cm: the body adjusts over it) */
  const step = (limb: Limb, t0: number, p: Pose, d = wwDur(limb)) => {
    const a = cur[limb];
    const b = spotOf(p, limb);
    if (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < 0.03) return;
    // a foot comes well off the wall (its toes swing toward it as the leg turns) and lands from straight out
    const lift: V3 = limb[0] === 'h' ? [0, 0.05, 0] : [0, 0, 0.1];
    moves[limb].push([t0, a], [t0 + d * 0.45, add(scale(add(a, b), 0.5), lift)], [t0 + d * 0.75, add(b, scale(lift, 0.4))], [t0 + d, b]);
    cur[limb] = b;
  };
  keys.push(key(0, WW_STAGES[0], { hold: 0.5 }));
  let t = 0.5;
  /** one stage up, times from its start: left foot, right foot, right hand, left hand (later the hands first) */
  const stageUp = (i: number) => {
    const steps = wwSteps(i);
    // the body settles over each limb as it lands
    const poses: [number, Pose][] = [...steps.slice(0, 3).map(([limb, dt], k) => [dt + wwDur(limb) + 0.03, WW_MID[i][k]] as [number, Pose]), [T, WW_STAGES[i + 1]]];
    return { steps, poses };
  };
  for (let i = 0; i + 1 < n; i++) {
    const { steps, poses } = stageUp(i);
    for (const [limb, dt] of steps) step(limb, t + dt, WW_STAGES[i + 1]);
    for (const [dt, p] of poses) keys.push(key(t + dt, p));
    t += T;
  }
  // the last two hand steps in to the wall; the feet come off it, point, and the toes touch it higher up
  const feetOff = t + 0.05;
  step('hR', t + 0.2, WW_NEAR, 0.5);
  step('hL', t + 0.72, WW_NEAR, 0.5);
  keys.push(key(t + 1.27, WW_NEAR));
  step('hR', t + 1.3, WW_TOP, 0.5);
  step('hL', t + 1.82, WW_TOP, 0.5);
  keys.push(key(t + 2.4, WW_TOP, { hold: 1.6 }));
  t += 2.4 + 1.6;
  // and back down: hands out, the feet back onto the wall, then each stage in reverse
  step('hL', t, WW_NEAR, 0.5);
  step('hR', t + 0.52, WW_NEAR, 0.5);
  keys.push(key(t + 1.07, WW_NEAR));
  step('hL', t + 1.1, WW_STAGES[n - 1], 0.5);
  step('hR', t + 1.62, WW_STAGES[n - 1], 0.5);
  keys.push(key(t + 2.2, WW_STAGES[n - 1]));
  t += 2.2;
  const feetOn = t - 0.05;
  const downFrom = { fL: moves.fL.length, fR: moves.fR.length };
  for (let i = n - 2; i >= 0; i--) {
    // the exact reverse of the way up, in time and order
    const { steps, poses } = stageUp(i);
    for (const [limb, dt] of [...steps].reverse()) step(limb, t + T - dt - wwDur(limb), WW_STAGES[i]);
    const back: [number, Pose][] = [...poses.slice(0, -1).map(([dt, p]) => [T - dt, p] as [number, Pose]), [T, WW_STAGES[i]]];
    for (const [dt, p] of back.sort((a, b) => a[0] - b[0])) keys.push(key(t + dt, p));
    t += T;
  }
  const end = t;
  const feet = (limb: 'fL' | 'fR'): Contact[] => {
    const up = moves[limb].slice(0, downFrom[limb]);
    const down = moves[limb].slice(downFrom[limb]);
    return [
      // back at the bottom spot by the end, so its fade-in across the loop point finds the foot there too
      { limb, from: 0, to: feetOff, moves: [...up, [end, up[0][1]]] },
      // its path starts at the bottom spot at time 0, so the fade across the loop point finds the foot where it is
      { limb, from: feetOn, to: end, moves: [[0, up[0][1]], [feetOn, up[up.length - 1][1]], ...down] },
    ];
  };
  const contacts: Contact[] = [
    ...(['hL', 'hR'] as const).map((limb) => ({ limb, from: 0, to: end, moves: moves[limb], flat: true, turn: 4 })),
    ...feet('fL'),
    ...feet('fR'),
  ];
  return { keys, contacts };
})();

const WALL_WALK: Motion[] = [
  {
    id: 'wall-walk-up',
    name: 'Chest-to-wall walk-up',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    // the trip up and down has some eighty single steps: at slow motion it took a minute
    speed: 1.4,
    still: 0,
    props: [{ kind: 'wall', z: WW_WALL }],
    keys: unwrap(WW.keys),
    contacts: WW.contacts,
  },
];

// ---------------------------------------------------------------- band work standing, decline push-up

const STAND_J = fk(STAND);
/** standing on both flat feet where STAND has them (the pelvis and ankles adjust under a hinge or soft knees) */
const standOn = (p: Pose): Pose =>
  fit(p, ['pos.1', 'pos.2', 'an'], (j) => [mid2(j, 'an', 1) - STAND_J.anL[1], mid2(j, 'an', 2) - STAND_J.anL[2], mid2(j, 'heel', 1) - mid2(j, 'ball', 1)]);
const flatFeet = (from: number, to: number): Contact[] => [{ limb: ['fL', 'fR'], from, to, y: 'floor' }];

/** lateral raise against a band under the feet: arms out to the sides to shoulder height, elbows soft, palms down */
const LAT_DOWN: Pose = standOn(pose(STAND, sym({ sh: [12, 90, 0], el: 12, pr: 0, wr: [0, 0], hd: 1, sc: [0, 0], kn: 4 })));
const LAT_UP: Pose = standOn(pose(LAT_DOWN, sym({ sh: [86, 90, 0], el: 14, sc: [4, 0] })));
const LAT_MID: Pose = standOn(pose(LAT_DOWN, sym({ sh: [48, 90, 0], el: 14, sc: [1, 0] })));

/** straight-arm pulldown from a band anchored high in front: a small hip hinge, the arms sweep from overhead-forward to the thighs */
const PD_ANCHOR: V3 = [0, 2.05, 1.05];
const PD_BODY: Pose = pose(STAND, sym({ el: 6, pr: 80, wr: [6, 0], hd: 1, hp: swing(28, 6), kn: 14 }), { rot: [0, 20, 0, 0], sp: [2, 0, 0], nk: [-8, 0, 0] });
const PD_UP: Pose = standOn(pose(PD_BODY, sym({ sh: [150, 0, 0], sc: [16, 2] })));
const PD_MID: Pose = standOn(pose(PD_BODY, sym({ sh: [80, 0, 0], sc: [4, 4] })));
const PD_DOWN: Pose = standOn(pose(PD_BODY, sym({ sh: [12, 0, 0], sc: [-4, 6] })));

/** decline push-up, feet on a box: the body slopes head-down, so more of the weight is on the hands */
const DEC_H = 0.45;
const DEC_TOP: Pose = fit(
  pose(PALMS, sym({ sh: [82, 11.3, 20], el: 4, wr: [0, 0], sc: [0, 8], hp: [0, 0, 0], kn: 0, an: -12, to: 30 }), {
    pos: [0, 0.62, -0.42],
    rot: [0, 92, 0, 0],
    sp: [3, 0, 0],
    ch: [2, 0, 0],
    nk: [-8, 0, 0],
  }),
  ['pos.1', 'pos.2', 'rot.1', 'sh.0'],
  (j) => [mid2(j, 'wr', 1) - 0.033, mid2(j, 'wr', 2), mid2(j, 'sh', 2) - mid2(j, 'wr', 2) - 0.03, mid2(j, 'ball', 1) - DEC_H - 0.022],
);
const DEC_WR = [pt(DEC_TOP, 'wrL'), pt(DEC_TOP, 'wrR')];
const DEC_BALL_Z = pt(DEC_TOP, 'ballL')[2];
/** lowered: elbows back at about 45 degrees, the chest a few centimetres off the floor, hands and feet where they were */
const decLow = (shY: number, el: number): Pose =>
  fit(pose(DEC_TOP, sym({ sh: [22, 0, 30], el, sc: [0, -6] }), { rot: [0, 100, 0, 0] }), ['pos.1', 'pos.2', 'rot.1', 'sh.0', 'el'], (j) => [
    mid2(j, 'wr', 1) - DEC_WR[0][1],
    mid2(j, 'wr', 2) - DEC_WR[0][2],
    mid2(j, 'ball', 1) - DEC_H - 0.022,
    mid2(j, 'ball', 2) - DEC_BALL_Z,
    mid2(j, 'sh', 1) - shY,
  ]);
const DEC_LOW: Pose = pose(decLow(0.235, 92), { nk: [6, 0, 0] });

const EXTRAS: Motion[] = [
  {
    id: 'band-lateral-raise',
    name: 'Band lateral raise',
    view: 'front',
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [
      { kind: 'band', from: 'fL', to: 'hL' },
      { kind: 'band', from: 'fR', to: 'hR' },
    ],
    keys: [key(0, LAT_DOWN, { hold: 0.3 }), key(0.8, LAT_MID), key(1.5, LAT_UP, { hold: 0.6 }), key(2.6, LAT_MID), key(3.4, LAT_DOWN)],
    contacts: flatFeet(0, 3.4),
  },
  {
    id: 'straight-arm-band-pulldown',
    name: 'Straight-arm band pulldown',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [
      { kind: 'bar', h: PD_ANCHOR[1], z: PD_ANCHOR[2], w: 0.5 },
      { kind: 'band', from: [PD_ANCHOR[0] + 0.04, PD_ANCHOR[1], PD_ANCHOR[2]], to: 'hL' },
      { kind: 'band', from: [PD_ANCHOR[0] - 0.04, PD_ANCHOR[1], PD_ANCHOR[2]], to: 'hR' },
    ],
    keys: [key(0, PD_UP, { hold: 0.3 }), key(0.8, PD_MID), key(1.5, PD_DOWN, { hold: 0.5 }), key(2.5, PD_MID), key(3.4, PD_UP)],
    contacts: flatFeet(0, 3.4),
  },
  {
    id: 'decline-pushup',
    name: 'Decline push-up',
    view: 74,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'box', z: DEC_BALL_Z - 0.08, h: DEC_H, w: 0.5, d: 0.42 }],
    keys: [key(0, DEC_TOP, { hold: 0.35 }), key(1.5, DEC_LOW, { hold: 0.15 }), key(2.8, DEC_TOP)],
    contacts: [...handPinsOf(DEC_TOP, 0, 2.8, ['L', 'R'], 8), ...pikeFeetPins(DEC_TOP, 0, 2.8, DEC_H)],
  },
];

export const CORE: Motion[] = [
  ...EXTRAS,
  ...SHAPES,
  ...WALL_WALK,
  ...TRANSITIONS,
  ...LYING,
  ...PLANKS,
  ...HANDSTANDS,
  ...KICKS,
  ...PIKES,
  ...SITS,
  ...PRESSES,
  ...HEADSTANDS,
  ...DRAGON_FLAGS,
  {
    id: 'handstand',
    name: 'Handstand',
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [
      key(0, HS, { hold: 0.5 }),
      // drifts a touch toward the back; the fingers press and the hips answer
      key(1.7, onHands(pose(HS_BODY, { sp: [5, 0, 0], ch: [1, 0, 0] }), 0.055), sym({ hd: 0.12 })),
      // and back over the heel of the hand
      key(3.2, onHands(pose(HS_BODY, { sp: [1.5, 0, 0], ch: [-1, 0, 0], nk: [-12, 0, 0] }), 0.025), sym({ hd: 0 })),
      key(4.6, onHands(HS_BODY, 0.045)),
      key(5.8, HS),
    ],
    contacts: handPins(0, 5.8),
  },
];

