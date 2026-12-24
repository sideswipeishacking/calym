/**
 * Motions of single full-twist steps: back full, cart full, corkscrew, front full, standing full.
 * Variants (mats, trampoline) are derived from the finished skills in twists.ts; everything twists to the left.
 */
import { key, pose, STAND, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose, PropSpec, V3 } from '../types';
import { ABSORB, BALL, CATCH, DIP, DRIVE, LIFT, PUSH, RO_CONTACTS, RO_KEYS, STAND_STEP, TOUCH, feetFlat, feetToes, shift } from './flips.ts';
import { GROUND, ROLL_SQUAT, TALL_KNEEL } from './ground.ts';
import { TWISTS, WRAP, feetTurned, turnPt, turned } from './twists.ts';

const skill = (id: string): Motion => TWISTS.find((m) => m.id === id)!;
const BACK_FULL = skill('back-full');
const FRONT_FULL = skill('front-full');
const STANDING_FULL = skill('standing-full');

// ---------------------------------------------------------------- the same skill landing somewhere else

/** how far the soles press into a crash mat */
const PRESS = 0.03;

interface Onto {
  id: string;
  name: string;
  /** the landing key's time in the finished skill */
  land: number;
  /** the landing surface is h higher and the landing (dx, dz) further away; `from` = height of the take-off surface */
  h?: number;
  dx?: number;
  dz?: number;
  from?: number;
  /** flight height and time of the variant (default: as the skill) */
  air?: number;
  flight?: number;
  props: PropSpec[];
  view?: Motion['view'];
  tilt?: number;
}

/** a finished skill taken off from one surface and landed on another, both feet pressing into the mat */
function onto(m: Motion, o: Onto): Motion {
  const { land, h = 0, dx = 0, dz = 0, from = 0 } = o;
  const up = m.keys.filter((k) => k.air && k.t < land).at(-1)!.t;
  const T = o.flight ?? land - up;
  const at = (t: number) => (t <= up ? t : t < land ? up + ((t - up) / (land - up)) * T : t - land + up + T);
  const off = (p: V3, t: number): V3 => (t < land - 0.15 ? [p[0], p[1] + from, p[2]] : [p[0] + dx, p[1] + h - (h ? PRESS : 0), p[2] + dz]);
  const keys = m.keys.map((k): Key => ({
    ...k,
    t: at(k.t),
    ...(k.pos ? { pos: off(k.pos, k.t) } : {}),
    ...(k.t === up ? { air: o.air ?? k.air } : {}),
  }));
  const contacts = (m.contacts ?? []).map((c): Contact => {
    const landing = c.from >= land - 0.15;
    const y = landing ? (h ? h + 0.08 - PRESS : 'floor') : from ? 'surface' : c.y;
    return { ...c, from: at(c.from), to: at(c.to), y, ...(c.at ? { at: off(c.at, c.from) } : {}) };
  });
  return { ...m, id: o.id, name: o.name, view: o.view ?? m.view, tilt: o.tilt ?? 8, props: o.props, keys, contacts };
}

const MATS: Motion[] = [
  onto(BACK_FULL, {
    id: 'crash-mat-back-full',
    name: 'Back full onto a crash mat',
    land: 1.74,
    h: 0.3,
    dz: -0.5,
    air: 0.74,
    props: [{ kind: 'mat', z: -1.3, w: 1.8, d: 2.1, h: 0.3 }],
  }),
  onto(STANDING_FULL, {
    id: 'crash-mat-standing-full',
    name: 'Standing full onto a crash mat',
    land: 1.95,
    h: 0.2,
    dz: -0.45,
    air: 0.68,
    props: [{ kind: 'mat', z: -1.25, w: 1.8, d: 2.1, h: 0.2 }],
  }),
  // off a firm mat below knee height: the drop gives the twist more time
  onto(STANDING_FULL, {
    id: 'raised-mat-standing-full',
    name: 'Standing full off a low raised mat',
    land: 1.95,
    from: 0.4,
    h: 0.2,
    dz: -0.6,
    flight: 0.83,
    props: [
      { kind: 'mat', z: 0.4, w: 1.4, d: 1.1, h: 0.4 },
      { kind: 'mat', z: -1.3, w: 1.8, d: 2.1, h: 0.2 },
    ],
  }),
  onto(FRONT_FULL, {
    id: 'crash-mat-front-full',
    name: 'Front full onto stacked crash mats',
    land: 2.06,
    h: 0.4,
    dz: 0.5,
    air: 0.62,
    props: [{ kind: 'mat', z: 1.15, w: 1.8, d: 2.1, h: 0.4 }],
  }),
];

// ---------------------------------------------------------------- on the trampoline

const TRAMP: PropSpec[] = [{ kind: 'trampoline' }];
/** a small first bounce lands at BOUNCE and leaves the bed again at SPRING, arms swinging down and up through it */
const BOUNCE = 1.08;
const SPRING = 1.46;
/** at the bottom of the bed: knees and hips a little bent, arms swung back past the hips */
const BED_LOW: Pose = pose(STAND, sym({ hp: [40, 0, 0], kn: 50, an: 14, sh: [-40, 0, 0], el: 12, hd: 0.25 }), { pos: [0, 0.87, -0.05], rot: [0, 9, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] });
/** stand on the bed, one small bounce, and up to the last push off the toes */
const bounceIn = (dz = 0): Key[] =>
  [
    key(0, STAND, { hold: 0.2 }),
    key(0.42, DIP, sym({ hp: [36, 0, 0], kn: 44, an: 12, sh: [-30, 0, 0] }), { pos: [0, 0.89, -0.05], rot: [0, 8, 0, 0], sp: [4, 0, 0] }),
    key(0.56, PUSH, sym({ sh: [100, 0, 0], el: 14 }), { pos: [0, 1.03, 0.03] }),
    key(0.62, LIFT, sym({ sh: [130, 0, 0], el: 12 }), { pos: [0, 1.08, 0.02], air: 0.26 }),
    // arms open and swing down on the way to the bed
    key(0.86, LIFT, sym({ sh: [70, 30, 0], el: 14, hp: [6, 0, 0], kn: 6 }), { rot: [0, 2, 0, 0] }),
    key(BOUNCE, TOUCH, sym({ sh: [-6, 10, 0], el: 10 }), { pos: [0, 1.0, -0.03], land: true }),
    key(1.24, BED_LOW),
    key(1.38, PUSH, sym({ hp: [18, 0, 0], kn: 26, sh: [118, 0, 0], el: 8 }), { pos: [0, 1.0, 0] }),
  ].map((k) => (dz ? ({ ...k, ...shift(k, 0, 0, dz) } as Key) : k));
const bounceInContacts = (dz = 0): Contact[] => [
  ...feetFlat(0, 0.44, dz),
  ...feetToes(0.44, 0.54, dz),
  ...feetToes(BOUNCE, 1.12, dz),
  ...feetFlat(1.14, 1.28, dz),
  ...feetToes(1.28, 1.38, dz),
];
const bounceBed = (land: number, end: number): [number, number][] => [[0, 0.03], [0.42, 0.12], [0.62, 0], [BOUNCE, 0], [1.25, 0.2], [SPRING, 0], [land, 0], [land + 0.2, 0.2], [land + 0.5, 0.06], [land + 0.75, 0.05], [end, 0.03]];

/**
 * A finished skill's flight done off the trampoline after one small bounce: its keys from the take-off to the landing
 * are stretched over the longer, higher flight.
 */
function offTheBed(m: Motion, o: { id: string; name: string; land: number; air: number; dz: number; start?: number; shape?: (k: Key, f: number) => Pose; still: number }): Motion {
  const up = m.keys.filter((k) => k.air && k.t < o.land).at(-1)!;
  const y0 = up.pos![1];
  const landing = m.keys.find((k) => k.t === o.land)!;
  const y1 = landing.pos![1];
  const top = Math.max(y0, y1) + o.air;
  const T = Math.sqrt((2 * (top - y0)) / 9.81) + Math.sqrt((2 * (top - y1)) / 9.81);
  const land = SPRING + T;
  const start = o.start ?? 0;
  const end = o.dz - landing.pos![2];
  const keys = m.keys
    .filter((k) => k.t >= up.t)
    .map((k): Key => {
      const f = (k.t - up.t) / (o.land - up.t);
      const t = k.t < o.land ? SPRING + f * T : land + (k.t - o.land);
      const pos = k.pos && (k.t < o.land ? ([k.pos[0], k.pos[1], start + 0.02] as V3) : ([k.pos[0], k.pos[1], k.pos[2] + end] as V3));
      return { ...STAND, ...full(m, k), ...(o.shape && f > 0 && f < 1 ? o.shape(k, f) : {}), t, ...(pos ? { pos } : {}), ...(k === up ? { air: o.air } : {}) };
    });
  const last = keys[keys.length - 1];
  const D = last.t + (last.hold ?? 0);
  const contacts = (m.contacts ?? [])
    .filter((c) => c.from >= o.land - 0.05)
    .map((c): Contact => ({ ...c, from: land, to: D, ...(c.at ? { at: [c.at[0], c.at[1], c.at[2] + end] } : {}) }));
  return {
    id: o.id,
    name: o.name,
    view: m.view,
    tilt: 14,
    speed: 0.45,
    still: o.still,
    props: TRAMP,
    bed: bounceBed(land, D),
    keys: [...bounceIn(start), ...keys],
    contacts: [...bounceInContacts(start), ...contacts],
  };
}
/** a key with every channel carried over from the keys before it */
function full(m: Motion, k: Key): Key {
  let acc: Key = { t: 0 };
  for (const q of m.keys) {
    const { hold: _h, air: _a, land: _l, ...p } = acc;
    acc = { ...p, ...q };
    if (q === k) break;
  }
  return acc;
}

/** kneeling on the bed, the tops of the feet down behind */
const KNEEL: Pose = pose(TALL_KNEEL, sym({ an: -58, to: 0 }));
const kneesDown = (from: number, to: number): Contact[] => [{ limb: ['kL', 'kR'], from, to, y: 'floor' }];

