/** Motions of single flip steps: backflip, side flip, front flip, flash kick, round-off backflip. */
import { key, mirrorContacts, mirrored, mirrorKeys, pose, STAND, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose, V3 } from '../types';
import {
  ABSORB,
  BALL,
  BLOCK_Z,
  blockContacts,
  CATCH,
  DIP,
  feetFlat,
  feetToes,
  hurdle,
  hurdleContacts,
  LIFT,
  PUSH,
  RO_CONTACTS,
  RO_KEYS,
  shift,
  STRETCH,
  TOUCH,
} from './flips.ts';
import { GROUND } from './ground.ts';

export const STEPS_FLIP: Motion[] = [];

// ---------------------------------------------------------------- standing backflips onto a mat or the trampoline

/** dip, arm swing and drive up to the take-off of a standing backflip at t0 + 0.95 (feet at z 0) */
const backTakeoff = (t0: number, air: number): Key[] => [
  key(t0, STAND, { hold: 0.35 }),
  key(t0 + 0.62, STAND, sym({ hp: [72, 0, 0], kn: 88, an: 22, sh: [-55, 0, 0], el: 12 }), { pos: [0, 0.72, -0.02], rot: [0, 18, 0, 0], sp: [8, 0, 0], nk: [4, 0, 0] }),
  key(t0 + 0.82, STAND, sym({ hp: [30, 0, 0], kn: 34, an: -18, to: 30, sh: [120, 0, 0], el: 10 }), { pos: [0, 0.96, -0.04], rot: [0, 2, 0, 0], sp: [3, 0, 0], ch: [-4, 0, 0], nk: [-6, 0, 0] }),
  key(t0 + 0.95, STAND, sym({ hp: [-4, 0, 0], kn: 0, an: -30, to: 10, sh: [170, 0, 0], el: 6 }), { pos: [0, 1.12, -0.05], rot: [0, -8, 0, 0], ch: [-8, 0, 0], nk: [-12, 0, 0], air }),
];
const backTakeoffFeet = (t0: number): Contact[] => [
  { limb: ['fL', 'fR'], from: t0, to: t0 + 0.66, y: 'floor', flat: true },
  { limb: ['fL', 'fR'], from: t0 + 0.66, to: t0 + 0.84, y: 'floor', on: 'toes' },
];
/** the backflip in the air, from take-off at t for T seconds: knees in, tight through the top, open toward the floor */
const KNEES_IN: Pose = pose(sym({ hp: [72, 0, 0], kn: 82, an: -30, to: 0, sh: [150, 0, 0], el: 10, hd: 0.3 }), { rot: [0, -78, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-16, 0, 0] });
const OPEN_BACK: Pose = pose(sym({ hp: [62, 0, 0], kn: 72, an: -10, sh: [100, 30, 0], el: 20, hd: 0.3 }), { rot: [0, -302, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] });
const LAND_BACK: Pose = pose(sym({ hp: [42, 0, 0], kn: 42, an: 12, sh: [82, 22, 0], el: 14 }), { pos: [0, 0.87, -0.36], rot: [0, -354, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-6, 0, 0] });
const SINK_BACK: Pose = pose(LAND_BACK, sym({ hp: [78, 0, 0], kn: 88, an: 26, sh: [78, 16, 0] }), { pos: [0, 0.72, -0.37], rot: [0, -342, 0, 0], sp: [10, 0, 0], nk: [-10, 0, 0] });
const STAND_BACK: Pose = pose(STAND, sym({ hp: [2, 0, 0] }), { pos: [0, 0.98, -0.2], rot: [0, -360, 0, 0] });

/** the crash mat behind the feet of a standing backflip */
const CRASH = { kind: 'mat' as const, z: -1.2, w: 1.6, d: 2.0, h: 0.3 };

STEPS_FLIP.push({
  // from flat ground, no bounce: a strong arm swing, up and a little back, tuck, open and land on a thick crash mat
  id: 'backflip-crash-mat',
  name: 'Backflip onto a crash mat',
  view: 90,
  tilt: 8,
  speed: 0.45,
  still: 5,
  props: [CRASH],
  keys: [
    ...backTakeoff(0, 0.5),
    key(1.15, KNEES_IN),
    key(1.32, BALL, { rot: [0, -192, 0, 0], nk: [-6, 0, 0] }),
    key(1.48, OPEN_BACK, { rot: [0, -300, 0, 0] }),
    key(1.64, shift(LAND_BACK, 0, 0.3, -0.5), { land: true }),
    key(1.9, shift(SINK_BACK, 0, 0.3, -0.5)),
    key(2.55, shift(STAND_BACK, 0, 0.3, -0.48), { hold: 0.35 }),
  ],
  contacts: [...backTakeoffFeet(0), { limb: ['fL', 'fR'], from: 1.64, to: 2.9, y: 'surface', flat: true }],
});

STEPS_FLIP.push({
  // one easy bounce, then the bed throws a high single backflip: straight up, tuck, spot the bed, open early and land
  // on the spot the feet left
  id: 'trampoline-back-tuck',
  name: 'High backflip on a trampoline',
  view: 90,
  tilt: 14,
  speed: 0.45,
  still: 8,
  props: [{ kind: 'trampoline' }],
  bed: [[0, 0.03], [0.5, 0.12], [0.72, 0], [1.24, 0], [1.46, 0.2], [1.74, 0], [2.7, 0], [2.92, 0.2], [3.6, 0.03]],
  keys: [
    key(0, STAND, { hold: 0.25 }),
    key(0.5, DIP, sym({ hp: [46, 0, 0], kn: 56, an: 14, sh: [-40, 0, 0] }), { pos: [0, 0.85, -0.06], rot: [0, 10, 0, 0] }),
    key(0.66, PUSH, sym({ sh: [110, 0, 0] }), { pos: [0, 1.03, 0.05] }),
    key(0.72, LIFT, sym({ sh: [130, 0, 0] }), { pos: [0, 1.09, 0.06], air: 0.32 }),
    key(1.24, TOUCH, sym({ sh: [60, 0, 0] }), { land: true }),
    // the bed goes deep under bent knees, arms swinging down and back
    key(1.46, DIP, sym({ hp: [52, 0, 0], kn: 64, an: 16 }), { pos: [0, 0.83, -0.08], rot: [0, 12, 0, 0] }),
    key(1.66, PUSH, { pos: [0, 1.03, 0.05] }),
    // thrown straight up: arms overhead, chest up, only a slight lean back
    key(1.74, LIFT, { pos: [0, 1.12, 0.04], rot: [0, -6, 0, 0], ch: [-8, 0, 0], nk: [-10, 0, 0], air: 0.95 }),
    key(1.98, KNEES_IN, sym({ hp: [58, 0, 0], kn: 66 }), { rot: [0, -58, 0, 0] }),
    key(2.18, BALL, { rot: [0, -170, 0, 0], nk: [-6, 0, 0] }),
    key(2.34, BALL, { rot: [0, -272, 0, 0], nk: [-4, 0, 0] }),
    // open early, eyes on the bed
    key(2.5, OPEN_BACK, sym({ hp: [46, 0, 0], kn: 50 }), { rot: [0, -330, 0, 0] }),
    key(2.7, shift(LAND_BACK, 0, 0.02, 0.18), sym({ hp: [30, 0, 0], kn: 32, an: 6 }), { rot: [0, -354, 0, 0], land: true }),
    key(2.92, shift(SINK_BACK, 0, 0.06, 0.16), sym({ hp: [62, 0, 0], kn: 74, an: 20 }), { rot: [0, -346, 0, 0] }),
    key(3.6, shift(STAND_BACK, 0, 0, 0.2), { hold: 0.35 }),
  ],
  contacts: [
    ...feetFlat(0, 0.46),
    ...feetToes(0.48, 0.62),
    ...feetToes(1.24, 1.3),
    ...feetFlat(1.32, 1.5),
    ...feetToes(1.52, 1.64),
    { limb: ['fL', 'fR'], from: 2.7, to: 3.95, y: 'floor', flat: true },
  ],
});

// ---------------------------------------------------------------- flash kicks: the legs part on the way down

STEPS_FLIP.push({
  // a full-height backflip, tucked over the top; on the way down the right leg kicks through in front and the left
  // stays behind, the kicking foot lands first and the trailing foot follows under the hips
  id: 'flash-kick-late-split',
  name: 'Flash kick',
  view: 90,
  tilt: 6,
  speed: 0.42,
  still: 7,
  keys: [
    ...backTakeoff(0, 0.52),
    key(1.16, KNEES_IN),
    key(1.34, BALL, { rot: [0, -186, 0, 0], nk: [-6, 0, 0] }),
    // coming down: the split starts, the top half stays tight
    key(1.48, sym({ sh: [70, 24, 0], el: 50, hd: 0.5 }), { rot: [0, -268, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-6, 0, 0], hpR: [126, 0, 0], knR: 40, anR: -36, hpL: [62, 0, 0], knL: 74, anL: -36 }),
    key(1.6, sym({ sh: [80, 34, 0], el: 30, hd: 0.3 }), { rot: [0, -314, 0, 0], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-8, 0, 0], hpR: [98, 0, 0], knR: 6, anR: -24, hpL: [2, 0, 0], knL: 34, anL: -38 }),
    // the kicking foot takes the floor in front, the other leg still trails behind
    key(1.73, sym({ sh: [84, 40, 0], el: 20 }), { pos: [0, 0.88, -0.34], rot: [0, -340, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0], hpR: [54, 0, 0], knR: 30, anR: 6, hpL: [-16, 0, 0], knL: 40, anL: -34, land: true }),
    key(1.9, sym({ sh: [80, 34, 0], el: 18 }), { pos: [0, 0.8, -0.26], rot: [0, -344, 0, 0], sp: [8, 0, 0], ch: [2, 0, 0], nk: [-12, 0, 0], hpR: [66, 0, 0], knR: 62, anR: 14, hpL: [18, 0, 0], knL: 96, anL: 4 }),
    key(2.12, shift(SINK_BACK, 0, 0.03, 0.1), sym({ hp: [72, 0, 0], kn: 82, an: 24 })),
    key(2.75, shift(STAND_BACK, 0, 0, 0.02), { hold: 0.35 }),
  ],
  contacts: [
    ...backTakeoffFeet(0),
    { limb: 'fR', from: 1.73, to: 3.1, at: [-0.11, 0.08, -0.12], y: 'floor', flat: true },
    { limb: 'fL', from: 1.98, to: 3.1, at: [0.11, 0.08, -0.2], y: 'floor', flat: true },
  ],
});

