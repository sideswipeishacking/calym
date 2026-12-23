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
function fk(p: Pose, parts: Part[] = ['torso', 'head', 'arms', 'legs']): Joints {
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
function comOf(j: Joints): V3 {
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
function fit(p: Pose, vars: string[], res: (j: Joints) => number[], parts: Part[] = []): Pose {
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
const pt = (p: Pose, name: string): V3 => fk(p)[name];

/** a wrist pin on the floor under the posed hand (keeps x and z) */
const floorHand = (p: Pose, s: 'L' | 'R', y = 0.03): V3 => {
  const w = pt(p, `wr${s}`);
  return [w[0], y, w[2]];
};

// ---------------------------------------------------------------- base poses

/** legs straight and together, toes pointed (a slight adduction closes the gap between the hip joints) */
const LEGS_TOGETHER: Pose = sym({ hp: [4, -90, 0], kn: 0, an: -42, to: 0 });

/**
 * stacked handstand body: arms by the ears with the shoulders shrugged tall, elbow pits forward,
 * palms flat with the fingers toward the chest side, ribs in, legs together, toes pointed
 */
const HS_BODY: Pose = pose(STAND, PALMS, LEGS_TOGETHER, sym({ sh: [146, 107, 0], el: 0, pr: 88, wr: [86, 0], sc: [20, 2] }), {
  rot: [0, 180, 0, 0],
  sp: [3, 0, 0],
  ch: [0, 0, 0],
  nk: [-14, 0, 0],
});

/** a handstand balanced over hands centred at z (centre of mass `ahead` toward the fingers), arms just at full reach */
function onHands(body: Pose, ahead = -0.035, z = 0, lift = 0.003): Pose {
  return seat(balance(body, ['wrL', 'wrR'], ahead), ['wrL', 'wrR'], [0, 0.03, z], lift);
}

const HS = onHands(HS_BODY);
const HAND_L = floorHand(HS, 'L');
const HAND_R = floorHand(HS, 'R');
const handPins = (from: number, to: number, l = HAND_L, r = HAND_R, turn = 4): Contact[] => [
  { limb: 'hL', from, to, at: l, flat: true, turn },
  { limb: 'hR', from, to, at: r, flat: true, turn },
];

/**
 * thigh or upper-arm swing [elevation, plane, rotation] for a limb flexed `flex` degrees forward in the sagittal
 * plane and then tilted `open` degrees out to the side (− = in toward the midline)
 */
function swing(flex: number, open = 0, rot = 0): V3 {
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

/** dead bug table top: arms straight up, hips and knees at 90 degrees, lower back flat */
const DEAD_BUG: Pose = curl(pose(SUPINE, sym({ sh: [86, 4, 0], el: 0, pr: 0, hd: 0.3, hp: swing(88, -3), kn: 90, an: -12 })), 5, 4, 2, 4);
const DEAD_BUG_REACH: Pose = curl(pose(DEAD_BUG, { shL: [172, 14, 0], hpR: swing(16, -3), knR: 6, anR: -30 }), 5, 4, 2, 4);
const DEAD_BUG_REACH_R: Pose = curl(pose(DEAD_BUG, { shR: [172, 14, 0], hpL: swing(16, -3), knL: 6, anL: -30 }), 5, 4, 2, 4);

/** lying with the hands tucked under the hips, head down: the base for leg holds and leg raises */
const HANDS_UNDER: Pose = pose(SUPINE_ARMS_DOWN, sym({ sh: [-5, 12, 0], el: 6, pr: 88 }));
/** a lying leg pose with the hands kept on the floor (or tucked under the hips) */
const handsDown = (p: Pose, y = 0.022) => restArms(p, y);

const CRUCIFIX_LONG: Pose = restArms(curl(pose(SUPINE, legs(14, -34), sym({ sh: [92, 98, 0], el: 2, pr: 80, hd: 0.08 })), 6, 4, 8, 18), 0.022, 'plane');

const LYING: Motion[] = [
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
];

// ---------------------------------------------------------------- planks

const mid2 = (j: Joints, a: string, i: number) => (j[`${a}L`][i] + j[`${a}R`][i]) / 2;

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
const forearmPins = (p: Pose, from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: floorHand(p, 'L'), flat: true, turn: -4 },
  { limb: 'hR', from, to, at: floorHand(p, 'R'), flat: true, turn: -4 },
];
const toePins = (from: number, to: number, limb: ('fL' | 'fR')[] = ['fL', 'fR']): Contact => ({ limb, from, to, y: 'floor', on: 'toes' });
/** a ball-of-foot pin at the posed foot of p (for feet that leave the floor and come back) */
const ballPin = (p: Pose, s: 'L' | 'R', from: number, to: number): Contact => {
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
/** fit a straight-arm plank: wrists on the floor at z = 0 (arms just at full reach), shoulders over the wrists, balls of the feet down */
const onHandsPlank = (p: Pose, ballZ?: number) =>
  fit(p, ['pos.1', 'pos.2', 'rot.1', 'sh.0'], (j) => [
    mid2(j, 'wr', 1) - 0.033,
    mid2(j, 'wr', 2),
    ballZ === undefined ? j.shL[2] - j.wrL[2] : mid2(j, 'ball', 2) - ballZ,
    mid2(j, 'ball', 1) - 0.022,
  ]);
const HIGH_PLANK: Pose = onHandsPlank(HIGH_BODY);
const HIGH_BALL = fk(HIGH_PLANK).ballL[2];
/** hollow plank: tailbone tucked, ribs down, upper back pushed full (protracted) */
const HOLLOW_PLANK: Pose = onHandsPlank(pose(HIGH_BODY, sym({ sc: [2, 20] }), { sp: [9, 0, 0], ch: [6, 0, 0], nk: [2, 0, 0] }), HIGH_BALL);
/** feet wider for a stable base under one-hand work */
const WIDE_PLANK: Pose = onHandsPlank(pose(HIGH_BODY, sym({ hp: swing(0, 9) })));
const WIDE_BALL = fk(WIDE_PLANK).ballL[2];
const handPinsOf = (p: Pose, from: number, to: number, side: ('L' | 'R')[] = ['L', 'R'], turn = 6): Contact[] =>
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
const SIDE_DIP = sideHips(0.07);
const sidePins = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: pt(SIDE_PLANK, 'wrL') },
  { limb: 'fL', from, to, at: SIDE_ANKLE },
];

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

/** rollout from the knees: knees fixed, flat hands glide out along the floor (as on sliders; the engine has no moving wheel prop) until the body is long */
const ROLL_KNEE: V3 = [0, 0.055, 0];
/** u = 0 kneeling tall over the hands, u = 1 fully rolled out */
const rollout = (u: number): Pose =>
  fit(
    pose(STAND, PALMS, sym({ sh: [90 + 68 * u, 0, 0], el: 0, pr: 88, wr: [70 - 50 * u, 0], hd: 0, sc: [0, 10], hp: swing(70 - 56 * u, -3), kn: 90, an: -55, to: 0 }), {
      pos: [0, 0.6, 0.1],
      rot: [0, 70 + 14 * u, 0, 0],
      sp: [6, 0, 0],
      ch: [4, 0, 0],
      nk: [-4, 0, 0],
    }),
    ['pos.1', 'pos.2', 'kn', 'sh.0', 'wr.0'],
    (j) => [mid2(j, 'kn', 1) - ROLL_KNEE[1], mid2(j, 'kn', 2) - ROLL_KNEE[2], mid2(j, 'an', 1) - 0.06, mid2(j, 'wr', 1) - 0.034, mid2(j, 'kk', 1) - 0.024],
  );

const ROLL = [0, 0.25, 0.5, 0.75, 1].map(rollout);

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
    keys: [
      key(0, ROLL[0], { hold: 0.3 }),
      key(0.75, ROLL[1]),
      key(1.2, ROLL[2]),
      key(1.65, ROLL[3]),
      key(2.3, ROLL[4], { hold: 0.35 }),
      key(3.15, ROLL[3]),
      key(3.65, ROLL[2]),
      key(4.15, ROLL[1]),
      key(4.9, ROLL[0]),
    ],
    contacts: (['L', 'R'] as const).map((s) => ({ limb: `f${s}` as const, from: 0, to: 4.9, at: pt(ROLL[0], `an${s}`) })),
  },
];