/** landing flat on the back at 2.32 and thrown by the bed onto the feet at 3.42; `turn` = heading, `back` = 360 if the body tipped backward instead of rolling forward */
const offTheBack = (turn = 0, back = 0, dz = 0): Key[] => [
    // flat on the rounded back, chin in, legs over the hips
    key(2.32, sym({ hp: [104, 6, 0], kn: 84, an: -24, to: 0, sh: [70, 14, 0], el: 14, hd: 0.2 }), { pos: [0, 0.14, 0.22 + dz], rot: [turn, 262 - back, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], nk: [24, 0, 0], land: true }),
    key(2.5, sym({ hp: [116, 6, 0], kn: 96, an: -24, sh: [64, 16, 0], el: 14 }), { pos: [0, 0.14, 0.26 + dz], rot: [turn, 264 - back, 0, 0], sp: [16, 0, 0], ch: [12, 0, 0], nk: [26, 0, 0] }),
    // the bed throws back: the legs kick out and down, the chest follows the arms up
    key(2.72, sym({ hp: [72, 6, 0], kn: 46, an: -24, sh: [84, 14, 0], el: 10 }), { pos: [0, 0.2, 0.28 + dz], rot: [turn, 278 - back, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], nk: [14, 0, 0], air: 0.2 }),
    key(2.98, sym({ hp: [64, 4, 0], kn: 66, an: -20, sh: [100, 12, 0], el: 14 }), { rot: [turn, 312 - back, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [4, 0, 0] }),
    key(3.22, sym({ hp: [40, 2, 0], kn: 46, an: -12, sh: [100, 14, 0], el: 16 }), { rot: [turn, 344 - back, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 0] }),
    key(3.42, sym({ hp: [28, 0, 0], kn: 32, an: 6, to: 0, sh: [92, 14, 0], el: 14, hd: 0.25 }), { pos: [0, 0.93, 0.44 + dz], rot: [turn, 364 - back, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 0], land: true }),
];

/** the easier version of a trampoline skill, shown first: its keys, pins and bed up to the feet landing at `land` */
interface Lead {
  keys: Key[];
  contacts: Contact[];
  bed: [number, number][];
  land: number;
  /** turns already done when the skill starts: heading, somersault, 0, twist */
  spun: [number, number, number, number];
}
/** `lead`, and straight out of its landing the skill itself, joined at the skill's key at `cut` (the bottom of a bounce) */
function withLead(m: Motion, lead: Lead, cut: number): Motion {
  const dt = lead.land + 0.18 - cut;
  const rest = m.keys.filter((k) => k.t >= cut);
  return {
    ...m,
    still: lead.keys.length + (m.still ?? 0) - (m.keys.length - rest.length),
    bed: [...lead.bed, ...m.bed!.filter(([t]) => t >= cut).map(([t, d]): [number, number] => [t + dt, d])],
    keys: [...lead.keys, ...rest.map((k): Key => ({ ...k, t: k.t + dt, ...(k.rot ? { rot: k.rot.map((r, i) => r + lead.spun[i]) as Pose['rot'] } : {}) }))],
    contacts: [...lead.contacts, ...(m.contacts ?? []).filter((c) => c.to > cut).map((c) => ({ ...c, from: Math.max(c.from + dt, lead.land + 0.05), to: c.to + dt }))],
  };
}

/** back full: a 360 that drops onto the back, the bed throws the body on up to the feet */
const BACK_DROP_360: Lead = {
  land: 3.42,
  spun: [360, 0, 0, 0],
  bed: [[0, 0.03], [0.42, 0.12], [0.62, 0], [BOUNCE, 0], [1.25, 0.18], [SPRING, 0], [2.32, 0], [2.5, 0.26], [2.72, 0], [3.42, 0]],
  keys: [
    ...bounceIn(0.15),
    key(SPRING, LIFT, sym({ sh: [160, 0, 0] }), { pos: [0, 1.1, 0.17], rot: [12, -4, 0, 0], ch: [-2, 0, 8], air: 0.52 }),
    key(1.66, LIFT, WRAP, { rot: [92, -12, 0, 0], ch: [0, 0, 6] }),
    key(1.88, LIFT, WRAP, sym({ hp: [10, 0, 0], kn: 6 }), { rot: [226, -34, 0, 0], ch: [0, 0, 0], nk: [8, 0, 0] }),
    // the arms open, the hips fold: seat and back come down together
    key(2.1, LIFT, sym({ hp: [58, 4, 0], kn: 40, an: -24, to: 0, sh: [66, 40, 0], el: 50 }), { rot: [336, -66, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [20, 0, 0] }),
    ...offTheBack(360, 360, -0.35),
  ],
  contacts: [...bounceInContacts(0.15), { limb: 'trunk', from: 2.32, to: 2.66, y: 'floor' }, ...feetToes(3.42, 3.46, 0.15)],
};

/** front full: from the knees, tucked, onto the feet */
const KNEES_UP = 0.7;
const KNEES_LAND = 1.44;
const KNEES_TO_FEET: Lead = {
  land: KNEES_LAND,
  spun: [0, 360, 0, 360],
  bed: [[0, 0.03], [0.5, 0.17], [KNEES_UP, 0], [KNEES_LAND, 0]],
  keys: [
    key(0, KNEEL, { pos: [0, 0.52, -0.57], hold: 0.25 }),
    key(0.5, KNEEL, sym({ hp: [46, 4, 0], kn: 132, sh: [-34, 10, 0], el: 12 }), { pos: [0, 0.485, -0.78], rot: [0, 16, 0, 0], sp: [5, 0, 0] }),
    // the hips snap up, arms thrown high
    key(KNEES_UP, KNEEL, sym({ hp: [2, 4, 0], kn: 88, sh: [164, 4, 0], el: 8 }), { pos: [0, 0.6, -0.51], rot: [0, 12, 0, 0], air: 0.8 }),
    key(0.86, sym({ hp: [84, 4, 0], kn: 116, an: -36, to: 0, sh: [96, 14, 0], el: 50, hd: 0.5 }), { rot: [0, 88, 0, 6], sp: [18, 0, 0], ch: [12, 0, 6], nk: [14, 0, 0] }),
    key(1.02, BALL, WRAP, sym({ hp: [108, 4, 0], kn: 122 }), { rot: [0, 184, 0, 86], sp: [16, 0, 0], ch: [10, 0, 0], nk: [8, 0, 0] }),
    key(1.16, BALL, WRAP, sym({ hp: [104, 4, 0], kn: 118 }), { rot: [0, 266, 0, 232], sp: [16, 0, 0], ch: [10, 0, 0], nk: [2, 0, 0] }),
    key(1.29, sym({ hp: [70, 6, 0], kn: 82, an: -14, sh: [60, 20, 20], el: 80, hd: 0.4 }), { rot: [0, 328, 0, 332], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-6, 0, 0] }),
    key(KNEES_LAND, STAND, sym({ hp: [52, 6, -2], kn: 54, an: 14, sh: [84, 10, 0], el: 14, hd: 0.3 }), { pos: [0, 0.87, -0.19], rot: [0, 380, 0, 360], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-14, 0, 0], land: true }),
  ],
  contacts: [...kneesDown(0, 0.5), ...feetFlat(KNEES_LAND, KNEES_LAND + 0.08, -0.2)],
};

const TRAMPOLINE: Motion[] = [
  // one small bounce, body thrown up first, then the wrap
  offTheBed(STANDING_FULL, { id: 'trampoline-standing-full', name: 'Standing full on a trampoline', land: 1.95, air: 0.95, dz: -0.2, start: 0.15, still: 11 }),
  // first a 360 that drops onto the back, then the whole turn in the air, twisting in a tight tuck, onto the feet
  withLead(offTheBed(BACK_FULL, {
    id: 'trampoline-back-full',
    name: '360 to the back, then the back full, on a trampoline',
    land: 1.74,
    air: 0.95,
    dz: -0.2,
    start: 0.15,
    shape: (_, f) => (f > 0.15 && f < 0.7 ? pose(BALL, WRAP, sym({ hp: [108, 4, 0], kn: 122 })) : {}),
    still: 10,
  }), BACK_DROP_360, 1.24),
  // first from the knees to the feet, then feet to feet
  withLead(offTheBed(FRONT_FULL, { id: 'trampoline-front-full', name: 'Front full on a trampoline: from the knees, then from the feet', land: 2.06, air: 0.95, dz: 0.2, start: -0.2, still: 11 }), KNEES_TO_FEET, 1.24),
];

