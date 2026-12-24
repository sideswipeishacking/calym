/** Motions of single kick and wall steps: cheat gainer, webster, cody, hack flip, double backflip, wall spin, wall flip, palm flip. */
import { key, mirrorContacts, mirrorKeys, PALMS, pose, raised, STAND, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose, PropSpec, V3 } from '../types';
import { BALL, DIP, feetFlat, feetToes, FLIPS, LIFT, PUSH, RO_KEYS, STAND_STEP } from './flips.ts';
import { GROUND } from './ground.ts';

const flip = (id: string): Motion => FLIPS.find((m) => m.id === id)!;
const ground = (id: string): Motion => GROUND.find((m) => m.id === id)!;
type R4 = [number, number, number, number];
const D2R = Math.PI / 180;

/** a small lean (degrees, + = forward) written for a body whose heading and twist are h and tw */
const lean = (h: number, tw: number, deg: number): R4 => [h, deg * Math.cos(tw * D2R), deg * Math.sin(tw * D2R), tw];
/**
 * one turn about a fixed slanted axis, theta degrees of it done: a backward turn over the left shoulder.
 * beta tilts the axis: 0 = an upright spin to the left, 90 = a somersault; delta = which way back: 0 = straight
 * back, 45 = over the left shoulder, 90 = sideways to the left. `fwd` adds a small forward lean.
 */
const slant = (theta: number, beta: number, delta: number, fwd = 0): R4 => {
  const half = (theta * D2R) / 2;
  const psi = Math.atan2(Math.cos(beta * D2R) * Math.sin(half), Math.cos(half)) / D2R;
  const s = (-2 * Math.asin(Math.sin(beta * D2R) * Math.sin(half))) / D2R;
  const l = lean(psi - delta, psi + delta, fwd);
  return [l[0], s + l[1], l[2], l[3]];
};

/** everything from the landing key on (keys and pins) moved by h up and dz along the path: a softer, higher or farther landing */
function relanded(m: Motion, o: { id: string; name: string; land: number; h?: number; dz?: number; dx?: number; props?: PropSpec[] } & Partial<Motion>): Motion {
  const { dz = 0, dx = 0, h = 0, land, ...rest } = o;
  const r = raised(m, { ...rest, land, h });
  const move = (p: V3): V3 => [p[0] + dx, p[1], p[2] + dz];
  return {
    ...r,
    keys: r.keys.map((k) => (k.t >= land - 1e-6 && k.pos ? { ...k, pos: move(k.pos) } : k)),
    contacts: (r.contacts ?? []).map((c) => (c.from < land - 0.15 ? c : { ...c, ...(c.at ? { at: move(c.at) } : {}) })),
  };
}

export const STEPS_KICK: Motion[] = [];

// ---------------------------------------------------------------- planting hands and feet
// A key may say where a hand or foot stands (`on`); `planted` turns that into the joint angles of the key and into
// the pins that hold it, so posed and pinned limbs always agree. Plain math on the joint layout of rig.ts, done once
// at load; the result is ordinary keys and contacts.

type M3 = number[];
const mm = (a: M3, b: M3): M3 => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]));
const mv = (a: M3, v: V3): V3 => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];
const tr = (a: M3): M3 => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
const RX = (d: number): M3 => ((c, s) => [1, 0, 0, 0, c, -s, 0, s, c])(Math.cos(d * D2R), Math.sin(d * D2R));
const RY = (d: number): M3 => ((c, s) => [c, 0, s, 0, 1, 0, -s, 0, c])(Math.cos(d * D2R), Math.sin(d * D2R));
const RZ = (d: number): M3 => ((c, s) => [c, -s, 0, s, c, 0, 0, 0, 1])(Math.cos(d * D2R), Math.sin(d * D2R));
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => ((n) => [a[0] / n, a[1] / n, a[2] / n] as V3)(Math.hypot(...a) || 1);
/** [elevation, plane, rotation] of an arm or thigh as a matrix, and back */
const swingOf = (e: V3, side: number): M3 => mm(mm(RY(e[1] * side), RX(-e[0])), RY((-e[1] - e[2]) * side));
const swingFrom = (m: M3, side: number): V3 => {
  const d = mv(m, [0, -1, 0]);
  const e = Math.acos(Math.min(1, Math.max(-1, -d[1]))) / D2R;
  const p = Math.atan2(d[0] * side, d[2]) / D2R;
  const rest = mm(tr(mm(mm(RY(p * side), RX(-e)), RY(-p * side))), m);
  return [e, p, (-Math.atan2(rest[2], rest[0]) / D2R) * side];
};
const spineOf = (v: V3): M3 => mm(mm(RX(v[0]), RZ(-v[1])), RY(v[2]));

type Hand = 'hL' | 'hR';
type Foot = 'fL' | 'fR';
/**
 * where a limb is planted: a foot by its ankle (flat) or its ball (heel lifted by `pitch` degrees), a hand by its
 * wrist. yaw = the way toes or fingers point; `bend` = the way the knee or elbow points (else as posed);
 * `free` = pose only, no pin.
 */
interface Plant {
  ankle?: V3;
  ball?: V3;
  hand?: V3;
  pitch?: number;
  yaw?: number;
  turn?: number;
  face?: V3;
  bend?: V3;
  flat?: boolean;
  free?: boolean;
}
type PKey = Key & { on?: Partial<Record<Hand | Foot, Plant>> };

/** a two-bone chain from `root` to `goal`: the frame of the upper bone and the bend, the joint bulging toward `pole` */
function chain(root: V3, goal: V3, a: number, b: number, pole: V3, sign: 1 | -1): { R: M3; bend: number } {
  const v = add(goal, root, -1);
  const d = Math.min(Math.max(Math.hypot(...v), 0.05), a + b - 1e-4);
  const u = unit(v);
  const p = unit(add(pole, u, -dot(pole, u)));
  const x = (a * a - b * b + d * d) / (2 * d);
  const mid = add(add([0, 0, 0], u, x), p, Math.sqrt(Math.max(a * a - x * x, 0)));
  const Y = unit([-mid[0], -mid[1], -mid[2]]);
  // knees bulge along +z of the thigh, elbows along −z of the upper arm
  const Z = unit(add([p[0] * sign, p[1] * sign, p[2] * sign], Y, -dot([p[0] * sign, p[1] * sign, p[2] * sign], Y)));
  const X = cross(Y, Z);
  return { R: [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]], bend: Math.acos(Math.min(1, Math.max(-1, (d * d - a * a - b * b) / (2 * a * b)))) / D2R };
}

/** the angles of one limb that put it on its spot, for a body posed as P */
function plantLimb(P: Required<Pose>, limb: Hand | Foot, s: Plant): Pose {
  const S = limb[1] as 'L' | 'R';
  const side = S === 'L' ? 1 : -1;
  const Rh = mm(mm(mm(RY(P.rot[0]), RX(P.rot[1])), RZ(-P.rot[2])), RY(P.rot[3]));
  if (limb[0] === 'f') {
    const hip = add(P.pos, mv(Rh, [0.092 * side, -0.055, 0]));
    const pitch = s.pitch ?? 0;
    const F = mm(RY(s.yaw ?? 0), RX(pitch));
    const goal = s.ankle ?? add(s.ball!, mv(F, [0, -0.058, 0.148]), -1);
    const posed = mv(mm(Rh, swingOf(P[`hp${S}`], side)), [0, 0, 1]);
    const { R, bend } = chain(hip, goal, 0.43, 0.415, s.bend ?? add(mv(RY(s.yaw ?? 0), [0, 0, 1]), posed, 0.6), 1);
    const toe = mv(tr(mm(R, RX(bend))), mv(F, [0, 0, 1]));
    return { [`hp${S}`]: swingFrom(mm(tr(Rh), R), side), [`kn${S}`]: bend, [`an${S}`]: Math.atan2(toe[1], toe[2]) / D2R, [`to${S}`]: s.ball ? pitch : 0 };
  }
  const Rc = mm(mm(Rh, spineOf(P.sp)), spineOf(P.ch));
  const chest = add(add(P.pos, mv(Rh, [0, 0.12, 0])), mv(mm(Rh, spineOf(P.sp)), [0, 0.18, 0]));
  const [elev, prot] = P[`sc${S}`];
  const posed = P[`sh${S}`];
  /** the arm with its elbow bulging toward `pole` (default: the way it is posed) */
  const arm = (pole?: V3) => {
    let sh = posed;
    let got = { R: Rc, sh, bend: 0 };
    // the shoulder blade follows the arm, so settle in a few rounds
    for (let i = 0; i < 4; i++) {
      const fe = ((sh[0] % 360) + 360) % 360;
      const Rs = mm(Rc, mm(RZ((elev + Math.max(0, (fe > 180 ? 360 - fe : fe) - 70) * 0.13) * side), RY(-prot * side)));
      const root = add(add(chest, mv(Rc, [0.035 * side, 0.15, -0.01])), mv(Rs, [0.15 * side, 0.01, 0.005]));
      const { R, bend } = chain(root, s.hand!, 0.29, 0.255, pole ?? mv(mm(Rs, swingOf(posed, side)), [0, 0, -1]), -1);
      sh = swingFrom(mm(tr(Rs), R), side);
      got = { R, sh, bend };
    }
    return got;
  };
  const write = (sh: V3, el: number, more: Pose = {}): Pose => ({ [`sh${S}`]: sh, [`el${S}`]: el, ...more });
  if ((s.yaw === undefined && !s.face) || s.bend) {
    const { sh, bend } = arm(s.bend);
    return write(sh, bend);
  }
  // palm flat with the fingers near yaw: swing the elbow to where shoulder, forearm and wrist are all comfortable,
  // staying near the way the arm is posed
  const out = (x: number, lo: number, hi: number) => Math.max(lo - x, x - hi, 0);
  let best: Pose = {};
  let least = Infinity;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const { R, sh, bend } = arm([Math.sin(a), 0.2, Math.cos(a)]);
    for (let dy = s.face ? 0 : -50; dy <= (s.face ? 0 : 50); dy += 10) {
      // on the floor the fingers point along yaw; on a wall in front they point up it, turned outward by `turn`
      const y = ((s.face ? (s.turn ?? 0) * side : s.yaw!) + dy) * D2R;
      const ey: V3 = s.face ? [-Math.sin(y), -Math.cos(y), 0] : [-Math.sin(y), 0, -Math.cos(y)];
      const ex: V3 = s.face ? [0, 0, -side] : [0, side, 0];
      const ez = cross(ex, ey);
      const M = mm(tr(mm(R, RX(-bend))), [ex[0], ey[0], ez[0], ex[1], ey[1], ez[1], ex[2], ey[2], ez[2]]);
      const b = Math.asin(Math.min(1, Math.max(-1, M[3]))) / D2R;
      const turn = Math.atan2(-M[6], M[0]) / D2R;
      const c = Math.atan2(-M[5], M[4]) / D2R;
      for (const flip of [0, 180]) {
        const wrap = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
        const pr = wrap(-(turn + flip) * side);
        const wr: [number, number] = [wrap((flip ? 180 - b : b) * side), wrap(-(c + flip))];
        const was = swingOf(posed, side);
        const now = swingOf(sh, side);
        const far = Math.acos(Math.min(1, Math.max(-1, (mm(tr(was), now)[0] + mm(tr(was), now)[4] + mm(tr(was), now)[8] - 1) / 2))) / D2R;
        const cost =
          (out(pr, -70, 90) / 10) ** 2 + (out(wr[0], 0, 92) / 8) ** 2 + (out(wr[1], -26, 26) / 8) ** 2 + (out(sh[2], -80, 50) / 15) ** 2 + (far / 50) ** 2 + (dy / 60) ** 2 + ((pr - P[`pr${S}`]) / 120) ** 2;
        if (cost < least) {
          least = cost;
          best = write(sh, bend, { [`pr${S}`]: pr, [`wr${S}`]: [Math.min(96, wr[0]), Math.min(30, Math.max(-30, wr[1]))] });
        }
      }
    }
  }
  return best;
}

/** the same arm or thigh angles written the way that is nearest `was`, so the way between two keys is the short one */
const nearest = (v: V3, was: V3): V3 => {
  let best = v;
  let least = Infinity;
  const turn = (x: number, to: number) => x + 360 * Math.round((to - x) / 360);
  for (const [e, p] of [[v[0], v[1]], [-v[0], v[1] + 180]]) {
    const c: V3 = [turn(e, was[0]), turn(p, was[1]), turn(v[2], was[2])];
    const cost = Math.abs(c[0] - was[0]) + Math.abs(c[1] - was[1]) * Math.max(0.2, Math.abs(Math.sin(was[0] * D2R)), Math.abs(Math.sin(e * D2R))) + Math.abs(c[2] - was[2]) * 0.5;
    if (cost < least) [best, least] = [c, cost];
  }
  return best;
};
const same = (a?: V3, b?: V3) => a === b || (!!a && !!b && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-6);
/** resolve `on` into angles and pins; `release` = how long before the last push (a take-off, or a heel lifted 50 or more) the foot lets go */
function planted(keys: PKey[], more: Contact[] = [], release = 0.035): { keys: Key[]; contacts: Contact[] } {
  let acc = pose(STAND) as Required<Pose>;
  const out: Key[] = [];
  const pins: Contact[] = [];
  const last: Partial<Record<Hand | Foot, { s: Plant; pin: Contact; i: number }>> = {};
  keys.forEach(({ on, ...k }, i) => {
    let q: Key = { ...k };
    let full = { ...acc, ...q } as Required<Pose>;
    for (const [l, s] of Object.entries(on ?? {}) as [Hand | Foot, Plant][]) {
      const got = plantLimb(full, l, s);
      const S = l[1];
      // toes and wrist as written win over the default
      q = { ...got, ...q, ...(l[0] === 'f' ? { [`hp${S}`]: got[`hp${S}` as 'hpL'], [`kn${S}`]: got[`kn${S}` as 'knL'], [`an${S}`]: got[`an${S}` as 'anL'], [`to${S}`]: got[`to${S}` as 'toL'] } : got) } as Key;
      full = { ...full, ...q } as Required<Pose>;
      if (s.free) continue;
      const end = k.t + (k.hold ?? 0) - (k.air || (s.pitch ?? 0) >= 50 ? release : 0);
      const p = last[l];
      // the next key on nearly the same spot is the same step (flat, then up on the ball); farther away it is a new one
      const spot = s.ankle ?? s.ball ?? s.hand!;
      const was = p && (p.s.ankle ?? p.s.ball ?? p.s.hand!);
      const run = p && p.i === i - 1 && Math.hypot(spot[0] - was![0], spot[2] - was![2]) < 0.17;
      if (run && same(p.s.ankle, s.ankle) && same(p.s.ball, s.ball) && same(p.s.hand, s.hand) && (s.hand || p.s.yaw === s.yaw)) {
        p.pin.to = end;
        p.i = i;
        continue;
      }
      const pin: Contact = {
        limb: l,
        from: run ? p.pin.to : k.t,
        to: end,
        at: spot,
        ...(s.ball ? { on: 'toes' as const } : { flat: s.flat ?? !(s.hand && s.yaw !== undefined), ...((s.ankle || s.flat) && s.yaw !== undefined && !s.face ? { yaw: s.yaw } : {}) }),
        ...(s.face ? { face: s.face } : {}),
        ...(s.turn !== undefined ? { turn: s.turn } : {}),
      };
      pins.push(pin);
      last[l] = { s, pin, i };
    }
    // solved limbs, and the keys after them, take the short way round
    for (const l of ['hL', 'hR', 'fL', 'fR'] as const) {
      const ch = `${l[0] === 'h' ? 'sh' : 'hp'}${l[1]}` as 'shL' | 'hpL';
      if (i > 0 && q[ch] && keys.slice(0, i + 1).some((e) => e.on?.[l])) q[ch] = nearest(q[ch], acc[ch]);
    }
    acc = { ...acc, ...q } as Required<Pose>;
    out.push(q);
  });
  return { keys: out, contacts: [...pins, ...more] };
}
/** a foot flat on the floor (or on something h high), toes pointing along yaw */
const flatAt = (x: number, z: number, yaw = 0, h = 0): Plant => ({ ankle: [x, 0.08 + h, z], yaw });
/** the ball of that same foot, its heel lifted by pitch */
const ballAt = (x: number, z: number, pitch: number, yaw = 0, h = 0): Plant => ({ ball: [x + 0.148 * Math.sin(yaw * D2R), 0.022 + h, z + 0.148 * Math.cos(yaw * D2R)], pitch, yaw });
/** a key that may plant hands and feet */
const at = (t: number, ...parts: (Pose & Partial<Omit<PKey, 't'>>)[]): PKey => Object.assign({}, ...parts, { t });
/** a motion done on something h high all the way (a gym mat under the whole path) */
const onTop = (m: Motion, h: number): Motion => raised(m, { id: m.id, name: m.name, land: -1, h });
/** the whole motion moved along the floor (props stay) */
const moved = (m: Motion, dx: number, dz: number): Motion => ({
  ...m,
  keys: m.keys.map((k) => (k.pos ? { ...k, pos: [k.pos[0] + dx, k.pos[1], k.pos[2] + dz] as V3 } : k)),
  contacts: m.contacts!.map((c) => (c.at ? { ...c, at: [c.at[0] + dx, c.at[1], c.at[2] + dz] as V3 } : c)),
});
/** two flat feet at (x, z), w to each side, on something h high */
const landAt = (x: number, z: number, w = 0.12, h = 0) => ({ fL: flatAt(x + w, z, 0, h), fR: flatAt(x - w, z, 0, h) });