// ---------------------------------------------------------------- handstands: wall work, shapes, one arm

/** legs together written in the abduction plane, so opening a straddle from here is pure abduction */
const SHUT: Pose = sym({ hp: [-4, 90, 0], kn: 0, an: -42, to: 0 });
/** straddle legs, `open` degrees each side (with `flex`, the hips also pike, as in a press) */
const straddle = (open: number, flex = 0): Pose => sym({ hp: flex ? swing(flex, open) : [open, 90, 0], kn: 0, an: -42, to: 0 });
/** split legs: left forward toward the chest side (hip flexion), right back */
const splitLegs = (front: number, back: number): Pose => ({
  hpL: swing(front, -3),
  hpR: swing(-back, -3),
  knL: 0,
  knR: 0,
  anL: -42,
  anR: -42,
  toL: 0,
  toR: 0,
});
const HS_B: Pose = pose(HS_BODY, SHUT);
const WR_Y = 0.033;
type Res = (j: Joints) => number[];
const none: Res = () => [];
/** fit an inverted pose: wrists on the floor at z (arms just at full reach), then more unknowns and residuals */
const onFloor = (p: Pose, vars: string[], res: Res, z = 0): Pose =>
  fit(p, ['pos.1', 'pos.2', ...vars], (j) => [mid2(j, 'wr', 1) - WR_Y, mid2(j, 'wr', 2) - z, ...res(j)]);
/** balanced on both hands: centre of mass `ahead` metres toward the fingers (−z) of the hands */
const stack = (p: Pose, ahead = -0.035, vars: string[] = [], res: Res = none): Pose =>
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

/** keep both wrists where they are in `base` while the body shifts (straight arms swing about the hands) */
const keepHands = (base: Pose): Res => {
  const l = pt(base, 'wrL');
  const r = pt(base, 'wrR');
  return (j) => [0, 1, 2].flatMap((i) => [j.wrL[i] - l[i], j.wrR[i] - r[i]]);
};
const ARM_VARS = ['shL.0', 'shL.1', 'shR.0', 'shR.1'];
/** shift the weight sideways toward hand s: the centre of mass moves `frac` of the way over that hand */
const shiftTo = (base: Pose, s: 'L' | 'R', frac: number, ahead = -0.03): Pose => {
  const hand = pt(base, `wr${s}`);
  const keep = keepHands(base);
  return fit(base, ['pos.0', 'pos.1', 'pos.2', 'rot.1', 'rot.2', ...ARM_VARS], (j) => [...keep(j), comOf(j)[0] - frac * hand[0], comOf(j)[2] - hand[2] - ahead]);
};
/** balanced over the single hand s; the free arm is posed by `free` */
const oneArm = (base: Pose, s: 'L' | 'R', free: Pose, ahead = -0.02): Pose => {
  const hand = pt(base, `wr${s}`);
  return fit(pose(base, free), ['pos.0', 'pos.1', 'pos.2', 'rot.1', 'rot.2', `sh${s}.0`, `sh${s}.1`], (j) => [
    ...[0, 1, 2].map((i) => j[`wr${s}`][i] - hand[i]),
    comOf(j)[0] - hand[0],
    comOf(j)[2] - hand[2] - ahead,
  ]);
};

// chest-to-wall
const CW: Pose = toWall(pose(HS_B, { sp: [2, 0, 0] }));
const CW_HANDS = [floorHand(CW, 'L'), floorHand(CW, 'R')] as const;
const CW_SET: Pose = toWall(pose(HS_B, { sp: [3.2, 0, 0], ch: [0.8, 0, 0], nk: [-12, 0, 0] }), 0.004);
/** shoulders let down (not shrugged): the body sinks a few centimetres between the arms */
const CW_SUNK: Pose = toWall(pose(HS_B, sym({ sc: [0, 0] }), { sp: [2, 0, 0], nk: [-10, 0, 0] }));
/** weight on the fingers: the toes peel a few centimetres off the wall */
const CW_OFF: Pose = toWall(pose(HS_B, { sp: [2.5, 0, 0] }), 0.045);
const wallPins = (from: number, to: number, p: Pose = CW): Contact[] => handPinsOf(p, from, to, ['L', 'R'], 4);
/** chest-to-wall shoulder tap: weight onto hand s, the other hand taps that shoulder */
const cwTap = (s: 'L' | 'R'): Pose => {
  const o = other(s);
  const keep = pt(CW, `wr${s}`);
  const body = fit(pose(CW, { [`sh${o}`]: [70, -30, 0], [`el${o}`]: 120, [`pr${o}`]: 60, [`wr${o}`]: [20, 0], [`hd${o}`]: 0.3 }), ['pos.0', 'pos.1', 'pos.2', 'rot.1', 'rot.2', `sh${s}.0`, `sh${s}.1`], (j) => [
    ...[0, 1, 2].map((i) => j[`wr${s}`][i] - keep[i]),
    toeZ(j) - WALL_C,
    comOf(j)[0] - 0.75 * keep[0],
  ]);
  return handTo(body, o, (j) => add(j[`sh${s}`], [0, 0.05, -0.12]));
};
/** the same body with the free hand only just peeled off the floor (the first part of its path) */
const peel = (p: Pose, s: 'L' | 'R', from: V3, up = 0.07, out = 0): Pose =>
  handTo(pose(p, { [`sh${s}`]: [140, 104, 0], [`el${s}`]: 14, [`pr${s}`]: 88 }), s, () => [from[0] + out, from[1] + up, from[2]], { [`wr${s}`]: [80, 0], [`hd${s}`]: 0.2 });
const CW_TAP_L = cwTap('R'); // left hand taps, weight on the right
const CW_TAP_R = cwTap('L');
const CW_LIFT_L = peel(CW_TAP_L, 'L', pt(CW, 'wrL'));
const CW_LIFT_R = peel(CW_TAP_R, 'R', pt(CW, 'wrR'));

// freestanding shapes
const SPLIT_HS: Pose = stack(pose(HS_B, splitLegs(38, 38), { sp: [4, 0, 0] }), -0.04);
const SPLIT_HS_2: Pose = stack(pose(HS_B, splitLegs(42, 34), { sp: [3, 0, 0] }), -0.025);
const STRADDLE_HS: Pose = stack(pose(HS_B, straddle(48), { sp: [5, 0, 0] }), -0.035);
const STRADDLE_SET: Pose = stack(pose(HS_B, straddle(52), { sp: [4, 0, 0], ch: [1, 0, 0] }), -0.02);
const SHIFT_L = shiftTo(STRADDLE_HS, 'L', 0.7);
const SHIFT_R = shiftTo(STRADDLE_HS, 'R', 0.7);
/** free arm out to the side, a little below horizontal, fingers relaxed */
const freeArm = (s: 'L' | 'R'): Pose => ({ [`sh${s}`]: [118, 92, 0], [`el${s}`]: 8, [`pr${s}`]: 20, [`wr${s}`]: [10, 0], [`hd${s}`]: 0.35, [`sc${s}`]: [14, 0] });
/** the helper hand on its fingertips out to the side, carrying a little weight */
const HELP_AT: V3 = [-0.46, 0.115, -0.03];
const helperHand = (p: Pose, lift = 0): Pose =>
  handTo(p, 'R', () => [HELP_AT[0], HELP_AT[1] + lift, HELP_AT[2]], { shR: [118, 98, 0], elR: 6, prR: 80, wrR: [18, 0], hdR: 0.7 });
