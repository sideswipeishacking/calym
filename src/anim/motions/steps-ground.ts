/** Motions of single ground steps: rolls, falls, kick-ups, dive rolls, back extension rolls, macaco. */
import { key, mirrorContacts, mirrorKeys, PALMS, pose, REST, STAND, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose, V3 } from '../types';
import { CORE } from './core.ts';
import { BLOCK_Z, CATCH, DIP, DRIVE, hurdle, hurdleContacts, LIFT, PUSH, TOUCH } from './flips.ts';
import { GROUND, ROLL_SQUAT } from './ground.ts';

export const STEPS_GROUND: Motion[] = [];

/** mat thickness of the rolling mats, and the heights of hands and feet on top of it (as in ground.ts) */
const MAT = 0.05;
const ON = { hand: MAT + 0.03, foot: MAT + 0.08, ball: MAT + 0.022 };

const of = (list: Motion[], id: string) => list.find((m) => m.id === id)!;
/** every key of a motion with all its channels written out (holds, flights and landings dropped), so any part of it can be reused */
const full = (keys: Key[]): Key[] => {
  let acc: Pose = REST;
  return keys.map(({ t, hold: _h, air: _a, land: _l, breathe: _b, ...p }) => ({ ...(acc = { ...acc, ...p }), t }));
};
/** keys and pins moved in time and along z (`spin` = somersaults already done, in degrees) */
const later = (keys: Key[], dt: number, dz = 0, spin = 0): Key[] =>
  keys.map((k) => ({
    ...k,
    t: k.t + dt,
    ...(k.pos ? { pos: [k.pos[0], k.pos[1], k.pos[2] + dz] as V3 } : {}),
    ...(k.rot ? { rot: [k.rot[0], k.rot[1] + spin, k.rot[2], k.rot[3]] as Pose['rot'] } : {}),
  }));
const laterPins = (pins: Contact[], dt: number, dz = 0): Contact[] =>
  pins.map((c) => ({ ...c, from: c.from + dt, to: c.to + dt, ...(c.at ? { at: [c.at[0], c.at[1], c.at[2] + dz] as V3 } : {}) }));

/** where the feet stand in a squat on the mat whose hips are at z = −0.1 */
const SQUAT_L: V3 = [0.158, ON.foot, -0.039];
const SQUAT_R: V3 = [-0.158, ON.foot, -0.039];
const squatFeet = (from: number, to: number, dz = 0): Contact[] => [
  { limb: 'fL', from, to, at: [SQUAT_L[0], SQUAT_L[1], SQUAT_L[2] + dz], flat: true },
  { limb: 'fR', from, to, at: [SQUAT_R[0], SQUAT_R[1], SQUAT_R[2] + dz], flat: true },
];

const FR = full(of(GROUND, 'forward-roll').keys);
const BR = full(of(GROUND, 'backward-roll').keys);
/** tall standing on the rolling mat, feet where a squat has them, arms up by the ears */
const TALL: Pose = pose(STAND, sym({ hp: [6, 90, 0], sh: [160, 80, 0], el: 0, sc: [12, 0], hd: 0.1 }), { pos: [0, 0.965 + MAT, -0.04] });

// ---------------------------------------------------------------- rocking

/** a tight ball, the hands on the front of the shins */
const BALL: Pose = pose(PALMS, sym({ hp: [130, 5, -5], kn: 146, an: 4, to: 0, sh: [47.8, 35.3, 30], el: 87.6, pr: 50, wr: [0, 0], hd: 0.55 }), {
  sp: [26, 0, 0],
  ch: [24, 0, 0],
  nk: [32, 0, 0],
});
/** the same ball on the feet, hips just off the heels */
const BALL_SQUAT: Pose = pose(BALL, sym({ hp: [124, 8, -6], kn: 140, an: 28, sh: [47.8, 26.5, 30], el: 62.4 }), { pos: [0, 0.44, -0.1], rot: [0, 33, 0, 0], sp: [22, 0, 0], ch: [20, 0, 0], nk: [8, 0, 0] });
/** palms up beside the ears, elbows forward, fingers pointing back over the shoulders */
const EAR_HANDS: Pose = sym({ sh: [160, 20, -20], el: 145, pr: 0, wr: [80, 0], hd: 0 });
/** a wheel: seat to upper back in one curve, the legs less folded, the hands wider beside the head */
const WHEEL: Pose = pose(EAR_HANDS, sym({ hp: [112, 6, -4], kn: 78, an: -20, to: 0, sh: [150, 42, -20], el: 138 }), { sp: [24, 0, 0], ch: [22, 0, 0], nk: [32, 0, 0] });

STEPS_GROUND.push(
  {
    // rocking ball: sitting hugging the shins, roll back onto the shoulder blades and forward onto the feet, one round
    // shape the whole time, the hands never leaving the shins
    id: 'rocking-ball',
    name: 'Rocking ball',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.5,
    still: 0,
    props: [{ kind: 'mat', z: -0.4, w: 1.3, d: 1.9, h: MAT }],
    keys: [
      key(0, BALL, sym({ an: 10 }), { pos: [0, 0.21, -0.29], rot: [0, -14, 0, 0], nk: [22, 0, 0], hold: 0.25 }),
      key(0.62, BALL, sym({ an: -6 }), { pos: [0, 0.2, -0.44], rot: [0, -58, 0, 0] }),
      key(0.95, BALL, sym({ an: -14 }), { pos: [0, 0.2, -0.585], rot: [0, -118, 0, 0], nk: [36, 0, 0] }),
      key(1.28, BALL, sym({ an: -4 }), { pos: [0, 0.2, -0.45], rot: [0, -60, 0, 0] }),
      key(1.52, BALL, sym({ an: 16 }), { pos: [0, 0.25, -0.28], rot: [0, -12, 0, 0], nk: [18, 0, 0] }),
      key(1.85, BALL_SQUAT, { hold: 0.3 }),
      key(2.65, BALL, sym({ an: 10 }), { pos: [0, 0.21, -0.29], rot: [0, -14, 0, 0], nk: [22, 0, 0] }),
    ],
    contacts: [
      ...squatFeet(0, 0.3),
      { limb: 'trunk', from: 0, to: 1.48, y: 'surface' },
      ...squatFeet(1.56, 2.65),
      { limb: 'trunk', from: 2.55, to: 2.65, y: 'surface' },
    ],
  },
  {
    // the back roll's hands in a rock: a tight tuck with the palms up beside the ears, roll back until the palms press
    // the mat by the head, then rock forward onto the feet
    id: 'roll-hands-rock',
    name: 'Rocking with roll hands',
    view: 90,
    tilt: 8,
    loop: 'cycle',
    speed: 0.5,
    still: 3,
    props: [{ kind: 'mat', z: -0.45, w: 1.3, d: 2, h: MAT }],
    keys: [
      key(0, BALL, EAR_HANDS, sym({ hp: [122, 7, -6], an: 12 }), { pos: [0, 0.21, -0.29], rot: [0, -14, 0, 0], sp: [22, 0, 0], ch: [20, 0, 0], nk: [24, 0, 0], hold: 0.25 }),
      key(0.62, BALL, EAR_HANDS, sym({ an: -8 }), { pos: [0, 0.2, -0.45], rot: [0, -60, 0, 0] }),
      // hips over the shoulders, the palms flat on the mat beside the ears
      key(0.95, BALL, sym({ hp: [128, 6, -6], kn: 142, an: -22, sh: [155.2, 17.3, -47], el: 144.3, pr: 65.3, wr: [65.1, 30], hd: 0 }), { pos: [0, 0.27, -0.61], rot: [0, -128, 0, 0], sp: [28, 0, 0], ch: [24, 0, 0], nk: [40, 0, 0], hold: 0.1 }),
      key(1.36, BALL, EAR_HANDS, sym({ an: -4 }), { pos: [0, 0.2, -0.46], rot: [0, -62, 0, 0] }),
      key(1.6, BALL, EAR_HANDS, sym({ an: 16 }), { pos: [0, 0.25, -0.28], rot: [0, -12, 0, 0], nk: [18, 0, 0] }),
      // onto the feet, hands still by the ears
      key(1.92, BALL_SQUAT, EAR_HANDS, { hold: 0.3 }),
      key(2.72, BALL, EAR_HANDS, sym({ hp: [122, 7, -6], an: 12 }), { pos: [0, 0.21, -0.29], rot: [0, -14, 0, 0], sp: [22, 0, 0], ch: [20, 0, 0], nk: [24, 0, 0] }),
    ],
    contacts: [
      ...squatFeet(0, 0.3),
      { limb: 'trunk', from: 0, to: 1.54, y: 'surface' },
      { limb: 'hL', from: 0.93, to: 1.08, at: [0.2, ON.hand, -1.2], flat: false },
      { limb: 'hR', from: 0.93, to: 1.08, at: [-0.2, ON.hand, -1.2], flat: false },
      ...squatFeet(1.64, 2.72),
      { limb: 'trunk', from: 2.62, to: 2.72, y: 'surface' },
    ],
  },
  {
    // wheel rocks: roll along the spine from the seat to the upper back like the rim of a wheel, the palms landing flat
    // beside the ears and wider than the shoulders, then roll forward to the seat again
    id: 'wheel-rocks',
    name: 'Wheel rocks with wide hands',
    view: 75,
    tilt: 10,
    loop: 'cycle',
    speed: 0.5,
    still: 2,
    props: [{ kind: 'mat', z: -0.45, w: 1.3, d: 2.1, h: MAT }],
    keys: [
      key(0, WHEEL, { pos: [0, 0.2, -0.28], rot: [0, -16, 0, 0], nk: [24, 0, 0], hold: 0.2 }),
      key(0.55, WHEEL, { pos: [0, 0.2, -0.44], rot: [0, -62, 0, 0] }),
      // upper back down, hips above the shoulders, palms pressing wide of the head
      key(0.92, WHEEL, sym({ hp: [122, 6, -4], kn: 60, sh: [150, 42, -50], el: 135, pr: 65, wr: [70, 20] }), { pos: [0, 0.29, -0.64], rot: [0, -134, 0, 0], sp: [28, 0, 0], ch: [24, 0, 0], nk: [40, 0, 0], hold: 0.12 }),
      key(1.42, WHEEL, { pos: [0, 0.2, -0.45], rot: [0, -64, 0, 0] }),
      key(1.85, WHEEL, { pos: [0, 0.2, -0.28], rot: [0, -16, 0, 0], nk: [24, 0, 0] }),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 1.85, y: 'surface' },
      { limb: 'hL', from: 0.9, to: 1.08, at: [0.29, ON.hand, -1.2], flat: false },
      { limb: 'hR', from: 0.9, to: 1.08, at: [-0.29, ON.hand, -1.2], flat: false },
    ],
  },
);

// ---------------------------------------------------------------- whole rolls from other starts

/** hands flat in front of the feet, chin tucked: a roll's start reached by folding down from standing, hips still high */
const FOLD_DOWN: Pose = pose(FR[1], sym({ hp: [122, 8, -4], kn: 104, an: 22, sh: [86, -2, -9], el: 22 }), { pos: [0, 0.68, -0.06], rot: [0, 72, 0, 0], sp: [26, 0, 0], ch: [24, 0, 0], nk: [34, 0, 0] });

