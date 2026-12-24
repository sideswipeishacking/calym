/** Motions of single strength steps: planche, elbow lever, push, dip, pull, legs. */
import { key, mirror, pose, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose, V3 } from '../types';
import { BSS_LOW, BSS_TOP, LEGS } from './legs.ts';
import { EXT_DEEP, EXT_START, FLEX_DEEP, FLEX_START, MOBILITY, TALL, WRIST_ARMS } from './mobility.ts';
import { C2B_TOP, DEAD, PULL, PULL_TOP } from './pull.ts';
import {
  ADV_MID,
  ADV_PL,
  ARCH_LOW,
  ARCH_TOP,
  CLOSE_LOW,
  CLOSE_TOP,
  CROUCH,
  CROW,
  CROW_LIGHT,
  CROW_SQUAT,
  DIA_LOW,
  DIA_TOP,
  DIP_LOW,
  DIP_MID,
  DIP_TOP,
  ELBOW_LEVER,
  ELBOW_SET,
  INC_LOW,
  INC_TOP,
  NK_LOW,
  NK_TOP,
  OA_LOW,
  OA_TOP,
  PL_LEAN,
  PL_PRO,
  PLANK_LOW,
  PLANK_TOP,
  PPP_LOW,
  PUSH,
  STR_LEAN,
  STR_PL,
  SUP_DIP,
  SUP_DRIVE,
  SUP_TOP,
  TUCK_LIFT,
  TUCK_PL,
  WIDE_LOW,
  WIDE_TOP,
} from './push.ts';

const of = (list: Motion[], id: string) => list.find((m) => m.id === id)!;
const bd = of(PUSH, 'bench-dip');
const row = of(PULL, 'one-arm-row');
const pl = of(PUSH, 'weighted-pseudo-planche-pushup');

// ---------------------------------------------------------------- pins
/** both hands flat on the floor (wrists at ±x, z), fingers turned out by `turn` degrees */
const palms = (from: number, to: number, x: number, z: number, turn: number, y = 0.03): Contact[] => [
  { limb: 'hL', from, to, at: [x, y, z], flat: true, turn },
  { limb: 'hR', from, to, at: [-x, y, z], flat: true, turn },
];
/** both feet on the balls (or the tops) of the toes at [±x, z] */
const balls = (from: number, to: number, x: number, z: number): Contact[] => [
  { limb: 'fL', from, to, at: [x, 0.022, z], y: 'floor', on: 'toes' },
  { limb: 'fR', from, to, at: [-x, 0.022, z], y: 'floor', on: 'toes' },
];
const kneel = (from: number, to: number, z: number, x = 0.092): Contact[] => [
  { limb: 'kL', from, to, at: [x, 0.055, z], y: 'floor' },
  { limb: 'kR', from, to, at: [-x, 0.055, z], y: 'floor' },
];

/** both feet flat, ankles at [±x, z] */
const feetAt = (from: number, to: number, x: number, z: number): Contact[] => [
  { limb: 'fL', from, to, at: [x, 0.08, z], y: 'floor', flat: true },
  { limb: 'fR', from, to, at: [-x, 0.08, z], y: 'floor', flat: true },
];

// ---------------------------------------------------------------- planche leans and lean push-ups
// solved with the rig: arms locked onto the wrist pins (±0.2, z 0, turned out 45), balls of the feet on one spot
const LEAN_FEET = -1.261;
/** a small lean: shoulders 4–5 cm ahead of the wrists */
const LEAN_SHORT: Pose = pose(PL_LEAN, sym({ sh: [74.5, 28.5, 0.3], an: -8.6, to: 80, sc: [-5, 24] }), { pos: [0, 0.503, -0.396], rot: [0, 68.9, 0, 0] });
/** the next mark: shoulders 12–13 cm ahead, up on the tips of the toes */
const LEAN_MARK: Pose = pose(PL_LEAN, sym({ sh: [63.9, 30.5, 2.6], an: -54, to: 95 }), { pos: [0, 0.474, -0.308], rot: [0, 66.8, 0, 0] });
/** a deep lean: shoulders 21 cm ahead, feet 9 cm closer than in the other leans */
const LEAN_DEEP: Pose = pose(PL_LEAN, sym({ sh: [56.8, 31.7, 4.7], an: -40.2, to: 60 }), { pos: [0, 0.463, -0.225], rot: [0, 69.1, 0, 0] });
const LEAN_DEEP_SET: Pose = pose(PL_PRO, sym({ sh: [91.4, 27.1, -5.6], an: 5, hp: [18.3, 0, 0] }), { pos: [0, 0.605, -0.417], rot: [0, 78.7, 0, 0] });
/** push-up lows: small lean, chest right over the hands, and slid forward past them */
const LOW_SMALL: Pose = pose(PPP_LOW, sym({ an: 8 }), { pos: [0, 0.227, -0.334], rot: [0, 86.9, 0, 0] });
const LOW_BACK: Pose = pose(PPP_LOW, sym({ an: 18.9 }), { pos: [0, 0.228, -0.364], rot: [0, 87, 0, 0] });
const LOW_FWD: Pose = pose(PPP_LOW, sym({ an: -37.3, to: 60 }), { pos: [0, 0.207, -0.239], rot: [0, 84.3, 0, 0] });
/** the first rung of the lean ladder: feet close in, knees bent */
const LAD_TOP: Pose = pose(PL_LEAN, sym({ sh: [80.6, 27.9, -0.1], hp: [70.8, 0, 0], kn: 84.7, an: 2.9, to: 85 }), { pos: [0, 0.583, -0.355], rot: [0, 80, 0, 0] });
const LAD_LOW: Pose = pose(PPP_LOW, sym({ hp: [85.1, 0, 0], kn: 69.9, an: 8.6, to: 85 }), { pos: [0, 0.451, -0.218], rot: [0, 114.7, 0, 0] });
/** halfway: the left foot is back, the right still in close */
const LAD_MID: Pose = pose(PL_PRO, sym({ sh: [82.4, 27.5, -2.7] }), { hpL: [16.7, 0, 0], knL: 25.4, anL: -8.6, hpR: [65.3, 0, 0], knR: 97.8, anR: 15.3, toR: 85, pos: [0, 0.537, -0.41], rot: [0, 70, 0, 0] });
/** the knees-down reset of the negative push-up, 7 cm further forward (the feet stay where the lean has them) */
const ahead = (p: Pose): Pose => pose(p, { pos: [0, p.pos![1], +(p.pos![2] + 0.07).toFixed(3)] });
/** one foot steps from ball position z0 to z1, lifted a little on the way */
const step = (limb: 'fL' | 'fR', t: number, z0: number, z1: number): Contact => {
  const x = limb === 'fL' ? 0.092 : -0.092;
  const path: [number, V3][] = [[t, [x, 0.022, z0]], [t + 0.2, [x, 0.07, (z0 + z1) / 2]], [t + 0.4, [x, 0.022, z1]]];
  return { limb, from: t, to: t + 0.4, on: 'toes', at: path[0][1], moves: path };
};
const ball = (limb: 'fL' | 'fR', from: number, to: number, z: number): Contact => ({ limb, from, to, at: [limb === 'fL' ? 0.092 : -0.092, 0.022, z], y: 'floor', on: 'toes' });

