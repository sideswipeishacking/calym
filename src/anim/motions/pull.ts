/**
 * Pulling and levers: hangs, rows, pull-ups and chin-ups, muscle-ups, front and back levers, skin the cat,
 * hanging leg raises.
 *
 * Straight-arm work (hangs, levers, skin the cat, leg raises) is placed by `lever()`: a small forward-kinematics
 * model of the rig finds where the pelvis must be so locked arms just reach the bar and the centre of mass sits
 * under the grip, the way a still body hangs. Hand pins follow the grip around the bar as the arms turn.
 */
import { FLOOR, GRIP, key, mirror, pose, REST, sym } from '../kit.ts';
import { compile, LAYOUT, NCH, sample } from '../timeline.ts';
import type { Contact, Key, Motion, Pose, V3 } from '../types';

// ---------------------------------------------------------------- geometry (plain math, mirrors the rig)

const RAD = Math.PI / 180;
const rx = (v: V3, d: number): V3 => {
  const c = Math.cos(d * RAD);
  const s = Math.sin(d * RAD);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
};
const ry = (v: V3, d: number): V3 => {
  const c = Math.cos(d * RAD);
  const s = Math.sin(d * RAD);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
};
const rz = (v: V3, d: number): V3 => {
  const c = Math.cos(d * RAD);
  const s = Math.sin(d * RAD);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
};
/** rotate v about the unit axis a by d degrees */
const rax = (v: V3, a: V3, d: number): V3 => {
  const c = Math.cos(d * RAD);
  const s = Math.sin(d * RAD);
  const dot = a[0] * v[0] + a[1] * v[1] + a[2] * v[2];
  const cr: V3 = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]];
  return [v[0] * c + cr[0] * s + a[0] * dot * (1 - c), v[1] * c + cr[1] * s + a[1] * dot * (1 - c), v[2] * c + cr[2] * s + a[2] * dot * (1 - c)];
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const mid = (a: V3, b: V3): V3 => mul(add(a, b), 0.5);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const r1 = (x: number) => Math.round(x * 10) / 10;

/**
 * Pelvis-local shoulder joints and the centre of mass of everything except the arms, for a pose
 * (same joint offsets and rotation order as the rig).
 */
function bodyFrame(p: Required<Pose>) {
  const spineQ = (v: V3, c: V3) => rx(rz(ry(v, c[2]), -c[1]), c[0]);
  const inChest = (v: V3) => add([0, 0.12, 0], spineQ(add([0, 0.18, 0], spineQ(v, p.ch)), p.sp));
  const shoulder = (side: 1 | -1) => {
    const sc = side > 0 ? p.scL : p.scR;
    const sh = side > 0 ? p.shL : p.shR;
    const scE = sc[0] + Math.max(0, Math.min(sh[0], 180) - 70) * 0.13;
    return inChest(add([0.035 * side, 0.15, -0.01], rz(ry([0.15 * side, 0.01, 0.005], -sc[1] * side), scE * side)));
  };
  const leg = (side: 1 | -1) => {
    const hp = side > 0 ? p.hpL : p.hpR;
    const kn = side > 0 ? p.knL : p.knR;
    const pl = hp[1] * RAD;
    const ax: V3 = [-Math.cos(pl), 0, Math.sin(pl) * side];
    const thigh = (v: V3) => rax(ry(v, -hp[2] * side), ax, hp[0]);
    const hip: V3 = [0.092 * side, -0.055, 0];
    const knee = add(hip, thigh([0, -0.43, 0]));
    return { hip, knee, ankle: add(knee, thigh(rx([0, -0.415, 0], kn))) };
  };
  const L = leg(1);
  const R = leg(-1);
  const parts: [V3, number][] = [
    [mul(inChest([0, 0.205, -0.005]), 0.5), 0.497],
    [inChest([0, 0.32, 0.005]), 0.081],
    [mid(L.hip, L.knee), 0.1],
    [mid(R.hip, R.knee), 0.1],
    [mid(L.knee, L.ankle), 0.0465],
    [mid(R.knee, R.ankle), 0.0465],
    [L.ankle, 0.0145],
    [R.ankle, 0.0145],
  ];
  let c: V3 = [0, 0, 0];
  for (const [pt, m] of parts) c = add(c, mul(pt, m / 0.9));
  return { sL: shoulder(1), sR: shoulder(-1), com: c, kneeL: L.knee, kneeR: R.knee, ankleL: L.ankle, ankleR: R.ankle, chest: inChest([0, 0.1, 0.13]) };
}

interface Grip {
  /** bar (or ring) height and z */
  h: number;
  z: number;
  /** half the distance between the hands */
  gx: number;
  /** wrist to grip centre, 0.055 on a bar */
  palm?: number;
}
interface Hang {
  pose: Pose;
  wL: V3;
  wR: V3;
}

/**
 * Straight-arm hang at body angle `back` (the pelvis-to-shoulder line, measured like salto: 0 hanging upright,
 * −90 front lever face up, −180 inverted, −270 back lever face down, −300…−320 German hang). The pelvis goes
 * where locked arms just reach the grip (a few millimetres over, so the elbows stay locked) and the centre of
 * mass sits under the grip, shifted by `comZ` (pendulum swings). The arms are posed toward the bar so the IK
 * keeps their twist, and the wrist pins follow the hand around the bar.
 */
function lever(shape: Pose, back: number, g: Grip, o: { comZ?: number; lock?: number } = {}): Hang {
  const palm = g.palm ?? 0.055;
  const comZ = o.comZ ?? 0;
  // shoulder to wrist: the arm is 0.545 long; holds sit 4 mm past it (locked, no flicker), the bottom of a
  // rep just short of it (the elbow eases straight instead of snapping)
  const lock = o.lock ?? 0.549;
  let p = { ...REST, ...shape } as Required<Pose>;
  let salto = back;
  let pos: V3 = [0, 0, 0];
  let u: V3 = [0, 1, 0];
  for (let it = 0; it < 5; it++) {
    const f = bodyFrame(p);
    const s = mid(f.sL, f.sR);
    salto = back - Math.atan2(s[2], s[1]) / RAD;
    const oS = rx(s, salto);
    const oC = rx(f.com, salto);
    const dx = (f.sL[0] - f.sR[0]) / 2 - g.gx;
    const ryz = Math.sqrt(lock * lock - dx * dx) + palm;
    const uz = Math.max(-0.97, Math.min(0.97, (0.9 * (oC[2] - oS[2]) - comZ) / (ryz - 0.0246)));
    u = [0, Math.sqrt(1 - uz * uz), uz];
    pos = [0, g.h - ryz * u[1] - oS[1], g.z - ryz * u[2] - oS[2]];
    const db = rx(u, -salto);
    let e = Math.atan2(db[2], -db[1]) / RAD;
    if (e < -150) e += 360;
    p = { ...p, shL: [e, 0, p.shL[2]], shR: [e, 0, p.shR[2]] };
  }
  const w = (x: number): V3 => [r3(x), r3(g.h - palm * u[1]), r3(g.z - palm * u[2])];
  return {
    pose: { ...shape, pos: [r3(pos[0]), r3(pos[1]), r3(pos[2])], rot: [0, r1(salto), 0, 0], shL: [r1(p.shL[0]), 0, p.shL[2]], shR: [r1(p.shR[0]), 0, p.shR[2]] },
    wL: w(g.gx),
    wR: w(-g.gx),
  };
}

type Step = [t: number, shape: Pose, back: number, opt?: { hold?: number; comZ?: number; lock?: number; extra?: Pose }];

const toPose = (v: Float64Array): Pose => {
  const p: Record<string, number | number[]> = {};
  for (const [k, [o, n]] of Object.entries(LAYOUT)) p[k] = n === 1 ? v[o] : Array.from(v.subarray(o, o + n));
  return p as Pose;
};

/**
 * Keys plus hand pins for a straight-arm sequence on one grip. The steps' shapes and body angles are first
 * splined exactly as the engine splines keys, then re-solved with lever() every few degrees, so the locked
 * arms reach the bar all the way through a raise and not only at the steps. Each pin covers its key and
 * hands over halfway to the next.
 */
function hangSeq(g: Grip, steps: Step[], cycle = true): { keys: Key[]; contacts: Contact[] } {
  // body angle, comZ and lock ride along in rot and pos so they spline with the shape
  const proto: Motion = {
    id: '',
    name: '',
    loop: cycle ? 'cycle' : 'fade',
    keys: steps.map(([t, shape, back, o]) => key(t, shape, o?.extra ?? {}, { pos: [0, o?.comZ ?? 0, o?.lock ?? 0.549], rot: [0, back, 0, 0] }, o?.hold ? { hold: o.hold } : {})),
  };
  const tl = compile(proto);
  const vec = new Float64Array(NCH);
  const t0 = steps[0][0];
  const at = (t: number) => {
    sample(tl, t - t0, vec);
    const p = toPose(vec);
    const [, comZ, lock] = p.pos as V3;
    const back = (p.rot as number[])[1];
    delete p.pos;
    delete p.rot;
    return lever(p, back, g, { comZ, lock });
  };
  const keys: Key[] = [];
  const hs: Hang[] = [];
  const span: [number, number][] = [];
  steps.forEach(([t, , back, o], i) => {
    const h = at(t);
    keys.push(key(t, h.pose, o?.hold ? { hold: o.hold } : {}));
    hs.push(h);
    const end = t + (o?.hold ?? 0);
    span.push([t, end]);
    const next = steps[i + 1];
    if (!next) return;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(next[2] - back) / 7, (next[0] - end) / 0.3)));
    for (let j = 1; j < n; j++) {
      const tj = r3(end + ((next[0] - end) * j) / n);
      const hj = at(tj);
      keys.push(key(tj, hj.pose));
      hs.push(hj);
      span.push([tj, tj]);
    }
  });
  const contacts: Contact[] = [];
  for (const side of ['hL', 'hR'] as const) {
    let start = span[0][0];
    for (let i = 0; i < hs.length; i++) {
      const w = side === 'hL' ? hs[i].wL : hs[i].wR;
      const next = i + 1 < hs.length ? (side === 'hL' ? hs[i + 1].wL : hs[i + 1].wR) : null;
      if (next && Math.hypot(next[0] - w[0], next[1] - w[1], next[2] - w[2]) < 0.003) continue;
      const end = next ? r3((span[i][1] + span[i + 1][0]) / 2) : span[i][1];
      contacts.push({ limb: side, from: start, to: end, at: w });
      start = end;
    }
  }
  return { keys, contacts };
}

// ---------------------------------------------------------------- shapes

const BAR = 2.3;
const GX = 0.25;
/** hanging wrist height under a bar */
const WY = BAR - 0.055;
const ON_BAR: Grip = { h: BAR, z: 0, gx: GX };
const PIN_BAR = (from: number, to: number, gx = GX, z = 0): Contact[] => [
  { limb: 'hL', from, to, at: [gx, WY, z] },
  { limb: 'hR', from, to, at: [-gx, WY, z] },
];

/** overhand grip, arms locked overhead */
const ARMS_UP: Pose = pose(GRIP, sym({ sh: [178, 0, 0], el: 0, pr: 85, wr: [0, 0] }));
/** dead hang: shoulders shrugged to the ears, legs long and loose, toes relaxed */
export const DEAD: Pose = pose(ARMS_UP, sym({ sc: [16, 2], hp: [6, 0, 0], kn: 6, an: -24, to: 0 }), { sp: [2, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] });
/** active hang: shoulder blades pulled down and back, ribs down, legs together, toes pointed */
const ACTIVE: Pose = pose(DEAD, sym({ sc: [-8, -6], hp: [9, 0, 0], kn: 0, an: -40 }), { sp: [5, 0, 0], ch: [2, 0, 0], nk: [4, 0, 0] });

/** the two ends of an active hang, clearly apart: hanging loose with the ears buried, and set with a long neck */
const HANG_LOOSE: Pose = pose(DEAD, sym({ sc: [20, 3], hp: [5, 0, 0], kn: 14, an: -18 }), { nk: [5, 0, 0] });
const HANG_SET: Pose = pose(ACTIVE, sym({ sc: [-14, -8] }), { ch: [-2, 0, 0], nk: [0, 0, 0] });
/** close-up for shoulder-blade moves in the hang: hands to waist */
const UPPER: Motion['frame'] = { min: [-0.36, 1.15, -0.2], max: [0.36, 2.4, 0.2] };

/** blend two poses channel by channel (f = 0 gives a, 1 gives b) */
function lerpPose(a: Pose, b: Pose, f: number): Pose {
  const out: Record<string, number | number[]> = {};
  const A = a as Record<string, number | number[]>;
  const B = b as Record<string, number | number[]>;
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const x = A[k] ?? B[k];
    const y = B[k] ?? A[k];
    out[k] = typeof x === 'number' ? r3(x + ((y as number) - x) * f) : (x as number[]).map((v, i) => r3(v + ((y as number[])[i] - v) * f));
  }
  return out as Pose;
}

// ---------------------------------------------------------------- bent-arm pulls on the bar

interface PullGrip {
  /** half the distance between the hands */
  gx: number;
  /** forearm turn: 85 overhand, −85 underhand (chin-up) */
  pr: number;
  /** upper-arm plane while the elbows start to bend: 15 elbows forward (chin-up) … 80 elbows out (wide) */
  plane: number;
  /** grip height (default the pull-up bar) and wrist to grip centre (default 0.055, a bar) */
  h?: number;
  palm?: number;
}
const OVERHAND: PullGrip = { gx: GX, pr: 85, plane: 35 };
const UNDERHAND: PullGrip = { gx: 0.18, pr: -85, plane: 15 };
const WIDE: PullGrip = { gx: 0.42, pr: 85, plane: 70 };
const ARCHER: PullGrip = { gx: 0.48, pr: 85, plane: 75 };
const barOf = (g: PullGrip): Grip => ({ h: g.h ?? BAR, z: 0, gx: g.gx, palm: g.palm });
/** both wrists pinned on the grip of g */
const pinGrip = (g: PullGrip, from: number, to: number): Contact[] => {
  const wy = r3((g.h ?? BAR) - (g.palm ?? 0.055));
  return [
    { limb: 'hL', from, to, at: [g.gx, wy, 0] },
    { limb: 'hR', from, to, at: [-g.gx, wy, 0] },
  ];
};
/** bottom of a rep: dead hang, elbows just short of locking; `legs` changes the leg position (placed with it) */
const bottomOf = (g: PullGrip, legs: Pose = {}): Pose => lever(pose(DEAD, sym({ pr: g.pr }), legs), 0, barOf(g), { lock: 0.5445 }).pose;
/** shoulder blades set, elbows just starting to bend */
const setOf = (g: PullGrip, legs: Pose = {}): Pose =>
  pose(lever(pose(ACTIVE, sym({ pr: g.pr }), legs), 0, barOf(g), { lock: 0.536 }).pose, sym({ sh: [168, g.plane, 4], el: 14 }));
/** end of the lowering: shoulders letting go toward the ears, elbows nearly straight */
const lowOf = (g: PullGrip, legs: Pose = {}): Pose =>
  pose(lever(pose(DEAD, sym({ pr: g.pr, sc: [6, -2], hp: [8, 0, 0], an: -34 }), legs), 0, barOf(g), { lock: 0.53 }).pose, sym({ sh: [170, g.plane, 4], el: 18 }));