TRAMPOLINE.push(
  {
    // the path of the shoulder roll taken into the air: bounce, tip forward with the right shoulder driving across,
    // three quarters of a tucked somersault onto the back, and the bed throws the body on round to the feet
    id: 'trampoline-back-drop-to-feet',
    name: 'Roll to the back, then to the feet, on a trampoline',
    view: 84,
    tilt: 14,
    speed: 0.45,
    still: 12,
    props: TRAMP,
    bed: [[0, 0.03], [0.42, 0.12], [0.62, 0], [BOUNCE, 0], [1.25, 0.18], [SPRING, 0], [2.32, 0], [2.5, 0.26], [2.72, 0], [3.42, 0], [3.62, 0.17], [3.92, 0.06], [4.5, 0.03]],
    keys: [
      ...bounceIn(-0.4),
      key(SPRING, LIFT, sym({ sh: [160, 0, 0] }), { pos: [0, 1.1, -0.34], rot: [0, 10, 0, 0], ch: [2, 0, 4], air: 0.52 }),
      // the right shoulder drives down and across toward the left leg, knees come in
      key(1.68, sym({ hp: [84, 4, 0], kn: 80, an: -30, to: 0, hd: 0.4 }), { rot: [0, 74, 4, 6], shL: [70, 20, 0], shR: [96, -14, 20], elL: 50, elR: 40, sp: [16, 0, 4], ch: [12, 0, 12], nk: [16, 0, 10] }),
      key(1.9, BALL, { rot: [0, 158, 8, 12], sp: [24, 0, 4], ch: [16, 0, 8], nk: [18, 0, 8] }),
      key(2.1, BALL, { rot: [0, 218, 6, 10], sp: [22, 0, 0], ch: [14, 0, 0], nk: [22, 0, 0] }),
      ...offTheBack(),
      key(3.64, sym({ hp: [62, 0, 0], kn: 74, an: 20, sh: [80, 14, 0], el: 14 }), { pos: [0, 0.78, 0.4], rot: [0, 374, 0, 0], sp: [8, 0, 0], nk: [-10, 0, 0] }),
      key(4.2, STAND, { pos: [0, 0.98, 0.5], rot: [0, 360, 0, 0], hold: 0.3 }),
    ],
    contacts: [
      ...bounceInContacts(-0.4),
      { limb: 'trunk', from: 2.32, to: 2.66, y: 'floor' },
      { limb: 'fL', from: 3.42, to: 4.5, at: [0.12, 0.08, 0.5], y: 'floor', flat: true },
      { limb: 'fR', from: 3.42, to: 4.5, at: [-0.12, 0.08, 0.5], y: 'floor', flat: true },
    ],
  },
  {
    // from the knees: a small knee bounce, then a tucked front flip with three quarters of a twist to the left,
    // back onto the knees without the back touching
    id: 'knees-front-three-quarter',
    name: 'Knees to knees with a three-quarter turn',
    view: -72,
    tilt: 14,
    speed: 0.42,
    still: 8,
    props: TRAMP,
    bed: [[0, 0.03], [0.5, 0.1], [0.66, 0], [0.98, 0], [1.14, 0.15], [1.32, 0], [2.14, 0], [2.34, 0.16], [2.66, 0.05], [3.3, 0.03]],
    keys: [
      key(0, KNEEL, { pos: [0, 0.52, -0.1], hold: 0.25 }),
      // sit back a little, arms behind
      key(0.5, KNEEL, sym({ hp: [44, 4, 0], kn: 130, sh: [-34, 10, 0], el: 12 }), { pos: [0, 0.485, -0.31], rot: [0, 14, 0, 0], sp: [4, 0, 0] }),
      key(0.66, KNEEL, sym({ hp: [2, 4, 0], kn: 92, sh: [96, 6, 0], el: 12 }), { pos: [0, 0.56, -0.08], rot: [0, 2, 0, 0], sp: [0, 0, 0], air: 0.13 }),
      key(0.98, KNEEL, sym({ hp: [8, 4, 0], kn: 92, sh: [20, 14, 0], el: 12 }), { pos: [0, 0.53, -0.1], rot: [0, 4, 0, 0], land: true }),
      key(1.14, KNEEL, sym({ hp: [46, 4, 0], kn: 132, sh: [-24, 10, 0], el: 12 }), { pos: [0, 0.485, -0.31], rot: [0, 16, 0, 0], sp: [5, 0, 0] }),
      // hips snap up, arms thrown high
      key(1.32, KNEEL, sym({ hp: [2, 4, 0], kn: 88, sh: [164, 4, 0], el: 8 }), { pos: [0, 0.6, -0.04], rot: [0, 10, 0, 0], sp: [0, 0, 0], ch: [0, 0, 4], nk: [0, 0, 0], air: 0.78 }),
      // the right shoulder drives down and across, the knees pull in
      key(1.48, sym({ hp: [86, 4, 0], kn: 120, an: -36, to: 0, hd: 0.5 }), { rot: [0, 68, 0, 14], shL: [60, 24, 10], shR: [96, -10, 20], elL: 80, elR: 60, sp: [16, 0, 4], ch: [10, 0, 12], nk: [12, 0, 14] }),
      key(1.64, BALL, WRAP, { rot: [0, 156, 0, 84], sp: [20, 0, 0], ch: [12, 0, 4], nk: [8, 0, 14] }),
      key(1.8, BALL, WRAP, { rot: [0, 240, 0, 184], sp: [20, 0, 0], ch: [12, 0, 0], nk: [4, 0, 10] }),
      // open and look for the bed
      key(1.97, sym({ hp: [62, 4, 0], kn: 116, an: -44, sh: [84, 30, 0], el: 40, hd: 0.3 }), { rot: [0, 316, 0, 256], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-6, 0, 0] }),
      key(2.14, KNEEL, sym({ hp: [14, 6, 0], kn: 96, sh: [84, 30, 0], el: 18 }), { pos: [0.03, 0.54, 0.1], rot: [0, 358, -4, 270], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
      key(2.2, KNEEL, sym({ hp: [38, 6, 0], kn: 118, sh: [80, 28, 0], el: 16 }), { pos: [0.17, 0.505, 0.1], rot: [0, 359, -12, 270], sp: [6, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0] }),
      key(2.36, KNEEL, sym({ hp: [62, 6, 0], kn: 136, sh: [70, 26, 0], el: 16 }), { pos: [0.25, 0.46, 0.1], rot: [0, 360, -26, 270], sp: [8, 0, 0], ch: [2, 0, 0], nk: [-8, 0, 0] }),
      key(3.0, KNEEL, { pos: [0, 0.52, 0.1], rot: [0, 360, 0, 270], hold: 0.3 }),
    ],
    contacts: [
      ...kneesDown(0, 0.56),
      ...kneesDown(1.08, 1.2),
      { limb: 'kL', from: 2.14, to: 3.3, at: [0, 0.055, 0.2], y: 'floor' },
      { limb: 'kR', from: 2.14, to: 3.3, at: [0, 0.055, 0], y: 'floor' },
    ],
  },
);

// ---------------------------------------------------------------- 360s and sets

/** pins moved across the floor */
const moved = (cs: Contact[], dx: number, dz: number): Contact[] => cs.map((c) => (c.at ? { ...c, at: [c.at[0] + dx, c.at[1], c.at[2] + dz] as V3 } : c));

interface Spin {
  id: string;
  name: string;
  view: number;
  still: number;
  /** keys up to the last push off the toes, then the take-off key's time, arms and trunk */
  entry: Key[];
  contacts: Contact[];
  lift: number;
  up: Pose;
  /** heading at the take-off, at the landing, and where the feet leave from and land */
  h0: number;
  h1: number;
  from: V3;
  to: V3;
  flight: number;
  /** legs at the start of the flight (a kick leg on its way in) */
  legs?: Pose;
}
/** a straight jump with a turn: arms pull in to the chest as the feet leave, open to stop the spin, soft landing */
function spin(o: Spin): Motion {
  const { lift, flight, h0, h1, to } = o;
  const at = (f: number) => lift + f * flight;
  const h = (f: number) => h0 + (h1 - h0) * f;
  const land = lift + flight;
  const air = (9.81 * flight * flight) / 8 - 0.045;
  const down = (p: Pose): Pose => shift(turned(p, h1), to[0], 0, to[2]);
  return {
    id: o.id,
    name: o.name,
    view: o.view,
    tilt: 10,
    speed: 0.48,
    still: o.still,
    keys: [
      ...o.entry,
      key(lift, LIFT, o.up, { pos: [o.from[0], (o.up.pos ?? [0, 1.09, 0])[1], o.from[2]], rot: [h0, ...(o.up.rot ?? [0, 0, 0, 0]).slice(1)] as Pose['rot'], air }),
      key(at(0.2), LIFT, WRAP, o.legs ?? {}, { rot: [h(0.14), 0, 0, 0], ch: [0, 0, 6] }),
      key(at(0.5), LIFT, WRAP, { rot: [h(0.52), 0, 0, 0], ch: [0, 0, 0] }),
      key(at(0.76), LIFT, WRAP, { rot: [h(0.87), 0, 0, 0], ch: [0, 0, -2] }),
      key(land, down(TOUCH), { land: true }),
      key(land + 0.08, down(CATCH)),
      key(land + 0.28, down(ABSORB)),
      key(land + 0.95, down(STAND), { hold: 0.25 }),
    ],
    contacts: [
      ...o.contacts,
      ...moved(feetTurned(land, land + 0.08, h1, true), to[0], to[2]),
      ...moved(feetTurned(land + 0.1, land + 1.2, h1), to[0], to[2]),
    ],
  };
}

/** where the feet stand after the half-turn pivot on the ball of the left foot */
const PIVOT: V3 = [0.24, 0, 0.296];
const afterPivot = (p: Pose, deg: number): Pose => shift(turned(p, deg), PIVOT[0], 0, PIVOT[2]);

/** a clip that goes on into the shoulder roll of the ground library: squat down where it stands, roll over the right shoulder, stand up */
function intoShoulderRoll(m: Motion, view: number): Motion {
  const roll = GROUND.find((r) => r.id === 'shoulder-roll')!;
  const last = m.keys.at(-1)!;
  // here the roll's 5 cm mat starts just ahead of the toes: the feet push off the floor, hands and back land on the mat
  const dy = -0.05;
  const dz = 0.039;
  const sit = last.t + (last.hold ?? 0) + 0.75;
  const spun = last.rot![0];
  const keys = roll.keys.map((k): Key => ({
    ...k,
    t: sit + k.t - (k.t > 0 ? 0.15 : 0),
    ...(k.t === 0 ? { hold: 0.15 } : {}),
    ...(k.pos ? { pos: [k.pos[0], k.pos[1] + (k.t < 0.5 ? dy : 0), k.pos[2] + dz] as V3 } : {}),
    ...(k.rot ? { rot: [k.rot[0] + spun, k.rot[1], k.rot[2], k.rot[3]] as Pose['rot'] } : {}),
  }));
  const contacts = (roll.contacts ?? [])
    .filter((c) => c.from > 0)
    .map((c): Contact => ({
      ...c,
      from: sit + c.from - 0.15,
      to: sit + c.to - 0.15,
      ...(typeof c.y === 'number' && c.from < 1 ? { y: c.y + dy } : {}),
      ...(c.at ? { at: [c.at[0], c.at[1], c.at[2] + dz] as V3 } : {}),
    }));
  return {
    ...m,
    view,
    props: [{ kind: 'mat', z: 1.28, w: 1.3, d: 2.06, h: 0.05 }],
    keys: [...m.keys, ...keys],
    contacts: [...(m.contacts ?? []).map((c) => (c.to > last.t ? { ...c, to: sit + 0.35 } : c)), ...contacts],
  };
}

const SETS: Motion[] = [
  // the half turn on the left foot runs straight into the dip and on into the jump
  spin({
    id: 'pivot-540',
    name: 'Half-turn pivot into a 540',
    view: 24,
    still: 9,
    entry: [
      key(0, STAND, { hold: 0.25 }),
      // wind up a little to the right, weight onto the left foot
      key(0.46, STAND, { pos: [0.07, 0.95, 0.02], rot: [-16, 4, 0, 0], hpL: [16, 0, 0], knL: 20, anL: 8, hpR: [10, 0, 0], knR: 40, anR: -12, toR: 30, shL: [70, 70, 0], shR: [70, 60, 0], elL: 30, elR: 20, ch: [0, 0, -12], nk: [0, 0, -8] }),
      // turning on the ball of the left foot, the right leg swings round in front
      key(0.7, STAND, { pos: [0.14, 0.97, 0.16], rot: [82, 3, 0, 0], hpL: [6, 0, 0], knL: 12, anL: -10, toL: 24, hpR: [46, 10, 0], knR: 74, anR: -14, toR: 0, shL: [70, 90, 0], shR: [60, 60, 0], elL: 24, elR: 24, ch: [0, 0, 10], nk: [0, 0, 24] }),
      // the right foot comes down beside it, the knees already bending
      key(0.94, afterPivot(STAND, 166), sym({ hp: [36, 0, 0], kn: 44, an: 12, sh: [10, 40, 0], el: 14 }), { pos: [0.24, 0.89, 0.33], rot: [166, 9, 0, 0], sp: [4, 0, 0], ch: [0, 0, 2], nk: [0, 0, 10] }),
      key(1.12, afterPivot(DIP, 182), { rot: [182, 18, 0, 0], ch: [0, 0, 0], nk: [4, 0, 0] }),
      key(1.26, afterPivot(DRIVE, 188), { ch: [-4, 0, 10] }),
      // the upper body turns a quarter while the toes are still down
      key(1.33, afterPivot(PUSH, 198), { ch: [-4, 0, 24], sp: [1, 0, 12], nk: [-6, 0, 20] }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.46, at: [0.12, 0.08, 0], y: 'floor', flat: true },
      { limb: 'fR', from: 0, to: 0.36, at: [-0.12, 0.08, 0], y: 'floor', flat: true },
      { limb: 'fR', from: 0.36, to: 0.5, at: [-0.12, 0.022, 0.148], y: 'floor', on: 'toes' },
      { limb: 'fL', from: 0.5, to: 0.86, at: [0.12, 0.022, 0.148], y: 'floor', on: 'toes' },
      ...moved(feetTurned(0.94, 1.12, 180), PIVOT[0], PIVOT[2]),
      ...moved(feetTurned(1.12, 1.28, 180, true), PIVOT[0], PIVOT[2]),
    ],
    lift: 1.37,
    up: { ch: [-4, 0, 22], sp: [0, 0, 12], nk: [-6, 0, 24] },
    h0: 212,
    h1: 720,
    from: [PIVOT[0], 0, PIVOT[2] - 0.06],
    to: PIVOT,
    flight: 0.66,
  }),
  // the arms swing out and up in a wide circle, then snap in; the spin drifts back a little
  spin({
    id: 'backward-360',
    name: 'Big-swing 360 travelling backward',
    view: 40,
    still: 7,
    entry: [
      key(0, STAND, { hold: 0.25 }),
      key(0.55, DIP, sym({ hp: [46, 0, 0], kn: 58, an: 14, sh: [14, 60, 0], el: 8 }), { pos: [0, 0.85, -0.07], rot: [-6, 11, 0, 0], sp: [4, 0, 0], ch: [0, 0, -10] }),
      // arms open wide on the way up
      key(0.74, DRIVE, sym({ hp: [36, 0, 0], kn: 48, sh: [84, 88, 0], el: 4 }), { pos: [0, 0.94, -0.03], rot: [-2, 6, 0, 0], ch: [-4, 0, -4] }),
      key(0.84, PUSH, sym({ hp: [14, 0, 0], kn: 24, sh: [134, 80, 0], el: 6 }), { pos: [0, 1.03, 0], rot: [6, 0, 0, 0], ch: [-4, 0, 6] }),
    ],
    contacts: [...feetFlat(0, 0.6), ...feetToes(0.6, 0.79)],
    lift: 0.89,
    up: { ...sym({ sh: [160, 60, 0], el: 8 }), ch: [-6, 0, 10], rot: [0, -5, 0, 0] },
    h0: 18,
    h1: 360,
    from: [0, 0, -0.02],
    to: [0, 0, -0.42],
    flight: 0.58,
  }),
  // the front-full set: right arm high, left arm a little low, kept there through the dip and the push; then the roll the
  // set leads into, the right shoulder driving across toward the left leg
  intoShoulderRoll(spin({
    id: 'set-arm-360',
    name: 'Set-arm 360, then a shoulder roll',
    view: 20,
    still: 8,
    entry: [
      key(0, STAND, { hold: 0.2 }),
      key(0.6, STAND, { shR: [168, 14, 0], elR: 4, shL: [44, 74, 0], elL: 6, hdL: 0.1, hdR: 0.1, ch: [-2, 0, -6], hold: 0.3 }),
      key(1.32, DIP, { rot: [-10, 16, 0, 0], shR: [156, 14, 0], elR: 8, shL: [36, 80, 0], elL: 8, sp: [6, 0, 0], ch: [0, 0, -12], nk: [-4, 0, 6] }),
      key(1.46, DRIVE, { rot: [-4, 8, 0, 0], shR: [164, 6, 0], elR: 8, shL: [52, 86, 0], elL: 6, ch: [-4, 0, -2] }),
      key(1.53, PUSH, { rot: [4, 2, 0, 0], shR: [170, 0, 0], elR: 8, shL: [62, 90, 0], elL: 6, ch: [-4, 0, 8] }),
    ],
    contacts: [...feetFlat(0, 1.32), ...feetToes(1.32, 1.48)],
    lift: 1.57,
    up: { shR: [172, -6, 0], elR: 10, shL: [66, 90, 0], elL: 14, ch: [-4, 0, 12] },
    h0: 16,
    h1: 360,
    from: [0, 0, 0.08],
    to: [0, 0, 0],
    flight: 0.58,
  }), 34),
  {
    // jump as high as possible with the arms by the ears, tuck only at the top, land almost on the take-off spot
    id: 'high-backflip',
    name: 'High backflip, arms up before the tuck',
    view: 90,
    tilt: 6,
    speed: 0.42,
    still: 5,
    keys: [
      ...BACK_FULL.keys.filter((k) => k.t < 0.9),
      key(0.95, STAND, sym({ hp: [-4, 0, 0], kn: 0, an: -30, to: 14, sh: [174, 0, 0], el: 2 }), { pos: [0, 1.14, -0.04], rot: [0, -5, 0, 0], sp: [0, 0, 0], ch: [-6, 0, 0], nk: [-8, 0, 0], air: 0.7 }),
      // still rising: long body, arms by the ears
      key(1.12, STAND, sym({ hp: [-4, 0, 0], kn: 2, an: -38, to: 0, sh: [174, 0, 0], el: 2, hd: 0.1 }), { rot: [0, -26, 0, 0], sp: [-2, 0, 0], ch: [-8, 0, 0], nk: [-10, 0, 0] }),
      // at the top the knees come up to the arms
      key(1.27, sym({ hp: [66, 0, 0], kn: 82, an: -32, sh: [138, 6, 0], el: 14, hd: 0.3 }), { rot: [0, -74, 0, 0], sp: [8, 0, 0], ch: [2, 0, 0], nk: [-8, 0, 0] }),
      key(1.41, BALL, { rot: [0, -182, 0, 0], nk: [-4, 0, 0] }),
      key(1.52, BALL, { rot: [0, -270, 0, 0], nk: [-6, 0, 0] }),
      key(1.64, sym({ hp: [64, 0, 0], kn: 72, an: -10, sh: [98, 28, 0], el: 20, hd: 0.3 }), { rot: [0, -326, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] }),
      key(1.76, sym({ hp: [38, 0, 0], kn: 40, an: 12, to: 0, sh: [84, 22, 0], el: 14 }), { pos: [0, 0.88, -0.14], rot: [0, -354, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
      key(2.0, sym({ hp: [76, 0, 0], kn: 88, an: 26, sh: [78, 16, 0] }), { pos: [0, 0.72, -0.18], rot: [0, -342, 0, 0], sp: [10, 0, 0], nk: [-10, 0, 0] }),
      key(2.62, STAND, { pos: [0, 0.98, -0.12], rot: [0, -360, 0, 0], hold: 0.3 }),
    ],
    contacts: [...feetFlat(0, 0.66), ...feetToes(0.66, 0.84), ...feetFlat(1.76, 2.92, -0.12)],
  },
];

// ---------------------------------------------------------------- the J-step: right step, left foot planted at 45 degrees, kick
/** the planted left foot: ankle, and the ball of the foot (toes turned out 45 degrees) */
const JUMP_FOOT: V3 = [0.16, 0.08, 1.0];
const JUMP_BALL: V3 = [0.265, 0.022, 1.105];
/** the push-off key comes at J_UP */
const J_UP = 1.3;
const jStep: Key[] = [
  key(0, STAND_STEP, { hold: 0.2 }),
  // step out with the right (kicking) leg, arms forward
  key(0.42, STAND, { pos: [0, 0.965, 0.13], rot: [0, 4, 0, 0], hpR: [32, 0, 0], knR: 42, anR: 4, hpL: [-7, 0, 0], knL: 4, anL: 6, shL: [50, 6, 0], shR: [50, 6, 0], elL: 12, elR: 12 }),
  key(0.58, STAND, { pos: [-0.02, 0.945, 0.33], rot: [2, 2, 0, 0], hpR: [16, 0, 0], knR: 6, anR: 8, hpL: [-12, 0, 0], knL: 30, anL: -24, toL: 46, shL: [84, 8, 0], shR: [84, 8, 0], elL: 8, elR: 8 }),
  key(0.7, STAND, { pos: [-0.02, 0.94, 0.49], rot: [8, 3, 0, 0], hpR: [4, 0, 0], knR: 10, anR: 8, hpL: [18, 0, -4], knL: 62, anL: 4, toL: 0, shL: [62, 8, 0], shR: [62, 8, 0], elL: 10, elR: 10 }),
  // over the right foot, the left leg swings through, the arms start down
  key(0.8, STAND, { pos: [-0.02, 0.945, 0.62], rot: [14, 4, 0, 0], hpR: [-6, 0, 0], knR: 8, anR: 12, hpL: [32, 0, -10], knL: 44, anL: 6, toL: 0, shL: [34, 8, 0], shR: [34, 8, 0], elL: 10, elR: 10 }),
  // the left foot plants turned out, arms swung back, chest a little behind the hips
  key(0.98, STAND, { pos: [0.02, 0.915, 0.83], rot: [30, -2, 0, 0], hpL: [24, 0, -14], knL: 12, anL: 6, hpR: [-14, 0, 0], knR: 30, anR: -24, toR: 46, shL: [-48, 4, 0], shR: [-48, 4, 0], elL: 8, elR: 8, sp: [0, 0, 0], ch: [0, 0, -4] }),
  // the left knee loads as the right leg starts through
  key(1.14, STAND, { pos: [0.1, 0.865, 0.95], rot: [44, -2, 0, 0], hpL: [26, 0, 0], knL: 46, anL: 20, hpR: [30, 0, 0], knR: 96, anR: 0, toR: 0, shL: [42, 10, 0], shR: [42, 10, 0], elL: 10, elR: 10, ch: [0, 0, 0] }),
  // arms and kicking leg go up together
  key(1.23, STAND, { pos: [0.13, 0.93, 0.98], rot: [48, -6, 0, 0], hpL: [18, 0, 0], knL: 40, anL: -4, toL: 24, hpR: [66, -8, 0], knR: 36, anR: -20, shL: [104, 14, 0], shR: [104, -6, 0], elL: 8, elR: 8, ch: [-4, 0, 4], nk: [-4, 0, 4] }),
];
const jContacts: Contact[] = [
  { limb: 'fR', from: 0, to: 0.22, at: [-0.12, 0.08, 0], y: 'floor', flat: true },
  { limb: 'fL', from: 0, to: 0.44, at: [0.12, 0.08, 0], y: 'floor', flat: true },
  { limb: 'fL', from: 0.44, to: 0.62, at: [0.12, 0.022, 0.148], y: 'floor', on: 'toes' },
  { limb: 'fR', from: 0.58, to: 0.86, at: [-0.1, 0.08, 0.52], y: 'floor', flat: true },
  { limb: 'fR', from: 0.86, to: 0.99, at: [-0.1, 0.022, 0.668], y: 'floor', on: 'toes' },
  { limb: 'fL', from: 0.98, to: 1.16, at: JUMP_FOOT, y: 'floor', flat: true, yaw: 45 },
  { limb: 'fL', from: 1.16, to: 1.27, at: JUMP_BALL, y: 'floor', on: 'toes' },
];
/** both arms and the right leg high at the push-off */
const J_LIFT: Pose = pose(STAND, sym({ el: 8, hd: 0.15 }), {
  pos: [0.15, 1.0, 1.0],
  rot: [54, -10, 0, 0],
  hpL: [4, 0, 0],
  knL: 22,
  anL: -30,
  toL: 26,
  hpR: [104, -14, 0],
  knR: 10,
  anR: -30,
  toR: 0,
  shL: [150, 14, 0],
  shR: [146, -12, 0],
  sp: [0, 0, 0],
  ch: [-8, 0, 6],
  nk: [-8, 0, 8],
});

/**
 * A turn about one tilted axis: the body turns by `deg` about an axis leaning `tilt` degrees to the right of the
 * figure, so the head swings back and to the right and comes up again in front (at most 2 x tilt from upright),
 * never over the top. Added to a heading, as [heading, salto, roll, twist].
 */
function offAxis(heading: number, tilt: number, deg: number): [number, number, number, number] {
  const r = Math.PI / 180;
  const [c, s] = [Math.cos(deg * r), Math.sin(deg * r)];
  const [ax, ay] = [-Math.sin(tilt * r), Math.cos(tilt * r)];
  // the matrix of the turn, of which only the body's up axis (u) and its right-to-left and front axes are needed
  const u = [ax * ay * (1 - c), c + ay * ay * (1 - c), ax * s];
  const left = [c + ax * ax * (1 - c), ax * ay * (1 - c), -ay * s];
  const front = [ay * s, -ax * s, c];
  const roll = Math.asin(u[0]);
  const salto = Math.atan2(u[2], u[1]);
  // the direction the hips would face without twist, to read the twist from
  const f0 = [0, -Math.sin(salto), Math.cos(salto)];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let twist = Math.atan2(-dot(left, f0), dot(front, f0)) / r;
  while (twist < deg - 180) twist += 360;
  while (twist > deg + 180) twist -= 360;
  return [heading, salto / r, roll / r, twist];
}

const J_SPOT: V3 = [0.24, 0, 1.0];
const J_STEPS: Motion[] = [
  // a plain 360 off the J-step: arms and leg up together, then everything pulls in
  spin({
    id: 'j-step-360',
    name: 'J-step power 360',
    view: 84,
    still: 9,
    entry: jStep,
    contacts: jContacts,
    lift: J_UP,
    up: J_LIFT,
    legs: { hpR: [70, -4, 0], knR: 60, anR: -30, hpL: [4, 0, 0], knL: 6 },
    h0: 58,
    h1: 405,
    from: [0.15, 0, 1.0],
    to: J_SPOT,
    flight: 0.58,
  }),
  {
    // the J-step with only the kick: leg and arms rise together, the left heel lifts, and the leg comes down again
    id: 'j-step-kick',
    name: 'J-step kick',
    view: 84,
    tilt: 8,
    speed: 0.5,
    still: 8,
    keys: [
      ...jStep,
      key(1.38, J_LIFT, { pos: [0.15, 0.99, 1.01], rot: [50, -8, 0, 0], hpL: [-6, 0, 0], knL: 6, anL: -12, toL: 24, hpR: [116, -16, 0], knR: 4 }),
      // the leg swings down beside the standing leg, the arms open
      key(1.72, STAND, { pos: [0.14, 0.965, 1.0], rot: [47, 0, 0, 0], hpL: [2, 0, 0], knL: 8, anL: 6, hpR: [40, 0, 0], knR: 62, anR: -2, toR: 0, shL: [104, 40, 0], shR: [104, 30, 0], elL: 14, elR: 14 }),
      key(2.05, STAND, { pos: [0.09, 0.96, 1.07], rot: [45, 0, 0, 0], hpL: [6, 0, 0], knL: 12, anL: 6, hpR: [8, 0, 0], knR: 20, anR: 8, shL: [40, 50, 0], shR: [40, 50, 0] }),
      key(2.5, turned(STAND, 45), { pos: [0.075, 0.98, 1.085], hold: 0.3 }),
    ],
    contacts: [
      ...jContacts.slice(0, 6),
      { limb: 'fL', from: 1.18, to: 1.46, at: JUMP_BALL, y: 'floor', on: 'toes' },
      { limb: 'fL', from: 1.62, to: 2.8, at: JUMP_FOOT, y: 'floor', flat: true, yaw: 45 },
      { limb: 'fR', from: 2.05, to: 2.8, at: [-0.01, 0.08, 1.17], y: 'floor', flat: true, yaw: 45 },
    ],
  },
  {
    // half cork: the kick leans the body well back off the jump leg, it turns about that tilted line slightly
    // tucked and comes back up without going over, landing on the jump foot and then the other
    id: 'half-cork',
    name: 'Half cork',
    view: 84,
    tilt: 8,
    speed: 0.42,
    still: 10,
    keys: [
      ...jStep,
      key(J_UP, J_LIFT, { rot: [50, -12, 0, 6], air: 0.42 }),
      key(1.42, sym({ sh: [120, 24, 0], el: 40, hd: 0.3 }), { rot: offAxis(48, 32, 52), hpR: [92, -8, 0], knR: 26, anR: -34, hpL: [16, 0, 0], knL: 20, anL: -32, toL: 0, sp: [4, 0, 0], ch: [0, 0, 4], nk: [-6, 0, 8] }),
      key(1.55, WRAP, sym({ hp: [58, 2, 0], kn: 74, an: -34 }), { rot: offAxis(48, 35, 122), sp: [10, 0, 0], ch: [6, 0, 0], nk: [0, 0, 8] }),
      key(1.67, WRAP, sym({ hp: [54, 2, 0], kn: 70, an: -34 }), { rot: offAxis(48, 34, 196), sp: [10, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 10] }),
      // open, eyes on the floor, the left leg reaches down
      key(1.78, sym({ sh: [92, 50, 0], el: 24, hd: 0.3 }), { rot: offAxis(48, 26, 256), hpL: [36, 0, 0], knL: 26, anL: -10, hpR: [46, 0, 0], knR: 66, anR: -20, sp: [6, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 8] }),
      key(1.9, STAND, { pos: [0.52, 0.9, 1.06], rot: offAxis(48, 12, 304), hpL: [22, 0, 0], knL: 30, anL: 8, hpR: [54, 0, 0], knR: 84, anR: 6, shL: [88, 60, 0], shR: [88, 60, 0], elL: 18, elR: 18, sp: [4, 0, 0], nk: [-10, 0, 0], land: true }),
      key(2.02, STAND, { pos: [0.54, 0.83, 1.06], rot: [48, 8, 0, 312], hpL: [44, 0, 0], knL: 58, anL: 20, hpR: [42, 0, 0], knR: 56, anR: 14, shL: [84, 50, 0], shR: [84, 50, 0], elL: 16, elR: 16, sp: [8, 0, 0], nk: [-10, 0, 0] }),
      key(2.28, sym({ hp: [66, 0, 0], kn: 80, an: 22, to: 0, sh: [76, 30, 0], el: 14 }), { pos: [0.54, 0.74, 1.0], rot: [48, 14, 0, 312], sp: [10, 0, 0], ch: [0, 0, 0], nk: [-12, 0, 0] }),
      key(2.9, STAND, { pos: [0.54, 0.98, 1.08], rot: [48, 0, 0, 312], hold: 0.3 }),
    ],
    contacts: [
      ...jContacts,
      { limb: 'fL', from: 1.9, to: 3.2, at: [0.66, 0.08, 1.08], y: 'floor', flat: true, yaw: 0 },
      { limb: 'fR', from: 2.02, to: 3.2, at: [0.42, 0.08, 1.08], y: 'floor', flat: true, yaw: 0 },
    ],
  },
];

// ---------------------------------------------------------------- the finished corkscrew off other entries
const CORK = skill('corkscrew').keys.filter((k) => k.t >= 0.8);
const CORK_UP = 0.8;
const CORK_LAND = 1.46;
/**
 * The corkscrew's flight and landing, turned to a heading and moved: from the take-off at `up` (given by the entry's
 * own key) to a landing at `to` after `flight` seconds. twoFeet: both feet land together.
 */
function corkFlight(o: { heading: number; up: number; flight: number; to: V3; h?: number; twoFeet?: boolean; end?: number }): { keys: Key[]; contacts: Contact[]; land: number } {
  const land = o.up + o.flight;
  const y = o.h ? o.h - PRESS : 0;
  const base = CORK.find((k) => k.t === CORK_LAND)!.pos!;
  const keys = CORK.filter((k) => k.t > CORK_UP).map((k): Key => {
    const t = k.t < CORK_LAND ? o.up + ((k.t - CORK_UP) / (CORK_LAND - CORK_UP)) * o.flight : land + (k.t - CORK_LAND);
    const rot = k.rot && ([k.rot[0] + o.heading, k.rot[1], k.rot[2], k.rot[3]] as Pose['rot']);
    const q = k.pos && turnPt([k.pos[0] - base[0], k.pos[1], k.pos[2] - base[2]], o.heading);
    const both = o.twoFeet && k.t === CORK_LAND ? sym({ hp: [36, 0, 0], kn: 40, an: 8, to: 0 }) : {};
    return { ...k, t, ...(rot ? { rot } : {}), ...(q ? { pos: [q[0] + o.to[0], q[1] + y, q[2] + o.to[2]] as V3 } : {}), ...both };
  });
  const end = land + 1.39;
  return {
    land,
    keys,
    contacts: [
      { limb: 'fL', from: land, to: end, y: y + 0.08, flat: true },
      { limb: 'fR', from: o.twoFeet ? land : land + 0.08, to: end, y: y + 0.08, flat: true },
    ],
  };
}

const matCork = corkFlight({ heading: 54, up: J_UP, flight: 0.74, to: [1.3, 0, 0.82], h: 0.2 });
J_STEPS.push({
  // the J-step cork thrown to the side onto a crash mat: chest back and up, the jump foot lands first
  id: 'crash-mat-corkscrew',
  name: 'Corkscrew onto a crash mat',
  view: -36,
  tilt: 10,
  speed: 0.42,
  still: 11,
  props: [{ kind: 'mat', x: 1.55, z: 0.85, w: 1.8, d: 2.0, h: 0.2 }],
  keys: [...jStep, key(J_UP, J_LIFT, { rot: [54, -14, 0, 4], air: 0.64 }), ...matCork.keys],
  contacts: [...jContacts, ...matCork.contacts],
});

// the J-step as a hop on the bed: both feet turn about 50 degrees on the way to the bounce
const HOP_SPOT: V3 = [0, 0, 0.2];
const onHop = (p: Pose, deg: number): Pose => shift(turned(p, deg), 0, 0, HOP_SPOT[2]);
const bedCork = corkFlight({ heading: 60, up: SPRING, flight: 0.9, to: [0.2, 0, -0.05], twoFeet: true });
/** corkscrew: a fast 360 on the spot */
const FAST_360: Lead = {
  land: 1.23,
  spun: [360, 0, 0, 0],
  bed: [[0, 0.03], [0.42, 0.14], [0.62, 0], [1.23, 0]],
  keys: [
    key(0, shift(STAND, 0, 0, -0.4), { hold: 0.2 }),
    key(0.42, shift(DIP, 0, 0, -0.4), sym({ hp: [42, 0, 0], kn: 52, an: 14, sh: [10, 50, 0], el: 10 }), { pos: [0, 0.87, -0.45], rot: [-6, 9, 0, 0], sp: [4, 0, 0], ch: [0, 0, -12] }),
    key(0.56, PUSH, sym({ sh: [100, 40, 0], el: 14 }), { pos: [0, 1.03, -0.38], rot: [6, 2, 0, 0], ch: [-2, 0, 6] }),
    key(0.62, LIFT, sym({ sh: [130, 20, 0], el: 20 }), { pos: [0, 1.08, -0.38], rot: [16, 0, 0, 0], ch: [-2, 0, 10], air: 0.42 }),
    key(0.76, LIFT, WRAP, { rot: [76, 0, 0, 0], ch: [0, 0, 4] }),
    key(0.93, LIFT, WRAP, { rot: [204, 0, 0, 0], ch: [0, 0, 0] }),
    key(1.08, LIFT, WRAP, { rot: [312, 0, 0, 0], ch: [0, 0, -2] }),
    key(1.23, TOUCH, sym({ sh: [40, 40, 0], el: 30 }), { pos: [0, 1.0, -0.43], rot: [358, 2, 0, 0], land: true }),
  ],
  contacts: [...feetFlat(0, 0.44, -0.4), ...feetToes(0.44, 0.54, -0.4), ...feetToes(1.23, 1.27, -0.4)],
};
J_STEPS.push(withLead({
  // first a fast 360; then both arms go up and over the left shoulder, the right leg follows them, the feet land together
  id: 'trampoline-corkscrew',
  name: 'Fast 360, then the corkscrew, on a trampoline',
  view: -30,
  tilt: 14,
  speed: 0.45,
  still: 11,
  props: TRAMP,
  bed: bounceBed(bedCork.land, bedCork.land + 1.39),
  keys: [
    key(0, shift(STAND, 0, 0, -0.4), { hold: 0.2 }),
    key(0.42, shift(DIP, 0, 0, -0.4), sym({ hp: [36, 0, 0], kn: 44, an: 12, sh: [-30, 0, 0] }), { pos: [0, 0.89, -0.45], rot: [0, 8, 0, 0], sp: [4, 0, 0] }),
    key(0.56, PUSH, sym({ sh: [90, 0, 0], el: 14 }), { pos: [0, 1.03, -0.35], rot: [4, 4, 0, 0] }),
    key(0.62, LIFT, sym({ sh: [110, 0, 0], el: 12 }), { pos: [0, 1.08, -0.31], rot: [10, 2, 0, 0], air: 0.26 }),
    key(0.86, LIFT, sym({ sh: [60, 24, 0], el: 14, hp: [8, 0, 0], kn: 10 }), { rot: [34, 0, 0, 0] }),
    key(BOUNCE, onHop(TOUCH, 50), sym({ sh: [-10, 10, 0], el: 10 }), { land: true }),
    key(1.24, onHop(BED_LOW, 52)),
    key(1.38, onHop(PUSH, 54), sym({ hp: [18, 0, 0], kn: 26, sh: [112, 6, 0], el: 8 }), { pos: [0, 1.0, 0.18], ch: [0, 0, 6] }),
    key(SPRING, LIFT, { pos: [0, 1.1, 0.18], rot: [60, -10, 0, 6], shL: [156, 34, 0], shR: [160, -26, 0], elL: 10, elR: 14, hpR: [18, -6, 0], knR: 6, ch: [-8, 0, 14], sp: [0, 0, 6], nk: [-12, 0, 12], air: 0.89 }),
    key(1.58, LIFT, { rot: [60, -44, -8, 26], shL: [150, 34, 0], shR: [150, -26, 0], elL: 16, elR: 20, hpR: [70, -12, 0], knR: 8, hpL: [4, 0, 0], ch: [-8, 0, 10], sp: [0, 0, 4], nk: [-14, 0, 12] }),
    ...bedCork.keys,
  ],
  contacts: [
    ...feetFlat(0, 0.44, -0.4),
    ...feetToes(0.44, 0.54, -0.4),
    ...moved(feetTurned(BOUNCE, 1.12, 50, true), 0, HOP_SPOT[2]),
    ...moved(feetTurned(1.14, 1.28, 50), 0, HOP_SPOT[2]),
    ...moved(feetTurned(1.28, 1.38, 50, true), 0, HOP_SPOT[2]),
    ...bedCork.contacts,
  ],
}, FAST_360, 0.42));

// ---------------------------------------------------------------- cart full off the cartwheel
/** where the feet land out of the left-hand-first cartwheel, and which way the figure faces there */
const CART_FEET: V3 = [1.88, 0, 0.08];
const CART_FACE = -58;
/** a pose standing upright after the cartwheel's full roll: a lean `s` forward, facing `tw` */
const afterCart = (p: Pose, tw: number): Pose => {
  const q = turned(p, tw);
  const s = p.rot?.[1] ?? 0;
  const r = (tw * Math.PI) / 180;
  return { ...shift(q, CART_FEET[0], 0, CART_FEET[2]), rot: [0, s * Math.cos(r), 360 + s * Math.sin(r), tw] };
};
const cartSpin = spin({
  id: '',
  name: '',
  view: 0,
  still: 0,
  entry: [],
  contacts: [],
  lift: 2.7,
  up: { ch: [-4, 0, 14], sp: [0, 0, 6], nk: [-6, 0, 16] },
  h0: CART_FACE + 18,
  h1: CART_FACE + 360,
  from: [0, 0, 0],
  to: [0, 0, 0],
  flight: 0.58,
});

const CARTS: Motion[] = [
  onto(skill('cart-full'), {
    id: 'crash-mat-cart-full',
    name: 'Cart full onto a crash mat',
    land: 2.4,
    h: 0.3,
    dx: 0.85,
    air: 0.55,
    flight: 0.69,
    props: [{ kind: 'mat', x: 3.3, z: 0, w: 1.75, d: 1.8, h: 0.3 }],
  }),
  {
    // cartwheel with the left hand first, both feet down, a calm dip and a standing 360 to the left
    id: 'cartwheel-360',
    name: 'Cartwheel into a standing 360',
    view: 'front',
    tilt: 8,
    speed: 0.48,
    still: 14,
    keys: [
      ...RO_KEYS.filter((k) => k.t <= 1.45),
      key(1.6, sym({ hp: [30, 4, 0], kn: 34, an: 10, sh: [160, 20, 0], el: 14, pr: 0, wr: [0, 0], hd: 0.15 }), { pos: [1.76, 0.94, 0], rot: [0, 0, 340, -58], sp: [4, 0, 0], ch: [2, 0, 0], nk: [-6, 0, 0] }),
      key(1.8, sym({ hp: [44, 2, 0], kn: 52, an: 16, sh: [130, 40, 0], el: 14 }), { pos: [1.86, 0.9, 0.04], rot: [0, 2, 355, -58], sp: [6, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 0] }),
      // up again, the arms coming down
      key(2.12, afterCart(STAND, CART_FACE), sym({ hp: [10, 0, 0], kn: 14, an: 6, sh: [50, 50, 0], el: 14 }), { pos: [1.9, 0.965, 0.05] }),
      key(2.42, afterCart(DIP, CART_FACE - 6), { ch: [0, 0, -10] }),
      key(2.58, afterCart(DRIVE, CART_FACE - 2), { ch: [-4, 0, 0] }),
      key(2.66, afterCart(PUSH, CART_FACE + 6), { ch: [-4, 0, 10], sp: [1, 0, 6], nk: [-6, 0, 10] }),
      ...cartSpin.keys.map((k): Key => ({ ...k, ...afterCart({ ...k, pos: turnPt(k.pos ?? [0, 0.98, 0], -(k.rot?.[0] ?? 0)), rot: [0, k.rot?.[1] ?? 0, 0, 0] }, k.rot?.[0] ?? 0), ...(k.pos ? {} : { pos: undefined }) })),
    ],
    contacts: [
      ...RO_CONTACTS,
      ...moved(feetTurned(1.62, 2.44, CART_FACE), CART_FEET[0], CART_FEET[2]),
      ...moved(feetTurned(2.44, 2.62, CART_FACE, true), CART_FEET[0], CART_FEET[2]),
      ...moved(cartSpin.contacts ?? [], CART_FEET[0], CART_FEET[2]),
    ],
  },
];

// ---------------------------------------------------------------- shoulder rolls with the turn built in
/** the finished shoulder roll (right shoulder to left hip) on its 5 cm mat, and foot heights on it */
const ROLL = GROUND.find((m) => m.id === 'shoulder-roll')!;
const ON_MAT = { flat: 0.13, ball: 0.072 };
/** the left foot's ball stays here for the turn into the roll, and here for the turn out of it */
const IN_BALL: V3 = [0.16, 0, 0.108];
const OUT_BALL: V3 = [0.19, 0, 1.53];
/** where the pelvis is when the ball of the left foot lies at (x, z) in the figure's own axes from it */
const overBall = (ball: V3, x: number, z: number, y: number, deg: number): V3 => {
  const q = turnPt([x, 0, z], deg);
  return [ball[0] - q[0], y, ball[2] - q[2]];
};
/** ankle of the left (side 1) or right (side -1) foot, `apart` between the feet, the left ball on `ball` */
const ankleAt = (ball: V3, side: 1 | -1, apart: number, deg: number): V3 => {
  const q = overBall(ball, side === 1 ? 0 : apart, 0.148, ON_MAT.flat, deg);
  return q;
};

/**
 * A turn to the left on the ball of the left foot down into the squat, the shoulder roll, and a half turn on the
 * left foot on the way up with the arms wrapping in. `pre` = degrees turned before the roll.
 */
function turnRoll(id: string, name: string, pre: 90 | 180, view: number): Motion {
  // the roll's own clock starts at `at`
  const at = pre === 180 ? 1.0 : 0.72;
  const into: Key[] =
    pre === 180
      ? [
          key(0, STAND, { pos: overBall(IN_BALL, 0.12, 0.148, 1.03, -180), rot: [-180, 0, 0, 0], hold: 0.15 }),
          key(0.36, STAND, { pos: overBall(IN_BALL, 0.07, 0.17, 0.99, -188), rot: [-188, 6, 0, 0], hpL: [20, 0, 0], knL: 26, anL: 10, hpR: [20, 0, 0], knR: 50, anR: 2, toR: 10, shL: [40, 60, 0], shR: [60, 50, 0], elL: 24, elR: 24, ch: [0, 0, -10], nk: [0, 0, -6] }),
          key(0.62, STAND, { pos: overBall(IN_BALL, 0.03, 0.19, 0.95, -100), rot: [-100, 8, 0, 0], hpL: [26, 0, 0], knL: 40, anL: -8, toL: 26, hpR: [54, 6, 0], knR: 84, anR: -4, toR: 0, shL: [40, 50, 0], shR: [70, 30, 0], elL: 30, elR: 30, sp: [4, 0, 0], ch: [4, 0, 8], nk: [0, 0, 18] }),
          key(0.88, ROLL_SQUAT, sym({ hp: [72, 6, -2], kn: 82, an: 10, sh: [70, 14, 0], el: 20 }), { pos: overBall(IN_BALL, 0.12, 0.22, 0.79, -20), rot: [-20, 18, 0, 0], ch: [6, 0, 4], nk: [-4, 0, 8] }),
        ]
      : [
          key(0, ROLL_SQUAT, { pos: overBall(IN_BALL, 0.16, 0.208, 0.52, -90), rot: [-90, 32, 0, 0], hold: 0.2 }),
          // light on the right foot, turning on the ball of the left one, still low
          key(0.42, ROLL_SQUAT, sym({ sh: [80, 14, 0] }), { pos: overBall(IN_BALL, 0.1, 0.2, 0.6, -56), rot: [-56, 28, 0, 0], hpL: [96, 6, -2], knL: 114, anL: 4, toL: 26, hpR: [116, 8, 0], knR: 142, anR: 22, ch: [8, 0, 10], nk: [-4, 0, 14] }),
        ];
  const roll = ROLL.keys
    .filter((k) => k.t <= 1.62)
    .map((k): Key => {
      const { hold: _h, ...q } = k;
      return { ...q, t: q.t + at + (q.t ? 0 : 0.04) };
    });
  const T = (t: number) => t + at;
  const up: Key[] = [
    // left hip, then the left foot under the body: the turn out has already begun
    key(T(1.84), sym({ hp: [128, 8, -6], kn: 146, an: 28, to: 0, sh: [92, 10, 0], el: 26 }), { pos: [-0.01, 0.26, 1.18], rot: [14, 347, 0, 4], sp: [22, 0, 0], ch: [16, 0, 6], nk: [6, 0, 10] }),
    key(T(2.08), WRAP, sym({ sh: [50, 24, 26], el: 84 }), { pos: overBall(OUT_BALL, 0.1, 0.27, 0.47, 50), rot: [50, 384, 0, 0], hpL: [116, 6, -4], knL: 130, anL: 12, toL: 20, hpR: [122, 10, 0], knR: 142, anR: 24, sp: [12, 0, 0], ch: [10, 0, 10], nk: [-4, 0, 16] }),
    // up over the left foot, spinning on its ball, the right foot stepping round
    key(T(2.32), WRAP, { pos: overBall(OUT_BALL, 0.05, 0.21, 0.76, 118), rot: [118, 376, 0, 0], hpL: [70, 4, 0], knL: 84, anL: -4, toL: 28, hpR: [94, 8, 0], knR: 124, anR: 12, sp: [6, 0, 0], ch: [6, 0, 8], nk: [-6, 0, 14] }),
    key(T(2.56), sym({ hp: [46, 2, 0], kn: 56, an: 12, to: 0, sh: [40, 40, 10], el: 80, hd: 0.4 }), { pos: overBall(OUT_BALL, 0.11, 0.2, 0.9, 172), rot: [172, 370, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0], nk: [-6, 0, 4] }),
    key(T(3.05), STAND, { pos: overBall(OUT_BALL, 0.12, 0.148, 1.03, 180), rot: [180, 360, 0, 0], hold: 0.35 }),
  ];
  const end = T(3.4);
  const foot = (limb: 'fL' | 'fR', from: number, to: number, side: 1 | -1, ball: V3, deg: number, apart: number): Contact => ({ limb, from, to, at: ankleAt(ball, side, apart, deg), y: ON_MAT.flat, flat: true });
  const width = pre === 180 ? 0.24 : 0.32;
  return {
    id,
    name,
    view,
    tilt: 12,
    speed: 0.5,
    still: pre === 180 ? 7 : 5,
    props: [{ kind: 'mat', x: 0.12, z: 0.9, w: 1.7, d: 2.9, h: 0.05 }],
    keys: [...into, ...roll, ...up],
    contacts: [
      foot('fL', 0, pre === 180 ? 0.36 : 0.22, 1, IN_BALL, -pre, width),
      foot('fR', 0, pre === 180 ? 0.3 : 0.22, -1, IN_BALL, -pre, width),
      { limb: 'fL', from: pre === 180 ? 0.36 : 0.22, to: at - 0.02, at: [IN_BALL[0], ON_MAT.ball, IN_BALL[2]], y: ON_MAT.ball, on: 'toes' },
      { limb: 'fL', from: at, to: T(0.5), at: [0.16, ON_MAT.flat, -0.04], y: ON_MAT.flat, flat: true },
      { limb: 'fR', from: at - 0.06, to: T(0.5), at: [-0.16, ON_MAT.flat, -0.04], y: ON_MAT.flat, flat: true },
      { limb: ['fL', 'fR'], from: T(0.5), to: T(0.84), y: ON_MAT.ball, on: 'toes' },
      ...(ROLL.contacts ?? []).filter((c) => c.limb === 'hL' || c.limb === 'hR' || c.limb === 'trunk').map((c): Contact => ({ ...c, from: T(c.from), to: T(c.to) })),
      { limb: 'fL', from: T(1.84), to: T(2.0), at: [0.16, ON_MAT.flat, 1.385], y: ON_MAT.flat, flat: true },
      { limb: 'fR', from: T(1.84), to: T(1.98), y: ON_MAT.flat, flat: true },
      { limb: 'fL', from: T(2.0), to: T(2.54), at: [OUT_BALL[0], ON_MAT.ball, OUT_BALL[2]], y: ON_MAT.ball, on: 'toes' },
      foot('fL', T(2.58), end, 1, OUT_BALL, 180, 0.24),
      foot('fR', T(2.56), end, -1, OUT_BALL, 180, 0.24),
    ],
  };
}

const ROLLS: Motion[] = [
  // the back full's path on the ground: half the turn before the roll, half on the way up
  turnRoll('half-turned-shoulder-roll', 'Half-turned shoulder roll', 180, 60),
  // the cart full's path on the ground: from a squat, a quarter turn in and a half turn out
  turnRoll('turning-shoulder-roll', 'Turning shoulder roll', 90, 60),
];

// ---------------------------------------------------------------- the same twists with both hands down
/**
 * A low, tucked wheel to the right, right hand first, turning left all the way: travels along -x (turned to `heading`),
 * the right hand at the origin, the left hand beyond it. Times count from the moment the right hand takes weight.
 */
const HAND_R: V3 = [0, 0.03, -0.06];
const HAND_L: V3 = [-0.42, 0.03, 0.04];
interface Hands {
  id: string;
  name: string;
  heading: number;
  view: Motion['view'];
  still: number;
  /** when the right hand takes weight */
  at: number;
  /** when it is set down (before `at` from a squat) */
  set: number;
  entry: Key[];
  exit: Key[];
  /** twist over the hands: right hand loaded, turning over, left hand down, right hand off, left hand off */
  twist: [number, number, number, number, number];
  /** when the left hand lets go */
  pull?: number;
  contacts: Contact[];
}
function doubleHand(o: Hands): Motion {
  const legs = (hp: number, kn: number): Pose => sym({ hp: [hp, 14, 0], kn, an: -28, to: 0 });
  const [a, b, c, d, e] = o.twist;
  const middle: Key[] = [
    key(0, legs(102, 108), { hpR: [112, 14, 0], knR: 134, anR: -8, anL: -14, pos: [0.34, 0.8, 0], rot: [0, 0, -110, a], sp: [16, 0, 0], ch: [14, 0, 0], nk: [-6, 0, 0], shR: [137.4, 37.1, 42.4], elR: 36, prR: 59.4, wrR: [61.4, -30], shL: [150, 60, -60], elL: 10, prL: 119.6, wrL: [102.3, 14.5] }),
    key(0.13, legs(92, 100), { pos: [0.08, 0.96, 0], rot: [0, 0, -148, b], sp: [10, 0, 0], ch: [8, 0, 0], nk: [-10, 0, 0], shR: [133.1, 49.9, 8.2], elR: 40, prR: 96.3, wrR: [65.5, -30], shL: [150.5, 100.7, -90.3], elL: 29 }),
    key(0.23, legs(90, 104), { pos: [-0.12, 1.0, 0], rot: [0, 0, -174, c], sp: [8, 0, 0], ch: [6, 0, 0], shR: [163.5, 87.4, -40.9], elR: 30, prR: 91.7, wrR: [73.3, -24.1], shL: [125.6, 105, -103.3], elL: 40 }),
    key(0.35, legs(92, 104), { pos: [-0.36, 0.95, 0], rot: [0, 0, -208, d], sp: [8, 0, 0], ch: [6, 0, 0], shR: [120, 60, 20], elR: 100, prR: 40, wrR: [60, 0], shL: [138, 69.8, -66.6], elL: 47, prL: 109.1, wrL: [58.5, -1.6] }),
    key(0.44, legs(92, 100), { pos: [-0.54, 0.86, 0], rot: [0, 0, -242, e], sp: [10, 0, 0], ch: [8, 0, 0], nk: [-6, 0, 0], shR: [90, 30, 20], elR: 80, prR: 20, wrR: [0, 0], shL: [120, 50, 0], elL: 86, prL: 40, wrL: [70, 0] }),
  ];
  const turnAll = (k: Key): Key => ({ ...k, t: k.t + o.at, ...(k.pos ? { pos: turnPt(k.pos, o.heading) } : {}), ...(k.rot ? { rot: [k.rot[0] + o.heading, k.rot[1], k.rot[2], k.rot[3]] } : {}) });
  const contacts: Contact[] = [
    ...o.contacts,
    { limb: 'hR', from: o.set - o.at, to: 0.3, at: HAND_R, y: 'surface', flat: true },
    { limb: 'hL', from: 0.2, to: o.pull ?? 0.42, at: HAND_L, y: 'surface', flat: true },
  ];
  return {
    id: o.id,
    name: o.name,
    view: o.view,
    tilt: 8,
    speed: 0.42,
    still: o.still,
    keys: [...o.entry, ...middle, ...o.exit].map(turnAll),
    contacts: contacts.map((q): Contact => ({ ...q, from: q.from + o.at, to: q.to + o.at, ...(q.at ? { at: turnPt(q.at, o.heading) } : {}) })),
  };
}
/** a pose upright in the wheel's frame: facing `tw`, leaning `lean` forward, after `rolls` full rolls to the right */
const facing = (p: Pose, tw: number, lean: number, at: V3, rolls = 0): Pose => {
  const r = (tw * Math.PI) / 180;
  return { ...p, pos: at, rot: [0, lean * Math.cos(r), lean * Math.sin(r) - 360 * rolls, tw] };
};
/** both feet flat under a figure facing `tw`, `apart` between them, the middle between the ankles at (x, z) */
const feetFacing = (from: number, to: number, tw: number, x: number, z: number, apart = 0.24): Contact[] =>
  ([['fL', 1], ['fR', -1]] as const).map(([limb, side]) => {
    const q = turnPt([(side * apart) / 2, 0.08, 0], tw);
    return { limb, from, to, at: [q[0] + x, 0.08, q[2] + z] as V3, y: 'floor', flat: true };
  });

const HANDS: Motion[] = [
  doubleHand({
    // jump back over the left shoulder: half a turn on the way to the hands, right hand first, then the left takes
    // the weight, and the feet come round to face the front again
    id: 'double-hand-back-full',
    name: 'Double-hand back full',
    heading: -90,
    view: 60,
    still: 6,
    at: 1.3,
    set: 1.28,
    twist: [-72, -28, 8, 48, 76],
    entry: [
      key(-1.3, facing(STAND, -270, 0, [0.74, 0.98, 0]), { hold: 0.25 }),
      key(-0.6, DIP, facing({}, -276, 16, [0.8, 0.8, 0]), { shL: [10, 30, 0], shR: [-20, 60, 0], elL: 24, elR: 14, ch: [0, 0, -14], nk: [-4, 0, -6] }),
      // the arms swing up and round to the left, the chest turns first
      key(-0.38, DRIVE, facing({}, -262, 2, [0.74, 0.92, 0]), { shL: [80, 60, 0], shR: [84, 0, 20], elL: 24, elR: 20, sp: [0, 0, 8], ch: [-4, 0, 18], nk: [-6, 0, 20] }),
      key(-0.27, PUSH, facing({}, -236, -14, [0.64, 1.0, 0]), { shL: [120, 60, 0], shR: [120, 0, 20], elL: 20, elR: 16, sp: [0, 0, 10], ch: [-4, 0, 24], nk: [-10, 0, 26] }),
      key(-0.13, sym({ hp: [50, 8, 0], kn: 70, an: -30 }), { pos: [0.5, 0.96, 0], rot: [0, 0, -58, -152], shR: [120, 30, 34], elR: 24, prR: 56, wrR: [54, -26], shL: [130, 60, -30], elL: 20, prL: 80, wrL: [60, 0], sp: [6, 0, 6], ch: [6, 0, 14], nk: [-10, 0, 20] }),
    ],
    exit: [
      key(0.6, sym({ hp: [90, 6, 0], kn: 94, an: 26, sh: [80, 30, 10], el: 40, pr: 0, wr: [0, 0] }), { pos: [-0.8, 0.76, 0], rot: [0, 0, -322, 88], sp: [12, 0, 0], ch: [6, 0, 0], nk: [-10, 0, 0] }),
      key(0.8, sym({ hp: [92, 6, 0], kn: 104, an: 24, sh: [78, 20, 0], el: 16 }), facing({}, 90, 28, [-0.96, 0.62, 0], 1), { sp: [10, 0, 0], ch: [4, 0, 0], nk: [-14, 0, 0] }),
      key(1.45, facing(STAND, 90, 0, [-0.9, 0.98, 0], 1), { hold: 0.35 }),
    ],
    contacts: [...feetFacing(-1.3, -0.44, -270, 0.74, 0), ...(feetTurned(-0.44, -0.24, -270, true).map((q) => ({ ...q, at: [q.at![0] + 0.74, q.at![1], q.at![2]] as V3 }))), ...feetFacing(0.62, 1.8, 90, -0.9, 0)],
  }),
  doubleHand({
    // from a deep squat round the right hand, out to the front and side; the left hand catches beyond it and pulls
    // the last half turn, back down into the squat
    id: 'double-hand-cart-full',
    name: 'Double-hand cart full',
    heading: 30,
    view: 60,
    still: 5,
    at: 1.3,
    set: 0.75,
    pull: 0.37,
    twist: [-60, -14, 28, 72, 124],
    entry: [
      key(-1.3, facing(ROLL_SQUAT, -90, 32, [0.66, 0.47, 0]), { hold: 0.25 }),
      // the right hand goes down in front and to the side
      key(-0.55, ROLL_SQUAT, facing({}, -92, 66, [0.52, 0.5, 0.02]), { sp: [22, 0, 0], ch: [20, 0, -8], nk: [-14, 0, 0], shR: [100, 0, 0], elR: 30, prR: 60, wrR: [70, 0], shL: [34, 60, 0], elL: 50 }),
      // hips up off both feet
      key(-0.2, sym({ hp: [122, 10, -4], kn: 96, an: -4, to: 34 }), facing({}, -82, 92, [0.45, 0.69, 0.01]), { sp: [22, 0, 0], ch: [20, 0, 0], nk: [-10, 0, 0], shR: [120, 20, 20], elR: 30, prR: 60, wrR: [66, -20], shL: [70, 90, 0], elL: 30, prL: 60, wrL: [40, 0] }),
    ],
    exit: [
      key(0.55, WRAP, sym({ hp: [100, 10, 0], kn: 126, an: -20 }), { pos: [-0.68, 0.77, 0], rot: [0, 0, -292, 196], sp: [16, 0, 0], ch: [10, 0, 6], nk: [-4, 0, 10] }),
      key(0.66, sym({ hp: [86, 8, -2], kn: 112, an: 4, sh: [70, 44, 20], el: 70, hd: 0.3 }), { pos: [-0.78, 0.68, 0], rot: [0, 0, -332, 246], sp: [14, 0, 0], ch: [8, 0, 2], nk: [-6, 0, 4] }),
      key(0.75, sym({ hp: [96, 8, -4], kn: 108, an: 16, to: 0, sh: [80, 40, 0], el: 40, hd: 0.2 }), { pos: [-0.84, 0.59, 0], rot: [0, 0, -360, 268], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-8, 0, 0] }),
      key(0.98, facing(ROLL_SQUAT, 270, 32, [-0.86, 0.47, 0], 1), sym({ sh: [84, 14, 0] }), { hold: 0.4 }),
      key(1.85, facing(STAND, 270, 0, [-0.92, 0.98, 0], 1), { hold: 0.35 }),
    ],
    contacts: [
      ...feetFacing(-1.3, -0.4, -90, 0.6, 0, 0.32),
      ...feetTurned(-0.4, -0.08, -90, true).map((q): Contact => ({ ...q, at: [q.at![0] + 0.6, q.at![1], q.at![2] * 1.33] })),
      ...feetFacing(0.76, 2.2, 270, -0.92, 0, 0.32),
    ],
  }),
];

// ---------------------------------------------------------------- over a padded barrier
/**
 * Rolling across a barrier the body lies along it, head to the left of the travel, so its long axis tips over a
 * heading 90 degrees left of the travel: rot = [travel + 90, tip, side lean, twist]. Upright, the figure then faces
 * twist + 90 degrees left of the travel; tipped flat, twist 0 is chest down, 90 right side down, 180 on the back.
 */
const flatRot = (travel: number, tip: number, side: number, twist: number): Pose['rot'] => [travel + 90, tip, side, twist];
/** a plain [heading, lean] rotation written the same way */
const uprightRot = (travel: number, heading: number, lean: number): Pose['rot'] => {
  const r = Math.PI / 180;
  const twist = heading - travel - 90;
  const [x, y, z] = [Math.sin(lean * r) * Math.sin(twist * r), Math.cos(lean * r), Math.sin(lean * r) * Math.cos(twist * r)];
  return flatRot(travel, Math.atan2(z, y) / r, Math.asin(x) / r, twist);
};
const SOLES = 0.08;

/** waist-high barrier across the way of the cart full, 60 cm wide and 1.2 m long, and the mat beyond it */
const WAIST = { x: 0.05, z: 0.3, w: 1.2, d: 0.6, h: 0.92 };
/** the ball of the left foot the figure turns on beside the barrier */
const SIDE_BALL: V3 = [0.12, 0, -0.17];
const BARRIERS: Motion[] = [
  {
    // side-on to the barrier: the right shoulder wraps in, its elbow goes down on the pad, both feet jump, and the
    // body rolls across the right shoulder and the back and twists off the far side onto the feet
    id: 'barrier-cart-full',
    name: 'Cart full over a padded barrier',
    view: 104,
    tilt: 12,
    speed: 0.48,
    still: 6,
    props: [
      { kind: 'box', ...WAIST, soft: true },
      { kind: 'mat', x: 0.05, z: 1.45, w: 1.5, d: 1.6, h: 0.1 },
    ],
    keys: [
      key(0, STAND, { pos: overBall(SIDE_BALL, 0.12, 0.148, 0.98, -90), rot: uprightRot(0, -90, 0), shL: [40, 80, 0], elL: 70, prL: 40, hold: 0.3 }),
      // turning in on the ball of the left foot, the right foot stepping round, the right arm reaching across
      key(0.56, STAND, { pos: overBall(SIDE_BALL, 0.07, 0.16, 0.96, -46), rot: uprightRot(0, -46, 8), hpL: [16, 0, 0], knL: 24, anL: -8, toL: 26, hpR: [38, 6, 0], knR: 72, anR: 10, shL: [60, 50, 0], elL: 60, shR: [84, 10, 10], elR: 60, ch: [2, 0, 16], nk: [0, 0, 14] }),
      // right elbow on the pad, knees loading
      key(0.95, STAND, { pos: [0, 0.89, -0.29], rot: uprightRot(0, -4, 37), hpL: [64, 4, 0], knL: 48, anL: 14, toL: 0, hpR: [64, 4, 0], knR: 48, anR: 14, toR: 0, sp: [10, 0, 6], ch: [10, 0, 16], nk: [-8, 0, 10], shL: [104, 24, 10], elL: 96, prL: 40, shR: [78, -10, 20], elR: 100, prR: 40 }),
      key(1.12, STAND, { pos: [-0.01, 0.875, -0.29], rot: uprightRot(0, 0, 38), hpL: [70, 4, 0], knL: 58, anL: 19, hpR: [70, 4, 0], knR: 58, anR: 19, sp: [10, 0, 6], ch: [10, 0, 16], nk: [-8, 0, 10], shL: [108, 24, 10], elL: 104, prL: 40, shR: [84, -10, 24], elR: 108 }),
      // jump off both feet, the hips go up over the elbow
      key(1.21, STAND, sym({ hp: [58, 4, 0], kn: 38, an: -8, to: 26 }), { pos: [-0.03, 0.97, -0.23], rot: flatRot(0, 14, -44, -82), sp: [11, 0, 6], ch: [11, 0, 16], nk: [-2, 0, 14], shL: [94, 24, 20], elL: 110, prL: 40, shR: [74, -10, 24], elR: 110, prR: 40 }),
      key(1.3, STAND, { pos: [-0.08, 1.06, -0.16], rot: flatRot(0, 32, -48, -62), hpL: [46, 4, 0], knL: 16, anL: -30, toL: 20, hpR: [46, 4, 0], knR: 16, anR: -30, toR: 20, sp: [12, 0, 6], ch: [12, 0, 16], nk: [4, 0, 20], shL: [80, 24, 30], elL: 116, shR: [64, -10, 24], elR: 110 }),
      key(1.44, WRAP, sym({ hp: [70, 6, 0], kn: 70, an: -34, to: 0 }), { pos: [-0.2, 1.24, 0.0], rot: flatRot(0, 80, -44, 10), sp: [16, 0, 0], ch: [14, 0, 8], nk: [18, 0, 24] }),
      // right shoulder down on the pad, legs folding over the top
      key(1.6, WRAP, sym({ hp: [92, 6, 0], kn: 98, an: -32 }), { pos: [-0.32, 1.22, 0.14], rot: flatRot(0, 108, -28, 92), sp: [18, 0, 0], ch: [14, 0, 4], nk: [24, 0, 20] }),
      // across the back
      key(1.78, WRAP, sym({ hp: [96, 6, 0], kn: 92, an: -30 }), { pos: [-0.36, 1.08, 0.32], rot: flatRot(0, 98, -14, 186), sp: [16, 0, 0], ch: [12, 0, 0], nk: [22, 0, 10] }),
      // left side, the legs reach out over the far edge
      key(1.96, WRAP, sym({ hp: [76, 6, 0], kn: 58, an: -22 }), { pos: [-0.3, 1.08, 0.54], rot: flatRot(0, 70, 2, 272), sp: [10, 0, 0], ch: [8, 0, 4], nk: [6, 0, 14] }),
      // twisting off: feet down, chest turning back toward the barrier
      key(2.12, sym({ hp: [46, 4, 0], kn: 40, an: -8, sh: [54, 30, 30], el: 90, hd: 0.4 }), { pos: [-0.16, 1.08, 0.86], rot: flatRot(0, 34, 6, 352), sp: [6, 0, 0], ch: [4, 0, 4], nk: [-4, 0, 10] }),
      key(2.28, sym({ hp: [42, 4, 0], kn: 44, an: 10, sh: [78, 40, 0], el: 30, hd: 0.2 }), { pos: [-0.06, 0.98, 1.14], rot: uprightRot(0, 516, 12), sp: [6, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0] }),
      key(2.52, sym({ hp: [70, 4, 0], kn: 82, an: 24, sh: [78, 26, 0], el: 26 }), { pos: [-0.02, 0.85, 1.27], rot: uprightRot(0, 524, 16), sp: [8, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
      key(3.15, STAND, sym({ sh: [6, 60, 0] }), { pos: [0, 1.06, 1.19], rot: uprightRot(0, 524, 0), hold: 0.35 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.36, at: [0.268, SOLES, -0.17], y: 'floor', flat: true },
      { limb: 'fR', from: 0, to: 0.32, at: [0.268, SOLES, -0.41], y: 'floor', flat: true },
      { limb: 'fL', from: 0.36, to: 0.84, at: [0.12, 0.022, -0.17], y: 'floor', on: 'toes' },
      { limb: 'fL', from: 0.9, to: 1.14, at: [0.12, SOLES, -0.318], y: 'floor', flat: true },
      { limb: 'fR', from: 0.84, to: 1.14, at: [-0.12, SOLES, -0.318], y: 'floor', flat: true },
      { limb: ['fL', 'fR'], from: 1.14, to: 1.28, y: 'floor', on: 'toes' },
      { limb: 'eR', from: 0.94, to: 1.4, at: [-0.01, WAIST.h + 0.01, 0.22], y: WAIST.h + 0.01 },
      { limb: 'trunk', from: 1.56, to: 1.96, y: WAIST.h - 0.03 },
      { limb: ['fL', 'fR'], from: 2.28, to: 3.5, y: 0.16, flat: true },
    ],
  },
];

/** hip-high barrier for the cork; the body crosses it a little diagonally, toward the far corner */
const HIP = { x: -0.05, z: 0.25, w: 1.2, d: 0.5, h: 0.78 };
const CROSS = 20;
/** the J-step turned to run along the barrier, its take-off beside the near edge */
const ALONG = -96;
const J_OFF: V3 = [-0.52, 0, -0.44];
const alongIt = (p: V3): V3 => {
  const q = turnPt([p[0] - 0.15, p[1], p[2] - 1.0], ALONG);
  return [q[0] + J_OFF[0], q[1], q[2] + J_OFF[2]];
};
BARRIERS.push({
  // J-step along the barrier, the kick goes over it with a bent leg, the chest turns in and the back lands on the pad;
  // the body rolls on to the left across the top and off the far side, the jump foot down first
  id: 'barrier-corkscrew',
  name: 'Corkscrew over a padded barrier',
  view: 100,
  tilt: 12,
  speed: 0.46,
  still: 11,
  props: [
    { kind: 'box', ...HIP, soft: true },
    { kind: 'mat', x: -0.05, z: 1.28, w: 1.5, d: 1.5, h: 0.1 },
  ],
  keys: [
    ...jStep.map((k): Key => ({ ...k, pos: alongIt(k.pos ?? [0, 0.98, 0]), rot: uprightRot(CROSS, (k.rot?.[0] ?? 0) + ALONG, k.rot?.[1] ?? 0), ...(k.t === 1.23 ? { hpR: [88, -4, 0], knR: 94, anR: -10 } : {}) })),
    key(J_UP, J_LIFT, { pos: alongIt([0.15, 1.0, 1.0]), rot: uprightRot(CROSS, 56 + ALONG, -12), hpR: [118, -6, 0], knR: 50, air: 0.08 }),
    // the chest turns in, the hips rise over the edge
    key(1.43, WRAP, { rot: flatRot(CROSS, 52, 0, -146), hpR: [112, 0, 0], knR: 26, anR: -34, hpL: [16, 0, 0], knL: 26, anL: -32, toL: 0, shL: [80, 24, 30], shR: [80, 20, 30], elL: 80, elR: 80, sp: [6, 0, 4], ch: [4, 0, 14], nk: [4, 0, 16] }),
    // back on the pad
    key(1.58, WRAP, { pos: [-0.36, 0.95, 0.2], rot: flatRot(CROSS, 92, -4, -122), hpR: [92, 4, 0], knR: 40, hpL: [58, 4, 0], knL: 60, anL: -30, sp: [10, 0, 0], ch: [8, 0, 6], nk: [14, 0, 10], land: true }),
    // over the left side
    key(1.74, WRAP, sym({ hp: [78, 4, 0], kn: 64, an: -28 }), { pos: [-0.27, 0.95, 0.43], rot: flatRot(CROSS, 94, -2, -48), sp: [8, 0, 0], ch: [6, 0, 6], nk: [6, 0, 12] }),
    // chest down, the legs reach for the mat beyond
    key(1.9, WRAP, sym({ hp: [48, 4, 0], kn: 78, an: -14 }), { pos: [-0.16, 0.97, 0.7], rot: flatRot(CROSS, 66, 4, 34), sp: [6, 0, 0], ch: [4, 0, 6], nk: [-4, 0, 12] }),
    key(2.03, sym({ sh: [64, 30, 20], el: 70, hd: 0.3 }), { pos: [-0.08, 1.0, 0.92], rot: flatRot(CROSS, 32, 6, 98), hpL: [50, 0, 0], knL: 54, anL: 0, hpR: [60, 0, 0], knR: 86, anR: -4, sp: [6, 0, 0], ch: [2, 0, 2], nk: [-8, 0, 6] }),
    key(2.16, STAND, sym({ sh: [80, 44, 0], el: 26, hd: 0.2 }), { pos: [-0.04, 0.98, 1.1], rot: uprightRot(CROSS, CROSS + 236, 10), hpL: [28, 0, 0], knL: 32, anL: 10, hpR: [60, 0, 0], knR: 88, anR: 8, sp: [4, 0, 0], nk: [-10, 0, 0] }),
    key(2.26, STAND, sym({ sh: [78, 36, 0], el: 20 }), { pos: [-0.03, 0.92, 1.14], rot: uprightRot(CROSS, CROSS + 242, 13), hpL: [46, 0, 0], knL: 56, anL: 18, hpR: [48, 0, 0], knR: 58, anR: 16, sp: [6, 0, 0], nk: [-10, 0, 0] }),
    key(2.5, sym({ hp: [64, 0, 0], kn: 78, an: 24, sh: [74, 24, 0], el: 16 }), { pos: [-0.02, 0.86, 1.16], rot: uprightRot(CROSS, CROSS + 244, 15), sp: [8, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
    key(3.15, STAND, { pos: [-0.04, 1.06, 1.14], rot: uprightRot(CROSS, CROSS + 244, 0), hold: 0.35 }),
  ],
  contacts: [
    ...jContacts.map((c): Contact => ({ ...c, ...(c.at ? { at: alongIt(c.at) } : {}), ...(c.yaw !== undefined ? { yaw: c.yaw + ALONG } : {}) })),
    { limb: 'trunk', from: 1.56, to: 1.65, y: HIP.h - 0.03 },
    // onto the chest, the hands under it, pushing off the pad
    { limb: 'trunk', from: 1.65, to: 1.88, y: HIP.h + 0.03 },
    { limb: 'hL', from: 1.74, to: 1.89, at: [0.08, HIP.h + 0.03, 0.42], y: HIP.h + 0.03, flat: false },
    { limb: 'hR', from: 1.78, to: 1.95, at: [0.17, HIP.h + 0.03, 0.47], y: HIP.h + 0.03, flat: false },
    { limb: 'fL', from: 2.16, to: 3.5, y: 0.16, flat: true },
    { limb: 'fR', from: 2.27, to: 3.5, y: 0.16, flat: true },
  ],
});

export const STEPS_FULL: Motion[] = [...MATS, ...TRAMPOLINE, ...SETS, ...J_STEPS, ...CARTS, ...ROLLS, ...HANDS, ...BARRIERS];