STEPS_GROUND.push(
  {
    // from standing tall with the arms up: fold down, hands on the mat, tuck, roll and come up to standing with the arms
    // up again, no pause on the back
    id: 'standing-forward-roll',
    name: 'Forward roll from standing',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 3,
    props: [{ kind: 'mat', z: 0.55, w: 1.3, d: 2.4, h: MAT }],
    keys: [
      key(0, TALL, { hold: 0.35 }),
      key(0.78, TALL, sym({ hp: [78, 14, -4], kn: 66, an: 22, sh: [122, 30, 0], el: 6, sc: [0, 0], hd: 0 }), { pos: [0, 0.83, -0.16], rot: [0, 40, 0, 0], sp: [14, 0, 0], ch: [12, 0, 0], nk: [6, 0, 0] }),
      key(1.05, FOLD_DOWN),
      ...later(FR.slice(2, 11), 0.52),
      key(3.35, TALL, { pos: [0, 0.965 + MAT, 1.4], rot: [0, 360, 0, 0], hold: 0.4 }),
    ],
    contacts: [
      ...squatFeet(0, 1.06),
      { limb: ['fL', 'fR'], from: 1.06, to: 1.36, y: ON.ball, on: 'toes' },
      { limb: 'hL', from: 1.05, to: 1.66, at: [0.19, ON.hand, 0.3], flat: false },
      { limb: 'hR', from: 1.05, to: 1.66, at: [-0.19, ON.hand, 0.3], flat: false },
      { limb: 'trunk', from: 1.76, to: 2.28, y: 'surface' },
      { limb: ['fL', 'fR'], from: 2.36, to: 3.75, y: ON.foot, flat: true },
    ],
  },
  {
    // from standing: bend down and sit back close to the heels, roll over, push the floor away, arrive in a deep squat
    // and stand up without help
    id: 'standing-back-roll',
    name: 'Back roll from standing to standing',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 5,
    props: [{ kind: 'mat', z: -0.75, w: 1.3, d: 2.6, h: MAT }],
    keys: [
      key(0, STAND, sym({ hp: [6, 90, 0] }), { pos: [0, 0.965 + MAT, -0.04], hold: 0.35 }),
      key(0.72, ROLL_SQUAT, sym({ hp: [84, 12, -5], kn: 84, an: 26, sh: [62, 8, 0] }), { pos: [0, 0.76, -0.17], rot: [0, 38, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], nk: [-4, 0, 0] }),
      key(1.02, ROLL_SQUAT, sym({ hp: [116, 9, -6], kn: 138, an: 26, sh: [92, 12, -10], el: 60 }), { pos: [0, 0.4, -0.17], rot: [0, 14, 0, 0], sp: [16, 0, 0], ch: [14, 0, 0], nk: [16, 0, 0] }),
      ...later(BR.slice(1, 9), 0.7),
      key(3.1, STAND, sym({ hp: [6, 90, 0] }), { pos: [0, 0.965 + MAT, -1.65], rot: [0, -360, 0, 0], hold: 0.4 }),
    ],
    contacts: [
      ...squatFeet(0, 1.28),
      { limb: 'trunk', from: 1.25, to: 1.82, y: 'surface' },
      { limb: 'hL', from: 1.68, to: 2.14, at: [0.2, ON.hand, -1.22], flat: false },
      { limb: 'hR', from: 1.68, to: 2.14, at: [-0.2, ON.hand, -1.22], flat: false },
      { limb: ['fL', 'fR'], from: 2.08, to: 2.26, y: ON.ball, on: 'toes' },
      { limb: ['fL', 'fR'], from: 2.25, to: 3.5, y: ON.foot, flat: true },
    ],
  },
);

/** the contacts of the forward roll and of the back roll over the right shoulder, from the moment the hands go down */
const rollPins = (dt: number, dz: number, stand: number): Contact[] =>
  laterPins(
    [
      { limb: ['fL', 'fR'], from: 0.5, to: 0.84, y: ON.ball, on: 'toes' },
      { limb: 'hL', from: 0.45, to: 1.14, at: [0.19, ON.hand, 0.3], flat: false },
      { limb: 'hR', from: 0.45, to: 1.14, at: [-0.19, ON.hand, 0.3], flat: false },
      { limb: 'trunk', from: 1.24, to: 1.76, y: 'surface' },
      { limb: ['fL', 'fR'], from: 1.84, to: stand - dt, y: ON.foot, flat: true },
    ],
    dt,
    dz,
  );
/** a body lifted onto the mat */
const onMat = (p: Pose, z = 0, spin = 0): Pose => ({ ...p, pos: [p.pos![0], p.pos![1] + MAT, p.pos![2] + z], rot: [p.rot![0], p.rot![1] + spin, p.rot![2], p.rot![3]] });

const BSR = full(of(GROUND, 'back-shoulder-roll').keys);
/** the back shoulder roll done with power: from the upper back the legs drive up and over, almost straight */
const POWER_ROLL: Key[] = [
  ...BSR.slice(1, 3),
  { ...BSR[3], ...sym({ hp: [116, 6, -6], kn: 84, an: -30 }) },
  key(1.09, BSR[4], sym({ hp: [96, 6, -6], kn: 26, an: -36, sh: [140, 10, -30], el: 124 }), { pos: [0, 0.6, -0.8], rot: [0, -170, 27, -28], sp: [24, 0, 0], ch: [18, 0, 0] }),
  { ...BSR[4], ...sym({ hp: [114, 6, -6], kn: 22, an: -30 }), pos: [0, 0.84, -1.0] as V3 },
  { ...BSR[5], ...sym({ hp: [134, 7, -6], kn: 40, an: 12 }), pos: [0, 0.9, -1.22] as V3 },
  ...BSR.slice(6, 9),
].map((k) => ({ ...k, t: 0.3 + (k.t - 0.55) * 0.92 }));
const POWER_PINS: Contact[] = [
  { limb: 'trunk', from: 0.3, to: 0.7, y: 'surface' },
  { limb: ['hL', 'hR'], from: 0.7, to: 1.12, y: ON.hand, flat: true, turn: 30 },
  { limb: ['fL', 'fR'], from: 1.07, to: 1.23, y: ON.ball, on: 'toes' },
];

STEPS_GROUND.push(
  {
    // two forward rolls back to back without a stop, then straight out of the second squat into a tall jump with the
    // arms overhead and a soft landing
    id: 'double-roll-jump',
    name: 'Two rolls into a straight jump',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 23,
    props: [{ kind: 'mat', z: 1.35, w: 1.3, d: 4, h: MAT }],
    keys: [
      key(0, ROLL_SQUAT, { hold: 0.25 }),
      ...later(FR.slice(1, 11), -0.05),
      // the squat runs straight into the second roll
      ...later(FR.slice(1, 11), 1.82, 1.443, 360),
      key(4.14, onMat(DRIVE, 2.86, 720)),
      key(4.21, onMat(PUSH, 2.86, 720)),
      key(4.25, onMat(LIFT, 2.86, 720), { air: 0.36 }),
      key(4.52, onMat(LIFT, 2.86, 720), sym({ an: -40, to: 0, sh: [176, 0, 0], el: 0 })),
      key(4.79, onMat(TOUCH, 2.9, 720), { land: true }),
      key(4.88, onMat(CATCH, 2.9, 720)),
      key(5.1, onMat(DIP, 2.86, 720), sym({ sh: [70, 6, 0], hp: [66, 0, 0], kn: 80 })),
      key(5.75, STAND, sym({ hp: [4, 0, 0] }), { pos: [0, 0.97 + MAT, 2.86], rot: [0, 720, 0, 0], hold: 0.35 }),
    ],
    contacts: [
      ...squatFeet(0, 0.45),
      ...rollPins(-0.05, 0, 2.3),
      ...rollPins(1.82, 1.443, 4.02),
      { limb: 'fL', from: 4.04, to: 4.15, at: [0.12, ON.ball, 3.02], on: 'toes' },
      { limb: 'fR', from: 4.04, to: 4.15, at: [-0.12, ON.ball, 3.02], on: 'toes' },
      { limb: 'fL', from: 4.79, to: 4.87, at: [0.12, ON.ball, 3.02], on: 'toes' },
      { limb: 'fR', from: 4.79, to: 4.87, at: [-0.12, ON.ball, 3.02], on: 'toes' },
      { limb: 'fL', from: 4.9, to: 6.1, at: [0.12, ON.foot, 2.87], flat: true },
      { limb: 'fR', from: 4.9, to: 6.1, at: [-0.12, ON.foot, 2.87], flat: true },
    ],
  },
  {
    // quick back rolls without a stop, the legs driving up and over each time: the first over the right shoulder, the
    // next over the left
    id: 'power-back-rolls',
    name: 'Power back rolls',
    view: 70,
    tilt: 10,
    speed: 0.5,
    still: 4,
    props: [{ kind: 'mat', z: -1.65, w: 1.4, d: 4.3, h: MAT }],
    keys: [
      key(0, ROLL_SQUAT, { hold: 0.1 }),
      ...POWER_ROLL,
      ...mirrorKeys(later(POWER_ROLL, 1.3, -1.61, -360)),
      key(3.15, STAND, sym({ hp: [6, 90, 0] }), { pos: [0, 0.97 + MAT, -3.27], rot: [0, -720, 0, 0], hold: 0.35 }),
    ],
    contacts: [
      ...squatFeet(0, 0.33),
      ...POWER_PINS,
      { limb: ['fL', 'fR'], from: 1.22, to: 1.63, y: ON.foot, flat: true },
      ...mirrorContacts(laterPins(POWER_PINS, 1.3)),
      { limb: ['fL', 'fR'], from: 2.52, to: 3.5, y: ON.foot, flat: true },
    ],
  },
);

// ---------------------------------------------------------------- dive rolls

const DR = full(of(GROUND, 'dive-roll').keys);
/** the roll of a dive from "hips over the bending arms", heels pulled in, to standing; the hands at z */
const diveOut = (dt: number, handsZ: number): Key[] => later([{ ...DR[5], ...sym({ hp: [142, 5, -4], kn: 122, an: -30, to: 0 }) }, ...DR.slice(6)], dt, handsZ - 1.05);
const divePins = (dt: number, handsZ: number, end: number, hands = 1.06): Contact[] => [
  { limb: 'hL', from: hands + dt, to: 1.36 + dt, at: [0.19, ON.hand, handsZ], flat: false },
  { limb: 'hR', from: hands + dt, to: 1.36 + dt, at: [-0.19, ON.hand, handsZ], flat: false },
  { limb: 'trunk', from: 1.46 + dt, to: 1.96 + dt, y: 'surface' },
  { limb: ['fL', 'fR'], from: 2.06 + dt, to: end, y: ON.foot, flat: true },
];
/** a long flat dive, arms reaching ahead for the mat */
const DIVE: Pose = pose(DR[3], sym({ hp: [12, 6, 0], kn: 2, an: -40, to: 0, sh: [152, 18, 0], el: 6 }), { sp: [6, 0, 0], ch: [6, 0, 0], nk: [-4, 0, 0] });
/** hands meeting the mat, elbows starting to give, the legs still long behind */
const DIVE_HANDS: Pose = pose(DR[4], sym({ hp: [46, 6, 0], kn: 14 }));