export const PULL_MID: Pose = pose(ACTIVE, sym({ sc: [-10, -8], sh: [100, 50, 6], el: 85, hp: [14, 0, 0], kn: 3 }), {
  pos: [0, 1.48, -0.07],
  sp: [4, 0, 0],
  ch: [-3, 0, 0],
  nk: [-6, 0, 0],
});
export const PULL_TOP: Pose = pose(ACTIVE, sym({ sc: [-10, -12], sh: [40, 62, 8], el: 142, hp: [18, 0, 0], kn: 6 }), {
  pos: [0, 1.79, -0.11],
  sp: [2, 0, 0],
  ch: [-4, 0, 0],
  nk: [-14, 0, 0],
});
const CHIN_MID: Pose = pose(PULL_MID, sym({ pr: -85, sh: [100, 22, -4], el: 88 }), { pos: [0, 1.49, -0.07], ch: [-4, 0, 0] });
const CHIN_TOP: Pose = pose(PULL_TOP, sym({ pr: -85, sc: [-10, -14], sh: [30, 25, -6], el: 146, hp: [16, 0, 0] }), { pos: [0, 1.81, -0.11], ch: [-8, 0, 0] });
const WIDE_MID: Pose = pose(PULL_MID, sym({ sh: [105, 85, -75], el: 74 }), { pos: [0, 1.5, -0.06] });
const WIDE_TOP: Pose = pose(PULL_TOP, sym({ sh: [70, 88, -55], el: 112, hp: [14, 0, 0] }), { pos: [0, 1.76, -0.09], nk: [-12, 0, 0] });
/** chest to the bar: leaning back, elbows driven down and behind the body */
export const C2B_TOP: Pose = pose(PULL_TOP, sym({ sc: [-10, -16], sh: [12, 55, 10], el: 128, hp: [16, 0, 0], kn: 8 }), {
  pos: [0, 1.9, -0.01],
  rot: [0, -12, 0, 0],
  sp: [-4, 0, 0],
  ch: [-8, 0, 0],
  nk: [-5, 0, 0],
});

interface Rep {
  grip: PullGrip;
  mid: Pose;
  top: Pose;
  /** seconds: bottom pause, pull, top squeeze, lowering */
  pause?: number;
  up?: number;
  hold?: number;
  down?: number;
  view?: number;
  still?: number;
  props?: Motion['props'];
  /** pose changes at the top (e.g. the grip relaxing in a high pull) */
  atTop?: Pose;
  /** a leg position kept through the whole rep (weighted, band-assisted) */
  legs?: Pose;
}
/** one strict rep from a still dead hang: set the shoulders, pull, squeeze, lower slower than the pull */
function pullRep(id: string, name: string, r: Rep): Motion {
  const { grip: g, mid, top } = r;
  const pause = r.pause ?? 0.35;
  const up = r.up ?? 1.4;
  const hold = r.hold ?? 0.3;
  const down = r.down ?? 1.95;
  const t3 = pause + up;
  const t6 = r3(t3 + hold + down);
  const legs = r.legs ?? {};
  return {
    id,
    name,
    view: r.view ?? 58,
    loop: 'cycle',
    speed: 0.6,
    still: r.still ?? 3,
    props: r.props ?? [{ kind: 'bar', h: g.h ?? BAR }],
    keys: [
      key(0, bottomOf(g, legs), { hold: pause }),
      key(r3(pause + up * 0.18), setOf(g, legs)),
      key(r3(pause + up * 0.6), mid, legs),
      key(r3(t3), top, legs, r.atTop ?? {}, { hold }),
      key(r3(t3 + hold + down * 0.3), mid, legs),
      key(r3(t3 + hold + down * 0.74), lowOf(g, legs)),
      key(t6, bottomOf(g, legs)),
    ],
    contacts: pinGrip(g, 0, t6),
  };
}
/** a slow lowering from the top to a dead hang at an even speed; plays once and fades */
function negative(id: string, name: string, g: PullGrip, top: Pose, mid: Pose, o: { secs?: number; from?: Pose; view?: number } = {}): Motion {
  const secs = o.secs ?? 5;
  const start = o.from ?? top;
  const st = 0.7;
  const k = (f: number) => r3(st + secs * f);
  return {
    id,
    name,
    view: o.view ?? 58,
    speed: 0.6,
    still: 2,
    props: [{ kind: 'bar', h: BAR }],
    keys: [
      key(0, start, { hold: st }),
      key(k(0.25), lerpPose(top, mid, 0.5)),
      key(k(0.5), mid),
      key(k(0.75), lerpPose(mid, lowOf(g), 0.5)),
      key(k(0.95), lowOf(g)),
      key(k(1.1), bottomOf(g), { hold: 0.6 }),
    ],
    contacts: PIN_BAR(0, k(1.1) + 0.6, g.gx),
  };
}

// straight-arm shapes (the arms are set by lever()); toes pointed, knees locked unless tucked
/** knees drawn up on the way into a tuck */
const KNEES_UP: Pose = pose(ACTIVE, sym({ hp: [78, 0, 0], kn: 96, an: -32 }), { sp: [10, 0, 0], ch: [5, 0, 0], nk: [6, 0, 0] });
/** front lever: shoulder blades down and back, lats pressing the bar down */
const FL_SC = sym({ sc: [-10, -12] });
const FL_FULL: Pose = pose(ARMS_UP, FL_SC, sym({ hp: [0, 0, 0], kn: 0, an: -42 }), { sp: [3, 0, 0], ch: [1, 0, 0], nk: [6, 0, 0] });
const FL_STRADDLE: Pose = pose(FL_FULL, sym({ hp: [42, 90, 0] }));
/** advanced tuck: hips at 90 degrees, back flat, knees folded */
const FL_ADV: Pose = pose(FL_FULL, sym({ hp: [90, 0, 0], kn: 92, an: -34 }), { sp: [0, 0, 0], ch: [0, 0, 0], nk: [6, 0, 0] });
const FL_HALF: Pose = pose(FL_FULL, sym({ hp: [110, 0, 0], kn: 118, an: -32 }), { sp: [6, 0, 0], ch: [4, 0, 0], nk: [8, 0, 0] });
/** tight tuck: knees to the chest; also the inverted tuck hang */
const TUCK_H: Pose = pose(FL_FULL, sym({ hp: [128, 0, 0], kn: 138, an: -30 }), { sp: [14, 0, 0], ch: [9, 0, 0], nk: [10, 0, 0] });
/** one leg long, the other in the advanced tuck */
const FL_ONE: Pose = pose(FL_ADV, { hpL: [0, 0, 0], knL: 0, anL: -42 });
const FL_ONE_TUCK: Pose = pose(TUCK_H, { hpL: [0, 0, 0], knL: 0, anL: -42 }, { sp: [6, 0, 0], ch: [3, 0, 0] });
/** back lever: face down, arms behind, shoulder blades down, head in line */
const BL_SC = sym({ sc: [-6, 4] });
const BL_FULL: Pose = pose(ARMS_UP, BL_SC, sym({ hp: [0, 0, 0], kn: 0, an: -42 }), { sp: [2, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] });
const BL_STRADDLE: Pose = pose(BL_FULL, sym({ hp: [42, 90, 0] }));
const BL_ADV: Pose = pose(BL_FULL, sym({ hp: [90, 0, 0], kn: 92, an: -34 }), { sp: [0, 0, 0], ch: [0, 0, 0] });
const BL_TUCK: Pose = pose(BL_FULL, sym({ hp: [126, 0, 0], kn: 138, an: -30 }), { sp: [12, 0, 0], ch: [8, 0, 0], nk: [4, 0, 0] });
/** German hang: tucked, arms stretched behind, chest facing down and forward */
const GERMAN: Pose = pose(BL_TUCK, sym({ sc: [6, 8], hp: [112, 0, 0], kn: 128 }), { sp: [10, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] });
/** hanging leg raises */
const KNEE_RAISE: Pose = pose(ACTIVE, sym({ hp: [122, 0, 0], kn: 126, an: -34 }), { sp: [22, 0, 0], ch: [10, 0, 0], nk: [12, 0, 0] });
const TUCK_HOLD: Pose = pose(ACTIVE, sym({ hp: [56, 0, 0], kn: 86, an: -34 }), { sp: [9, 0, 0], ch: [4, 0, 0], nk: [6, 0, 0] });
const LEG_RAISE: Pose = pose(ACTIVE, sym({ hp: [96, 0, 0], kn: 0, an: -40 }), { sp: [14, 0, 0], ch: [6, 0, 0], nk: [8, 0, 0] });
const LEG_HALF: Pose = pose(ACTIVE, sym({ hp: [52, 0, 0], kn: 0, an: -40 }), { sp: [9, 0, 0], ch: [4, 0, 0], nk: [6, 0, 0] });
const PIKE_UP: Pose = pose(ACTIVE, sym({ hp: [128, 0, 0], kn: 2, an: -36 }), { sp: [24, 0, 0], ch: [16, 0, 0], nk: [12, 0, 0] });

/** a band looped over the bar and around the waist: it follows the hips and stretches as they sink */
const WAIST_BAND = { kind: 'band' as const, from: [0, BAR, 0] as V3, to: 'hips' as const, loop: true };

// ---------------------------------------------------------------- rows: the body turns about the ankles

type Rot = [number, number, number, number];
/** a body-frame vector turned like the whole body: heading, salto, roll, twist (the rig's order) */
const rotBody = (v: V3, r: Rot) => ry(rx(rz(ry(v, r[3]), -r[2]), r[1]), r[0]);
const sub = (a: V3, b: V3) => add(a, mul(b, -1));
/** a row on a low bar: straight-arm bottom, a squeeze at the top with the chest at the bar */
interface RowSpec {
  /** bar height */
  h: number;
  gx: number;
  /** ankle height above the floor */
  py: number;
  body: Pose;
  mid: Pose;
  top: Pose;
  /** feet flat on the floor (the ankle follows the body); the number tilts the toes up, in degrees */
  flat?: number;
}
/** the pose with its pelvis placed so the mid-ankles sit at `pivot`; flat feet get the ankle angle that keeps them flat */
function pivotPose(shape: Pose, s: number, pivot: V3, flat?: number): Pose {
  const sh = flat === undefined ? shape : pose(shape, sym({ an: r1(s - (shape.hpL ?? [0])[0] + (shape.knL ?? 0) + flat) }));
  const f = bodyFrame({ ...REST, ...sh } as Required<Pose>);
  const r: Rot = [0, s, 0, 0];
  const pos = sub(pivot, rotBody(mid(f.ankleL, f.ankleR), r));
  return { ...sh, rot: r, pos: [r3(pos[0]), r3(pos[1]), r3(pos[2])] };
}
/**
 * Solves a row: the top is where the chest arrives just under the bar, which fixes where the feet stand;
 * the bottom is the lowest body angle at which the arms reach the bar straight.
 */
function rowSolve(r: RowSpec) {
  const ft = bodyFrame({ ...REST, ...r.top } as Required<Pose>);
  const fb = bodyFrame({ ...REST, ...r.body } as Required<Pose>);
  const chest = sub(ft.chest, mid(ft.ankleL, ft.ankleR));
  const shoulder = sub(fb.sL, mid(fb.ankleL, fb.ankleR));
  let sT = -45;
  let pz = 1;
  for (let s = -89; s < 0; s += 0.1) {
    const c = rotBody(chest, [0, s, 0, 0]);
    if (c[1] + r.py >= r.h - 0.055) {
      sT = r1(s);
      pz = r3(-c[2]);
      break;
    }
  }
  const w: V3 = [r.gx, r.h - 0.055, 0];
  let sB = -100;
  for (let s = -100; s < sT; s += 0.1) {
    const p = add([0, r.py, pz], rotBody(shoulder, [0, s, 0, 0]));
    if (Math.hypot(p[0] - w[0], p[1] - w[1], p[2] - w[2]) <= 0.5445) {
      sB = r1(s);
      break;
    }
  }
  return { sB, sT, pivot: [0, r.py, pz] as V3, ax: r3(fb.ankleL[0]) };
}
function rowKeys(r: RowSpec, times: { up: number; hold: number; down: number }) {
  const { sB, sT, pivot, ax } = rowSolve(r);
  const bottom = pivotPose(r.body, sB, pivot, r.flat);
  const midP = pivotPose(r.mid, r1(sB + (sT - sB) * 0.55), pivot, r.flat);
  const top = pivotPose(r.top, sT, pivot, r.flat);
  const t1 = 0.3 + times.up;
  const t2 = t1 + times.hold;
  const end = r3(t2 + times.down);
  const wy = r.h - 0.055;
  return {
    keys: [
      key(0, bottom, { hold: 0.3 }),
      key(r3(0.3 + times.up * 0.5), midP),
      key(r3(t1), top, { hold: times.hold }),
      key(r3(t2 + times.down * 0.5), midP),
      key(end, bottom),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: end, at: [r.gx, wy, 0] },
      { limb: 'hR', from: 0, to: end, at: [-r.gx, wy, 0] },
      { limb: 'fL', from: 0, to: end, at: [ax, pivot[1], pivot[2]] },
      { limb: 'fR', from: 0, to: end, at: [-ax, pivot[1], pivot[2]] },
    ] as Contact[],
  };
}
/** straight body under a low bar: heels down, toes up, arms reaching up to the bar */
const ROW_BODY: Pose = pose(GRIP, sym({ pr: 85, wr: [0, 0], sc: [0, 10], sh: [100, 15, 0], el: 5, hp: [0, 0, 0], kn: 0, an: -6, to: 0 }), {
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [4, 0, 0],
});
const ROW_MID: Pose = pose(ROW_BODY, sym({ sc: [-4, -6], sh: [58, 38, 6], el: 68 }));
const ROW_TOP: Pose = pose(ROW_BODY, sym({ sc: [-6, -16], sh: [22, 50, 10], el: 116 }), { ch: [-3, 0, 0], nk: [2, 0, 0] });
const AUS_ROW: RowSpec = { h: 0.95, gx: GX, py: 0.085, body: ROW_BODY, top: ROW_TOP, mid: ROW_MID };
/** bent-knee row: feet flat, knees bent, knees-hips-shoulders in one line */
const BK = sym({ kn: 80 });
const BK_ROW: RowSpec = { h: 1.0, gx: GX, py: 0.08, body: pose(ROW_BODY, BK), top: pose(ROW_TOP, BK), mid: pose(ROW_MID, BK), flat: 0 };
/** steep row: bar at chest height, feet close to it, the body leaning back from the ankles with the toes lifted */
const STEEP_ROW: RowSpec = { h: 1.3, gx: 0.23, py: 0.085, body: ROW_BODY, top: ROW_TOP, mid: ROW_MID, flat: 16 };
/**
 * bed-sheet door row: a sheet knotted over the top of a closed door, one end in each fist (thumbs up, hands close
 * together), feet near the door, leaning back. The sheet runs square to the body at the bottom, like a strap row.
 */
const SHEET_ROW: RowSpec = {
  h: 1.3,
  gx: 0.12,
  py: 0.085,
  body: pose(ROW_BODY, sym({ pr: 0, sh: [100, 8, 0] })),
  mid: pose(ROW_MID, sym({ pr: 0, sh: [58, 24, 2] })),
  top: pose(ROW_TOP, sym({ pr: 0, sh: [22, 30, 4] })),
  flat: 16,
};
const DOOR_Z = 0.85;
const DOOR_KNOT: V3 = [0, 1.95, DOOR_Z];
const rowMotion = (id: string, name: string, r: RowSpec, times: { up: number; hold: number; down: number }, o: Partial<Motion> = {}): Motion => ({
  id,
  name,
  view: 62,
  tilt: 12,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [{ kind: 'bar', h: r.h }],
  ...rowKeys(r, times),
  ...o,
});