const LEANS: Motion[] = [
  {
    // from the pushed-tall plank the shoulders rock only a little past the wrists
    id: 'short-planche-lean',
    name: 'Short planche lean',
    view: 86,
    tilt: 8,
    frame: { min: [-0.24, 0, -0.95], max: [0.24, 0.8, 0.4] }, // head to knees: a lean of a few centimetres has to show
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, PL_PRO, { hold: 0.4 }), key(1.4, LEAN_SHORT, { hold: 3 }), key(5.3, PL_PRO)],
    contacts: [...palms(0, 5.3, 0.2, 0, 45), ...balls(0, 5.3, 0.092, LEAN_FEET)],
  },
  {
    // two lines on the floor mark the shoulders: last week's lean, then further to the new mark
    id: 'marked-planche-lean',
    name: 'Marked planche lean',
    view: 90,
    tilt: 9,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    props: [
      { kind: 'line', z: 0.045, along: 'x', len: 1.1 },
      { kind: 'line', z: 0.125, along: 'x', len: 1.1 },
    ],
    keys: [key(0, PL_PRO, { hold: 0.3 }), key(1.2, LEAN_SHORT, { hold: 1 }), key(3.1, LEAN_MARK, { hold: 2.4 }), key(6.7, PL_PRO)],
    contacts: [...palms(0, 6.7, 0.2, 0, 45), ...balls(0, 6.7, 0.092, LEAN_FEET)],
  },
  {
    // feet in a little closer, then the shoulders travel far past the fingertips
    id: 'deep-planche-lean',
    name: 'Deep planche lean',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, LEAN_DEEP_SET, { hold: 0.3 }), key(1.8, LEAN_DEEP, { hold: 3 }), key(6.2, LEAN_DEEP_SET)],
    contacts: [...palms(0, 6.2, 0.2, 0, 45), ...balls(0, 6.2, 0.092, -1.17)],
  },
  {
    // close hands, two seconds down, a full second at the bottom
    id: 'tempo-close-pushup',
    name: 'Tempo push-up, elbows close',
    view: 70,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, CLOSE_TOP, { hold: 0.35 }), key(2.35, CLOSE_LOW, { hold: 1 }), key(4.35, CLOSE_TOP)],
    contacts: [...palms(0, 4.35, 0.15, 0, 0), ...balls(0, 4.35, 0.092, -1.341)],
  },
  {
    id: 'lean-pushup',
    name: 'Turned-out lean push-up',
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, LEAN_SHORT, { hold: 0.3 }), key(1.7, LOW_SMALL, { hold: 0.2 }), key(2.9, LEAN_SHORT)],
    contacts: [...palms(0, 2.9, 0.2, 0, 45), ...balls(0, 2.9, 0.092, LEAN_FEET)],
  },
  {
    // three seconds down in the full lean, knees down at the bottom, press up from the knees and set the lean again
    id: 'pseudo-planche-negative',
    name: 'Pseudo planche negative',
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, PL_LEAN, { hold: 0.4 }), key(3.4, PPP_LOW, { hold: 0.15 }), key(4.05, ahead(NK_LOW), { hold: 0.1 }), key(5.15, ahead(NK_TOP), { hold: 0.15 }), key(6.3, PL_LEAN)],
    contacts: [...palms(0, 6.3, 0.2, 0, 45), ...balls(0, 6.3, 0.092, LEAN_FEET), ...kneel(3.85, 5.4, -0.79)],
  },
  {
    // down over the hands, slide the shoulders forward at the bottom, then press
    id: 'low-lean-pushup',
    name: 'Low lean push-up',
    view: 85,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    keys: [key(0, LEAN_SHORT, { hold: 0.3 }), key(1.6, LOW_BACK, { hold: 0.1 }), key(2.6, LOW_FWD, { hold: 0.3 }), key(4.2, LEAN_MARK), key(4.9, LEAN_SHORT)],
    contacts: [...palms(0, 4.9, 0.2, 0, 45), ...balls(0, 4.9, 0.092, LEAN_FEET)],
  },
  {
    // two rungs: a rep with the feet close in, step the feet back, a rep with the body long
    id: 'lean-pushup-ladder',
    name: 'Bent-arm lean push-up ladder',
    view: 85,
    tilt: 6,
    loop: 'cycle',
    speed: 0.65,
    still: 5,
    keys: [
      key(0, LAD_TOP, { hold: 0.25 }),
      key(1.35, LAD_LOW, { hold: 0.15 }),
      key(2.5, LAD_TOP, { hold: 0.1 }),
      key(3.05, LAD_MID),
      key(3.75, PL_LEAN, { hold: 0.2 }),
      key(5.45, PPP_LOW, { hold: 0.15 }),
      key(6.75, PL_LEAN, { hold: 0.1 }),
      key(7.45, mirror(LAD_MID)),
      key(8.0, LAD_TOP),
    ],
    contacts: [
      ...palms(0, 8, 0.2, 0, 45),
      ball('fL', 0, 2.6, -0.95),
      step('fL', 2.6, -0.95, LEAN_FEET),
      ball('fL', 3.0, 7.5, LEAN_FEET),
      step('fL', 7.5, LEAN_FEET, -0.95),
      ball('fL', 7.9, 8, -0.95),
      ball('fR', 0, 3.1, -0.95),
      step('fR', 3.1, -0.95, LEAN_FEET),
      ball('fR', 3.5, 7.0, LEAN_FEET),
      step('fR', 7.0, LEAN_FEET, -0.95),
      ball('fR', 7.4, 8, -0.95),
    ],
  },
];

// ---------------------------------------------------------------- frog stand and elbow lever steps
/** almost all the weight in the hands, the toes only grazing the floor */
const CROW_GRAZE: Pose = pose(CROW, sym({ hp: [136.6, 27.3, -45], kn: 125, an: -20, to: 80 }), { pos: [0, 0.692, -0.15], rot: [0, 109, 0, 0], nk: [-38, 0, 0] });
/** in the balance with the head down on the pillow */
const CROW_HEAD: Pose = pose(CROW, { nk: [-10, 0, 0] });
const CROW_FEET: [number, number] = [0.173, -0.402];
const PILLOW = { kind: 'box' as const, z: 0.49, w: 0.5, d: 0.34, h: 0.12, soft: true };

/** kneeling, hands turned back under the belly, the elbows set; then the weight tipped onto the hands with the knees still down */
const KN_SET: Pose = pose(ELBOW_LEVER, sym({ hp: [60.9, 0, 0], kn: 74.7, an: -60, to: 0 }), { pos: [0, 0.485, -0.239], rot: [0, 75.4, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [-10, 0, 0] });
const KN_LEAN: Pose = pose(ELBOW_LEVER, sym({ hp: [41.6, 0, 0], kn: 44.9, an: -60, to: 0 }), { pos: [0, 0.366, -0.044], rot: [0, 86, 0, 0], nk: [-20, 0, 0] });
/** on the toes, leaning until the forehead rests on a pillow */
const EL_PILLOW: Pose = pose(ELBOW_SET, sym({ an: -19.4 }), { pos: [0, 0.27, -0.004], rot: [0, 82.6, 0, 0], nk: [22, 0, 0] });
const EL_LOOK: Pose = pose(ELBOW_SET, sym({ an: -19 }), { pos: [0, 0.29, -0.005], rot: [0, 82, 0, 0], nk: [-26, 0, 0] });

/** all ten fingertips dug into the floor, the knuckles lifted */
const CLAW: Pose = pose(PLANK_TOP, sym({ sh: [76.6, 11.3, 18.8], an: -14.3, hd: 0.34 }), { pos: [0, 0.48, -0.44], rot: [0, 70.2, 0, 0] });
/** the palm hollows: the wrist rises 2 cm while the fingertips keep their grip */
const clawHand = (limb: 'hL' | 'hR'): Contact => {
  const at = (y: number): V3 => [limb === 'hL' ? 0.215 : -0.215, y, 0.02];
  return { limb, from: 0, to: 4.9, at: at(0.03), flat: true, turn: 8, moves: [[0.4, at(0.03)], [1.1, at(0.054)], [4.1, at(0.054)], [4.9, at(0.03)]] };
};

/** the wrist stretches leaned right back with the elbows locked */
const FLEX_LOCK: Pose = pose(FLEX_DEEP, sym({ hp: [102, 0, 0] }), { pos: [0, 0.461, -0.614], rot: [0, 79, 0, 0] });
const EXT_LOCK: Pose = pose(EXT_DEEP, sym({ hp: [95.1, 0, 0] }), { pos: [0, 0.479, -0.56], rot: [0, 79.6, 0, 0] });

const BALANCES: Motion[] = [
  {
    // knees on the elbows, a lean until the feet are light, and back into the squat
    id: 'crow-feet-light',
    name: 'Knees on elbows, feet touching',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, CROW_SQUAT, { hold: 0.4 }), key(1.6, CROW_LIGHT, { hold: 0.9 }), key(3.8, CROW_SQUAT)],
    contacts: [...palms(0, 3.8, 0.2, 0, 12), ...balls(0, 3.8, ...CROW_FEET)],
  },
  {
    // further forward: the hips rise over the hands and the toes only graze the floor
    id: 'crow-toes-graze',
    name: 'Frog stand, toes grazing',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [key(0, CROW_SQUAT, { hold: 0.3 }), key(1.2, CROW_LIGHT), key(2.1, CROW_GRAZE, { hold: 1.8 }), key(4.7, CROW_LIGHT), key(5.6, CROW_SQUAT)],
    contacts: [...palms(0, 5.6, 0.2, 0, 12), ...balls(0, 5.6, ...CROW_FEET)],
  },
  {
    // the head rests on a pillow while both feet leave the floor, then it lifts and looks ahead
    id: 'crow-pillow',
    name: 'Frog stand over a pillow',
    view: 74,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    props: [PILLOW],
    keys: [
      key(0, CROW_SQUAT, { hold: 0.3 }),
      key(1.2, CROW_LIGHT, { nk: [-16, 0, 0] }),
      key(2.1, CROW_HEAD, { hold: 1.1 }),
      key(4.0, CROW, { hold: 1.6 }),
      key(6.5, CROW_LIGHT),
      key(7.4, CROW_SQUAT),
    ],
    contacts: [...palms(0, 7.4, 0.2, 0, 12), ...balls(0, 1.25, ...CROW_FEET), ...balls(6.45, 7.4, ...CROW_FEET)],
  },
  {
    // a high plank; the fingers claw the floor and keep pulling
    id: 'clawed-plank',
    name: 'Clawed-finger plank',
    view: 35,
    tilt: 14,
    frame: { min: [-0.3, 0, -0.4], max: [0.3, 0.75, 0.35] }, // head, arms and hands: the fingers gripping
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, PLANK_TOP, { hold: 0.4 }), key(1.1, CLAW, { hold: 3 }), key(4.9, PLANK_TOP)],
    contacts: [clawHand('hL'), clawHand('hR'), ...balls(0, 4.9, 0.092, -1.33)],
  },
  {
    // knees stay down: elbows into the belly, then the weight tips onto the hands
    id: 'elbow-lever-kneeling-set',
    name: 'Kneeling elbow set',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, KN_SET, { hold: 0.5 }), key(2.0, KN_LEAN, { hold: 1.8 }), key(5.2, KN_SET)],
    contacts: [...palms(0, 5.2, 0.104, 0.072, 150), ...kneel(0, 5.2, -0.4), { limb: ['fL', 'fR'], from: 0, to: 5.2, y: 'floor', on: 'toes' }],
  },
  {
    // legs straight on the toes, forehead down on a pillow; then the head lifts and looks forward
    id: 'elbow-lever-pillow',
    name: 'Elbow lever pillow lean',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    props: [{ kind: 'box', z: 0.74, w: 0.5, d: 0.34, h: 0.17, soft: true }],
    keys: [key(0, KN_SET, { hold: 0.3 }), key(1.6, ELBOW_SET), key(2.5, EL_PILLOW, { hold: 1 }), key(4.4, EL_LOOK, { hold: 1.4 }), key(6.4, ELBOW_SET), key(7.6, KN_SET)],
    contacts: [...palms(0, 7.6, 0.104, 0.072, 150), ...kneel(0, 0.6, -0.4), ...kneel(7.2, 7.6, -0.4), ...balls(0, 7.6, 0.092, -0.984)],
  },
  {
    // all fours with the fingers turned back at the knees, the shoulders rock back and forth over the wrists
    id: 'wrist-rocks-fingers-back',
    name: 'Wrist rocks, fingers turned back',
    view: 75,
    tilt: 10,
    frame: { min: [-0.3, 0, -0.75], max: [0.3, 0.85, 0.4] },
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, FLEX_START, { hold: 0.2 }), key(1.4, FLEX_LOCK, { hold: 0.3 }), key(2.9, FLEX_START)],
    contacts: [
      { limb: 'hL', from: 0, to: 2.9, at: [0.2, 0.03, 0], flat: true, turn: 165 },
      { limb: 'hR', from: 0, to: 2.9, at: [-0.2, 0.03, 0], flat: true, turn: 165 },
      { limb: ['kL', 'kR'], from: 0, to: 2.9, y: 'floor' },
      { limb: ['fL', 'fR'], from: 0, to: 2.9 },
    ],
  },
];