// ---------------------------------------------------------------- cheat gainer lead-ups
/**
 * The walk into the cheat gainer: a step onto the right (kicking) leg with the arms reaching ahead, then the left
 * (take-off) leg swings through to plant ahead.
 */
const gainerIn = (z = 0): PKey[] => [
  at(0, STAND_STEP, { pos: [0, 0.98, z - 0.75], hold: 0.25, on: { fL: flatAt(0.12, z - 0.75), fR: flatAt(-0.12, z - 0.75) } }),
  // the right heel lands ahead, the left heel peels up
  at(0.46, STAND, { pos: [-0.01, 0.94, z - 0.52], rot: [0, 4, 0, 0], shL: [84, 0, 0], shR: [84, 0, 0], elL: 8, elR: 8, on: { fR: flatAt(-0.11, z - 0.4), fL: ballAt(0.12, z - 0.75, 48) } }),
  // over the right leg, the left leg swinging through
  at(0.64, STAND, { pos: [-0.01, 0.955, z - 0.3], rot: [0, 4, 0, 0], hpL: [26, 0, -14], knL: 50, anL: 8, toL: 0, shL: [24, 0, 0], shR: [24, 0, 0], elL: 10, elR: 10, on: { fR: flatAt(-0.11, z - 0.4) } }),
];
/** which way the twirls lean as they start to turn: back and to the left of the turning body */
const SPIN_D = -25;
/** the twirl: the same kick and turn, the axis tilted by beta (8 = an upright spin, 34 = half way to a flip) */
const gainerTwirl = (id: string, name: string, beta: number, air: number, flight: number, kick: number, o: Partial<Motion>): Motion => {
  const T = 1.04;
  const f = (u: number) => T + u * flight;
  const up = beta > 20;
  const spin = (a: number, l = 0) => slant(a, beta, SPIN_D, l);
  return {
    id,
    name,
    view: 320,
    tilt: 8,
    speed: 0.48,
    still: 7,
    ...o,
    ...planted([
      ...gainerIn(),
      // the left foot plants turned out about 45 degrees, chest and hips turning over it, arms low behind
      at(0.8, STAND, { pos: [0.01, 0.925, -0.12], rot: spin(14, 6), shL: [-40, 0, 0], shR: [-40, 0, 0], elL: 12, elR: 12, on: { fL: flatAt(0.08, 0, 45), fR: ballAt(-0.11, -0.4, 44) } }),
      // loaded: the right leg swings through, the arms start up
      at(0.92, STAND, { pos: [0.05, 0.89, -0.02], rot: spin(34, 4), hpR: [36, 0, 0], knR: 84, anR: -10, toR: 0, shL: [30, 0, 0], shR: [36, 0, 0], elL: 14, elR: 14, on: { fL: flatAt(0.08, 0, 45) } }),
      // off the toes of the left foot: right leg and both arms swing up over the left shoulder
      at(T, STAND, { pos: up ? [0.12, 0.98, 0.06] : [0.12, 1.03, 0.07], rot: spin(up ? 60 : 74), hpR: [kick, -8, 0], knR: 20, anR: -28, shL: [146, 14, 0], shR: [150, -10, 0], elL: 14, elR: 10, ch: [-4, up ? 6 : 2, 6], nk: [-2, up ? 6 : 0, 14], air, on: { fL: ballAt(0.08, 0, 60, 60) } }),
      at(f(0.3), { rot: spin(150), hpR: [kick + 8, -10, 0], knR: 26, hpL: [16, 0, 0], knL: 40, anL: -34, toL: 0, shL: [150, 20, 0], shR: [152, -6, 0], elL: 24, elR: 20, sp: [2, 0, 0], ch: [0, up ? 6 : 0, 4], nk: [0, up ? 8 : 0, 18] }),
      at(f(0.6), { rot: spin(236), hpR: [kick - 26, -4, 0], knR: 40, hpL: [30, 0, 0], knL: 64, shL: [116, 30, 0], shR: [116, 10, 0], elL: 34, elR: 30, sp: [4, 0, 0], ch: [2, 0, 0], nk: [0, 0, 14] }),
      at(f(0.82), { rot: spin(296), hpR: [34, 0, 0], knR: 30, anR: -14, hpL: [40, 0, 0], knL: 72, shL: [92, 40, 0], shR: [92, 34, 0], elL: 24, elR: 24, nk: [0, 0, 8] }),
      // the kicking foot touches down first
      at(f(1), STAND, { pos: [0, 0.92, -0.12], rot: spin(334, 2), hpL: [54, 0, 0], knL: 92, anL: 4, shL: [84, 46, 0], shR: [84, 46, 0], elL: 18, elR: 18, sp: [2, 0, 0], land: true, on: { fR: flatAt(-0.12, -0.16) } }),
      // the other follows, facing the way it started
      at(f(1) + 0.12, STAND, { pos: [0, 0.86, -0.18], rot: spin(352, 8), shL: [76, 40, 0], shR: [76, 40, 0], elL: 18, elR: 18, sp: [4, 0, 0], nk: [-4, 0, 0], on: { fR: flatAt(-0.12, -0.16), fL: flatAt(0.12, -0.18) } }),
      at(f(1) + 0.36, STAND, sym({ sh: [60, 34, 0], el: 18 }), { pos: [0, 0.81, -0.22], rot: spin(360, 12), sp: [6, 0, 0], nk: [-6, 0, 0], on: { fR: flatAt(-0.12, -0.16), fL: flatAt(0.12, -0.18) } }),
      at(f(1) + 0.95, STAND, { pos: [0, 0.98, -0.17], rot: spin(360), hold: 0.3, on: { fR: flatAt(-0.12, -0.16), fL: flatAt(0.12, -0.18) } }),
    ]),
  };
};
STEPS_KICK.push(
  // step in, plant the take-off foot turned out, swing the kicking leg and arms up and spin once around, upright
  gainerTwirl('gainer-twirl', 'Step-in kick with an upright turn', 8, 0.2, 0.46, 86, {}),
  // the same entry with the kick and arms thrown over the take-off shoulder: the body tilts about 65 degrees on the way
  gainerTwirl('gainer-tilted-kick', 'Tilted kick over the opposite shoulder', 33, 0.26, 0.52, 122, {}),
);

/** a soft landing for flips that go backward: its front edge at `edge` */
const backMat = (edge: number, h: number, d = 1.8, w = 1.5): PropSpec => ({ kind: 'mat', z: edge - d / 2, d, w, h });

STEPS_KICK.push(
  // the finished cheat gainer, travelling back a little onto a crash mat
  relanded(flip('cheat-gainer'), { id: 'gainer-crash-mat', name: 'Cheat gainer onto a crash mat', land: 1.42, h: 0.25, dz: -0.46, props: [backMat(-0.42, 0.25)] }),
);

/** the mattress behind the back for the hand-down version: front edge just behind the starting heels */
const BED_H = 0.2;
const HAND_DOWN: V3 = [0.3, BED_H + 0.03, -0.4];
/** the supporting arm of the macaco (key i), on the left: planted behind with the fingers turned in, then passed over */
const MAC = mirrorKeys(ground('macaco').keys);
const macArm = (i: number): Pose => ({ shL: MAC[i].shL, elL: MAC[i].elL, prL: MAC[i].prL, wrL: MAC[i].wrL, hdL: 0 });
STEPS_KICK.push({
  // two small steps, then sit back onto the take-off side's hand on the mattress behind, kick the right leg over
  // and turn over the hand, right foot down first
  id: 'gainer-hand-down',
  name: 'Hand-down cheat gainer onto a mattress',
  view: 70,
  tilt: 8,
  speed: 0.48,
  still: 5,
  props: [backMat(-0.16, BED_H, 1.8, 1.4)],
  ...planted([
    at(0, STAND_STEP, { pos: [0, 0.98, 0], hold: 0.25, on: { fL: flatAt(0.12, 0), fR: flatAt(-0.12, 0) } }),
    // small step onto the kicking leg, arms reaching ahead
    at(0.42, STAND, { pos: [-0.02, 0.95, 0.09], rot: [0, 4, 0, 0], shL: [84, 0, 0], shR: [84, 0, 0], elL: 8, elR: 8, on: { fR: flatAt(-0.1, 0.18), fL: ballAt(0.12, 0, 40) } }),
    // the take-off foot plants turned out, the hips start to sit back, arms swinging back
    at(0.7, STAND, { pos: [0.04, 0.84, 0.08], rot: [6, 0, 4, 6], sp: [4, 0, 0], shL: [-30, 20, 0], shR: [-20, 0, 0], elL: 10, elR: 16, nk: [0, 4, 12], on: { fL: flatAt(0.14, 0.2, 35), fR: ballAt(-0.1, 0.18, 30) } }),
    // low, leaning back over the left hip: the hand sets on the mattress, the head turns to it
    at(0.96, PALMS, macArm(1), { pos: [0.08, 0.56, -0.04], rot: [0, -46, 22, 28], sp: [0, 8, 0], ch: [-4, 6, 0], nk: [-6, 6, 24], hpR: [92, 0, 0], knR: 96, anR: -10, toR: 0, shR: [96, 10, 0], elR: 24, hdR: 0.2, on: { fL: ballAt(0.14, 0.2, 12, 35) } }),
    // the right leg kicks up and over, the left leg pushes the hips up over the hand, the free arm swings over the head
    at(1.14, PALMS, macArm(2), { pos: [0.12, 0.9, -0.2], rot: [0, -98, 16, 24], sp: [-18, 6, 0], ch: [-18, 4, 0], nk: [-20, 6, 16], hpR: [64, 0, 0], knR: 14, anR: -34, shR: [150, 90, 0], elR: 20, on: { fL: ballAt(0.14, 0.2, 58, 35) } }),
    // over the top, legs split
    at(1.34, PALMS, macArm(3), { pos: [0.14, 1.16, -0.52], rot: [0, -180, 0, 10], sp: [-10, 0, 0], ch: [-12, 0, 0], nk: [-20, 4, 8], hpR: [74, 10, 0], knR: 24, anR: -32, hpL: [14, 10, 0], knL: 62, anL: -34, toL: 0, shR: [70, 80, 0], elR: 60, }),
    // the kicking foot reaches the mattress first
    at(1.54, PALMS, macArm(4), { pos: [0.1, 0.9, -0.84], rot: [0, -262, 0, 0], sp: [2, 0, 0], ch: [2, 0, 0], nk: [-14, 0, 0], hpL: [112, 6, 0], knL: 118, anL: 0, shR: [64, 50, 0], elR: 50, on: { fR: flatAt(-0.06, -0.98, 0, BED_H) } }),
    // the other foot follows, the hand has left, the chest comes up
    at(1.74, STAND, { pos: [0.08, 0.84, -1.06], rot: [0, -318, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], nk: [-10, 0, 0], shL: [76, 24, 0], shR: [70, 24, 0], elL: 40, elR: 40, on: { fR: flatAt(-0.06, -0.98, 0, BED_H), fL: flatAt(0.2, -1.0, 0, BED_H) } }),
    at(2.5, STAND, { pos: [0.07, 1.17, -0.99], rot: [0, -360, 0, 0], hold: 0.3, on: { fR: flatAt(-0.06, -0.98, 0, BED_H), fL: flatAt(0.2, -1.0, 0, BED_H) } }),
  ], [{ limb: 'hL', from: 0.96, to: 1.48, at: HAND_DOWN, flat: false }]),
});

// ---------------------------------------------------------------- webster lead-ups
const WEB_FEET = { fL: flatAt(0.1, 0), fR: flatAt(-0.12, 0) };
STEPS_KICK.push({
  // on the spot: hop off the left foot while the right leg kicks up behind and the arms swing down and back
  id: 'webster-hop',
  name: 'One-foot jump with a back kick',
  view: 80,
  tilt: 6,
  loop: 'cycle',
  speed: 0.55,
  still: 4,
  ...planted([
    at(0, STAND_STEP, { hold: 0.2, on: WEB_FEET }),
    // weight onto the left leg, the right leg floats forward, arms rise in front
    at(0.46, STAND, { pos: [0.05, 0.95, 0], rot: [0, 0, 0, 0], hpR: [28, 0, 0], knR: 62, anR: 10, shL: [112, 0, 0], shR: [112, 0, 0], elL: 10, elR: 10, on: { fL: flatAt(0.1, 0) } }),
    // load, chest a little forward
    at(0.66, STAND, { pos: [0.05, 0.86, 0], rot: [0, 16, 0, 0], sp: [4, 0, 0], hpR: [2, 0, 0], knR: 72, anR: 0, shL: [96, 0, 0], shR: [96, 0, 0], elL: 10, elR: 10, on: { fL: flatAt(0.1, 0) } }),
    // off the toes: the right leg whips up behind, the arms swing down past the hips
    at(0.8, STAND, { pos: [0.05, 1.0, 0.02], rot: [0, 26, 0, 0], sp: [4, 0, 0], nk: [-8, 0, 0], hpR: [-46, 0, 0], knR: 26, anR: -34, shL: [10, 0, 0], shR: [10, 0, 0], elL: 6, elR: 6, air: 0.17, on: { fL: ballAt(0.1, 0, 52) } }),
    at(0.98, { rot: [0, 38, 0, 0], sp: [2, 0, 0], ch: [-4, 0, 0], nk: [-14, 0, 0], hpR: [-66, 0, 0], knR: 14, anR: -38, hpL: [22, 0, 0], knL: 18, anL: -34, toL: 0, shL: [-44, 0, 0], shR: [-44, 0, 0], elL: 4, elR: 4 }),
    at(1.2, STAND, { pos: [0.05, 0.96, 0], rot: [0, 20, 0, 0], sp: [2, 0, 0], nk: [-8, 0, 0], hpR: [-24, 0, 0], knR: 44, anR: -24, shL: [-10, 0, 0], shR: [-10, 0, 0], elL: 10, elR: 10, land: true, on: { fL: ballAt(0.1, 0, 14) } }),
    at(1.38, STAND, { pos: [0.04, 0.86, -0.02], rot: [0, 14, 0, 0], sp: [4, 0, 0], nk: [-6, 0, 0], shL: [20, 10, 0], shR: [20, 10, 0], elL: 14, elR: 14, hpR: [20, 0, 0], knR: 84, anR: 10, on: { fL: flatAt(0.1, 0) } }),
    // the right foot comes back down beside it
    at(1.64, STAND, { pos: [0.02, 0.925, -0.01], rot: [0, 6, 0, 0], sp: [2, 0, 0], shL: [14, 40, 0], shR: [14, 40, 0], elL: 12, elR: 12, on: { fL: flatAt(0.1, 0), fR: ballAt(-0.12, 0, 26) } }),
    at(2.05, STAND_STEP, { on: WEB_FEET }),
  ]),
});