STEPS_FLIP.push({
  // the first version: an ordinary tucked backflip onto a crash mat, the legs parting only a little at the end so the
  // right foot touches just before the left
  id: 'small-split-backflip',
  name: 'Backflip with a small split',
  view: 90,
  tilt: 8,
  speed: 0.42,
  still: 7,
  props: [CRASH],
  keys: [
    ...backTakeoff(0, 0.5),
    key(1.15, KNEES_IN),
    key(1.32, BALL, { rot: [0, -192, 0, 0], nk: [-6, 0, 0] }),
    key(1.48, OPEN_BACK, { rot: [0, -292, 0, 0], hpR: [92, 0, 0], knR: 62, hpL: [54, 0, 0], knL: 76, anL: -30 }),
    key(1.62, OPEN_BACK, { pos: [0, 1.19, -0.86], rot: [0, -340, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-8, 0, 0], shL: [84, 26, 0], shR: [84, 26, 0], elL: 16, elR: 16, hpR: [58, 0, 0], knR: 36, anR: 6, hpL: [30, 0, 0], knL: 88, anL: 10, land: true }),
    key(1.76, shift(LAND_BACK, 0, 0.22, -0.5), { rot: [0, -344, 0, 0], hpR: [68, 0, 0], knR: 66, anR: 16, hpL: [50, 0, 0], knL: 72, anL: 10 }),
    key(1.98, shift(SINK_BACK, 0, 0.3, -0.48)),
    key(2.6, shift(STAND_BACK, 0, 0.3, -0.48), { hold: 0.35 }),
  ],
  contacts: [
    ...backTakeoffFeet(0),
    { limb: 'fR', from: 1.62, to: 2.95, at: [-0.11, 0, -0.62], y: 'surface', flat: true },
    { limb: 'fL', from: 1.76, to: 2.95, at: [0.11, 0, -0.7], y: 'surface', flat: true },
  ],
});

// ---------------------------------------------------------------- out of the round-off (travels along +x, ends facing −x)

/** a pose facing back along −x after the round-off: its forward lean (salto) becomes roll, forward steps go to −x */
const facingBack = (p: Pose, x: number, turns = 360, y = 0): Pose => {
  const q = p.pos ?? [0, 0.98, 0];
  return { ...p, pos: [x - q[2], q[1] + y, -q[0]], rot: [0, 0, turns - (p.rot?.[1] ?? 0), -90] };
};
/** both feet landing together out of the round-off at 1.62, a little ahead of the hips (ankles at x 1.97) */
const RO_LAND: Key[] = [
  key(1.62, sym({ hp: [22, 4, 0], kn: 20, an: 6, to: 0, sh: [168, 14, 0], el: 6, pr: 0, wr: [10, 0], hd: 0.15 }), { pos: [1.75, 0.975, 0], rot: [0, 0, 338, -90], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-2, 0, 0] }),
  key(1.69, sym({ hp: [24, 4, 0], kn: 28, an: 12, to: 10, sh: [172, 12, 0], el: 4 }), { pos: [1.83, 0.945, 0], rot: [0, 0, 350, -90], sp: [2, 0, 0], ch: [-2, 0, 0], nk: [-6, 0, 0] }),
];
const RO_LAND_FEET: Contact[] = [
  { limb: 'fL', from: 1.62, to: 1.66, at: [1.97, 0.08, 0.1], y: 'floor', flat: true },
  { limb: 'fR', from: 1.62, to: 1.66, at: [1.97, 0.08, -0.1], y: 'floor', flat: true },
  { limb: 'fL', from: 1.66, to: 1.68, at: [1.822, 0.022, 0.1], y: 'floor', on: 'toes' },
  { limb: 'fR', from: 1.66, to: 1.68, at: [1.822, 0.022, -0.1], y: 'floor', on: 'toes' },
];
/** ankles standing at x after a landing facing −x */
const backFeet = (from: number, to: number, x: number, y: 'floor' | 'surface' = 'floor'): Contact[] => [
  { limb: 'fL', from, to, at: [x, 0.08, 0.11], y, flat: true },
  { limb: 'fR', from, to, at: [x, 0.08, -0.11], y, flat: true },
];

STEPS_FLIP.push({
  // round-off to two feet just ahead of the hips, and the block turns the speed into a tall straight jump, arms up
  id: 'round-off-rebound',
  name: 'Round-off rebound',
  view: 'front',
  tilt: 8,
  speed: 0.45,
  still: 11,
  keys: [
    ...RO_KEYS,
    ...RO_LAND,
    key(1.77, sym({ hp: [0, 4, 0], kn: 0, an: -34, to: 20, sh: [174, 8, 0], el: 4 }), { pos: [1.92, 1.1, 0], rot: [0, 0, 361, -90], sp: [0, 0, 0], ch: [-4, 0, 0], nk: [-4, 0, 0], air: 0.42 }),
    key(2.05, STRETCH, { rot: [0, 0, 362, -90] }),
    key(2.4, facingBack(shift(TOUCH, 0, 0, 0), 2.12), sym({ sh: [150, 10, 0] }), { land: true }),
    key(2.48, facingBack(CATCH, 2.12), sym({ sh: [120, 12, 0] })),
    key(2.68, facingBack(ABSORB, 2.12), sym({ sh: [90, 14, 0] })),
    key(3.3, facingBack(pose(STAND, sym({ hp: [2, 4, 0] })), 2.12), { hold: 0.35 }),
  ],
  contacts: [
    ...RO_CONTACTS,
    ...RO_LAND_FEET,
    { limb: 'fL', from: 2.4, to: 2.48, at: [1.972, 0.022, 0.12], y: 'floor', on: 'toes' },
    { limb: 'fR', from: 2.4, to: 2.48, at: [1.972, 0.022, -0.12], y: 'floor', on: 'toes' },
    ...backFeet(2.5, 3.65, 2.12),
  ],
});

/** thick mats behind the round-off's landing */
const THICK = { kind: 'mat' as const, x: 3.2, w: 1.9, d: 1.8, h: 0.3 };
STEPS_FLIP.push({
  // the full round-off backflip, rebounding up and back onto thick gym mats
  id: 'round-off-backflip-mats',
  name: 'Round-off backflip onto thick mats',
  view: 'front',
  tilt: 10,
  speed: 0.45,
  still: 12,
  props: [THICK],
  keys: [
    ...RO_KEYS,
    ...RO_LAND,
    key(1.77, sym({ hp: [-2, 4, 0], kn: 0, an: -34, to: 20, sh: [174, 8, 0], el: 4 }), { pos: [1.92, 1.1, 0], rot: [0, 0, 366, -90], sp: [0, 0, 0], ch: [-8, 0, 0], nk: [-12, 0, 0], air: 0.5 }),
    key(1.92, sym({ hp: [76, 2, 0], kn: 86, an: -30, sh: [150, 10, 0], el: 10, hd: 0.3 }), { rot: [0, 0, 440, -90], sp: [6, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0] }),
    key(2.05, BALL, { rot: [0, 0, 548, -90], nk: [-6, 0, 0] }),
    key(2.18, BALL, { rot: [0, 0, 650, -90], nk: [2, 0, 0] }),
    key(2.31, sym({ hp: [64, 2, 0], kn: 72, an: -10, sh: [100, 30, 0], el: 20, hd: 0.3 }), { rot: [0, 0, 700, -90], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] }),
    key(2.44, facingBack(LAND_BACK, 2.54, 720, 0.3), { rot: [0, 0, 713, -90], land: true }),
    key(2.7, facingBack(SINK_BACK, 2.56, 720, 0.3), { rot: [0, 0, 703, -90] }),
    key(3.32, facingBack(STAND_BACK, 2.58, 720, 0.3), { rot: [0, 0, 720, -90], hold: 0.35 }),
  ],
  contacts: [...RO_CONTACTS, ...RO_LAND_FEET, { limb: ['fL', 'fR'], from: 2.44, to: 3.67, y: 'surface', flat: true }],
});

// ---------------------------------------------------------------- macacos: over one hand, from a squat
// Written over the right hand with the left leg kicking (as the macaco in ground.ts), then mirrored: the flips here
// turn over the left shoulder and the flash kick kicks with the right leg.

const MACACO = GROUND.find((m) => m.id === 'macaco')!;
const MC = MACACO.keys;
/** the squat before and after, arms relaxed in front */
const MC_ARMS: Pose = sym({ sh: [62, 14, 0], el: 24, pr: 0, wr: [0, 0], hd: 0.25 });
/** a key raised by dy (and moved by dz) */
const up = (k: Key, dy: number, dz = 0): Key => {
  const q = k.pos ?? [0, 0.98, 0];
  return { ...k, pos: [q[0], q[1] + dy, q[2] + dz] };
};
const MC_PUSH: Contact[] = [
  { limb: 'fL', from: 0, to: 0.62, at: [0.14, 0.08, 0.06], flat: true },
  { limb: 'fR', from: 0, to: 0.62, at: [-0.14, 0.08, 0.06], flat: true },
  { limb: 'fL', from: 0.62, to: 0.74, at: [0.144, 0.022, 0.208], on: 'toes', y: 'floor' },
  { limb: 'fR', from: 0.62, to: 0.74, at: [-0.144, 0.022, 0.208], on: 'toes', y: 'floor' },
];