STEPS_GROUND.push(
  {
    // from standing, the hands go down far in front of the feet; the legs push the hips up and over them, so the roll
    // travels instead of dropping straight down
    id: 'reaching-forward-roll',
    name: 'Reaching forward roll',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 2,
    props: [{ kind: 'mat', z: 0.4, w: 1.3, d: 2.9, h: MAT }],
    keys: [
      key(0, TALL, { pos: [0, 0.965 + MAT, -0.46], hold: 0.3 }),
      key(0.62, TALL, sym({ hp: [74, 12, -4], kn: 62, an: 20, sh: [140, 30, 0], el: 2, sc: [8, 0], hd: 0 }), { pos: [0, 0.83, -0.5], rot: [0, 50, 0, 0], sp: [8, 0, 0], ch: [8, 0, 0], nk: [0, 0, 0] }),
      // the hands land a long step ahead of the feet, hips high
      key(0.95, FR[1], sym({ hp: [92, 8, -4], kn: 42, an: 14, to: 20, sh: [122, 4, -10], el: 8 }), { pos: [0, 0.8, -0.27], rot: [0, 98, 0, 0], sp: [14, 0, 0], ch: [12, 0, 0], nk: [18, 0, 0] }),
      // the legs push long through the toes, the shoulders travel over the hands
      key(1.18, FR[2], sym({ hp: [90, 6, -4], kn: 14, an: -20, to: 40, sh: [108, -2, -9], el: 40 }), { pos: [0, 0.92, 0.02], rot: [0, 116, 0, 0], sp: [22, 0, 0], ch: [20, 0, 0], nk: [34, 0, 0] }),
      key(1.4, FR[3], sym({ hp: [150, 5, -4], kn: 104, an: -30, to: 0 })),
      ...later(FR.slice(4, 11), 0.42),
      key(3.2, STAND, sym({ hp: [4, 90, 0] }), { pos: [0, 0.97 + MAT, 1.4], rot: [0, 360, 0, 0], hold: 0.35 }),
    ],
    contacts: [
      ...squatFeet(0, 0.86, -0.42),
      { limb: 'fL', from: 0.86, to: 1.2, at: [0.158, ON.ball, -0.311], on: 'toes' },
      { limb: 'fR', from: 0.86, to: 1.2, at: [-0.158, ON.ball, -0.311], on: 'toes' },
      ...rollPins(0.42, 0, 3.55).slice(3),
      { limb: 'hL', from: 0.95, to: 1.56, at: [0.19, ON.hand, 0.3], flat: false },
      { limb: 'hR', from: 0.95, to: 1.56, at: [-0.19, ON.hand, 0.3], flat: false },
    ],
  },
  {
    // over a rolled-up mat: jump off both feet, toss the arms out long, the whole body clears the roll, the hands catch
    // on the far side and the roll runs on to standing
    id: 'dive-roll-over-mat',
    name: 'Dive roll over a rolled mat',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 3,
    props: [
      { kind: 'roll', z: 0.52, r: 0.17, len: 1.3 },
      { kind: 'mat', z: 2.1, w: 1.4, d: 2.5, h: MAT },
    ],
    keys: [
      ...DR.slice(0, 2).map((k): Key => ({ ...k, pos: [0, k.pos![1] - MAT, k.pos![2]] as V3, ...(k.t ? {} : { hold: 0.3 }) })),
      key(0.72, DR[2], { pos: [0, 0.97, 0.16], rot: [0, 30, 0, 0] }),
      key(0.8, DR[2], sym({ hp: [22, 4, 0], kn: 16, an: -36, to: 30, sh: [150, 20, 0] }), { pos: [0, 1.05, 0.33], rot: [0, 42, 0, 0], air: 0.14 }),
      key(0.98, DIVE, { rot: [0, 80, 0, 0] }),
      key(1.22, DIVE_HANDS, { pos: [0, 0.86, 1.22], rot: [0, 112, 0, 0], land: true }),
      ...diveOut(0.18, 1.5),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.58, at: [0.12, 0.08, -0.014], flat: true },
      { limb: 'fR', from: 0, to: 0.58, at: [-0.12, 0.08, -0.014], flat: true },
      { limb: 'fL', from: 0.58, to: 0.73, at: [0.12, 0.022, 0.134], on: 'toes' },
      { limb: 'fR', from: 0.58, to: 0.73, at: [-0.12, 0.022, 0.134], on: 'toes' },
      ...divePins(0.18, 1.5, 3.6),
    ],
  },
);

/** the hurdle run-in with one more step in front of it: right foot, left foot, a low hop onto both feet at BLOCK_Z */
const RUN_IN: Key[] = (() => {
  const h = full(hurdle(0));
  const [side] = [mirrorKeys(h.slice(1, 3))];
  return [
    { ...h[0], t: 0, hold: 0.25, pos: [0, 0.98, -2.08] as V3 },
    ...later(side, 0, -0.53),
    // the push-off foot swings through under the hips
    { ...h[1], t: 0.78, knL: 66, anL: 12, pos: [0.01, 0.975, -1.4] as V3 },
    { ...h[2], t: 0.96, pos: [0, 0.955, -1.15] as V3 },
    { ...hurdle(0)[3], ...h[3], t: 1.12 },
    { ...h[4], t: 1.28 },
    { ...h[5], t: 1.42, land: true },
  ];
})();
const RUN_PINS: Contact[] = [
  { limb: 'fR', from: 0, to: 0.3, at: [-0.12, 0.08, -2.08], flat: true },
  { limb: 'fL', from: 0, to: 0.38, at: [0.12, 0.08, -2.08], flat: true },
  { limb: 'fL', from: 0.38, to: 0.56, at: [0.12, 0.022, -1.95], on: 'toes' },
  { limb: 'fR', from: 0.6, to: 0.78, at: [-0.11, 0.08, -1.55], flat: true },
  { limb: 'fR', from: 0.78, to: 0.92, at: [-0.11, 0.022, -1.42], on: 'toes' },
  ...laterPins(hurdleContacts(0).slice(3) as Contact[], 0.36),
  { limb: 'fL', from: 1.42, to: 1.5, at: [0.11, 0.08, BLOCK_Z], flat: true },
  { limb: 'fR', from: 1.42, to: 1.5, at: [-0.11, 0.08, BLOCK_Z], flat: true },
  { limb: 'fL', from: 1.5, to: 1.64, at: [0.11, 0.022, BLOCK_Z + 0.148], on: 'toes' },
  { limb: 'fR', from: 1.5, to: 1.64, at: [-0.11, 0.022, BLOCK_Z + 0.148], on: 'toes' },
];

STEPS_GROUND.push(
  {
    // two quick steps and a low hop onto both feet, then dive forward with the hips only a little above the shoulders,
    // catch on bending arms, tuck and roll out to standing with the arms reaching forward
    id: 'running-dive-roll',
    name: 'Running dive roll',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 11,
    props: [{ kind: 'mat', z: 1.65, w: 1.4, d: 2.9, h: MAT }],
    keys: [
      ...RUN_IN,
      // the block gives a little, the arms swing down and through
      key(1.5, DIP, sym({ hp: [44, 0, 0], kn: 52, an: 14, to: 10, sh: [162, 4, 0], el: 6 }), { pos: [0, 0.85, BLOCK_Z - 0.04], rot: [0, 8, 0, 0] }),
      key(1.62, DR[2], sym({ hp: [40, 4, 0], kn: 40, an: -22, to: 34, sh: [146, 12, 0], el: 6 }), { pos: [0, 0.95, BLOCK_Z + 0.22], rot: [0, 30, 0, 0] }),
      key(1.69, DR[2], sym({ hp: [18, 4, 0], kn: 12, an: -36, to: 24, sh: [148, 18, 0], el: 6 }), { pos: [0, 1.03, BLOCK_Z + 0.42], rot: [0, 44, 0, 0], air: 0.12 }),
      key(1.88, DIVE, { rot: [0, 82, 0, 0] }),
      key(2.12, DIVE_HANDS, { pos: [0, 0.85, 1.12], rot: [0, 112, 0, 0], land: true }),
      ...diveOut(1.08, 1.4),
    ],
    contacts: [...RUN_PINS, ...divePins(1.08, 1.4, 4.5)],
  },
  {
    // low dive over one shoulder: from a crouch the legs push long and low, the right hand goes down first and that arm
    // bends, the head turns away, and the roll runs diagonally from the right shoulder to the left hip
    id: 'low-shoulder-dive',
    name: 'Low shoulder dive',
    view: 58,
    tilt: 12,
    speed: 0.5,
    still: 3,
    props: [{ kind: 'mat', z: 0.45, w: 1.4, d: 2.8, h: MAT }],
    keys: (() => {
      const SR = full(of(GROUND, 'shoulder-roll').keys);
      return [
        key(0, ROLL_SQUAT, { pos: [0, 0.52, -0.5], hold: 0.3 }),
        // the legs push, the right arm reaches down and across ahead of the left
        key(0.5, SR[1], sym({ hp: [104, 8, -4], kn: 92, an: 4, to: 40 }), { pos: [0, 0.62, -0.3], rot: [0, 70, 4, -8], sp: [16, 0, 0], ch: [14, 0, 0], nk: [18, 4, 24], shR: [112, -4, 10], elR: 24, shL: [70, 14, 0], elL: 30 }),
        // long and low: the right hand is down, its elbow starts to give, the toes push off
        key(0.74, SR[2], sym({ hp: [62, 6, -4], kn: 26, an: -20, to: 40 }), { pos: [0, 0.8, 0.0], rot: [0, 100, 8, -14], nk: [34, 10, 34], shR: [104, -4, 0], elR: 52 }),
        { ...SR[3], ...sym({ hp: [132, 6, -4], kn: 88, an: -30, to: 0 }) },
        ...SR.slice(4),
      ];
    })(),
    contacts: [
      ...squatFeet(0, 0.42, -0.4),
      { limb: 'fL', from: 0.42, to: 0.76, at: [0.158, ON.ball, -0.291], on: 'toes' },
      { limb: 'fR', from: 0.42, to: 0.76, at: [-0.158, ON.ball, -0.291], on: 'toes' },
      { limb: 'hR', from: 0.62, to: 1.14, at: [-0.17, ON.hand, 0.3], flat: true },
      { limb: 'hL', from: 0.8, to: 1.14, at: [0.19, ON.hand, 0.33], flat: false },
      { limb: 'trunk', from: 1.2, to: 1.76, y: 'surface' },
      { limb: ['fL', 'fR'], from: 1.84, to: 3.2, y: ON.foot, flat: true },
    ],
  },
);

// ---------------------------------------------------------------- kick-ups

/** the kick-up's phases: 0 lunge, 1 reach, 2 hands down, 3–5 the kick, 6 split over the hands, 7 straight handstand */
const KU = full(of(CORE, 'handstand-kickup').keys);
const at = (k: Key, t: number, ...more: (Pose & Partial<Omit<Key, 't'>>)[]): Key => Object.assign({}, k, ...more, { t });
/** the pins of a kick-up from the lunge and back: the push foot leaves at `off` and is back at `back`, the hands are down in between */
const kickPins = (down: number, off: number, back: number, up: number, end: number): Contact[] => [
  { limb: 'fL', from: 0, to: off, at: [0.045, 0.08, -0.78], flat: true },
  { limb: 'fL', from: back, to: end, at: [0.045, 0.08, -0.78], flat: true },
  { limb: 'fR', from: 0, to: down - 1.05, at: [0, 0.022, -1.329], on: 'toes' },
  { limb: 'fR', from: end - 0.25, to: end, at: [0, 0.022, -1.329], on: 'toes' },
  { limb: 'hL', from: down, to: up, at: [0.19, 0.03, 0], flat: true, turn: 4 },
  { limb: 'hR', from: down, to: up, at: [-0.19, 0.03, 0], flat: true, turn: 4 },
];