/** bent-knee row: hanging under the bar with the hips low, the hips lift until knees, hips and shoulders line up, then the pull */
function bentKneeRow(): Motion {
  const r = BK_ROW;
  const { pivot, ax } = rowSolve(r);
  const row = rowMotion('bent-knee-row', 'Bent-knee row', r, { up: 1.0, hold: 0.4, down: 1.4 });
  // hips low: arms still straight, so the trunk angle follows from the reach to the bar
  const shape = pose(r.body, sym({ hp: [52, 0, 0], kn: 104 }), { nk: [10, 0, 0] });
  let low = pivotPose(shape, -40, pivot, r.flat);
  for (let s = -40; s > -100; s -= 0.1) {
    const p = pivotPose(shape, r1(s), pivot, r.flat);
    const sh = shoulderL(p);
    if (Math.hypot(sh[0] - r.gx, sh[1] - (r.h - 0.055), sh[2]) > 0.5445) break;
    low = p;
  }
  const dt = 1.0;
  const last = row.keys[row.keys.length - 1];
  const end = r3(last.t + dt + 0.9);
  return {
    ...row,
    still: 3,
    keys: [key(0, low, { hold: 0.35 }), ...row.keys.slice(0, -1).map((k) => ({ ...k, t: r3(k.t + dt) })), { ...last, t: r3(last.t + dt), hold: 0.1 }, key(end, low)],
    contacts: (row.contacts ?? []).map((c) => (c.limb === 'fL' || c.limb === 'fR' ? { ...c, to: end, at: [c.limb === 'fL' ? ax : -ax, pivot[1], pivot[2]] } : { ...c, to: end })),
  };
}

// ---------------------------------------------------------------- free placement: one arm, uneven arms, support

function solve3(A: number[][], b: number[]): V3 {
  const det = (m: number[][]) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A);
  const col = (k: number) => A.map((row, i) => row.map((v, j) => (j === k ? b[i] : v)));
  return [det(col(0)) / D, det(col(1)) / D, det(col(2)) / D];
}
interface Reach {
  side: 'L' | 'R';
  /** wrist target */
  w: V3;
  /** shoulder to wrist: 0.549 locked (holds), 0.5445 nearly locked, less for a bent arm */
  d: number;
}
/**
 * Places the pelvis so each listed shoulder sits `d` from its wrist target and, when given, the centre of
 * mass is over `under` (x and/or z) — least squares on the pelvis position, starting with the shoulders
 * under the hands (or from `guess`, e.g. above them for a support).
 */
function place(shape: Pose, rot: Rot, reach: Reach[], under: { x?: number; z?: number } = {}, guess?: V3): Pose {
  const f = bodyFrame({ ...REST, ...shape } as Required<Pose>);
  const S = { L: rotBody(f.sL, rot), R: rotBody(f.sR, rot) };
  const C = rotBody(f.com, rot);
  const res = (p: V3): number[] => {
    const r = reach.map((a) => {
      const s = add(p, S[a.side]);
      return Math.hypot(s[0] - a.w[0], s[1] - a.w[1], s[2] - a.w[2]) - a.d;
    });
    if (under.x !== undefined) r.push(p[0] + C[0] - under.x);
    if (under.z !== undefined) r.push(p[2] + C[2] - under.z);
    return r;
  };
  let p: V3 = guess ?? mul(reach.reduce((acc: V3, a) => add(acc, sub(add(a.w, [0, -a.d, 0]), S[a.side])), [0, 0, 0]), 1 / reach.length);
  for (let it = 0; it < 40; it++) {
    const r0 = res(p);
    const J = [0, 1, 2].map((k) => {
      const q: V3 = [p[0], p[1], p[2]];
      q[k] += 1e-5;
      return res(q).map((v, i) => (v - r0[i]) / 1e-5);
    });
    const A = [0, 1, 2].map((a) => [0, 1, 2].map((c) => J[a].reduce((s, v, i) => s + v * J[c][i], 0) + (a === c ? 1e-4 : 0)));
    const step = solve3(
      A,
      [0, 1, 2].map((a) => -J[a].reduce((s, v, i) => s + v * r0[i], 0)),
    );
    // backtrack: never accept a step that makes the fit worse
    const norm = (r: number[]) => r.reduce((a, v) => a + v * v, 0);
    let k = 1;
    while (k > 1 / 64 && norm(res(add(p, mul(step, k)))) > norm(r0)) k /= 2;
    p = add(p, mul(step, k));
    if (Math.hypot(step[0], step[1], step[2]) * k < 1e-7) break;
  }
  return { ...shape, rot, pos: [r3(p[0]), r3(p[1]), r3(p[2])] };
}
/** pins one hand along a path: each target holds around its time and hands over to the next halfway between */
function pinPath(limb: 'hL' | 'hR' | 'fL' | 'fR', path: [number, V3][], from: number, to: number): Contact[] {
  return path.map(([t, at], i) => ({
    limb,
    from: i === 0 ? from : r3((path[i - 1][0] + t) / 2),
    to: i === path.length - 1 ? to : r3((t + path[i + 1][0]) / 2),
    at,
  }));
}
/** wrist on a bar of height h, turned θ degrees around it: −90 hanging under it, −180 behind it, −270 on top */
const barWrist = (x: number, theta: number, h = BAR): V3 => [x, r3(h + 0.055 * Math.sin(theta * RAD)), r3(0.055 * Math.cos(theta * RAD))];

// ---------------------------------------------------------------- one arm

/** the free arm hangs loose beside the body */
const FREE_R: Pose = { scR: [0, 0], shR: [24, 78, 0], elR: 28, prR: 0, hdR: 0.35, wrR: [12, 0] };
const OA_X = 0.04;
const OA_W: V3 = [OA_X, WY, 0];
/** hanging from the left hand only: the centre of mass under it, the body leaning a little toward the free side */
const oneArm = (shape: Pose, d: number, roll: number, twist = 0, w: V3 = OA_W, comX = w[0]): Pose =>
  place(shape, [0, 0, roll, twist], [{ side: 'L', w, d }], { x: comX, z: d < 0.3 ? -0.06 : d < 0.45 ? -0.03 : 0 });
const OA_DEAD: Pose = pose(DEAD, FREE_R, { prL: 60 });
const OA_ACTIVE: Pose = pose(ACTIVE, FREE_R, { prL: 60, scL: [-10, -6] });
const OA_SET: Pose = pose(OA_ACTIVE, { shL: [168, 30, 0], elL: 14 });
const OA_MID: Pose = pose(OA_ACTIVE, { scL: [-10, -8], shL: [100, 32, 0], elL: 92, hpL: [16, 0, 0], hpR: [16, 0, 0], knL: 4, knR: 4 }, { nk: [-4, 0, 0] });
const OA_TOP: Pose = pose(OA_ACTIVE, { scL: [-12, -12], shL: [36, 40, 0], elL: 146, hpL: [20, 0, 0], hpR: [20, 0, 0], knL: 6, knR: 6 }, { nk: [-12, 0, 0], ch: [-4, 0, 0] });
/** chin over the left hand after letting go with the right: elbow tight to the side */
const LOCK_TOP: Pose = pose(OA_TOP, { prL: 85 });

// ---------------------------------------------------------------- uneven arms on a wide grip

/** pulled toward the left hand: left elbow bent, right arm long (archer: straight) */
const ARCH_TOP_L: Pose = pose(ACTIVE, { scL: [-10, -12], shL: [52, 78, 0], elL: 128, scR: [6, 4], shR: [112, 90, 0], elR: 2, hpL: [16, 0, 0], hpR: [16, 0, 0], knL: 4, knR: 4 }, { nk: [-10, 0, 0] });
const ARCH_MID_L: Pose = pose(ACTIVE, { scL: [-10, -8], shL: [96, 74, 0], elL: 82, scR: [0, 0], shR: [140, 90, 0], elR: 6, hpL: [12, 0, 0], hpR: [12, 0, 0] }, { nk: [-4, 0, 0] });
const SIDE_TOP_L: Pose = pose(ARCH_TOP_L, { shR: [80, 84, -20], elR: 60, scR: [-4, -4] });
const SIDE_MID_L: Pose = pose(ARCH_MID_L, { shR: [110, 84, -20], elR: 40 });
/** wide symmetric top for the typewriter */
const TW_TOP: Pose = pose(ACTIVE, sym({ sc: [-10, -12], sh: [74, 86, -50], el: 108, hp: [14, 0, 0], kn: 4 }), { nk: [-12, 0, 0] });
const TW_MID: Pose = pose(ACTIVE, sym({ sc: [-10, -8], sh: [108, 84, -60], el: 74, hp: [12, 0, 0] }), { nk: [-4, 0, 0] });
/** both hands on the bar at ±gx; the left shoulder `dL` from its hand, the right `dR`; centre of mass under the bar */
const uneven = (shape: Pose, gx: number, dL: number, dR: number, roll = 0): Pose =>
  place(shape, [0, 0, roll, 0], [
    { side: 'L', w: [gx, WY, 0], d: dL },
    { side: 'R', w: [-gx, WY, 0], d: dR },
  ], { z: 0 });
/** the same position toward the right hand */
const unevenR = (shape: Pose, gx: number, dL: number, dR: number, roll = 0): Pose => uneven(mirror(shape), gx, dR, dL, -roll);

// ---------------------------------------------------------------- muscle-up positions (relative to the bar)

/** front of the swing: hollow-to-arch, chest through, legs trailing */
const MU_ARCH: Pose = pose(DEAD, sym({ hp: [-12, 0, 0], kn: 10, an: -40, sc: [-4, -4] }), { sp: [-8, 0, 0], ch: [-6, 0, 0], nk: [4, 0, 0] });
/** back of the swing: hollow, legs driven forward, the pull starting */
const MU_HOLLOW: Pose = pose(ACTIVE, sym({ hp: [36, 0, 0], kn: 6 }), { sp: [10, 0, 0], ch: [6, 0, 0], nk: [-4, 0, 0] });
/** high pull: bar at the lower chest, leaning back, elbows driving down behind */
const MU_PULL: Pose = pose(ACTIVE, sym({ sc: [-10, -14], sh: [14, 40, 10], el: 132, hp: [28, 0, 0], kn: 12 }), { sp: [8, 0, 0], ch: [-4, 0, 0], nk: [-6, 0, 0] });
/** turnover: chest over the bar, elbows high behind, wrists rolling over */
const MU_TURN: Pose = pose(ACTIVE, sym({ sc: [-2, 8], sh: [-55, 22, 0], el: 150, hp: [52, 0, 0], kn: 16 }), { sp: [12, 0, 0], ch: [8, 0, 0], nk: [-10, 0, 0] });
/** bottom of the dip on top of the bar */
const MU_DIP: Pose = pose(ACTIVE, sym({ sc: [4, 8], sh: [-48, 16, 0], el: 104, hp: [48, 0, 0], kn: 18 }), { sp: [6, 0, 0], ch: [4, 0, 0], nk: [-8, 0, 0] });
/** support on top of the bar: arms locked, hips against it, slight lean */
const MU_SUPPORT: Pose = pose(ACTIVE, sym({ sc: [-8, 4], sh: [-14, 10, 0], el: 0, hp: [20, 0, 0], kn: 6, an: -40 }), { sp: [2, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] });

interface MuStage {
  pose: Pose;
  /** wrist angle around the bar (see barWrist) */
  theta: number;
}
/**
 * places the muscle-up positions for a bar of height h; `legs` replaces the leg position of some stages (by
 * stage name, or `all`), and each stage is balanced with its own legs
 */
function muStages(h: number, gx: number, legs: Record<string, Pose> = {}) {
  const g: Grip = { h, z: 0, gx };
  const lg = (n: string, shape: Pose) => pose(shape, legs.all ?? {}, legs[n] ?? {});
  const on = (n: string, shape: Pose, salto: number, theta: number, d: number, comZ: number, above = false): MuStage => {
    const w = barWrist(gx, theta, h);
    const guess: V3 | undefined = above ? [0, h - 0.25, -0.1] : undefined;
    return { pose: place(lg(n, shape), [0, salto, 0, 0], [{ side: 'L', w, d }, { side: 'R', w: [-gx, w[1], w[2]], d }], { z: comZ }, guess), theta };
  };
  const swing = (n: string, shape: Pose, back: number, comZ: number, lock: number, arms?: Pose): MuStage => {
    const l = lever(lg(n, shape), back, g, { comZ, lock });
    return { pose: arms ? pose(l.pose, arms) : l.pose, theta: r1(Math.atan2(l.wL[1] - h, l.wL[2]) / RAD) };
  };
  return {
    hang: swing('hang', DEAD, 0, 0, 0.5445),
    arch: swing('arch', MU_ARCH, -7, 0.13, 0.5445),
    hollow: swing('hollow', MU_HOLLOW, 5, -0.1, 0.53, sym({ sh: [160, 0, 4], el: 22 })),
    mid: on('mid', pose(PULL_MID, sym({ sh: [100, 28, 6], hp: [20, 0, 0], kn: 8 })), -6, -90, 0.36, -0.08),
    pull: on('pull', MU_PULL, -14, -100, 0.25, -0.1),
    turn: on('turn', MU_TURN, 24, -180, 0.19, -0.06, true),
    dip: on('dip', MU_DIP, 38, -255, 0.34, -0.04, true),
    support: on('support', MU_SUPPORT, 20, -270, 0.542, -0.06, true),
    // the hands open and roll forward around the bar, then close with the wrists on top of it
    flick: on('flick', pose(MU_PULL, sym({ hd: 0.1, sh: [-30, 36, 10], el: 138 })), -8, -150, 0.22, -0.08, true),
    catch: on('catch', pose(MU_PULL, sym({ sh: [-34, 34, 10], el: 140 })), -4, -205, 0.2, -0.08, true),
    low: swing('low', pose(DEAD, sym({ sc: [6, -2], hp: [8, 0, 0], an: -34 })), 0, 0, 0.53, sym({ sh: [170, 35, 4], el: 18 })),
  };
}
type MuName = keyof ReturnType<typeof muStages>;
/**
 * Muscle-up bar: a little lower than the pull-up bar. The clip spans the floor (always in frame) to the head in
 * the support, about 0.95 m above the bar, so every centimetre of bar height widens the shot; at 2.25 m the
 * toes still clear the floor in the swing.
 */