// ---------------------------------------------------------------- tuck, straddle and full planche steps
/** in the tuck lean on the right toes, the left knee lifted to the chest */
const ONE_TUCK: Pose = pose(TUCK_LIFT, sym({ sh: [68.5, 32.9, 1.8] }), { hpL: [136, 0, 0], knL: 143, anL: -40, toL: 36, pos: [0, 0.528, -0.122] });
/** both feet a hand's height off the floor */
const TAP_UP: Pose = pose(TUCK_PL, sym({ sh: [71.2, 32.3, 2.9], hp: [123, 0, 0], kn: 136, an: -34, to: 50 }), { pos: [0, 0.533, -0.144], rot: [0, 69, 0, 0] });
/** advanced tuck with the left leg straight out to the side, the body shifted 4 cm over the right arm to balance it */
const ONE_OUT: Pose = pose(ADV_PL, { shR: [42.1, 33.3, 7], shL: [44.8, 45.7, 3], hpL: [44, 99.3, 0], knL: 0, toL: 0, pos: [-0.042, 0.419, -0.015], rot: [0, 84, 0.9, 0] });
/** a straddle half as wide, and legs a hand's width apart: longer levers, so the shoulders travel further forward */
const NARROW_PL: Pose = pose(STR_PL, sym({ sh: [31, 46.5, 6.7], hp: [24, 116.2, 0] }), { pos: [0, 0.343, 0.007] });
const APART_PL: Pose = pose(STR_PL, sym({ sh: [29.8, 47.4, 6.8], hp: [13.5, 143.4, 0] }), { pos: [0, 0.333, 0.013] });
const APART_LEAN: Pose = pose(STR_LEAN, sym({ sh: [27.8, 49.2, 7], hp: [10.2, 113.4, 0] }), { pos: [0, 0.315, -0.028], rot: [0, 71.4, 0, 0] });
const TUCK_FEET: [number, number] = [0.092, -0.524];
const tuckBall = (limb: 'fL' | 'fR', from: number, to: number) => ball(limb, from, to, TUCK_FEET[1]);

const PLANCHES: Motion[] = [
  {
    // one foot stays on the floor while the other knee lifts to the chest, then the legs switch
    id: 'tuck-lean-single-leg',
    name: 'Single-leg tuck lean',
    view: 84,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [
      key(0, CROUCH, { hold: 0.3 }),
      key(1.2, TUCK_LIFT, { hold: 0.12 }),
      key(1.9, ONE_TUCK, { hold: 1.3 }),
      key(3.8, TUCK_LIFT, { hold: 0.15 }),
      key(4.55, mirror(ONE_TUCK), { hold: 1.3 }),
      key(6.45, TUCK_LIFT),
      key(7.3, CROUCH),
    ],
    contacts: [...palms(0, 7.3, 0.2, 0, 45), tuckBall('fL', 0, 1.35), tuckBall('fL', 3.75, 7.3), tuckBall('fR', 0, 4.0), tuckBall('fR', 6.4, 7.3)],
  },
  {
    // the lean never changes: both feet lift for a moment, tap down softly, and lift again
    id: 'tuck-planche-toe-taps',
    name: 'Tuck planche toe taps',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [
      key(0, CROUCH, { hold: 0.3 }),
      key(1.25, TUCK_LIFT),
      key(1.75, TAP_UP, { hold: 0.55 }),
      key(2.8, TUCK_LIFT, { hold: 0.08 }),
      key(3.35, TAP_UP, { hold: 0.55 }),
      key(4.4, TUCK_LIFT, { hold: 0.08 }),
      key(4.95, TAP_UP, { hold: 0.55 }),
      key(6.0, TUCK_LIFT),
      key(6.9, CROUCH),
    ],
    contacts: [
      ...palms(0, 6.9, 0.2, 0, 45),
      ...balls(0, 1.25, ...TUCK_FEET),
      ...balls(2.8, 2.9, ...TUCK_FEET),
      ...balls(4.4, 4.5, ...TUCK_FEET),
      ...balls(6.0, 6.9, ...TUCK_FEET),
    ],
  },
  {
    // in the air throughout: the knees push back to flatten the back, two seconds open, back to the tuck
    id: 'tuck-open-pulses',
    name: 'Tuck-to-open pulses',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [key(0, TUCK_PL, { hold: 0.6 }), key(1.15, ADV_MID), key(1.75, ADV_PL, { hold: 2 }), key(4.35, ADV_MID), key(4.9, TUCK_PL)],
    contacts: palms(0, 4.9, 0.2, 0, 45),
  },
  {
    // from the advanced tuck one leg straightens out to the side and the weight shifts over the other arm; then the other leg
    id: 'one-leg-adv-tuck-planche',
    name: 'Advanced tuck planche, one leg out',
    view: 30,
    tilt: 22,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [
      key(0, ADV_PL, { hold: 0.3 }),
      key(1.15, ONE_OUT, { hold: 1.5 }),
      key(3.5, ADV_PL, { hold: 0.3 }),
      key(4.65, mirror(ONE_OUT), { hold: 1.5 }),
      key(7.0, ADV_PL),
    ],
    contacts: palms(0, 7, 0.2, 0, 45),
  },
  {
    // up into the wide straddle, then the legs come in to half the width and stay level
    id: 'narrow-straddle-planche',
    name: 'Narrower straddle planche',
    view: 42,
    tilt: 22,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [
      key(0, STR_LEAN, { hold: 0.4 }),
      key(1.6, STR_PL, { hold: 0.4 }),
      key(2.8, NARROW_PL, { hold: 2.4 }),
      key(6.0, STR_PL),
      key(7.2, STR_LEAN),
    ],
    contacts: [...palms(0, 7.2, 0.2, 0, 45), ...balls(0, 0.4, 0.785, -0.779), ...balls(7.05, 7.2, 0.785, -0.779)],
  },
  {
    // nearly the full planche: the legs only a hand's width apart, one line from shoulders to heels
    id: 'planche-legs-apart',
    name: 'Planche, legs almost together',
    view: 55,
    tilt: 16,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, APART_LEAN, { hold: 0.4 }), key(1.7, APART_PL, { hold: 2.4 }), key(5.4, APART_LEAN)],
    contacts: [...palms(0, 5.4, 0.2, 0, 45), ...balls(0, 0.4, 0.255, -1.036), ...balls(5.25, 5.4, 0.255, -1.036)],
  },
];