const OFFSET: Pose = helperHand(oneArm(pose(STRADDLE_HS, straddle(52)), 'L', freeArm('R'), -0.025));
const OFFSET_TAP: Pose = helperHand(oneArm(pose(STRADDLE_HS, straddle(52)), 'L', freeArm('R'), -0.02), 0.045);
const OAH: Pose = oneArm(pose(STRADDLE_HS, straddle(54), { sp: [4, 0, 0] }), 'L', freeArm('R'), -0.02);
const OAH_PEEL: Pose = peel(oneArm(pose(STRADDLE_HS, straddle(53), { sp: [4, 0, 0] }), 'L', freeArm('R'), -0.02), 'R', pt(STRADDLE_HS, 'wrR'), 0.07, -0.03);
const OAH_SET: Pose = oneArm(pose(STRADDLE_HS, straddle(56), { sp: [4.8, 0, 0], ch: [0.6, 0, 0] }), 'L', freeArm('R'), -0.01);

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
    view: 82,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_C }],
    keys: [key(0, CW, { hold: 0.4 }), key(1.3, CW_SUNK, { hold: 0.3 }), key(2.5, CW)],
    contacts: wallPins(0, 2.5),
  },
  {
    id: 'wall-toe-taps',
    name: 'Chest-to-wall toe taps',
    view: 84,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_C }],
    keys: [key(0, CW, { hold: 0.5 }), key(1.2, CW_OFF, { hold: 0.6 }), key(2.6, CW)],
    contacts: wallPins(0, 2.6),
  },
  {
    id: 'wall-shoulder-taps',
    name: 'Chest-to-wall shoulder taps',
    view: 50,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: WALL_C }],
    keys: [
      key(0, CW, { hold: 0.3 }),
      key(0.75, CW_LIFT_L),
      key(1.2, CW_TAP_L, { hold: 0.3 }),
      key(1.85, CW_LIFT_L),
      key(2.4, CW, { hold: 0.3 }),
      key(3.15, CW_LIFT_R),
      key(3.6, CW_TAP_R, { hold: 0.3 }),
      key(4.25, CW_LIFT_R),
      key(4.8, CW),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 0.62, at: CW_HANDS[0], flat: true, turn: 4 },
      { limb: 'hL', from: 2.02, to: 4.8, at: CW_HANDS[0], flat: true, turn: 4 },
      { limb: 'hR', from: 0, to: 3.02, at: CW_HANDS[1], flat: true, turn: 4 },
      { limb: 'hR', from: 4.42, to: 4.8, at: CW_HANDS[1], flat: true, turn: 4 },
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
      { limb: 'hR', from: 0, to: 1.25, at: pt(OFFSET, 'wrR') },
      { limb: 'hR', from: 2.25, to: 3.5, at: pt(OFFSET, 'wrR') },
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
const KICK_FRONT: V3 = [0.045, 0.08, -0.78];
/**
 * the performer's flat-hand yaw turns the fingers from the head (near horizontal) to the chest side (inverted)
 * at a salto of about 153 degrees; a flat pin held through that angle would spin the hand. Transitions
 * through it pin the wrist only and keep the palm flat in the pose instead (wrist angle solved per key).
 */
const KK_Y = pt(HS, 'kkL')[1];
const palmsDown = (vars: string[], res: Res): [string[], Res] => [[...vars, 'wr.0'], (j) => [...res(j), mid2(j, 'kk', 1) - KK_Y]];
const wristPins = (p: Pose, from: number, to: number): Contact[] => (['L', 'R'] as const).map((s) => ({ limb: `h${s}` as const, from, to, at: floorHand(p, s) }));
/** arms overhead in the handstand plane, ready to reach down */
const ARMS_UP: Pose = sym({ sh: [168, 40, 0], el: 0, pr: 70, wr: [30, 0], hd: 0.15, sc: [14, 0] });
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
const KICK_A: Pose = byFrontFoot(pose(STAND, ARMS_UP, kickLegs(26, 22, 14), { rot: [0, 6, 0, 0], sp: [2, 0, 0], ch: [2, 0, 0], nk: [-4, 0, 0], toR: 40 }), ['hpR.0', 'toR'], (j) => [
  j.ballR[1] - 0.022,
  j.tipR[1] - 0.013,
]);
const KICK_BALL_R = pt(KICK_A, 'ballR');
/** the lever: trunk and back leg tip forward together over the bending front leg, the hands reach for the floor */
const KICK_B: Pose = byFrontFoot(pose(STAND, ARMS_UP, kickLegs(84, 38, 4), { rot: [0, 82, 0, 0], sp: [2, 0, 0], ch: [1, 0, 0], nk: [-10, 0, 0] }));
/** hands down at z = 0, the front knee bent to push, the back leg swinging up */
const KICK_C: Pose = byFrontFoot(
  pose(HS_B, kickLegs(118, 68, 46), { rot: [0, 128, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0] }),
  ...palmsDown(['rot.1', 'hpL.0'], (j) => [mid2(j, 'wr', 1) - WR_Y, mid2(j, 'wr', 2)]),
);
/** the push: the front leg straightens and leaves the floor while the back leg rises toward vertical */
const KICK_D: Pose = onFloor(pose(HS_B, kickLegs(84, 24, 82, 12), { rot: [0, 160, 0, 0], sp: [3, 0, 0], nk: [-14, 0, 0] }), ...palmsDown([], none));
/** between the two: the hips rising over the hands with the arms locked */
const KICK_CD: Pose = onFloor(
  pose(HS_B, kickLegs(104, 46, 64, 8), { rot: [0, 145, 0, 0], sp: [2.5, 0, 0], nk: [-14, 0, 0] }),
  ...palmsDown(['rot.1', 'hpL.0'], (j) => [j.anL[1] - KICK_FRONT[1] - 0.05, j.anL[2] - KICK_FRONT[2] - 0.04]),
);
const KICK_DE: Pose = onFloor(pose(HS_B, kickLegs(68, 10, 76, -20), { rot: [0, 170, 0, 0], sp: [3.5, 0, 0], nk: [-14, 0, 0] }), ...palmsDown([], none));
/** nearly up: legs split over the hands, the hips arriving above the shoulders */
const KICK_E: Pose = stack(pose(HS_B, splitLegs(48, 34), { sp: [4, 0, 0] }), -0.07);
const kickPins = (t: { c: number; d: number; up: number; down: number; c2: number; a2: number; end: number }): Contact[] => [
  { limb: 'fL', from: 0, to: t.c + 0.08, at: KICK_FRONT, flat: true },
  { limb: 'fL', from: t.c2 - 0.18, to: t.end, at: KICK_FRONT, flat: true },
  { limb: 'fR', from: 0, to: 0.55, at: [KICK_BALL_R[0], 0.022, KICK_BALL_R[2]], on: 'toes' },
  { limb: 'fR', from: t.a2 - 0.25, to: t.end, at: [KICK_BALL_R[0], 0.022, KICK_BALL_R[2]], on: 'toes' },
  ...wristPins(HS, t.c, t.c2),
];