const MU_BAR = 2.25;
/** one muscle-up: swing, pull, turn over, dip, press to support, then the controlled way back down */
const MU_REP: [number, MuName, number?][] = [
  [0, 'hang', 0.3],
  [0.85, 'arch'],
  [1.5, 'hollow'],
  [1.95, 'pull'],
  [2.3, 'turn'],
  [2.7, 'dip'],
  [3.35, 'support', 1.1],
  [5.2, 'dip'],
  [5.75, 'turn'],
  [6.2, 'pull'],
  [6.9, 'mid'],
  [7.6, 'low'],
  [8.1, 'hang'],
];
/** a muscle-up sequence: [time, stage, hold?]; the wrists roll around the bar with the stages */
function muSeq(id: string, name: string, h: number, gx: number, seq: [number, MuName, number?][], o: Partial<Motion> = {}, legs: Record<string, Pose> = {}): Motion {
  const st = muStages(h, gx, legs);
  const keys: Key[] = seq.map(([t, n, hold]) => key(t, st[n].pose, hold ? { hold } : {}));
  // wrist path: the hold of each stage, plus a midpoint between stages whose wrist angles differ
  const path: [number, V3][] = [];
  const pathR: [number, V3][] = [];
  for (let i = 0; i < seq.length; i++) {
    const [t, n, hold] = seq[i];
    const th = st[n].theta;
    if (i > 0) {
      const [t0, n0, h0] = seq[i - 1];
      const th0 = st[n0].theta;
      if (Math.abs(th - th0) > 20) {
        const ta = t0 + (h0 ?? 0);
        for (const f of [0.33, 0.67]) {
          const tt = r3(ta + (t - ta) * f);
          const w = barWrist(gx, th0 + (th - th0) * f, h);
          path.push([tt, w]);
          pathR.push([tt, [-gx, w[1], w[2]]]);
        }
      }
    }
    const w = barWrist(gx, th, h);
    path.push([r3(t + (hold ?? 0) / 2), w]);
    pathR.push([r3(t + (hold ?? 0) / 2), [-gx, w[1], w[2]]]);
  }
  // merge equal neighbours so holds are one pin
  const merge = (p: [number, V3][]) => p.filter((e, i) => i === 0 || Math.hypot(...sub(e[1], p[i - 1][1])) > 0.003);
  const end = seq[seq.length - 1][0] + (seq[seq.length - 1][2] ?? 0);
  return {
    id,
    name,
    view: 76,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'bar', h }],
    keys,
    contacts: [...pinPath('hL', merge(path), 0, end), ...pinPath('hR', merge(pathR), 0, end)],
    ...o,
  };
}

// ---------------------------------------------------------------- more rows and bar-free pulls

/** archer row top: the body turns about its long axis toward the pulling hand while the other arm stays long */
function archerRowTop(r: RowSpec, shape: Pose, pivot: V3, side: 1 | -1, sT: number): Pose {
  const f = bodyFrame({ ...REST, ...shape } as Required<Pose>);
  const ank = mid(f.ankleL, f.ankleR);
  const wy = r.h - 0.055;
  let best = { e: Infinity, s: sT, tw: 0, rl: 0 };
  for (let s = sT - 20; s <= sT + 10; s += 1) {
    for (let tw = -30; tw <= 30; tw += 2) {
      for (let rl = -16; rl <= 16; rl += 1) {
        const rot: Rot = [0, s, rl, tw];
        const pos = sub(pivot, rotBody(ank, rot));
        const sL = add(pos, rotBody(f.sL, rot));
        const sR = add(pos, rotBody(f.sR, rot));
        const dL = Math.hypot(sL[0] - r.gx, sL[1] - wy, sL[2]);
        const dR = Math.hypot(sR[0] + r.gx, sR[1] - wy, sR[2]);
        const [dPull, dLong] = side > 0 ? [dL, dR] : [dR, dL];
        const e = (dPull - 0.27) ** 2 + (dLong - 0.538) ** 2 + 2e-5 * (s - sT) ** 2 + 1e-6 * tw * tw + 1e-5 * rl * rl;
        if (e < best.e) best = { e, s, tw, rl };
      }
    }
  }
  const rot: Rot = [0, best.s, best.rl, best.tw];
  const pos = sub(pivot, rotBody(ank, rot));
  return { ...shape, rot, pos: [r3(pos[0]), r3(pos[1]), r3(pos[2])] };
}
const ARCH_ROW: RowSpec = {
  h: 0.95,
  gx: 0.5,
  py: 0.085,
  body: pose(ROW_BODY, sym({ sh: [100, 45, 0] })),
  mid: pose(ROW_MID, sym({ sh: [70, 60, 0] })),
  top: ROW_TOP,
};
const ARCH_ROW_L: Pose = pose(ROW_BODY, { scL: [-6, -16], shL: [30, 70, 0], elL: 118, scR: [4, 8], shR: [96, 80, 0], elR: 4 });
function archerRow(): Motion {
  const { sB, sT, pivot, ax } = rowSolve(ARCH_ROW);
  const bottom = pivotPose(ARCH_ROW.body, sB, pivot);
  const topL = archerRowTop(ARCH_ROW, ARCH_ROW_L, pivot, 1, sT);
  const topR = archerRowTop(ARCH_ROW, mirror(ARCH_ROW_L), pivot, -1, sT);
  const wy = ARCH_ROW.h - 0.055;
  return {
    id: 'archer-row',
    name: 'Archer row',
    view: 40,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'bar', h: ARCH_ROW.h }],
    keys: [
      key(0, bottom, { hold: 0.3 }),
      key(0.9, lerpPose(bottom, topL, 0.55)),
      key(1.5, topL, { hold: 0.45 }),
      key(2.7, lerpPose(bottom, topL, 0.45)),
      key(3.4, bottom, { hold: 0.3 }),
      key(4.3, lerpPose(bottom, topR, 0.55)),
      key(4.9, topR, { hold: 0.45 }),
      key(6.1, lerpPose(bottom, topR, 0.45)),
      key(6.8, bottom),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 6.8, at: [ARCH_ROW.gx, wy, 0] },
      { limb: 'hR', from: 0, to: 6.8, at: [-ARCH_ROW.gx, wy, 0] },
      { limb: 'fL', from: 0, to: 6.8, at: [ax, pivot[1], pivot[2]] },
      { limb: 'fR', from: 0, to: 6.8, at: [-ax, pivot[1], pivot[2]] },
    ],
  };
}

/** standing hip hinge: back flat about 60° forward, knees soft, feet flat */
const HINGE_S = 60;
const HINGE: Pose = pose(GRIP, sym({ hp: [74, 0, 0], kn: 30, an: r1(HINGE_S - 74 + 30), sc: [4, 8], sh: [HINGE_S, 4, 0], el: 6, pr: 0 }), {
  sp: [4, 0, 0],
  ch: [0, 0, 0],
  nk: [-22, 0, 0],
});
const hinge = (shape: Pose): Pose => pivotPose(shape, HINGE_S, [0, 0.08, 0]);
const HINGE_FEET: Contact[] = [
  { limb: 'fL', from: 0, to: 1, at: [0.092, 0.08, 0] },
  { limb: 'fR', from: 0, to: 1, at: [-0.092, 0.08, 0] },
];
const feetFor = (c: Contact[], to: number) => c.map((x) => ({ ...x, to }));
/** world position of a pose's left shoulder */
function shoulderL(p: Pose): V3 {
  const f = bodyFrame({ ...REST, ...p } as Required<Pose>);
  return add((p.pos ?? REST.pos) as V3, rotBody(f.sL, (p.rot ?? [0, 0, 0, 0]) as Rot));
}
function oneArmRow(): Motion {
  const base = hinge(pose(HINGE, { shR: [HINGE_S + 2, 0, 0], elR: 6, scR: [6, 10], prR: 0, shL: [HINGE_S - 4, 6, 0], elL: 6, prL: 85, hdL: 0.1 }));
  const s = shoulderL(base);
  const wL: V3 = [r3(s[0] + 0.03), r3(s[1] - 0.52), r3(s[2] + 0.06)];
  const top = hinge(pose(HINGE, { shR: [-18, 14, 0], elR: 102, scR: [-4, -16], prR: 0, shL: [HINGE_S - 4, 6, 0], elL: 6, prL: 85, hdL: 0.1 }));
  const midP = hinge(pose(HINGE, { shR: [24, 10, 0], elR: 70, scR: [0, -8], prR: 0, shL: [HINGE_S - 4, 6, 0], elL: 6, prL: 85, hdL: 0.1 }));
  return {
    id: 'one-arm-row',
    name: 'Backpack one-arm row',
    view: 62,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    // the load rows in the right hand (the weight prop's backpack is worn on the back, so a dumbbell stands in for the bag)
    props: [{ kind: 'box', x: r3(wL[0]), z: r3(wL[2]), w: 0.4, d: 0.45, h: r3(wL[1] - 0.035) }, { kind: 'weight', type: 'dumbbell', on: 'hR' }],
    keys: [key(0, base, { hold: 0.35 }), key(0.65, midP), key(1.15, top, { hold: 0.45 }), key(2.2, midP), key(2.9, base)],
    contacts: [{ limb: 'hL', from: 0, to: 2.9, at: wL, flat: true }, ...feetFor(HINGE_FEET, 2.9)],
  };
}
function bentOverRow(): Motion {
  const arms = (sh: [number, number, number], el: number, sc: [number, number]) => sym({ sh, el, sc, pr: 85, hd: 1 });
  const bottom = hinge(pose(HINGE, arms([HINGE_S, 8, 0], 6, [6, 12])));
  const set = hinge(pose(HINGE, arms([HINGE_S - 4, 10, 0], 10, [-2, -10])));
  const midP = hinge(pose(HINGE, arms([22, 24, 0], 72, [-4, -14])));
  const top = hinge(pose(HINGE, arms([-16, 30, 0], 104, [-6, -18])));
  return {
    id: 'bent-over-row',
    name: 'Bent-over row',
    view: 62,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    keys: [key(0, bottom, { hold: 0.3 }), key(0.75, set, { hold: 0.15 }), key(1.35, midP), key(1.8, top, { hold: 0.4 }), key(2.75, midP), key(3.5, bottom)],
    contacts: feetFor(HINGE_FEET, 3.5),
  };
}
/** lying face down, forehead just off the floor, legs long */
const PRONE_B: Pose = pose(REST, sym({ hp: [0, 0, 0], kn: 2, an: -55, sc: [0, 0], el: 0, pr: 0, hd: 0.25 }), {
  pos: [0, 0.12, 0],
  rot: [0, 90, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [-8, 0, 0],
});
const PR_Y = pose(PRONE_B, sym({ sh: [146, 82, 0] }));
const PR_Y_UP = pose(PRONE_B, sym({ sh: [146, 106, 0], sc: [-3, -10], pr: -40 }), { ch: [-7, 0, 0] });
const PR_T = pose(PRONE_B, sym({ sh: [90, 86, 0], pr: -60 }));
const PR_T_UP = pose(PRONE_B, sym({ sh: [90, 104, 0], sc: [-3, -12], pr: -70 }), { ch: [-7, 0, 0] });
const PR_T_SPIN = pose(PRONE_B, sym({ sh: [86, 86, -90], el: 8, pr: -40 }));
const PR_W_OPEN = pose(PRONE_B, sym({ sh: [104, 86, -90], el: 24, pr: -40 }));
const PR_W = pose(PRONE_B, sym({ sh: [56, 86, -90], el: 95, pr: -40 }));
const PR_W_UP = pose(PRONE_B, sym({ sh: [54, 106, -90], el: 98, sc: [-4, -14], pr: -50 }), { ch: [-7, 0, 0] });

/** hip and knee angles that put the ankle at `ankle` (knees forward) for a pelvis at `pos` leaning `s` degrees forward */
function legsTo(pos: V3, s: number, ankle: V3): Pose {
  const v = add(rx(sub(ankle, pos), -s), [0, 0.055, 0]);
  const d = Math.min(Math.hypot(v[1], v[2]), 0.843);
  const kn = 180 - Math.acos((0.43 ** 2 + 0.415 ** 2 - d * d) / (2 * 0.43 * 0.415)) / RAD;
  const hp = (Math.atan2(v[2], -v[1]) + Math.acos((0.43 ** 2 + d * d - 0.415 ** 2) / (2 * 0.43 * d))) / RAD;
  return sym({ hp: [r1(hp), 0, 0], kn: r1(kn), an: r1(s - hp + kn) });
}
/**
 * feet-supported German hang on low rings: the back to the rings, arms straight behind; the feet walk forward under the
 * body while it sinks, so the arms come up behind the back and the shoulders open; hold, then walk back out
 */
function germanFeet(): Motion {
  const gx = 0.25;
  const w: V3 = [gx, 1.22, 0];
  const FAR = 0.38;
  const NEAR = 0.24;
  /** trunk leaning `s` forward, the wrists `alpha` degrees above the shoulders as seen from the side, mid-feet at z */
  const at = (shape: Pose, s: number, alpha: number, z: number): Pose => {
    const p = pose(GRIP, sym({ el: 0, pr: 85, sc: [6, 4] }), shape);
    const f = bodyFrame({ ...REST, ...p } as Required<Pose>);
    const R = Math.sqrt(0.546 ** 2 - (gx - f.sL[0]) ** 2);
    const up = R * Math.sin(alpha * RAD);
    const fwd = R * Math.cos(alpha * RAD);
    const pos = sub([0, w[1] - up, fwd], rotBody([0, f.sL[1], f.sL[2]], [0, s, 0, 0])).map(r3) as V3;
    const u = rx([0, up, -fwd], -s);
    return { ...p, ...legsTo(pos, s, [0, 0.08, z]), pos, rot: [0, s, 0, 0], ...sym({ sh: [r1(Math.atan2(u[2], -u[1]) / RAD), 0, 0] }) };
  };
  const light = at({ sp: [6, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0] }, 50, 2, NEAR);
  const half = at({ sp: [6, 0, 0], ch: [2, 0, 0], nk: [-12, 0, 0] }, 48, 14, (NEAR + FAR) / 2);
  const deep = at({ ...sym({ sc: [12, 6] }), sp: [6, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0] }, 42, 40, FAR);
  const step = (x: number, t: number, a: number, b: number): [number, V3][] => [[t, [x, 0.08, a]], [t + 0.25, [x, 0.14, (a + b) / 2]], [t + 0.5, [x, 0.08, b]]];
  const end = 6.9;
  const foot = (limb: 'fL' | 'fR', x: number, dt: number): Contact => ({ limb, from: 0, to: end, flat: true, moves: [...step(x, 0.5 + dt, NEAR, FAR), ...step(x, 5.2 + dt, FAR, NEAR)] });
  return {
    id: 'feet-supported-german-hang',
    name: 'Feet-supported German hang',
    view: 78,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'rings', h: r3(w[1] + 0.025), gap: 2 * gx }],
    keys: [key(0, light, { hold: 0.4 }), key(1.2, half), key(2.4, deep, { hold: 2.2 }), key(5.6, half), key(end, light)],
    contacts: [
      { limb: 'hL', from: 0, to: end, at: w },
      { limb: 'hR', from: 0, to: end, at: [-gx, w[1], w[2]] },
      foot('fL', 0.092, 0),
      foot('fR', -0.092, 0.55),
    ],
  };
}

// ---------------------------------------------------------------- hangs with something under or around the hands