// ---------------------------------------------------------------- wall handstand push-ups
// legs together overhead, toes pointed; solved so the toes (belly to the wall) or the heels (back to the wall) stay on it
const HS_LEGS: Pose = sym({ hp: [-4, 90, 0], kn: 0, an: -42, to: 0 });
const HS_ARMS: Pose = sym({ sh: [146, 107, -60], el: 0, pr: -60, wr: [87, 0], sc: [20, 2], hd: 0 });
const CWP_TOP: Pose = pose(HS_ARMS, HS_LEGS, { pos: [0, 1.103, -0.097], rot: [0, 177.2, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0] });
const CWP_MID: Pose = pose(CWP_TOP, sym({ sh: [117.2, 45.1, -61.4], el: 67.5 }), { pos: [0, 0.997, 0.016], rot: [0, 171.2, 0, 0], sp: [3, 0, 0], ch: [-1, 0, 0], nk: [-2, 0, 0] });
const CWP_LOW: Pose = pose(CWP_TOP, sym({ sh: [83.5, 27.9, -25.6], el: 100.2 }), { pos: [0, 0.823, 0.103], rot: [0, 166.5, 0, 0], sp: [4, 0, 0], ch: [-1, 0, 0], nk: [6, 0, 0] });
const BAR_GRIP: Pose = sym({ pr: 0, wr: [-44, -3], hd: 0.85 });
const PWP_TOP: Pose = pose(HS_ARMS, HS_LEGS, BAR_GRIP, { pos: [0, 1.312, 0.109], rot: [0, 191.5, 0, 0], sp: [1, 0, 0], ch: [-1, 0, 0], nk: [-14, 0, 0] });
const PWP_MID: Pose = pose(PWP_TOP, sym({ sh: [113.6, 45.2, -68.1], el: 86.4 }), { pos: [0, 1.146, 0.194], rot: [0, 186, 0, 0], sp: [3, 0, 0], nk: [0, 0, 0] });
const PWP_LOW: Pose = pose(PWP_TOP, sym({ sh: [66.4, 36.3, -27.3], el: 135.4 }), { pos: [0, 0.874, 0.229], rot: [0, 183.8, 0, 0], sp: [4, 0, 0], nk: [4, 0, 0] });

const WALL_PRESSES: Motion[] = [
  {
    // belly to the wall: the toes slide down it as the head goes forward to the floor between bent arms, then press
    id: 'chest-to-wall-hspu',
    name: 'Handstand push-up facing the wall',
    view: 74,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: -0.27 }],
    keys: [key(0, CWP_TOP, { hold: 0.4 }), key(1.3, CWP_MID), key(2.1, CWP_LOW, { hold: 0.2 }), key(3.0, CWP_MID), key(3.8, CWP_TOP)],
    contacts: palms(0, 3.8, 0.19, 0, 4),
  },
  {
    // high handles against the wall: a slow lower until the head is below the hands, then a full press
    id: 'deep-wall-hspu',
    name: 'Deep handstand push-up on parallettes',
    view: 106,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'wall', z: 0.42 }, { kind: 'parallettes', gap: 0.4, h: 0.2 }],
    keys: [key(0, PWP_TOP, { hold: 0.4 }), key(1.6, PWP_MID), key(2.9, PWP_LOW, { hold: 0.25 }), key(4.0, PWP_MID), key(4.9, PWP_TOP)],
    contacts: [
      { limb: 'hL', from: 0, to: 4.9, at: [0.2, 0.25, 0] },
      { limb: 'hR', from: 0, to: 4.9, at: [-0.2, 0.25, 0] },
    ],
  },
];

// ---------------------------------------------------------------- push-up and dip steps
/** move a pose by dz along the floor */
const slide = (p: Pose, dz: number, ...more: Pose[]): Pose => pose(p, { pos: [p.pos![0], p.pos![1], +(p.pos![2] + dz).toFixed(3)] }, ...more);
type Spot = [x: number, z: number, turn: number];
/** one hand flat on its spot; `hop` lifts it and sets it down on the next spot 0.4 s later */
const palm = (limb: 'hL' | 'hR', from: number, to: number, [x, z, turn]: Spot): Contact => ({ limb, from, to, at: [limb === 'hL' ? x : -x, 0.03, z], flat: true, turn });
const hop = (limb: 'hL' | 'hR', t: number, a: Spot, b: Spot): Contact[] => {
  const s = limb === 'hL' ? 1 : -1;
  const moves: [number, V3][] = [[t, [s * a[0], 0.03, a[1]]], [t + 0.2, [(s * (a[0] + b[0])) / 2, 0.085, (a[1] + b[1]) / 2]], [t + 0.4, [s * b[0], 0.03, b[1]]]];
  return [
    { limb, from: t, to: t + 0.2, at: moves[0][1], flat: true, turn: a[2], moves },
    { limb, from: t + 0.2, to: t + 0.4, at: moves[0][1], flat: true, turn: b[2], moves },
  ];
};

/** elbows unlocked and the chest a little lower, ready to lift a hand */
const soften = (p: Pose, x = 0): Pose => pose(p, sym({ el: 28 }), { pos: [x, +(p.pos![1] - 0.03).toFixed(3), p.pos![2]] });

// inclines: straight arms at the top, the chest just touching the edge at the bottom, wrists 5 cm in from the edge
const table = (h: number) => [{ kind: 'box' as const, z: 0.175, w: 0.8, d: 0.45, h }];
const TALL_TOP: Pose = pose(INC_TOP, sym({ sh: [78.5, 12, 16.7], el: 4, an: -2.5, to: 45 }), { pos: [0, 0.987, -0.646], rot: [0, 17.1, 0, 0] });
const TALL_LOW: Pose = pose(INC_LOW, sym({ sh: [51.4, 62, 19.3], el: 148, an: -0.7, to: 45 }), { pos: [0, 0.893, -0.362], rot: [0, 34.9, 0, 0] });
const HIP_TOP: Pose = pose(INC_TOP, sym({ sh: [80, 12, 21.4], el: 4, an: -2, to: 45 }), { pos: [0, 0.904, -0.671], rot: [0, 33.7, 0, 0] });
const HIP_LOW: Pose = pose(INC_LOW, sym({ sh: [46.3, 62.7, 16], el: 153.7, an: -1, to: 45 }), { pos: [0, 0.721, -0.412], rot: [0, 52.5, 0, 0] });

/** halfway down a push-up, and sitting back over the knees on long arms (the easy way up after a negative) */
const PLANK_HALF: Pose = pose(PLANK_TOP, sym({ an: 2.7, sh: [48, 0, 26], el: 50 }), { pos: [0, 0.34, -0.421], rot: [0, 79.7, 0, 0] });
const NK_MID: Pose = pose(NK_TOP, sym({ sh: [70, 8, 20], el: 50, hp: [28.9, 0, 0], kn: 56.2 }), { pos: [0, 0.348, -0.481], rot: [0, 78, 0, 0] });
const NK_BACK: Pose = pose(NK_TOP, sym({ sh: [100, 8, 20], hp: [47.3, 0, 0], kn: 80.6 }), { pos: [0, 0.463, -0.628], rot: [0, 72, 0, 0] });

// one-arm push-ups: a very wide stance with the chest turned a little, and a narrow one with the hips square
const OAW_TOP: Pose = pose(OA_TOP, sym({ an: -11.3, hp: [37.9, 90, -10] }), { shL: [72.2, 14.6, 4.5], pos: [-0.005, 0.455, -0.478], rot: [0, 66.2, 0, 0], sp: [3, -13, -4.5], ch: [2, 0, -9] });
const OAW_LOW: Pose = pose(OA_LOW, sym({ hp: [37.9, 90, -10], an: -1.7 }), { pos: [-0.005, 0.271, -0.406], rot: [0, 81.9, 0, 0], sp: [3, -12, -7.2], ch: [2, 0, -14.4] });
const OAS_TOP: Pose = pose(OA_TOP, sym({ an: -9.4, hp: [10.9, 90, -10] }), { shL: [79.1, -5, 16.9], pos: [0.045, 0.452, -0.475], rot: [0, 71.7, 0, 0], sp: [3, -10, 0], ch: [2, 0, 0] });
const OAS_LOW: Pose = pose(OA_LOW, sym({ hp: [10.9, 90, -10], an: -8.9 }), { shL: [24, 20, 42], pos: [0.045, 0.233, -0.399], rot: [0, 85.5, 0, 0], sp: [3, -9, 0], ch: [2, 0, 0] });
const stance = (to: number, l: number, r: number, z: number): Contact[] => [
  { limb: 'fL', from: 0, to, at: [l, 0.022, z], y: 'floor', on: 'toes' },
  { limb: 'fR', from: 0, to, at: [r, 0.022, z], y: 'floor', on: 'toes' },
];