/** the same phases with the back leg's plane counted on (185 instead of −175 degrees), so it can open sideways the short way */
const KU_R = KU.map((k): Key => ({ ...k, hpR: [k.hpR![0], k.hpR![1] + (k.hpR![1] < -90 ? 360 : 0), k.hpR![2]] as V3 }));

/** folded over with both hands flat: the left foot on its ball under the hips, the right a small step behind */
const FOLDED: Pose = pose(KU[2], { pos: [0, 0.85, -0.7], rot: [0, 139, 0, 0], sp: [6, 0, 0], ch: [3, 0, 0], nk: [-8, 0, 0], hpL: [156, -3, 0], knL: 42, anL: 8, hpR: [120, -3, 0], knR: 18, anR: 4, toR: 30, wrL: [44, 0], wrR: [44, 0] });
/** the kicking leg swung up long behind, a little more weight on the hands */
const SWUNG: Pose = pose(FOLDED, { pos: [0, 0.875, -0.665], rot: [0, 143, 0, 0], sp: [3, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0], hpL: [157, -3, 0], knL: 36, hpR: [-70, -3, 0], knR: 0, anR: -36, toR: 0 });

/** the second half of the cartwheel turned to travel along +z, its first hand on the kick-up's left hand: the way down from a pivot */
const CW_OUT: Key[] = full(of(GROUND, 'cartwheel').keys)
  .slice(5)
  .map((k) => ({ ...k, pos: [0.19 - k.pos![2], k.pos![1], k.pos![0] - 0.98] as V3, rot: [0, k.rot![2], 0, k.rot![3] - 90] as Pose['rot'] }));

STEPS_GROUND.push(
  {
    // hands flat on the floor the whole time: the kicking leg swings up long behind, then steps back down
    id: 'hands-down-leg-swing',
    name: 'Hands-down leg swings',
    view: 88,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, FOLDED, { hold: 0.2 }),
      key(0.85, SWUNG, { hold: 0.06 }),
      key(1.65, FOLDED, { hold: 0.2 }),
      key(2.5, SWUNG, { hpR: [-78, -3, 0] }, { hold: 0.06 }),
      key(3.3, FOLDED),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 3.3, at: [0.19, 0.03, 0], flat: true, turn: 4 },
      { limb: 'hR', from: 0, to: 3.3, at: [-0.19, 0.03, 0], flat: true, turn: 4 },
      { limb: 'fL', from: 0, to: 3.3, at: [0.05, 0.022, -0.632], on: 'toes' },
      { limb: 'fR', from: 0, to: 0.24, at: [-0.05, 0.022, -0.94], on: 'toes' },
      { limb: 'fR', from: 1.62, to: 1.89, at: [-0.05, 0.022, -0.94], on: 'toes' },
      { limb: 'fR', from: 3.27, to: 3.3, at: [-0.05, 0.022, -0.94], on: 'toes' },
    ],
  },
  {
    // from a lunge: reach long, hands down and kick lightly; the hips rise over the shoulders for a moment with the legs
    // split, the push foot comes straight back down
    id: 'half-kickup',
    name: 'Half kick-up',
    view: 88,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 5,
    keys: [
      at(KU[0], 0, { hold: 0.35 }),
      at(KU[1], 0.9),
      at(KU[2], 1.45),
      at(KU[3], 1.67),
      at(KU[4], 1.9),
      at(KU[5], 2.18, { knL: 24, hold: 0.1 }),
      at(KU[4], 2.62),
      at(KU[3], 2.86),
      at(KU[2], 3.12),
      at(KU[1], 3.75),
      at(KU[0], 4.55),
    ],
    contacts: kickPins(1.45, 1.53, 2.95, 3.12, 4.55),
  },
  {
    // away from the wall: kick up until the body passes straight up and a little beyond, press the fingertips into the
    // floor to bring it back, and come down on the push foot
    id: 'kick-push-back',
    name: 'Kick up and push back',
    view: 88,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 7,
    keys: [
      at(KU[0], 0, { hold: 0.3 }),
      at(KU[1], 0.8),
      at(KU[2], 1.35),
      at(KU[3], 1.56),
      at(KU[4], 1.76),
      at(KU[5], 1.96),
      at(KU[6], 2.18),
      // past vertical: the hips and feet drift over the fingertips, which press
      at(KU[7], 2.75, { pos: [0, 1.095, 0.15], rot: [0, 188.5, 0, 0], sp: [5, 0, 0], ch: [1, 0, 0], hdL: 0.28, hdR: 0.28, hold: 0.2 }),
      at(KU[7], 3.5, { hdL: 0.18, hdR: 0.18 }),
      at(KU[6], 4.05),
      at(KU[5], 4.3),
      at(KU[4], 4.56),
      at(KU[3], 4.8),
      at(KU[2], 5.05),
      at(KU[1], 5.7),
      at(KU[0], 6.5),
    ],
    contacts: kickPins(1.35, 1.43, 4.88, 5.05, 6.5),
  },
  {
    // the exit from an overbalanced kick-up: one hand steps forward, the body pivots a quarter turn over the other and
    // comes down sideways like a cartwheel, one foot after the other
    id: 'kickup-pivot-bail',
    name: 'Pivot bail-out',
    view: 60,
    tilt: 10,
    speed: 0.5,
    still: 8,
    keys: [
      at(KU_R[0], 0, { hold: 0.25 }),
      at(KU_R[1], 0.75),
      at(KU_R[2], 1.25),
      at(KU_R[3], 1.45),
      at(KU_R[4], 1.64),
      at(KU_R[5], 1.82),
      at(KU_R[6], 2.02),
      // tipping past the hands: the weight goes onto the left hand, the right one lifts to step
      at(KU_R[6], 2.24, { pos: [0.05, 1.105, 0.06], rot: [0, 183, 0, -14], hpL: [52, 20, 0], hpR: [40, 160, 0] }),
      ...later(CW_OUT, 1.24),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 1.33, at: [0.045, 0.08, -0.78], flat: true },
      { limb: 'fR', from: 0, to: 0.3, at: [0, 0.022, -1.329], on: 'toes' },
      { limb: 'hL', from: 1.25, to: 2.78, at: [0.19, 0.03, 0], flat: true, turn: 4 },
      { limb: 'hR', from: 1.25, to: 2.16, at: [-0.19, 0.03, 0], flat: true, turn: 4 },
      { limb: 'hR', from: 2.5, to: 2.93, at: [0.17, 0.03, 0.46], flat: true },
      { limb: 'fR', from: 2.96, to: 3.14, at: [0.263, 0.022, 1.012], on: 'toes' },
      { limb: 'fR', from: 3.14, to: 4.0, at: [0.26, 0.08, 1.16], flat: true },
      { limb: 'fL', from: 3.38, to: 4.0, at: [0.12, 0.08, 1.74], flat: true, turn: 40 },
    ],
  },
);

// ---------------------------------------------------------------- back extension rolls

const BER = full(of(GROUND, 'back-extension-roll').keys);
/** where the hands go down in a back roll that starts from a squat at z = −0.1 */
const HANDS_Z = -1.22;
const backHands = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: [0.2, ON.hand, HANDS_Z], flat: true },
  { limb: 'hR', from, to, at: [-0.2, ON.hand, HANDS_Z], flat: true },
];
/** the handstand at the end of the roll, and the hip pop on the way up to it */
const HS_MAT: Pose = pose(BER[6]);
const POP = BER[4];
/** legs straight and together, folded over the body at the hips */
const pikeLegs = (hip: number, knee = 0): Pose => sym({ hp: [hip, 3, 0], kn: knee, an: -32, to: 0 });
/** lying long on the back, legs straight up, palms down by the sides */
const CANDLE_LOW: Pose = pose(PALMS, sym({ hp: [92, -3, 0], kn: 0, an: -38, to: 0, sh: [-8, 12, 0], el: 2, pr: 85, wr: [0, 0], sc: [0, 0], hd: 0.05 }), { pos: [0, 0.12, 0], rot: [0, -92, 0, 0], sp: [4, 0, 0], ch: [2, 0, 0], nk: [6, 0, 0] });
/** hips stacked over the shoulders, toes pointing at the ceiling */
const CANDLE_TOP: Pose = pose(CANDLE_LOW, sym({ hp: [8, -3, 0], sh: [-66, 12, 0], el: 2 }), { pos: [0, 0.62, -0.3], rot: [0, -166, 0, 0], sp: [6, 0, 0], ch: [8, 0, 0], nk: [70, 0, 0] });