/** world ankle positions of a pose */
function anklesOf(p: Pose): [V3, V3] {
  const f = bodyFrame({ ...REST, ...p } as Required<Pose>);
  const rot = (p.rot ?? [0, 0, 0, 0]) as Rot;
  const pos = (p.pos ?? REST.pos) as V3;
  return [add(pos, rotBody(f.ankleL, rot)), add(pos, rotBody(f.ankleR, rot))];
}
function feetAssistedHang(): Motion {
  const legs = sym({ hp: [70, 0, 0], kn: 96, an: 26 });
  const a = lever(pose(DEAD, legs), 0, ON_BAR, { comZ: 0.06 }).pose;
  const b = lever(pose(ACTIVE, legs, sym({ an: 26 })), 0, ON_BAR, { comZ: 0.06 }).pose;
  const [aL, aR] = anklesOf(a);
  return {
    id: 'feet-assisted-hang',
    name: 'Feet-assisted hang',
    view: 74,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'bar', h: BAR }, { kind: 'box', z: r3(aL[2]), w: 0.5, d: 0.42, h: r3(aL[1] - 0.08) }],
    keys: [key(0, a, { hold: 0.8 }), key(1.8, b, { hold: 1.4 }), key(4.4, a)],
    contacts: [
      ...PIN_BAR(0, 4.4),
      { limb: 'fL', from: 0, to: 4.4, at: [r3(aL[0]), r3(aL[1]), r3(aL[2])] },
      { limb: 'fR', from: 0, to: 4.4, at: [r3(aR[0]), r3(aR[1]), r3(aR[2])] },
    ],
  };
}
/** into the dead hang under a bar at arm's reach: standing under it, the feet lift off the floor and the whole weight sinks into the hands */
function deadHangLiftOff(): Motion {
  const g: Grip = { h: 2.085, z: 0, gx: GX };
  const wy = r3(g.h - 0.055);
  const foot: V3 = [0.092, 0.08, 0];
  const stood = lever(pose(DEAD, sym({ sc: [6, 0], hp: [4, 0, 0], kn: 6, an: 2 })), 0, g).pose;
  const stand = pose(stood, legsTo(stood.pos as V3, (stood.rot as Rot)[1], [0, foot[1], foot[2]]));
  const legs = (hp: number, kn: number) => sym({ hp: [hp, 0, 0], kn, an: -22 });
  const at = (shape: Pose) => lever(shape, 0, g).pose;
  const lift = at(pose(DEAD, sym({ sc: [14, 1] }), legs(36, 74), sym({ an: 6 })));
  const loose = at(pose(HANG_LOOSE, legs(12, 78)));
  const sway = at(pose(HANG_LOOSE, legs(8, 72)));
  const end = 6.6;
  return {
    id: 'dead-hang-lift-off',
    name: 'Lift the feet into a dead hang',
    view: 62,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'bar', h: g.h }],
    keys: [key(0, stand, { hold: 0.7 }), key(1.35, lift), key(2.0, loose, { hold: 1.2 }), key(4.1, sway), key(5.1, loose, { hold: 0.2 }), key(5.9, lift), key(end, stand)],
    contacts: [
      { limb: 'hL', from: 0, to: end, at: [GX, wy, 0] },
      { limb: 'hR', from: 0, to: end, at: [-GX, wy, 0] },
      { limb: 'fL', from: 0, to: 0.78, at: foot, flat: true },
      { limb: 'fR', from: 0, to: 0.78, at: [-foot[0], foot[1], foot[2]], flat: true },
      { limb: 'fL', from: 6.5, to: end, at: foot, flat: true },
      { limb: 'fR', from: 6.5, to: end, at: [-foot[0], foot[1], foot[2]], flat: true },
    ],
  };
}
/** towels looped over the bar, a neutral grip on the hanging ends */
const TOWEL_BAR = 2.62;
const TOWEL: Grip = { h: TOWEL_BAR - 0.34, z: 0, gx: 0.18, palm: 0.05 };
/**
 * a towel from each fist up to the bar. Drawn fist to bar, not bar to fist: the prop turns a box from straight up onto
 * its direction, and a direction pointing straight down would turn the towel's flat side unpredictably.
 */
const TOWELS: Motion['props'] = [
  { kind: 'bar', h: TOWEL_BAR },
  { kind: 'towel', from: 'hL', to: [TOWEL.gx, TOWEL_BAR, 0] },
  { kind: 'towel', from: 'hR', to: [-TOWEL.gx, TOWEL_BAR, 0] },
];
const T_DEAD: Pose = pose(DEAD, sym({ pr: 0 }));
const T_ACTIVE: Pose = pose(ACTIVE, sym({ pr: 0 }));
/** false grip on rings: the ring lies in the crease of the bent wrist, the hand folded in over the top of it */
const RINGS_H = 2.3;
const FALSE: Grip = { h: RINGS_H, z: 0, gx: 0.25, palm: -0.02 };
const FG: Pose = pose(ACTIVE, sym({ pr: 5, wr: [-72, 0], hd: 1 }));
const FG_LOOSE: Pose = pose(FG, sym({ sc: [14, 0], hp: [6, 0, 0], kn: 8 }), { sp: [2, 0, 0] });
/** top of the pull-up, standing on a box with the knees bent; the ankle keeps the foot flat (an = kn − hp) */
const TOP_STAND: Pose = pose(PULL_TOP, sym({ hp: [30, 0, 0], kn: 40, an: 10 }));
/** the feet lift straight up off the box: knees bend and rise, toes only starting to point */
const TOP_LIFT: Pose = pose(PULL_TOP, sym({ hp: [46, 0, 0], kn: 72, an: 12 }));
const TOP_HOLD: Pose = pose(PULL_TOP, sym({ hp: [8, 0, 0], kn: 88, an: -30 }), { pos: [0, 1.79, -0.11] });
function topHold(): Motion {
  const [aL, aR] = anklesOf(TOP_STAND);
  const box = { z: r3((aL[2] + aR[2]) / 2), h: r3(aL[1] - 0.08) };
  const feet = (from: number, to: number): Contact[] => [
    { limb: 'fL', from, to, at: [r3(aL[0]), 0, box.z], y: 'surface', flat: true },
    { limb: 'fR', from, to, at: [r3(aR[0]), 0, box.z], y: 'surface', flat: true },
  ];
  return {
    id: 'pullup-top-hold',
    name: 'Pull-up top hold',
    view: 60,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'bar', h: BAR }, { kind: 'box', z: box.z, w: 0.5, d: 0.42, h: box.h }],
    keys: [
      key(0, TOP_STAND, { hold: 0.6 }),
      key(1.05, TOP_LIFT),
      key(1.6, TOP_HOLD, { hold: 2.8 }),
      key(4.95, TOP_LIFT),
      key(5.4, TOP_STAND, { hold: 0.4 }),
    ],
    contacts: [...PIN_BAR(0, 5.8), ...feet(0, 0.66), ...feet(5.32, 5.8)],
  };
}
/** explosive pull: the bar reaches the stomach, the grip relaxes for an instant */
const HIGH_TOP: Pose = place(pose(C2B_TOP, sym({ sc: [-10, -16], sh: [-30, 40, 10], el: 100, hp: [26, 0, 0], kn: 12 })), [0, -14, 0, 0], [
  { side: 'L', w: [GX, WY, 0], d: 0.34 },
  { side: 'R', w: [-GX, WY, 0], d: 0.34 },
], { z: -0.1 }, [0, 1.98, -0.12]);

// ---------------------------------------------------------------- one-arm and uneven-arm motions

/** one-arm active hang: from a loose hang the working shoulder pulls down away from the ear and holds; the other hand waits by the bar */
function oneArmActiveHang(): Motion {
  const spare: Pose = { scR: [2, 0], shR: [150, 60, 0], elR: 30, prR: 60, hdR: 0.35, wrR: [0, 0] };
  const dead = oneArm(pose(OA_DEAD, spare, { scL: [18, 2] }), 0.549, -11);
  const active = oneArm(pose(OA_ACTIVE, spare, { scL: [-14, -8] }), 0.549, -7);
  return {
    id: 'one-arm-active-hang',
    name: 'One-arm active hang',
    view: 22,
    tilt: 5,
    frame: { min: [-0.42, 0.95, -0.2], max: [0.42, 2.4, 0.2] },
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'bar', h: BAR }],
    keys: [key(0, dead, { hold: 0.7 }), key(1.7, active, { hold: 2.8 }), key(5.5, dead)],
    contacts: [{ limb: 'hL', from: 0, to: 5.5, at: OA_W }, { limb: 'hR', from: 0, to: 5.5, at: [-0.24, 2.12, 0.07] }],
  };
}
function oneArmPull(id: string, name: string, assist: boolean): Motion {
  const towelX = -0.36;
  const towel: V3 = [towelX, 1.85, 0.02];
  const helper = (sh: [number, number, number], el: number): Pose => (assist ? { shR: sh, elR: el, prR: 0, hdR: 1, scR: [0, 0] } : {});
  const comX = assist ? 0.0 : OA_X;
  const at = (shape: Pose, d: number, roll: number, tw = 0) => oneArm(shape, d, roll, tw, OA_W, comX);
  const keys = [
    key(0, at(pose(OA_DEAD, helper([150, 70, 0], 70)), 0.5445, -5), { hold: 0.4 }),
    key(0.95, at(pose(OA_SET, helper([140, 70, 0], 80)), 0.535, -6)),
    key(2.0, at(pose(OA_MID, helper([90, 70, 0], 70)), 0.36, -10, 6)),
    key(2.9, at(pose(OA_TOP, helper([40, 70, 0], 30), { elL: 150 }), 0.17, -13, 10), { hold: 0.35 }),
    key(4.2, at(pose(OA_MID, helper([90, 70, 0], 70)), 0.36, -10, 6)),
    key(5.2, at(pose(OA_SET, helper([140, 70, 0], 80)), 0.53, -6)),
    key(5.8, at(pose(OA_DEAD, helper([150, 70, 0], 70)), 0.5445, -5)),
  ];
  return {
    id,
    name,
    view: 34,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 3,
    props: assist ? [{ kind: 'bar', h: BAR }, { kind: 'towel', from: 'hR', to: [towelX, BAR, 0.02] }] : [{ kind: 'bar', h: BAR }],
    keys,
    contacts: [{ limb: 'hL', from: 0, to: 5.8, at: OA_W }, ...(assist ? [{ limb: 'hR' as const, from: 0, to: 5.8, at: towel }] : [])],
  };
}
/** lock-off roll and twist: the legs drift under the working hand, the chest turns a little toward it */
const LOCK_ROLL = -9;
const LOCK_TWIST = 10;
function lockOff(): Motion {
  const gx = GX;
  const wL: V3 = [gx, WY, 0];
  const solo = (shape: Pose, d: number) => oneArm(shape, d, LOCK_ROLL, LOCK_TWIST, wL);
  return {
    id: 'one-arm-lock-off',
    name: 'One-arm lock-off hold',
    view: 34,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 3,
    props: [{ kind: 'bar', h: BAR }],
    keys: [
      key(0, bottomOf(OVERHAND), { hold: 0.4 }),
      key(0.65, setOf(OVERHAND)),
      key(1.4, PULL_MID),
      key(2.0, PULL_TOP, { hold: 0.2 }),
      key(3.0, solo(pose(LOCK_TOP, { shR: [100, 84, -20], elR: 70 }), 0.2)),
      key(3.6, solo(pose(LOCK_TOP, FREE_R), 0.2), { hold: 1.8 }),
      key(5.9, solo(pose(LOCK_TOP, { shR: [120, 84, -10], elR: 60, hdR: 0.6 }), 0.2)),
      key(6.35, solo(pose(LOCK_TOP, { shR: [100, 84, -20], elR: 70 }), 0.2)),
      key(7.1, PULL_TOP),
      key(7.8, PULL_MID),
      key(8.5, lowOf(OVERHAND)),
      key(9.0, bottomOf(OVERHAND)),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 9.0, at: wL },
      { limb: 'hR', from: 0, to: 3.0, at: [-gx, WY, 0] },
      { limb: 'hR', from: 6.35, to: 9.0, at: [-gx, WY, 0] },
    ],
  };
}
function oneArmNegative(): Motion {
  const gx = GX;
  const wL: V3 = [gx, WY, 0];
  const solo = (shape: Pose, d: number, k: number) => oneArm(shape, d, LOCK_ROLL * k, LOCK_TWIST * k, wL);
  return {
    id: 'one-arm-negative',
    name: 'One-arm negative',
    view: 34,
    tilt: 6,
    speed: 0.6,
    still: 2,
    props: [{ kind: 'bar', h: BAR }],
    keys: [
      key(0, PULL_TOP, { hold: 0.4 }),
      key(1.4, solo(pose(LOCK_TOP, { shR: [100, 84, -20], elR: 70 }), 0.2, 1)),
      key(2.0, solo(pose(LOCK_TOP, FREE_R), 0.21, 1)),
      key(3.4, solo(pose(OA_TOP, { elL: 120, shL: [60, 38, 0] }), 0.28, 0.85)),
      key(4.8, solo(OA_MID, 0.37, 0.65)),
      key(6.0, solo(pose(OA_SET, { elL: 40, shL: [150, 32, 0] }), 0.49, 0.4)),
      key(7.0, solo(OA_DEAD, 0.5445, 0.3), { hold: 0.8 }),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 7.8, at: wL },
      { limb: 'hR', from: 0, to: 1.4, at: [-gx, WY, 0] },
    ],
  };
}
/** a wide-grip pull toward one hand; `bothSides` adds the rep toward the other hand */
function unevenPull(id: string, name: string, gx: number, top: Pose, midP: Pose, dLong: number, dMid: number, bothSides = false): Motion {
  const g: PullGrip = { gx, pr: 85, plane: 70 };
  const tL = uneven(top, gx, 0.22, dLong);
  const mL = uneven(midP, gx, 0.38, dMid);
  const tR = unevenR(top, gx, 0.22, dLong);
  const mR = unevenR(midP, gx, 0.38, dMid);
  return {
    id,
    name,
    view: 24,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 3,
    props: [{ kind: 'bar', h: BAR }],
    keys: [
      key(0, bottomOf(g), { hold: 0.4 }),
      key(0.75, setOf(g)),
      key(1.6, mL),
      key(2.3, tL, { hold: 0.35 }),
      key(3.5, mL),
      key(4.3, lowOf(g)),
      ...(bothSides
        ? [
            key(4.8, bottomOf(g), { hold: 0.4 }),
            key(5.55, setOf(g)),
            key(6.4, mR),
            key(7.1, tR, { hold: 0.35 }),
            key(8.3, mR),
            key(9.1, lowOf(g)),
            key(9.6, bottomOf(g)),
          ]
        : [key(4.8, bottomOf(g))]),
    ],
    contacts: PIN_BAR(0, bothSides ? 9.6 : 4.8, gx),
  };
}
function archerNegative(): Motion {
  const gx = ARCHER.gx;
  const g = ARCHER;
  const tL = uneven(ARCH_TOP_L, gx, 0.22, 0.543);
  return {
    id: 'archer-negative',
    name: 'Archer negative',
    view: 24,
    tilt: 6,
    speed: 0.6,
    still: 2,
    props: [{ kind: 'bar', h: BAR }],
    keys: [
      key(0, tL, { hold: 0.6 }),
      key(1.9, uneven(pose(ARCH_TOP_L, { shL: [74, 76, 0], elL: 104 }), gx, 0.3, 0.543)),
      key(3.2, uneven(ARCH_MID_L, gx, 0.4, 0.543)),
      key(4.4, lerpPose(uneven(ARCH_MID_L, gx, 0.4, 0.543), lowOf(g), 0.6)),
      key(5.3, lowOf(g)),
      key(5.9, bottomOf(g), { hold: 0.6 }),
    ],
    contacts: PIN_BAR(0, 6.5, gx),
  };
}
function typewriter(): Motion {
  const gx = 0.46;
  const g: PullGrip = { gx, pr: 85, plane: 75 };
  const c = uneven(TW_TOP, gx, 0.3, 0.3);
  const m = uneven(TW_MID, gx, 0.42, 0.42);
  const l = uneven(pose(ARCH_TOP_L, { shR: [110, 90, 0], elR: 14 }), gx, 0.22, 0.52);
  const r = unevenR(pose(ARCH_TOP_L, { shR: [110, 90, 0], elR: 14 }), gx, 0.22, 0.52);
  return {
    id: 'typewriter-pullup',
    name: 'Typewriter pull-up',
    view: 20,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 3,
    props: [{ kind: 'bar', h: BAR }],
    keys: [
      key(0, bottomOf(g), { hold: 0.4 }),
      key(0.75, setOf(g)),
      key(1.55, m),
      key(2.2, c, { hold: 0.15 }),
      key(3.2, l, { hold: 0.3 }),
      key(4.25, c),
      key(5.3, r, { hold: 0.3 }),
      key(6.35, c, { hold: 0.15 }),
      key(7.3, m),
      key(8.1, lowOf(g)),
      key(8.6, bottomOf(g)),
    ],
    contacts: PIN_BAR(0, 8.6, gx),
  };
}