/** legs together written as a hair of split, so the legs close from a split without crossing */
const HS_K: Pose = onHands(pose(HS_BODY, { hpL: swing(2, -3), hpR: swing(-2, -3) }));
const HS_K_SET: Pose = onHands(pose(HS_K, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), -0.045);
/** back-to-wall: the wall stands behind the back, the hands about 15 cm from it, heels resting on it */
const WALL_B = 0.21;
const heelZ = (j: Joints) => Math.max(j.heelL[2], j.heelR[2]) + 0.006;
const BW: Pose = onFloor(pose(HS_K, { sp: [1, 0, 0], ch: [-1, 0, 0] }), ['rot.1'], (j) => [heelZ(j) - WALL_B]);
const BW_LIGHT: Pose = onFloor(pose(HS_K, { sp: [2.5, 0, 0], ch: [0, 0, 0] }), ['rot.1'], (j) => [heelZ(j) - (WALL_B - 0.012)]);

/**
 * a kick-up from a lunge: reach, hands down, kick, split, close, then the same path back down to the feet.
 * `top` is the held pose (freestanding or at the wall)
 */
const kickUp = (top: Pose, hold: Pose, holdTime: number) => {
  const t = { a: 0, b: 1.0, c: 1.6, d: 2.05, e: 2.5, f: 3.05 };
  const back = t.f + 0.8 + holdTime + 0.8;
  const keys = [
    key(t.a, KICK_A, { hold: 0.5 }),
    key(t.b, KICK_B),
    key(t.c, KICK_C),
    key((t.c + t.d) / 2, KICK_CD),
    key(t.d, KICK_D),
    key((t.d + t.e) / 2, KICK_DE),
    key(t.e, KICK_E),
    key(t.f, top, { hold: 0.6 }),
    key(t.f + 0.8 + holdTime / 2, hold, { hold: holdTime / 2 - 0.2 }),
    key(back, top, { hold: 0.2 }),
    key(back + 0.75, KICK_E),
    key(back + 1.02, KICK_DE),
    key(back + 1.3, KICK_D),
    key(back + 1.58, KICK_CD),
    key(back + 1.85, KICK_C),
    key(back + 2.55, KICK_B),
    key(back + 3.45, KICK_A),
  ];
  const end = back + 3.45;
  return { keys, contacts: kickPins({ c: t.c, d: t.d, up: t.f, down: back, c2: back + 1.85, a2: back + 3.45, end }) };
};
const KICK_FREE = kickUp(HS_K, HS_K_SET, 2.4);
const KICK_WALL = kickUp(BW, BW_LIGHT, 2.2);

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
    keys: [key(0, BW, { hold: 0.6 }), key(1.4, onHands(pose(HS_K, { sp: [2, 0, 0] }), -0.055), { hold: 0.2 }), key(2.3, HS_K, { hold: 1.0 }), key(4.0, BW_LIGHT, { hold: 0.2 }), key(4.8, BW)],
    contacts: handPins(0, 4.8),
  },
];

// ---------------------------------------------------------------- pike push-ups and handstand push-ups

/** pike: hands at z = 0, balls of the feet at z = feetZ (height feetY: floor or box top), hips high, legs straight */
const PIKE_BODY: Pose = pose(STAND, PALMS, sym({ sh: [160, 10, 0], el: 0, pr: 88, wr: [70, 0], hd: 0, sc: [12, 6], hp: swing(100, -3), kn: 0, an: 18, to: 20 }), {
  pos: [0, 1.0, -0.4],
  rot: [0, 128, 0, 0],
  sp: [2, 0, 0],
  ch: [2, 0, 0],
  nk: [-16, 0, 0],
});
const pikeFeet = (feetZ: number, feetY: number): Res => (j) => [mid2(j, 'ball', 1) - feetY - 0.022, mid2(j, 'ball', 2) - feetZ, mid2(j, 'tip', 1) - feetY - 0.013];
/** a pike on straight arms: solve the pelvis, salto and hip angle so hands and feet sit on their spots */
const pike = (p: Pose, feetZ: number, feetY = 0): Pose => onFloor(p, ...palmsDown(['rot.1', 'hp.0', 'to'], pikeFeet(feetZ, feetY)));
/**
 * the bottom of a pike or handstand push-up: elbows bent and tucked, the head lowered to a spot in front of the hands
 * (headZ toward the head side) at headY above the floor, and the other residuals (feet or balance)
 */
const pressBottom = (p: Pose, headY: number, headZ: number | null, vars: string[], res: Res, elbowZ = 0, elbowY?: number, seed?: Pose): Pose => {
  const sh = p.shL ?? REST.shL;
  const bend = headY < 0.15 ? 88 : 45;
  return onFloor(pose(p, seed ?? sym({ el: bend, sh: [sh[0] - bend * 0.3, sh[1], 0] })), ['rot.1', 'sh.0', 'sh.1', 'el', ...vars], (j) => [
    j.headTop[1] - headY,
    ...(headZ === null ? [] : [j.headTop[2] - headZ]),
    mid2(j, 'el', 2) - mid2(j, 'wr', 2) - elbowZ,
    ...(elbowY === undefined ? [] : [mid2(j, 'el', 1) - elbowY]),
    ...res(j),
  ]);
};

/**
 * a bent-arm position left to the arm IK: place the body so the shoulders sit `reach` metres from the pinned wrists
 * and the head at headY; the arms are posed roughly (seed) so the IK bends the elbows the right way
 */
const pressIK = (p: Pose, hands: V3[], headY: number, reach: number, seed: Pose, vars: string[], res: Res): Pose =>
  fit(pose(p, seed), ['pos.1', 'pos.2', 'rot.1', ...vars], (j) => [
    j.headTop[1] - headY,
    Math.hypot(...sub(j.shL, hands[0])) - reach,
    ...res(j),
  ]);
const ARMS_DOWN_PIKE = sym({ sh: [60, 0, 0], el: 96 });
const ARMS_MID_PIKE = sym({ sh: [105, 0, 0], el: 50 });
const ARMS_DOWN_HS = sym({ sh: [122, 132, 0], el: 68 });
const ARMS_MID_HS = sym({ sh: [131, 132, 0], el: 32 });
const PIKE_FEET_Z = -0.92;
const PIKE: Pose = pike(PIKE_BODY, PIKE_FEET_Z);
/** pushing the floor away: shoulders lifted, back long */
const PIKE_PUSH: Pose = pike(pose(PIKE_BODY, sym({ sc: [22, 10] }), { sp: [3, 0, 0], ch: [3, 0, 0] }), PIKE_FEET_Z);
const PIKE_HANDS = [pt(PIKE, 'wrL'), pt(PIKE, 'wrR')];
const PIKE_LOW: Pose = pressIK(PIKE, PIKE_HANDS, 0.07, 0.36, ARMS_DOWN_PIKE, ['hp.0', 'to'], pikeFeet(PIKE_FEET_Z, 0));
const PIKE_MID: Pose = pressIK(PIKE, PIKE_HANDS, 0.3, 0.47, ARMS_MID_PIKE, ['hp.0', 'to'], pikeFeet(PIKE_FEET_Z, 0));
/** knees dropped to the floor to reset after a negative */
const PIKE_KNEES: Pose = pressIK(pose(PIKE, sym({ kn: 100, an: 10 }), { sp: [6, 0, 0] }), PIKE_HANDS, 0.2, 0.44, ARMS_MID_PIKE, ['hp.0', 'kn', 'an'], (j) => [
  mid2(j, 'kn', 1) - 0.08,
  mid2(j, 'ball', 1) - 0.022,
  mid2(j, 'ball', 2) - PIKE_FEET_Z,
  mid2(j, 'tip', 1) - 0.013,
]);
const pikeFeetPins = (p: Pose, from: number, to: number, feetY = 0): Contact[] =>
  (['L', 'R'] as const).map((s) => {
    const b = pt(p, `ball${s}`);
    return { limb: `f${s}` as const, from, to, at: [b[0], feetY + 0.022, b[2]] as V3, on: 'toes' as const };
  });