STEPS_GROUND.push(
  {
    // a fast back roll that pushes hard as the hips pass over and ends in a pike: straight arms, straight legs, the feet
    // on the floor behind the head
    id: 'back-roll-to-pike',
    name: 'Back roll to straight arms',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 7,
    props: [{ kind: 'mat', z: -1.05, w: 1.3, d: 2.9, h: MAT }],
    keys: [
      key(0, BR[0], { hold: 0.3 }),
      ...later(BR.slice(1, 3), -0.03),
      key(0.93, BR[3], sym({ hp: [122, 5, -5], kn: 96, an: -30 })),
      // the arms push, the legs stay folded over in a pike and open at the knees
      key(1.07, POP, pikeLegs(116, 26), { pos: [0, 0.56, -0.88], rot: [0, -160, 0, 0], sp: [20, 0, 0], ch: [16, 0, 0], nk: [30, 0, 0] }),
      key(1.24, HS_MAT, pikeLegs(124, 4), sym({ sh: [150, 18, -10], el: 44, an: -10 }), { pos: [0, 0.98, -1.28], rot: [0, -196, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [10, 0, 0] }),
      // the balls of the feet touch down behind, arms locked
      key(1.46, HS_MAT, pikeLegs(127), sym({ sh: [168, 20, 0], el: 6, an: 14, to: 20 }), { pos: [0, 0.94, -1.84], rot: [0, -218, 0, 0], sp: [4, 0, 0], ch: [3, 0, 0], nk: [-4, 0, 0] }),
      key(1.72, HS_MAT, pikeLegs(129), sym({ sh: [170, 20, 0], el: 0, an: 18, to: 20 }), { pos: [0, 0.905, -1.9], rot: [0, -220.4, 0, 0], sp: [2, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0], hold: 1.1 }),
    ],
    contacts: [
      ...squatFeet(0, 0.56),
      { limb: 'trunk', from: 0.52, to: 1.04, y: 'surface' },
      ...backHands(0.93, 2.82),
      { limb: 'fL', from: 1.48, to: 2.82, at: [0.07, ON.ball, -1.94], on: 'toes' },
      { limb: 'fR', from: 1.48, to: 2.82, at: [-0.07, ON.ball, -1.94], on: 'toes' },
    ],
  },
  {
    // roll back a little higher: as the arms push, the hips pop up into a tuck above the hands for a moment, then the
    // feet step down one after the other
    id: 'back-roll-hip-pop',
    name: 'Hip pop toward the ceiling',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 6,
    props: [{ kind: 'mat', z: -1.05, w: 1.3, d: 3.1, h: MAT }],
    keys: [
      key(0, BR[0], { hold: 0.3 }),
      ...BR.slice(1, 4),
      key(1.12, POP, sym({ hp: [96, 6, -6], kn: 100, an: -30 })),
      key(1.28, HS_MAT, sym({ hp: [96, 5, -4], kn: 116, an: -36, sh: [162, 18, -10], el: 38 }), { pos: [0, 0.97, -1.08], rot: [0, -176, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], nk: [6, 0, 0] }),
      // tucked over the hands, the hips at the top of the pop
      key(1.48, HS_MAT, sym({ hp: [108, 4, -3], kn: 124, an: -36 }), { pos: [0, 1.12, -1.1], rot: [0, -188, 0, 0], sp: [16, 0, 0], ch: [8, 0, 0], nk: [-4, 0, 0], hold: 0.12 }),
      // coming down in front of the hands, the left foot reaching first
      key(1.94, HS_MAT, sym({ sh: [128, 20, 6], el: 26, an: 0, to: 20 }), { hpL: [122, 4, -3], knL: 76, hpR: [104, 4, -3], knR: 104, pos: [0, 0.98, -1.34], rot: [0, -212, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [4, 0, 0] }),
      key(2.2, BR[6], { hpR: [118, 5.7, -6.9], knR: 96, anR: 0 }),
      key(2.38, BR[7]),
      key(2.56, BR[8]),
      key(3.3, BR[9], { hold: 0.35 }),
    ],
    contacts: [
      ...squatFeet(0, 0.58),
      { limb: 'trunk', from: 0.55, to: 1.1, y: 'surface' },
      ...backHands(0.98, 2.26),
      { limb: 'fL', from: 2.2, to: 2.42, at: [0.14, ON.ball, -1.51], on: 'toes' },
      { limb: 'fR', from: 2.32, to: 2.42, at: [-0.14, ON.ball, -1.51], on: 'toes' },
      { limb: 'fL', from: 2.42, to: 3.65, at: [0.158, ON.foot, -1.649], flat: true },
      { limb: 'fR', from: 2.42, to: 3.65, at: [-0.158, ON.foot, -1.649], flat: true },
    ],
  },
  {
    // from a handstand tuck the chin and roll down the curved back to the seat, then ride the rebound back: hips pop, the
    // arms push and the body extends into the handstand again
    id: 'handstand-roll-down-up',
    name: 'Handstand roll-down and back up',
    view: 90,
    tilt: 8,
    loop: 'cycle',
    speed: 0.5,
    still: 0,
    props: [{ kind: 'mat', z: -0.75, w: 1.3, d: 2.2, h: MAT }],
    keys: [
      key(0, HS_MAT, { hold: 0.45 }),
      // the arms bend and the chin tucks, the legs stay long
      key(0.82, HS_MAT, pikeLegs(14), sym({ sh: [158, 16, -14], el: 62, pr: 50, wr: [76, 16] }), { pos: [0, 0.86, -1.1], rot: [0, -174, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [30, 0, 0] }),
      key(1.06, POP, pikeLegs(62), { pos: [0, 0.54, -0.86], rot: [0, -150, 0, 0], sp: [22, 0, 0], ch: [18, 0, 0], nk: [38, 0, 0] }),
      key(1.22, BR[3], pikeLegs(94, 6), { pos: [0, 0.283, -0.65], rot: [0, -130, 0, 0] }),
      // down the back: the arms leave the mat and reach forward over the legs
      key(1.42, BR[3], pikeLegs(100, 16), sym({ sh: [96, 14, 0], el: 30, pr: 20, wr: [10, 0], hd: 0.1 }), { pos: [0, 0.2, -0.52], rot: [0, -92, 0, 0], sp: [22, 0, 0], ch: [18, 0, 0], nk: [30, 0, 0] }),
      // the seat: chest and arms over the legs, the heels just off the mat
      key(1.78, BR[3], pikeLegs(96, 26), sym({ sh: [82, 10, 0], el: 6, pr: 0, wr: [0, 0], hd: 0.1 }), { pos: [0, 0.2, -0.34], rot: [0, -26, 0, 0], sp: [22, 0, 0], ch: [18, 0, 0], nk: [18, 0, 0] }),
      // the rebound: back along the same line, the hands return beside the ears
      key(2.12, BR[2], pikeLegs(112, 24), sym({ sh: [146, 20, -20], el: 128 }), { pos: [0, 0.195, -0.47], rot: [0, -72, 0, 0], sp: [24, 0, 0], ch: [22, 0, 0], nk: [36, 0, 0] }),
      key(2.36, BR[3], pikeLegs(108, 16)),
      key(2.5, POP, pikeLegs(64, 10)),
      key(2.66, BER[5]),
      key(2.9, HS_MAT),
      key(3.3, HS_MAT),
    ],
    contacts: [
      ...backHands(0, 1.18),
      { limb: 'trunk', from: 1.12, to: 2.48, y: 'surface' },
      ...backHands(2.36, 3.3),
    ],
  },
  {
    // on the back, legs straight up: roll the hips off the mat until they stand over the shoulders and the toes point at
    // the ceiling, then lower the back slowly; the palms press the floor
    id: 'candlestick-lifts',
    name: 'Candlestick lifts',
    view: 84,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'mat', z: -0.1, w: 1.3, d: 1.9, h: MAT }],
    keys: [
      key(0, CANDLE_LOW, { hold: 0.25 }),
      key(0.55, CANDLE_LOW, sym({ hp: [70, -3, 0], sh: [-26, 12, 0] }), { rot: [0, -124, 0, 0], pos: [0, 0.3, -0.03], sp: [18, 0, 0], ch: [12, 0, 0], nk: [34, 0, 0] }),
      key(0.95, CANDLE_TOP, { hold: 0.35 }),
      key(1.95, CANDLE_LOW, sym({ hp: [70, -3, 0], sh: [-26, 12, 0] }), { rot: [0, -124, 0, 0], pos: [0, 0.3, -0.03], sp: [18, 0, 0], ch: [12, 0, 0], nk: [34, 0, 0] }),
      key(2.7, CANDLE_LOW),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 2.7, y: 'surface' },
      { limb: ['hL', 'hR'], from: 0, to: 2.7, y: 'surface' },
    ],
  },
);

// ---------------------------------------------------------------- macaco

/** the macaco's phases: 0 crouch, 1 right hand set, 2 one-hand arch, 3 over the top, 4–6 the feet land, 7 crouch */
const MA = full(of(GROUND, 'macaco').keys);
const HAND_R: V3 = [-0.3, 0.03, -0.3];
/** both feet flat where the crouch has them, then up on their balls until the jump */
const crouchFeet = (from: number, off: number): Contact[] => [
  { limb: 'fL', from, to: off, at: [0.14, 0.08, 0.06], flat: true },
  { limb: 'fR', from, to: off, at: [-0.14, 0.08, 0.06], flat: true },
  { limb: 'fL', from: off, to: off + 0.12, at: [0.144, 0.022, 0.208], on: 'toes', y: 'floor' },
  { limb: 'fR', from: off, to: off + 0.12, at: [-0.144, 0.022, 0.208], on: 'toes', y: 'floor' },
];
/** hips driven up over planted feet: the chest open to the ceiling, the right arm straight below, the left one over the head */
const HAND_ARCH: Pose = pose(MA[2], {
  pos: [-0.03, 0.64, -0.08],
  rot: [0, -84, -10, -20],
  sp: [-20, -4, 0],
  ch: [-20, -4, 0],
  hpL: [-14, 14, -8],
  knL: 74,
  anL: 6,
  toL: 0,
  hpR: [-10, 8, 4],
  knR: 78,
  anR: 6,
  toR: 0,
});