function lowBarTransition(): Motion {
  const h = 1.25;
  const m = muSeq('low-bar-transition', 'Bar lean-over drill', h, 0.24, [
    [0, 'pull', 0.5],
    [0.85, 'turn'],
    [1.3, 'dip'],
    [1.95, 'support', 0.9],
    [3.35, 'dip'],
    [3.85, 'turn'],
    [4.35, 'pull', 0.4],
  ]);
  const pz = (muStages(h, 0.24).pull.pose.pos as V3)[2];
  const foot = (x: number): V3 => [x, 0.08, r3(pz + 0.16)];
  // the feet leave the floor with the knees drawn up, and land the same way
  const tucked = new Set([0.85, 1.3, 3.35, 3.85]);
  return {
    ...m,
    keys: m.keys.map((k) => (tucked.has(k.t) ? { ...k, ...sym({ kn: 78, an: -30 }) } : k.t === 0 || k.t === 4.35 ? { ...k, ...sym({ hp: [41, 0, 0], kn: 83, an: 28 }) } : k)),
    contacts: [
      ...(m.contacts ?? []),
      { limb: 'fL', from: 0, to: 0.62, at: foot(0.1), flat: true },
      { limb: 'fR', from: 0, to: 0.62, at: foot(-0.1), flat: true },
      { limb: 'fL', from: 4.05, to: 4.75, at: foot(0.1), flat: true },
      { limb: 'fR', from: 4.05, to: 4.75, at: foot(-0.1), flat: true },
    ],
  };
}

/** eccentric muscle-up: a hop from a high box behind the bar into the support, then slowly down through the dip and the transition to a hang */
function eccentricMuscleUp(): Motion {
  const gx = 0.24;
  const dt = 1.75;
  const m = muSeq('eccentric-muscle-up', 'Eccentric muscle-up', MU_BAR, gx, [
    [0, 'support', 0.8],
    [1.7, 'dip'],
    [2.6, 'turn'],
    [3.4, 'pull'],
    [4.7, 'mid'],
    [5.7, 'low'],
    [6.3, 'hang', 0.6],
  ]);
  const boxH = 1.1;
  const ankle: V3 = [0, boxH + 0.08, -0.46];
  const arms = (sh: number, el: number) => sym({ sh: [sh, 18, 0], el, sc: [2, 6] });
  const stand = pivotPose(pose(MU_SUPPORT, arms(-40, 120), sym({ hp: [16, 0, 0], kn: 14 })), 14, ankle, 0);
  const dip = pivotPose(pose(MU_SUPPORT, arms(-50, 140), sym({ hp: [58, 0, 0], kn: 62 }), { nk: [-8, 0, 0] }), 26, ankle, 0);
  const push = pivotPose(pose(MU_SUPPORT, arms(-34, 96), sym({ hp: [22, 0, 0], kn: 30, an: -20 })), 20, [0, ankle[1] + 0.13, ankle[2] + 0.03]);
  const ax = r3(anklesOf(stand)[0][0]);
  const total = m.keys[m.keys.length - 1].t + 0.6 + dt;
  const wrist = barWrist(gx, -270, MU_BAR);
  return {
    ...m,
    loop: 'fade',
    view: 80,
    tilt: 5,
    still: 3,
    props: [{ kind: 'bar', h: MU_BAR }, { kind: 'box', z: ankle[2] - 0.08, w: 0.6, d: 0.5, h: boxH }],
    keys: [key(0, stand, { hold: 0.45 }), key(0.95, dip), key(1.25, push), ...m.keys.map((k) => ({ ...k, t: r3(k.t + dt) }))],
    contacts: [
      { limb: 'hL', from: 0, to: dt, at: wrist },
      { limb: 'hR', from: 0, to: dt, at: [-gx, wrist[1], wrist[2]] },
      ...(m.contacts ?? []).map((c) => ({ ...c, from: r3(c.from + dt), to: Math.min(r3(c.to + dt), total) })),
      { limb: 'fL', from: 0, to: 1.1, at: [ax, ankle[1], ankle[2]], flat: true },
      { limb: 'fR', from: 0, to: 1.1, at: [-ax, ankle[1], ankle[2]], flat: true },
    ],
  };
}

// ---------------------------------------------------------------- loaded and assisted pulls: belt, band, towel

/** weighted pull-up legs: thighs straight down so the belt plate hangs clear in front of them, knees bent, feet together */
const WEIGHT_LEGS: Pose = sym({ hp: [2, 0, 0], kn: 58, an: -30 });
/** one knee in a band loop (the thigh forward, so the band runs in front of the face and chest), the other leg long */
const BAND_KNEE: Pose = { hpL: [66, 0, 0], knL: 100, anL: -28, hpR: [8, 0, 0], knR: 10, anR: -38 };
/** a band doubled over the middle of the bar and under the left knee */
const KNEE_BAND = { kind: 'band' as const, from: [0.03, BAR, 0.012] as V3, to: 'kL' as const, loop: true };

/** towel pull-up: neutral grip on two towels, elbows forward, the chin pulled up between the fists */
const TOWEL_G: PullGrip = { gx: TOWEL.gx, pr: 0, plane: 14, h: TOWEL.h, palm: TOWEL.palm };
const TOWEL_MID: Pose = pose(CHIN_MID, sym({ pr: 0, sh: [100, 16, -2] }), { pos: [0, 1.47, -0.08] });
const TOWEL_TOP: Pose = pose(CHIN_TOP, sym({ pr: 0, sh: [28, 18, -4], el: 146 }), { pos: [0, 1.78, -0.12] });

/**
 * band-assisted muscle-up: both knees in a band looped over the bar. The thighs stay forward so the band runs in
 * front of the body, the knees bent with the shins hanging behind; the swing is small.
 */
const BMU_LEGS: Record<string, Pose> = {
  all: sym({ kn: 92, an: -30 }),
  hang: sym({ hp: [40, 0, 0] }),
  arch: sym({ hp: [26, 0, 0] }),
  hollow: sym({ hp: [56, 0, 0] }),
  pull: sym({ hp: [50, 0, 0] }),
  turn: sym({ hp: [62, 0, 0] }),
  dip: sym({ hp: [58, 0, 0] }),
  support: sym({ hp: [34, 0, 0] }),
  mid: sym({ hp: [48, 0, 0] }),
  low: sym({ hp: [42, 0, 0] }),
};
const KNEES_BAND: Motion['props'] = [
  { kind: 'bar', h: MU_BAR },
  { kind: 'band', from: [0.05, MU_BAR, 0.012], to: 'kL' },
  { kind: 'band', from: [-0.05, MU_BAR, 0.012], to: 'kR' },
];

/** straight bar dip: support on top of a chest-high bar, lower until the elbows pass 90 degrees with the chest over the bar, press out */
function straightBarDip(): Motion {
  const h = 1.4;
  const gx = 0.24;
  const wL = barWrist(gx, -270, h);
  const wR: V3 = [-gx, wL[1], wL[2]];
  const at = (shape: Pose, salto: number, d: number, comZ: number) =>
    place(shape, [0, salto, 0, 0], [{ side: 'L', w: wL, d }, { side: 'R', w: wR, d }], { z: comZ }, [0, h + 0.1, -0.12]);
  const legs = sym({ hp: [24, 0, 0], kn: 14, an: -38 });
  const top = at(pose(MU_SUPPORT, legs), 16, 0.542, -0.05);
  const half = at(pose(MU_DIP, legs, sym({ sh: [-38, 14, 0], el: 64, sc: [0, 6] })), 31, 0.45, -0.04);
  const low = at(pose(MU_DIP, legs, sym({ sh: [-50, 16, 0], el: 98 })), 48, 0.36, -0.03);
  return {
    id: 'straight-bar-dip',
    name: 'Straight bar dip',
    view: 72,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'bar', h }],
    keys: [key(0, top, { hold: 0.4 }), key(1.05, half), key(1.75, low, { hold: 0.15 }), key(2.4, half), key(2.9, top)],
    contacts: [
      { limb: 'hL', from: 0, to: 2.9, at: wL },
      { limb: 'hR', from: 0, to: 2.9, at: wR },
    ],
  };
}

/** bent-over band row: hinged at the hips, a band under both feet, elbows pulled close to the hips, shoulder blades squeezed */
function bandRow(): Motion {
  const arms = (sh: V3, el: number, sc: [number, number]) => sym({ sh, el, sc, pr: 0, hd: 1 });
  const bottom = hinge(pose(HINGE, arms([HINGE_S - 2, 6, 0], 6, [6, 12])));
  const set = hinge(pose(HINGE, arms([HINGE_S - 6, 8, 0], 10, [-2, -10])));
  const midP = hinge(pose(HINGE, arms([18, 10, 0], 72, [-4, -14])));
  const top = hinge(pose(HINGE, arms([-24, 12, 0], 104, [-6, -18])));
  return {
    id: 'band-row',
    name: 'Band row',
    view: 62,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 3,
    props: [
      { kind: 'band', from: 'fL', to: 'hL' },
      { kind: 'band', from: 'fR', to: 'hR' },
    ],
    keys: [key(0, bottom, { hold: 0.3 }), key(0.7, set, { hold: 0.12 }), key(1.25, midP), key(1.7, top, { hold: 0.45 }), key(2.7, midP), key(3.45, bottom)],
    contacts: feetFor(HINGE_FEET, 3.45),
  };
}

// ---------------------------------------------------------------- grip and shoulder prep: fingertips, rice bucket, bench stretch

/** fingertip push-up: palms lifted, fingers spread and straight, each hand a tent over its fingertips */
const FT_HAND: Pose = sym({ pr: 80, wr: [45, 0], hd: 0.12 });
const FT_TOP: Pose = pose(sym({ sh: [72.5, 11.3, 12], el: 0, sc: [0, 8], hp: [0, 0, 0], kn: 0, an: -10, to: 70 }), FT_HAND, {
  pos: [0, 0.535, -0.481],
  rot: [0, 66.7, 0, 0],
  sp: [3, 0, 0],
  ch: [2, 0, 0],
  nk: [-8, 0, 0],
});
const FT_LOW: Pose = pose(FT_TOP, sym({ sh: [22, 0, 24], el: 96, sc: [0, -6] }), { pos: [0, 0.258, -0.412], rot: [0, 82.2, 0, 0] });
const FT_TIP: V3 = [0.24, 0.006, 0.1];
const FT_BALL: V3 = [0.092, 0.022, -1.33];
function fingertipPushup(): Motion {
  const end = 2.7;
  return {
    id: 'fingertip-pushup',
    name: 'Fingertip push-up',
    view: 60,
    tilt: 12,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, FT_TOP, { hold: 0.35 }), key(1.55, FT_LOW, { hold: 0.15 }), key(end, FT_TOP)],
    contacts: [
      { limb: 'hL', from: 0, to: end, at: FT_TIP, y: 'floor', on: 'fingers' },
      { limb: 'hR', from: 0, to: end, at: [-FT_TIP[0], FT_TIP[1], FT_TIP[2]], y: 'floor', on: 'fingers' },
      { limb: 'fL', from: 0, to: end, at: FT_BALL, y: 'floor', on: 'toes' },
      { limb: 'fR', from: 0, to: end, at: [-FT_BALL[0], FT_BALL[1], FT_BALL[2]], y: 'floor', on: 'toes' },
    ],
  };
}

/** rice bucket: kneeling over the bucket; both hands dig in and turn, come back to the surface, squeeze and open */
function riceBucket(): Motion {
  const s = 50;
  const body = pose(sym({ hp: [s + 10, 0, 0], kn: 101, an: -55, to: -20, sc: [4, 6], sh: [56, 10, 0], el: 22, pr: 0, wr: [0, 0], hd: 0.1 }), {
    sp: [10, 0, 0],
    ch: [8, 0, 0],
    nk: [16, 0, 0],
  });
  const f = bodyFrame({ ...REST, ...body } as Required<Pose>);
  const rot: Rot = [0, s, 0, 0];
  const pv = sub([0, FLOOR.knee, 0], rotBody(mid(f.kneeL, f.kneeR), rot));
  const base: Pose = { ...body, rot, pos: [r3(pv[0]), r3(pv[1]), r3(pv[2])] };
  const sL = add(pv, rotBody(f.sL, rot));
  // the hands work straight below the shoulders: above the rice, buried to the wrist, and half out of it
  const wz = r3(sL[2] + 0.02);
  const OUT = 0.52;
  const IN = 0.29;
  const HALF = 0.43;
  const hands = (p: Pose, sh: V3 = [56, 10, 0], el = 22) => pose(base, sym({ sh, el }), p);
  const up = (hd: number) => hands(sym({ hd, wr: [0, 0], pr: 0 }), [34, 22, 0], 62);
  const half = (hd: number, wr = 0) => hands(sym({ hd, wr: [wr, 0], pr: 0 }), [42, 18, 0], 46);
  const end = 6.6;
  const path = (x: number): [number, V3][] => [[0.2, [x, OUT, wz]], [0.95, [x, IN, wz]], [2.95, [x, IN, wz]], [3.6, [x, HALF, wz]], [5.9, [x, HALF, wz]], [end, [x, OUT, wz]]];
  return {
    id: 'rice-bucket',
    name: 'Rice bucket drills',
    view: 26,
    tilt: 26,
    frame: { min: [-0.3, 0.06, wz - 0.25], max: [0.3, 0.98, wz + 0.2] },
    loop: 'cycle',
    speed: 0.6,
    still: 5,
    props: [{ kind: 'bucket', x: 0, z: wz }],
    keys: [
      // dig: open hands plunge into the rice and turn one way and the other
      key(0, up(0), { hold: 0.2 }),
      key(0.95, hands(sym({ hd: 0, wr: [0, 0], pr: 0 })), { hold: 0.1 }),
      key(1.65, hands(sym({ hd: 0.6, wr: [0, 0], pr: 55 }))),
      key(2.35, hands(sym({ hd: 0.6, wr: [0, 0], pr: -45 }))),
      key(2.95, hands(sym({ hd: 0.8, wr: [0, 0], pr: 0 }))),
      // squeeze a fistful at the surface, spread the fingers wide, squeeze again
      key(3.6, half(1), { hold: 0.35 }),
      key(4.35, half(0, 12), { hold: 0.25 }),
      key(5.0, half(1), { hold: 0.35 }),
      key(5.9, half(0, 12)),
      key(end, up(0)),
    ],
    contacts: [
      { limb: ['kL', 'kR'], from: 0, to: end, y: 'floor' },
      { limb: 'hL', from: 0, to: end, moves: path(0.075) },
      { limb: 'hR', from: 0, to: end, moves: path(-0.075) },
    ],
  };
}