{
  const h = 0.2;
  STEPS_FLIP.push(
    mirrored(
      {
        ...MACACO,
        keys: [
          key(0, MC[0], MC_ARMS, { hold: 0.3 }),
          up(MC[1], 0.09),
          up(MC[2], 0.09),
          ...MC.slice(3, 6).map((k) => up(k, h)),
          key(1.42, up(MC[6], h), MC_ARMS),
          key(1.8, up(MC[7], h), MC_ARMS, { hold: 0.25 }),
          key(2.75, STAND, { pos: [-0.08, 0.98 + h, -0.86], rot: [0, -360, 0, 0], hold: 0.3 }),
        ],
        contacts: [
          ...MC_PUSH.map((c) => (c.on ? { ...c, to: 0.7 } : c)),
          { limb: 'hR', from: 0.5, to: 1.22, at: [-0.3, h + 0.03, -0.3], flat: false },
          { limb: 'fL', from: 1.2, to: 3.05, at: [0.06, h + 0.08, -0.86], flat: true },
          { limb: 'fR', from: 1.3, to: 1.42, at: [-0.224, h + 0.022, -0.712], on: 'toes' },
          { limb: 'fR', from: 1.42, to: 3.05, at: [-0.22, h + 0.08, -0.86], flat: true },
        ],
      },
      {
        // squat with the back to a mattress, left hand set on it behind the hips, hips up, the right leg kicks over
        // and the body turns over that hand onto the mattress
        id: 'macaco-mattress',
        name: 'Macaco onto a mattress',
        view: 90,
        props: [{ kind: 'mat', z: -0.96, w: 1.5, d: 1.84, h }],
      },
    ),
  );
}

STEPS_FLIP.push(
  mirrored(
    {
      ...MACACO,
      keys: [
        key(0, MC[0], MC_ARMS, { hold: 0.3 }),
        MC[1],
        MC[2],
        // over the top like a cartwheel: the kicking leg leads long, the other follows bent
        key(1.0, MC[3], { hpL: [82, 12, 0], knL: 18, anL: -14, hpR: [-8, 12, 0], knR: 62 }),
        // the kicking foot lands beside the hand, the other leg is still in the air behind
        key(1.24, MC[4], { pos: [-0.08, 0.66, -0.66], rot: [0, -250, 0, 0], hpL: [138, 4, -3], knL: 84, anL: 26, hpR: [62, 6, 0], knR: 84, anR: -30 }),
        key(1.42, MC[5], { pos: [-0.08, 0.62, -0.72], rot: [0, -296, -2, 0], hpL: [112, 4, -3], knL: 100, anL: 20, hpR: [86, 6, -2], knR: 128, anR: 0, toR: 20 }),
        // then the second foot comes down next to it
        key(1.66, MC[6], MC_ARMS, { pos: [-0.08, 0.54, -0.8], rot: [0, -324, -2, 0] }),
        key(2.05, MC[7], MC_ARMS, { hold: 0.4 }),
      ],
      contacts: [
        ...MC_PUSH,
        { limb: 'hR', from: 0.5, to: 1.26, at: [-0.3, 0.03, -0.3], flat: false },
        { limb: 'fL', from: 1.19, to: 1.23, at: [0.064, 0.022, -0.692], on: 'toes', y: 'floor' },
        { limb: 'fL', from: 1.27, to: 2.45, at: [0.06, 0.08, -0.84], flat: true },
        { limb: 'fR', from: 1.56, to: 1.62, at: [-0.224, 0.022, -0.72], on: 'toes', y: 'floor' },
        { limb: 'fR', from: 1.64, to: 2.45, at: [-0.22, 0.08, -0.87], flat: true },
      ],
    },
    {
      // left hand down, the right (kicking) leg goes over first and long, and its foot lands alone before the other
      id: 'macaco-kicking-foot',
      name: 'Kicking-foot macaco',
      view: 74,
    },
  ),
  mirrored(
    {
      ...MACACO,
      keys: [
        key(0, MC[0], MC_ARMS, { hold: 0.3 }),
        MC[1],
        key(0.78, MC[2], { hpL: [-50, 4, -6], hpR: [-50, 4, -6], knL: 52, knR: 52 }),
        // both feet thrown over together, knees bent and side by side
        key(1.0, MC[3], sym({ hp: [44, 6, 0], kn: 72, an: -30, to: 0 })),
        key(1.2, MC[4], sym({ hp: [122, 6, -2], kn: 104, an: 0 }), { pos: [-0.08, 0.68, -0.7], rot: [0, -246, 0, 0] }),
        // both feet land at the same moment, on the balls and then flat
        key(1.3, MC[5], sym({ hp: [122, 5, -3], kn: 118, an: 26, to: 34 }), { pos: [-0.08, 0.585, -0.74], rot: [0, -286, -2, 0] }),
        key(1.42, MC[6], MC_ARMS),
        key(1.8, MC[7], MC_ARMS, { hold: 0.4 }),
      ],
      contacts: [
        ...MC_PUSH,
        { limb: 'hR', from: 0.5, to: 1.2, at: [-0.3, 0.03, -0.3], flat: false },
        { limb: 'fL', from: 1.28, to: 1.36, at: [0.064, 0.022, -0.712], on: 'toes', y: 'floor' },
        { limb: 'fR', from: 1.28, to: 1.36, at: [-0.224, 0.022, -0.712], on: 'toes', y: 'floor' },
        { limb: 'fL', from: 1.4, to: 2.2, at: [0.06, 0.08, -0.86], flat: true },
        { limb: 'fR', from: 1.4, to: 2.2, at: [-0.22, 0.08, -0.86], flat: true },
      ],
    },
    {
      // the same set-up, but both feet go over together and land together
      id: 'macaco-two-foot',
      name: 'Two-foot macaco',
      view: 74,
    },
  ),
  mirrored(
    {
      ...MACACO,
      keys: [
        key(0, STAND, sym({ sh: [40, 14, 0], el: 14, hp: [4, 6, 0], kn: 6, an: 2 }), { pos: [0, 0.97, 0.06], hold: 0.25 }),
        // drop from standing into the set-up, the hand reaching back
        key(0.42, MC[0], MC_ARMS, { pos: [0, 0.52, -0.02], hold: undefined, shR: [20, 100, 0] }),
        { ...MC[1], t: 0.72 },
        { ...MC[2], t: 1.0 },
        // the hips go high over a long arm and the legs open wide: the kicking leg reaches over, the other stays behind
        key(1.24, MC[3], { pos: [-0.11, 0.985, -0.4], rot: [0, -178, 0, -8], hpL: [92, 8, 0], knL: 6, anL: -36, hpR: [-26, 8, 0], knR: 14, anR: -36, elR: 14 }),
        // the kicking foot touches down, hand still on the floor, the other leg high behind
        key(1.48, MC[4], { pos: [-0.08, 0.76, -0.62], rot: [0, -240, 0, 0], hpL: [132, 4, -3], knL: 62, anL: 24, hpR: [26, 6, 0], knR: 16, anR: -36, shL: [80, 50, 0], elL: 40 }),
        // the trailing foot comes down a long step behind
        key(1.74, MC[5], MC_ARMS, { pos: [-0.08, 0.72, -0.76], rot: [0, -318, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], hpL: [96, 4, -3], knL: 86, anL: 18, hpR: [10, 4, 0], knR: 44, anR: 14, toR: 30 }),
        key(2.1, MC[7], MC_ARMS, { pos: [-0.08, 0.66, -0.84], rot: [0, -342, 0, 0], hpL: [86, 4, -3], knL: 92, anL: 22, hpR: [10, 4, 0], knR: 76, anR: -20, toR: 50, hold: 0.45 }),
      ],
      contacts: [
        { limb: 'fL', from: 0, to: 0.84, at: [0.14, 0.08, 0.06], flat: true },
        { limb: 'fR', from: 0, to: 0.84, at: [-0.14, 0.08, 0.06], flat: true },
        { limb: 'fL', from: 0.84, to: 0.96, at: [0.144, 0.022, 0.208], on: 'toes', y: 'floor' },
        { limb: 'fR', from: 0.84, to: 0.96, at: [-0.144, 0.022, 0.208], on: 'toes', y: 'floor' },
        { limb: 'hR', from: 0.72, to: 1.46, at: [-0.3, 0.03, -0.3], flat: false },
        { limb: 'fL', from: 1.48, to: 2.55, at: [0.04, 0.08, -0.66], flat: true },
        { limb: 'fR', from: 1.8, to: 2.55, at: [-0.2, 0.022, -1.2], on: 'toes', y: 'floor' },
      ],
    },
    {
      // from standing: higher over the hand with the legs split wide; the kicking foot lands while the other leg is
      // still in the air behind, and the skill ends in a staggered stance
      id: 'macaco-split-leg',
      name: 'Split-leg macaco',
      view: 74,
    },
  ),
);

// ---------------------------------------------------------------- back shoulder roll and over-the-shoulder flips