// half archer: hands a little closer than in the archer, the far arm stays half bent, the chest stops higher
const HALF_HANDS: Spot = [0.48, 0, 38];
const HALF_TOP: Pose = pose(ARCH_TOP, sym({ an: -11.9, sh: [80.6, 41.3, 2] }), { pos: [0, 0.405, -0.454], rot: [0, 74.9, 0, 0] });
const HALF_LOW: Pose = pose(ARCH_LOW, { shL: [16, 50, 20], elL: 96, shR: [46, 80, 5], elR: 52, hpL: [2, 90, 0], hpR: [15.5, 90, 0], anL: 18, anR: 8, pos: [0.095, 0.232, -0.49], rot: [0, 86, 0, 0], sp: [3, -3.5, 0], ch: [2, 3.5, 0] });

/** parallel-bar negative on 1 m bars, the knees bent to clear the floor */
const NEG_MID: Pose = pose(DIP_MID, sym({ hp: [18, 0, 0], kn: 78 }), { pos: [0, 1.026, -0.026] });
const NEG_LOW: Pose = pose(DIP_LOW, sym({ hp: [36, 0, 0], kn: 96 }), { pos: [0, 0.876, -0.042] });

/** the feet swinging forward under the hips */
const NEG_FEET: Pose = pose(DIP_LOW, sym({ hp: [46, 0, 0], kn: 84, an: 18 }), { pos: [0, 0.872, -0.022], rot: [0, 18, 0, 0] });

/** straight-arm support with a palm on each of two seats: sitting low between them, pressed up, knees lifted */
const CS_HOLD: Pose = pose(DIP_TOP, sym({ sh: [20, 104, 10], el: 4, wr: [78, 0], hd: 0, hp: [93, 0, 0], kn: 112, an: -18 }), { pos: [0, 0.645, -0.02] });
const CS_UP: Pose = pose(CS_HOLD, sym({ sh: [29.2, 117.9, 8.9], el: 30, hp: [85.1, 0, 0], kn: 85.4, an: 0 }), { pos: [0, 0.615, -0.03] });
const CS_SIT: Pose = pose(CS_HOLD, sym({ sh: [34.7, 141, 12.8], el: 87.7, sc: [2, -4], hp: [112.6, 0, 0], kn: 101.3, an: 0 }), { pos: [0, 0.455, -0.06], rot: [0, 10, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0] });
const SEAT_X = 0.42;

const DIA_SPOT: Spot = [0.11, -0.042, -35];
const WIDE_SPOT: Spot = [0.42, 0.049, 30];
const ARCH_SPOT: Spot = [0.56, 0, 45];
const PUSH_SPOT: Spot = [0.215, -0.031, 8];
/** the push-up on the archer's feet: a little apart and 5 cm further back */
const PW_TOP: Pose = pose(PLANK_TOP, sym({ sh: [77, 11.3, 18.7], hp: [7.9, 90, 0], an: -16 }), { pos: [0, 0.462, -0.488], rot: [0, 71.1, 0, 0] });
const PW_LOW: Pose = pose(PLANK_LOW, sym({ hp: [8.3, 90, 0], an: 4.1 }), { pos: [0, 0.219, -0.452], rot: [0, 87.2, 0, 0] });