/**
 * bench shoulder stretch: back to a bench, hands on its edge behind the body (fingers forward), arms straight. The
 * hips sink and slide forward away from the bench, so the shoulders move in front of the hands and open into
 * extension (the German hang's range); chest up, shoulder blades back and down.
 */
function benchShoulderStretch(): Motion {
  const benchH = 0.45;
  const ankle: V3 = [0, 0.08, 0.75];
  const BS = pose(sym({ sc: [-4, -10], el: 0, pr: 0, wr: [0, 0], hd: 0, to: 0 }), { sp: [0, 0, 0], ch: [-6, 0, 0], nk: [-2, 0, 0] });
  // world angles: t thigh (forward from straight down), a shin tilt (knee ahead of the ankle), s trunk lean, phi arm behind
  const at = (t: number, a: number, s: number, phi: number, k = (x: number) => x) =>
    pivotPose(pose(BS, sym({ hp: [k(t + s), 0, 0], kn: k(t + a), sh: [k(-(phi + s)), 6, 0] })), s, ankle, 0);
  const wY = benchH + FLOOR.hand;
  /** the pose whose left shoulder sits on the straight-arm point phi degrees in front of the wrist (wz) */
  const solve = (phi: number, s: number, wz: number) => {
    const ty = wY + 0.545 * Math.cos(phi * RAD);
    const tz = wz + 0.545 * Math.sin(phi * RAD);
    const err = (t: number, a: number) => {
      const p = shoulderL(at(t, a, s, phi));
      return [p[1] - ty, p[2] - tz];
    };
    // Newton on (t, a); poses are placed to the millimetre, so the differences use half-degree steps
    let t = 85;
    let a = 10;
    const h = 0.5;
    for (let i = 0; i < 25; i++) {
      const e = err(t, a);
      const et = err(t + h, a);
      const ea = err(t, a + h);
      const j = [(et[0] - e[0]) / h, (ea[0] - e[0]) / h, (et[1] - e[1]) / h, (ea[1] - e[1]) / h];
      const det = j[0] * j[3] - j[1] * j[2];
      t += (-e[0] * j[3] + e[1] * j[1]) / det;
      a += (-j[0] * e[1] + j[2] * e[0]) / det;
    }
    return at(t, a, s, phi, r1);
  };
  const light = solve(24, 4, 0);
  const deep = solve(46, 6, 0);
  const wx = r3(shoulderL(light)[0] + 0.03);
  const wL: V3 = [wx, wY, 0];
  const ax = r3(anklesOf(light)[0][0]);
  const end = 6.0;
  return {
    id: 'bench-shoulder-stretch',
    name: 'Bench shoulder stretch',
    view: 72,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'bench', along: 'x', z: -0.11, h: benchH }],
    keys: [key(0, light, { hold: 0.5 }), key(2.4, deep, { hold: 2.4 }), key(end, light)],
    contacts: [
      { limb: 'hL', from: 0, to: end, at: wL, y: 'surface' },
      { limb: 'hR', from: 0, to: end, at: [-wx, wY, 0], y: 'surface' },
      { limb: 'fL', from: 0, to: end, at: [ax, 0.08, ankle[2]], y: 'floor' },
      { limb: 'fR', from: 0, to: end, at: [-ax, 0.08, ankle[2]], y: 'floor' },
    ],
  };
}

/** cameras for straddled legs: three-quarter from above the feet, so the open legs show (a pure side view hides them) */
const FL_WIDE = { view: 68, tilt: 20 };
const BL_WIDE = { view: 112, tilt: 20 };

/** closer cameras for clips that never leave the lever and only move the legs: the bar and the body, without the floor below */
const LEVER_TUCK: Motion['frame'] = { min: [-0.3, 1.45, -0.6], max: [0.3, 2.4, 0.6] };
const LEVER_LONG: Motion['frame'] = { min: [-0.3, 1.4, -0.75], max: [0.3, 2.4, 1.1] };

/** a straight-arm motion on the pull-up bar, seen from the side */
const bar = (id: string, name: string, steps: Step[], o: Partial<Motion> = {}): Motion => ({
  id,
  name,
  view: 82,
  tilt: 5,
  loop: 'cycle',
  speed: 0.65,
  props: [{ kind: 'bar', h: BAR }],
  ...hangSeq(ON_BAR, steps),
  ...o,
});