/** feet on a box: the hips stack over the hands and the push-up turns steep */
const BOX_H = 0.45;
const BOX_FEET_Z = -0.62;
const BOX_PIKE: Pose = pike(pose(PIKE_BODY, sym({ sh: [150, 107, 0], wr: [86, 0], hp: swing(92, -3), an: -10, to: 10 }), { rot: [0, 168, 0, 0] }), BOX_FEET_Z, BOX_H);
const BOX_PIKE_PUSH: Pose = pike(pose(BOX_PIKE, sym({ sc: [24, 6] }), { sp: [3, 0, 0], ch: [2, 0, 0], nk: [-14, 0, 0] }), BOX_FEET_Z, BOX_H);
const BOX_HANDS = [pt(BOX_PIKE, 'wrL'), pt(BOX_PIKE, 'wrR')];
const BOX_PIKE_LOW: Pose = pressIK(BOX_PIKE, BOX_HANDS, 0.07, 0.36, ARMS_DOWN_HS, ['hp.0', 'to'], pikeFeet(BOX_FEET_Z, BOX_H));
const BOX_PIKE_MID: Pose = pressIK(BOX_PIKE, BOX_HANDS, 0.3, 0.47, ARMS_MID_HS, ['hp.0', 'to'], pikeFeet(BOX_FEET_Z, BOX_H));
const BOX = { kind: 'box' as const, z: BOX_FEET_Z - 0.06, h: BOX_H, d: 0.42 };

/** back-to-wall handstand push-up: heels stay on the wall while the head lowers just in front of the hands */
const onWallB: Res = (j) => [heelZ(j) - WALL_B];
const HSPU_TOP: Pose = BW;
const HSPU_LOW: Pose = pressBottom(pose(BW, { sp: [4, 0, 0] }), 0.012, null, [], onWallB, 0.03);
const HSPU_MID: Pose = pressBottom(pose(BW, { sp: [3, 0, 0] }), 0.26, null, [], onWallB, 0.02);
const HSPU_HOLD: Pose = pressBottom(pose(BW, { sp: [4, 0, 0] }), 0.05, null, [], onWallB, 0.03);
/** mini-range: down to a folded mat stack under the head and back up */
const MAT_H = 0.14;
const HSPU_MAT: Pose = pressBottom(pose(BW, { sp: [4, 0, 0] }), MAT_H + 0.006, null, [], onWallB, 0.025);
/** freestanding: balance over the hands all the way down, the legs tilting back a little as the head goes forward */
const FREE_LOW: Pose = pressBottom(pose(HS_K, { sp: [5, 0, 0] }), 0.02, null, [], (j) => [comOf(j)[2] + 0.04], 0.03);
const FREE_MID: Pose = pressBottom(pose(HS_K, { sp: [4, 0, 0] }), 0.26, null, [], (j) => [comOf(j)[2] + 0.04], 0.02);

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
    props: [{ kind: 'wall', z: WALL_B }],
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
    props: [{ kind: 'wall', z: WALL_B }],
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
    props: [{ kind: 'wall', z: WALL_B }],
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
    props: [{ kind: 'wall', z: WALL_B }, { kind: 'mat', z: pt(HSPU_MAT, 'headTop')[2], w: 0.36, d: 0.3, h: MAT_H }],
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

/** balls of the feet on the floor at feetZ (the chest side), toes bent so the tips rest */
const feetOn = (feetZ: number): Res => (j) => [mid2(j, 'ball', 1) - 0.022, mid2(j, 'ball', 2) - feetZ, mid2(j, 'tip', 1) - 0.013];
/** shoulders `z` metres past the wrists, away from the feet */
const shouldersAt = (z: number): Res => (j) => [mid2(j, 'sh', 2) - z];
/** lowest point of the feet at y */
const feetUp = (y: number): Res => (j) => [Math.min(j.heelL[1], j.heelR[1], j.tipL[1], j.tipR[1], j.ballL[1] - 0.022, j.ballR[1] - 0.022) - y];
const both = (...r: Res[]): Res => (j) => r.flatMap((f) => f(j));
/** hands as wide as in the handstand */
const HAND_X = pt(HS, 'wrL')[0];
const handsX: Res = (j) => [j.wrL[0] - HAND_X];
/** palms flat with the hand pointing exactly as in the handstand (the forearm turns as the arm angle changes) */
const HS_HAND = sub(pt(HS, 'kkL'), pt(HS, 'wrL'));
const palmsFlat = (vars: string[], res: Res): [string[], Res] => [
  [...vars, 'wr.0', 'sh.2'],
  (j) => [...res(j), ...[0, 1, 2].map((k) => j.kkL[k] - j.wrL[k] - HS_HAND[k])],
];
/** balanced over the palms with the shoulders at sz: solve the trunk and arm angles (plus more unknowns) */
const pressOn = (p: Pose, sz: number, vars: string[], res: Res = none): Pose =>
  stack(p, -0.035, ...palmsFlat(['sh.0', 'sh.1', ...vars], both(shouldersAt(sz), handsX, res)));