const PRESSES: Motion[] = [
  {
    // hands on a counter-high edge, the body one slanted line: chest to the edge, press away
    id: 'chest-height-incline-pushup',
    name: 'Chest-height incline push-up',
    view: 74,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: table(1.12),
    keys: [key(0, TALL_TOP, { hold: 0.35 }), key(1.5, TALL_LOW, { hold: 0.15 }), key(2.6, TALL_TOP)],
    contacts: [...palms(0, 2.6, 0.2, 0, 8, 1.15), ...balls(0, 2.6, 0.092, -0.79)],
  },
  {
    id: 'hip-height-incline-pushup',
    name: 'Hip-height incline push-up',
    view: 74,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: table(0.85),
    keys: [key(0, HIP_TOP, { hold: 0.35 }), key(1.5, HIP_LOW, { hold: 0.15 }), key(2.6, HIP_TOP)],
    contacts: [...palms(0, 2.6, 0.2, 0, 8, 0.88), ...balls(0, 2.6, 0.092, -1.085)],
  },
  {
    // four seconds down as one plank, knees to the floor, sit back onto straight arms, and out into the plank again
    id: 'pushup-negative-reset',
    name: 'Negative push-up, reset from the knees',
    view: 66,
    loop: 'cycle',
    speed: 0.65,
    still: 1,
    keys: [
      key(0, PLANK_TOP, { hold: 0.3 }),
      key(2.0, PLANK_HALF),
      key(3.9, PLANK_LOW, { hold: 0.3 }),
      key(4.55, NK_LOW),
      key(5.15, NK_MID),
      key(5.75, NK_BACK, { hold: 0.15 }),
      key(6.6, NK_TOP),
      key(7.2, PLANK_TOP),
    ],
    contacts: [...palms(0, 7.2, 0.215, 0.02, 8), ...balls(0, 7.2, 0.092, -1.33), ...kneel(4.5, 6.6, -0.86)],
  },
  {
    // a normal push-up, then a slow negative straight away with a push from the knees back to the top
    id: 'pushup-plus-negative',
    name: 'Push-ups plus negatives',
    view: 66,
    loop: 'cycle',
    speed: 0.65,
    still: 1,
    keys: [
      key(0, PLANK_TOP, { hold: 0.2 }),
      key(1.1, PLANK_LOW, { hold: 0.1 }),
      key(2.05, PLANK_TOP, { hold: 0.2 }),
      key(3.7, PLANK_HALF),
      key(5.3, PLANK_LOW, { hold: 0.2 }),
      key(5.8, NK_LOW, { hold: 0.1 }),
      key(6.9, NK_TOP, { hold: 0.1 }),
      key(7.7, PLANK_TOP),
    ],
    contacts: [...palms(0, 7.7, 0.215, 0.02, 8), ...balls(0, 7.7, 0.092, -1.33), ...kneel(5.7, 7.05, -0.86)],
  },
  {
    // a palm on each of two seats: press the arms straight, shoulders down, and lift the feet
    id: 'chair-support-hold',
    name: 'Support hold between two chairs',
    view: 50,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [
      { kind: 'box', x: SEAT_X, w: 0.42, d: 0.45, h: 0.5 },
      { kind: 'box', x: -SEAT_X, w: 0.42, d: 0.45, h: 0.5 },
    ],
    keys: [key(0, CS_SIT, { hold: 0.3 }), key(1.4, CS_UP), key(2.0, CS_HOLD, { hold: 2.6 }), key(5.2, CS_UP), key(6.3, CS_SIT)],
    contacts: [
      { limb: 'hL', from: 0, to: 6.3, at: [0.28, 0.53, 0], y: 'surface', flat: true, yaw: 0 },
      { limb: 'hR', from: 0, to: 6.3, at: [-0.28, 0.53, 0], y: 'surface', flat: true, yaw: 0 },
      ...feetAt(0, 1.45, 0.092, 0.36),
      ...feetAt(5.15, 6.3, 0.092, 0.36),
    ],
  },
  {
    // one diamond, the hands walk out, one wide push-up, the hands walk back in
    id: 'diamond-wide-superset',
    name: 'Diamond and wide push-up superset',
    view: 42,
    tilt: 14,
    loop: 'cycle',
    speed: 0.65,
    still: 1,
    keys: [
      key(0, slide(DIA_TOP, -0.042), { hold: 0.15 }),
      key(1.15, slide(DIA_LOW, -0.042), { hold: 0.12 }),
      key(1.98, soften(slide(DIA_TOP, -0.042))),
      key(2.47, soften(slide(DIA_TOP, -0.03), -0.03), { shL: WIDE_TOP.shL }),
      key(2.95, slide(WIDE_TOP, 0.049), { hold: 0.1 }),
      key(4.1, slide(WIDE_LOW, 0.049), { hold: 0.12 }),
      key(4.98, soften(slide(WIDE_TOP, 0.049))),
      key(5.47, soften(slide(WIDE_TOP, 0.049), -0.03), { shL: DIA_TOP.shL }),
      key(5.95, slide(DIA_TOP, -0.042)),
    ],
    contacts: [
      ...balls(0, 5.95, 0.092, -1.31),
      palm('hL', 0, 2.02, DIA_SPOT),
      ...hop('hL', 2.02, DIA_SPOT, WIDE_SPOT),
      palm('hL', 2.42, 5.02, WIDE_SPOT),
      ...hop('hL', 5.02, WIDE_SPOT, DIA_SPOT),
      palm('hL', 5.42, 5.95, DIA_SPOT),
      palm('hR', 0, 2.48, DIA_SPOT),
      ...hop('hR', 2.48, DIA_SPOT, WIDE_SPOT),
      palm('hR', 2.88, 5.48, WIDE_SPOT),
      ...hop('hR', 5.48, WIDE_SPOT, DIA_SPOT),
      palm('hR', 5.88, 5.95, DIA_SPOT),
    ],
  },
  {
    // four seconds down on the bars, feet to the floor, and a small jump back to straight arms
    id: 'negative-dip',
    name: 'Negative dip',
    view: 60,
    tilt: 4,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'dipbars', h: 1.0 }],
    keys: [
      key(0, SUP_TOP, { hold: 0.4 }),
      key(2.4, NEG_MID),
      key(4.2, NEG_LOW, { hold: 0.2 }),
      key(4.72, NEG_FEET),
      key(5.05, SUP_DIP, { hold: 0.12 }),
      key(5.42, SUP_DRIVE),
      key(5.82, SUP_TOP, sym({ kn: 40 }), { pos: [0, 1.15, -0.01] }),
      key(6.25, SUP_TOP),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 6.25, at: [0.26, 1.05, 0] },
      { limb: 'hR', from: 0, to: 6.25, at: [-0.26, 1.05, 0] },
      ...feetAt(4.95, 5.15, 0.1, -0.054),
      ...balls(5.15, 5.35, 0.095, 0.091),
    ],
  },
  {
    // over toward one hand, but the other arm only half straightens and the chest stays higher
    id: 'half-archer-pushup',
    name: 'Half archer push-up',
    view: 20,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, HALF_TOP, { hold: 0.3 }), key(1.5, HALF_LOW, { hold: 0.15 }), key(2.6, HALF_TOP, { hold: 0.3 }), key(4.1, mirror(HALF_LOW), { hold: 0.15 }), key(5.2, HALF_TOP)],
    contacts: [palm('hL', 0, 5.2, HALF_HANDS), palm('hR', 0, 5.2, HALF_HANDS), ...stance(5.2, 0.221, -0.221, -1.381)],
  },
  {
    // an archer to each side, the hands walk in, a normal push-up to finish, and out again
    id: 'archer-pushup-superset',
    name: 'Archer and normal push-up superset',
    view: 26,
    tilt: 15,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [
      key(0, ARCH_TOP, { hold: 0.1 }),
      key(1.2, ARCH_LOW, { hold: 0.1 }),
      key(2.15, ARCH_TOP, { hold: 0.05 }),
      key(3.25, mirror(ARCH_LOW), { hold: 0.1 }),
      key(4.18, soften(ARCH_TOP)),
      key(4.67, soften(ARCH_TOP, -0.04), { shL: PLANK_TOP.shL }),
      key(5.15, PW_TOP),
      key(6.15, PW_LOW, { hold: 0.1 }),
      key(7.05, soften(PW_TOP)),
      key(7.52, soften(ARCH_TOP, -0.04), { shR: PLANK_TOP.shR }),
      key(8.0, ARCH_TOP),
    ],
    contacts: [
      ...stance(8, 0.221, -0.221, -1.381),
      palm('hL', 0, 4.22, ARCH_SPOT),
      ...hop('hL', 4.22, ARCH_SPOT, PUSH_SPOT),
      palm('hL', 4.62, 7.07, PUSH_SPOT),
      ...hop('hL', 7.07, PUSH_SPOT, ARCH_SPOT),
      palm('hL', 7.47, 8, ARCH_SPOT),
      palm('hR', 0, 4.68, ARCH_SPOT),
      ...hop('hR', 4.68, ARCH_SPOT, PUSH_SPOT),
      palm('hR', 5.08, 7.53, PUSH_SPOT),
      ...hop('hR', 7.53, PUSH_SPOT, ARCH_SPOT),
      palm('hR', 7.93, 8, ARCH_SPOT),
    ],
  },
  {
    // feet very wide, the free hand on the lower back, the chest turning a little away from the working arm
    id: 'wide-stance-one-arm-pushup',
    name: 'Wide-stance one-arm push-up',
    view: 28,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, OAW_TOP, { hold: 0.35 }), key(1.7, OAW_LOW, { hold: 0.15 }), key(2.9, OAW_TOP)],
    contacts: [{ limb: 'hL', from: 0, to: 2.9, at: [0.07, 0.03, 0], flat: true, turn: 20 }, ...stance(2.9, 0.676, -0.686, -1.133)],
  },
  {
    // feet just wider than the hips, hips square to the floor, the chest shifted over the hand
    id: 'strict-one-arm-pushup',
    name: 'Strict one-arm push-up',
    view: 28,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, OAS_TOP, { hold: 0.35 }), key(1.8, OAS_LOW, { hold: 0.2 }), key(3.1, OAS_TOP)],
    contacts: [{ limb: 'hL', from: 0, to: 3.1, at: [0.07, 0.03, 0], flat: true, turn: 25 }, ...stance(3.1, 0.336, -0.246, -1.345)],
  },
];

// ---------------------------------------------------------------- pulls
/** the same clip with other key times: [time, hold] for each key (null keeps a key's own hold) */
const retime = (m: Motion, times: [number, number?][]): Pick<Motion, 'keys' | 'contacts'> => {
  const end = times[times.length - 1][0];
  return {
    keys: m.keys.map((k, i) => ({ ...k, t: times[i][0], hold: times[i][1] })),
    contacts: (m.contacts ?? []).map((c) => ({ ...c, from: 0, to: end })),
  };
};
const scap = of(PULL, 'scapular-pullup');
const aus = of(PULL, 'australian-row');
const c2b = of(PULL, 'chest-to-bar');
const bent = of(PULL, 'bent-over-row');
/** bar at the collarbone: leaning back a little, elbows on their way behind the body, chest not yet at the bar */
const COLLAR_TOP: Pose = pose(C2B_TOP, sym({ sh: [22, 58, 9], el: 134, kn: 7 }), { pos: [0, 1.848, -0.062], rot: [0, -7, 0, 0], sp: [-2, 0, 0], ch: [-6, 0, 0], nk: [-9, 0, 0] });
/** dead hang with the palms away (o) or toward the face (u), and the short pull that unloads a hand */
const HANG_O: Pose = pose(DEAD, sym({ sh: [177.1, 0, 0], el: 0, pr: 85, hd: 1 }), { pos: [0, 1.17, -0.014], rot: [0, -1.6, 0, 0] });
const HANG_U: Pose = pose(HANG_O, sym({ pr: -85 }));
const HANG_SET: Pose = pose(HANG_O, sym({ sc: [-8, -6], sh: [166, 18, 4], el: 24, hp: [10, 0, 0], kn: 4, an: -36 }), { pos: [0, 1.236, -0.03], sp: [5, 0, 0] });
/** hanging mostly from the left arm while the right hand turns over */
const SWAP_R: Pose = pose(HANG_SET, { pos: [0.075, 1.238, -0.035], rot: [0, -2, -5, 0], elR: 60, shR: [150, 24, 0], hdR: 0.15, prR: 0 });
/** a hand leaves the bar, drops back a little and comes up again in the same place */
const regrip = (limb: 'hL' | 'hR', from: number, t: number, to: number): Contact => {
  const x = limb === 'hL' ? 0.25 : -0.25;
  const at: V3 = [x, 2.245, 0];
  return { limb, from, to, at, moves: [[t, at], [t + 0.35, [x * 0.92, 2.15, -0.1]], [t + 0.7, at]] };
};

/**
 * a negative that starts on the balls of the feet on a box behind the bar: one foot after the other comes off,
 * then the slow lowering of the plain negative
 */