{
  const h = 0.25;
  const roll = GROUND.find((m) => m.id === 'back-shoulder-roll')!;
  const dt = 0.71;
  // the finished roll (written on a 5 cm mat) on top of the mattress, a little further back
  const top = roll.keys.slice(1).map((k) => ({ ...up(k, h - 0.05, -0.27), t: k.t + dt }));
  STEPS_FLIP.push(
    mirrored(
      {
        ...roll,
        keys: [
          key(0, STAND, { hold: 0.3 }),
          key(0.6, DIP, sym({ hp: [62, 0, 0], kn: 76, an: 20, sh: [40, 10, 0], el: 14 }), { pos: [0, 0.77, -0.1], rot: [0, 14, 0, 0] }),
          // a small jump back, already sitting
          key(0.8, STAND, sym({ hp: [26, 2, 0], kn: 28, an: -24, to: 26, sh: [84, 10, 0], el: 16 }), { pos: [0, 0.99, -0.13], rot: [0, -6, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [12, 0, 0], air: 0.05 }),
          key(1.04, sym({ hp: [84, 5, -3], kn: 104, an: -6, to: 0, sh: [90, 16, -8], el: 50, hd: 0.1 }), { rot: [0, -16, 0, -3], sp: [16, 0, 0], ch: [14, 0, 0], nk: [26, 4, 12] }),
          { ...top[0], ...sym({ hp: [128, 8, -6], kn: 134, an: 18 }), land: true },
          ...top.slice(1),
        ],
        contacts: [
          ...feetFlat(0, 0.62),
          ...feetToes(0.62, 0.74),
          { limb: 'trunk', from: 0.55 + dt, to: 1.0 + dt, y: 'surface' },
          { limb: ['hL', 'hR'], from: 0.98 + dt, to: 1.44 + dt, y: h + 0.03, flat: false },
          { limb: ['fL', 'fR'], from: 1.38 + dt, to: 1.56 + dt, y: 'surface', on: 'toes' },
          { limb: ['fL', 'fR'], from: 1.55 + dt, to: 2.75 + dt, y: 'surface', flat: true },
        ],
      },
      {
        // back to a mattress: a small jump, sit back onto it and roll over the left shoulder, up onto the feet
        id: 'jump-back-shoulder-roll',
        name: 'Jumping back shoulder roll',
        view: 62,
        tilt: 10,
        still: 6,
        props: [{ kind: 'mat', z: -1.32, w: 1.4, d: 2.3, h }],
      },
    ),
  );
}

/**
 * over the left shoulder: the diagonal backward somersault of the hack flip (heading −45, twist +45), for a body
 * facing +z, or −x with `turn` −90 after a round-off (the whole turn of the round-off stays in the roll channel)
 */
const over = (s: number, turn = 0): [number, number, number, number] => [turn - 45, s, turn ? 360 : 0, 45];
/** the flip in the air: knees snap in, eyes over the left shoulder on the mattress, tight, then the knees reach down */
const OVER_SNAP: Pose = pose(sym({ hp: [76, 4, 0], kn: 90, an: -34, to: 0, hd: 0.3 }), { shL: [70, 40, 0], elL: 92, shR: [128, -6, 0], elR: 30, sp: [10, 6, 0], ch: [4, 6, 6], nk: [-6, 16, 28] });
const OVER_BALL: Pose = pose(BALL, { shL: [64, 30, 0], elL: 100, nk: [0, 16, 30] });
const OVER_KNEES: Pose = pose(sym({ hp: [74, 4, 0], kn: 116, an: -50, to: 0, sh: [84, 30, 0], el: 30, hd: 0.25 }), { sp: [10, 2, 0], ch: [6, 2, 2], nk: [-6, 6, 10] });
/** kneeling landing, relative to a surface at y 0: touch, sink back toward the heels, kneel tall */
const KNEE_TOUCH: Pose = pose(sym({ hp: [48, 4, 0], kn: 112, an: -56, to: 0, sh: [80, 24, 0], el: 20, hd: 0.25 }), { pos: [0, 0.505, 0.02], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-8, 0, 0] });
const KNEE_SINK: Pose = pose(KNEE_TOUCH, sym({ hp: [64, 4, 0], kn: 134, sh: [66, 20, 0] }), { pos: [0, 0.395, -0.13], sp: [18, 0, 0], ch: [10, 0, 0], nk: [-14, 0, 0] });
const KNEE_RISE: Pose = pose(KNEE_TOUCH, sym({ hp: [36, 4, 0], kn: 114, an: -60, sh: [40, 20, 0], el: 16 }), { pos: [0, 0.51, 0.06], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-8, 0, 0] });
const KNEE_TALL: Pose = pose(KNEE_TOUCH, sym({ hp: [0, 4, 0], kn: 90, an: -62, sh: [8, 20, 0], el: 10 }), { pos: [0, 0.54, 0.22], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] });
/** both knees and shins resting where KNEE_TOUCH puts them; `to` maps (left, forward) of the landing spot onto the world */
const kneelPins = (from: number, until: number, to: (x: number, z: number) => V3): Contact[] => [
  { limb: 'kL', from, to: until, at: to(0.11, 0.22), y: 'surface' },
  { limb: 'kR', from, to: until, at: to(-0.11, 0.22), y: 'surface' },
  { limb: 'fL', from, to: until, at: to(0.12, -0.19), y: 'surface', flat: false },
  { limb: 'fR', from, to: until, at: to(-0.12, -0.19), y: 'surface', flat: false },
];