/** the humeral rotation of each key taken the short way round from the key before (fits can land a whole turn apart) */
const unwrap = (keys: Motion['keys']): Motion['keys'] =>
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
const tween = (a: Pose, b: Pose, u: number): Pose => {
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
const PRESS_FEET_Z = -0.4;
/** standing straddle folded over, hands flat between the feet, shoulders just past the hands */
const PR_STAND: Pose = onFloor(PRESS_BODY, ...palmsFlat(['rot.1', 'hp.0', 'to', 'sh.0', 'sh.1'], both(feetOn(PRESS_FEET_Z), shouldersAt(0.05), handsX)));
/** lean: the shoulders travel away from the feet until the feet are light */
const PR_LEAN: Pose = onFloor(pose(PR_STAND, sym({ sc: [18, 4] })), ...palmsFlat(['rot.1', 'hp.0', 'to', 'sh.0', 'sh.1'], both(feetOn(PRESS_FEET_Z), shouldersAt(0.15), handsX)));
/** feet float: a wide straddle pike, centre of mass over the palms */
const PR_FLOAT: Pose = pressOn(pose(PR_LEAN, sym({ hp: swing(132, 42), an: -40, to: 0 })), 0.16, ['hp.0'], feetUp(0.05));
/** hips over the shoulders, legs opening wide and rising to the sides */
const PR_MID: Pose = pressOn(pose(PR_FLOAT, sym({ hp: swing(92, 47), an: -42 }), { sp: [6, 0, 0] }), 0.09, []);
/** straddle handstand: legs wide and level, ribs in */
const PR_TOP: Pose = pressOn(pose(HS_B, straddle(44, 14), { sp: [4, 0, 0] }), 0.03, []);
/** legs closed: the stacked handstand, solved flat on the same hand spots */
const PR_HS: Pose = pressOn(pose(HS_B, { sp: [3, 0, 0] }), 0.0, []);
const PR_HS_SET: Pose = pressOn(pose(HS_B, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), 0.004, []);

/** tuck press: from a crouch on the balls of the feet, knees float to the chest, hips rise, legs extend */
const TUCK_BODY: Pose = pose(HS_BODY, sym({ sc: [14, 4], hp: swing(146, -3), kn: 132, an: 8, to: 40 }), { rot: [0, 112, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-4, 0, 0] });
const TUCK_FEET_Z = -0.3;
const TP_SQUAT: Pose = onFloor(TUCK_BODY, ...palmsFlat(['rot.1', 'hp.0', 'to', 'sh.0', 'sh.1'], both(feetOn(TUCK_FEET_Z), shouldersAt(0.06), handsX)));
const TP_LEAN: Pose = onFloor(pose(TP_SQUAT, sym({ sc: [18, 4] })), ...palmsFlat(['rot.1', 'hp.0', 'to', 'sh.0', 'sh.1'], both(feetOn(TUCK_FEET_Z), shouldersAt(0.14), handsX)));
/** tuck float on straight arms: knees tight to the chest, feet just off the floor */
const TP_FLOAT: Pose = onFloor(pose(TUCK_BODY, sym({ sh: [110, 15, -169], wr: [68, 0], hp: swing(145, -3), kn: 150, an: -20, to: 0, sc: [18, 4] }), { rot: [0, 116, 0, 0], pos: [0, 0.6, -0.15], sp: [16, 0, 0], ch: [8, 0, 0] }), ...palmsFlat(['sh.0', 'sh.1'], both(handsX, (j) => [comOf(j)[2] + 0.035])));
/** tuck handstand: hips stacked over the shoulders, knees still folded in */
const TP_TUCK: Pose = pressOn(pose(HS_B, sym({ hp: swing(112, -3), kn: 140, an: -40 }), { sp: [8, 0, 0], ch: [2, 0, 0] }), 0.03, []);
/** knees lifting: thighs up, shins still folded */
const TP_OPEN: Pose = pressOn(pose(HS_B, sym({ hp: swing(40, -3), kn: 110, an: -42 }), { sp: [5, 0, 0] }), 0.01, []);

const PR_RISE: Pose = tween(PR_FLOAT, PR_MID, 0.5);
const TP_RISE: Pose = tween(TP_FLOAT, TP_TUCK, 0.5);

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
      key(3.05, PR_RISE),
      key(3.6, PR_MID),
      key(4.8, PR_TOP, { hold: 0.4 }),
      key(6.0, PR_HS, { hold: 0.5 }),
      key(7.2, PR_HS_SET, { hold: 0.4 }),
      key(8.4, PR_HS),
      key(9.6, PR_TOP, { hold: 0.3 }),
      key(11.0, PR_MID),
      key(11.6, PR_RISE),
      key(12.2, PR_FLOAT),
      key(13.2, PR_LEAN, { hold: 0.2 }),
      key(14.2, PR_STAND),
    ]),
    contacts: [...wristPins(PR_STAND, 0, 14.2), ballPin(PR_STAND, 'L', 0, 1.8), ballPin(PR_STAND, 'R', 0, 1.8), ballPin(PR_STAND, 'L', 13.1, 14.2), ballPin(PR_STAND, 'R', 13.1, 14.2)],
  },
  {
    id: 'press-negative',
    name: 'Press negative',
    view: 70,
    tilt: 6,
    loop: 'fade',
    speed: 0.75,
    still: 0,
    keys: unwrap([key(0, PR_HS, { hold: 0.6 }), key(1.6, PR_TOP, { hold: 0.3 }), key(3.4, PR_MID), key(4.2, PR_RISE), key(5.0, PR_FLOAT), key(6.2, PR_LEAN, { hold: 0.2 }), key(7.2, PR_STAND, { hold: 0.6 })]),
    contacts: [...wristPins(PR_STAND, 0, 7.8), ballPin(PR_STAND, 'L', 6.1, 7.8), ballPin(PR_STAND, 'R', 6.1, 7.8)],
  },
  {
    id: 'straddle-lean',
    name: 'Straddle lean',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: unwrap([key(0, PR_STAND, { hold: 0.5 }), key(1.5, PR_LEAN, { hold: 1.4 }), key(3.9, PR_STAND)]),
    contacts: [...wristPins(PR_STAND, 0, 3.9), ballPin(PR_STAND, 'L', 0, 3.9), ballPin(PR_STAND, 'R', 0, 3.9)],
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
      key(3.3, TP_RISE),
      key(3.8, TP_TUCK, { hold: 0.3 }),
      key(5.0, TP_OPEN),
      key(6.0, PR_HS, { hold: 0.6 }),
      key(7.2, PR_HS_SET, { hold: 0.3 }),
      key(8.2, PR_HS),
      key(9.2, TP_OPEN),
      key(10.2, TP_TUCK, { hold: 0.3 }),
      key(11.1, TP_RISE),
      key(11.7, TP_FLOAT, { hold: 0.3 }),
      key(12.8, TP_LEAN, { hold: 0.2 }),
      key(13.8, TP_SQUAT),
    ]),
    contacts: [...wristPins(TP_SQUAT, 0, 13.8), ballPin(TP_SQUAT, 'L', 0, 1.6), ballPin(TP_SQUAT, 'R', 0, 1.6), ballPin(TP_SQUAT, 'L', 12.7, 13.8), ballPin(TP_SQUAT, 'R', 12.7, 13.8)],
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
    contacts: [...wristPins(TP_SQUAT, 0, 6.0), ballPin(TP_SQUAT, 'L', 0, 1.6), ballPin(TP_SQUAT, 'R', 0, 1.6), ballPin(TP_SQUAT, 'L', 4.9, 6.0), ballPin(TP_SQUAT, 'R', 4.9, 6.0)],
  },
  {
    id: 'tuck-negative',
    name: 'Handstand to tuck negative',
    view: 70,
    tilt: 6,
    loop: 'fade',
    speed: 0.75,
    still: 0,
    keys: unwrap([key(0, PR_HS, { hold: 0.6 }), key(1.6, TP_OPEN), key(2.9, TP_TUCK, { hold: 0.3 }), key(3.95, TP_RISE), key(4.8, TP_FLOAT, { hold: 0.3 }), key(5.9, TP_LEAN, { hold: 0.2 }), key(6.9, TP_SQUAT, { hold: 0.6 })]),
    contacts: [...wristPins(TP_SQUAT, 0, 7.5), ballPin(TP_SQUAT, 'L', 5.8, 7.5), ballPin(TP_SQUAT, 'R', 5.8, 7.5)],
  },
];

// ---------------------------------------------------------------- headstand and forearm stands
// hands and forearms keep their spots through wrist pins; the palms are solved flat with the fingers toward
// the head side (+z) so the forearm, not the wrist, turns them

/** tripod: the crown on the floor at z = HEAD_Z, hands flat a forearm's height below the elbows, toward the chest side */
const HEAD_Z = 0.1;
const TRI_HAND: V3 = [0.2, WR_Y, -0.2];
/** palm flat, fingers pointing +z (toward the head in the tripod, along the forearm on the floor) */
const FINGERS_FWD: V3 = [0, -0.004, 0.095];
const fingersFwd: Res = (j) => [0, 1, 2].map((k) => j.kkL[k] - j.wrL[k] - FINGERS_FWD[k]);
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
const HD_BASE: Pose = tripod(pose(TRI_BODY, sym({ hp: swing(120, -3), kn: 0, an: -10, to: 30 }), { rot: [0, 150, 0, 0] }), null, ['hp.0', 'to'], feetOn(-0.62));
const HD_WALK: Pose = tripod(pose(HD_BASE, sym({ hp: swing(135, -3) })), -0.1, ['hp.0', 'to'], (j) => [mid2(j, 'ball', 1) - 0.022, mid2(j, 'tip', 1) - 0.013]);
/** knees to the chest, feet off: the weight shared by the crown and both hands */
const HD_TUCK: Pose = tripod(pose(TRI_BODY, sym({ hp: swing(132, -3), kn: 140, an: -36, to: 0 }), { rot: [0, 168, 0, 0], sp: [8, 0, 0] }), -0.06);
/** hips stacked, thighs rising with the knees still bent */
const stacked: Res = (j) => [j.pelvis[2] - mid2(j, 'sh', 2)];
/** seed for the stacked tripod: neck softly flexed so the shoulders sit between crown and hands */
const TRI_UP: Pose = pose(TRI_BODY, sym({ sh: [82, 25, 0], el: 84, pr: 63, wr: [93, 0] }), { rot: [0, 176, 0, 0], pos: [0, 0.78, -0.06], nk: [24, 0, 0] });
const HD_KNEES: Pose = tripod(pose(TRI_UP, sym({ hp: swing(40, -3), kn: 105, an: -40, to: 0 }), { sp: [5, 0, 0] }), null, [], stacked);
/** straight headstand: legs together and pointed, ribs in */
const HD_UP: Pose = tripod(pose(TRI_UP, LEGS_TOGETHER, { sp: [3, 0, 0] }), null, [], stacked);
const HD_SET: Pose = tripod(pose(HD_UP, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), null, [], (j) => [j.pelvis[2] - mid2(j, 'sh', 2) - 0.006]);