STEPS_GROUND.push(
  {
    // from the squat the right hand sets behind the hips; the hips drive up into a one-hand arch, the feet stay down and
    // the free arm reaches over the head
    id: 'macaco-hip-pop',
    name: 'Crab hip pop',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.5,
    still: 2,
    keys: [
      key(0, MA[0], { hold: 0.2 }),
      key(0.5, MA[1]),
      key(0.82, HAND_ARCH, { hold: 0.4 }),
      key(1.62, MA[1]),
      key(2.1, MA[0]),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 2.1, at: [0.14, 0.08, 0.06], flat: true },
      { limb: 'fR', from: 0, to: 2.1, at: [-0.14, 0.08, 0.06], flat: true },
      { limb: 'hR', from: 0.5, to: 1.66, at: HAND_R, flat: false },
    ],
  },
  {
    // from standing: drop into the crouch as the hand sets, hop into the arch without a pause, over the hand and up
    id: 'macaco-from-standing',
    name: 'Macaco from standing',
    view: 70,
    tilt: 8,
    speed: 0.5,
    still: 4,
    keys: [
      key(0, STAND, sym({ hp: [3, 60, 0] }), { pos: [0, 0.98, 0], hold: 0.2 }),
      key(0.52, MA[0], sym({ hp: [70, 9, -4], kn: 88, an: 22 }), { pos: [0, 0.72, -0.08], rot: [0, 16, 0, 0], shL: [70, 30, 0], elL: 70, shR: [0, 50, 0], elR: 16 }),
      ...later(MA.slice(1, 7), 0.4),
      key(2.02, MA[7], { hpL: [94, 7.2, -1.5], hpR: [94, 8.7, -3.8] }),
      key(2.8, STAND, sym({ hp: [3, 60, 0] }), { pos: [-0.08, 0.98, -0.88], rot: [0, -360, 0, 0], hold: 0.4 }),
    ],
    contacts: [
      ...crouchFeet(0, 1.02),
      { limb: 'hR', from: 0.9, to: 1.62, at: HAND_R, flat: false },
      { limb: 'fL', from: 1.6, to: 3.2, at: [0.06, 0.08, -0.86], flat: true },
      { limb: 'fR', from: 1.7, to: 1.82, at: [-0.224, 0.022, -0.712], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 1.82, to: 3.2, at: [-0.22, 0.08, -0.86], flat: true },
    ],
  },
  {
    // the far leg kicks long over the planted arm, the other follows; the feet land on a raised soft mattress behind
    id: 'macaco-onto-mattress',
    name: 'Macaco onto a mattress',
    view: 70,
    tilt: 8,
    speed: 0.5,
    still: 3,
    props: [{ kind: 'box', x: -0.1, z: -1.32, w: 1.5, d: 1.7, h: 0.22, soft: true }],
    keys: [
      key(0, MA[0], { hold: 0.25 }),
      key(0.5, MA[1]),
      key(0.78, MA[2]),
      // the left leg leads long over the right shoulder, the right one trails bent
      key(1.0, MA[3], { hpL: [66, 12, 0], knL: 14, hpR: [2, 12, 0], knR: 62, pos: [-0.1, 1.01, -0.44] }),
      key(1.22, MA[4], { pos: [-0.08, 0.84, -0.76], rot: [0, -246, 0, 0], anL: 16 }),
      key(1.36, MA[5], { pos: [-0.08, 0.78, -0.87] }),
      key(1.48, MA[6], { pos: [-0.08, 0.74, -0.92] }),
      key(1.9, MA[7], { pos: [-0.08, 0.68, -0.98], hold: 0.4 }),
    ],
    contacts: [
      ...crouchFeet(0, 0.62),
      { limb: 'hR', from: 0.5, to: 1.04, at: HAND_R, flat: false },
      { limb: 'fL', from: 1.24, to: 2.3, at: [0.06, 0.3, -0.98], flat: true },
      { limb: 'fR', from: 1.36, to: 1.48, at: [-0.224, 0.242, -0.832], on: 'toes' },
      { limb: 'fR', from: 1.48, to: 2.3, at: [-0.22, 0.3, -0.98], flat: true },
    ],
  },
  {
    // the right arm takes the weight and the legs swing round it, low, with a quarter turn toward the hand: both feet
    // land beside it, never upside down
    id: 'jump-around-hand',
    name: 'Jump around the hand',
    view: 40,
    tilt: 14,
    speed: 0.5,
    still: 3,
    keys: [
      key(0, MA[0], { hold: 0.25 }),
      key(0.5, MA[1]),
      // the push: hips up and into the arm, still leaning back, the feet leave the floor
      key(0.78, MA[1], sym({ kn: 98, an: -10, to: 30 }), { pos: [0.06, 0.55, -0.1], rot: [35, -70, -8, -70], sp: [0, -4, 0], ch: [-2, -2, 0], nk: [6, -10, 0], hpL: [62, 4, -4], hpR: [72, 14, -2], shL: [110, 40, 0], elL: 50, shR: [80, 90, 0], elR: 6, prR: 60, wrR: [70, 0] }),
      // the bent legs pass beside the hand, the chest turns to the floor
      key(0.99, PALMS, sym({ an: 26 }), { hpL: [112, 8, -5], knL: 112, hpR: [130, 8, -5], knR: 136, pos: [0.2, 0.62, -0.18], rot: [82, -84, 0, -160], sp: [8, 0, 0], ch: [6, 0, 0], nk: [-20, 0, 0], shL: [86, 30, 0], elL: 50, shR: [84, 8, 0], elR: 6, prR: 60, wrR: [70, 0] }),
      // both feet land beside the hand
      key(1.18, PALMS, sym({ hp: [126, 8, -5], kn: 130, an: 30 }), { pos: [0.24, 0.52, -0.4], rot: [112, -70, 0, -180], sp: [14, 0, 0], ch: [10, 0, 0], nk: [-20, 0, 0], shL: [86, 20, 0], elL: 84, shR: [82, 14, 0], elR: 6, prR: 60, wrR: [70, 0] }),
      key(1.5, PALMS, sym({ hp: [112, 10, -6], kn: 132, an: 26 }), { pos: [0.26, 0.46, -0.46], rot: [116, -36, 0, -180], sp: [10, 0, 0], ch: [8, 0, 0], nk: [-14, 0, 0], shL: [85, 25, 0], elL: 100, shR: [40, 24, 0], elR: 24, prR: 0, wrR: [0, 0], hold: 0.45 }),
    ],
    contacts: [
      ...crouchFeet(0, 0.54),
      { limb: 'hR', from: 0.5, to: 1.18, at: HAND_R, flat: false },
      { limb: 'fL', from: 1.16, to: 1.95, at: [0.3, 0.08, -0.3], flat: true },
      { limb: 'fR', from: 1.14, to: 1.95, at: [0.16, 0.08, -0.59], flat: true },
    ],
  },
);