{
  const h = 0.3;
  const at = (p: Pose, x: number, z: number): Pose => shift(p, x, h, z);
  STEPS_FLIP.push({
    // the rough first version: whip over the left shoulder with that elbow tucked in, the hand brushing the mattress
    // as the head passes, and arrive on the knees
    id: 'over-shoulder-flip-mattress',
    name: 'Over-the-shoulder flip onto a mattress',
    view: 58,
    tilt: 10,
    speed: 0.45,
    still: 6,
    props: [{ kind: 'mat', x: 0.1, z: -1.25, w: 1.7, d: 2.1, h }],
    keys: [
      key(0, STAND, { hold: 0.35 }),
      key(0.62, STAND, sym({ hp: [70, 0, 0], kn: 86, an: 22, sh: [-50, 0, 0], el: 12 }), { pos: [0, 0.73, -0.02], rot: [0, 18, 0, 0], sp: [8, 0, -4], ch: [0, 0, -8], nk: [4, 0, 4] }),
      key(0.82, STAND, sym({ hp: [30, 0, 0], kn: 34, an: -18, to: 30, el: 12 }), { pos: [0, 0.96, -0.06], rot: over(2), shL: [100, 30, 0], shR: [118, -14, 0], sp: [3, 2, 0], ch: [-4, 4, 4], nk: [-6, 0, 8] }),
      key(0.95, STAND, sym({ hp: [-4, 0, 0], kn: 0, an: -30, to: 10, el: 8 }), { pos: [0, 1.08, -0.1], rot: over(-14), shL: [120, 60, 0], shR: [170, -16, 0], elL: 40, sp: [0, 6, 0], ch: [-6, 8, 6], nk: [-8, 10, 22], air: 0.13 }),
      key(1.09, OVER_SNAP, { rot: over(-94) }),
      // the left hand reaches past the head for the mattress
      key(1.22, OVER_BALL, { rot: over(-184), shL: [150, 30, 0], elL: 88, wrL: [36, 0], hdL: 0.1 }),
      key(1.35, OVER_KNEES, { rot: over(-280), shL: [110, 40, 0], wrL: [20, 0] }),
      key(1.48, at(KNEE_TOUCH, 0.14, -0.86), { rot: over(-353), wrL: [0, 0], land: true }),
      key(1.7, at(KNEE_SINK, 0.14, -0.86), { rot: over(-356) }),
      key(2.06, at(KNEE_RISE, 0.14, -0.86), { rot: over(-358) }),
      key(2.4, at(KNEE_TALL, 0.14, -0.86), { rot: over(-360), hold: 0.4 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.66, y: 'floor', flat: true },
      { limb: ['fL', 'fR'], from: 0.66, to: 0.84, y: 'floor', on: 'toes' },
      ...kneelPins(1.48, 2.8, (x, z) => [0.14 + x, 0, -0.86 + z]),
    ],
  });
}

{
  const h = 0.45;
  /** a pose facing −x whose own z 0 sits at x0 */
  const at = (p: Pose, x0: number): Pose => {
    const q = p.pos ?? [0, 0.98, 0];
    return { ...p, pos: [x0 - q[2], q[1] + h, q[0]] };
  };
  STEPS_FLIP.push({
    // round-off, both arms up, the left elbow pulls in close and steers the body over that shoulder onto a raised
    // mattress, arriving on the knees
    id: 'round-off-over-shoulder-knees',
    name: 'Round-off to an over-the-shoulder flip',
    view: 'front',
    tilt: 10,
    speed: 0.45,
    still: 12,
    props: [{ kind: 'mat', x: 3.4, w: 1.9, d: 1.8, h }],
    keys: [
      ...RO_KEYS,
      ...RO_LAND,
      key(1.78, sym({ hp: [-2, 4, 0], kn: 0, an: -34, to: 20, el: 6 }), { pos: [1.93, 1.1, 0], rot: over(-10, -90), shL: [150, 40, 0], shR: [176, -10, 0], sp: [0, 4, 0], ch: [-6, 6, 4], nk: [-8, 8, 16], air: 0.46 }),
      key(1.94, OVER_SNAP, { rot: over(-88, -90) }),
      key(2.08, OVER_BALL, { rot: over(-196, -90) }),
      key(2.21, OVER_KNEES, { rot: over(-288, -90) }),
      key(2.36, at(KNEE_TOUCH, 3.0), { rot: over(-353, -90), land: true }),
      key(2.58, at(KNEE_SINK, 3.0), { rot: over(-356, -90) }),
      key(2.94, at(KNEE_RISE, 3.0), { rot: over(-358, -90) }),
      key(3.28, at(KNEE_TALL, 3.0), { rot: over(-360, -90), hold: 0.4 }),
    ],
    contacts: [
      ...RO_CONTACTS,
      ...RO_LAND_FEET,
      ...kneelPins(2.36, 3.68, (x, z) => [3.0 - z, 0, x]),
    ],
  });
}

{
  // the left-hand macaco turned to face −x behind the round-off's landing, dt later
  const x0 = 2.03;
  const dt = 1.5;
  const spin = (p: V3): V3 => [x0 - p[2], p[1], p[0]];
  const mc = mirrorKeys(MC, dt).map((k): Key => ({ ...k, pos: spin(k.pos as V3), rot: [k.rot![0] - 90, k.rot![1], k.rot![2] + 360, k.rot![3]], hold: undefined }));
  const mcFeet = mirrorContacts(MACACO.contacts!, dt)
    .filter((c) => c.from > 0.4 + dt && c.on !== 'toes')
    .concat(mirrorContacts(MACACO.contacts!.filter((c) => c.on === 'toes' && c.from > 1), dt))
    .map((c): Contact => ({ ...c, at: spin(c.at!) }));
  STEPS_FLIP.push({
    // round-off to two feet and, without stopping, down and back onto the left hand: the hips keep travelling and
    // turn over it into the macaco
    id: 'round-off-macaco',
    name: 'Round-off into a macaco',
    view: 'front',
    tilt: 10,
    speed: 0.45,
    still: 14,
    keys: [
      ...RO_KEYS,
      RO_LAND[0],
      // the knees take the landing and the hips go on back and down
      key(1.78, STAND, sym({ hp: [70, 4, 0], kn: 92, an: 22, sh: [96, 20, 0], el: 20 }), { pos: [1.98, 0.7, 0], rot: [-90, 4, 360, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-4, 0, 4] }),
      ...mc.slice(1, 6),
      { ...mc[6], ...MC_ARMS },
      { ...mc[7], ...MC_ARMS, hold: 0.4 },
    ],
    contacts: [
      ...RO_CONTACTS,
      { limb: 'fL', from: 1.62, to: 2.12, at: [1.97, 0.08, 0.1], y: 'floor', flat: true },
      { limb: 'fR', from: 1.62, to: 2.12, at: [1.97, 0.08, -0.1], y: 'floor', flat: true },
      { limb: 'fL', from: 2.12, to: 2.22, at: [1.822, 0.022, 0.1], y: 'floor', on: 'toes' },
      { limb: 'fR', from: 2.12, to: 2.22, at: [1.822, 0.022, -0.1], y: 'floor', on: 'toes' },
      ...mcFeet,
    ],
  });
}

// ---------------------------------------------------------------- front flips: the entry of the finished one, other landings

/** the block gives a little, then the drive through the toes with the arms starting down */
const FF_BLOCK: Key[] = [
  key(1.12, STAND, sym({ hp: [24, 0, 0], kn: 26, an: 4, to: 10, sh: [176, 0, 0], el: 4 }), { pos: [0, 0.9, BLOCK_Z - 0.1], rot: [0, -6, 0, 0], ch: [-4, 0, 0] }),
  key(1.22, STAND, sym({ hp: [22, 0, 0], kn: 24, an: -20, to: 30, sh: [150, 0, 0], el: 4 }), { pos: [0, 1.0, BLOCK_Z + 0.03], rot: [0, 10, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] }),
];
/** take-off with the hips popping up behind and the arms thrown down in front */
const FF_POP: Pose = pose(STAND, sym({ hp: [14, 0, 0], kn: 0, an: -36, to: 24, sh: [132, 0, 0], el: 6 }), { pos: [0, 1.1, BLOCK_Z + 0.12], rot: [0, 22, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [8, 0, 0] });
/** knees driving in as the rotation builds */
const FF_IN: Pose = pose(sym({ hp: [80, 0, 0], kn: 84, an: -30, sh: [70, 6, 0], el: 30, hd: 0.5 }), { rot: [0, 96, 0, 0], sp: [18, 0, 0], ch: [10, 0, 0], nk: [12, 0, 0] });
/** opening toward the floor as it comes into view */
const FF_OPEN: Pose = pose(sym({ hp: [86, 4, 0], kn: 92, an: -12, sh: [84, 10, 0], el: 20, hd: 0.3 }), { rot: [0, 338, 0, 0], sp: [12, 0, 0], ch: [6, 0, 0], nk: [-14, 0, 0] });
/** landing in a squat, the chest still turning down over the knees; then sinking, then standing; feet at z 0.53 */
const FF_LAND: Pose = pose(sym({ hp: [64, 10, -4], kn: 66, an: 14, sh: [88, 8, 0], el: 14 }), { pos: [0, 0.84, 0.56], rot: [0, 392, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-24, 0, 0] });
const FF_SINK: Pose = pose(sym({ hp: [102, 14, -8], kn: 120, an: 28, sh: [86, 8, 0], el: 10 }), { pos: [0, 0.5, 0.45], rot: [0, 390, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-24, 0, 0] });
const FF_STAND: Pose = pose(STAND, sym({ hp: [2, 0, 0] }), { pos: [0, 0.98, 0.53], rot: [0, 360, 0, 0] });
const frontFeet = (from: number, to: number, z: number): Contact[] => [
  { limb: 'fL', from, to, at: [0.18, 0, z], y: 'surface', flat: true },
  { limb: 'fR', from, to, at: [-0.18, 0, z], y: 'surface', flat: true },
];

{
  // the finished dive roll from the moment the hands touch, on top of the mattress
  const h = 0.25;
  const dt = 0.54;
  const dz = -0.2;
  const roll = GROUND.find((m) => m.id === 'dive-roll')!.keys.slice(4, 13).map((k) => ({ ...up(k, h - 0.05, dz), t: k.t + dt }));
  STEPS_FLIP.push({
    // run, block, pop the hips as the arms come down, hands onto the mattress, roll and up into a squat
    id: 'block-dive-roll',
    name: 'Block into a dive roll',
    view: 90,
    tilt: 8,
    speed: 0.45,
    still: 9,
    props: [{ kind: 'mat', z: 1.5, w: 1.4, d: 2.3, h }],
    keys: [
      ...hurdle(0),
      ...FF_BLOCK,
      key(1.28, FF_POP, { air: 0.1 }),
      // hips high, the body folded over them, arms reaching down for the mattress
      key(1.44, sym({ hp: [58, 4, 0], kn: 16, an: -36, sh: [128, 14, 0], el: 14, hd: 0.1 }), { rot: [0, 74, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], nk: [6, 0, 0] }),
      { ...roll[0], land: true },
      ...roll.slice(1, -1),
      { ...roll[8], hold: 0.9 },
    ],
    contacts: [
      ...hurdleContacts(0),
      ...blockContacts(1.06, 1.17, 1.2),
      { limb: 'hL', from: 1.06 + dt, to: 1.36 + dt, at: [0.19, h + 0.03, 1.05 + dz], flat: false },
      { limb: 'hR', from: 1.06 + dt, to: 1.36 + dt, at: [-0.19, h + 0.03, 1.05 + dz], flat: false },
      { limb: 'trunk', from: 1.46 + dt, to: 1.96 + dt, y: 'surface' },
      { limb: ['fL', 'fR'], from: 2.06 + dt, to: 2.34 + dt + 0.9, y: 'surface', flat: true },
    ],
  });
}

STEPS_FLIP.push({
  // one easy bounce, then the bed throws the front tuck: arms up and down, hips pop, tight ball, open well before
  // upright and land in the middle of the bed
  id: 'trampoline-front-tuck',
  name: 'Front flip on a trampoline',
  view: 90,
  tilt: 14,
  speed: 0.45,
  still: 8,
  props: [{ kind: 'trampoline' }],
  bed: [[0, 0.03], [0.5, 0.12], [0.72, 0], [1.24, 0], [1.46, 0.2], [1.74, 0], [2.7, 0], [2.92, 0.2], [3.6, 0.03]],
  keys: [
    key(0, STAND, { hold: 0.25 }),
    key(0.5, DIP, sym({ hp: [46, 0, 0], kn: 56, an: 14, sh: [-40, 0, 0] }), { pos: [0, 0.85, -0.06], rot: [0, 10, 0, 0] }),
    key(0.66, PUSH, sym({ sh: [110, 0, 0] }), { pos: [0, 1.03, 0.05] }),
    key(0.72, LIFT, sym({ sh: [150, 0, 0] }), { pos: [0, 1.09, 0.06], air: 0.32 }),
    // arms stay up while the feet drop back into the bed
    key(1.24, TOUCH, sym({ sh: [170, 0, 0], el: 8 }), { land: true }),
    key(1.46, DIP, sym({ hp: [44, 0, 0], kn: 58, an: 16, sh: [172, 0, 0], el: 6 }), { pos: [0, 0.86, -0.08], rot: [0, 6, 0, 0], sp: [4, 0, 0], ch: [-4, 0, 0], nk: [-4, 0, 0] }),
    key(1.66, PUSH, sym({ sh: [168, 0, 0], el: 6 }), { pos: [0, 1.03, 0.0], rot: [0, 4, 0, 0] }),
    // thrown up: the hips pop behind and the arms come down in front
    key(1.74, FF_POP, sym({ sh: [146, 0, 0] }), { pos: [0, 1.11, -0.02], rot: [0, 14, 0, 0], air: 0.95 }),
    key(1.96, FF_IN, { rot: [0, 84, 0, 0] }),
    key(2.14, BALL, { rot: [0, 184, 0, 0] }),
    key(2.3, BALL, { rot: [0, 276, 0, 0], nk: [0, 0, 0] }),
    // open about 45 degrees before upright
    key(2.44, FF_OPEN, sym({ hp: [62, 4, 0], kn: 66 }), { rot: [0, 324, 0, 0] }),
    key(2.7, sym({ hp: [28, 6, 0], kn: 30, an: 6, sh: [92, 10, 0], el: 14 }), { pos: [0, 0.965, 0.0], rot: [0, 364, 0, 0], sp: [4, 0, 0], ch: [2, 0, 0], nk: [-12, 0, 0], land: true }),
    key(2.92, sym({ hp: [62, 8, -4], kn: 74, an: 20, sh: [84, 10, 0], el: 14 }), { pos: [0, 0.78, -0.06], rot: [0, 372, 0, 0], sp: [8, 0, 0], ch: [2, 0, 0], nk: [-12, 0, 0] }),
    key(3.6, FF_STAND, { pos: [0, 0.98, 0], hold: 0.35 }),
  ],
  contacts: [
    ...feetFlat(0, 0.46),
    ...feetToes(0.48, 0.62),
    ...feetToes(1.24, 1.3),
    ...feetFlat(1.32, 1.5),
    ...feetToes(1.52, 1.64),
    { limb: ['fL', 'fR'], from: 2.7, to: 3.95, y: 'floor', flat: true },
  ],
});

STEPS_FLIP.push({
  // run, block, throw the arms, pop the hips and tuck over a soft roll, landing in a squat on the crash mat behind it
  id: 'front-flip-over-roll',
  name: 'Front flip over a soft roll',
  view: 90,
  tilt: 8,
  speed: 0.45,
  still: 10,
  props: [{ kind: 'roll', z: 0.22, r: 0.17, len: 1.3 }, { kind: 'mat', z: 1.35, w: 1.6, d: 1.8, h: 0.25 }],
  keys: [
    ...hurdle(0),
    ...FF_BLOCK,
    key(1.28, FF_POP, { air: 0.42 }),
    key(1.42, FF_IN),
    key(1.55, BALL, { rot: [0, 190, 0, 0] }),
    key(1.68, BALL, { rot: [0, 290, 0, 0], nk: [-2, 0, 0] }),
    key(1.81, FF_OPEN),
    key(1.97, shift(FF_LAND, 0, 0.25, 0.66), { land: true }),
    key(2.21, shift(FF_SINK, 0, 0.25, 0.66)),
    key(2.9, shift(FF_STAND, 0, 0.25, 0.66), { hold: 0.35 }),
  ],
  contacts: [...hurdleContacts(0), ...blockContacts(1.06, 1.17, 1.2), ...frontFeet(1.97, 3.25, 1.19)],
});

STEPS_FLIP.push({
  // from the block the left hand goes down ahead with a soft elbow and the body turns over it in a tuck; the right
  // hand, kept low by the hip, meets the mat behind the seat and cushions the landing in a squat
  id: 'hand-assisted-front-flip',
  name: 'Hand-assisted front flip',
  view: 70,
  tilt: 8,
  speed: 0.45,
  still: 9,
  props: [{ kind: 'mat', z: 0.85, w: 1.4, d: 2.0, h: 0.05 }],
  keys: [
    ...hurdle(0),
    ...FF_BLOCK,
    key(1.28, FF_POP, { pos: [0, 1.09, BLOCK_Z + 0.14], rot: [0, 28, 0, 0], shL: [120, 0, 0], shR: [92, 6, 0], elR: 18, air: 0.02 }),
    // hips high, the left hand reaching down ahead
    key(1.42, FF_IN, { pos: [0.02, 1.08, 0.14], rot: [0, 88, 0, 0], hpL: [70, 4, 0], hpR: [70, 4, 0], knL: 60, knR: 60, shL: [122, 0, 0], elL: 14, prL: 60, wrL: [50, 0], hdL: 0, shR: [10, 30, 0], elR: 60, sp: [16, 0, 0], ch: [12, 0, 0], land: true }),
    key(1.56, BALL, { pos: [0.03, 1.04, 0.54], rot: [0, 158, 0, 0], shL: [176, 0, 0], elL: 20, prL: 60, wrL: [80, 0], hdL: 0, shR: [-10, 40, 0], elR: 60, hdR: 0 }),
    key(1.7, BALL, { pos: [0.02, 0.88, 0.92], rot: [0, 232, 0, 0], hpL: [122, 2, 0], hpR: [122, 2, 0], knL: 124, knR: 124, shL: [146, 6, 0], elL: 62, prL: 0, wrL: [50, 0], shR: [-30, 40, 0], elR: 40, hdR: 0 }),
    // feet reach the mat in a deep squat, leaning back a little: the right hand arrives beside and behind the hip
    key(1.88, sym({ hp: [70, 8, -6], kn: 112, an: 10 }), { pos: [0, 0.4, 1.06], rot: [0, 298, 0, 0], sp: [16, 0, 0], ch: [8, 0, 0], nk: [14, 0, 0], shL: [92, 6, 0], elL: 20, shR: [-46, 30, 0], elR: 46, hdR: 0 }),
    key(2.06, sym({ hp: [122, 8, -6], kn: 136, an: 26 }), { pos: [0, 0.28, 1.12], rot: [0, 312, 0, 0], sp: [18, 0, 0], ch: [10, 0, 0], nk: [12, 0, 0], shL: [96, 6, 0], elL: 14, shR: [-44, 30, 0], elR: 10, hdR: 0 }),
    key(2.42, sym({ hp: [112, 10, -6], kn: 132, an: 26, sh: [88, 8, 0], el: 12, hd: 0.2 }), { pos: [0, 0.51, 1.3], rot: [0, 392, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [-20, 0, 0] }),
    key(3.1, FF_STAND, { pos: [0, 1.03, 1.38], hold: 0.35 }),
  ],
  contacts: [
    ...hurdleContacts(0),
    ...blockContacts(1.06, 1.17, 1.2),
    { limb: 'hL', from: 1.51, to: 1.57, at: [0.14, 0, 0.58], y: 'surface', flat: true },
    { limb: 'hR', from: 1.93, to: 2.1, at: [-0.28, 0, 0.8], y: 'surface', on: 'fingers' },
    ...frontFeet(1.88, 3.45, 1.38),
  ],
});

// ---------------------------------------------------------------- side flips over the left side, travelling forward (+z)
// The body turns to its right in the block, so the left side leads: [0, s, r, -turn], where s is the somersault along
// the travel and a negative r leans the turned body forward.

/** a pose of a body facing +z turned to face right (−x), standing at z: its forward lean goes into the roll channel */
const sideways = (p: Pose, z: number, s = 0, y = 0): Pose => {
  const q = p.pos ?? [0, 0.98, 0];
  const a = p.rot ?? [0, 0, 0, 0];
  return { ...p, pos: [-q[2], q[1] + y, z + q[0]], rot: [0, s, -a[1], -90] };
};
/** both feet of a body turned to its right, the left foot leading; ankles or balls of the feet */
const sideFeet = (from: number, to: number, z: number, toes = false): Contact[] =>
  ([['fL', 0.12], ['fR', -0.12]] as const).map(([limb, dz]) =>
    toes
      ? { limb, from, to, at: [-0.148, 0, z + dz], y: 'surface', on: 'toes' }
      : { limb, from, to, at: [0, 0, z + dz], y: 'surface', flat: true },
  );
/** two running steps, then the left foot plants ahead at about 45 degrees with the hips behind it and the arms back */
const SIDE_RUN: Key[] = [
  ...mirrorKeys(hurdle(0).slice(0, 3)),
  key(0.76, STAND, { pos: [0, 0.99, -0.88], rot: [0, 2, 0, 0], hpR: [-10, 0, 0], knR: 18, anR: -10, toR: 24, hpL: [50, 0, 0], knL: 78, anL: 12, toL: 0, shL: [-34, 0, 0], shR: [-20, 0, 0], elL: 14, elR: 14 }),
  key(0.94, STAND, { pos: [0, 0.89, -0.55], rot: [0, -8, 0, -12], hpL: [36, 0, 0], knL: 18, anL: 6, hpR: [24, 0, 0], knR: 86, anR: 4, toR: 10, shL: [-50, 0, 0], shR: [-50, 0, 0], elL: 12, elR: 12 }),
  key(1.06, STAND, { pos: [0, 0.82, -0.4], rot: [0, 2, 0, -24], sp: [4, 0, 0], hpL: [50, 0, 0], knL: 62, anL: 18, hpR: [40, 0, 0], knR: 62, anR: 0, toR: 24, shL: [-40, 0, 0], shR: [-36, 0, 0], elL: 14, elR: 14 }),
  // off the toes, the right arm punching up, the left arm staying low
  key(1.19, STAND, { pos: [0, 0.99, -0.32], rot: [0, 4, 0, -36], sp: [2, 4, 0], ch: [-2, 4, 0], hpL: [22, 0, 0], knL: 28, anL: -16, toL: 28, hpR: [14, 0, 0], knR: 28, anR: -14, toR: 30, shL: [40, 30, 0], shR: [134, 8, 0], elL: 24, elR: 10 }),
];
/** take-off: tall, the right arm over the head, the left arm pulled down, the turn under way */
const SIDE_OFF: Pose = pose(STAND, sym({ kn: 7, an: -34, to: 20 }), { pos: [0, 1.1, -0.27], rot: [0, 12, 0, -50], sp: [0, 8, 0], ch: [0, 8, 0], nk: [0, 10, 0], hpL: [4, 0, 0], hpR: [-2, 0, 0], shL: [30, 60, 0], shR: [176, -10, 0], elL: 30, elR: 6 });
const SIDE_RUN_FEET: Contact[] = [
  ...mirrorContacts(hurdleContacts(0)),
  { limb: 'fL', from: 0.94, to: 1.1, at: [0.08, 0.08, -0.22], y: 'floor', flat: true, yaw: -45 },
  { limb: 'fL', from: 1.1, to: 1.22, at: [-0.025, 0.024, -0.115], y: 'floor', on: 'toes' },
  { limb: 'fR', from: 1.04, to: 1.19, at: [-0.16, 0.024, -0.34], y: 'floor', on: 'toes' },
];
/** in the air: knees coming up, tight ball, opening to spot the floor */
const SIDE_IN: Pose = pose(sym({ hp: [70, 4, 0], kn: 80, an: -30, sh: [70, 20, 0], el: 50, hd: 0.5 }), { sp: [14, 6, 0], ch: [8, 4, 0], nk: [8, 8, 0] });
const SIDE_OPEN: Pose = pose(sym({ hp: [70, 6, 0], kn: 76, an: -10, sh: [80, 40, 0], el: 24, hd: 0.3 }), { sp: [10, -2, 0], ch: [4, -2, 0], nk: [-8, -6, 0] });
/** both feet down side by side, knees giving, then standing */
const SIDE_LAND: Pose = pose(sym({ hp: [42, 8, -4], kn: 44, an: 10, sh: [86, 40, 0], el: 16 }), { pos: [0, 0.88, -0.04], rot: [0, 6, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0] });
const SIDE_SINK: Pose = pose(sym({ hp: [76, 10, -6], kn: 88, an: 24, sh: [80, 36, 0], el: 14 }), { pos: [0, 0.72, -0.08], rot: [0, 16, 0, 0], sp: [10, 0, 0], ch: [2, 0, 0], nk: [-12, 0, 0] });

STEPS_FLIP.push({
  // jog in, plant the left foot ahead at 45 degrees, punch the right arm up, pull the left down and turn the shoulders
  // in a straight jump: both feet land, no flip
  id: 'angled-block-jump',
  name: 'Angled block and arm throw',
  view: 300,
  tilt: 8,
  speed: 0.45,
  still: 7,
  keys: [
    ...SIDE_RUN,
    key(1.28, SIDE_OFF, { rot: [0, 4, 0, -46], air: 0.3 }),
    key(1.5, STAND, sym({ hp: [2, 2, 0], kn: 2, an: -36 }), { rot: [0, 2, 0, -76], sp: [0, 6, 0], ch: [0, 8, 0], nk: [0, 6, 0], shL: [24, 40, 0], elL: 50, shR: [174, -10, 0], elR: 8 }),
    key(1.77, sideways(TOUCH, 0.06), { shL: [30, 30, 0], elL: 30, shR: [120, 10, 0], elR: 14, land: true }),
    key(1.85, sideways(CATCH, 0.06)),
    key(2.04, sideways(ABSORB, 0.06)),
    key(2.7, sideways(STAND, 0.06), sym({ hp: [2, 0, 0] }), { hold: 0.35 }),
  ],
  contacts: [...SIDE_RUN_FEET, ...sideFeet(1.77, 1.85, 0.06, true), ...sideFeet(1.88, 3.05, 0.06)],
});

STEPS_FLIP.push({
  // run in, block, throw the arms and turn over sideways in a tuck, landing on both feet on a crash mat
  id: 'side-flip-crash-mat',
  name: 'Side flip onto a crash mat',
  view: 285,
  tilt: 8,
  speed: 0.45,
  still: 9,
  props: [{ kind: 'mat', z: 1.05, w: 1.8, d: 1.8, h: 0.3 }],
  keys: [
    ...SIDE_RUN,
    key(1.28, SIDE_OFF, { air: 0.42 }),
    key(1.42, SIDE_IN, { rot: [0, 84, 0, -72] }),
    key(1.55, BALL, { rot: [0, 184, 0, -86] }),
    key(1.68, BALL, { rot: [0, 276, 0, -90], nk: [2, 0, 0] }),
    key(1.81, SIDE_OPEN, { rot: [0, 330, 0, -90] }),
    key(1.96, sideways(SIDE_LAND, 0.82, 353, 0.3), { land: true }),
    key(2.2, sideways(SIDE_SINK, 0.85, 358, 0.3)),
    key(2.86, sideways(STAND, 0.85, 360, 0.3), sym({ hp: [2, 0, 0] }), { hold: 0.35 }),
  ],
  contacts: [...SIDE_RUN_FEET, ...sideFeet(1.96, 3.21, 0.85)],
});

{
  const h = 0.45;
  STEPS_FLIP.push({
    // step in with the block, throw the arms and roll over a knee-high stack with the back, left side first,
    // coming off it into a squat on the mattress behind
    id: 'side-roll-over-stack',
    name: 'Side roll over a soft stack',
    view: 290,
    tilt: 10,
    speed: 0.45,
    still: 9,
    props: [{ kind: 'box', z: 0.42, w: 1.3, d: 0.5, h, soft: true }, { kind: 'mat', z: 1.6, w: 1.6, d: 1.8, h: 0.2 }],
    keys: [
      ...SIDE_RUN,
      key(1.28, SIDE_OFF, { pos: [0, 1.08, -0.25], rot: [0, 18, 0, -42], air: 0.16 }),
      key(1.44, SIDE_IN, { rot: [0, 88, 0, -56], shL: [64, 14, -30], elL: 128, nk: [24, -10, -20] }),
      key(1.58, BALL, { rot: [0, 160, -4, -42], sp: [28, 0, 0], ch: [22, 0, 0], nk: [40, -14, -36] }),
      // chin in and the head turned away: the upper back meets the stack, the head stays clear
      key(1.72, BALL, { pos: [0, 0.86, 0.52], rot: [0, 208, 0, -26], sp: [28, 0, 0], ch: [22, 0, 0], nk: [40, -14, -36], land: true }),
      key(1.9, BALL, { pos: [0, 0.68, 0.74], rot: [0, 264, 0, -24], sp: [26, 0, 0], ch: [18, 0, 0], nk: [30, -8, -20] }),
      // the seat rolls off the far edge, the feet reach for the mattress
      key(2.08, sym({ hp: [112, 6, -4], kn: 112, an: 0, sh: [80, 20, 0], el: 40 }), { pos: [0, 0.68, 0.98], rot: [0, 316, 0, -40], sp: [20, 0, 0], ch: [10, 0, 0], nk: [0, 0, 0] }),
      key(2.26, sym({ hp: [104, 10, -6], kn: 120, an: 22, sh: [88, 16, 0], el: 16 }), { pos: [0.04, 0.68, 1.2], rot: [0, 356, 0, -62], sp: [16, 0, 0], ch: [6, 0, 0], nk: [-6, 0, 0] }),
      key(2.5, sym({ hp: [104, 10, -6], kn: 122, an: 28, sh: [84, 16, 0], el: 14 }), { pos: [0.08, 0.68, 1.26], rot: [0, 374, 0, -62], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-16, 0, 0] }),
      key(3.15, STAND, sym({ hp: [2, 0, 0] }), { pos: [0, 1.18, 1.3], rot: [0, 360, 0, -62], hold: 0.35 }),
    ],
    contacts: [
      ...SIDE_RUN_FEET,
      { limb: 'trunk', from: 1.74, to: 1.94, y: h },
      { limb: 'fL', from: 2.26, to: 3.5, at: [0.07, 0, 1.43], y: 'surface', flat: true },
      { limb: 'fR', from: 2.26, to: 3.5, at: [-0.07, 0, 1.17], y: 'surface', flat: true },
    ],
  });
}

STEPS_FLIP.push({
  // the left hand is thrown down to the mat, fingers turned in, elbow soft, and the hips go over it in a tuck; the
  // right hand stays by the hip, ready to catch
  id: 'hand-assisted-side-flip',
  name: 'Hand-assisted side flip',
  view: 285,
  tilt: 8,
  speed: 0.45,
  still: 9,
  props: [{ kind: 'mat', z: 0.85, w: 1.6, d: 2.0, h: 0.05 }],
  keys: [
    ...SIDE_RUN,
    key(1.28, SIDE_OFF, { rot: [0, 18, 0, -52], shL: [70, 50, 0], elL: 24, shR: [120, 0, 0], elR: 30, air: 0.04 }),
    key(1.42, SIDE_IN, { pos: [0, 1.1, 0.1], rot: [0, 82, 0, -70], shL: [110, 70, 0], elL: 16, prL: 0, wrL: [40, 0], hdL: 0, shR: [30, 30, 0], elR: 70, land: true }),
    key(1.56, BALL, { pos: [0, 1.06, 0.5], rot: [0, 160, 0, -80], hpL: [112, 4, 0], hpR: [112, 4, 0], shL: [168, 80, 0], elL: 20, wrL: [80, 0], hdL: 0, shR: [4, 30, 0], elR: 80, sp: [14, 0, 0], ch: [8, 0, 0], nk: [4, 0, 0] }),
    key(1.7, BALL, { pos: [0, 0.98, 0.86], rot: [0, 244, 0, -88], shL: [164, 80, 0], elL: 24, wrL: [60, 0], shR: [0, 30, 0], elR: 70 }),
    key(1.82, SIDE_OPEN, { pos: [0.02, 0.9, 1.02], rot: [0, 310, 0, -90], shR: [6, 30, 0], elR: 50 }),
    key(1.94, sideways(SIDE_LAND, 1.12, 346, -0.02), { shR: [10, 34, 0], elR: 40 }),
    key(2.18, sideways(SIDE_SINK, 1.2, 358, -0.03), { shR: [20, 34, 0], elR: 36 }),
    key(2.86, sideways(STAND, 1.22, 360, 0.05), sym({ hp: [2, 0, 0] }), { hold: 0.35 }),
  ],
  contacts: [
    ...SIDE_RUN_FEET,
    { limb: 'hL', from: 1.51, to: 1.57, at: [-0.08, 0, 0.5], y: 'surface', flat: true, yaw: -60 },
    ...sideFeet(1.94, 3.21, 1.22),
  ],
});

STEPS_FLIP.push({
  // one easy bounce, then up tall and the left arm drives down: a tight sideways tuck while still rising, and open to
  // land on both feet
  id: 'trampoline-side-flip',
  name: 'Side flip on a trampoline',
  view: 270,
  tilt: 14,
  speed: 0.45,
  still: 8,
  props: [{ kind: 'trampoline' }],
  bed: [[0, 0.03], [0.5, 0.12], [0.72, 0], [1.24, 0], [1.46, 0.2], [1.74, 0], [2.7, 0], [2.92, 0.2], [3.6, 0.03]],
  keys: [
    key(0, sideways(STAND, -0.05), { hold: 0.25 }),
    key(0.5, sideways(pose(DIP, sym({ hp: [46, 0, 0], kn: 56, an: 14, sh: [-40, 0, 0] }), { pos: [0, 0.85, -0.06], rot: [0, 10, 0, 0] }), -0.05)),
    key(0.66, sideways(pose(PUSH, { pos: [0, 1.03, 0.05] }), -0.05), sym({ sh: [110, 0, 0] })),
    key(0.72, sideways(pose(LIFT, { pos: [0, 1.09, 0.06] }), -0.05), sym({ sh: [130, 0, 0] }), { air: 0.32 }),
    key(1.24, sideways(TOUCH, -0.05), sym({ sh: [60, 0, 0] }), { land: true }),
    key(1.46, sideways(pose(DIP, sym({ hp: [52, 0, 0], kn: 64, an: 16 }), { pos: [0, 0.83, -0.08], rot: [0, 12, 0, 0] }), -0.05)),
    key(1.66, sideways(pose(PUSH, { pos: [0, 1.03, 0.05] }), -0.04)),
    // tall first, then the left arm goes down and the turn starts
    key(1.74, sideways(pose(LIFT, { pos: [0, 1.11, 0.04] }), -0.03, 6), { shL: [146, 40, 0], elL: 10, sp: [0, 0, 6], ch: [0, 0, 6], air: 0.95 }),
    key(1.96, SIDE_IN, { rot: [0, 80, 0, -90] }),
    key(2.14, BALL, { rot: [0, 182, 0, -90] }),
    key(2.3, BALL, { rot: [0, 274, 0, -90], nk: [2, 0, 0] }),
    key(2.46, SIDE_OPEN, { rot: [0, 328, 0, -90] }),
    key(2.7, sideways(SIDE_LAND, 0.05, 357, 0.07), sym({ hp: [28, 6, 0], kn: 30, an: 8 }), { land: true }),
    key(2.92, sideways(SIDE_SINK, 0.05, 359, 0.05), sym({ hp: [64, 8, -4], kn: 76, an: 20 })),
    key(3.6, sideways(STAND, 0.05, 360), sym({ hp: [2, 0, 0] }), { hold: 0.35 }),
  ],
  contacts: [
    ...sideFeet(0, 0.46, -0.05),
    ...sideFeet(0.48, 0.62, -0.05, true),
    ...sideFeet(1.24, 1.3, -0.05, true),
    ...sideFeet(1.32, 1.5, -0.05),
    ...sideFeet(1.52, 1.64, -0.05, true),
    ...sideFeet(2.7, 3.95, 0.05),
  ],
});

{
  // the finished shoulder roll, mirrored to the left shoulder, from the moment the hips pass over the hands
  const dt = 0.32;
  const roll = mirrorKeys(GROUND.find((m) => m.id === 'shoulder-roll')!.keys.slice(3), dt);
  /** hips over the hands, the lead leg pushing off, the back leg swinging up: the way into the roll */
  const over = key(1.04, { pos: [0, 0.8, 0.1], rot: [0, 102, -6, 8], sp: [26, 0, 0], ch: [24, 0, 0], nk: [40, -12, -30], hpL: [112, 4, 0], knL: 66, anL: -4, toL: 46, hpR: [62, 6, 0], knR: 48, anR: -20, toR: 0, shL: [100, -12, -4], elL: 60, prL: 68, wrL: [78, 26], shR: [100, 0, 8], elR: 58, prR: 68, wrR: [78, 26] });
  const rollOn: Key[] = [over, { ...roll[0], knR: 122 }, ...roll.slice(1)];
  const rollPins: Contact[] = [
    { limb: 'fL', from: 0.86, to: 1.1, at: [0.1, 0, 0.168], y: 'surface', on: 'toes' },
    { limb: 'hR', from: 0.77, to: 1.14 + dt, at: [-0.19, 0.08, 0.3], flat: false },
    { limb: 'hL', from: 0.84, to: 1.1 + dt, at: [0.04, 0.08, 0.32], flat: true, yaw: 22 },
    { limb: 'trunk', from: 1.2 + dt, to: 1.76 + dt, y: 'surface' },
  ];
  /** the second roll, one full turn over already, goes back the other way: `later` seconds after the first, over a spot BACK metres down the mat */
  const later = 4.42;
  const BACK = 0.95;
  const there = (p: V3): V3 => [-p[0], p[1], BACK - p[2]];
  const back = (k: Key): Key => ({ ...k, t: k.t + later, ...(k.pos ? { pos: there(k.pos) } : {}), ...(k.rot ? { rot: [k.rot[0] + 180, k.rot[1] + 360, k.rot[2], k.rot[3]] as Pose['rot'] } : {}) });
  const backPin = (c: Contact): Contact => ({ ...c, from: c.from + later, to: c.to + later, ...(c.at ? { at: there(c.at) } : {}), ...(c.yaw !== undefined ? { yaw: c.yaw + 180 } : {}) });
  STEPS_FLIP.push({
    // from one knee, left foot in front: the left arm threads in beside the lead foot, the left shoulder goes down and
    // the roll runs across the back to the right hip, up onto the feet; then turn round and the same roll back again
    // from standing, the left foot stepped in front
    id: 'kneeling-side-shoulder-roll',
    name: 'Side shoulder roll, kneeling, then standing',
    view: 296,
    tilt: 12,
    speed: 0.5,
    still: 2,
    props: [{ kind: 'mat', z: 0.45, w: 1.4, d: 2.9, h: 0.05 }],
    keys: [
      key(0, STAND, { pos: [0, 0.6, -0.42], hpL: [88, 4, 0], knL: 88, anL: 0, hpR: [-8, 4, 0], knR: 82, anR: -60, toR: 0, shL: [44, 14, 0], elL: 26, shR: [24, 16, 0], elR: 26, hold: 0.4 }),
      // chest down over the lead thigh, right hand flat ahead, the left hand reaching in past the lead foot
      key(0.72, { pos: [0, 0.62, -0.2], rot: [0, 58, -2, 0], sp: [22, 0, 4], ch: [20, 0, 6], nk: [26, -6, -14], hpL: [128, 4, 0], knL: 100, anL: 24, hpR: [48, 4, 0], knR: 80, anR: -50, toR: 0, shL: [80, -10, -4], elL: 30, prL: 66, wrL: [80, 20], hdL: 0, shR: [78, 4, 8], elR: 30, prR: 66, wrR: [80, 20], hdR: 0 }),
      // the lead leg pushes, the hips rise over the hands, the back leg swings up behind
      ...rollOn.slice(0, -1),
      { ...rollOn[rollOn.length - 1], hold: 0.1 },
      // turn round to the left in three steps: left foot, right foot, left foot into a stride
      key(3.52, STAND, { pos: [-0.05, 1.01, 1.38], rot: [36, 360, 0, 0], hpL: [24, 20, 0], knL: 58, anL: 8, hpR: [4, 0, 0], knR: 6, anR: 2, shL: [14, 50, 0], shR: [14, 50, 0], elL: 14, elR: 14 }),
      key(3.76, STAND, { pos: [-0.01, 1.0, 1.27], rot: [84, 360, 0, 0], hpL: [6, 10, 0], knL: 10, anL: 4, hpR: [20, 0, 0], knR: 52, anR: 6, toR: 0, shL: [16, 50, 0], shR: [16, 50, 0], elL: 14, elR: 14 }),
      key(3.98, STAND, { pos: [0.03, 1.01, 1.22], rot: [132, 360, 0, 0], hpL: [4, 0, 0], knL: 8, anL: 4, hpR: [20, 20, 0], knR: 60, anR: 8, toR: 0, shL: [16, 40, 0], shR: [16, 40, 0], elL: 14, elR: 14 }),
      key(4.2, STAND, { pos: [0.05, 1.0, 1.3], rot: [170, 360, 0, 0], hpL: [10, 0, 0], knL: 24, anL: 0, hpR: [2, 6, 0], knR: 8, anR: 4, shL: [24, 24, 0], shR: [20, 24, 0], elL: 18, elR: 18 }),
      key(4.4, STAND, { pos: [0.04, 0.98, 1.24], rot: [178, 362, 0, 0], hpL: [40, 0, 0], knL: 60, anL: 8, hpR: [-4, 6, 0], knR: 10, anR: 8, shL: [34, 16, 0], shR: [22, 18, 0], elL: 22, elR: 22 }),
      // the stride: left foot in front, standing
      back(key(0.24, STAND, { pos: [0, 0.93, -0.2], rot: [0, 6, 0, 0], hpL: [34, 4, 0], knL: 30, anL: 4, hpR: [-20, 4, 0], knR: 18, anR: 10, shL: [44, 14, 0], elL: 26, shR: [30, 16, 0], elR: 26, hold: 0.12 })),
      back(key(0.76, { pos: [0, 0.655, -0.13], rot: [0, 64, -2, 0], sp: [24, 0, 4], ch: [22, 0, 6], nk: [26, -6, -14], hpL: [124, 4, 0], knL: 82, anL: 20, toL: 0, hpR: [52, 4, 0], knR: 44, anR: -14, toR: 30, shL: [88, -10, -4], elL: 30, prL: 66, wrL: [80, 20], hdL: 0, shR: [86, 4, 8], elR: 30, prR: 66, wrR: [80, 20], hdR: 0 })),
      ...rollOn.map(back),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.86, at: [0.1, 0, 0.02], y: 'surface', flat: true },
      { limb: 'kR', from: 0, to: 0.5, at: [-0.1, 0, -0.5], y: 'surface' },
      { limb: 'fR', from: 0, to: 0.54, at: [-0.1, 0.112, -0.915] },
      ...rollPins,
      { limb: 'fL', from: 1.84 + dt, to: 3.3, y: 'surface', flat: true },
      { limb: 'fR', from: 1.84 + dt, to: 3.7, y: 'surface', flat: true },
      { limb: 'fL', from: 3.76, to: 4.24, at: [0.04, 0, 1.16], y: 'surface', flat: true, yaw: 100 },
      { limb: 'fR', from: 4.18, to: 4.9, at: [0.1, 0, 1.46], y: 'surface', flat: true, yaw: 164 },
      { limb: 'fR', from: 4.9, to: 5.32, at: [0.141, 0, 1.318], y: 'surface', on: 'toes' },
      backPin({ limb: 'fL', from: 0.24, to: 0.84, at: [0.1, 0, 0.02], y: 'surface', flat: true, yaw: 0 }),
      ...rollPins.map(backPin),
      backPin({ limb: ['fL', 'fR'], from: 1.84 + dt, to: 3.2 + dt, y: 'surface', flat: true }),
    ],
  });
}