/** forearms flat on the floor, elbows at z = 0 under the shoulders, forearms pointing +z */
const FS_ARMS: Pose = sym({ sh: [176, 6, 0], el: 92, pr: 86, wr: [6, 0], hd: 0.15, sc: [12, 6] });
const onElbows = (p: Pose, vars: string[], res: Res): Pose =>
  fit(p, ['pos.1', 'pos.2', 'el', 'wr.0', 'pr', ...vars], (j) => [
    mid2(j, 'el', 1) - 0.045,
    mid2(j, 'el', 2),
    mid2(j, 'wr', 1) - 0.035,
    ...fingersFwd(j).slice(0, 2),
    ...res(j),
  ]);
/** dolphin: hips high, straight legs to the balls of the feet, shoulders a little behind the elbows */
const DOLPH: Pose = onElbows(pose(STAND, FS_ARMS, sym({ hp: swing(100, -3), kn: 0, an: -10, to: 30 }), { rot: [0, 150, 0, 0], pos: [0, 1.0, -0.3], sp: [4, 0, 0], nk: [-10, 0, 0] }), ['rot.1', 'sh.0', 'hp.0', 'to'], both(feetOn(-0.8), shouldersAt(-0.1)));
/** dolphin push-up: the shoulders glide forward past the elbows, hips lower */
const DOLPH_FWD: Pose = onElbows(pose(DOLPH, { sp: [2, 0, 0] }), ['rot.1', 'sh.0', 'hp.0', 'to'], both(feetOn(-0.8), shouldersAt(0.1)));
/** walked in: hips stacked over the shoulders, feet close */
const FS_WALK: Pose = onElbows(pose(DOLPH, sym({ hp: swing(140, -3) })), ['rot.1', 'sh.0', 'hp.0', 'to'], both(feetOn(-0.42), shouldersAt(-0.01)));
/** forearm stand: centre of mass over the forearms, a long gentle line with the legs together and pointed */
const fsBal = (p: Pose, vars: string[] = [], res: Res = none): Pose =>
  onElbows(p, ['rot.1', 'sh.0', ...vars], both((j) => [comOf(j)[2] - 0.07, mid2(j, 'sh', 2) - 0.0], res));
const FS_UP: Pose = fsBal(pose(STAND, FS_ARMS, LEGS_TOGETHER, { rot: [0, 182, 0, 0], pos: [0, 1.0, 0], sp: [-3, 0, 0], ch: [-2, 0, 0], nk: [-12, 0, 0] }));
const FS_SET: Pose = fsBal(pose(FS_UP, { sp: [-4.5, 0, 0], ch: [-2.5, 0, 0] }));
/** split forearm stand: front leg toward the chest side, back leg past vertical */
const FS_SPLIT: Pose = fsBal(pose(FS_UP, splitLegs(62, 48)));
/** tuck between the walk-in and the split: both feet just off the floor */
const FS_HOP: Pose = fsBal(pose(FS_UP, { hpL: swing(150, -3), knL: 90, anL: -30, hpR: swing(110, -3), knR: 20, anR: -30 }, { sp: [6, 0, 0] }));
/** wall forearm stand: fingers a hand from the wall on the back side, heels resting on it */
const FS_WALL_Z = 0.5;
const FS_WALL: Pose = onElbows(pose(FS_UP, { sp: [-8, 0, 0], ch: [-4, 0, 0] }), ['rot.1', 'sh.0'], (j) => [Math.max(j.heelL[2], j.heelR[2]) + 0.03 - FS_WALL_Z, mid2(j, 'sh', 2) - 0.02]);

const elbowPins = (p: Pose, from: number, to: number): Contact[] => wristPins(p, from, to);

const HEADSTANDS: Motion[] = [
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
    contacts: [...wristPins(HD_WALK, 0, 10.5), ballPin(HD_WALK, 'L', 0, 0.75), ballPin(HD_WALK, 'R', 0, 0.75), ballPin(HD_WALK, 'L', 10.3, 10.5), ballPin(HD_WALK, 'R', 10.3, 10.5)],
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
    view: 74,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    props: [{ kind: 'wall', z: FS_WALL_Z }],
    keys: unwrap([key(0, FS_WALK, { hold: 0.6 }), key(1.3, FS_HOP), key(2.3, FS_SPLIT), key(3.4, FS_WALL, { hold: 2.4 }), key(6.6, FS_SPLIT), key(7.6, FS_HOP), key(8.6, FS_WALK)]),
    contacts: [...elbowPins(FS_WALK, 0, 8.6), ballPin(FS_WALK, 'L', 0, 0.75), ballPin(FS_WALK, 'R', 0, 0.75), ballPin(FS_WALK, 'L', 8.4, 8.6), ballPin(FS_WALK, 'R', 8.4, 8.6)],
  },
];

// ---------------------------------------------------------------- dragon flags on a bench
// lying on a flat bench, hands gripping its sides behind the head; the body pivots about the upper back,
// which stays on the bench at the same spot; the hands keep their grip (wrist pins, arms solved to them)

const BENCH_H = 0.42;
const DF_SH_Z = -0.45;
const BENCH = { kind: 'box' as const, z: 0.02, w: 0.34, d: 1.7, h: BENCH_H };
const GRIP_L: V3 = [0.21, BENCH_H + 0.015, DF_SH_Z - 0.3];
const GRIP_R: V3 = [-GRIP_L[0], GRIP_L[1], GRIP_L[2]];
const DF_ARMS: Pose = sym({ sh: [150, 30, 0], el: 105, pr: 0, hd: 0.85, sc: [0, 4] });
/**
 * set a body on the bench: the lowest point of the trunk and head on the bench top, the shoulders over
 * their spot, then both hands to their grips
 */