STEPS_GROUND.push({
  // between the jump around and the full macaco: the hips pop high and arched and pass diagonally over the hand, the bent
  // legs travel round and over together, the feet land behind and to the side
  id: 'macaco-curve',
  name: 'Curved macaco',
  view: 40,
  tilt: 12,
  speed: 0.5,
  still: 3,
  keys: [
    key(0, MA[0], { hold: 0.25 }),
    key(0.5, MA[1]),
    key(0.78, MA[2], { pos: [-0.04, 0.83, -0.16], rot: [4, -96, -18, -34] }),
    key(0.97, PALMS, { pos: [0.02, 0.88, -0.22], rot: [11, -135, -30, -68], sp: [-20, 0, 0], ch: [-18, 0, 0], nk: [-20, -4, -8], hpL: [34, 18, 0], knL: 66, hpR: [24, 18, 0], knR: 82, anL: -30, anR: -30, toL: 0, toR: 0, shL: [80, 60, 0], elL: 100, shR: [120, 40, 20], elR: 10, prR: 20, wrR: [80, 10] }),
    key(1.22, PALMS, sym({ an: 16 }), { pos: [0.18, 0.63, -0.56], rot: [-34, -261, 0, -6], sp: [8, 0, 0], ch: [6, 0, 0], nk: [-18, 0, 0], hpL: [124, 8, -4], knL: 108, hpR: [118, 8, -4], knR: 126, shL: [70, 30, 0], elL: 125, shR: [64, 20, 0], elR: 20, prR: 60, wrR: [76, 16] }),
    key(1.4, PALMS, sym({ hp: [118, 9, -5], kn: 126, an: 24 }), { pos: [0.19, 0.51, -0.7], rot: [-34, -300, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [-14, 0, 0], shL: [84, 25, 0], elL: 118, shR: [50, 24, 0], elR: 70, prR: 20, wrR: [20, 0] }),
    key(1.7, PALMS, sym({ hp: [112, 10, -6], kn: 132, an: 26 }), { pos: [0.18, 0.46, -0.76], rot: [-34, -322, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [-14, 0, 0], shL: [85, 25, 0], elL: 110, shR: [25, 30, 0], elR: 20, prR: 0, wrR: [0, 0], hold: 0.45 }),
  ],
  contacts: [
    ...crouchFeet(0, 0.62),
    { limb: 'hR', from: 0.5, to: 1.24, at: HAND_R, flat: false },
    { limb: 'fL', from: 1.24, to: 2.15, at: [0.3, 0.08, -0.65], flat: true },
    { limb: 'fR', from: 1.32, to: 2.15, at: [0.04, 0.08, -0.83], flat: true },
  ],
});

// ---------------------------------------------------------------- both ways out of a kick-up

/** keys and pins lifted onto the mat */
const liftToMat = (keys: Key[]): Key[] => keys.map((k) => ({ ...k, pos: [k.pos![0], k.pos![1] + MAT, k.pos![2]] as V3 }));
/** keys that travel along +z turned round to travel along -z, moved to x0 and z0 (no roll or twist in them) */
const turned = (keys: Key[], x0: number, z0: number): Key[] =>
  keys.map((k) => ({ ...k, pos: [x0 - k.pos![0], k.pos![1], z0 - k.pos![2]] as V3, rot: [0, 360 - (((k.rot![1] % 360) + 360) % 360), 0, -180] as Pose['rot'] }));
const BAIL = of(STEPS_GROUND, 'kickup-pivot-bail');
const HRD = full(of(STEPS_GROUND, 'handstand-roll-down-up').keys);
/** where the second kick-up puts its hands: a reach in front of the foot the pivot ends on */
const OUT = { x: 0.215, z: 0.38 };
const KU_BACK = liftToMat(turned(mirrorKeys(KU), OUT.x, OUT.z));
/** the roll-out of a handstand whose hands are down there: arms bend, chin tucks, down the round back … */
const OUT_ROLL = turned(HRD, OUT.x, OUT.z - 1.22);
/** … and up over the feet */
const OUT_RISE = turned(FR, OUT.x, OUT.z + 0.37).map((k): Key => ({ ...k, rot: [0, k.rot![1] > 300 ? k.rot![1] - 360 : k.rot![1], 0, -180] }));

STEPS_GROUND.push({
  // the two exits from a kick-up that goes too far, one after the other: step a hand forward and pivot out sideways onto
  // the feet, then kick up again, tuck the chin and roll out forward
  id: 'handstand-bail-outs',
  name: 'Bail-outs: pivot and roll-out',
  view: 60,
  tilt: 10,
  speed: 0.55,
  still: 8,
  props: [{ kind: 'mat', x: 0.1, z: 0.15, w: 1.7, d: 3.9, h: MAT }],
  keys: [
    ...liftToMat(BAIL.keys.slice(0, -1)),
    { ...liftToMat(BAIL.keys.slice(-1))[0], hold: 0.1 },
    at(KU_BACK[1], 4.6),
    at(KU_BACK[2], 5.1),
    at(KU_BACK[3], 5.3),
    at(KU_BACK[4], 5.49),
    at(KU_BACK[5], 5.67),
    at(KU_BACK[6], 5.87),
    // tipping past the hands: feet together, the chin tucks
    at(KU_BACK[7], 6.3, { nk: [14, 0, 0] }),
    at(OUT_ROLL[1], 6.95),
    at(OUT_ROLL[2], 7.17, { pos: [OUT_ROLL[2].pos![0], OUT_ROLL[2].pos![1] + 0.03, OUT_ROLL[2].pos![2]] }),
    at(OUT_ROLL[3], 7.32),
    at(OUT_ROLL[4], 7.5),
    at(OUT_RISE[8], 7.72),
    at(OUT_RISE[9], 7.94),
    at(OUT_RISE[10], 8.22),
    at(OUT_RISE[11], 8.95, { hold: 0.35 }),
  ],
  contacts: [
    ...BAIL.contacts!.map((c) => ({ ...c, at: [c.at![0], c.at![1] + MAT, c.at![2]] as V3 })),
    { limb: 'fR', from: 4.0, to: 5.18, at: [0.26, ON.foot, 1.16], flat: true },
    { limb: 'hL', from: 5.1, to: 7.28, at: [OUT.x - 0.2, ON.hand, OUT.z], flat: true },
    { limb: 'hR', from: 5.1, to: 7.28, at: [OUT.x + 0.2, ON.hand, OUT.z], flat: true },
    { limb: 'trunk', from: 7.22, to: 7.92, y: 'surface' },
    { limb: ['fL', 'fR'], from: 7.98, to: 9.3, y: ON.foot, flat: true },
  ],
});

// ---------------------------------------------------------------- falls

const SR = full(of(GROUND, 'shoulder-roll').keys);
const SIDE = of(GROUND, 'side-fall');
const SF = full(SIDE.keys);
/** height of the thick mat under the fall from all fours */
const THICK = 0.2;
/** all fours: hands under the shoulders, knees under the hips */
const FOURS: Pose = pose(PALMS, sym({ hp: [88, 0, 0], kn: 90, an: -62, to: 0, sc: [0, 0], sh: [84, 0, 10], el: 3, pr: 88, wr: [85, 0], hd: 0 }), {
  pos: [0, 0.492 + THICK, -0.45],
  rot: [0, 88, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [-6, 0, 0],
});

/** falls-mix: the drop onto the right side from the squat the back roll ends in (squat at 0, seat down at 0.8, on the side at 1.1) */
const DROP_SQUAT: Key = key(0, BSR[8], { pos: [0, 0.52, -0.267], rot: [0, 32, 0, 0] });
const DROP: Key[] = [...later(SF.slice(1, 3), 0, -0.167), key(1.1, SF[3], { pos: [-0.06, 0.18, -0.587] })];
/** the pins of that drop from the squat at `t` until `end` */
const dropPins = (t: number, end: number): Contact[] => [
  { limb: 'fL', from: t, to: end, at: [0.158, ON.foot, -0.206], flat: true },
  { limb: 'fR', from: t, to: t + 0.3, at: [-0.158, ON.foot, -0.206], flat: true },
  { limb: 'fR', from: t + 0.32, to: t + 0.62, y: 'surface', on: 'heel', moves: [[t + 0.32, [-0.158, 0, -0.167]], [t + 0.58, [0.05, 0, 0.413]]] },
  { limb: 'trunk', from: t + 0.78, to: end, y: 'surface' },
  { limb: 'hR', from: t + 1.0, to: end, y: 'surface' },
];

STEPS_GROUND.push(
  {
    // forward over one shoulder, back over a shoulder, then down onto the right side, up again and down onto the left:
    // an exit in every direction
    id: 'falls-mix',
    name: 'Falls from every direction',
    view: 60,
    tilt: 12,
    speed: 0.5,
    still: 3,
    props: [{ kind: 'mat', z: 0.45, w: 1.8, d: 2.6, h: MAT }],
    keys: [
      key(0, SR[0], { hold: 0.2 }),
      ...later(SR.slice(1, 10), -0.05),
      key(2.1, SR[10], { hold: 0.12 }),
      // back over the right shoulder
      ...later(BSR.slice(1, 8), 2.02, 1.443, 360),
      key(3.7, BSR[8], { pos: [0, 0.52, -0.267], rot: [0, 32, 0, 0], hold: 0.12 }),
      // the right leg slides through: down onto the right side
      ...later(DROP.slice(0, 2), 3.62),
      key(4.72, DROP[2], { hold: 0.6 }),
      // rock back up onto the feet
      key(5.72, DROP[1]),
      key(6.08, DROP[0]),
      key(6.42, DROP_SQUAT, { hold: 0.2 }),
      // and the left leg slides through: down onto the left side
      ...mirrorKeys(DROP.slice(0, 2), 6.46),
      { ...mirrorKeys(DROP.slice(2), 6.46)[0], hold: 0.9 },
    ],
    contacts: [
      ...squatFeet(0, 0.45),
      { limb: ['fL', 'fR'], from: 0.45, to: 0.79, y: ON.ball, on: 'toes' },
      { limb: 'hL', from: 0.4, to: 1.09, at: [0.19, ON.hand, 0.3], flat: false },
      { limb: 'hR', from: 0.4, to: 1.09, at: [-0.19, ON.hand, 0.3], flat: true },
      { limb: 'trunk', from: 1.15, to: 1.71, y: 'surface' },
      { limb: ['fL', 'fR'], from: 1.79, to: 2.6, y: ON.foot, flat: true },
      { limb: 'trunk', from: 2.57, to: 3.02, y: 'surface' },
      { limb: ['hL', 'hR'], from: 3.0, to: 3.46, y: ON.hand, flat: false },
      { limb: ['fL', 'fR'], from: 3.4, to: 3.58, y: ON.ball, on: 'toes' },
      ...dropPins(3.62, 5.32),
      { limb: 'trunk', from: 5.32, to: 5.7, y: 'surface' },
      { limb: 'fL', from: 5.32, to: 6.46, at: [0.158, ON.foot, -0.206], flat: true },
      { limb: 'fR', from: 5.98, to: 6.3, y: 'surface', on: 'heel', moves: [[6.02, [0.05, 0, 0.413]], [6.3, [-0.158, 0, -0.167]]] },
      { limb: 'fR', from: 6.32, to: 6.46, at: [-0.158, ON.foot, -0.206], flat: true },
      ...mirrorContacts(dropPins(6.46, 8.46)),
    ],
  },
  {
    // from all fours on a thick mat: the right hand reaches out, then hand, forearm, back of the shoulder and back meet
    // the mat in one curve
    id: 'fall-from-all-fours',
    name: 'Side fall from all fours',
    view: 30,
    tilt: 14,
    speed: 0.5,
    still: 3,
    props: [{ kind: 'box', x: -0.35, z: -0.1, w: 1.9, d: 2.0, h: THICK, soft: true }],
    keys: [
      key(0, FOURS, { hold: 0.35 }),
      // the right hand reaches in front of the chest, fingers turned in, elbow round
      key(0.55, FOURS, { pos: [-0.05, 0.48 + THICK, -0.43], rot: [0, 97, 0, 14], nk: [4, 10, 0], hpR: [92, 0, 0], shR: [140, 40, 30], elR: 60, prR: 40, wrR: [40, 0], shL: [70, -4, 10], elL: 20 }),
      // the outer edge of the forearm rolls down, the shoulder follows
      key(0.85, FOURS, { pos: [-0.14, 0.46 + THICK, -0.42], rot: [0, 104, 0, 46], sp: [6, 0, 0], ch: [6, 0, 0], nk: [18, 14, 0], hpL: [84, 4, 0], hpR: [112, 6, 0], knR: 104, shR: [180, 80, 0], elR: 30, prR: 40, wrR: [0, 0], shL: [66, 0, 0], elL: 50, wrL: [30, 0] }),
      // onto the back of the shoulder: the hips come over, the knees leave the mat
      key(1.12, PALMS, sym({ hp: [92, 8, 0], kn: 96, an: -10 }), { pos: [-0.34, 0.28 + THICK, -0.42], rot: [0, 98, 0, 112], sp: [14, 0, 0], ch: [12, 0, 0], nk: [30, 0, 0], shR: [160, 100, 0], elR: 24, prR: 40, wrR: [0, 0], shL: [70, 20, 0], elL: 70 }),
      // the back takes the rest, the other arm swings over and lands at an angle too
      key(1.42, PALMS, sym({ hp: [88, 10, -4], kn: 100, an: -10 }), { pos: [-0.43, 0.125 + THICK, -0.42], rot: [0, 92, 0, 172], sp: [8, 0, 0], ch: [6, 0, 0], nk: [26, 0, 0], shR: [120, 110, 0], elR: 10, prR: 40, shL: [40, 84, 0], elL: 24, prL: 60 }),
      key(2.0, PALMS, sym({ hp: [52, 9, -4], kn: 104, an: 8 }), { pos: [-0.44, 0.125 + THICK, -0.42], rot: [0, 90, 0, 180], sp: [4, 0, 0], ch: [2, 0, 0], nk: [10, 0, 0], shR: [100, 110, 0], elR: 10, prR: 40, shL: [60, 106, 0], elL: 10, prL: 40, hold: 0.8 }),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 0.72, at: [0.2, THICK + 0.03, 0], flat: true, turn: 6 },
      { limb: 'hR', from: 0, to: 0.12, at: [-0.2, THICK + 0.03, 0], flat: true, turn: 6 },
      { limb: 'kL', from: 0, to: 0.5, y: 'surface' },
      { limb: 'kR', from: 0, to: 0.62, y: 'surface' },
      { limb: 'trunk', from: 1.24, to: 2.8, y: 'surface' },
      { limb: ['fL', 'fR'], from: 1.95, to: 2.8, y: 'surface', flat: true },
    ],
  },
  {
    // from standing sit back and tip over the right shoulder: that arm reaches back a little bent and gives like a
    // spring, then both hands steer the body through a back shoulder roll
    id: 'back-fall-over-shoulder',
    name: 'Backward fall over one shoulder',
    view: -60,
    tilt: 10,
    speed: 0.5,
    still: 2,
    props: [{ kind: 'mat', z: -0.75, w: 1.4, d: 2.7, h: MAT }],
    keys: [
      key(0, STAND, { pos: [0, 0.98 + MAT, -0.04], hold: 0.2 }),
      key(0.62, ROLL_SQUAT, { pos: [0, 0.6, -0.2], rot: [0, 12, 0, -14], hpL: [92, 10, -5], hpR: [92, 10, -5], knL: 108, knR: 108, anL: 26, anR: 26, sp: [10, -6, 0], ch: [8, -6, 0], nk: [0, 6, -16], shR: [40, 112, 0], elR: 24, shL: [70, 20, 0], elL: 50 }),
      // the hand lands behind and out to the side, elbow already bent, fingers turned in
      key(0.98, BSR[1], { pos: [0, 0.27, -0.4], rot: [0, -52, 6, -24], hpL: [110, 8, -6], hpR: [110, 8, -6], knL: 124, knR: 124, anL: 8, anR: 8, sp: [16, -4, 0], ch: [14, -4, 0], nk: [30, 12, 14], shR: [60, 120, -30], elR: 22, prR: 40, wrR: [60, 0], shL: [90, 10, 0], elL: 80, wrL: [0, 0] }),
      // it gives under the weight as the back comes down
      key(1.18, BSR[2], { rot: [0, -84, 8, -26], pos: [0, 0.2, -0.48], shR: [88, 120, 30], elR: 80, prR: 50, wrR: [70, 0], shL: [140, 20, -10], elL: 130, wrL: [50, 0] }),
      ...later(BSR.slice(3, 9), 0.4),
      key(2.8, BSR[9], { hold: 0.35 }),
    ],
    contacts: [
      ...squatFeet(0, 0.96),
      { limb: 'hR', from: 0.98, to: 1.19, at: [-0.46, ON.hand, -0.88], flat: false },
      { limb: 'trunk', from: 1.1, to: 1.4, y: 'surface' },
      { limb: ['hL', 'hR'], from: 1.38, to: 1.84, y: ON.hand, flat: false },
      { limb: ['fL', 'fR'], from: 1.78, to: 1.96, y: ON.ball, on: 'toes' },
      { limb: ['fL', 'fR'], from: 1.95, to: 3.15, y: ON.foot, flat: true },
    ],
  },
);

// ---------------------------------------------------------------- bridges and small drills

/** the bridge's phases: 0 on the back, 1 hips up, 2 on the crown of the head, 3 straight arms, 4 lowering, 5 on the back */
const BG = full(of(GROUND, 'bridge').keys);
const bridgePins = (handsZ: number, feetZ: number, end: number): Contact[] => [
  { limb: 'trunk', from: 0, to: 0.95, y: 'floor' },
  { limb: 'trunk', from: end - 0.1, to: end, y: 'floor' },
  { limb: 'hL', from: 0, to: end, at: [0.21, 0.03, handsZ], flat: true, turn: -10 },
  { limb: 'hR', from: 0, to: end, at: [-0.21, 0.03, handsZ], flat: true, turn: -10 },
  { limb: 'fL', from: 0, to: end, at: [0.12, 0.08, feetZ], flat: true },
  { limb: 'fR', from: 0, to: end, at: [-0.12, 0.08, feetZ], flat: true },
];
/** on the way into the ball: the palms are off the floor, elbows opening, knees coming up */
const CURL_UP: Pose = sym({ hp: [70, 6, -4], kn: 104, sh: [146, 14, -10], el: 135, pr: 70, wr: [70, 15] });
/** both hands high on the wall, the chest between the arms */
const WALL_HANDS: Pose = pose(PALMS, sym({ hp: [36, 4, 0], kn: 4, an: 4, sc: [14, 0], sh: [134, 10, 0], el: 6, pr: 0, wr: [70, 0], hd: 0 }), { pos: [0, 0.965, 0.115], rot: [0, 34, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [-4, 0, 0] });
const WALL_SUNK: Pose = pose(WALL_HANDS, sym({ hp: [80, 4, 0], an: -4, sh: [186, 12, 0], el: 2 }), { pos: [0, 0.95, -0.055], rot: [0, 72, 0, 0], sp: [-6, 0, 0], ch: [-12, 0, 0], nk: [4, 0, 0] });

STEPS_GROUND.push(
  {
    // up onto the crown of the head, then the arms press straight; the feet stay far from the hands, so the arch is long
    // and flat. Down with the chin tucked, then the knees come to the chest and the back curls into a ball
    id: 'bridge-feet-far',
    name: 'Full bridge, feet far',
    view: 90,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 3,
    keys: [
      key(0, BG[0], sym({ hp: [36, 6, -4], kn: 78 }), { hold: 0.35 }),
      key(0.6, BG[1], sym({ hp: [6, 8, -6], kn: 66 }), { pos: [0, 0.36, 0] }),
      key(1.15, BG[2], sym({ hp: [0, 8, -6], kn: 58 }), { pos: [0, 0.45, -0.06], hold: 0.35 }),
      key(2.2, BG[3], sym({ hp: [-14, 8, -6], kn: 40, an: 4 }), { pos: [0, 0.63, -0.02], rot: [0, -84, 0, 0], sp: [-24, 0, 0], ch: [-26, 0, 0], hold: 1.7 }),
      key(4.8, BG[4], sym({ hp: [16, 8, -6], kn: 66 }), { pos: [0, 0.32, 0] }),
      key(5.5, BG[5], sym({ hp: [36, 6, -4], kn: 78 }), { hold: 0.1 }),
      // hugging the shins, forehead toward the knees
      key(5.85, BG[5], CURL_UP),
      key(6.6, BALL, sym({ sh: [61, 41, 51], el: 83, pr: -8, wr: [-20, 20], hd: 0.4 }), { pos: [0, 0.13, 0.05], rot: [0, -92, 0, 0], sp: [18, 0, 0], ch: [20, 0, 0], nk: [34, 0, 0], hold: 0.8 }),
      key(8.1, BG[5], CURL_UP),
      key(8.5, BG[0], sym({ hp: [36, 6, -4], kn: 78 })),
    ],
    contacts: [
      ...bridgePins(-0.62, 0.62, 5.6).map((c) => (c.limb === 'trunk' && c.from > 0 ? { ...c, to: 8.5 } : c)),
      ...bridgePins(-0.62, 0.62, 8.5).filter((c) => c.limb !== 'trunk').map((c) => ({ ...c, from: 8.45 })),
    ],
  },
  {
    // feet close, arms locked: the legs push until the shoulders stand over the wrists and past them, one curve from
    // hands to toes
    id: 'bridge-shoulders-past',
    name: 'Straight-arm bridge',
    view: 90,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 3,
    keys: [
      key(0, BG[0], sym({ hp: [66, 6, -4], kn: 128, an: 18 }), { hold: 0.35 }),
      key(0.55, BG[1], sym({ hp: [26, 8, -6], kn: 112, an: 18 }), { pos: [0, 0.42, -0.06] }),
      key(1.05, BG[2], sym({ hp: [2, 8, -6], kn: 100, an: 18 }), { pos: [0, 0.48, -0.14] }),
      key(1.8, BG[3], sym({ hp: [-30, 8, -6], kn: 76, an: 18 }), { pos: [0, 0.76, -0.14], sp: [-36, 0, 0], ch: [-34, 0, 0] }),
      key(2.6, BG[3], sym({ hp: [-30, 8, -6], kn: 34, an: 8, sh: [172, 10, -6] }), { pos: [0, 0.77, -0.27], rot: [0, -76, 0, 0], sp: [-42, 0, 0], ch: [-42, 0, 0], nk: [-30, 0, 0], hold: 1.7 }),
      key(5.0, BG[3], sym({ hp: [-24, 8, -6], kn: 80, an: 18 }), { pos: [0, 0.7, -0.12], sp: [-32, 0, 0], ch: [-30, 0, 0] }),
      key(5.7, BG[4], sym({ hp: [36, 8, -6], kn: 118, an: 18 }), { pos: [0, 0.34, -0.05] }),
      key(6.4, BG[5], sym({ hp: [66, 6, -4], kn: 128, an: 18 })),
    ],
    contacts: bridgePins(-0.6, 0.27, 6.4),
  },
  {
    // hands high on the wall, step back and let the chest sink through between straight arms, breathing deeper into it
    id: 'wall-shoulder-opener',
    name: 'Wall shoulder opener',
    view: 82,
    tilt: 6,
    loop: 'cycle',
    speed: 0.8,
    still: 1,
    props: [{ kind: 'wall', z: 0.98 }],
    keys: [
      key(0, WALL_HANDS, { hold: 0.3 }),
      key(1.6, WALL_SUNK, { hold: 0.5 }),
      key(2.8, WALL_SUNK, { pos: [0, 0.95, -0.045], rot: [0, 70, 0, 0], ch: [-9, 0, 0] }),
      key(3.8, WALL_SUNK, { pos: [0, 0.95, -0.05], rot: [0, 75, 0, 0], ch: [-15, 0, 0], hold: 0.9 }),
      key(6.0, WALL_HANDS),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 6, at: [0.2, 1.3, 0.95], flat: true, face: [0, 0, -1] },
      { limb: 'hR', from: 0, to: 6, at: [-0.2, 1.3, 0.95], flat: true, face: [0, 0, -1] },
      { limb: 'fL', from: 0, to: 6, at: [0.1, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 6, at: [-0.1, 0.08, 0], flat: true },
    ],
  },
  {
    // slow and small: look over one shoulder, over the other, chin to the chest, eyes to the ceiling
    id: 'neck-turns-nods',
    name: 'Neck turns and nods',
    view: 28,
    tilt: 6,
    // head and shoulders only
    frame: { min: [-0.26, 1.3, -0.2], max: [0.26, 1.84, 0.24] },
    loop: 'cycle',
    speed: 0.8,
    still: 1,
    keys: [
      key(0, STAND, { pos: [0, 0.98, 0], nk: [0, 0, 0] }),
      key(1.1, STAND, { pos: [0, 0.98, 0], nk: [0, 0, 62], hold: 0.35 }),
      key(2.4, STAND, { pos: [0, 0.98, 0], nk: [0, 0, 0] }),
      key(3.3, STAND, { pos: [0, 0.98, 0], nk: [0, 0, -62], hold: 0.35 }),
      key(4.7, STAND, { pos: [0, 0.98, 0], nk: [0, 0, 0] }),
      key(5.6, STAND, { pos: [0, 0.98, 0], nk: [44, 0, 0], hold: 0.35 }),
      key(7.5, STAND, { pos: [0, 0.98, 0], nk: [-40, 0, 0], hold: 0.35 }),
      key(8.9, STAND, { pos: [0, 0.98, 0], nk: [0, 0, 0] }),
    ],
    contacts: [{ limb: ['fL', 'fR'], from: 0, to: 8.9, y: 'floor', flat: true }],
  },
);

// ---------------------------------------------------------------- the first back roll over a shoulder

/** sitting tall on the mat, knees bent, feet flat, arms reaching forward */
const SEAT: Pose = pose(BSR[1], sym({ hp: [96, 8, -6], kn: 104, an: 6, sh: [82, 12, 0], el: 14, wr: [0, 0] }), { pos: [0, 0.2, -0.3], rot: [0, -12, 0, 0], sp: [12, 0, 0], ch: [10, 0, 0], nk: [6, 0, 0] });

STEPS_GROUND.push({
  // from sitting: back over the right shoulder, the head turned away; the right hand stays out in front and pushes, down
  // onto the knees, then back onto the feet
  id: 'back-shoulder-roll-to-knees',
  name: 'Back shoulder roll to the knees',
  view: -60,
  tilt: 10,
  speed: 0.5,
  still: 3,
  props: [{ kind: 'mat', z: -1.0, w: 1.4, d: 3.0, h: MAT }],
  keys: [
    key(0, SEAT, { hold: 0.3 }),
    key(0.54, SEAT, sym({ hp: [124, 7, -6], kn: 120, an: 0, sh: [96, 30, 0], el: 40 }), { pos: [0, 0.2, -0.37], rot: [0, -34, 3, -8], sp: [20, 0, 0], ch: [18, 0, 0], nk: [30, 10, 24] }),
    key(0.72, BSR[2], { shR: [70, 115, -30], elR: 50, prR: 40, wrR: [30, 0] }),
    key(0.94, BSR[3], { shR: [55, 40, -60], elR: 60, prR: 60, wrR: [50, 20] }),
    key(1.16, BSR[4], { shR: [95, 80, -20], elR: 50, wrR: [50, 20] }),
    key(1.3, BSR[5], { shR: [100, 60, -10], elR: 60 }),
    key(1.48, FOURS, sym({ hp: [112, 5, 0], kn: 104 }), { pos: [0, 0.72, -1.4], rot: [0, -244, 8, -12], sp: [14, 0, 0], ch: [10, 0, 0], nk: [16, 10, 24], shR: [90, 30, 0], elR: 50 }),
    // on the knees, both hands in front
    key(1.72, FOURS, { pos: [0, 0.545, -1.45], rot: [0, -268, 0, 0], hold: 0.2 }),
    // the shins lift to tuck the toes under, then the hands push the hips back over the feet
    key(2.12, FOURS, sym({ kn: 120, an: 10, to: 30 }), { pos: [0, 0.545, -1.45], rot: [0, -268, 0, 0] }),
    key(2.34, FOURS, sym({ hp: [92, 0, 0], kn: 88, an: 32, to: 50 }), { pos: [0, 0.555, -1.48], rot: [0, -270, 0, 0] }),
    key(2.66, FOURS, sym({ hp: [122, 5, 0], kn: 126, an: 26, to: 40, sh: [110, 6, 6] }), { pos: [0, 0.47, -1.78], rot: [0, -284, 0, 0] }),
    key(3.04, BSR[8], { pos: [0, 0.502, -2.09] }),
    key(3.8, BSR[9], { pos: [0, 1.02, -2.03], hold: 0.35 }),
  ],
  contacts: [
    { limb: ['fL', 'fR'], from: 0, to: 0.4, y: ON.foot, flat: true },
    { limb: 'trunk', from: 0, to: 0.96, y: 'surface' },
    { limb: 'hR', from: 0.92, to: 1.24, at: [-0.44, ON.hand, -0.9], flat: false },
    { limb: 'hR', from: 1.5, to: 2.46, at: [-0.22, ON.hand, -1.04], flat: false },
    { limb: 'hL', from: 0.94, to: 2.46, at: [0.22, ON.hand, -1.08], flat: false },
    { limb: ['kL', 'kR'], from: 1.72, to: 2.3, y: 'surface' },
    { limb: 'fL', from: 2.33, to: 2.95, at: [0.144, ON.ball, -1.88], on: 'toes' },
    { limb: 'fR', from: 2.33, to: 2.95, at: [-0.144, ON.ball, -1.88], on: 'toes' },
    { limb: 'fL', from: 2.95, to: 4.15, at: [0.158, ON.foot, -2.028], flat: true },
    { limb: 'fR', from: 2.95, to: 4.15, at: [-0.158, ON.foot, -2.028], flat: true },
  ],
});