const fromBox = (id: string, name: string, m: Motion, h: number, stand: Pose, hold: number): Motion => {
  const [first, ...rest] = m.keys;
  const top: Pose = pose(first, { hold: undefined, t: undefined } as Pose);
  const off = 2 + hold - first.hold!;
  const end = r2(m.contacts![0].to + off);
  return {
    ...m,
    id,
    name,
    still: 3,
    props: [...(m.props ?? []), { kind: 'box', z: -0.52, w: 0.5, d: 0.42, h }],
    keys: [
      key(0, stand, { hold: 0.5 }),
      key(1, stand, { hpR: [26, 0, 0], knR: 78, anR: 0, toR: 0 }),
      key(1.45, stand, { hpR: [22, 0, 0], knR: 14, anR: -30, toR: 0, hpL: [26, 0, 0], knL: 78, anL: 0, toL: 0 }),
      key(2, top, { hold }),
      ...rest.map((k) => ({ ...k, t: r2(k.t + off) })),
    ],
    contacts: [
      ...m.contacts!.map((c) => ({ ...c, to: end })),
      { limb: 'fR', from: 0, to: 0.65, at: [-0.092, h + 0.022, -0.4], on: 'toes' },
      { limb: 'fL', from: 0, to: 1.1, at: [0.092, h + 0.022, -0.4], on: 'toes' },
    ],
  };
};
const r2 = (x: number) => +x.toFixed(3);
const BOX_CHIN: Pose = pose(PULL_TOP, sym({ hp: [-22.8, 0, 0], kn: 8, an: 5.7, to: 50 }));
const BOX_CHEST: Pose = pose(C2B_TOP, sym({ hp: [-14.8, 0, 0], kn: 8, an: 6.6, to: 50, sh: [51.1, 85.4, 11.5], el: 143.7 }), { pos: [0, 1.893, -0.125], rot: [0, 8, 0, 0], ch: [-6, 0, 0], sp: [-2, 0, 0], nk: [-6, 0, 0] });

const PULLS: Motion[] = [
  // step up to the top, step off, five seconds down
  fromBox('box-pullup-negative', 'Pull-up negative from a box', of(PULL, 'negative-pullup'), 0.845, BOX_CHIN, 0.4),
  // step up until the chest touches the bar, three seconds there, then down
  fromBox('box-chest-to-bar-negative', 'Chest-to-bar negative from a box', of(PULL, 'chest-to-bar-negative'), 0.95, BOX_CHEST, 1.8),
  // blades drawn down, a long still hold at the top, a slow release
  { ...scap, id: 'paused-scapular-pullup', name: 'Paused scapular pull-up', ...retime(scap, [[0, 0.3], [0.5], [0.75], [1, 2], [3.6], [4.05], [4.5], [5]]) },
  // chest to the bar and a long squeeze there
  { ...aus, id: 'paused-australian-row', name: 'Paused Australian row', ...retime(aus, [[0, 0.25], [0.8], [1.35, 1.8], [3.9], [4.65]]) },
  {
    // lean back a little and pull until the bar is level with the collarbone
    ...c2b,
    id: 'collarbone-pullup',
    name: 'Collarbone pull-up',
    keys: c2b.keys.map((k, i) => (i === 3 ? key(k.t, COLLAR_TOP, { hold: k.hold }) : k)),
  },
  {
    // two bands from under the feet to a broomstick
    ...bent,
    id: 'band-stick-row',
    name: 'Broomstick band row',
    props: [
      { kind: 'stick', w: 1 },
      { kind: 'band', from: 'fL', to: 'hL' },
      { kind: 'band', from: 'fR', to: 'hR' },
    ],
  },
  {
    // palms away, then one hand after the other turns round: palms toward the face
    id: 'grip-change-hang',
    name: 'Hang with a grip change',
    view: 28,
    tilt: 4,
    speed: 0.65,
    still: 0,
    props: [{ kind: 'bar', h: 2.3 }],
    keys: [
      key(0, HANG_O, { hold: 1.4 }),
      key(2, HANG_SET),
      key(2.5, SWAP_R),
      key(2.95, HANG_SET, { prR: -85 }),
      key(3.45, mirror(SWAP_R), { prR: -85 }),
      key(3.9, HANG_SET, sym({ pr: -85 })),
      key(4.8, HANG_U, { hold: 1.4 }),
    ],
    contacts: [regrip('hL', 0, 3.1, 6.2), regrip('hR', 0, 2.15, 6.2)],
  },
];

// ---------------------------------------------------------------- legs
const bss = of(LEGS, 'bulgarian-split-squat');
const slb = of(LEGS, 'single-leg-bridge');
/** the slow split squat: rear foot 12 cm closer in, lowered until the front thigh lies on the calf */
const SB_TOP: Pose = pose(BSS_TOP, { pos: [0, 0.918, 0.03], hpL: [35.9, 0, 0], knL: 21.3, hpR: [9.3, 180, 0], knR: 82.6, anR: -51.6 });
const SB_MID: Pose = pose(BSS_LOW, { pos: [0, 0.62, -0.02], rot: [0, 18, 0, 0], hpL: [97.1, 0, 0], knL: 90.9, hpR: [9.4, 180, 0], knR: 112.9, anR: -9.2 });
const SB_DEEP: Pose = pose(BSS_LOW, { pos: [0, 0.31, 0.06], rot: [0, 26, 0, 0], sp: [-6, 0, 0], ch: [-3, 0, 0], nk: [-10, 0, 0], hpL: [146.7, 0, 0], knL: 134.7, hpR: [43.2, 180, 0], knR: 92.7, anR: 12.4 });

const LEG_STEPS: Motion[] = [
  // a loaded backpack on both straps
  { ...bss, id: 'backpack-bulgarian-split-squat', name: 'Backpack Bulgarian split squat', props: [...(bss.props ?? []), { kind: 'weight', type: 'backpack' }] },
  {
    // four slow counts down until the thigh covers the calf, front heel on the floor, then up
    id: 'slow-bulgarian-split-squat',
    name: 'Slow Bulgarian split squat',
    view: 80,
    loop: 'cycle',
    speed: 0.75,
    still: 2,
    props: [{ kind: 'box', z: -0.62, h: 0.45, w: 0.42, d: 0.36 }],
    keys: [key(0, SB_TOP, { hold: 0.3 }), key(2.2, SB_MID), key(4, SB_DEEP, { hold: 0.5 }), key(5.4, SB_MID), key(6.6, SB_TOP)],
    contacts: [
      { limb: 'fL', from: 0, to: 6.6, at: [0.092, 0.08, 0.3], flat: true },
      { limb: 'fR', from: 0, to: 6.6, at: [-0.092, 0.505, -0.5] },
    ],
  },
  {
    // the free leg points straight up the whole time
    ...slb,
    id: 'single-leg-bridge-leg-up',
    name: 'Single-leg bridge, free leg up',
    keys: slb.keys.map((k, i) => ({ ...k, hpR: [i === 1 || i === 2 ? 62 : 86, 0, 0], knR: 4, anR: -10 })),
  },
];

// ---------------------------------------------------------------- mobility and flexibility
const cross = of(MOBILITY, 'cross-body-stretch');
const wall = of(LEGS, 'wall-straddle');
const lift = of(LEGS, 'straddle-leg-lift');
const circles = of(MOBILITY, 'arm-circles');
const rdr = of(LEGS, 'rear-delt-raise');
const ser = of(LEGS, 'side-lying-er');
const feet = (to: number): Contact => ({ limb: ['fL', 'fR'], from: 0, to, y: 'floor', flat: true });

/** wrists at a point of their circle (degrees), hands open (0) or in a fist (1) */
const wristAt = (deg: number, fist: number): Pose => {
  const a = (deg * Math.PI) / 180;
  return pose(WRIST_ARMS, sym({ wr: [+(50 * Math.cos(a)).toFixed(1), +(22 * Math.sin(a) - 6).toFixed(1)], hd: fist }));
};
const wristRing = (t0: number, secs: number, dir: 1 | -1, fist: number): Key[] => Array.from({ length: 9 }, (_, i) => key(t0 + (secs * i) / 8, wristAt(dir * i * 45, fist)));
const wrists = (t: number, wr: [number, number], hd: number, hold = 0): Key => key(t, WRIST_ARMS, sym({ wr, hd }), hold ? { hold } : {});

/** one arm circle, starting and ending with the arms hanging; the arm's own rotation runs on through the turn */
const ringBack: Key[] = [
  ...circles.keys.slice(12).map((k) => ({ ...k, t: k.t - circles.keys[12].t })),
  ...circles.keys.slice(1, 13).map((k) => ({ ...k, t: k.t + 0.7, shL: [k.shL![0], k.shL![1], k.shL![2] - 360] as V3, shR: [k.shR![0], k.shR![1], k.shR![2] - 360] as V3 })),
];
const ringEnd = ringBack[ringBack.length - 1].t;
const ringFwd: Key[] = [...ringBack].reverse().map((k) => ({ ...k, t: ringEnd - k.t }));

/** eagle arms: the right elbow rests in the crook of the left, both forearms up; then the elbows lift 5 cm */
const EAGLE: Pose = pose(TALL, sym({ sc: [2, 14], pr: 0, hd: 0.2 }), { shL: [73.9, -27.1, 38.3], elL: 96.5, shR: [91.8, -39, 25.1], elR: 82 });
const EAGLE_UP: Pose = pose(EAGLE, { shL: [83.9, -26.8, 37], elL: 90.1, shR: [102.2, -38.3, 23], elR: 72.3, nk: [-3, 0, 0] });
const EAGLE_OPEN: Pose = pose(TALL, sym({ sc: [0, 6], pr: 0, hd: 0.25 }), { shL: [58, 8, 20], elL: 70, shR: [84, 0, 10], elR: 50 });