/** the step into the webster take-off: the left foot plants at z, load, then the drive (0.8 s) with the right leg swinging up behind */
const websterIn = (z: number): PKey[] => [
  at(0, STAND_STEP, { pos: [0, 0.98, z - 0.35], hold: 0.25, on: { fL: flatAt(0.12, z - 0.35), fR: flatAt(-0.12, z - 0.35) } }),
  at(0.48, STAND, { pos: [0.01, 0.94, z - 0.12], rot: [0, 4, 0, 0], shL: [110, 0, 0], shR: [110, 0, 0], elL: 10, elR: 10, on: { fL: flatAt(0.1, z), fR: ballAt(-0.12, z - 0.35, 48) } }),
  at(0.64, STAND, { pos: [0, 0.88, z + 0.08], rot: [0, 22, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [4, 0, 0], hpR: [-28, 0, 0], knR: 40, anR: -30, toR: 0, shL: [168, 0, 0], shR: [168, 0, 0], elL: 4, elR: 4, on: { fL: flatAt(0.1, z) } }),
];
const FR = ground('forward-roll').keys;
/** the forward roll's keys from the shoulder blades on, moved onto a mattress h high */
const ROLL_DZ = 0.42;
const rollOut = (t0: number, h: number): PKey[] => FR.slice(5).map((k) => ({ ...k, t: k.t - FR[5].t + t0, pos: [k.pos![0], k.pos![1] - 0.05 + h, k.pos![2] + ROLL_DZ] as V3 }));
STEPS_KICK.push({
  // the webster take-off, then hands and shoulders onto a mattress, a forward roll and up into a squat
  id: 'webster-roll',
  name: 'Webster roll',
  view: 90,
  tilt: 6,
  speed: 0.48,
  still: 5,
  props: [{ kind: 'mat', z: 1.28, w: 1.4, d: 2.0, h: 0.2 }],
  ...(() => {
    const roll = rollOut(1.2, 0.2);
    const end = roll[roll.length - 1];
    const hand = (x: number): Plant => ({ hand: [x, 0.23, 0.72] });
    const p = planted(
      [
        ...websterIn(-0.1),
        // off the toes of the left foot, the right leg whipping up behind, the head going down
        at(0.82, STAND, { pos: [0, 0.99, 0.2], rot: [0, 50, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], nk: [12, 0, 0], hpR: [-60, 0, 0], knR: 12, anR: -32, shL: [128, 6, 0], shR: [128, 6, 0], elL: 16, elR: 16, air: 0.12, on: { fL: ballAt(0.1, -0.1, 62) } }),
        // over the edge: legs still split, hands reaching for the mattress
        at(0.96, PALMS, { rot: [0, 100, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], nk: [28, 0, 0], hpR: [-10, 4, 0], knR: 20, anR: -34, hpL: [70, 4, 0], knL: 56, anL: -30, toL: 0, shL: [118, 0, 0], shR: [118, 0, 0], elL: 30, elR: 30, wrL: [60, 10], wrR: [60, 10] }),
        // the arms take the weight and bend, the chin tucked, legs folding in
        at(1.08, PALMS, sym({ hp: [96, 5, -4], kn: 104, an: -28, sh: [118, -8, -4], el: 96, wr: [60, 20], pr: 70 }), { pos: [0, 0.86, 0.82], rot: [0, 156, 0, 0], sp: [26, 0, 0], ch: [24, 0, 0], nk: [42, 0, 0], land: true, on: { hL: hand(0.2), hR: hand(-0.2) } }),
        ...roll,
      ],
      [
        { limb: 'trunk', from: 1.22, to: 1.74, y: 'surface' },
        { limb: ['fL', 'fR'], from: roll[4].t, to: end.t + (end.hold ?? 0), y: 'surface', flat: true },
      ],
    );
    for (const c of p.contacts) if (c.limb === 'hL' || c.limb === 'hR') Object.assign(c, { to: 1.14, flat: false });
    return p;
  })(),
});

/** a motion whose pushing foot lets go a little sooner */
const letGo = (m: Motion, limb: 'fL' | 'fR', before: number, dt: number): Motion => ({ ...m, contacts: m.contacts!.map((c) => (c.limb === limb && c.to <= before && c.to > before - 0.1 && c.on === 'toes' ? { ...c, to: c.to - dt } : c)) });
STEPS_KICK.push(
  // take-off in front of a sloped mat, over its peak, tuck and land on the mattress behind it
  relanded(letGo(flip('webster'), 'fL', 0.84, 0.01), {
    id: 'webster-ramp',
    name: 'Webster over a ramp onto a mattress',
    land: 1.52,
    h: 0.3,
    dz: 0.42,
    props: [
      { kind: 'wedge', z: 0.04, w: 1.3, d: 0.62, h: 0.36, high: '+z' },
      { kind: 'mat', z: 1.3, w: 1.5, d: 1.9, h: 0.3 },
    ],
  }),
);

const HS = ground('front-handspring').keys;
/** the front handspring's keys (landing half) moved along the path */
const hsOut = (from: number, dt: number, dz: number, dy = 0): PKey[] => HS.slice(from).map((k) => ({ ...k, t: k.t + dt, pos: [k.pos![0], k.pos![1] + dy, k.pos![2] + dz] as V3 }));
/** the supporting arm of the front handspring at key i, for one side */
const hsArm = (i: number, s: 'L' | 'R'): Pose => ({ [`sh${s}`]: HS[i][`sh${s}`], [`el${s}`]: HS[i][`el${s}`], [`pr${s}`]: HS[i][`pr${s}`], [`wr${s}`]: HS[i][`wr${s}`], [`hd${s}`]: 0 }) as Pose;
const OVER_L: V3 = [0.1, 0.03, 0.22];
const OVER_R: V3 = [-0.32, 0.04, 0.08];
STEPS_KICK.push(onTop({
  // over the hand: the right hand (kicking side) goes down beside the left foot first, the left hand reaches over the
  // head and down ahead, the right leg kicks up and the body goes over the left hand while the right one waits
  id: 'webster-over-hand',
  name: 'Over-the-hand Webster',
  view: 72,
  tilt: 8,
  speed: 0.48,
  still: 6,
  props: [{ kind: 'mat', z: 0.35, w: 1.4, d: 2.6, h: 0.05 }],
  ...planted(
    [
      ...websterIn(-0.56).slice(0, 2),
      // fold over the bent left leg: the right hand down beside the foot, the left arm still up beside the ear
      at(0.72, PALMS, { pos: [0, 0.84, -0.42], rot: [0, 62, 0, 0], sp: [20, 0, 6], ch: [16, 0, 10], nk: [-10, 0, 0], hpR: [-24, 0, 0], knR: 24, anR: -30, toR: 0, shL: [168, 20, 0], elL: 6, shR: [92, 34, 10], elR: 24, wrR: [60, 0], on: { fL: flatAt(0.1, -0.56) } }),
      // the right hand is down, the left hand on its way over the top, the right leg swinging up
      at(0.9, PALMS, { pos: [-0.02, 0.84, -0.27], rot: [0, 108, 0, 0], sp: [18, 0, 2], ch: [16, 0, 2], nk: [-14, 0, 0], hpR: [-46, 0, 0], knR: 8, anR: -38, shL: [148, 36, -6], elL: 74, prL: 40, wrL: [56, -20], shR: [104, 48, 20], elR: 40, wrR: [70, 0], on: { fL: ballAt(0.1, -0.56, 24), hR: { hand: OVER_R, free: true } } }),
      // the left hand lands ahead, the left leg pushes off
      at(1.04, PALMS, hsArm(4, 'L'), { pos: [-0.02, 0.93, -0.15], rot: [0, 142, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-16, 0, 0], hpR: [-52, 0, 0], knR: 0, anR: -40, shR: [120, 52, 0], elR: 66, wrR: [70, 0], on: { fL: ballAt(0.1, -0.56, 64), hR: { hand: OVER_R, free: true } } }),
      // over the left hand, the legs split, the right hand still beside it ready to catch
      at(1.2, PALMS, hsArm(5, 'L'), { pos: [-0.02, 1.06, 0.14], rot: [0, 180, 0, 0], sp: [-4, 0, 0], ch: [-4, 0, 0], nk: [-14, 0, 0], hpL: [57, 0, 0], knL: 14, anL: -35, toL: 0, hpR: [-18, 0, 0], knR: 0, anR: -40, shR: [130, 60, 0], elR: 72, wrR: [84, 0] }),
      at(1.32, PALMS, hsArm(6, 'L'), hsArm(6, 'R'), { pos: [0, 1.08, 0.4], rot: [0, 214, 0, 0], sp: [-10, 0, 0], ch: [-10, 0, 0], nk: [-12, 0, 0], hpL: [14, 4, 0], knL: 10, hpR: [-1, 4, 0], knR: 0, anL: -38, anR: -38 }),
      ...hsOut(7, 0.1, -0.9),
    ],
    [
      { limb: 'hR', from: 0.9, to: 1.14, at: OVER_R, flat: false },
      { limb: 'hL', from: 1.02, to: 1.26, at: OVER_L, flat: false },
      ...(['fL', 'fR'] as const).flatMap((l): Contact[] => {
        const x = l === 'fL' ? 0.09 : -0.09;
        return [
          { limb: l, from: 1.56, to: 1.64, at: [x * 1.04, 0.022, 1.248], on: 'toes', y: 'floor' },
          { limb: l, from: 1.64, to: 2.5, at: [x, 0.08, 1.1], y: 'floor', flat: true },
        ];
      }),
    ],
  ),
}, 0.05));
/** where the light hand taps the mat */
const TAP: V3 = [0.12, 0.03, 0.19];
STEPS_KICK.push(onTop({
  // the light hand: a one-arm front handspring on the take-off side; the hand only taps as the hips pop over it, then
  // a tuck in the air and a landing on both feet
  id: 'webster-light-hand',
  name: 'Light-hand Webster with a hip pop',
  view: 80,
  tilt: 8,
  speed: 0.45,
  still: 7,
  props: [{ kind: 'mat', z: 0.3, w: 1.4, d: 2.6, h: 0.05 }],
  ...planted(
    [
      ...websterIn(-0.56),
      // off the left foot, the right leg swinging up, the left arm reaching for the mat, the right arm out of the way
      at(0.82, STAND, { pos: [0, 0.95, -0.24], rot: [0, 60, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], nk: [4, 0, 0], hpR: [-60, 0, 0], knR: 14, anR: -34, shL: [130, 10, 0], elL: 10, shR: [70, 20, 0], elR: 40, on: { fL: ballAt(0.1, -0.56, 60) } }),
      // the hand meets the mat, the hips already popping over it
      at(0.98, PALMS, hsArm(4, 'L'), { pos: [-0.02, 0.96, -0.08], rot: [0, 140, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-8, 0, 0], hpR: [-26, 0, 0], knR: 30, anR: -36, hpL: [84, 4, 0], knL: 50, anL: -30, toL: 0, shR: [66, 40, 0], elR: 80, on: { hL: { hand: TAP, free: true } } }),
      // sprung off it: the hips fly on up
      at(1.08, PALMS, hsArm(5, 'L'), { pos: [-0.02, 1.02, 0.12], rot: [0, 172, 0, 0], sp: [4, 0, 0], ch: [2, 0, 0], nk: [0, 0, 0], hpR: [50, 4, 0], knR: 74, anR: -34, hpL: [84, 4, 0], knL: 90, anL: -30, shR: [60, 24, 0], elR: 80, air: 0.2, on: { hL: { hand: TAP, free: true } } }),
      at(1.23, BALL, { rot: [0, 256, 0, 0], shL: [112, 36, -20], elL: 50, prL: 40, wrL: [30, 0], hpL: [116, 2, 0], hpR: [116, 2, 0], knL: 124, knR: 124, nk: [4, 0, 0] }),
      at(1.38, sym({ hp: [84, 4, 0], kn: 88, an: -12, sh: [84, 10, 0], el: 20, hd: 0.3, pr: 0, wr: [0, 0] }), { rot: [0, 332, 0, 0], sp: [12, 0, 0], ch: [6, 0, 0], nk: [-14, 0, 0] }),
      at(1.54, sym({ sh: [88, 8, 0], el: 14 }), { pos: [0, 0.8, 0.86], rot: [0, 388, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-24, 0, 0], land: true, on: { fL: flatAt(0.17, 0.86, 8), fR: flatAt(-0.17, 0.86, -8) } }),
      at(1.78, sym({ sh: [86, 8, 0], el: 10 }), { pos: [0, 0.54, 0.76], rot: [0, 389, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-24, 0, 0], on: { fL: flatAt(0.17, 0.86, 8), fR: flatAt(-0.17, 0.86, -8) } }),
      at(2.5, STAND, { pos: [0, 0.97, 0.86], rot: [0, 360, 0, 0], hold: 0.3, on: { fL: flatAt(0.17, 0.86, 8), fR: flatAt(-0.17, 0.86, -8) } }),
    ],
    [{ limb: 'hL', from: 0.98, to: 1.05, at: TAP, flat: false }],
  ),
}, 0.05));

// ---------------------------------------------------------------- trampoline
const TRAMP: PropSpec[] = [{ kind: 'trampoline' }];
/** the height of a flight F seconds long that ends dy higher (or lower) than it started: how far the top is above the higher end */
const apex = (F: number, dy: number): number => {
  let [lo, hi] = [0.005, 3];
  for (let i = 0; i < 40; i++) {
    const a = (lo + hi) / 2;
    if (Math.sqrt((2 * a) / 9.81) + Math.sqrt((2 * (a + Math.abs(dy))) / 9.81) < F) lo = a;
    else hi = a;
  }
  return Math.round(lo * 1000) / 1000;
};
/** every flight of the keys as high as its length asks for */
const ballistic = (keys: Key[]): Key[] =>
  keys.map((k, i) => {
    if (!k.air) return k;
    const end = keys.slice(i + 1).find((q) => q.land)!;
    return { ...k, air: apex(end.t - k.t, end.pos![1] - k.pos![1]) };
  });
/** a motion with its times bent through `warp` ([old, new] pairs) and the bed giving way under it */
const bouncy = (m: Motion, o: { id: string; name: string; warp?: [number, number][]; bed: [number, number][] } & Partial<Motion>): Motion => {
  const { warp = [[0, 0], [9, 9]], ...rest } = o;
  const w = (t: number) => {
    const i = Math.max(1, warp.findIndex(([a]) => a >= t));
    const [[a, b], [c, d]] = [warp[i - 1], warp[i]];
    return Math.round((b + ((t - a) * (d - b)) / (c - a)) * 1000) / 1000;
  };
  return {
    ...m,
    tilt: 15,
    props: TRAMP,
    ...rest,
    keys: ballistic(m.keys.map((k) => ({ ...k, t: w(k.t), ...(k.hold ? { hold: k.hold } : {}) }))),
    contacts: m.contacts!.map((c) => ({ ...c, from: w(c.from), to: w(c.to) })),
  };
};

const DROP = flip('stomach-drop');
const DROP_WARP: [number, number][] = [[0, 0], [0.72, 0.72], [1.3, 1.46], [1.42, 1.74]];
/** bounce and front drop, up to the moment the bed throws the body back (1.74 s) */
const dropKeys = (last: Pose = {}): PKey[] => {
  const m = bouncy({ ...DROP, keys: DROP.keys.filter((k) => k.t < 1.43).map((k) => (k.air && k.t > 1 ? { ...k, air: undefined } : k)) }, { id: '', name: '', warp: DROP_WARP, bed: [] });
  return m.keys.map((k, i) => (i === m.keys.length - 1 ? { ...k, ...last, air: 0.5 } : k));
};
const DROP_PINS: Contact[] = [...feetFlat(0, 0.48), ...feetToes(0.48, 0.64), { limb: 'trunk', from: 1.46, to: 1.66, y: 'floor' }];
/** the bed under a bounce, a front drop and a landing at T, standing still at E */
const dropBed = (T: number, E: number): [number, number][] => [[0, 0.03], [0.5, 0.13], [0.72, 0], [1.46, 0], [1.6, 0.17], [1.74, 0], [T, 0], [T + 0.2, 0.16], [E, 0.03]];
/** a front-drop skill: what happens from the bed's throw (1.74 s) to standing */
const fromFront = (o: { id: string; name: string; last?: Pose; T: number; bed?: [number, number][] } & Partial<Motion>, keys: PKey[]): Motion => {
  const { last, T, ...rest } = o;
  const p = planted([...dropKeys(last), ...keys], DROP_PINS);
  return { view: 84, tilt: 15, speed: 0.45, still: 8, props: TRAMP, bed: dropBed(T, keys[keys.length - 1].t), ...rest, ...p, keys: ballistic(p.keys) };
};
/** back drop: on the back, legs up at a right angle, chin in, arms ahead */
const BACK_DROP: Pose = pose(sym({ hp: [92, 5, 0], kn: 12, an: -24, to: 0, sh: [66, 14, 0], el: 12, pr: 0, wr: [0, 0], hd: 0.2 }), { rot: [0, -88, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], nk: [24, 0, 0] });

/** thrown by the bed: the feet leave first, one flat turn, the feet come under and land */
const SPIN_KEYS: PKey[] = [
  at(1.94, sym({ hp: [30, 6, 0], kn: 92, an: -30, to: 0, sh: [76, 14, 0], el: 110, hd: 0.6, pr: 0 }), { rot: [82, 82, 0, 0], sp: [4, 0, 4], ch: [-2, 0, 8], nk: [-12, 0, 14] }),
  at(2.14, sym({ hp: [44, 6, 0], kn: 100, an: -30, sh: [70, 14, 0], el: 112, hd: 0.6 }), { rot: [180, 76, 0, 0], sp: [8, 0, 0], ch: [0, 0, 4], nk: [-12, 0, 10] }),
  at(2.36, sym({ hp: [66, 6, 0], kn: 96, an: -24, sh: [84, 24, 0], el: 70, hd: 0.4 }), { rot: [274, 54, 0, 0], sp: [8, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 4] }),
  at(2.56, sym({ hp: [54, 2, 0], kn: 66, an: -14, sh: [92, 26, 0], el: 26, hd: 0.25 }), { rot: [334, 26, 0, 0], sp: [6, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
  at(2.74, sym({ sh: [92, 24, 0], el: 16, wr: [0, 0] }), { pos: [0, 0.93, 0.14], rot: [356, 6, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true, on: landAt(0, 0.18) }),
  at(2.96, sym({ sh: [80, 18, 0], el: 14 }), { pos: [0, 0.79, 0.08], rot: [360, 13, 0, 0], sp: [8, 0, 0], nk: [-10, 0, 0], on: landAt(0, 0.18) }),
  at(3.6, STAND, { pos: [0, 0.98, 0.18], rot: [360, 0, 0, 0], hold: 0.3, on: landAt(0, 0.18) }),
];
/** a flat full spin from the stomach drop */
const SPIN_FRONT = fromFront({ id: '', name: '', T: 2.74, view: 60, tilt: 22, last: pose(sym({ hp: [-14, 4, 0], kn: 50, an: -34, sh: [96, 40, 0], el: 96, pr: 60, wr: [0, 0] }), { pos: [0, 0.18, 0.14], rot: [10, 84, 0, 0], ch: [-10, 0, 14], nk: [-22, 0, 14] }) }, SPIN_KEYS);
/** down on the knees and forearms: elbows under the shoulders, hips over the knees */
const KNEES_FOREARMS: Pose = pose(sym({ hp: [102, 4, 0], kn: 90, an: -50, to: 0, sh: [76, 6, 0], el: 100, pr: 70, wr: [0, 0], hd: 0, sc: [0, 6] }), { pos: [0, 0.462, -0.2], rot: [0, 105, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [-18, 0, 0] });
/** the same spin from a bounce on the knees and forearms */
const SPIN_KNEES: Motion = (() => {
  const m = fromFront({ id: '', name: '', T: 2.74, view: 60, tilt: 22, last: KNEES_FOREARMS }, SPIN_KEYS);
  const soft = (k: Key): Key[] => {
    // resting on the bed from the landing to the throw, sinking and rising with it
    if (k.t > 1.45 && k.t < 1.5) return [{ ...k, ...KNEES_FOREARMS }, ...[1.5, 1.6, 1.7].map((t) => key(t, KNEES_FOREARMS))];
    if (k.t > 1.7 && k.t < 1.75) return [{ ...k, ...KNEES_FOREARMS }];
    if (k.t > 0.9 && k.t < 1.1) return [{ ...k, ...sym({ hp: [30, 4, 0], kn: 50, sh: [120, 14, 0], el: 40 }), rot: [0, 40, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0] }];
    if (k.t > 1.1 && k.t < 1.4) return [{ ...k, ...sym({ hp: [84, 4, 0], kn: 88, an: -40, sh: [96, 8, 0], el: 80, pr: 50 }), rot: [0, 86, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0] }];
    return [k];
  };
  return { ...m, keys: m.keys.flatMap(soft), contacts: m.contacts!.filter((c) => c.limb !== 'trunk') };
})();

STEPS_KICK.push(
  // the front drop to the feet with the bed working under it
  bouncy(DROP, { id: 'trampoline-stomach-drop', name: 'Stomach drop to feet on the trampoline', warp: [...DROP_WARP, [2.12, 2.46], [3.0, 3.36], [3.5, 3.86]], bed: dropBed(2.46, 3.36), still: 7 }),
  // front drop, the bed's throw turned into a tucked backward half turn onto the back, then thrown from the back to the feet
  fromFront({ id: 'stomach-drop-to-back', name: 'Stomach drop to back drop to feet', T: 3.24, bed: [[0, 0.03], [0.5, 0.13], [0.72, 0], [1.46, 0], [1.6, 0.17], [1.74, 0], [2.36, 0], [2.5, 0.15], [2.64, 0], [3.24, 0], [3.44, 0.15], [4.1, 0.03]] }, [
    // the feet lift clear and pull under the hips, the chest comes up and back
    at(1.92, sym({ hp: [74, 4, 0], kn: 100, an: -26, to: 0, sh: [96, 20, 0], el: 40, hd: 0.3, pr: 0, wr: [0, 0] }), { rot: [0, 38, 0, 0], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-12, 0, 0] }),
    at(2.12, sym({ hp: [104, 4, 0], kn: 78, an: -26, sh: [84, 16, 0], el: 20, hd: 0.25 }), { rot: [0, -34, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [10, 0, 0] }),
    // flat on the back, legs up
    at(2.36, BACK_DROP, { pos: [0, 0.125, -0.02], land: true }),
    at(2.5, BACK_DROP, sym({ hp: [104, 5, 0], kn: 22 }), { pos: [0, 0.125, 0], rot: [0, -86, 0, 0] }),
    // thrown again: the legs kick out and up, the chest follows
    at(2.64, sym({ hp: [66, 5, 0], kn: 8, an: -26, sh: [88, 14, 0], el: 10, hd: 0.2 }), { pos: [0, 0.2, 0.04], rot: [0, -74, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], nk: [14, 0, 0], air: 0.2 }),
    at(2.84, sym({ hp: [58, 4, 0], kn: 46, an: -22, sh: [104, 12, 0], el: 14, hd: 0.2 }), { rot: [0, -46, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [4, 0, 0] }),
    at(3.06, sym({ hp: [42, 2, 0], kn: 48, an: -14, sh: [104, 14, 0], el: 16, hd: 0.2 }), { rot: [0, -14, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 0] }),
    at(3.24, sym({ sh: [94, 14, 0], el: 14, hd: 0.25 }), { pos: [0, 0.93, 0.2], rot: [0, 4, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 0], land: true, on: landAt(0, 0.26) }),
    at(3.46, sym({ sh: [80, 14, 0], el: 14 }), { pos: [0, 0.79, 0.16], rot: [0, 13, 0, 0], sp: [8, 0, 0], nk: [-10, 0, 0], on: landAt(0, 0.26) }),
    at(4.1, STAND, { pos: [0, 0.98, 0.26], hold: 0.3, on: landAt(0, 0.26) }),
  ]),
  // two bounces, one after the other: from the knees and forearms, then from the stomach; both times the feet leave the bed
  // first and the body spins flat once around before the feet come under
  (() => {
    const T2 = 3.61; // the second bounce starts where the first one stands
    const a = bouncy(SPIN_KNEES, { id: '', name: '', warp: [[0, 0], [1.74, 1.74], [2.74, 2.6], [3.9, 3.76]], bed: dropBed(2.6, 3.46) });
    const back = (p: V3): V3 => [p[0], p[1], p[2] - 0.18];
    return {
      ...SPIN_FRONT,
      id: 'stomach-drop-spin',
      name: 'Stomach drop with a flat full spin to feet',
      still: 26,
      bed: [...a.bed!, ...SPIN_FRONT.bed!.slice(1).map(([t, d]): [number, number] => [t + T2, d])],
      keys: [
        ...a.keys.map((k) => ({ ...k, ...(k.pos ? { pos: back(k.pos) } : {}), ...(k.t > 3.2 ? { hold: 0.15 } : {}) })),
        ...SPIN_FRONT.keys.slice(1).map((k) => ({ ...k, t: k.t + T2, ...(k.rot ? { rot: [k.rot[0] + 360, k.rot[1], k.rot[2], k.rot[3]] as R4 } : {}) })),
      ],
      contacts: [
        ...a.contacts!.map((c) => ({ ...c, to: Math.min(c.to, T2), ...(c.at ? { at: back(c.at) } : {}) })),
        ...SPIN_FRONT.contacts!.map((c) => ({ ...c, from: c.from + T2, to: c.to + T2 })),
      ],
    };
  })(),
  // the Cody taken back over the left shoulder: a small flick of the feet, the head looks over the shoulder for the bed
  fromFront({ id: 'over-shoulder-cody', name: 'Over-the-shoulder Cody', T: 2.66, view: 40, still: 9, last: pose(sym({ hp: [-8, 4, 0], kn: 22, an: -36, sh: [120, 30, 0], el: 70 }), { pos: [0, 0.17, 0.12], rot: [0, 80, 0, 0], ch: [-8, 4, 4], nk: [-22, 4, 10] }) }, [
    at(1.92, sym({ hp: [70, 4, 0], kn: 100, an: -30, to: 0, sh: [106, 20, 0], el: 50, hd: 0.5, pr: 0, wr: [0, 0] }), { rot: [-22, 34, 0, 22], sp: [10, 4, 0], ch: [4, 6, 4], nk: [-10, 10, 20] }),
    at(2.08, BALL, { rot: [-45, -48, 0, 45], nk: [-4, 14, 28] }),
    at(2.24, BALL, { rot: [-45, -152, 0, 45], nk: [0, 16, 30] }),
    at(2.4, BALL, { rot: [-45, -256, 0, 45], nk: [2, 12, 24] }),
    at(2.54, sym({ hp: [62, 4, 0], kn: 70, an: -10, sh: [98, 32, 0], el: 20, hd: 0.3 }), { rot: [-45, -324, 0, 45], sp: [8, 2, 0], ch: [4, 2, 2], nk: [-4, 6, 10] }),
    at(2.66, sym({ sh: [90, 26, 0], el: 14 }), { pos: [0.16, 0.9, -0.02], rot: [-45, -352, 0, 45], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true, on: landAt(0.16, 0.02) }),
    at(2.88, sym({ sh: [78, 18, 0], el: 14 }), { pos: [0.16, 0.77, -0.06], rot: [-45, -346, 0, 45], sp: [8, 0, 0], nk: [-10, 0, 0], on: landAt(0.16, 0.02) }),
    at(3.52, STAND, { pos: [0.16, 0.98, 0.02], rot: [-45, -360, 0, 45], hold: 0.3, on: landAt(0.16, 0.02) }),
  ]),
  // the finished Cody with the bed working under it
  bouncy(flip('cody'), { id: 'trampoline-cody', name: 'Cody on the trampoline', warp: [...DROP_WARP, [2.32, 2.68], [3.2, 3.58], [3.6, 3.98]], bed: dropBed(2.68, 3.58) }),
);

const BR = ground('backward-roll').keys;
STEPS_KICK.push(moved({
  // a light bounce, onto the back with the legs up, and the bed's throw rolls the legs on over the head to the feet
  id: 'bounce-back-drop-roll',
  name: 'Bounce to the back and roll over to the feet',
  view: 90,
  tilt: 15,
  speed: 0.48,
  still: 7,
  props: TRAMP,
  bed: [[0, 0.03], [0.5, 0.13], [0.72, 0], [1.34, 0], [1.5, 0.15], [1.86, 0.08], [2.3, 0.1], [2.55, 0.12], [3.3, 0.03]],
  ...(() => {
    const dz = 0.62;
    const roll = BR.slice(3, 9).map((k): PKey => ({ ...k, t: k.t + 0.8, pos: [0, k.pos![1] - 0.05, k.pos![2] + dz] }));
    const p = planted(
      [
        at(0, STAND, { pos: [0, 0.98, 0.3], hold: 0.3 }),
        at(0.5, DIP, sym({ hp: [44, 0, 0], kn: 54, an: 14, sh: [-30, 0, 0] }), { pos: [0, 0.85, 0.24], rot: [0, 10, 0, 0] }),
        at(0.66, PUSH, sym({ sh: [80, 0, 0] }), { pos: [0, 1.04, 0.34] }),
        at(0.72, LIFT, sym({ sh: [96, 0, 0], el: 10 }), { pos: [0, 1.1, 0.33], rot: [0, -4, 0, 0], air: 0.1 }),
        at(0.98, sym({ hp: [40, 3, 0], kn: 16, an: -28, to: 0, sh: [84, 10, 0], el: 12, hd: 0.2 }), { rot: [0, -34, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [10, 0, 0] }),
        at(1.34, BACK_DROP, { pos: [0, 0.125, 0.14], land: true }),
        at(1.52, BACK_DROP, sym({ hp: [112, 5, -4], kn: 40, sh: [120, 12, -20], el: 90, wr: [60, 10], hd: 0 }), { pos: [0, 0.14, 0.08], rot: [0, -98, 0, 0], sp: [24, 0, 0], ch: [20, 0, 0], nk: [36, 0, 0] }),
        ...roll,
        at(3.3, STAND, { pos: [0, 0.98, -1.03], rot: [0, -360, 0, 0], hold: 0.3 }),
      ],
      [
        ...feetFlat(0, 0.48, 0.3),
        ...feetToes(0.48, 0.64, 0.3),
        { limb: 'trunk', from: 1.34, to: 1.92, y: 'floor' },
        { limb: 'hL', from: 1.78, to: 2.24, at: [0.2, 0.03, -1.22 + dz], flat: false },
        { limb: 'hR', from: 1.78, to: 2.24, at: [-0.2, 0.03, -1.22 + dz], flat: false },
        { limb: ['fL', 'fR'], from: 2.18, to: 2.36, y: 'floor', on: 'toes' },
        { limb: ['fL', 'fR'], from: 2.35, to: 3.6, y: 'floor', flat: true },
      ],
    );
    return { ...p, keys: ballistic(p.keys) };
  })(),
}, 0, 0.36));

// ---------------------------------------------------------------- hack flip lead-ups
/** turned back over the left shoulder by s degrees about an axis d degrees off the left-right one (45 = the hack flip) */
const over = (s: number, d = 45): R4 => [-d, s, 0, d];
const HAND_IN: V3 = [0.33, 0.045, -0.37];
STEPS_KICK.push({
  // squat, the left hand planted behind with the fingers turned in; the hips pop up and around it as the right arm is
  // tossed over the left shoulder, and both feet come down behind
  id: 'hack-hand-pop',
  name: 'Hand-down pop around',
  view: 40,
  tilt: 12,
  speed: 0.48,
  still: 4,
  ...planted(
    [
      at(0, STAND, sym({ sh: [62, 20, 0], el: 20 }), { pos: [0, 0.48, -0.02], rot: [0, 24, 0, 0], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-10, 0, 0], hold: 0.3, on: landAt(0, 0, 0.13) }),
      // the hand goes down behind, the chest turns to it, the right arm winds down
      at(0.52, PALMS, { pos: [0.02, 0.37, -0.12], rot: over(-50), sp: [6, 4, 0], ch: [0, 8, 6], nk: [-4, 8, 22], shR: [40, 10, 0], elR: 16, hdR: 0.2, on: { ...landAt(0, 0, 0.13), hL: { hand: HAND_IN, yaw: 180 } } }),
      // both feet push, the hips pop up, the right arm is thrown over the left shoulder
      at(0.76, PALMS, { pos: [0.1, 0.66, -0.2], rot: over(-84), sp: [-6, 4, 0], ch: [-8, 6, 4], nk: [-10, 12, 24], shR: [150, 0, 0], elR: 20, on: { fL: ballAt(0.13, 0, 56), fR: ballAt(-0.13, 0, 56), hL: { hand: HAND_IN, yaw: 180 } } }),
      // around the hand, knees loose, the floor in view
      at(0.94, PALMS, sym({ hp: [72, 6, 0], kn: 84, an: -30, to: 0 }), { pos: [0.27, 1.0, -0.48], rot: over(-168), sp: [2, 0, 0], ch: [0, 0, 0], nk: [-10, 8, 20], shR: [120, 30, 0], elR: 50, on: { hL: { hand: HAND_IN, yaw: 180 } } }),
      at(1.1, PALMS, sym({ hp: [96, 6, 0], kn: 96, an: -10 }), { pos: [0.38, 0.91, -0.6], rot: over(-208), sp: [12, 0, 0], ch: [8, 0, 0], nk: [-8, 4, 10], shR: [56, 60, 0], elR: 90, on: { hL: { hand: HAND_IN, yaw: 180 } } }),
      // both feet land, the hand leaves
      at(1.3, STAND, sym({ sh: [56, 40, 0], el: 112, hd: 0.2 }), { wrL: [56, 0], pos: [0.5, 0.56, -0.76], rot: over(-302), sp: [14, 0, 0], ch: [8, 0, 0], nk: [-12, 0, 4], on: landAt(0.52, -0.76, 0.13) }),
      at(1.54, STAND, sym({ sh: [72, 20, 0], el: 24 }), { pos: [0.52, 0.47, -0.8], rot: over(-336), sp: [12, 0, 0], ch: [4, 0, 0], nk: [-10, 0, 0], on: landAt(0.52, -0.76, 0.13) }),
      at(2.2, STAND, { pos: [0.52, 0.98, -0.76], rot: over(-360), hold: 0.25, on: landAt(0.52, -0.76, 0.13) }),
    ],
  ),
});

/** a spot u metres along the back-left line of a wheel whose axis is d degrees off, v to the side of it */
const along = (u: number, d: number, v = 0): [number, number] => [u * Math.sin(d * D2R) + v * Math.cos(d * D2R), -u * Math.cos(d * D2R) + v * Math.sin(d * D2R)];
const WD = 58;
const wheelAt = (u: number, y: number): V3 => ((p) => [p[0], y, p[1]] as V3)(along(u, WD));
const WHEEL_HAND: V3 = wheelAt(0.98, 0.03);
/** legs split along the line of the wheel, right one ahead of the turn */
const splits = (r: number, l: number): Pose => ({ hpR: [r, 60, 0], hpL: [l, 118, 0], anL: -34, anR: -34, toL: 0, toR: 0 });
STEPS_KICK.push({
  // a loose straddled wheel on the left hand whose line runs back and to the left of the chest, not along the side
  id: 'backward-wheel',
  name: 'One-hand wheel travelling backward',
  view: 20,
  tilt: 12,
  speed: 0.48,
  still: 5,
  ...planted(
    [
      at(0, STAND, { hold: 0.3, on: landAt(0, 0) }),
      // the left foot steps back and to the side, both arms up
      at(0.5, STAND, { pos: wheelAt(0.2, 0.93), rot: over(-8, WD), shL: [160, 40, 0], shR: [160, 40, 0], elL: 6, elR: 6, nk: [0, 8, 14], on: { fL: { ankle: wheelAt(0.42, 0.08), yaw: 62 }, fR: ballAt(-0.12, 0, 30) } }),
      // over the bent left leg, the hand reaching down the line
      at(0.78, PALMS, { pos: wheelAt(0.46, 0.8), rot: over(-62, WD), sp: [0, 16, 0], ch: [0, 14, 0], nk: [-6, 12, 14], ...splits(40, 0), knR: 6, shR: [120, 60, 0], elR: 10, shL: [150, 80, 0], elL: 16, on: { fL: { ankle: wheelAt(0.42, 0.08), yaw: 62 } } }),
      // hand down, the right leg swings over, the left leg pushes
      at(0.94, PALMS, { pos: wheelAt(0.62, 0.88), rot: over(-108, WD), sp: [0, 8, 0], ch: [0, 8, 0], nk: [-10, 6, 10], ...splits(46, 0), knR: 0, shR: [110, 70, 0], elR: 20, on: { fL: { ball: wheelAt(0.5, 0.022), pitch: 56, yaw: 62 }, hL: { hand: WHEEL_HAND, yaw: 100 } } }),
      // straddled over the hand, chest turned to the line, the right arm out of the way
      at(1.14, PALMS, { pos: wheelAt(0.92, 1.02), rot: over(-176, WD), sp: [0, 0, 0], ch: [0, 0, 0], nk: [-12, 0, 6], ...splits(56, 40), knR: 0, knL: 8, shR: [90, 60, 0], elR: 40, on: { hL: { hand: WHEEL_HAND, yaw: 100 } } }),
      at(1.3, PALMS, { pos: wheelAt(1.12, 0.89), rot: over(-206, WD), sp: [4, -4, 0], ch: [2, -2, 0], nk: [-10, 0, 0], ...splits(68, 50), knR: 4, knL: 4, shR: [50, 80, 0], elR: 70, on: { hL: { hand: WHEEL_HAND, yaw: 100 } } }),
      // the right foot lands on the line, the hand leaves
      at(1.46, STAND, { pos: wheelAt(1.42, 0.86), rot: over(-276, WD), sp: [8, -8, 0], ch: [4, -6, 0], nk: [-8, 0, 0], ...splits(80, 40), knL: 4, shL: [96, 70, 0], shR: [70, 80, 0], elL: 76, elR: 50, wrL: [50, 0], on: { fR: { ankle: wheelAt(1.62, 0.08), yaw: 0 } } }),
      // then the left one
      at(1.7, STAND, { pos: wheelAt(1.7, 0.9), rot: over(-326, WD), sp: [4, -4, 0], ch: [2, -2, 0], shL: [110, 60, 0], shR: [110, 60, 0], elL: 10, elR: 10, on: { fR: { ankle: wheelAt(1.62, 0.08), yaw: 0 }, fL: { ball: wheelAt(1.98, 0.022), pitch: 20, yaw: 20 } } }),
      at(2.3, STAND, { pos: wheelAt(1.8, 0.965), rot: over(-360, WD), hold: 0.3, on: { fR: { ankle: wheelAt(1.62, 0.08), yaw: 0 }, fL: { ankle: wheelAt(1.94, 0.08), yaw: 10 } } }),
    ],
  ),
});

const TOUCH_AT: V3 = [0.36, 0.05, -0.5];
STEPS_KICK.push({
  // the hack flip kept low: the feet are off the floor first, the soft left hand touches down only for a moment
  id: 'hack-feet-first',
  name: 'Feet first, hand last',
  view: 40,
  tilt: 10,
  speed: 0.42,
  still: 7,
  ...(() => {
    const m = flip('hack-flip');
    const p = planted(
      [
        ...m.keys.slice(0, 3),
        // off both feet, low, the right arm thrown over the left shoulder, the left hand already reaching back
        at(0.95, m.keys[3], { pos: [0.02, 1.08, -0.08], rot: over(-16), shL: [96, 110, 0], elL: 30, air: 0.1 }),
        at(1.1, PALMS, sym({ hp: [70, 4, 0], kn: 84, an: -30, to: 0 }), { rot: over(-92), sp: [4, 6, 0], ch: [0, 8, 4], nk: [-8, 16, 28], shR: [130, 0, 0], elR: 40, shL: [130, 100, 0], elL: 40, hdL: 0 }),
        // upside down, tucked: the hand touches, arm soft
        at(1.26, PALMS, sym({ hp: [92, 4, 0], kn: 108, an: -30 }), { pos: [0.24, 0.99, -0.52], rot: over(-172), sp: [8, 0, 0], ch: [4, 0, 0], nk: [-6, 12, 24], shR: [90, 20, 0], elR: 80, land: true, on: { hL: { hand: TOUCH_AT, yaw: 140 } } }),
        at(1.36, PALMS, sym({ hp: [92, 4, 0], kn: 104, an: -30 }), { pos: [0.3, 0.92, -0.57], rot: over(-198), sp: [10, 0, 0], ch: [6, 0, 0], nk: [-6, 8, 16], shR: [86, 24, 0], elR: 70, air: 0.08, on: { hL: { hand: TOUCH_AT, yaw: 140 } } }),
        at(1.54, STAND, sym({ hp: [70, 4, 0], kn: 76, an: -8, sh: [90, 30, 0], el: 30, hd: 0.3 }), { rot: over(-302), sp: [10, 0, 0], ch: [4, 0, 0], nk: [-8, 4, 8] }),
        at(1.7, STAND, sym({ sh: [84, 24, 0], el: 14 }), { pos: [0.5, 0.82, -0.82], rot: over(-344), sp: [6, 0, 0], nk: [-8, 0, 0], land: true, on: landAt(0.5, -0.8) }),
        at(1.92, STAND, sym({ sh: [78, 16, 0], el: 14 }), { pos: [0.5, 0.72, -0.84], rot: over(-342), sp: [10, 0, 0], nk: [-10, 0, 0], on: landAt(0.5, -0.8) }),
        at(2.55, STAND, { pos: [0.5, 0.98, -0.8], rot: over(-360), hold: 0.3, on: landAt(0.5, -0.8) }),
      ],
      [
        { limb: ['fL', 'fR'], from: 0, to: 0.66, y: 'floor', flat: true },
        { limb: ['fL', 'fR'], from: 0.66, to: 0.84, y: 'floor', on: 'toes' },
      ],
    );
    return { ...p, keys: ballistic(p.keys) };
  })(),
});

const HACK = flip('hack-flip');
STEPS_KICK.push(
  // the same flip with the bed's bounce under it: more height, more time to look for the bed
  bouncy(HACK, { id: 'trampoline-hack-flip', name: 'Hack flip on the trampoline', warp: [[0, 0], [0.95, 0.95], [1.68, 1.96], [2.55, 2.9], [3, 3.35]], bed: [[0, 0.03], [0.62, 0.17], [0.95, 0], [1.96, 0], [2.18, 0.18], [2.9, 0.03]], still: 7 }),
  // from the floor over the shoulder onto a raised crash mat
  relanded(HACK, { id: 'hack-flip-crash-mat', name: 'Hack flip onto a crash mat', land: 1.68, h: 0.3, dz: -0.42, props: [{ kind: 'mat', x: 0.2, z: -1.14, w: 1.7, d: 1.8, h: 0.3 }] }),
);

/** the hack flip over the left shoulder, then from the same spot over the right one */
const hackMirrored = { keys: mirrorKeys(HACK.keys), contacts: mirrorContacts(HACK.contacts!) };
const SIDE_GAP = 2.95;
const back1: V3 = HACK.keys[HACK.keys.length - 1].pos!;
STEPS_KICK.push({
  id: 'hack-flip-both-sides',
  name: 'Hack flip on both sides',
  view: 0,
  tilt: 8,
  speed: 0.45,
  still: 6,
  keys: [
    ...HACK.keys,
    ...hackMirrored.keys.map((k) => ({
      ...k,
      t: k.t + SIDE_GAP,
      ...(k.pos ? { pos: [k.pos[0] + back1[0], k.pos[1], k.pos[2] + back1[2]] as V3 } : {}),
      ...(k.rot ? { rot: [k.rot[0], k.rot[1] - 360, k.rot[2], k.rot[3]] as R4 } : {}),
    })),
  ],
  contacts: [...HACK.contacts!, ...hackMirrored.contacts.map((c) => ({ ...c, from: c.from + SIDE_GAP, to: c.to + SIDE_GAP }))],
});

// ---------------------------------------------------------------- double backflip lead-ups
const DOUBLE = flip('double-backflip');
const DOUBLE_BED: [number, number][] = [[0, 0.03], [0.5, 0.18], [0.72, 0]];
STEPS_KICK.push(
  // the finished double with the bed working under it
  bouncy(DOUBLE, { id: 'trampoline-double-backflip', name: 'Double backflip on the trampoline', bed: [...DOUBLE_BED, [1.84, 0], [2.06, 0.2], [2.72, 0.03]], still: 9 }),
  {
    // a backflip that keeps turning past the feet, one and three quarter turns, opened out flat into a front drop
    id: 'one-and-half-front-drop',
    name: 'Back one-and-a-half to a front drop',
    view: 84,
    tilt: 14,
    speed: 0.42,
    still: 9,
    props: TRAMP,
    bed: [...DOUBLE_BED, [1.78, 0], [1.96, 0.2], [2.2, 0.1], [2.5, 0.14], [2.9, 0.12]],
    keys: ballistic([
      ...DOUBLE.keys.slice(0, 7),
      // past where a backflip would open: still tucked
      key(1.32, BALL, { rot: [0, -430, 0, 0], nk: [4, 0, 0] }),
      key(1.46, sym({ hp: [104, 2, 0], kn: 112, an: -26, sh: [80, 20, 0], el: 60, hd: 0.4 }), { rot: [0, -530, 0, 0], sp: [14, 0, 0], ch: [6, 0, 0], nk: [-8, 0, 0] }),
      // open flat, arms in front
      key(1.62, sym({ hp: [36, 4, 0], kn: 56, an: -30, to: 0, sh: [120, 30, 0], el: 74, pr: 50, hd: 0 }), { rot: [0, -598, 0, 0], sp: [2, 0, 0], ch: [-2, 0, 0], nk: [-18, 0, 0] }),
      key(1.78, pose(PALMS, sym({ hp: [-6, 4, 0], kn: 52, an: -30, to: 0, sh: [128, 34, 0], el: 104, pr: 80, wr: [4, 0] })), { pos: [0, 0.135, -0.24], rot: [0, -630, 0, 0], sp: [-6, 0, 0], ch: [-8, 0, 0], nk: [-22, 0, 0], land: true }),
      key(2.9, { pos: [0, 0.135, -0.24], rot: [0, -630, 0, 0], hold: 0.2 }),
    ]),
    contacts: [...feetFlat(0, 0.46), ...feetToes(0.48, 0.62), { limb: 'trunk', from: 1.78, to: 3.1, y: 'floor' }],
  },
);

const LOW_MAT = 0.2;
STEPS_KICK.push({
  // a low double on purpose from the front of the bed: both turns tucked, then onto the seat and back on a mat laid on it
  id: 'low-double-back-drop',
  name: 'Low double onto the back',
  view: 90,
  tilt: 14,
  speed: 0.42,
  still: 9,
  props: [...TRAMP, { kind: 'mat', z: -0.42, w: 1.3, d: 1.5, h: LOW_MAT }],
  bed: [...DOUBLE_BED, [3, 0]],
  keys: ballistic([
    ...DOUBLE.keys.slice(0, 9).map((k): Key => ({ ...k, ...(k.t > 0.8 ? { t: Math.round((0.72 + (k.t - 0.72) * 0.97) * 1000) / 1000 } : {}), ...(k.pos ? { pos: [k.pos[0], k.pos[1], k.pos[2] + 0.72] as V3 } : {}) })),
    key(1.56, sym({ hp: [122, 2, 0], kn: 122, an: -28, sh: [60, 16, 0], el: 60, hd: 0.5 }), { rot: [0, -668, 0, 0], sp: [22, 0, 0], ch: [14, 0, 0], nk: [18, 0, 0] }),
    // seat first, chin in, arms ahead
    key(1.7, sym({ hp: [104, 6, 0], kn: 72, an: -20, to: 0, sh: [72, 20, 0], el: 24, hd: 0.25, pr: 0, wr: [0, 0] }), { pos: [0, 0.14 + LOW_MAT, -0.06], rot: [0, -758, 0, 0], sp: [22, 0, 0], ch: [16, 0, 0], nk: [26, 0, 0], land: true }),
    // rolls down onto the back, legs up
    key(1.92, sym({ hp: [110, 6, 0], kn: 76, an: -20, sh: [60, 24, 0], el: 24 }), { pos: [0, 0.125 + LOW_MAT, -0.14], rot: [0, -800, 0, 0], sp: [20, 0, 0], ch: [14, 0, 0], nk: [28, 0, 0] }),
    // and settles
    key(2.7, sym({ hp: [96, 6, 0], kn: 96, an: 0, sh: [50, 30, 0], el: 20 }), { pos: [0, 0.12 + LOW_MAT, -0.12], rot: [0, -796, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [18, 0, 0], hold: 0.3 }),
  ]),
  contacts: [...feetFlat(0, 0.46, 0.72), ...feetToes(0.48, 0.62, 0.72), { limb: 'trunk', from: 1.7, to: 3, y: 'surface' }],
});

/** round-off, rebound and two tucked turns, landing h high */
const roundOffDouble = (h: number, x: number): Pick<Motion, 'keys' | 'contacts'> => {
  const RB = flip('round-off-backflip');
  const T = 1.77;
  const L = 2.84 - h * 0.12;
  const f = (u: number) => T + (L - T) * u;
  const turn = (r: number): R4 => [0, 0, r, -90];
  return {
    keys: ballistic([
      // (a hair taller at the take-off than the single, for the harder rebound)
      ...RB.keys.slice(0, RO_KEYS.length + 3).map((k) => (k.air ? { ...k, pos: [k.pos![0], k.pos![1] + 0.025, 0] as V3 } : k)),
      key(f(0.14), sym({ hp: [70, 2, 0], kn: 84, an: -30, to: 0, sh: [150, 10, 0], el: 14, hd: 0.3 }), { rot: turn(434), sp: [8, 0, 0], ch: [0, 0, 0], nk: [-12, 0, 0] }),
      key(f(0.27), BALL, { rot: turn(545), nk: [-4, 0, 0] }),
      key(f(0.4), BALL, { rot: turn(672), nk: [2, 0, 0] }),
      // the floor comes round once: stay tight
      key(f(0.53), BALL, { rot: turn(796), nk: [4, 0, 0] }),
      key(f(0.66), BALL, { rot: turn(918), nk: [2, 0, 0] }),
      key(f(0.78), sym({ hp: [96, 2, 0], kn: 104, an: -20, sh: [86, 20, 0], el: 40, hd: 0.4 }), { rot: turn(1006), sp: [14, 0, 0], ch: [6, 0, 0], nk: [-6, 0, 0] }),
      key(f(0.89), sym({ hp: [58, 2, 0], kn: 64, an: -6, sh: [100, 26, 0], el: 20, hd: 0.3 }), { rot: turn(1054), sp: [8, 0, 0], ch: [2, 0, 0], nk: [-8, 0, 0] }),
      key(L, sym({ hp: [36, 4, 0], kn: 42, an: 12, sh: [88, 22, 0], el: 14 }), { pos: [x, 0.88 + h, 0], rot: turn(1073), sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
      key(L + 0.26, sym({ hp: [84, 4, 0], kn: 96, an: 26, sh: [78, 16, 0], el: 14 }), { pos: [x + 0.03, 0.67 + h, 0], rot: turn(1060), sp: [12, 0, 0], nk: [-10, 0, 0] }),
      key(L + 0.95, STAND, sym({ hp: [2, 4, 0] }), { pos: [x - 0.1, 0.98 + h, 0], rot: turn(1080), hold: 0.3 }),
    ]),
    contacts: [...RB.contacts!.slice(0, -1), { limb: ['fL', 'fR'], from: L, to: L + 1.25, y: 'surface', flat: true }],
  };
};
STEPS_KICK.push(
  // round-off, rebound, two tight turns and feet first into a thick landing mat
  { id: 'round-off-double-pit', name: 'Round-off double onto a thick mat', view: 'front', tilt: 8, speed: 0.42, still: 16, props: [{ kind: 'mat', x: 3.52, w: 2.2, d: 2, h: 0.35 }], ...roundOffDouble(0.35, 2.94) },
  // the same on the floor
  { id: 'round-off-double-backflip', name: 'Round-off double backflip', view: 'front', tilt: 8, speed: 0.42, still: 16, ...roundOffDouble(0, 2.66) },
);

// ---------------------------------------------------------------- wall spin lead-ups
const HOLD_L: V3 = [0.1, 0.05, 0.38];
const HOLD_R: V3 = [-0.06, 0.03, 0.62];
STEPS_KICK.push({
  // squat, both hands on the floor in front; the tucked feet hop half way round the hands, then the body pivots on the
  // feet through the other half turn, standing up to face the way it started
  id: 'low-360-hands',
  name: 'Low 360 around the hands',
  view: 50,
  tilt: 16,
  speed: 0.5,
  still: 3,
  ...planted([
    at(0, STAND, sym({ sh: [66, 10, 0], el: 20 }), { pos: [0, 0.48, -0.02], rot: [0, 26, 0, 0], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-10, 0, 0], hold: 0.25, on: landAt(0, 0, 0.13) }),
    // hands down, one ahead of the other, weight tipping onto them
    at(0.45, PALMS, sym({ sh: [100, 10, 0], el: 20 }), { pos: [0.01, 0.49, 0.07], rot: [6, 70, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-20, 0, 0], on: { fL: ballAt(0.13, 0, 26), fR: ballAt(-0.13, 0, 26), hL: { hand: HOLD_L, yaw: 170 }, hR: { hand: HOLD_R, yaw: 50 } } }),
    at(0.62, PALMS, sym({ sh: [100, 10, 0], el: 20 }), { pos: [-0.04, 0.58, 0.13], rot: [22, 86, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-20, 0, 0], on: { fL: ballAt(0.13, 0, 56), fR: ballAt(-0.13, 0, 56), hL: { hand: HOLD_L, yaw: 180 }, hR: { hand: HOLD_R, yaw: 60 } } }),
    // half way: hips over to the right of the hands, knees tucked
    at(0.82, PALMS, sym({ hp: [116, 8, 0], kn: 124, an: -28, to: 0, sh: [100, 10, 0], el: 20 }), { pos: [-0.3, 0.78, 0.48], rot: [90, 118, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-24, 0, 0], on: { hL: { hand: HOLD_L, yaw: 210 }, hR: { hand: HOLD_R, yaw: 90 } } }),
    // feet down on the far side, facing back
    at(1.02, PALMS, sym({ sh: [100, 10, 0], el: 20 }), { shR: [56, 20, 0], elR: 108, wrR: [40, 0], pos: [-0.02, 0.54, 0.86], rot: [160, 80, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-20, 0, 0], on: { fL: ballAt(-0.13, 1.02, 30, 180), fR: ballAt(0.13, 1.02, 30, 180), hL: { hand: HOLD_L, yaw: 240 } } }),
    // the hands leave, low turn on: the right foot steps round
    at(1.24, STAND, sym({ sh: [60, 24, 0], el: 50 }), { pos: [-0.04, 0.56, 0.96], rot: [214, 30, 0, 0], sp: [10, 0, 8], ch: [4, 0, 8], nk: [-10, 0, 14], hpR: [112, 10, 0], knR: 130, anR: 0, on: { fL: ballAt(-0.13, 1.02, 14, 200) } }),
    at(1.46, STAND, sym({ sh: [50, 30, 0], el: 50 }), { pos: [-0.12, 0.62, 0.9], rot: [282, 18, 0, 0], sp: [8, 0, 6], ch: [2, 0, 6], nk: [-8, 0, 12], on: { fL: { ball: [-0.13, 0.022, 0.87], pitch: 30, yaw: 262 }, fR: flatAt(-0.14, 0.7, 300) } }),
    // and the left foot follows
    at(1.7, STAND, sym({ sh: [30, 40, 0], el: 30 }), { pos: [-0.06, 0.88, 0.74], rot: [336, 6, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-4, 0, 6], hpL: [50, 0, 0], knL: 92, anL: 0, on: { fR: flatAt(-0.14, 0.7, 330) } }),
    at(1.9, STAND, { pos: [-0.02, 0.96, 0.7], rot: [360, 2, 0, 0], on: { fR: flatAt(-0.14, 0.7, 350), fL: flatAt(0.11, 0.7, 360) } }),
    at(2.2, STAND, { pos: [-0.01, 0.98, 0.7], rot: [360, 0, 0, 0], hold: 0.25, on: { fR: flatAt(-0.14, 0.7, 356), fL: flatAt(0.11, 0.7, 360) } }),
  ]),
});

const FLOOR_WALL = 0.72;
/** the floor hand near the wall and the guiding hand on it */
const LOW_HAND: V3 = [0.08, 0.08, 0.3];
const HIGH_HAND: V3 = [0.0, 0.68, FLOOR_WALL - 0.03];
/**
 * beside a wall with a mat at its base: the lower hand on the floor, the upper one on the wall; low and tucked with the
 * upper hand staying as a guide, or the hips high over the hands with the upper hand lifting as the legs pass
 */
const wallWheel = (id: string, name: string, high: boolean): Motion => {
  const legs = (r: number, k: number): Pose => (high ? { hpL: [r, 60, 0], hpR: [r, 60, 0], knL: k, knR: k, anL: -32, anR: -32, toL: 0, toR: 0 } : sym({ hp: [116, 12, 0], kn: 128, an: -28, to: 0 }));
  const low: Plant = { hand: LOW_HAND, yaw: 200 };
  const guide: Plant = { hand: HIGH_HAND, face: [0, 0, -1], turn: -60 };
  const y = high ? 0.2 : 0;
  const right = pose({ shR: [38, 50, 0], elR: 112, wrR: [30, 0] });
  return {
    id,
    name,
    view: 'back',
    tilt: 12,
    speed: 0.48,
    still: 5,
    props: [
      { kind: 'wall', z: FLOOR_WALL },
      { kind: 'mat', x: 0.1, z: 0.02, w: 2.2, d: 1.3, h: 0.05 },
    ],
    ...planted([
      at(0, STAND, sym({ sh: [44, 10, 0], el: 80 }), { elR: 122, wrR: [64, 0], pos: [-0.36, 0.53, -0.18], rot: [0, 24, 0, 0], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-10, 0, 0], hold: 0.25, on: landAt(-0.36, -0.16, 0.13, 0.05) }),
      // the lower hand flat on the floor, the upper one on the wall
      at(0.5, PALMS, { pos: [-0.28, 0.49, -0.08], rot: [0, 54, 26, 0], sp: [14, 8, 0], ch: [8, 6, 0], nk: [-20, 0, 0], shL: [100, 20, 0], elL: 10, shR: [110, 0, 0], elR: 60, wrR: [70, 0], on: { ...landAt(-0.36, -0.16, 0.13, 0.05), hL: low, hR: guide } }),
      at(0.68, PALMS, { pos: [-0.24, 0.56, -0.04], rot: [0, 44, 60, 0], sp: [14, 10, 0], ch: [8, 8, 0], nk: [-20, 0, 0], shL: [110, 20, 0], elL: 10, shR: [100, 0, 0], elR: 60, wrR: [70, 0], on: { fL: ballAt(-0.23, -0.16, 54, 0, 0.05), fR: ballAt(-0.49, -0.16, 54, 0, 0.05), hL: low, hR: guide } }),
      // the legs go up the right side
      at(0.84, PALMS, legs(56, 40), high ? { hpL: [30, 40, 0], knL: 72, hpR: [40, 40, 0], knR: 56 } : {}, { pos: [-0.17, 0.79 + y * 0.2, 0.06], rot: [0, 26, 114, 0], sp: [10, 6, 0], ch: [6, 4, 0], nk: [-16, 0, 0], ...right, shL: [140, 40, 0], elL: 10, on: { hL: low } }),
      // over the lower hand, the upper one off the wall as the legs pass
      at(0.98, PALMS, legs(60, 30), right, { pos: [0.16, 0.96 + y * 0.15, 0.16], rot: [0, 14, 178, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-14, 0, 0], shL: [150, 60, 0], elL: 10, on: { hL: low } }),
      at(1.12, PALMS, legs(60, 30), right, { anR: 4, pos: [0.39, 0.86, 0.12], rot: [0, 14, 214, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-14, 0, 0], shL: [140, 100, 0], elL: 10, on: { hL: low } }),
      // down the other side
      at(1.32, STAND, sym({ sh: [70, 50, 0], el: 104 }), { wrL: [40, 0], pos: [0.62, 0.68 + y * 0.6, -0.1], rot: [0, 18, 304, 0], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-12, 0, 0], hpL: [92, 10, 0], knL: 100, anL: 0, on: { fR: flatAt(0.62, -0.18, 0, 0.05) } }),
      at(1.48, STAND, sym({ sh: [70, 30, 0], el: 50 }), { pos: [0.74, 0.62 + y * 0.4, -0.18], rot: [4, 20, 344, 0], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-12, 0, 0], on: { fR: flatAt(0.62, -0.18, 0, 0.05), fL: flatAt(0.88, -0.18, 20, 0.05) } }),
      // and pivot out
      at(1.72, STAND, sym({ sh: [40, 40, 0], el: 40 }), { pos: [0.8, 0.88, -0.18], rot: [50, 10, 360, 0], sp: [6, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 0], hpR: [56, 0, 0], knR: 98, anR: 4, on: { fL: { ball: [0.93, 0.072, -0.04], pitch: 16, yaw: 60 } } }),
      at(1.96, STAND, { pos: [0.83, 1.01, -0.16], rot: [84, 2, 360, 0], on: { fL: flatAt(0.84, -0.04, 84, 0.05), fR: flatAt(0.84, -0.28, 88, 0.05) } }),
      at(2.3, STAND, { pos: [0.84, 1.03, -0.16], rot: [90, 0, 360, 0], hold: 0.25, on: { fL: flatAt(0.84, -0.04, 88, 0.05), fR: flatAt(0.84, -0.28, 90, 0.05) } }),
    ]),
  };
};
STEPS_KICK.push(wallWheel('wall-floor-pivot', 'One hand on the wall, one on the floor', false), wallWheel('wall-cartwheel-path', 'Cartwheel path over both hands', true));

const SPIN = flip('wall-spin');
const SPIN_AT = (SPIN.props![0] as { z: number }).z;
STEPS_KICK.push({
  // both hands on the wall, the lower one ahead; jump in, draw toward the wall, shove away through a half turn and land
  // facing out
  id: 'wall-half-turn-push',
  name: 'Half-turn push off the wall',
  view: 130,
  tilt: 8,
  speed: 0.45,
  still: 4,
  props: [{ kind: 'wall', z: SPIN_AT }],
  ...(() => {
    const p = planted(
      [
        ...SPIN.keys.slice(0, 3),
        { ...SPIN.keys[3], pos: [0, 1.03, -0.04], rot: [0, 14, 22, 0], air: 0.03 },
        // on the hands, knees up, close to the wall
        at(1.04, PALMS, sym({ hp: [84, 6, 0], kn: 104, an: -28, to: 0 }), { pos: [0.02, 0.99, 0.0], rot: [0, 12, 38, 0], sp: [10, 4, 0], ch: [4, 4, 0], nk: [-10, 0, 0], shL: [70, -8, 0], shR: [88, -10, 0], elL: 74, elR: 66, wrL: [70, 0], wrR: [70, 0], land: true }),
        // the shove: arms long, shoulders already turning out
        at(1.19, PALMS, sym({ hp: [70, 6, 0], kn: 92, an: -28 }), { pos: [0.04, 1.02, -0.09], rot: [8, 8, 34, 0], sp: [6, 0, 4], ch: [2, 0, 4], nk: [-6, 0, 20], shL: [84, 0, 0], shR: [100, -14, 0], elL: 14, elR: 50, wrL: [66, 0], wrR: [88, 0], air: 0.16 }),
        at(1.36, STAND, sym({ hp: [52, 2, 0], kn: 70, an: -20, to: 0, sh: [70, 30, 0], el: 50, hd: 0.3 }), { wrL: [40, 0], wrR: [40, 0], rot: [106, 0, 12, 0], sp: [4, 0, 4], ch: [0, 0, 4], nk: [-4, 0, 16] }),
        at(1.58, STAND, sym({ sh: [84, 40, 0], el: 20 }), { pos: [0.2, 0.89, -0.72], rot: [172, 4, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 4], land: true, on: { fL: flatAt(0.08, -0.76, 180), fR: flatAt(0.32, -0.76, 180) } }),
        at(1.82, STAND, sym({ sh: [74, 30, 0], el: 20 }), { pos: [0.2, 0.75, -0.74], rot: [182, 14, 0, 0], sp: [8, 0, 0], nk: [-10, 0, 0], on: { fL: flatAt(0.08, -0.76, 180), fR: flatAt(0.32, -0.76, 180) } }),
        at(2.45, STAND, { pos: [0.2, 0.98, -0.76], rot: [180, 0, 0, 0], hold: 0.3, on: { fL: flatAt(0.08, -0.76, 180), fR: flatAt(0.32, -0.76, 180) } }),
      ],
      SPIN.contacts!.filter((c) => c.from < 0.8).map((c) => (c.face ? { ...c, to: 1.13 } : c)),
    );
    return { ...p, keys: ballistic(p.keys) };
  })(),
});

/** the slanted mattress against the wall: front edge, height at the wall, and the slope under a landing foot */
const SLOPE = { d: 0.9, h: 0.42, x: 0.74, w: 1 };
const slopeTilt = Math.atan2(SLOPE.h, SLOPE.d);
const onSlope = (x: number, z: number): Plant => {
  const top = (SLOPE.h * (z - (SPIN_AT - SLOPE.d))) / SLOPE.d;
  return { ankle: [x, top + 0.08 * Math.cos(slopeTilt), z - 0.08 * Math.sin(slopeTilt)], pitch: -slopeTilt / D2R, face: [0, Math.cos(slopeTilt), -Math.sin(slopeTilt)] };
};
STEPS_KICK.push({
  // the full spin round the hands, coming down feet first on a mattress slanted against the base of the wall
  ...SPIN,
  id: 'wall-spin-mattress',
  name: 'Wall spin onto a slanted mattress',
  props: [{ kind: 'wall', z: SPIN_AT }, { kind: 'wedge', x: SLOPE.x, z: SPIN_AT - SLOPE.d / 2, w: SLOPE.w, d: SLOPE.d, h: SLOPE.h, high: '+z' }],
  ...(() => {
    const feet = { fL: onSlope(0.76, -0.02), fR: onSlope(0.5, -0.02) };
    const p = planted(
      SPIN.keys.map((k, i): PKey => {
        const late = i - (SPIN.keys.length - 3);
        if (late < 0) return k;
        const [x, y, z] = k.pos!;
        return { ...k, pos: [x + 0.13, y + 0.16, z - 0.02], on: feet };
      }),
      SPIN.contacts!.filter((c) => c.from < 1.5),
    );
    return { ...p, keys: ballistic(p.keys) };
  })(),
});

// ---------------------------------------------------------------- wall flip lead-ups
/** where the wall's face is for the wall flips (as in the finished one), and a sole flat on it */
const FLIP_WALL = (flip('wall-flip').props![0] as { z: number }).z;
const onWall = (x: number, y: number, wall: number): Plant => ({ ankle: [x, y, wall - 0.08], pitch: -90, face: [0, 0, -1] });

STEPS_KICK.push({
  // squat an arm's length from the wall, the left foot goes on it and kicks off: a back roll over the left shoulder, the
  // right leg swinging through, the left hand pushing up
  id: 'wall-foot-back-roll',
  name: 'Wall-foot back roll',
  view: 118,
  tilt: 14,
  speed: 0.5,
  still: 1,
  ...(() => {
    const roll = ground('back-shoulder-roll');
    const mat = (roll.props![0] as { h: number }).h;
    const keys = mirrorKeys(roll.keys);
    const wall = 0.62;
    const foot = onWall(0.12, 0.42, wall);
    const p = planted(
      [
        { ...keys[0], on: landAt(0, 0.05, 0.12, mat) },
        // the left foot goes up on the wall, sitting low over the right heel
        at(0.5, keys[0], sym({ sh: [54, 24, 0], el: 72 }), { pos: [-0.03, 0.44, -0.12], rot: [0, 12, 0, 0], sp: [16, 0, 0], ch: [10, 0, 0], nk: [6, 0, 0], hold: 0.12, on: { fL: foot, fR: flatAt(-0.12, 0.05, 0, mat) } }),
        // it pushes: the hips go down and back, the right leg starts to swing
        { ...keys[1], t: 0.86, pos: [0, 0.2, -0.24], on: { fL: foot, fR: flatAt(-0.12, 0.05, 0, mat) } },
        { ...keys[2], t: 1.04, hpR: [124, 4, 0], knR: 50, anR: -30, hpL: [110, 6, -6], knL: 60, anL: -20 },
        // over the left shoulder, the right leg reaching through, the left hand pressing
        { ...keys[3], t: 1.22, hpR: [142, 4, 0], knR: 40, anR: -30, hpL: [118, 6, -6], knL: 110 },
        { ...keys[4], t: 1.4, hpR: [136, 5, 0], knR: 60, hpL: [116, 6, -6], knL: 116 },
        ...keys.slice(5).map((k) => ({ ...k, t: k.t + 0.22 })),
      ],
      mirrorContacts(roll.contacts!).slice(1).map((c) => ({ ...c, from: c.from + (c.limb === 'trunk' ? 0.34 : 0.22), to: c.to + 0.22 })),
    );
    return { ...p, props: [...roll.props!, { kind: 'wall' as const, z: wall }] };
  })(),
});

/**
 * the macaco off the wall over the left hand: `d` = how far the line is off straight back (55 = around the hand to the
 * side, 14 = over the top through a bridge), `walk` = from a step-in instead of the held start
 */
const wallMacaco = (id: string, name: string, d: number, walk: boolean, o: Partial<Motion>): Motion => {
  const wall = 0.72;
  const side = d > 40;
  const go = (u: number, y: number): V3 => ((p) => [p[0], y, p[1]] as V3)(along(u, d));
  const foot = onWall(0.1, 0.46, wall);
  const plant: Plant = { hand: side ? [0.42, 0.055, -0.46] : [0.24, 0.05, -0.53], yaw: side ? 180 : 200 };
  const bend = (k: number): Pose => (side ? { sp: [-4 * k, 0, 0], ch: [-4 * k, 0, 0] } : { sp: [-20 * k, 0, 0], ch: [-18 * k, 0, 0] });
  const kick = (r: number, k: number): Pose => ({ hpR: [r, side ? 40 : 4, 0], knR: k, anR: -34, toR: 0 });
  // low over the right foot, the left foot light on the wall, the left hand behind with the fingers turned in
  const held = pose(PALMS, { pos: [0.04, 0.42, -0.15], rot: over(-56, 36), sp: [2, 4, 0], ch: [-2, 6, 0], nk: [-4, 8, 20], shR: [76, 10, 0], elR: 16, hdR: 0.2 });
  const heldOn = { fL: foot, fR: flatAt(-0.1, 0.12, -10), hL: plant };
  const lead: PKey[] = walk
    ? [
        at(0, STAND_STEP, { pos: [0, 0.98, -0.36], hold: 0.25, on: { fL: flatAt(0.12, -0.36), fR: flatAt(-0.12, -0.36) } }),
        // the last step lands on the kicking leg
        at(0.46, STAND, { pos: [-0.02, 0.92, -0.08], rot: [0, 4, 0, 0], shL: [30, 0, 0], shR: [70, 0, 0], elL: 12, elR: 12, on: { fR: flatAt(-0.1, 0.12, -10), fL: ballAt(0.12, -0.36, 46) } }),
        // the other foot goes to the wall, the body sits back
        at(0.7, STAND, { pos: [0.0, 0.76, -0.04], rot: over(-14, 36), sp: [4, 0, 0], nk: [0, 6, 16], shL: [20, 120, 0], shR: [60, 0, 0], elL: 20, elR: 14, on: { fR: flatAt(-0.1, 0.12, -10), fL: foot } }),
        at(0.94, held, { on: heldOn }),
      ]
    : [at(0, held, { hold: 0.5, on: heldOn })];
  const last = lead[lead.length - 1].t + (walk ? 0 : 0.5);
  const f = (u: number) => Math.round((last + u) * 100) / 100;
  return {
    id,
    name,
    view: 118,
    tilt: 10,
    speed: 0.48,
    still: lead.length + 1,
    props: [{ kind: 'wall', z: wall }],
    ...o,
    ...planted([
      ...lead,
      // a small sink before the kick
      at(f(0.2), held, { pos: [0.03, 0.39, -0.14], rot: over(-56, 36), on: heldOn }),
      // the right leg kicks up, the left foot pushes off the wall, the free arm swings over
      at(f(0.4), PALMS, { pos: go(side ? 0.2 : 0.17, side ? 0.72 : 0.78), rot: over(-94, d), ...bend(1), nk: [-14, 8, 16], ...kick(side ? 66 : 88, side ? 10 : 44), shR: [150, 20, 0], elR: 16, on: { fL: foot, hL: plant } }),
      // legs split over the hand
      at(f(0.58), PALMS, { pos: side ? [0.41, 1.0, -0.37] : go(0.52, 1.0), rot: over(-162, d), ...bend(0.7), nk: [-18, 4, 10], ...kick(side ? 60 : 82, 6), hpL: [34, side ? 100 : 20, 0], knL: 78, anL: side ? -30 : -10, toL: 0, shR: [96, 70, 0], elR: 70, on: { hL: plant } }),
      at(f(0.74), PALMS, { pos: side ? [0.62, 0.86, -0.5] : go(0.78, 0.82), rot: over(side ? -204 : -212, d), sp: [4, 0, 0], ch: [2, 0, 0], nk: [-14, 0, 0], ...kick(side ? 76 : 104, side ? 20 : 36), anR: side ? -10 : 4, hpL: [40, side ? 90 : 10, 0], knL: 40, anL: -30, shR: [60, 60, 0], elR: 80, on: { hL: plant } }),
      // the right foot lands first
      at(f(0.9), STAND, { pos: go(side ? 0.98 : 1.02, 0.78), rot: over(-290, d), sp: [10, 0, 0], ch: [6, 0, 0], nk: [-12, 0, 0], hpL: [70, side ? 40 : 6, 0], knL: 96, anL: -6, shL: [50, 50, 0], shR: [60, 40, 0], elL: 128, elR: 70, wrL: [76, 0], on: { fR: { ankle: go(1.06, 0.08), yaw: 0 } } }),
      at(f(1.1), STAND, sym({ sh: [70, 30, 0], el: 40 }), { pos: go(1.12, 0.82), rot: over(-332, d), sp: [10, 0, 0], ch: [4, 0, 0], nk: [-10, 0, 0], on: { fR: { ankle: go(1.06, 0.08), yaw: 0 }, fL: { ankle: ((p) => [p[0] + 0.25, 0.08, p[2]] as V3)(go(1.08, 0)), yaw: 6 } } }),
      at(f(1.75), STAND, { pos: ((p) => [p[0] + 0.12, 0.98, p[2]] as V3)(go(1.07, 0)), rot: over(-360, d), hold: 0.25, on: { fR: { ankle: go(1.06, 0.08), yaw: 0 }, fL: { ankle: ((p) => [p[0] + 0.25, 0.08, p[2]] as V3)(go(1.08, 0)), yaw: 6 } } }),
    ]),
  };
};
STEPS_KICK.push(
  // the held start, then round the planted hand to the side
  wallMacaco('wall-macaco-side', 'Wall macaco to the side', 55, false, {}),
  // the same, kicked higher and over the top through a bridge
  wallMacaco('wall-macaco-over', 'Wall macaco over the top', 14, false, {}),
  // from a walk-in: kicking foot, wall foot, hand, over
  wallMacaco('wall-macaco-step-in', 'Step-in wall macaco', 14, true, {}),
);

const WALL_FLIP = flip('wall-flip');
STEPS_KICK.push(
  {
    // the walk-in and wall foot of the wall flip, turned over the left shoulder and partly to the side, the left hand
    // trailing near the floor without touching
    ...WALL_FLIP,
    id: 'wall-flip-shoulder',
    name: 'Wall flip over the shoulder',
    view: 120,
    ...(() => {
      const T = 1.0;
      const L = 1.68;
      const drift = 0.32;
      const keys = WALL_FLIP.keys.map((k): PKey => {
        if (k.t < 0.9) return k;
        const u = Math.min(1, Math.max(0, (k.t - 0.9) / (T + 0.12 - 0.9)));
        const s = k.rot![1];
        const inAir = k.t > T && k.t < L;
        return {
          ...k,
          rot: over(s, 42 * u),
          ...(inAir ? { nk: [k.nk![0], 12, 24] as V3, shL: [130, 80, 0] as V3, elL: 40, hdL: 0.1 } : {}),
          ...(k.pos && k.t >= L ? { pos: [k.pos[0] + drift, k.pos[1], k.pos[2]] as V3, on: landAt(drift, -0.5) } : {}),
        };
      });
      return planted(keys, WALL_FLIP.contacts!.filter((c) => c.from < 1.5));
    })(),
  },
  // the whole flip from a thick mat laid at the base of the wall
  { ...onTop({ ...WALL_FLIP, id: 'wall-flip-crash-mat', name: 'Wall flip onto a crash mat' }, 0.25), props: [...WALL_FLIP.props!, { kind: 'mat', z: FLIP_WALL - 1.1, w: 1.6, d: 2.2, h: 0.25 }] },
);

// ---------------------------------------------------------------- palm flip lead-ups
const PALM = flip('palm-flip');
const PALM_AT = (PALM.props![0] as { z: number }).z;
const FALL_AT = 0.86;
/** the body straight from the ankles up, leaning a degrees forward, a palm-width hand spot on the wall */
const leaning = (a: number, el: number, more: Pose = {}): Pose & Pick<PKey, 'on'> => ({
  ...STAND,
  pos: [0, 0.08 + 0.9 * Math.cos(a * D2R), 0.9 * Math.sin(a * D2R)],
  rot: [0, a, 0, 0],
  nk: [-a * 0.5, 0, 0],
  elL: el,
  elR: el,
  ...more,
  on: { fL: flatAt(0.1, 0), fR: flatAt(-0.1, 0) },
});
const palms = (y: number): PKey['on'] => ({ hL: { hand: [0.2, y, FALL_AT - 0.03], face: [0, 0, -1], bend: [0.7, -1, -0.4] }, hR: { hand: [-0.2, y, FALL_AT - 0.03], face: [0, 0, -1], bend: [-0.7, -1, -0.4] } });
const reachOut = sym({ sh: [84, 0, 0], hd: 0, wr: [70, 0] });
const HOP_BACK = -0.22; // where the second rep's small hop starts
/** the fall onto the palms and the shove back to standing, the feet staying at z = 0; t is when the fall starts */
const wallRep = (t: number): PKey[] => [
  at(t, leaning(7, 16, pose(reachOut, { wrL: [60, 0], wrR: [60, 0] }))),
  ...([[0.23, 16, 20], [0.41, 23, 70], [0.55, 16, 12]] as const).map(([d, a, el]): PKey => {
    const k = at(t + d, leaning(a, el, reachOut));
    return { ...k, on: { ...k.on, ...palms(1.36) } };
  }),
  at(t + 0.79, leaning(2, 20, sym({ sh: [70, 10, 0], hd: 0.2, wr: [30, 0] }))),
];
STEPS_KICK.push({
  // straight body, a fall forward onto both palms, elbows give, and a fast shove back to standing; then a step back and
  // the same again out of a small two-foot hop toward the wall
  id: 'wall-fall-push-off',
  name: 'Wall push-off',
  view: 90,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  props: [{ kind: 'wall', z: FALL_AT }],
  ...(() => {
    const p = planted([
      at(0, leaning(0, 8), { hold: 0.15 }),
      ...wallRep(0.45),
      at(1.7, leaning(0, 8)),
      // a step back, one foot after the other
      at(1.92, STAND, { pos: [-0.02, 0.965, -0.06], hpL: [20, 2, 0], knL: 48, anL: 14, on: { fR: flatAt(-0.1, 0) } }),
      at(2.12, STAND, { pos: [0, 0.96, -0.12], on: { fL: flatAt(0.1, HOP_BACK), fR: ballAt(-0.1, 0, 20) } }),
      at(2.3, STAND, { pos: [0.02, 0.965, -0.18], hpR: [20, 2, 0], knR: 48, anR: 14, toR: 0, on: { fL: flatAt(0.1, HOP_BACK) } }),
      at(2.5, STAND, { pos: [0, 0.972, HOP_BACK], on: landAt(0, HOP_BACK, 0.1) }),
      // a small dip and a hop forward off both feet, the hands already up
      at(2.74, STAND, sym({ sh: [30, 6, 0], el: 40 }), { pos: [0, 0.9, HOP_BACK - 0.02], rot: [0, 10, 0, 0], sp: [4, 0, 0], on: landAt(0, HOP_BACK, 0.1) }),
      at(2.88, STAND, reachOut, sym({ el: 24 }), { pos: [0, 1.01, HOP_BACK + 0.08], rot: [0, 6, 0, 0], air: 0.04, on: { fL: ballAt(0.1, HOP_BACK, 30), fR: ballAt(-0.1, HOP_BACK, 30) } }),
      at(2.98, reachOut, sym({ hp: [18, 3, 0], kn: 30, an: -12, to: 0, el: 18, wr: [60, 0] }), { rot: [0, 7, 0, 0], sp: [2, 0, 0] }),
      at(3.08, leaning(7, 18, pose(reachOut, { wrL: [60, 0], wrR: [60, 0] })), { pos: [0, 0.95, 0.09], land: true }),
      at(3.2, leaning(11, 34, reachOut), { pos: [0, 0.95, 0.165] }),
      ...wallRep(3.12).slice(1),
      at(4.35, leaning(0, 8)),
    ]);
    return { ...p, keys: ballistic(p.keys) };
  })(),
});

STEPS_KICK.push({
  // hop in, catch the wall, shove away, knees up into a quick upright tuck, and land a step back
  id: 'wall-push-tuck',
  name: 'Wall push-off with a tuck',
  view: 90,
  tilt: 6,
  speed: 0.48,
  still: 8,
  props: [{ kind: 'wall', z: PALM_AT }],
  ...(() => {
    const p = planted(
      [
        ...PALM.keys.slice(0, 7),
        { ...PALM.keys[7], pos: [0, 1.16, -0.14], rot: [0, 6, 0, 0] },
        at(1.42, sym({ hp: [112, 4, 0], kn: 122, an: -26, sh: [70, 12, 0], el: 60, hd: 0.4, wr: [10, 0] }), { rot: [0, -4, 0, 0], sp: [14, 0, 0], ch: [6, 0, 0], nk: [0, 0, 0] }),
        at(1.58, sym({ hp: [70, 2, 0], kn: 84, an: -16, sh: [80, 14, 0], el: 30, hd: 0.3 }), { rot: [0, 0, 0, 0], sp: [8, 0, 0], ch: [2, 0, 0], nk: [-4, 0, 0] }),
        at(1.76, sym({ sh: [84, 18, 0], el: 14, wr: [0, 0] }), { pos: [0, 0.9, -0.74], rot: [0, 4, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 0], land: true, on: landAt(0, -0.7) }),
        at(1.98, sym({ sh: [76, 16, 0], el: 14 }), { pos: [0, 0.76, -0.78], rot: [0, 14, 0, 0], sp: [8, 0, 0], nk: [-10, 0, 0], on: landAt(0, -0.7) }),
        at(2.6, STAND, { pos: [0, 0.98, -0.7], hold: 0.3, on: landAt(0, -0.7) }),
      ],
      PALM.contacts!.slice(0, -1),
    );
    return { ...p, keys: ballistic(p.keys) };
  })(),
});

const SIDE_MAT = 0.25;
STEPS_KICK.push({
  // catch, shove, and the hips go up and over the left shoulder through a half turn, landing side-on to the wall
  id: 'palm-side-half-turn',
  name: 'Side half-turn off the palms',
  view: 150,
  tilt: 10,
  speed: 0.45,
  still: 9,
  props: [{ kind: 'wall', z: PALM_AT }, { kind: 'mat', x: 1.02, z: -0.5, w: 1.6, d: 1.7, h: SIDE_MAT }],
  ...(() => {
    const tuck = (h: number, k: number): Pose => sym({ hp: [h, 6, 0], kn: k, an: -30, to: 0, sh: [80, 30, 0], el: 60, hd: 0.4, wr: [0, 0] });
    /** over the left shoulder by s degrees, already turned t of the quarter turn that leaves the landing side-on */
    const side = (s: number, t: number): R4 => [-62 + t, s, 0, 62];
    const feet = { fL: flatAt(0.76, -0.62, 90, SIDE_MAT), fR: flatAt(0.76, -0.88, 90, SIDE_MAT) };
    const p = planted(
      [
        ...PALM.keys.slice(0, 7),
        { ...PALM.keys[7], pos: [0.02, 1.17, -0.1], rot: side(-4, 0), ch: [-4, 6, 0], nk: [-10, 8, 14] },
        at(1.42, tuck(86, 100), { rot: side(-92, 10), sp: [10, 6, 0], ch: [4, 6, 0], nk: [-8, 12, 20] }),
        at(1.56, tuck(108, 118), { rot: side(-184, 32), sp: [16, 0, 0], ch: [8, 0, 0], nk: [-4, 10, 20] }),
        at(1.7, tuck(98, 106), { rot: side(-272, 60), sp: [14, 0, 0], ch: [6, 0, 0], nk: [-4, 6, 12] }),
        at(1.82, tuck(62, 72), { rot: side(-326, 80), anL: -8, anR: -8, sp: [8, 0, 0], ch: [2, 0, 0], nk: [-6, 0, 6] }),
        at(1.94, sym({ sh: [80, 34, 0], el: 16 }), { pos: [0.72, 0.89 + SIDE_MAT, -0.74], rot: side(-354, 90), sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true, on: feet }),
        at(2.18, sym({ sh: [74, 24, 0], el: 16 }), { pos: [0.7, 0.74 + SIDE_MAT, -0.75], rot: side(-346, 90), sp: [10, 0, 0], nk: [-10, 0, 0], on: feet }),
        at(2.8, STAND, { pos: [0.76, 0.98 + SIDE_MAT, -0.75], rot: side(-360, 90), hold: 0.3, on: feet }),
      ],
      PALM.contacts!.slice(0, -1),
    );
    return { ...p, keys: ballistic(p.keys) };
  })(),
});

STEPS_KICK.push(
  // off a trampoline pushed against the wall: the bed's bounce into the hop, and a high, slow flip back onto it
  bouncy(PALM, {
    id: 'trampoline-palm-flip',
    name: 'Palm flip on a trampoline',
    tilt: 12,
    props: [{ kind: 'trampoline', z: PALM_AT - 1.42 }, ...PALM.props!],
    warp: [[0, 0], [0.84, 0.84], [1.08, 1.12], [1.26, 1.31], [1.92, 2.21], [2.78, 3.12], [3.2, 3.54]],
    bed: [[0, 0.03], [0.6, 0.17], [0.84, 0], [2.21, 0], [2.43, 0.18], [3.12, 0.03]],
  }),
);

/** jump from the floor over the edge of a landing at the foot of the wall, catch, shove, and flip back onto it, h high */
const palmOnto = (id: string, name: string, h: number, stack: PropSpec[]): Motion => {
  const back = 0.34;
  const L = 1.92;
  const p = planted(
    PALM.keys.flatMap((k) => (k.t === 1.08 ? [key(0.96, sym({ hp: [66, 0, 0], kn: 112, an: 4 })), k] : [k])).map((k): PKey => {
      const [x, y, z] = k.pos ?? [0, 0, 0];
      // the start moves back from the wall, clear of the mats; the hop carries the body in over them
      if (k.pos && k.t < 0.9) return { ...k, pos: [x, y, z - back] };
      if (k.t >= L) return { ...k, pos: [x, y + h, z + 0.3], on: landAt(0, -0.2, 0.12, h) };
      // knees up on the way in over the edge
      if (k.t === 1.08) return { ...k, ...sym({ hp: [88, 0, 0], kn: 116, an: 0 }) };
      if (k.t === 1.16) return { ...k, ...sym({ hp: [92, 0, 0], kn: 116 }) };
      if (k.t === 1.26) return { ...k, ...sym({ hp: [96, 0, 0], kn: 114 }) };
      // opening close to the wall: the arms stay bent
      if (k.t === 1.8) return { ...k, ...sym({ sh: [80, 40, 0], el: 70 }) };
      return k;
    }),
    PALM.contacts!.slice(0, -1).map((c) => (c.at && !c.face ? { ...c, at: [c.at[0], c.at[1], c.at[2] - back] as V3 } : c)),
  );
  return { ...PALM, id, name, props: [...PALM.props!, ...stack], ...p, keys: ballistic(p.keys) };
};
const edge = -0.42;
const pad = (h: number, w: number, d: number): PropSpec => ({ kind: 'mat', z: edge + (PALM_AT - edge) / 2, w, d, h });
STEPS_KICK.push(
  // a crash pad with a second mat over it
  palmOnto('palm-flip-crash-pad', 'Palm flip onto a raised crash pad', 0.4, [pad(0.26, 1.7, PALM_AT - edge), pad(0.4, 1.5, PALM_AT - edge - 0.08)]),
  // one low mat left, under the whole thing
  { ...onTop({ ...PALM, id: 'palm-flip-low-mat', name: 'Palm flip onto a single mat' }, 0.1), props: [...PALM.props!, { kind: 'mat', z: PALM_AT - 0.8, w: 1.5, d: 1.6, h: 0.1 }] },
);