const onBench = (p: Pose, arms: Pose = DF_ARMS): Pose => {
  const placed = fit(p, ['pos.1', 'pos.2'], (j) => [lowest(j) - BENCH_H - 0.002, mid2(j, 'sh', 2) - DF_SH_Z], ['torso', 'head']);
  const l = handTo(placed, 'L', () => GRIP_L, arms);
  return handTo(l, 'R', () => GRIP_R);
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
/** tucked version: knees bent, hips open so the thighs stay in line with the trunk */
const DF_T_CANDLE: Pose = dfAt(-172, DF_TUCKED, 3);
const DF_T_MID: Pose = dfAt(-130, DF_TUCKED, 3);
const DF_T_LOW: Pose = dfAt(-106, DF_TUCKED, 3);
/** one leg straight, the other tucked with its thigh in line: one step longer than the tuck */
const DF_ONE: Pose = pose(DF_STRAIGHT, { knR: 115 });
const DF_O_CANDLE: Pose = dfAt(-172, DF_ONE, 3);
const DF_O_MID: Pose = dfAt(-128, DF_ONE, 3);
const DF_O_LOW: Pose = dfAt(-105, DF_ONE, 3);
/** knees pulled in to roll back up after a negative */
const DF_ROLL: Pose = dfAt(-112, sym({ hp: swing(120, -3), kn: 120, an: -40, to: 0 }), 10);

const gripsPins = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: GRIP_L },
  { limb: 'hR', from, to, at: GRIP_R },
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
const PAR = { kind: 'parallettes' as const, gap: 0.5, h: PAR_H };
const PAR_WRIST: V3 = [0.25, PAR_H + 0.05, 0];
/** upright trunk, straight arms down beside the hips gripping, shoulders pushed down away from the ears, legs forward */
const SIT_BODY: Pose = pose(STAND, sym({ sh: [8, 90, 0], el: 0, pr: 0, hd: 0.9, sc: [-12, 4], hp: swing(90, -3), kn: 0, an: -38, to: 0 }), {
  pos: [0, 0.4, 0],
  rot: [0, 4, 0, 0],
  sp: [6, 0, 0],
  ch: [6, 0, 0],
  nk: [-6, 0, 0],
});
/** the same with the palms flat on the floor, fingers forward */
const FLAT_SIT: Pose = pose(SIT_BODY, PALMS, sym({ sh: [8, 80, 0], pr: 88, wr: [80, 0] }));
/** straight legs ahead with the ankles `lift` metres above the hip joints */
const legsAt = (lift: number): Res => (j) => [mid2(j, 'an', 1) - mid2(j, 'hp', 1) - lift];
/** knees pulled to the chest: the lowest point of the feet at footY (the hip angle absorbs it; the knee bend stays as posed) */
const tucked = (footY: number, s?: 'L' | 'R'): Res => (j) => {
  const sides = s ? [s] : ['L', 'R'];
  return [Math.min(...sides.flatMap((k) => [j[`heel${k}`][1], j[`tip${k}`][1], j[`ball${k}`][1] - 0.022])) - footY];
};
/**
 * a support hold on straight arms: wrists on their spot, the centre of mass `lean` ahead of the hands (the arm angle
 * and the body's place absorb it), then the leg rule; the trunk angle stays as posed unless 'rot.1' is in legVars
 */
const supportOn = (p: Pose, wrist: V3, legVars: string[], legRes: Res, lean = 0): Pose =>
  fit(pose(p, sym({ el: 0 })), ['pos.1', 'pos.2', 'sh.0', 'sh.1', ...legVars], (j) => [
    j.wrL[0] - wrist[0],
    mid2(j, 'wr', 1) - wrist[1],
    mid2(j, 'wr', 2) - wrist[2],
    comOf(j)[2] - wrist[2] - lean,
    ...legRes(j),
  ]);
/** sitting: the lowest torso point on the floor, wrists at x/y of `wrist` (and at its z when given, else wherever the arm reaches) */
const seatedOn = (p: Pose, wrist: number[], vars: string[] = [], res: Res = none): Pose =>
  fit(
    p,
    ['pos.1', 'sh.0', 'sh.1', ...(wrist.length > 2 ? ['pos.2'] : []), ...vars],
    (j) => [
      j.wrL[0] - wrist[0],
      mid2(j, 'wr', 1) - wrist[1],
      ...(wrist.length > 2 ? [mid2(j, 'wr', 2) - wrist[2]] : []),
      lowest(j) + 0.004,
      ...res(j),
    ],
    ['torso'],
  );
const gripPins = (from: number, to: number, w: V3 = PAR_WRIST): Contact[] => [
  { limb: 'hL', from, to, at: [w[0], w[1], w[2]] },
  { limb: 'hR', from, to, at: [-w[0], w[1], w[2]] },
];
const flatPins = (p: Pose, from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: floorHand(p, 'L'), flat: true, turn: 8 },
  { limb: 'hR', from, to, at: floorHand(p, 'R'), flat: true, turn: 8 },
];
const anklePins = (p: Pose, from: number, to: number, side: ('L' | 'R')[] = ['L', 'R']): Contact[] =>
  side.map((s) => ({ limb: `f${s}` as const, from, to, at: pt(p, `an${s}`) }));

// on the parallettes
/** sitting between the parallettes, hands on the grips, elbows bent back */
const SEAT_PAR: Pose = seatedOn(pose(SIT_BODY, sym({ el: 60, sh: [20, 150, 0], sc: [0, 0] }), { rot: [0, -4, 0, 0], sp: [3, 0, 0], ch: [3, 0, 0] }), PAR_WRIST, ['el', 'hp.0'], (j) => [
  j.elL[0] - j.wrL[0] - 0.02,
  mid2(j, 'heel', 1) - 0.002,
]);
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
const V_PAR: Pose = supportOn(pose(SIT_BODY, sym({ hp: swing(120, -3), an: -44 }), { rot: [0, -20, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-10, 0, 0] }), PAR_WRIST, ['hp.0'], legsAt(0.64), 0.0);
/** feet-supported V-sit: heels on a box, hips lifted between the parallettes */
const VS_H = 0.45;
const V_SUPPORT: Pose = supportOn(pose(V_PAR, sym({ hp: swing(108, -3), an: -30 }), { rot: [0, -12, 0, 0] }), PAR_WRIST, ['hp.0'], (j) => [mid2(j, 'heel', 1) - VS_H - 0.002], 0.0);
const VS_BOX = { kind: 'box' as const, z: pt(V_SUPPORT, 'heelL')[2] + 0.06, h: VS_H, w: 0.5, d: 0.3 };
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
const SIT_LIFT: Pose = reSit(pose(SIT_FLOOR, { rot: [0, -17, 0, 0] }), ['hp.0'], (j) => [mid2(j, 'heel', 1) - 0.07]);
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
    [...gripPins(0, 3.4), ...anklePins(SEAT_PAR, 0, 3.4)],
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
    flatPins(SIT_FLOOR, 0, 4.8),
    [],
  ),
  sitMotion(
    'floor-lsit',
    'Floor L-sit',
    [key(0, SIT_FLOOR, { hold: 0.5 }), key(1.4, L_FLOOR, { hold: 2.4 }), key(4.9, SIT_FLOOR)],
    [...flatPins(SIT_FLOOR, 0, 4.9), ...anklePins(SIT_FLOOR, 0, 0.6), ...anklePins(SIT_FLOOR, 4.7, 4.9)],
    [],
  ),
  sitMotion(
    'seated-knee-tucks',
    'Seated knee tucks',
    [key(0, SIT_FLOOR, { hold: 0.4 }), key(1.2, SIT_TUCK, { hold: 0.7 }), key(2.8, SIT_FLOOR)],
    [...flatPins(SIT_FLOOR, 0, 2.8), ...anklePins(SIT_FLOOR, 0, 0.45), ...anklePins(SIT_FLOOR, 2.6, 2.8)],
    [],
  ),
  sitMotion(
    'seated-leg-lifts',
    'Seated straight-leg lifts',
    [key(0, SIT_FLOOR, { hold: 0.4 }), key(1.1, SIT_LIFT, { hold: 0.8 }), key(2.8, SIT_FLOOR)],
    [...flatPins(SIT_FLOOR, 0, 2.8), ...anklePins(SIT_FLOOR, 0, 0.45), ...anklePins(SIT_FLOOR, 2.6, 2.8)],
    [],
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

export const CORE: Motion[] = [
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
      key(1.7, onHands(pose(HS_BODY, { sp: [5, 0, 0], ch: [1, 0, 0] }), -0.05), sym({ hd: 0.12 })),
      // and back over the heel of the hand
      key(3.2, onHands(pose(HS_BODY, { sp: [1.5, 0, 0], ch: [-1, 0, 0], nk: [-12, 0, 0] }), -0.022), sym({ hd: 0 })),
      key(4.6, onHands(HS_BODY, -0.04)),
      key(5.8, HS),
    ],
    contacts: handPins(0, 5.8),
  },
];