/** all fours for the turned hands: one hand up off the floor, the weight back over the knees */
const TURN_L: Pose = pose(FLEX_START, { shL: [72, 14, 0], elL: 72, prL: -30, wrL: [50, 0], hdL: 0.15, rot: [0, 78, 0, 4] });
/** turned over but still up, the back of the hand facing the floor */
const TURNED_L: Pose = pose(TURN_L, { shL: [78, 10, 0], elL: 55, prL: 88, wrL: [-80, 0] });
const BACK_L: Pose = { shL: EXT_START.shL, elL: EXT_START.elL, prL: 88, wrL: [-80, 0], hdL: 0.15 };
/** a hand lifts from the floor, turns over and comes down on its back */
const turnHand = (limb: 'hL' | 'hR', t: number, end: number): Contact[] => {
  const x = limb === 'hL' ? 1 : -1;
  return [
    { limb, from: 0, to: t + 0.25, at: [0.2 * x, 0.03, 0], flat: true, turn: 165, moves: [[t, [0.2 * x, 0.03, 0]], [t + 0.25, [0.21 * x, 0.15, 0.05]]] },
    { limb, from: t + 1, to: end, at: [0.19 * x, 0.032, 0] },
  ];
};

/** legs on the wall, straddled; from there the knees stay out while the feet slide in along the wall */
const WALL_UP: Pose = pose(wall.keys[0], { hold: undefined, t: undefined } as Pose);
const onWall = (hp: V3, kn: number): Pose => pose(WALL_UP, sym({ hp, kn, an: kn ? 0 : 4 }));
const WALL_WIDE = onWall([88.5, 56, -56], 0);
const WALL_ROLL = onWall([89.3, 56.4, -136.2], 8);
const WALL_K40 = onWall([94.7, 59.2, -131.5], 40);
const WALL_K90 = onWall([102.8, 62.8, -136.3], 90);
const WALL_BUTTER = onWall([109.7, 57, -132.8], 132.4);

const MOBILITY_STEPS: Motion[] = [
  {
    // easy circles, fingers spread and closed, fist circles the other way, then up and down and side to side
    id: 'wrist-warmup-routine',
    name: 'Wrist warm-up routine',
    view: 25,
    tilt: 8,
    frame: { min: [-0.34, 0.85, -0.1], max: [0.34, 1.7, 0.5] }, // hands and forearms in front of the trunk
    loop: 'cycle',
    speed: 0.75,
    still: 2,
    keys: [
      ...wristRing(0, 2.2, 1, 0.1),
      wrists(2.8, [10, 0], 0, 0.15),
      wrists(3.35, [0, 0], 1, 0.1),
      wrists(3.85, [10, 0], 0, 0.15),
      wrists(4.4, [0, 0], 1, 0.1),
      ...wristRing(5, 2.2, -1, 1),
      wrists(7.8, [-60, 0], 0.15, 0.15),
      wrists(8.5, [60, 0], 0.1, 0.15),
      wrists(9.2, [0, 18], 0.1, 0.1),
      wrists(9.8, [0, -26], 0.1, 0.1),
      key(10.5, wristAt(0, 0.1)),
    ],
    contacts: [feet(10.5)],
  },
  {
    // first palms down with the fingers to the knees, then the same on the backs of the hands
    id: 'reverse-hand-stretches',
    name: 'Reverse-hand wrist stretches',
    view: 66,
    tilt: 12,
    frame: { min: [-0.32, 0, -0.7], max: [0.32, 0.85, 0.4] }, // hands and arms close enough to see which side of the hand is down
    speed: 0.8,
    still: 1,
    keys: [
      key(0, FLEX_START, { hold: 0.3 }),
      key(1.7, FLEX_LOCK, { hold: 1.4 }),
      key(4.2, FLEX_START),
      key(4.75, TURN_L),
      key(5.05, TURNED_L),
      key(5.4, FLEX_START, BACK_L),
      key(5.95, mirror(TURN_L), BACK_L),
      key(6.25, mirror(TURNED_L), BACK_L),
      key(6.6, EXT_START, { hold: 0.3 }),
      key(8.4, EXT_LOCK, { hold: 1.4 }),
      key(10.8, EXT_START, { hold: 0.3 }),
    ],
    contacts: [...turnHand('hL', 4.35, 11.1), ...turnHand('hR', 5.55, 11.1), { limb: ['kL', 'kR'], from: 0, to: 11.1, y: 'floor' }, { limb: ['fL', 'fR'], from: 0, to: 11.1 }],
  },
  {
    // one big circle forward, a stop with the arms hanging, one circle backward
    id: 'arm-circles-both-ways',
    name: 'Arm circles, both ways',
    view: 62,
    tilt: 6,
    loop: 'cycle',
    speed: 0.65,
    still: 8,
    keys: [
      { ...ringFwd[0], hold: 0.2 },
      ...ringFwd.slice(1, -1).map((k) => ({ ...k, t: k.t + 0.35 })),
      { ...ringBack[0], t: ringEnd + 0.5, hold: 0.2 },
      ...ringBack.slice(1).map((k) => ({ ...k, t: k.t + ringEnd + 0.85 })),
    ],
    contacts: [feet(2 * ringEnd + 0.85)],
  },
  {
    // the straight arm drawn across, then eagle arms with the elbows lifting a little
    id: 'cross-body-eagle-stretch',
    name: 'Cross-body and eagle-arm stretch',
    view: 30,
    tilt: 6,
    frame: { min: [-0.4, 0.95, -0.2], max: [0.4, 1.85, 0.4] },
    loop: 'cycle',
    speed: 0.8,
    still: 7,
    keys: [
      ...cross.keys.slice(0, 5),
      key(5.7, EAGLE_OPEN),
      key(6.7, EAGLE, { hold: 0.5 }),
      key(8, EAGLE_UP, { hold: 1.5 }),
      key(10.3, EAGLE),
      key(11.1, EAGLE_OPEN),
      key(12, TALL),
    ],
    contacts: [feet(12)],
  },
  // the raise and the rotation with the light weights their texts ask for
  { ...rdr, id: 'dumbbell-rear-delt-raise', name: 'Light dumbbell rear-delt raise', props: [{ kind: 'weight', type: 'dumbbell', on: 'hL' }, { kind: 'weight', type: 'dumbbell', on: 'hR' }] },
  { ...ser, id: 'weighted-side-lying-er', name: 'Side-lying external rotation with a light weight', props: [...(ser.props ?? []), { kind: 'weight', type: 'dumbbell', on: 'hR' }] },
  {
    // the legs fall apart, then the knees bend and the soles meet on the wall
    ...wall,
    id: 'wall-straddle-butterfly',
    name: 'Wall straddle into butterfly',
    speed: 0.7,
    still: 5,
    keys: [
      key(0, WALL_UP, { hold: 0.3 }),
      key(2.3, WALL_WIDE, { hold: 1 }),
      key(4, WALL_ROLL),
      key(4.6, WALL_K40),
      key(5.2, WALL_K90),
      key(6, WALL_BUTTER, { hold: 1.6 }),
      key(8.4, WALL_K90),
      key(9, WALL_K40),
      key(9.6, WALL_ROLL),
      key(11.4, WALL_UP),
    ],
    contacts: [{ limb: 'trunk', from: 0, to: 11.4, y: 'surface' }],
  },
  {
    // one leg, the other leg, then both together
    ...lift,
    id: 'straddle-leg-lift-both',
    name: 'Straddle leg lifts, one leg and both',
    keys: [
      ...lift.keys.slice(0, 4),
      key(5.5, lift.keys[0], { hold: 0.4 }),
      key(6.8, lift.keys[0], sym({ hp: [109, 51.6, -63.3], an: -24 }), { sp: [15, 0, 0], hold: 0.9 }),
      key(8.5, lift.keys[0], { hold: 0 }),
    ],
    contacts: (lift.contacts ?? []).map((c) => ({ ...c, to: 8.5 })),
  },
];

export const STEPS_STRENGTH: Motion[] = [
  { ...bd, id: 'weighted-bench-dip', name: 'Weighted bench dip', props: [...(bd.props ?? []), { kind: 'weight', type: 'lap' }] },
  { ...row, id: 'backpack-row', name: 'Backpack one-arm row', view: -65, props: (row.props ?? []).map((p) => (p.kind === 'weight' ? { kind: 'weight', type: 'bag', on: p.on } : p)) },
  { ...pl, id: 'vest-pseudo-planche-pushup', name: 'Weighted-vest pseudo planche push-up', props: [{ kind: 'weight', type: 'vest' }] },
  ...LEANS,
  ...BALANCES,
  ...PLANCHES,
  ...WALL_PRESSES,
  ...PRESSES,
  ...PULLS,
  ...LEG_STEPS,
  ...MOBILITY_STEPS,
];