export const PULL: Motion[] = [
  // ------------------------------------------------------------ hangs
  {
    id: 'dead-hang',
    name: 'Dead hang',
    view: 62,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 0,
    props: [{ kind: 'bar', h: BAR }],
    ...hangSeq(ON_BAR, [
      [0, DEAD, 0, { hold: 1.2 }],
      // a slow, small pendulum sway and loose legs
      [2.4, pose(DEAD, sym({ hp: [3, 0, 0], kn: 8 })), 1.2, { comZ: -0.02 }],
      [4.0, pose(DEAD, sym({ hp: [8, 0, 0], kn: 5 })), -0.8, { comZ: 0.014 }],
      [5.6, DEAD, 0],
    ]),
  },
  {
    id: 'active-hang',
    name: 'Active hang',
    view: 32,
    tilt: 4,
    frame: UPPER,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'bar', h: BAR }],
    ...hangSeq(ON_BAR, [
      [0, HANG_LOOSE, 0, { hold: 0.6 }],
      // shoulder blades slide down and back, the body rises with locked elbows, then holds
      [1.5, HANG_SET, 0, { hold: 2.8 }],
      [5.6, HANG_LOOSE, 0],
    ]),
  },
  deadHangLiftOff(),
  {
    id: 'dead-to-active-hang',
    name: 'Dead hang to active hang',
    view: 32,
    tilt: 4,
    frame: { min: [-0.36, 0.62, -0.2], max: [0.36, 2.4, 0.2] },
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'bar', h: BAR }],
    ...hangSeq(ON_BAR, [
      // relaxed: shoulders up by the ears, knees soft, a slight sway
      [0, HANG_LOOSE, 0, { hold: 0.8 }],
      [1.5, pose(HANG_LOOSE, sym({ hp: [2, 0, 0], kn: 18 })), 1, { comZ: -0.016 }],
      [2.3, HANG_LOOSE, 0, { hold: 0.3 }],
      // active: shoulders drawn down, legs together and tight
      [3.6, HANG_SET, 0, { hold: 2.6 }],
      [7.2, HANG_LOOSE, 0],
    ]),
  },
  {
    id: 'scapular-pullup',
    name: 'Scapular pull-up',
    view: 32,
    tilt: 4,
    frame: UPPER,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'bar', h: BAR }],
    ...hangSeq(ON_BAR, [
      [0, pose(DEAD, sym({ sc: [20, 3] })), 0, { hold: 0.4 }],
      // chest lifts toward the bar, shoulders away from the ears, elbows locked; pause at the top
      [1.15, pose(ACTIVE, sym({ sc: [-16, -12] }), { ch: [-8, 0, 0], nk: [-10, 0, 0] }), -3, { hold: 1.0 }],
      [3.3, pose(DEAD, sym({ sc: [20, 3] })), 0],
    ]),
  },
  // ------------------------------------------------------------ hanging core
  bar('tucked-hang', 'Tucked hang hold', [
    [0, ACTIVE, 0, { hold: 0.4 }],
    [1.1, TUCK_HOLD, -4, { hold: 2.8 }],
    [4.9, ACTIVE, 0],
  ], { view: 70, still: 1 }),
  bar('hanging-knee-raise', 'Hanging knee raise', [
    [0, ACTIVE, 0, { hold: 0.35 }],
    [1.15, KNEE_RAISE, -14, { hold: 0.4 }],
    [2.6, TUCK_HOLD, -3],
    [3.3, ACTIVE, 0],
  ], { view: 70, still: 1 }),
  bar('hanging-leg-raise', 'Hanging leg raise', [
    [0, ACTIVE, 0, { hold: 0.35 }],
    [0.8, LEG_HALF, -4],
    [1.5, LEG_RAISE, -12, { hold: 0.45 }],
    [2.75, LEG_HALF, -4],
    [3.6, ACTIVE, 0],
  ], { view: 72, still: 2 }),
  bar('toes-to-bar', 'Toes to bar', [
    [0, ACTIVE, 0, { hold: 0.35 }],
    [0.8, LEG_HALF, -5],
    [1.5, LEG_RAISE, -16],
    [2.2, PIKE_UP, -46, { hold: 0.35 }],
    [3.2, LEG_RAISE, -14],
    [3.95, LEG_HALF, -4],
    [4.7, ACTIVE, 0],
  ], { view: 74, still: 3 }),
  // ------------------------------------------------------------ front lever
  bar('tuck-front-lever', 'Tuck front lever', [
    [0, ACTIVE, 0, { hold: 0.4 }],
    [0.95, KNEES_UP, -22],
    [1.6, TUCK_H, -66],
    [2.1, TUCK_H, -90, { hold: 3.0 }],
    [5.75, TUCK_H, -64],
    [6.45, KNEES_UP, -22],
    [7.2, ACTIVE, 0],
  ], { still: 3 }),
  bar('tuck-front-lever-raise', 'Tuck front lever raise', [
    [0, ACTIVE, 0, { hold: 0.35 }],
    [0.95, KNEES_UP, -22],
    [1.6, TUCK_H, -66],
    [2.1, TUCK_H, -90, { hold: 0.9 }],
    [3.65, TUCK_H, -64],
    [4.35, KNEES_UP, -22],
    [5.1, ACTIVE, 0],
  ], { still: 3 }),
  bar('tuck-front-lever-negative', 'Tuck front lever negative', [
    [0, ACTIVE, 0, { hold: 0.3 }],
    [0.85, KNEES_UP, -24],
    [1.5, TUCK_H, -100],
    [2.15, TUCK_H, -174, { hold: 0.45 }],
    [3.5, TUCK_H, -132],
    [4.75, TUCK_H, -92],
    [5.75, TUCK_H, -58],
    [6.45, KNEES_UP, -22],
    [7.2, ACTIVE, 0],
  ], { still: 5 }),
  bar('half-open-tuck-front-lever', 'Half-open tuck front lever', [
    [0, TUCK_H, -90, { hold: 0.7 }],
    [1.6, FL_HALF, -90, { hold: 1.4 }],
    [3.8, TUCK_H, -90],
  ], { still: 1, frame: LEVER_TUCK }),
  bar('adv-tuck-front-lever', 'Advanced tuck front lever', [
    [0, ACTIVE, 0, { hold: 0.4 }],
    [0.95, KNEES_UP, -22],
    [1.6, TUCK_H, -66],
    [2.1, TUCK_H, -90],
    [2.75, FL_ADV, -90, { hold: 3.0 }],
    [6.45, FL_ADV, -56],
    [7.15, KNEES_UP, -22],
    [7.9, ACTIVE, 0],
  ], { still: 4 }),
  bar('adv-tuck-front-lever-negative', 'Advanced tuck front lever negative', [
    [0, ACTIVE, 0, { hold: 0.3 }],
    [0.85, KNEES_UP, -24],
    [1.5, TUCK_H, -100],
    [2.15, TUCK_H, -172],
    [2.75, FL_ADV, -172, { hold: 0.3 }],
    [4.2, FL_ADV, -130],
    [5.45, FL_ADV, -92],
    [6.45, FL_ADV, -56],
    [7.15, KNEES_UP, -22],
    [7.9, ACTIVE, 0],
  ], { still: 6 }),
  bar('front-lever-leg-extension', 'One-leg extensions in the front lever', [
    [0, FL_ADV, -90, { hold: 0.5 }],
    [1.4, FL_ONE, -90, { hold: 0.6 }],
    [2.9, FL_ADV, -90, { hold: 0.5 }],
    [4.3, mirror(FL_ONE), -90, { hold: 0.6 }],
    [5.8, FL_ADV, -90],
  ], { still: 1, frame: LEVER_LONG }),
  bar('one-leg-front-lever', 'One-leg front lever', [
    [0, ACTIVE, 0, { hold: 0.4 }],
    [0.95, KNEES_UP, -22],
    [1.6, TUCK_H, -66],
    [2.1, TUCK_H, -90],
    [2.85, FL_ONE_TUCK, -90, { hold: 3.0 }],
    [6.55, FL_ONE_TUCK, -54],
    [7.4, ACTIVE, 0],
  ], { still: 4 }),
  bar('straddle-front-lever', 'Straddle front lever', [
    [0, ACTIVE, 0, { hold: 0.4 }],
    [0.95, KNEES_UP, -22],
    [1.6, TUCK_H, -66],
    [2.1, TUCK_H, -90],
    [2.95, FL_STRADDLE, -90, { hold: 3.0 }],
    [6.75, FL_STRADDLE, -52],
    [7.6, ACTIVE, 0],
  ], { still: 4, ...FL_WIDE }),
  bar('straddle-front-lever-raise', 'Straddle front lever raise, partial range', [
    [0, FL_STRADDLE, -90, { hold: 0.5 }],
    [1.45, FL_STRADDLE, -60, { hold: 0.25 }],
    [2.95, FL_STRADDLE, -90],
  ], { still: 0, ...FL_WIDE }),
  bar('straddle-front-lever-negative', 'Straddle front lever negative', [
    [0, ACTIVE, 0, { hold: 0.3 }],
    [0.85, KNEES_UP, -24],
    [1.5, TUCK_H, -100],
    [2.15, TUCK_H, -172],
    [2.85, FL_STRADDLE, -178, { hold: 0.3 }],
    [4.3, FL_STRADDLE, -132],
    [5.6, FL_STRADDLE, -92],
    [6.65, FL_STRADDLE, -52],
    [7.5, ACTIVE, 0],
  ], { still: 6, ...FL_WIDE }),
  bar('band-straddle-front-lever', 'Band-assisted straddle front lever', [
    [0, FL_STRADDLE, -90, { hold: 1.8 }],
    [2.6, FL_STRADDLE, -88.6, { hold: 1.0 }],
    [4.3, FL_STRADDLE, -90],
  ], { still: 0, ...FL_WIDE, frame: LEVER_LONG, props: [{ kind: 'bar', h: BAR }, WAIST_BAND] }),
  bar('front-lever', 'Front lever', [
    [0, ACTIVE, 0, { hold: 0.4 }],
    [0.95, KNEES_UP, -22],
    [1.6, TUCK_H, -66],
    [2.1, TUCK_H, -90],
    [3.0, FL_FULL, -90, { hold: 3.0 }],
    [6.85, FL_FULL, -52],
    [7.7, ACTIVE, 0],
  ], { still: 4 }),
  bar('front-lever-raise', 'Front lever raise', [
    [0, ACTIVE, 0, { hold: 0.4 }],
    [1.05, FL_FULL, -30],
    [1.9, FL_FULL, -68],
    [2.45, FL_FULL, -90, { hold: 0.8 }],
    [3.8, FL_FULL, -64],
    [4.65, FL_FULL, -30],
    [5.4, ACTIVE, 0],
  ], { still: 3 }),
  bar('front-lever-negative', 'Front lever negative', [
    [0, ACTIVE, 0, { hold: 0.3 }],
    [0.85, KNEES_UP, -24],
    [1.5, TUCK_H, -100],
    [2.15, TUCK_H, -172],
    [2.9, FL_FULL, -180, { hold: 0.35 }],
    [4.4, FL_FULL, -132],
    [5.7, FL_FULL, -92],
    [6.75, FL_FULL, -52],
    [7.6, ACTIVE, 0],
  ], { still: 6 }),
  bar('straddle-to-full-front-lever', 'Straddle-to-full front lever closes', [
    [0, FL_STRADDLE, -90, { hold: 0.8 }],
    [1.6, FL_FULL, -90, { hold: 0.6 }],
    [3.2, FL_STRADDLE, -90],
  ], { still: 1, ...FL_WIDE, frame: LEVER_LONG }),
  bar('band-back-lever', 'Band-assisted back lever', [
    [0, BL_FULL, -270, { hold: 1.8 }],
    [2.6, BL_FULL, -271.4, { hold: 1.0 }],
    [4.3, BL_FULL, -270],
  ], { still: 0, props: [{ kind: 'bar', h: BAR }, WAIST_BAND] }),
  bar('band-front-lever', 'Band-assisted front lever', [
    [0, FL_FULL, -90, { hold: 1.8 }],
    [2.6, FL_FULL, -88.6, { hold: 1.0 }],
    [4.3, FL_FULL, -90],
  ], { still: 0, props: [{ kind: 'bar', h: BAR }, WAIST_BAND] }),
  // ------------------------------------------------------------ skin the cat and back lever
  bar('skin-the-cat', 'Skin the cat', [
    [0, ACTIVE, 0, { hold: 0.3 }],
    [0.85, KNEES_UP, -24],
    [1.55, TUCK_H, -100],
    [2.25, TUCK_H, -180],
    [3.05, BL_TUCK, -252],
    [3.85, GERMAN, -305, { hold: 0.45 }],
    [5.1, BL_TUCK, -252],
    [5.9, TUCK_H, -180],
    [6.6, TUCK_H, -100],
    [7.3, KNEES_UP, -24],
    [8.0, ACTIVE, 0],
  ], { still: 5, speed: 0.7 }),
  bar('inverted-tuck-raise', 'Inverted tuck raise', [
    [0, ACTIVE, 0, { hold: 0.3 }],
    [0.85, KNEES_UP, -24],
    [1.55, TUCK_H, -100],
    [2.25, TUCK_H, -176, { hold: 0.8 }],
    [3.8, TUCK_H, -100],
    [4.6, KNEES_UP, -24],
    [5.4, ACTIVE, 0],
  ], { still: 3 }),
  bar('partial-skin-the-cat', 'Partial skin the cat', [
    [0, ACTIVE, 0, { hold: 0.3 }],
    [0.85, KNEES_UP, -24],
    [1.55, TUCK_H, -100],
    [2.25, TUCK_H, -180],
    [3.15, BL_TUCK, -238, { hold: 0.4 }],
    [4.35, TUCK_H, -180],
    [5.05, TUCK_H, -100],
    [5.75, KNEES_UP, -24],
    [6.5, ACTIVE, 0],
  ], { still: 4 }),
  bar('german-hang', 'German hang', [
    [0, ACTIVE, 0, { hold: 0.3 }],
    [0.85, KNEES_UP, -24],
    [1.55, TUCK_H, -100],
    [2.25, TUCK_H, -180],
    [3.05, BL_TUCK, -252],
    [3.9, GERMAN, -306, { hold: 2.4 }],
    [7.2, BL_TUCK, -252],
    [8.0, TUCK_H, -180],
    [8.7, TUCK_H, -100],
    [9.4, KNEES_UP, -24],
    [10.1, ACTIVE, 0],
  ], { still: 5, speed: 0.8 }),
  bar('tuck-back-lever', 'Tuck back lever', [
    [0, TUCK_H, -180, { hold: 0.4 }],
    [1.4, BL_TUCK, -248],
    [2.05, BL_TUCK, -270, { hold: 3.0 }],
    [5.8, BL_TUCK, -236],
    [6.7, TUCK_H, -180],
  ], { still: 2 }),
  bar('tuck-back-lever-negative', 'Tuck back lever negative', [
    [0, TUCK_H, -180, { hold: 0.3 }],
    [1.2, BL_TUCK, -240],
    [2.7, BL_TUCK, -268],
    [3.9, BL_TUCK, -284],
    [4.6, GERMAN, -298, { hold: 0.2 }],
    [5.9, BL_TUCK, -244],
    [6.8, TUCK_H, -180],
  ], { still: 2 }),
  bar('tuck-back-lever-straddle', 'Tuck back lever straddle open-close', [
    [0, BL_TUCK, -270, { hold: 0.6 }],
    [1.7, BL_STRADDLE, -270, { hold: 0.8 }],
    [3.4, BL_TUCK, -270],
  ], { still: 1, ...BL_WIDE, frame: { min: [-0.3, 1.4, -1.1], max: [0.3, 2.4, 0.75] } }),
  bar('adv-tuck-back-lever', 'Advanced tuck back lever', [
    [0, TUCK_H, -180, { hold: 0.35 }],
    [1.35, BL_TUCK, -252],
    [2.0, BL_ADV, -270, { hold: 3.0 }],
    [5.75, BL_TUCK, -238],
    [6.6, TUCK_H, -180],
  ], { still: 2 }),
  bar('straddle-back-lever', 'Straddle back lever', [
    [0, TUCK_H, -180, { hold: 0.35 }],
    [1.25, BL_TUCK, -246],
    [2.05, BL_STRADDLE, -270, { hold: 3.0 }],
    [5.85, BL_TUCK, -238],
    [6.7, TUCK_H, -180],
  ], { still: 2, ...BL_WIDE }),
  bar('straddle-back-lever-negative', 'Straddle back lever negative', [
    [0, TUCK_H, -180, { hold: 0.3 }],
    [1.0, BL_STRADDLE, -196],
    [2.7, BL_STRADDLE, -240],
    [4.3, BL_STRADDLE, -268, { hold: 0.35 }],
    [5.55, BL_TUCK, -236],
    [6.4, TUCK_H, -180],
  ], { still: 3, ...BL_WIDE }),
  bar('back-lever', 'Back lever', [
    [0, TUCK_H, -180, { hold: 0.35 }],
    [1.25, BL_TUCK, -246],
    [2.1, BL_FULL, -270, { hold: 3.0 }],
    [5.9, BL_TUCK, -238],
    [6.75, TUCK_H, -180],
  ], { still: 2 }),
  bar('back-lever-negative', 'Back lever negative', [
    // from the tuck into the straddle, then the legs close into one line and the body lowers through horizontal
    [0, TUCK_H, -180, { hold: 0.3 }],
    [1.1, BL_STRADDLE, -198, { hold: 0.4 }],
    [2.4, BL_FULL, -204, { hold: 0.3 }],
    [4.3, BL_FULL, -240],
    [5.8, BL_FULL, -270],
    [6.8, GERMAN, -296],
    [7.8, BL_TUCK, -242],
    [8.6, TUCK_H, -180],
  ], { still: 4, view: 112, tilt: 14 }),
  rowMotion('australian-row', 'Australian row', AUS_ROW, { up: 1.1, hold: 0.5, down: 1.5 }),
  bentKneeRow(),
  rowMotion('incline-row', 'Steep-angle row', STEEP_ROW, { up: 1.0, hold: 0.4, down: 1.4 }, { view: 68, tilt: 8 }),
  // seen from a little behind the side, so the door stays behind the athlete instead of between them and the camera
  rowMotion('sheet-door-row', 'Bed-sheet door row', SHEET_ROW, { up: 1.0, hold: 0.4, down: 1.4 }, {
    view: 108,
    tilt: 8,
    props: [
      { kind: 'wall', z: DOOR_Z },
      { kind: 'towel', from: 'hL', to: [0.05, DOOR_KNOT[1], DOOR_KNOT[2]] },
      { kind: 'towel', from: 'hR', to: [-0.05, DOOR_KNOT[1], DOOR_KNOT[2]] },
    ],
  }),
  muSeq('muscle-up', 'Muscle-up', MU_BAR, 0.24, MU_REP, { view: 84, tilt: 5 }),
  muSeq('band-muscle-up', 'Band-assisted muscle-up', MU_BAR, 0.24, MU_REP, { view: 84, tilt: 5, props: KNEES_BAND }, BMU_LEGS),
  straightBarDip(),
  muSeq('swing-pull', 'Swing and pull to the chest', BAR, 0.24, [
    [0, 'hang', 0.2],
    [0.8, 'arch'],
    [1.45, 'hollow'],
    [1.9, 'pull', 0.25],
    [2.9, 'mid'],
    [3.6, 'low'],
    [4.1, 'hang'],
  ]),
  muSeq('grip-switch-hop', 'Grip-switch hops', BAR, 0.24, [
    [0, 'hang', 0.3],
    [0.8, 'hollow'],
    [1.3, 'pull'],
    [1.55, 'flick'],
    [1.85, 'catch', 0.6],
    [3.4, 'mid'],
    [4.1, 'low'],
    [4.6, 'hang'],
  ], { frame: { min: [-0.36, 1.45, -0.4], max: [0.36, 2.66, 0.2] }, speed: 0.5, still: 4, view: 68 }),
  eccentricMuscleUp(),
  lowBarTransition(),
  feetAssistedHang(),
  {
    id: 'one-arm-hang',
    name: 'One-arm hang',
    view: 26,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'bar', h: BAR }],
    keys: [
      // relaxed: the shoulder up by the ear, a small drift left and right
      key(0, oneArm(OA_DEAD, 0.549, -8, 0)),
      key(1.8, oneArm(OA_DEAD, 0.549, -9, 7)),
      key(3.6, oneArm(OA_DEAD, 0.549, -7, -5)),
      key(5.2, oneArm(OA_DEAD, 0.549, -8, 0)),
    ],
    contacts: [{ limb: 'hL', from: 0, to: 5.2, at: OA_W }],
  },
  oneArmActiveHang(),
  {
    id: 'towel-hang',
    name: 'Towel hang',
    view: 40,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: TOWELS,
    ...hangSeq(TOWEL, [
      [0, T_DEAD, 0, { hold: 0.8 }],
      [1.8, T_ACTIVE, 0, { hold: 1.6 }],
      [4.4, T_DEAD, 0],
    ]),
  },
  bar(
    'mixed-grip-hang',
    'Mixed-grip hang',
    [
      [0, pose(DEAD, { prL: 85, prR: -85 }), 0, { hold: 0.8 }],
      [1.8, pose(ACTIVE, { prL: 85, prR: -85 }), 0, { hold: 1.6 }],
      [4.4, pose(DEAD, { prL: 85, prR: -85 }), 0],
    ],
    { view: 40 },
  ),
  {
    id: 'false-grip-hang',
    name: 'False-grip hang',
    view: 24,
    tilt: 4,
    frame: { min: [-0.36, 1.55, -0.16], max: [0.36, 2.44, 0.16] },
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'rings', h: RINGS_H, gap: 0.43 }],
    ...hangSeq(FALSE, [
      [0, FG_LOOSE, 0, { hold: 0.6 }],
      [1.6, pose(FG, sym({ sc: [-12, -10] }), { ch: [-3, 0, 0] }), -1, { hold: 2.2 }],
      [5.0, FG_LOOSE, 0],
    ]),
  },
  germanFeet(),
  archerRow(),
  oneArmRow(),
  bentOverRow(),
  bandRow(),
  fingertipPushup(),
  riceBucket(),
  benchShoulderStretch(),
  {
    id: 'prone-ytw-raise',
    name: 'Prone Y-T-W raises',
    view: 34,
    tilt: 24,
    frame: { min: [-0.62, 0, -0.3], max: [0.62, 0.3, 0.86] },
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, PR_Y, { hold: 0.2 }),
      key(0.8, PR_Y_UP, { hold: 0.5 }),
      key(1.9, PR_Y),
      key(2.6, PR_T, { hold: 0.2 }),
      key(3.4, PR_T_UP, { hold: 0.5 }),
      key(4.5, PR_T),
      key(4.95, PR_T_SPIN),
      key(5.6, PR_W, { hold: 0.2 }),
      key(6.4, PR_W_UP, { hold: 0.5 }),
      key(7.5, PR_W),
      key(8.05, PR_W_OPEN),
      key(8.7, PR_Y),
    ],
  },
  topHold(),
  pullRep('high-pull', 'Explosive high pull', { grip: OVERHAND, mid: PULL_MID, top: HIGH_TOP, up: 0.75, hold: 0.25, down: 2.3, pause: 0.5, view: 70, atTop: sym({ hd: 0.5 }) }),
  oneArmPull('one-arm-pullup', 'One-arm pull-up', false),
  oneArmPull('assisted-one-arm-pullup', 'Assisted one-arm pull-up', true),
  lockOff(),
  oneArmNegative(),
  unevenPull('archer-pullup', 'Archer pull-up', ARCHER.gx, ARCH_TOP_L, ARCH_MID_L, 0.543, 0.543),
  unevenPull('side-to-side-pullup', 'Side-to-side pull-up', 0.38, SIDE_TOP_L, SIDE_MID_L, 0.36, 0.46, true),
  archerNegative(),
  typewriter(),
  pullRep('pullup', 'Pull-up', { grip: OVERHAND, mid: PULL_MID, top: PULL_TOP }),
  pullRep('weighted-pullup', 'Weighted pull-up', {
    grip: OVERHAND,
    mid: PULL_MID,
    top: PULL_TOP,
    legs: WEIGHT_LEGS,
    up: 1.55,
    down: 2.1,
    props: [{ kind: 'bar', h: BAR }, { kind: 'weight', type: 'belt' }],
  }),
  pullRep('band-pullup', 'Band-assisted pull-up', { grip: OVERHAND, mid: PULL_MID, top: PULL_TOP, legs: BAND_KNEE, view: 50, props: [{ kind: 'bar', h: BAR }, KNEE_BAND] }),
  pullRep('towel-pullup', 'Towel pull-up', { grip: TOWEL_G, mid: TOWEL_MID, top: TOWEL_TOP, hold: 0.35, down: 2.1, view: 40, props: TOWELS }),
  pullRep('chinup', 'Chin-up', { grip: UNDERHAND, mid: CHIN_MID, top: CHIN_TOP, hold: 0.45, down: 2.1 }),
  pullRep('wide-pullup', 'Wide-grip pull-up', { grip: WIDE, mid: WIDE_MID, top: WIDE_TOP, view: 40 }),
  pullRep('fast-pullup', 'Fast pull-up', { grip: OVERHAND, mid: PULL_MID, top: PULL_TOP, up: 0.8, hold: 0.12, down: 2.5, pause: 0.45 }),
  pullRep('chest-to-bar', 'Chest-to-bar pull-up', { grip: OVERHAND, mid: PULL_MID, top: C2B_TOP, up: 1.5, hold: 0.45, down: 2.1, view: 70 }),
  negative('negative-pullup', 'Negative pull-up', OVERHAND, PULL_TOP, PULL_MID),
  negative('negative-chinup', 'Negative chin-up', UNDERHAND, CHIN_TOP, CHIN_MID),
  negative('chest-to-bar-negative', 'Chest-to-bar negative', OVERHAND, C2B_TOP, PULL_MID, { secs: 4.5, view: 70 }),
];

