/**
 * Legs and flexibility: squats, lunges, single-leg squats, hinges, bridges, calf work, folds and splits.
 * One-sided moves work the LEFT leg (the standing / front leg); camera views show it best.
 */
import { GRIP, key, mirror, PALMS, pose, STAND, sym } from '../kit.ts';
import type { Contact, Motion, Pose, V3 } from '../types';

/** arms straight overhead (arms only, unlike REACH which is a whole standing pose) */
const ARMS_UP: Pose = sym({ sh: [166, 55, 0], el: 4, sc: [2, 0], hd: 0.1 });

/**
 * pelvis height sitting on a thin mat (top 0.01) with the pelvis tipped forward `s` degrees about the hip joints: the
 * seat's underside sits about 0.14 below the hips upright and a little less folded forward. A `trunk` pin (SEATED)
 * rests the seat on the mat exactly; this keeps the posed height close to it
 */
const seatY = (s: number) => 0.099 + 0.055 * Math.cos((s * Math.PI) / 180) - 0.0000065 * Math.max(0, s - 15) ** 2;
/** the seat rests on the mat (or floor) under it for the whole clip */
const SEATED = (to: number): Contact => ({ limb: 'trunk', from: 0, to, y: 'surface' });

// ---------------------------------------------------------------- squat

const SQUAT_TOP: Pose = pose(STAND, sym({ hp: [3, 90, -8], kn: 4, sh: [10, 90, 0] }), { pos: [0, 0.97, 0] });
/** hips below the knees, chest up, knees over the toes, arms forward for balance */
const SQUAT_LOW: Pose = pose(STAND, sym({ hp: [105, 18, -14], kn: 125, an: 28, sh: [112, 8, 0], el: 6, hd: 0.2 }), {
  pos: [0, 0.48, -0.14],
  rot: [0, 30, 0, 0],
  sp: [6, 0, 0],
  ch: [4, 0, 0],
  nk: [-22, 0, 0],
});

const squat: Motion = {
  id: 'squat',
  name: 'Squat',
  view: 55,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  keys: [key(0, SQUAT_TOP, { hold: 0.3 }), key(1.35, SQUAT_LOW, { hold: 0.25 }), key(2.7, SQUAT_TOP)],
  contacts: [
    { limb: 'fL', from: 0, to: 2.7, at: [0.15, 0.08, 0], flat: true, turn: 14 },
    { limb: 'fR', from: 0, to: 2.7, at: [-0.15, 0.08, 0], flat: true, turn: 14 },
  ],
};

/** both feet planted flat at ±x (ankle centres), toes turned out by `turn` degrees */
const feet = (x: number, turn: number, from: number, to: number, z = 0): Contact[] => [
  { limb: 'fL', from, to, at: [x, 0.08, z], flat: true, turn },
  { limb: 'fR', from, to, at: [-x, 0.08, z], flat: true, turn },
];

/** full-depth squat: thighs on the calves, heels flat, knees pushed out over the toes, chest up */
const DEEP_LOW: Pose = pose(STAND, sym({ hp: [118, 24, -18], kn: 145, an: 35, sh: [118, 10, 0], el: 8, hd: 0.25 }), {
  pos: [0, 0.37, -0.09],
  rot: [0, 20, 0, 0],
  sp: [12, 0, 0],
  ch: [8, 0, 0],
  nk: [-20, 0, 0],
});
/** half-way down: hips travelling back and down, arms rising */
const DEEP_MID: Pose = pose(STAND, sym({ hp: [62, 14, -12], kn: 70, an: 16, sh: [70, 10, 0], el: 8, hd: 0.25 }), {
  pos: [0, 0.74, -0.08],
  rot: [0, 18, 0, 0],
  sp: [4, 0, 0],
  ch: [2, 0, 0],
  nk: [-10, 0, 0],
});
const DEEP_TOP: Pose = pose(STAND, sym({ hp: [3, 90, -10], kn: 4 }), { pos: [0, 0.968, 0] });

const deepSquat: Motion = {
  id: 'deep-squat',
  name: 'Deep squat',
  view: 50,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [key(0, DEEP_TOP, { hold: 0.3 }), key(0.95, DEEP_MID), key(1.8, DEEP_LOW, { hold: 0.35 }), key(2.75, DEEP_MID, { rot: [0, 22, 0, 0] }), key(3.5, DEEP_TOP)],
  contacts: feet(0.17, 16, 0, 3.5),
};

/** prayer hands, elbows pressing the knees out */
const PRAYER = sym({ sh: [36, 10, 55], el: 118, pr: -10, wr: [30, 0], hd: 0.1 });
const HOLD_LOW: Pose = pose(DEEP_LOW, PRAYER, { sp: [10, 0, 0], ch: [4, 0, 0], nk: [-12, 0, 0] });

const squatHold: Motion = {
  id: 'squat-hold',
  name: 'Bottom squat hold',
  view: 34,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, DEEP_TOP, { hold: 0.3 }),
    key(0.95, DEEP_MID),
    key(1.8, HOLD_LOW, { hold: 0.3 }),
    // rock well over the left foot, then the right, then forward over the toes and back, breathing
    key(2.9, HOLD_LOW, { pos: [0.115, 0.375, -0.08], rot: [0, 20, 7, 0], sp: [10, -3, 0], nk: [-12, -2, 0], hold: 0.2 }),
    key(4.2, HOLD_LOW, { pos: [-0.115, 0.375, -0.08], rot: [0, 20, -7, 0], sp: [10, 3, 0], nk: [-12, 2, 0], hold: 0.2 }),
    key(5.3, HOLD_LOW, { pos: [0, 0.385, -0.02], rot: [0, 25, 0, 0], nk: [-17, 0, 0], hold: 0.15 }),
    key(6.2, HOLD_LOW, { hold: 0.3 }),
    key(7.4, DEEP_MID, { rot: [0, 22, 0, 0] }),
    key(8.1, DEEP_TOP),
  ],
  contacts: feet(0.17, 16, 0, 8.1),
};

/** narrow stance: feet together, toes forward, torso upright, arms out in front */
const NARROW_TOP: Pose = pose(STAND, sym({ hp: [0, 0, 0], kn: 3, sh: [8, 20, 0] }), { pos: [0, 0.972, 0] });
const NARROW_LOW: Pose = pose(STAND, sym({ hp: [104, 4, -2], kn: 128, an: 36, sh: [112, 4, 0], el: 4, hd: 0.2 }), {
  pos: [0, 0.48, -0.1],
  rot: [0, 22, 0, 0],
  sp: [6, 0, 0],
  ch: [4, 0, 0],
  nk: [-20, 0, 0],
});

const narrowSquat: Motion = {
  id: 'narrow-squat',
  name: 'Narrow-stance squat',
  view: 62,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  keys: [key(0, NARROW_TOP, { hold: 0.3 }), key(1.4, NARROW_LOW, { hold: 0.25 }), key(2.8, NARROW_TOP)],
  contacts: feet(0.085, 0, 0, 2.8),
};

const tempoSquat: Motion = {
  id: 'tempo-squat',
  name: 'Tempo squat',
  view: 55,
  loop: 'cycle',
  speed: 0.7,
  still: 2,
  keys: [
    key(0, SQUAT_TOP, { hold: 0.3 }),
    // a slow, even three-count down
    key(1.8, DEEP_MID, { pos: [0, 0.71, -0.09], rot: [0, 22, 0, 0] }),
    key(3.3, SQUAT_LOW, { hold: 2.0 }),
    key(6.6, SQUAT_TOP),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 6.6, at: [0.15, 0.08, 0], flat: true, turn: 14 },
    { limb: 'fR', from: 0, to: 6.6, at: [-0.15, 0.08, 0], flat: true, turn: 14 },
  ],
};

// box squat: sit back to the seat, touch without relaxing, stand
const BOX_H = 0.42;
const BOX_TOUCH: Pose = pose(STAND, sym({ hp: [100, 16, -12], kn: 100, an: 18, sh: [125, 6, 0], el: 4, hd: 0.2 }), {
  pos: [0, 0.548, -0.215],
  rot: [0, 38, 0, 0],
  sp: [4, 0, 0],
  ch: [2, 0, 0],
  nk: [-24, 0, 0],
});
const BOX_TOP: Pose = pose(SQUAT_TOP, sym({ sh: [86, 6, 0], el: 4, hd: 0.2 }));

const boxSquat: Motion = {
  id: 'box-squat',
  name: 'Box squat',
  view: 64,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [{ kind: 'box', z: -0.34, h: BOX_H, w: 0.48, d: 0.42 }],
  keys: [
    key(0, BOX_TOP, { hold: 0.3 }),
    key(0.8, BOX_TOP, { pos: [0, 0.82, -0.09], rot: [0, 22, 0, 0], hpL: [50, 14, -10], hpR: [50, 14, -10], knL: 48, knR: 48, anL: 8, anR: 8, shL: [100, 6, 0], shR: [100, 6, 0] }),
    key(1.5, BOX_TOUCH, { hold: 0.25 }),
    key(2.45, BOX_TOP, { pos: [0, 0.8, -0.1], rot: [0, 26, 0, 0], hpL: [54, 14, -10], hpR: [54, 14, -10], knL: 50, knR: 50, anL: 8, anR: 8, shL: [104, 6, 0], shR: [104, 6, 0] }),
    key(3.15, BOX_TOP),
  ],
  contacts: feet(0.15, 14, 0, 3.15),
};

// jump squat: sink to parallel, drive through the toes, fly tall, land on the balls of the feet and absorb
const J_TOP: Pose = pose(STAND, sym({ hp: [3, 0, 0], kn: 3, sh: [6, 20, 0], el: 10 }), { pos: [0, 0.975, 0] });
/** thighs about level, arms swung back, chest over the knees */
const J_DIP: Pose = pose(STAND, sym({ hp: [92, 6, -4], kn: 104, an: 28, sh: [-40, 0, 0], el: 12, hd: 0.25 }), {
  pos: [0, 0.632, -0.12],
  rot: [0, 26, 0, 0],
  sp: [6, 0, 0],
  ch: [2, 0, 0],
  nk: [-16, 0, 0],
});
/** half-way up: arms swinging forward, heels lifting */
const J_DRIVE: Pose = pose(STAND, sym({ hp: [42, 0, 0], kn: 60, an: 0, to: 16, sh: [92, 0, 0], el: 12, hd: 0.2 }), {
  pos: [0, 0.905, 0.05],
  rot: [0, 10, 0, 0],
  sp: [3, 0, 0],
  ch: [-4, 0, 0],
  nk: [-6, 0, 0],
});
const J_PUSH: Pose = pose(STAND, sym({ hp: [14, 0, 0], kn: 26, an: -30, to: 30, sh: [150, 0, 0], el: 8, hd: 0.15 }), {
  pos: [0, 1.045, 0.08],
  rot: [0, 2, 0, 0],
  sp: [1, 0, 0],
  ch: [-4, 0, 0],
  nk: [-6, 0, 0],
});
const J_LIFT: Pose = pose(STAND, sym({ hp: [-2, 0, 0], kn: 0, an: -32, to: 22, sh: [166, 4, 0], el: 6, hd: 0.15 }), {
  pos: [0, 1.09, 0.08],
  rot: [0, 0, 0, 0],
  sp: [0, 0, 0],
  ch: [-4, 0, 0],
  nk: [-6, 0, 0],
});
const J_TOUCH: Pose = pose(STAND, sym({ hp: [16, 0, 0], kn: 18, an: -16, to: 10, sh: [110, 0, 0], el: 14, hd: 0.25 }), {
  pos: [0, 1.013, -0.04],
  rot: [0, 2, 0, 0],
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [0, 0, 0],
});
const J_CATCH: Pose = pose(STAND, sym({ hp: [40, 0, 0], kn: 50, an: 8, to: 0, sh: [96, 4, 0], el: 16, hd: 0.25 }), {
  pos: [0, 0.885, -0.06],
  rot: [0, 8, 0, 0],
  sp: [6, 0, 0],
  ch: [2, 0, 0],
  nk: [-6, 0, 0],
});
const J_FEET = (from: number, to: number): Contact[] => [
  { limb: 'fL', from, to, at: [0.12, 0.08, 0.025], y: 'floor', flat: true },
  { limb: 'fR', from, to, at: [-0.12, 0.08, 0.025], y: 'floor', flat: true },
];

const jumpSquat: Motion = {
  id: 'jump-squat',
  name: 'Jump squat',
  view: 64,
  tilt: 4,
  loop: 'cycle',
  speed: 0.5,
  still: 5,
  keys: [
    key(0, J_TOP, { hold: 0.3 }),
    key(1.0, J_DIP, { hold: 0.06 }),
    key(1.2, J_DRIVE),
    key(1.27, J_PUSH),
    key(1.31, J_LIFT, { air: 0.26 }),
    key(1.55, J_LIFT, sym({ hp: [4, 0, 0], kn: 4, an: -36, sh: [160, 4, 0] }), { ch: [0, 0, 0] }),
    key(1.79, J_TOUCH, { land: true }),
    key(1.87, J_CATCH),
    key(2.12, J_DIP, sym({ hp: [82, 6, -4], kn: 96, an: 26, sh: [70, 6, 0] }), { pos: [0, 0.68, -0.11], rot: [0, 22, 0, 0] }),
    key(2.9, J_TOP),
  ],
  contacts: [
    ...J_FEET(0, 1.04),
    { limb: ['fL', 'fR'], from: 1.06, to: 1.22, y: 'floor', on: 'toes' },
    { limb: ['fL', 'fR'], from: 1.79, to: 1.87, y: 'floor', on: 'toes' },
    ...J_FEET(1.89, 2.9),
  ],
};

// deep sumo squat hold: wide stance, toes and knees out, torso tall, breathing
const SUMO_TOP: Pose = pose(STAND, sym({ hp: [14, 90, -22], kn: 4 }), { pos: [0, 0.95, 0] });
const SUMO_LOW: Pose = pose(STAND, sym({ hp: [92, 46, -30], kn: 118, an: 26, sh: [36, 10, 55], el: 118, pr: -10, wr: [30, 0], hd: 0.1 }), {
  pos: [0, 0.472, -0.055],
  rot: [0, 12, 0, 0],
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [-6, 0, 0],
});

const sumoSquatHold: Motion = {
  id: 'sumo-squat-hold',
  name: 'Deep sumo squat hold',
  view: 22,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, SUMO_TOP, { hold: 0.3 }),
    key(1.5, SUMO_LOW),
    // sink a little lower on each breath out
    key(2.2, SUMO_LOW, { hold: 1.4 }),
    key(4.5, SUMO_LOW, { pos: [0, 0.452, -0.05], rot: [0, 11, 0, 0], hold: 0.6 }),
    key(6.0, SUMO_TOP),
  ],
  contacts: feet(0.33, 34, 0, 6.0),
};

// no-hands sit to stand: squat, sit down behind the heels, rock forward and stand
const SIT_FLOOR: Pose = pose(STAND, sym({ hp: [112, 22, -14], kn: 140, an: 30, sh: [70, 12, 10], el: 30, hd: 0.3 }), {
  pos: [0, 0.135, -0.27],
  rot: [0, -6, 0, 0],
  sp: [16, 0, 0],
  ch: [10, 0, 0],
  nk: [0, 0, 0],
});

const sitToStand: Motion = {
  id: 'sit-to-stand',
  name: 'No-hands sit to stand',
  view: 70,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  keys: [
    key(0, DEEP_TOP, { hold: 0.3 }),
    key(1.3, DEEP_LOW),
    // lower the seat to the floor behind the heels
    key(2.0, DEEP_LOW, { pos: [0, 0.22, -0.2], rot: [0, 6, 0, 0], sp: [16, 0, 0], ch: [10, 0, 0], nk: [-8, 0, 0] }),
    key(2.45, SIT_FLOOR, { hold: 0.35 }),
    // rock forward: arms reach, chest drives over the feet
    key(3.2, DEEP_LOW, { pos: [0, 0.3, -0.13], rot: [0, 30, 0, 0], sp: [16, 0, 0], ch: [10, 0, 0], shL: [128, 10, 0], shR: [128, 10, 0] }),
    key(3.65, DEEP_LOW),
    key(4.6, DEEP_MID, { rot: [0, 22, 0, 0] }),
    key(5.2, DEEP_TOP),
  ],
  contacts: feet(0.17, 16, 0, 5.2),
};

// ---------------------------------------------------------------- lunges and step-ups (left leg in front / working)

/** relaxed arms for lunges: hanging, a little forward */
const LUNGE_ARMS = sym({ sh: [10, 14, 0], el: 14, hd: 0.2 });
/** split stance: left foot flat in front, right foot on the ball behind; back knee hovering just off the floor at the bottom */
const SS_TOP: Pose = pose(STAND, LUNGE_ARMS, { pos: [0, 0.907, 0.026], rot: [0, 2, 0, 0], hpL: [30.4, 0, 0], knL: 10, anL: -18.4, hpR: [27.8, 180, 0], knR: 14, anR: -33.5, toR: 60 });
const SS_LOW: Pose = pose(STAND, LUNGE_ARMS, { pos: [0, 0.581, -0.015], rot: [0, 4, 0, 0], sp: [2, 0, 0], hpL: [89.4, 0, 0], knL: 92.3, anL: 6.9, hpR: [-11.2, 180, 0], knR: 100.7, anR: -24.5, toR: 85 });
const SS_FEET = (from: number, to: number, front: V3 = [0.092, 0.08, 0.36], back: V3 = [-0.092, 0.022, -0.5]): Contact[] => [
  { limb: 'fL', from, to, at: front, flat: true },
  { limb: 'fR', from, to, at: back, y: 'floor', on: 'toes' },
];

const splitSquat: Motion = {
  id: 'split-squat',
  name: 'Split squat',
  view: 80,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  keys: [key(0, SS_TOP, { hold: 0.3 }), key(1.5, SS_LOW, { hold: 0.2 }), key(3.0, SS_TOP)],
  contacts: SS_FEET(0, 3.0),
};

/** rear foot laces-down on a bench behind, front foot far enough forward that the front shin stays near vertical */
export const BSS_TOP: Pose = pose(STAND, LUNGE_ARMS, { pos: [0, 0.918, -0.001], rot: [0, 6, 0, 0], sp: [1, 0, 0], hpL: [32.3, 0, 0], knL: 10, anL: -16.3, hpR: [21.5, 180, 0], knR: 65.6, anR: -56.5 });
export const BSS_LOW: Pose = pose(STAND, LUNGE_ARMS, { pos: [0, 0.517, -0.155], rot: [0, 14, 0, 0], sp: [2, 0, 0], ch: [1, 0, 0], nk: [-8, 0, 0], hpL: [107.9, 0, 0], knL: 88.5, anL: -5.4, hpR: [25.2, 180, 0], knR: 115.1, anR: 4.8 });

const bulgarianSplitSquat: Motion = {
  id: 'bulgarian-split-squat',
  name: 'Bulgarian split squat',
  view: 80,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  props: [{ kind: 'box', z: -0.74, h: 0.45, w: 0.42, d: 0.36 }],
  keys: [key(0, BSS_TOP, { hold: 0.3 }), key(1.6, BSS_LOW, { hold: 0.25 }), key(3.2, BSS_TOP)],
  contacts: [
    { limb: 'fL', from: 0, to: 3.2, at: [0.092, 0.08, 0.3], flat: true },
    { limb: 'fR', from: 0, to: 3.2, at: [-0.092, 0.505, -0.62] },
  ],
};

// step-up onto a chair-height box: drive through the left foot, bring the right foot up, step back down
const STEP_BOX = 0.4;
const STEP_L: V3 = [0.092, STEP_BOX + 0.08, 0.4];
const STEP_R_FLOOR: V3 = [-0.092, 0.08, -0.06];
const STEP_R_BALL: V3 = [-0.092, 0.022, 0.088];
const STEP_START: Pose = pose(STAND, LUNGE_ARMS, { pos: [0, 0.966, 0.093], rot: [0, 6, 0, 0], hpL: [91.6, 0, 0], knL: 101.8, anL: 16.2, hpR: [-2.1, 0, 0], knR: 4, anR: 12.1 });
const STEP_DRIVE: Pose = pose(STAND, sym({ sh: [30, 10, 0], el: 20, hd: 0.2 }), { pos: [0, 1.065, 0.22], rot: [0, 22, 0, 0], sp: [4, 0, 0], nk: [-10, 0, 0], hpL: [89, 0, 0], knL: 95.1, anL: 28.1, hpR: [18.7, 0, 0], knR: 10, anR: -52, toR: 40 });
const STEP_TOP: Pose = pose(STAND, LUNGE_ARMS, { pos: [0, STEP_BOX + 0.972, 0.4] });

const stepUp: Motion = {
  id: 'step-up',
  name: 'Step-up',
  view: 78,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  props: [{ kind: 'box', z: 0.45, h: STEP_BOX, w: 0.5, d: 0.4 }],
  keys: [
    key(0, STEP_START, { hold: 0.3 }),
    key(0.95, STEP_DRIVE),
    // the left leg straightens; the right knee swings up and the foot lands beside the left
    key(1.65, STEP_TOP, { pos: [0, 1.3, 0.37], rot: [0, 8, 0, 0], hpL: [12, 0, 0], knL: 14, hpR: [62, 0, 0], knR: 96, anR: 12 }),
    key(2.2, STEP_TOP, { hold: 0.3 }),
    // step back down: the left knee bends, the right foot reaches back to the floor
    key(3.1, STEP_TOP, { pos: [0, 1.2, 0.28], rot: [0, 10, 0, 0], hpL: [52, 0, 0], knL: 62, anL: 18, hpR: [8, 0, 0], knR: 62, anR: 14, toR: 0 }),
    key(3.75, STEP_DRIVE),
    key(4.5, STEP_START),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 4.5, at: STEP_L, flat: true },
    { limb: 'fR', from: 0, to: 0.6, at: STEP_R_FLOOR, flat: true },
    { limb: 'fR', from: 0.65, to: 0.98, at: STEP_R_BALL, y: 'floor', on: 'toes' },
    // the right foot rises in front of the box, clears its edge and lands flat on top beside the left
    {
      limb: 'fR',
      from: 1.0,
      to: 2.1,
      moves: [
        [1.0, [-0.092, 0.19, 0.08]],
        [1.35, [-0.092, 0.52, 0.12]],
        [1.65, [-0.092, 0.64, 0.3]],
        [1.95, [-0.092, 0.53, 0.4]],
        [2.1, [-0.092, STEP_BOX + 0.08, 0.4]],
      ],
    },
    { limb: 'fR', from: 2.1, to: 2.85, at: [-0.092, 0, 0.4], y: 'surface', flat: true },
    // and back down: lifted off the top, back over the edge, down to the floor behind
    {
      limb: 'fR',
      from: 2.85,
      to: 3.72,
      moves: [
        [2.85, [-0.092, STEP_BOX + 0.08, 0.4]],
        [2.97, [-0.092, 0.57, 0.35]],
        [3.12, [-0.092, 0.6, 0.17]],
        [3.38, [-0.092, 0.37, -0.06]],
        [3.72, [-0.092, 0.19, 0.076]],
      ],
    },
    { limb: 'fR', from: 3.75, to: 4.2, at: STEP_R_BALL, y: 'floor', on: 'toes' },
    { limb: 'fR', from: 4.32, to: 4.5, at: STEP_R_FLOOR, flat: true },
  ],
};

// curtsy lunge: the right leg steps back and across behind the left, the back knee drops behind the front heel
const CURTSY_LOW: Pose = pose(STAND, sym({ sh: [70, 20, 0], el: 30, hd: 0.3 }), {
  pos: [-0.04, 0.54, -0.2],
  rot: [0, 14, 0, 0],
  sp: [2, 0, 0],
  nk: [-10, 0, 0],
  hpL: [97.4, 10, -10],
  knL: 113.7,
  anL: 30,
  hpR: [32.8, 282, 0],
  knR: 86.3,
  anR: 20,
  toR: 60,
});
/** on the way down / up: the right toes just above the floor behind */
const CURTSY_REACH: Pose = { pos: [-0.01, 0.899, -0.198], rot: [0, 8, 0, 0], hpL: [43.1, 10, -8], knL: 40, anL: 4.8, hpR: [20.4, 254.5, 0], knR: 37.7, anR: -10, toR: 30 };
const CURTSY_STAND: Pose = pose(STAND, sym({ hp: [2, 90, 0], kn: 3 }), { pos: [0, 0.972, 0] });

const curtsyLunge: Motion = {
  id: 'curtsy-lunge',
  name: 'Deep curtsy lunge',
  view: 40,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, CURTSY_STAND, { hold: 0.3 }),
    // weight onto the left foot, right foot lifts
    key(0.75, CURTSY_STAND, sym({ sh: [30, 20, 0], el: 20 }), { pos: [0.06, 0.95, 0], rot: [0, 4, 2, 0], hpL: [8, 90, 0], knL: 10, hpR: [14, 290, 0], knR: 72, anR: 2, toR: 0 }),
    key(1.5, CURTSY_LOW, CURTSY_REACH),
    key(2.4, CURTSY_LOW, { hold: 0.3 }),
    key(3.4, CURTSY_LOW, CURTSY_REACH),
    key(4.0, CURTSY_STAND, sym({ sh: [30, 20, 0], el: 20 }), { pos: [0.06, 0.95, 0], rot: [0, 4, 2, 0], hpL: [8, 90, 0], knL: 10, hpR: [14, 290, 0], knR: 72, anR: 2, toR: 0 }),
    key(4.7, CURTSY_STAND),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 4.7, at: [0.106, 0.08, 0], flat: true },
    { limb: 'fR', from: 0, to: 0.5, at: [-0.1, 0.08, 0], flat: true },
    { limb: 'fR', from: 1.6, to: 3.3, at: [0.2, 0.022, -0.62], y: 'floor', on: 'toes' },
    { limb: 'fR', from: 4.3, to: 4.7, at: [-0.1, 0.08, 0], flat: true },
  ],
};

// ---------------------------------------------------------------- bridges and hamstring curls (lying on the back, head toward -z)

/** lying on the back, knees bent, feet flat hip-width, arms long on the floor, palms down */
export const BR_DOWN: Pose = pose(STAND, PALMS, sym({ hp: [45, 0, 0], kn: 100, an: -35, sh: [11, 142, 0], el: 4, pr: 80, hd: 0.1 }), {
  pos: [0, 0.115, 0],
  rot: [0, -90, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [6, 0, 0],
});
/** hips pressed up: one line from the shoulders over the hips to the knees, shins vertical */
export const BR_UP: Pose = pose(BR_DOWN, sym({ hp: [-4, 0, 0], kn: 88.6, an: -23, sh: [23, 162, 0] }), {
  pos: [0, 0.281, -0.015],
  rot: [0, -115.5, 0, 0],
  ch: [12.4, 0, 0],
  nk: [16, 0, 0],
});
const BR_FOOT: V3 = [0.092, 0.08, 0.597];
const BR_HAND: V3 = [0.25, 0.045, 0.085];
const bridgeHands = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: BR_HAND },
  { limb: 'hR', from, to, at: [-BR_HAND[0], BR_HAND[1], BR_HAND[2]] },
];

const gluteBridge: Motion = {
  id: 'glute-bridge',
  name: 'Glute bridge with top pause',
  view: 80,
  tilt: 10,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, BR_DOWN, { hold: 0.4 }),
    key(1.3, BR_UP),
    // squeeze and hold at the top
    key(1.6, BR_UP, { pos: [0, 0.285, -0.015], rot: [0, -116.5, 0, 0], hold: 1.6 }),
    key(4.6, BR_DOWN),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 4.6, at: BR_FOOT, flat: true },
    { limb: 'fR', from: 0, to: 4.6, at: [-BR_FOOT[0], BR_FOOT[1], BR_FOOT[2]], flat: true },
    ...bridgeHands(0, 4.6),
  ],
};

/** right leg long, thigh level with the left one, toes soft */
const SLB_LEG = { knR: 0, anR: -20 };
const singleLegBridge: Motion = {
  id: 'single-leg-bridge',
  name: 'Single-leg hip bridge',
  view: 70,
  tilt: 10,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, BR_DOWN, SLB_LEG, { hpR: [42, 0, 0], hold: 0.4 }),
    key(1.4, BR_UP, SLB_LEG, { hpR: [-2, 0, 0], rot: [0, -115.5, -2, 0] }),
    key(1.7, BR_UP, SLB_LEG, { hpR: [-2, 0, 0], rot: [0, -116, -2, 0], hold: 1.0 }),
    key(4.0, BR_DOWN, SLB_LEG, { hpR: [42, 0, 0] }),
  ],
  contacts: [{ limb: 'fL', from: 0, to: 4.0, at: BR_FOOT, flat: true }, ...bridgeHands(0, 4.0)],
};

/** hips held up while the heels slide out on a towel and curl back in (keys fitted so the heels stay on the floor) */
const curlKey = (y: number, z: number, salto: number, kn: number, nk: number): Pose =>
  pose(BR_UP, sym({ hp: [-2, 0, 0], kn, an: 20, sh: [20, 160, 0] }), { pos: [0, y, z], rot: [0, salto, 0, 0], ch: [8, 0, 0], nk: [nk, 0, 0] });
// the neck bends more as the hips rise, so the back of the head stays on the floor
const CURL_OUT = curlKey(0.169, 0.016, -99.6, 31.9, 3);
const CURL_A = curlKey(0.236, 0.002, -108.1, 59.5, 14);
const CURL_B = curlKey(0.273, -0.011, -113.0, 79.1, 21);
const CURL_IN = curlKey(0.29, -0.017, -115.3, 90.7, 25);
/** heel on the towel (0.014 thick) through the curl, at the key times */
const curlHeels = (side: number): [number, V3][] =>
  ([[0, 0.95], [0.3, 0.95], [0.75, 0.821], [1.3, 0.689], [1.8, 0.601], [2.15, 0.601], [2.8, 0.689], [3.6, 0.821], [4.4, 0.95]] as const).map(
    ([t, z]) => [t, [side * 0.092, 0.018, z]],
  );

const towelCurl: Motion = {
  id: 'towel-curl',
  name: 'Towel hamstring curl',
  view: 80,
  tilt: 10,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, CURL_OUT, { hold: 0.3 }),
    key(0.75, CURL_A),
    key(1.3, CURL_B),
    key(1.8, CURL_IN, { hold: 0.35 }),
    // slide back out slowly
    key(2.8, CURL_B),
    key(3.6, CURL_A),
    key(4.4, CURL_OUT),
  ],
  // a folded hand towel under each heel
  props: [
    { kind: 'towel', from: [0.092, 0.007, 0.52], to: [0.092, 0.007, 1.04] },
    { kind: 'towel', from: [-0.092, 0.007, 0.52], to: [-0.092, 0.007, 1.04] },
  ],
  contacts: [
    // shoulder blades and the back of the head stay on the floor
    { limb: 'trunk', from: 0, to: 4.4, y: 'floor' },
    // the heels slide in and out on the towels, toes up
    { limb: 'fL', from: 0, to: 4.4, on: 'heel', moves: curlHeels(1) },
    { limb: 'fR', from: 0, to: 4.4, on: 'heel', moves: curlHeels(-1) },
    ...bridgeHands(0, 4.4),
  ],
};

// ---------------------------------------------------------------- Nordic curls (kneeling, ankles anchored under a bar)

/** body straight from knees to head, tipped forward `th` degrees about the knees (shins on the floor, knee fronts at z = 0) */
const nordic = (th: number, ...parts: Pose[]): Pose =>
  pose(
    STAND,
    sym({ hp: [0, 0, 0], kn: 90.6 - th, an: -66, to: 0, sh: [40, 20, 60], el: 130, pr: 10, hd: 0.3 }),
    { pos: [0, 0.065 + 0.485 * Math.cos((th * Math.PI) / 180), 0.485 * Math.sin((th * Math.PI) / 180)], rot: [0, th, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [-6 + th * 0.1, 0, 0] },
    ...parts,
  );
const NORDIC_PROPS: Motion['props'] = [
  { kind: 'mat', z: 0.25, w: 0.7, d: 1.6, h: 0.01 },
  { kind: 'bar', h: 0.12, z: -0.43, w: 0.6 },
];
/** knees planted on the mat, ankles hooked under the bar */
const nordicAnkles = (to: number): Contact[] => [
  { limb: ['kL', 'kR'], from: 0, to, y: 'surface' },
  { limb: 'fL', from: 0, to, at: [0.092, 0.062, -0.415] },
  { limb: 'fR', from: 0, to, at: [-0.092, 0.062, -0.415] },
];

const nordicLean: Motion = {
  id: 'nordic-lean',
  name: 'Nordic lean hold',
  view: 82,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: NORDIC_PROPS,
  keys: [key(0, nordic(0), { hold: 0.4 }), key(1.6, nordic(24)), key(2.2, nordic(26), { hold: 2.2 }), key(5.8, nordic(0))],
  contacts: nordicAnkles(5.8),
};

const nordicNegative: Motion = {
  id: 'nordic-negative',
  name: 'Nordic negative',
  view: 82,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: NORDIC_PROPS,
  keys: [
    key(0, nordic(0), { hold: 0.4 }),
    // fight the fall all the way down: hips stay open
    key(1.6, nordic(22)),
    key(3.1, nordic(45)),
    key(3.9, nordic(56), sym({ sh: [110, 10, 20], el: 20, pr: 60, wr: [20, 0], hd: 0.1 })),
    // the hands catch the floor and lower the chest like a push-up
    key(4.6, nordic(64), sym({ sh: [54, 10, 20], el: 66, pr: 80, wr: [60, 0], hd: 0 })),
    key(5.2, nordic(72), sym({ sh: [44, 10, 20], el: 105, pr: 80, wr: [60, 0], hd: 0 }), { hold: 0.25 }),
    // push the floor away, then the hamstrings take back over
    key(6.1, nordic(58), sym({ sh: [76, 10, 20], el: 10, pr: 80, wr: [60, 0], hd: 0 })),
    key(7.1, nordic(30)),
    key(7.9, nordic(0)),
  ],
  contacts: [...nordicAnkles(7.9), { limb: 'hL', from: 4.6, to: 5.98, at: [0.22, 0, 0.98], y: 'surface' }, { limb: 'hR', from: 4.6, to: 5.98, at: [-0.22, 0, 0.98], y: 'surface' }],
};

/** band-assisted Nordic negative: a band from a rack behind loops round the waist and takes some of the weight, so the descent is slower and longer */
const bandNordicNegative: Motion = {
  id: 'band-nordic-negative',
  name: 'Band-assisted Nordic negative',
  view: 70,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [...(NORDIC_PROPS ?? []), { kind: 'bar', h: 1.3, z: -1.2, w: 0.6 }, { kind: 'band', from: [0, 1.3, -1.2], to: 'hips', loop: true }],
  keys: [
    key(0, nordic(0), { hold: 0.5 }),
    // a slow, even lowering in one line from knees to head, the band stretching behind
    key(1.9, nordic(20)),
    key(3.7, nordic(42)),
    key(4.9, nordic(56), sym({ sh: [110, 10, 20], el: 20, pr: 60, wr: [20, 0], hd: 0.1 })),
    // the hands meet the floor softly and the chest lowers like a push-up
    key(5.7, nordic(64), sym({ sh: [54, 10, 20], el: 66, pr: 80, wr: [60, 0], hd: 0 })),
    key(6.3, nordic(72), sym({ sh: [44, 10, 20], el: 105, pr: 80, wr: [60, 0], hd: 0 }), { hold: 0.3 }),
    // a push from the floor, then the hamstrings and the band bring the body back up
    key(7.3, nordic(58), sym({ sh: [76, 10, 20], el: 10, pr: 80, wr: [60, 0], hd: 0 })),
    key(8.3, nordic(30)),
    key(9.1, nordic(0)),
  ],
  contacts: [
    ...nordicAnkles(9.1),
    { limb: 'hL', from: 5.7, to: 7.18, at: [0.22, 0, 0.98], y: 'surface' },
    { limb: 'hR', from: 5.7, to: 7.18, at: [-0.22, 0, 0.98], y: 'surface' },
  ],
};

const nordicCurl: Motion = {
  id: 'nordic-curl',
  name: 'Nordic curl',
  view: 82,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: NORDIC_PROPS,
  keys: [
    key(0, nordic(0), { hold: 0.4 }),
    key(1.5, nordic(24)),
    key(2.9, nordic(48)),
    key(3.9, nordic(62), { hold: 0.25 }),
    // curl back up on the hamstrings alone
    key(5.3, nordic(40)),
    key(6.5, nordic(14)),
    key(7.2, nordic(0)),
  ],
  contacts: nordicAnkles(7.2),
};

// ---------------------------------------------------------------- pistol (left leg)

const PISTOL_FOOT: V3 = [0.09, 0.08, 0.02];
/** balanced on the left leg, free leg lifted forward, arms reaching forward */
const PISTOL_TOP: Pose = pose(STAND, sym({ sh: [80, 8, 0], el: 6, hd: 0.25 }), {
  pos: [0.078, 0.962, 0.0],
  rot: [0, 3, 2, 0],
  sp: [2, 0, 0],
  nk: [6, 0, 0],
  hpL: [-3, 90, -6],
  knL: 3,
  hpR: [46, 0, -4],
  knR: 12,
  anR: 6,
});
const PISTOL_MID: Pose = pose(PISTOL_TOP, sym({ sh: [88, 8, 0], el: 5 }), {
  pos: [0.074, 0.64, -0.08],
  rot: [0, 12, 2, 0],
  sp: [8, 0, 0],
  ch: [6, 0, 0],
  nk: [-8, 0, 0],
  hpL: [72, 12, -10],
  knL: 95,
  anL: 22,
  hpR: [84, 0, -3],
  knR: 6,
  anR: 8,
});
/** hamstring on the calf, heel down, knee far over the toes, free leg straight and level */
const PISTOL_LOW: Pose = pose(PISTOL_TOP, sym({ sh: [96, 6, 0], el: 4 }), {
  pos: [0.07, 0.31, -0.11],
  rot: [0, 22, 2, 0],
  sp: [18, 0, 0],
  ch: [12, 0, 0],
  nk: [-22, 0, 0],
  hpL: [128, 14, -12],
  knL: 150,
  anL: 38,
  hpR: [110, 0, -2],
  knR: 3,
  anR: 8,
});

const pistol: Motion = {
  id: 'pistol',
  name: 'Pistol squat',
  view: 62,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, PISTOL_TOP, { hold: 0.4 }),
    key(1.45, PISTOL_MID),
    key(2.5, PISTOL_LOW, { hold: 0.3 }),
    // drive up: chest stays over the foot while the hips rise
    key(3.55, PISTOL_MID, { rot: [0, 15, 2, 0], sp: [10, 0, 0] }),
    key(4.6, PISTOL_TOP),
  ],
  contacts: [{ limb: 'fL', from: 0, to: 4.6, at: PISTOL_FOOT, flat: true, turn: 6 }],
};

// box pistol: sit back to a box on one leg, touch lightly, stand
const BOXP_LOW: Pose = pose(PISTOL_TOP, sym({ sh: [100, 6, 0], el: 4 }), {
  pos: [0.075, 0.52, -0.15],
  rot: [0, 34, 2, 0],
  sp: [8, 0, 0],
  ch: [6, 0, 0],
  nk: [-16, 0, 0],
  hpL: [118, 6, -8],
  knL: 115.7,
  anL: 31,
  hpR: [100, 0, -3],
  knR: 4,
  anR: 8,
});
const boxPistol: Motion = {
  id: 'box-pistol',
  name: 'Box pistol',
  view: 62,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [{ kind: 'box', z: -0.3, h: 0.38, w: 0.42, d: 0.36 }],
  keys: [
    key(0, PISTOL_TOP, { hold: 0.4 }),
    key(1.3, PISTOL_MID, { pos: [0.074, 0.68, -0.09], rot: [0, 20, 2, 0], hpL: [70, 10, -8], knL: 84 }),
    key(2.2, BOXP_LOW, { hold: 0.3 }),
    key(3.3, PISTOL_MID, { pos: [0.074, 0.68, -0.09], rot: [0, 22, 2, 0], hpL: [70, 10, -8], knL: 84 }),
    key(4.3, PISTOL_TOP),
  ],
  contacts: [{ limb: 'fL', from: 0, to: 4.3, at: PISTOL_FOOT, flat: true, turn: 6 }],
};

// eccentric pistol: a slow single-leg descent, then the right foot comes down and both legs stand up
const ECC_FOOT_R: V3 = [-0.11, 0.08, 0.02];
const eccentricPistol: Motion = {
  id: 'eccentric-pistol',
  name: 'Eccentric pistol',
  view: 62,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, PISTOL_TOP, { hold: 0.4 }),
    key(2.0, PISTOL_MID),
    key(3.6, PISTOL_LOW, { hold: 0.2 }),
    // the free knee bends and the right foot comes back under the body
    key(4.1, PISTOL_LOW, { pos: [0.06, 0.35, -0.1], hpR: [140, 10, -8], knR: 60, anR: 10 }),
    key(4.3, PISTOL_LOW, { pos: [0.02, 0.405, -0.1], rot: [0, 20, 1, 0], hpR: [128, 8, -6], knR: 116, anR: 18 }),
    // the free heel reaches the floor: a two-footed deep squat
    key(4.45, NARROW_LOW, { pos: [-0.01, 0.4, -0.1], rot: [0, 20, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], hpL: [118, 8, -6], hpR: [118, 8, -6], knL: 142, knR: 142, anL: 36, anR: 36 }),
    key(5.4, NARROW_LOW),
    key(6.3, NARROW_TOP, { pos: [-0.01, 0.968, 0] }),
    // weight shifts onto the left foot and the right leg lifts forward
    key(7.2, PISTOL_TOP),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 7.2, at: PISTOL_FOOT, flat: true, turn: 6 },
    { limb: 'fR', from: 4.5, to: 6.55, at: ECC_FOOT_R, flat: true },
  ],
};

// assisted pistol: hands on a rail in front take a little of the load
const RAIL: V3 = [0.2, 1.0, 0.36];
const assistedPistol: Motion = {
  id: 'assisted-pistol',
  name: 'Assisted pistol',
  view: 62,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [{ kind: 'bar', h: 1.0, z: 0.36, w: 0.7 }],
  keys: [
    key(0, PISTOL_TOP, GRIP, sym({ sh: [42, 12, 0], el: 30 }), { hold: 0.4 }),
    key(1.45, PISTOL_MID, GRIP, sym({ sh: [70, 12, 0], el: 12 })),
    key(2.5, PISTOL_LOW, GRIP, sym({ sh: [96, 12, 0], el: 6 }), { rot: [0, 18, 2, 0], hold: 0.3 }),
    key(3.55, PISTOL_MID, GRIP, sym({ sh: [70, 12, 0], el: 14 }), { rot: [0, 15, 2, 0], sp: [10, 0, 0] }),
    key(4.6, PISTOL_TOP, GRIP, sym({ sh: [42, 12, 0], el: 30 })),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 4.6, at: PISTOL_FOOT, flat: true, turn: 6 },
    { limb: 'hL', from: 0, to: 4.6, at: [RAIL[0] + 0.07, RAIL[1], RAIL[2]] },
    { limb: 'hR', from: 0, to: 4.6, at: [-RAIL[0] + 0.07, RAIL[1], RAIL[2]] },
  ],
};

// dragon squat: a single-leg squat on the left with the right leg threaded behind it and reaching out to the left
const DRAGON_TOP: Pose = pose(PISTOL_TOP, { hpR: [22, 262, 0], knR: 52, anR: -24, rot: [0, 4, 2, 0] });
const DRAGON_MID: Pose = pose(PISTOL_MID, { pos: [0.075, 0.6, -0.08], rot: [0, 14, 2, 0], hpR: [70.4, 292.3, 0], knR: 88.8, anR: -30 });
const DRAGON_LOW: Pose = pose(PISTOL_LOW, {
  pos: [0.07, 0.33, -0.1],
  rot: [0, 20, 2, 0],
  sp: [14, 0, 0],
  ch: [10, 0, 0],
  nk: [-20, 0, 0],
  hpR: [72.8, 274.8, 0],
  knR: 43.5,
  anR: -30,
});
const dragonKeys = (down: number, up: number, low: Pose = DRAGON_LOW, ...extra: Pose[]) => [
  key(0, DRAGON_TOP, ...extra, { hold: 0.4 }),
  key(0.45 * down, DRAGON_MID, ...extra),
  key(down, low, ...extra, { hold: 0.3 }),
  key(down + 0.5 * up, DRAGON_MID, ...extra, { rot: [0, 16, 2, 0] }),
  key(down + up, DRAGON_TOP, ...extra),
];
const DRAGON_FOOT = [{ limb: 'fL' as const, from: 0, to: 99, at: PISTOL_FOOT, flat: true, turn: 6 }];
const dragonFoot = (to: number): Contact[] => [{ ...DRAGON_FOOT[0], to }];

const dragonSquat: Motion = {
  id: 'dragon-squat',
  name: 'Dragon squat',
  view: 30,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: dragonKeys(2.6, 2.2),
  contacts: dragonFoot(4.8),
};

const assistedDragonSquat: Motion = {
  id: 'assisted-dragon-squat',
  name: 'Supported dragon squat',
  view: 30,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [{ kind: 'bar', h: 1.0, z: 0.36, w: 0.7 }],
  keys: [
    key(0, DRAGON_TOP, GRIP, sym({ sh: [42, 12, 0], el: 30 }), { hold: 0.4 }),
    key(1.2, DRAGON_MID, GRIP, sym({ sh: [70, 12, 0], el: 12 })),
    key(2.6, DRAGON_LOW, GRIP, sym({ sh: [96, 12, 0], el: 6 }), { rot: [0, 16, 2, 0], hold: 0.3 }),
    key(3.7, DRAGON_MID, GRIP, sym({ sh: [70, 12, 0], el: 14 })),
    key(4.8, DRAGON_TOP, GRIP, sym({ sh: [42, 12, 0], el: 30 })),
  ],
  contacts: [
    ...dragonFoot(4.8),
    { limb: 'hL', from: 0, to: 4.8, at: [RAIL[0] + 0.07, RAIL[1], RAIL[2]] },
    { limb: 'hR', from: 0, to: 4.8, at: [-RAIL[0] + 0.07, RAIL[1], RAIL[2]] },
  ],
};

// dragon squat negative: four slow seconds down with no hands, then the right hand takes light support from a box to stand up
const DRAGON_BOX: V3 = [-0.47, 0, 0.28];
const DN_HAND: V3 = [-0.38, 0.48, 0.22];
const dragonNegative: Motion = {
  id: 'dragon-squat-negative',
  name: 'Dragon squat negative',
  view: 24,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [{ kind: 'box', x: DRAGON_BOX[0], z: DRAGON_BOX[2], w: 0.36, d: 0.36, h: 0.45 }],
  keys: [
    key(0, DRAGON_TOP, { hold: 0.4 }),
    key(2.0, DRAGON_MID),
    key(4.0, DRAGON_LOW, { hold: 0.3 }),
    // the hand comes over the box and rests on it
    key(4.9, DRAGON_LOW, { shR: [62, 95, -39], elR: 110, prR: 1, wrR: [-6, -8], hdR: 0.1 }),
    key(5.3, DRAGON_LOW, { shR: [53, 98, -17], elR: 95, prR: -1, wrR: [21, 23], hdR: 0.1, hold: 0.1 }),
    key(6.6, DRAGON_MID, { rot: [0, 18, 0, 0], sp: [12, -4, 0], shR: [50, 75, 8], elR: 61, prR: 6, wrR: [20, 26], hdR: 0.1 }),
    key(7.6, DRAGON_TOP),
  ],
  contacts: [...dragonFoot(7.6), { limb: 'hR', from: 5.3, to: 6.25, at: DN_HAND, y: 'surface', flat: true }],
};

// fingertip dragon squat: only the right fingertips rest on a wall beside the figure, down and up, the free leg never touching down
const FT_WALL = -0.56;
/** upper arm out to the side toward the wall, `sh` up from hanging, elbow and wrist easing the fingertips onto it */
const FT_ARM = (sh: number, el: number, wr: number): Pose => ({ shR: [sh, 76, -20], elR: el, prR: 70, wrR: [wr, 0], hdR: 0.15 });
const fingertipDragon: Motion = {
  id: 'fingertip-dragon-squat',
  name: 'Fingertip dragon squat',
  view: 24,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [{ kind: 'wall', x: FT_WALL }],
  keys: [
    key(0, DRAGON_TOP, FT_ARM(46, 14, 30), { hold: 0.4 }),
    key(1.2, DRAGON_MID, FT_ARM(72, 40, 30)),
    key(2.6, DRAGON_LOW, FT_ARM(96, 40, 30), { hold: 0.3 }),
    key(3.8, DRAGON_MID, FT_ARM(72, 40, 30), { rot: [0, 16, 2, 0] }),
    key(5.0, DRAGON_TOP, FT_ARM(46, 14, 30)),
  ],
  contacts: [...dragonFoot(5.0), { limb: 'hR', from: 0, to: 5.0, at: [FT_WALL + 0.008, 0.95, 0.12], on: 'fingers' }],
};

// cossack squat: wide stance, sink onto one leg while the other stays long with its toes up, pass through the middle, other side
const COS_FOOT = 0.55;
const COS_MID: Pose = pose(STAND, sym({ hp: [60, 55, -25], kn: 74, an: 14, ev: 0, sh: [90, 10, 0], el: 10, hd: 0.25 }), { pos: [0, 0.62, -0.06], rot: [0, 18, 0, 0], sp: [4, 0, 0], nk: [-10, 0, 0] });
const COS_LEFT: Pose = pose(STAND, sym({ sh: [104, 10, 0], el: 10, hd: 0.25 }), {
  pos: [0.325, 0.43, -0.09],
  rot: [0, 22, 0, 0],
  sp: [8, 0, 0],
  ch: [4, 0, 0],
  nk: [-16, 0, 0],
  hpL: [100, 35, -25],
  knL: 135,
  anL: 41,
  // the bent leg's knee pushes out over the little toe; the long leg rests on its heel, toes up, sole turned in
  evL: 6,
  hpR: [72, 80, -70],
  knR: 2,
  anR: 10,
  evR: 16,
});
const COS_RIGHT: Pose = pose(COS_LEFT, mirror(COS_LEFT));
/** the foot of the leg going long lifts a centimetre while it rolls between flat and heel-down, so the heel never digs into the floor */
const cosFoot = (side: number, out: number, back: number): [number, V3][] => {
  const at = (y: number): V3 => [side * COS_FOOT, y, 0];
  return [
    [0, at(0.074)],
    [out, at(0.074)],
    [out + 0.8, at(0.085)],
    [out + 1.4, at(0.074)],
    [back, at(0.074)],
    [back + 0.6, at(0.085)],
    [back + 1.4, at(0.074)],
    [6.8, at(0.074)],
  ];
};

const cossackSquat: Motion = {
  id: 'cossack-squat',
  name: 'Cossack squat',
  view: 18,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, COS_MID, { hold: 0.2 }),
    key(1.6, COS_LEFT, { hold: 0.4 }),
    key(3.4, COS_MID, { hold: 0.2 }),
    key(5.0, COS_RIGHT, { hold: 0.4 }),
    key(6.8, COS_MID),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 6.8, moves: cosFoot(1, 3.6, 5.4) },
    { limb: 'fR', from: 0, to: 6.8, moves: cosFoot(-1, 0.2, 2.0) },
  ],
};

// ---------------------------------------------------------------- hinges

/** single-leg hip hinge on the left leg: the free leg and the torso tip as one long line, arms hang under the shoulders */
const SLDL_TOP: Pose = pose(PISTOL_TOP, sym({ sh: [8, 12, 0], el: 10, hd: 0.2 }), { rot: [0, 2, 2, 0], hpL: [2, 90, -6], knL: 6, hpR: [-4, 0, 0], knR: 62, anR: -22 });
const SLDL_LOW: Pose = pose(PISTOL_TOP, sym({ sh: [80, 10, 0], el: 6, hd: 0.2 }), {
  pos: [0.075, 0.911, -0.06],
  rot: [0, 78, 2, 0],
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [-14, 0, 0],
  hpL: [96.6, 6, -6],
  knL: 18,
  anL: 0,
  hpR: [-2, 0, 0],
  knR: 4,
  anR: 2,
});
const singleLegDeadlift: Motion = {
  id: 'single-leg-deadlift',
  name: 'Single-leg hip hinge',
  view: 84,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, SLDL_TOP, { hold: 0.4 }),
    key(1.0, SLDL_TOP, { pos: [0.077, 0.95, -0.03], rot: [0, 34, 2, 0], hpL: [40, 20, -6], knL: 12, hpR: [-4, 0, 0], knR: 34, anR: -8, shL: [36, 10, 0], shR: [36, 10, 0] }),
    key(1.9, SLDL_LOW, { hold: 0.4 }),
    key(3.1, SLDL_TOP, { pos: [0.077, 0.95, -0.03], rot: [0, 34, 2, 0], hpL: [40, 20, -6], knL: 12, hpR: [-4, 0, 0], knR: 34, anR: -8, shL: [36, 10, 0], shR: [36, 10, 0] }),
    key(3.9, SLDL_TOP),
  ],
  contacts: [{ limb: 'fL', from: 0, to: 3.9, at: PISTOL_FOOT, flat: true, turn: 6 }],
};

/** hands behind the head, elbows wide */
const GM_ARMS = sym({ sh: [150, 75, 60], el: 135, hd: 0.3 });
const GM_TOP: Pose = pose(STAND, GM_ARMS, sym({ hp: [2, 0, 0], kn: 3 }), { pos: [0, 0.972, 0] });
const GM_LOW: Pose = pose(STAND, GM_ARMS, sym({ hp: [96.2, 0, 0], kn: 14, an: -6 }), { pos: [0, 0.909, -0.14], rot: [0, 76, 0, 0], sp: [-2, 0, 0], ch: [-2, 0, 0], nk: [-20, 0, 0] });
const goodMorning: Motion = {
  id: 'good-morning',
  name: 'Bodyweight good morning',
  view: 84,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  keys: [
    key(0, GM_TOP, { hold: 0.4 }),
    key(0.9, GM_TOP, { pos: [0, 0.95, -0.07], rot: [0, 36, 0, 0], hpL: [44, 0, 0], hpR: [44, 0, 0], knL: 8, knR: 8 }),
    key(1.8, GM_LOW, { hold: 0.4 }),
    key(2.9, GM_TOP, { pos: [0, 0.95, -0.07], rot: [0, 36, 0, 0], hpL: [44, 0, 0], hpR: [44, 0, 0], knL: 8, knR: 8 }),
    key(3.7, GM_TOP),
  ],
  contacts: feet(0.092, 0, 0, 3.7),
};

// ---------------------------------------------------------------- calves and ankles

/** single-leg calf raise with the ball of the left foot on a step edge, heel hanging; right foot hooked behind, one hand on the wall */
const CALF_BALL: V3 = [0.09, 0.172, 0.04];
const CALF_BASE: Pose = pose(STAND, { pos: [0.075, 1.045, -0.02], rot: [0, 2, 2, 0], hpL: [-2, 90, -4], knL: 3, anL: 32, hpR: [8, 0, 0], knR: 72, anR: -20, shR: [62, 10, 0], elR: 40, prR: 60, hdR: 0.2, shL: [6, 14, 0], elL: 14 });
const CALF_UP: Pose = pose(CALF_BASE, { pos: [0.077, 1.2, 0.01], rot: [0, 0, 2, 0], anL: -36, shR: [70, 10, 0], elR: 48 });
const calfRaiseStep: Motion = {
  id: 'calf-raise-step',
  name: 'Single-leg calf raise on a step',
  view: 84,
  tilt: 6,
  // from the hips down: the heel sinks below the edge, then rises high
  frame: { min: [-0.3, 0, -0.4], max: [0.3, 1.2, 0.45] },
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [
    { kind: 'box', z: 0.15, h: 0.15, w: 0.5, d: 0.3 },
    { kind: 'wall', z: 0.45 },
  ],
  keys: [key(0, CALF_BASE, { hold: 0.5 }), key(1.4, CALF_UP, { hold: 0.6 }), key(3.2, CALF_BASE)],
  contacts: [
    { limb: 'fL', from: 0, to: 3.2, at: CALF_BALL, on: 'toes' },
    // palm flat on the wall, fingers up
    { limb: 'hR', from: 0, to: 3.2, at: [-0.16, 1.38, 0.42], flat: true, face: [0, 0, -1] },
  ],
};

/** wall sit: back on the wall, thighs level; both heels rise and lower */
const WS_BALL: V3 = [0.152, 0.022, 0.497];
const WS_DOWN: Pose = pose(STAND, sym({ hp: [90, 6, -6], kn: 90, an: 0, sh: [8, 24, 0], el: 12, hd: 0.2 }), { pos: [0, 0.55, -0.07] });
const WS_UP: Pose = pose(WS_DOWN, sym({ an: -44, kn: 84, hp: [90, 6, -6] }), { pos: [0, 0.655, -0.07] });
const wallSitCalfRaise: Motion = {
  id: 'wall-sit-calf-raise',
  name: 'Wall-sit calf raise',
  view: 80,
  tilt: 4,
  // close enough to see the heels lift
  frame: { min: [-0.3, 0, -0.2], max: [0.3, 1.0, 0.7] },
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  props: [{ kind: 'wall', z: -0.2 }],
  keys: [key(0, WS_DOWN, { hold: 0.4 }), key(1.1, WS_UP, { hold: 0.6 }), key(2.6, WS_DOWN)],
  contacts: [
    { limb: 'fL', from: 0, to: 2.6, at: WS_BALL, y: 'floor', on: 'toes' },
    { limb: 'fR', from: 0, to: 2.6, at: [-WS_BALL[0], WS_BALL[1], WS_BALL[2]], y: 'floor', on: 'toes' },
  ],
};

/** knee-to-wall ankle rock: front toes a hand from the wall, the knee drives forward over the toes with the heel down */
const AR_BACK: Pose = pose(STAND, sym({ sh: [70, 20, 0], el: 80, pr: 60, hd: 0.1 }), { pos: [0, 0.808, 0], rot: [0, 8, 0, 0], hpL: [58, 0, 0], knL: 67.1, anL: 17.1, hpR: [7.2, 180, 0], knR: 49.6, anR: 24.8, toR: 40 });
const AR_FWD: Pose = pose(AR_BACK, sym({ sh: [62, 20, 0], el: 96 }), { pos: [0, 0.732, 0.1], rot: [0, 8, 0, 0], hpL: [61.3, 0, 0], knL: 88.2, anL: 34.9, hpR: [19, 180, 0], knR: 44.3, anR: 31.3 });
const ankleRock: Motion = {
  id: 'ankle-rock',
  name: 'Knee-to-wall ankle rock',
  view: 80,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  props: [{ kind: 'wall', z: 0.48 }],
  keys: [key(0, AR_BACK, { hold: 0.3 }), key(1.3, AR_FWD, { hold: 0.5 }), key(2.8, AR_BACK)],
  contacts: [
    ...SS_FEET(0, 2.8, [0.092, 0.08, 0.2], [-0.092, 0.022, -0.42]),
    { limb: 'hL', from: 0, to: 2.8, at: [0.2, 1.22, 0.45], flat: true, face: [0, 0, -1] },
    { limb: 'hR', from: 0, to: 2.8, at: [-0.2, 1.22, 0.45], flat: true, face: [0, 0, -1] },
  ],
};

/** wall calf stretch: hands on the wall, left leg long behind with the heel pressed down, front knee bent */
const WCS_BASE: Pose = pose(STAND, sym({ sh: [84, 14, 0], el: 30, pr: 60, hd: 0.1 }), { pos: [0, 0.895, 0], rot: [0, 16, 0, 0], sp: [2, 0, 0], nk: [-12, 0, 0], hpL: [9.6, 180, 0], knL: 0, anL: 25.6, hpR: [50.8, 0, 0], knR: 25.1, anR: -9.7 });
const WCS_DEEP: Pose = pose(WCS_BASE, sym({ el: 44 }), { pos: [0, 0.864, 0.06], rot: [0, 18, 0, 0], hpL: [12, 180, 0], anL: 30, hpR: [60.4, 0, 0], knR: 46.9, anR: 4.5 });
const WCS_SINK: Pose = pose(WCS_DEEP, sym({ el: 50 }), { pos: [0, 0.852, 0.08], rot: [0, 19, 0, 0], hpL: [12.5, 180, 0], anL: 31.5, hpR: [63, 0, 0], knR: 52.3, anR: 8.4 });
const wallCalfStretch: Motion = {
  id: 'wall-calf-stretch',
  name: 'Wall calf stretch',
  view: 84,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [{ kind: 'wall', z: 0.72 }],
  keys: [key(0, WCS_BASE, { hold: 0.6 }), key(2.2, WCS_DEEP, { hold: 1.4 }), key(4.6, WCS_SINK, { hold: 0.6 }), key(6.4, WCS_BASE)],
  contacts: [
    { limb: 'fL', from: 0, to: 6.4, at: [0.092, 0.08, -0.38], flat: true, turn: 0 },
    { limb: 'fR', from: 0, to: 6.4, at: [-0.092, 0.08, 0.3], flat: true },
    { limb: 'hL', from: 0, to: 6.4, at: [0.22, 1.3, 0.69], flat: true, face: [0, 0, -1] },
    { limb: 'hR', from: 0, to: 6.4, at: [-0.22, 1.3, 0.69], flat: true, face: [0, 0, -1] },
  ],
};

// ---------------------------------------------------------------- kneeling hip flexor and quad stretches (right knee down)

const HF_FOOT: V3 = [0.092, 0.08, 0.5];
const HF_SHIN: V3 = [-0.092, 0.062, -0.509];
/** the right knee down on the mat, under the hip */
const HF_KNEE: Contact = { limb: 'kR', from: 0, to: 0, at: [-0.092, 0, -0.094], y: 'surface' };
/** pelvis tipped back `tuck` degrees, the back thigh leaning `a` degrees forward over its planted knee: hips glide forward and sink */
const hfHips = (a: number, tuck: number): Pose => {
  const r = (a * Math.PI) / 180;
  return { pos: [0, 0.12 + 0.43 * Math.cos(r), -0.094 + 0.43 * Math.sin(r)], rot: [0, -tuck, 0, 0], hpR: [-a - tuck, 0, 0], knR: 90 - a, anR: -60 };
};
/** half-kneeling, hips square and stacked over the back knee, both hands on the hips */
const HF_ARMS: Pose = sym({ sh: [43.4, 80, 93.3], el: 93.5, pr: 0, hd: 0.4 });
const HF_BACK: Pose = pose(STAND, HF_ARMS, hfHips(3, 2), { sp: [0, 0, 0], ch: [-2, 0, 0], nk: [0, 0, 0], hpL: [74, 0, 0], knL: 70, anL: 0 });
/** tailbone tucked, the hips a hand further forward: the front of the back hip opens, chest tall */
const HF_FWD: Pose = pose(HF_BACK, hfHips(30, 6), { sp: [2, 0, 0], ch: [-3, 0, 0], hpL: [92, 0, 0], knL: 100, anL: 12 });
const HF_PROPS: Motion['props'] = [{ kind: 'mat', z: 0, w: 0.7, d: 1.4, h: 0.01 }];

const hipFlexorStretch: Motion = {
  id: 'hip-flexor-stretch',
  name: 'Half-kneeling hip flexor stretch',
  view: 80,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: HF_PROPS,
  keys: [
    key(0, HF_BACK, { hold: 0.4 }),
    // the tailbone tucks under first
    key(1.1, HF_BACK, hfHips(4, 9), { sp: [5, 0, 0], hold: 0.2 }),
    // hips glide forward on the breath out, chest tall
    key(3.1, HF_FWD, { hold: 1.0 }),
    key(4.8, HF_FWD, hfHips(33, 6), { hold: 0.5 }),
    key(6.8, HF_BACK),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 6.8, at: HF_FOOT, y: 'surface', flat: true },
    { ...HF_KNEE, to: 6.8 },
    { limb: 'fR', from: 0, to: 6.8, at: HF_SHIN },
  ],
};

/** still in the low lunge, the right hand reaches back and draws the right heel toward the glute */
const QUAD_HOLD: Pose = pose(HF_FWD, hfHips(26, 2), {
  sp: [0, 0, -12],
  ch: [0, 0, -10],
  knR: 138,
  anR: -30,
  shR: [-37.9, 0, 0],
  elR: 43.1,
  prR: 20,
  hdR: 0.8,
});
const QUAD_REACH: Pose = pose(HF_FWD, hfHips(27, 3), { shR: [-26, 10, 0], elR: 30, prR: 20, hdR: 0.3, sp: [0, 0, -8], ch: [0, 0, -6], knR: 88, anR: -72 });
const QUAD_FOOT: V3 = [-0.092, 0.455, -0.217];
const kneelingQuadStretch: Motion = {
  id: 'kneeling-quad-stretch',
  name: 'Kneeling quad and hip flexor stretch',
  view: 84,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  props: HF_PROPS,
  keys: [
    key(0, HF_BACK, { hold: 0.4 }),
    // tuck and shift forward into the low lunge: the hip opens first
    key(1.9, HF_FWD, { hold: 0.9 }),
    // reach back, catch the foot and draw it in
    key(3.7, QUAD_REACH),
    key(4.5, QUAD_HOLD, { hold: 1.0 }),
    key(6.7, QUAD_HOLD, hfHips(29, 2), { knR: 138, anR: -30, hold: 0.5 }),
    key(7.9, QUAD_REACH),
    key(9.2, HF_BACK),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 9.2, at: HF_FOOT, y: 'surface', flat: true },
    // the knee stays planted while the hand draws the heel in
    { ...HF_KNEE, to: 9.2 },
    { limb: 'fR', from: 0, to: 3.4, at: HF_SHIN },
    { limb: 'fR', from: 4.5, to: 7.5, at: QUAD_FOOT },
    { limb: 'hR', from: 4.5, to: 7.5, at: [-0.112, 0.485, -0.217] },
    { limb: 'fR', from: 8.5, to: 9.2, at: HF_SHIN },
  ],
};

// ---------------------------------------------------------------- jump rope (no rope drawn): light bounces on the balls of the feet

const ROPE_HOP = 0.36;
const ROPE_ARMS = (a: number): Pose => {
  const r = (a * Math.PI) / 180;
  // elbows by the ribs, hands out beside the hips, the wrists turning small circles
  return sym({ sh: [24 + 4 * Math.sin(r), 86, -28 + 8 * Math.cos(r)], el: 42, pr: 60, wr: [10 + 26 * Math.cos(r), 18 * Math.sin(r)], hd: 0.9 });
};
const ROPE_LAND: Pose = pose(STAND, sym({ hp: [8, 0, 0], kn: 10, an: -18, to: 26 }), { pos: [0, 1.03, 0.02], rot: [0, 2, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] });
const ROPE_LOW: Pose = pose(ROPE_LAND, sym({ hp: [14, 0, 0], kn: 18, an: -6, to: 22 }), { pos: [0, 0.995, 0.012], rot: [0, 3, 0, 0] });
const ROPE_OFF: Pose = pose(ROPE_LAND, sym({ hp: [3, 0, 0], kn: 3, an: -30, to: 30 }), { pos: [0, 1.045, 0.035], rot: [0, 1, 0, 0] });
const ROPE_BALL: V3 = [0.11, 0.022, 0.148];
const ropeKeys = (n: number) => {
  const keys = [];
  for (let i = 0; i < n; i++) {
    const t = i * ROPE_HOP;
    keys.push(key(t, ROPE_LAND, ROPE_ARMS(0), i === 0 ? {} : { land: true }), key(t + 0.07, ROPE_LOW, ROPE_ARMS(90)), key(t + 0.14, ROPE_OFF, ROPE_ARMS(180), { air: 0.035 }), key(t + 0.25, ROPE_OFF, ROPE_ARMS(270), sym({ an: -34 })));
  }
  keys.push(key(n * ROPE_HOP, ROPE_LAND, ROPE_ARMS(0), { land: true }));
  return keys;
};
const ropeToes = (from: number, to: number): Contact[] => [
  { limb: 'fL', from, to, at: ROPE_BALL, y: 'floor', on: 'toes' },
  { limb: 'fR', from, to, at: [-ROPE_BALL[0], ROPE_BALL[1], ROPE_BALL[2]], y: 'floor', on: 'toes' },
];
const jumpRope: Motion = {
  id: 'jump-rope',
  name: 'Jump rope',
  view: 38,
  tilt: 4,
  loop: 'cycle',
  speed: 0.5,
  still: 2,
  keys: ropeKeys(4),
  contacts: [0, 1, 2, 3].flatMap((i) => ropeToes(i * ROPE_HOP + 0.02, i * ROPE_HOP + 0.06)).concat(ropeToes(4 * ROPE_HOP + 0.01, 4 * ROPE_HOP + 0.02)),
};

// ---------------------------------------------------------------- pigeon and lizard (left leg in front)

/** pigeon: left shin across in front, right leg long behind on the top of the foot, hips square and low */
const PG_TALL: Pose = pose(STAND, PALMS, {
  pos: [0.03, 0.16, 0],
  rot: [0, 22, 8, 0],
  sp: [-6, 0, 0],
  ch: [-6, 0, 0],
  nk: [-4, 0, 0],
  hpL: [109.4, 9.5, -92.5],
  knL: 131.4,
  anL: 0,
  hpR: [63.6, 180, 0],
  knR: 0,
  anR: -61.7,
  shL: [24.6, 14, 0],
  elL: 4,
  prL: 88,
  wrL: [70, 0],
  shR: [8, 14, 0],
  elR: 14,
  prR: 0,
  wrR: [0, 0],
  hdR: 0.1,
});
/** folding forward over the front shin, hands walked out in front */
const PG_FOLD: Pose = pose(PG_TALL, PALMS, sym({ pr: 88, wr: [70, 0], hd: 0 }), {
  pos: [0.03, 0.16, 0.02],
  rot: [0, 42, 8, 0],
  sp: [18, 0, 0],
  ch: [12, 0, 0],
  nk: [-16, 0, 0],
  hpL: [127.3, 8.5, -93.7],
  knL: 131.3,
  hpR: [43, 180, 0],
  anR: -62.2,
  shL: [87.9, -6.5, 43.6],
  elL: 57.9,
  shR: [74.8, 10, -14.2],
  elR: 65.3,
});
/** each breath out lets the chest sink toward the shin, onto the forearms */
const PG_DEEP: Pose = pose(PG_FOLD, {
  pos: [0.03, 0.15, 0.03],
  rot: [0, 44.5, 8, 0],
  sp: [20, 0, 0],
  ch: [14, 0, 0],
  nk: [-14, 0, 0],
  hpL: [130.8, 8.5, -95],
  hpR: [41.1, 180, 0],
  anR: -61.6,
  shL: [85.1, -9.9, 39],
  elL: 76.1,
  shR: [76.2, -6.9, -25.2],
  elR: 85.1,
});
/** hips lift and the front foot travels round toward the outside of the left hand */
const PG_SWING: Pose = pose(PG_FOLD, {
  pos: [0.03, 0.3, 0.02],
  rot: [0, 52, 3, 0],
  sp: [16, 0, 0],
  ch: [12, 0, 0],
  nk: [-16, 0, 0],
  hpL: [141, 87.3, -210],
  knL: 129,
  anL: 0,
  hpR: [7, 180, 0],
  knR: 32.1,
  anR: -58,
  shL: [90.5, -16.1, 20.2],
  elL: 39.3,
  shR: [84.6, 5.9, -12],
  elR: 48.5,
});
/** lizard: front foot flat outside the left hand, back knee and shin down, hips sinking low and forward */
const LIZ: Pose = pose(PG_FOLD, {
  pos: [0.02, 0.323, 0],
  rot: [0, 52, 0, 0],
  sp: [14, 0, 0],
  ch: [10, 0, 0],
  nk: [-18, 0, 0],
  hpL: [162.6, 60.5, -112.6],
  knL: 97.6,
  anL: -20.5,
  hpR: [7.5, 180, 0],
  knR: 31.5,
  anR: -58,
  shL: [94.8, -10.6, 22.7],
  elL: 25.3,
  shR: [89.4, 3.1, -9],
  elR: 35.7,
});
const LIZ_DEEP: Pose = pose(LIZ, {
  pos: [0.02, 0.265, 0.03],
  rot: [0, 54, 0, 0],
  hpL: [165.7, 77.3, -144.3],
  knL: 103.3,
  anL: -18.4,
  hpR: [8.3, 180, 0],
  knR: 28.6,
  shL: [81.9, -11.2, 19.9],
  elL: 53.7,
  shR: [78.9, 2.8, -6.9],
  elR: 60.2,
});
const PG_FRONT: V3 = [-0.16, 0.07, 0.19];
const LIZ_FRONT: V3 = [0.26, 0.08, 0.46];
const PG_BACK: V3 = [-0.12, 0.064, -0.855];
const LIZ_BACK: V3 = [-0.09, 0.064, -0.825];
/** the back knee planted on the mat through the lizard (the hips sink forward over it) */
const LIZ_KNEE: V3 = [-0.081, 0, -0.41];
/** where the hands rest while sitting tall: left palm on the mat beside the front shin, right hand on the back hip */
const PG_REST_L: V3 = [0.27, 0.05, 0.25];
const PG_REST_R: V3 = [-0.19, 0.175, 0.16];
const PG_HANDS = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: [0.08, 0.03, 0.68], flat: true },
  { limb: 'hR', from, to, at: [-0.2, 0.03, 0.68], flat: true },
];
const pigeonLizard: Motion = {
  id: 'pigeon-lizard',
  name: 'Pigeon then lizard',
  view: 62,
  tilt: 10,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  props: [{ kind: 'mat', z: -0.1, w: 0.9, d: 1.9, h: 0.01 }],
  keys: [
    key(0, PG_TALL, { hold: 0.6 }),
    // hands walk out and the chest folds over the shin
    key(1.5, PG_TALL, { rot: [0, 32, 8, 0], sp: [6, 0, 0], ch: [4, 0, 0], hpL: [118, 9, -93], hpR: [53.5, 180, 0], shL: [80, 0, 30], shR: [76, 8, -10], elL: 30, elR: 34, prR: 88, wrR: [50, 0], hdR: 0 }),
    key(2.6, PG_FOLD, { hold: 0.8 }),
    key(4.6, PG_DEEP, { hold: 1.2 }),
    key(6.8, PG_FOLD),
    // up onto the hands: the hips lift, the front foot slides round and plants outside the left hand
    key(8.0, PG_SWING),
    key(9.2, LIZ, { hold: 0.6 }),
    key(11.2, LIZ_DEEP, { hold: 1.2 }),
    key(13.4, LIZ),
    key(14.5, PG_SWING),
    key(15.7, PG_FOLD),
    key(16.8, PG_TALL, { rot: [0, 32, 8, 0], sp: [6, 0, 0], ch: [4, 0, 0], hpL: [118, 9, -93], hpR: [53.5, 180, 0], shL: [80, 0, 30], shR: [76, 8, -10], elL: 30, elR: 34, prR: 88, wrR: [50, 0], hdR: 0 }),
    key(17.8, PG_TALL),
  ],
  contacts: [
    // the back foot rests on its top all the way, shifting in a little for the lizard
    {
      limb: 'fR',
      from: 0,
      to: 17.8,
      moves: [
        [7.4, PG_BACK],
        [8.0, LIZ_BACK],
        [14.5, LIZ_BACK],
        [15.7, PG_BACK],
      ],
    },
    { limb: 'kR', from: 9.2, to: 13.4, at: LIZ_KNEE, y: 'surface' },
    { limb: 'fL', from: 0, to: 7.4, at: PG_FRONT },
    { limb: 'fL', from: 9.2, to: 14.0, at: LIZ_FRONT },
    { limb: 'fL', from: 15.7, to: 17.8, at: PG_FRONT },
    // the hands walk forward low over the mat to the floor in front of the shin, and back again at the end (the
    // resting pins at the loop point are plain ones: a moving pin there would be read at the wrong end of its path)
    { limb: 'hL', from: 0, to: 0.6, at: PG_REST_L },
    { limb: 'hR', from: 0, to: 0.6, at: PG_REST_R },
    {
      limb: 'hL',
      from: 0.6,
      to: 2.6,
      moves: [
        [0.6, PG_REST_L],
        [1.6, [0.15, 0.1, 0.5]],
        [2.6, [0.08, 0.03, 0.68]],
      ],
    },
    {
      limb: 'hR',
      from: 0.6,
      to: 2.6,
      moves: [
        [0.6, PG_REST_R],
        [1.6, [-0.2, 0.12, 0.46]],
        [2.6, [-0.2, 0.03, 0.68]],
      ],
    },
    ...PG_HANDS(2.6, 15.7),
    {
      limb: 'hL',
      from: 15.7,
      to: 17.3,
      moves: [
        [15.7, [0.08, 0.03, 0.68]],
        [16.6, [0.15, 0.1, 0.5]],
        [17.3, PG_REST_L],
      ],
    },
    {
      limb: 'hR',
      from: 15.7,
      to: 17.3,
      moves: [
        [15.7, [-0.2, 0.03, 0.68]],
        [16.6, [-0.2, 0.12, 0.46]],
        [17.3, PG_REST_R],
      ],
    },
    { limb: 'hL', from: 17.3, to: 17.8, at: PG_REST_L },
    { limb: 'hR', from: 17.3, to: 17.8, at: PG_REST_R },
  ],
};

// ---------------------------------------------------------------- seated hip openers

/** butterfly: soles together close to the groin, knees falling out; hands hold the feet */
const BF_FEET: V3 = [0.075, 0.085, 0.33];
const BF_HANDS: V3 = [0.1, 0.16, 0.385];
const BF_TALL: Pose = pose(STAND, sym({ hp: [120, 62, -145.5], kn: 134.7, an: 0, sh: [36, -16.3, 0], el: 8, pr: 30, hd: 0.6, sc: [-4, 12] }), {
  pos: [0, 0.1, 0.007],
  rot: [0, 2, 0, 0],
  sp: [3, 0, 0],
  ch: [3, 0, 0],
  nk: [-4, 0, 0],
});
/** hinging forward from the hips, elbows easing the knees down */
const BF_FOLD: Pose = pose(STAND, sym({ hp: [120.1, 75.3, -189.8], kn: 137.2, an: 0, sh: [27.3, 34.3, 33.4], el: 109.8, pr: 30, hd: 0.6 }), {
  pos: [0, 0.091, 0.048],
  rot: [0, 24, 0, 0],
  sp: [14, 0, 0],
  ch: [10, 0, 0],
  nk: [-8, 0, 0],
});
const BF_DEEP: Pose = pose(BF_FOLD, sym({ hp: [118.5, 77.2, -199.7], kn: 137.8 }), { pos: [0, 0.087, 0.057], rot: [0, 30, 0, 0], sp: [18, 0, 0], ch: [12, 0, 0], nk: [-6, 0, 0] });
const butterfly: Motion = {
  id: 'butterfly',
  name: 'Butterfly stretch',
  view: 30,
  tilt: 14,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  props: [{ kind: 'mat', z: 0.15, w: 1.0, d: 1.0, h: 0.01 }],
  keys: [
    key(0, BF_TALL, { hold: 0.8 }),
    key(2.4, BF_FOLD, { hold: 1.0 }),
    key(4.6, BF_DEEP, { hold: 1.4 }),
    key(7.0, BF_FOLD),
    key(8.4, BF_TALL),
  ],
  contacts: [
    SEATED(8.4),
    { limb: 'fL', from: 0, to: 8.4, at: BF_FEET },
    { limb: 'fR', from: 0, to: 8.4, at: [-BF_FEET[0], BF_FEET[1], BF_FEET[2]] },
    { limb: 'hL', from: 0, to: 8.4, at: BF_HANDS },
    { limb: 'hR', from: 0, to: 8.4, at: [-BF_HANDS[0], BF_HANDS[1], BF_HANDS[2]] },
  ],
};

// ---------------------------------------------------------------- seated pike: folds, reaches and compression lifts

/**
 * sitting with straight legs, pelvis tipped forward by `s` degrees about the hip joints (the calves and heels stay on
 * the mat: the thighs angle down a little, fitted on the rig); `a` lifts both straight legs off the floor by that many degrees
 */
const SIT = (s: number, a = 0, aR = a): Pose => {
  const r = (s * Math.PI) / 180;
  const rest = 93.1 - 4.46 + 0.00065 * Math.max(0, s - 15) ** 2 + s;
  return { pos: [0, +seatY(s).toFixed(4), 0.004 + 0.055 * Math.sin(r)], rot: [0, s, 0, 0], hpL: [rest + a, 0, 0], hpR: [rest + aR, 0, 0], knL: 0, knR: 0, anL: 6, anR: 6 };
};
const SIT_TALL: Pose = pose(STAND, ARMS_UP, SIT(0), { sp: [-2, 0, 0], ch: [-2, 0, 0], nk: [0, 0, 0] });
/** soft hands: palms down toward the legs */
const REACH_HANDS = sym({ pr: 80, wr: [25, 0], hd: 0.2 });
const SIT_REACH_MID: Pose = pose(STAND, REACH_HANDS, SIT(10), sym({ sh: [74.3, 2.9, 27.8], el: 43.8 }), { sp: [18, 0, 0], ch: [16, 0, 0], nk: [16, 0, 0] });
const SIT_REACH_FAR: Pose = pose(STAND, REACH_HANDS, SIT(16), sym({ sh: [111.1, 5.1, 78.9], el: 18.6 }), { sp: [22, 0, 0], ch: [18, 0, 0], nk: [18, 0, 0] });
/** flat-back hinge, arms long in front */
const SIT_HINGE: Pose = pose(STAND, REACH_HANDS, SIT(20), sym({ sh: [104, 5, 40], el: 12 }), { sp: [4, 0, 0], ch: [2, 0, 0], nk: [-6, 0, 0] });
/** folded over the legs, hands around the ankles */
const SIT_FOLD: Pose = pose(STAND, REACH_HANDS, SIT(30), sym({ sh: [107.8, 5, 54.9], el: 21, hd: 0.6, sc: [0, 12] }), { sp: [14, 0, 0], ch: [12, 0, 0], nk: [6, 0, 0] });
const SIT_FOLD_DEEP: Pose = pose(SIT_FOLD, SIT(36), sym({ sh: [111.6, 5.7, 18], el: 33.5 }), { sp: [16, 0, 0], ch: [12, 0, 0], nk: [10, 0, 0] });
/** chest resting on the thighs, hands holding the feet */
const SIT_FULL: Pose = pose(SIT_FOLD, SIT(58), sym({ sh: [132.9, 4.4, -2.3], el: 74.8 }), { sp: [16, 0, 0], ch: [12, 0, 0], nk: [12, 0, 0] });
const ANKLE_HOLD: V3 = [0.13, 0.13, 0.8];
const ankleHold = (from: number, to: number, at: V3 = ANKLE_HOLD): Contact[] => [
  { limb: 'hL', from, to, at },
  { limb: 'hR', from, to, at: [-at[0], at[1], at[2]] },
];
const SEAT_MAT: Motion['props'] = [{ kind: 'mat', z: 0.4, w: 0.8, d: 1.4, h: 0.01 }];

const seatedToeReach: Motion = {
  id: 'seated-toe-reach',
  name: 'Seated toe reach',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  props: SEAT_MAT,
  keys: [
    key(0, SIT_TALL, { hold: 0.5 }),
    key(1.9, SIT_REACH_MID),
    key(3.3, SIT_REACH_FAR, { hold: 1.0 }),
    // breathe out and let the hands creep a little further
    key(5.4, SIT_REACH_FAR, SIT(18), { sp: [24, 0, 0], hold: 0.6 }),
    key(7.0, SIT_REACH_MID),
    key(8.4, SIT_TALL),
  ],
  contacts: [SEATED(8.4)],
};

const seatedPikeFold: Motion = {
  id: 'seated-pike-fold',
  name: 'Seated pike fold',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 4,
  props: SEAT_MAT,
  keys: [
    key(0, SIT_TALL, { hold: 0.5 }),
    key(1.8, SIT_HINGE),
    key(3.2, SIT_FOLD, { hold: 1.0 }),
    key(5.2, SIT_FOLD_DEEP, { hold: 1.2 }),
    key(7.3, SIT_FOLD),
    key(8.5, SIT_HINGE),
    key(9.6, SIT_TALL),
  ],
  contacts: [SEATED(9.6), ...ankleHold(3.2, 7.3)],
};

const pikeChestToThighs: Motion = {
  id: 'pike-chest-to-thighs',
  name: 'Chest-to-thighs pike',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 4,
  props: SEAT_MAT,
  keys: [
    key(0, SIT_TALL, { hold: 0.5 }),
    key(1.8, SIT_HINGE),
    key(3.2, SIT_FOLD, SIT(44), sym({ sh: [140, 5, 30], el: 10 }), { sp: [10, 0, 0], ch: [8, 0, 0], nk: [4, 0, 0] }),
    key(4.6, SIT_FULL, { hold: 1.4 }),
    key(7.0, SIT_FULL, SIT(60), { nk: [16, 0, 0], hold: 0.6 }),
    key(8.6, SIT_FOLD, SIT(44), sym({ sh: [140, 5, 30], el: 10 }), { sp: [10, 0, 0], ch: [8, 0, 0], nk: [4, 0, 0] }),
    key(9.8, SIT_HINGE),
    key(10.9, SIT_TALL),
  ],
  contacts: [SEATED(10.9), ...ankleHold(4.6, 7.6, [0.12, 0.14, 0.93])],
};

/** PNF: fold, then press the heels down and lift the chest a touch against the hands, then relax deeper */
const SIT_CONTRACT: Pose = pose(SIT_FOLD, SIT(29), { sp: [12, 0, 0], ch: [8, 0, 0], nk: [0, 0, 0], anL: 2, anR: 2 });
const contractRelaxPike: Motion = {
  id: 'contract-relax-pike',
  name: 'Contract-relax pike',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: SEAT_MAT,
  keys: [
    key(0, SIT_FOLD, { hold: 0.6 }),
    key(1.4, SIT_CONTRACT, { hold: 2.4 }),
    key(5.0, SIT_FOLD_DEEP, SIT(40), { sp: [18, 0, 0], ch: [14, 0, 0], nk: [12, 0, 0], hold: 1.6 }),
    key(7.8, SIT_FOLD),
  ],
  contacts: [SEATED(7.8), ...ankleHold(0, 7.8, [0.13, 0.15, 0.765])],
};

/** compression lifts: hands flat on the floor beside the hips, both straight legs float up */
const HIP_HANDS: V3 = [0.21, 0.045, 0.03];
const FLOOR_PALMS = sym({ pr: 88, wr: [75, 0], hd: 0 });
const LIFT_SIT: Pose = pose(STAND, FLOOR_PALMS, SIT(4), sym({ sh: [13.7, 149.4, 12.8], el: 39.5, sc: [-14, 0] }), { sp: [4, 0, 0], ch: [2, 0, 0], nk: [0, 0, 0] });
const handsAt = (from: number, to: number, at: V3): Contact[] => [
  { limb: 'hL', from, to, at, flat: true },
  { limb: 'hR', from, to, at: [-at[0], at[1], at[2]], flat: true },
];
const seatedPikeLift: Motion = {
  id: 'seated-pike-lift',
  name: 'Seated pike lift',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: SEAT_MAT,
  keys: [
    key(0, LIFT_SIT, { hold: 0.5 }),
    // lean in a touch, then squeeze the thighs up toward the chest
    key(1.0, LIFT_SIT, SIT(8), { sp: [8, 0, 0], ch: [6, 0, 0] }),
    key(1.8, LIFT_SIT, SIT(10, 8), { sp: [10, 0, 0], ch: [8, 0, 0], anL: -20, anR: -20, hold: 0.8 }),
    key(3.4, LIFT_SIT, SIT(8), { sp: [8, 0, 0], ch: [6, 0, 0] }),
    key(4.2, LIFT_SIT),
  ],
  contacts: [SEATED(4.2), ...handsAt(0, 4.2, HIP_HANDS)],
};

/** hands flat beside the knees: the lean forward makes the lift much harder */
const KNEE_HANDS: V3 = [0.18, 0.045, 0.42];
const LIFT_FWD: Pose = pose(STAND, FLOOR_PALMS, SIT(18), sym({ sh: [36.9, 11.6, 15.8], el: 49.8 }), { sp: [10, 0, 0], ch: [8, 0, 0], nk: [2, 0, 0] });
const pikeLiftForward: Motion = {
  id: 'pike-lift-forward',
  name: 'Pike lift, hands by the knees',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: SEAT_MAT,
  keys: [
    key(0, LIFT_FWD, { hold: 0.5 }),
    key(1.0, LIFT_FWD, SIT(21), { sp: [12, 0, 0] }),
    key(1.8, LIFT_FWD, SIT(22, 5), { sp: [12, 0, 0], ch: [10, 0, 0], anL: -24, anR: -24, hold: 0.7 }),
    key(3.3, LIFT_FWD, SIT(21), { sp: [12, 0, 0] }),
    key(4.1, LIFT_FWD),
  ],
  contacts: [SEATED(4.1), ...handsAt(0, 4.1, KNEE_HANDS)],
};

/** legs float a hand off the floor and stay there, arms reaching long beside them */
const COMP_SIT: Pose = pose(STAND, REACH_HANDS, SIT(14), sym({ sh: [104, 10, 30], el: 6 }), { sp: [10, 0, 0], ch: [8, 0, 0], nk: [-2, 0, 0] });
const compressionHold: Motion = {
  id: 'compression-hold',
  name: 'Seated compression hold',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  props: SEAT_MAT,
  keys: [
    key(0, COMP_SIT, { hold: 0.5 }),
    key(1.2, COMP_SIT, SIT(16, 7), { anL: -24, anR: -24, sp: [12, 0, 0], hold: 2.6 }),
    key(4.8, COMP_SIT, SIT(16, 6), { anL: -22, anR: -22, sp: [12, 0, 0] }),
    key(5.8, COMP_SIT),
  ],
  contacts: [SEATED(5.8)],
};

/** one straight leg lifts at a time, hands behind the hips, chest tall */
const BEHIND_HANDS: V3 = [0.2, 0.045, -0.12];
const LEGLIFT_SIT: Pose = pose(STAND, FLOOR_PALMS, SIT(-6), sym({ sh: [-34.3, -8.8, 10.8], el: 40.5, wr: [70, 0], sc: [-14, 0] }), { sp: [-2, 0, 0], ch: [-2, 0, 0], nk: [-2, 0, 0] });
const seatedLegLift: Motion = {
  id: 'seated-leg-lift',
  name: 'Seated straight-leg lift',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: SEAT_MAT,
  keys: [
    key(0, LEGLIFT_SIT, { hold: 0.4 }),
    key(1.2, LEGLIFT_SIT, SIT(-6, 24, 0), { anL: -30, hold: 0.8 }),
    key(2.8, LEGLIFT_SIT, { hold: 0.4 }),
    key(4.0, LEGLIFT_SIT, SIT(-6, 0, 24), { anR: -30, hold: 0.8 }),
    key(5.6, LEGLIFT_SIT),
  ],
  contacts: [SEATED(5.6), ...handsAt(0, 5.6, BEHIND_HANDS)],
};

// ---------------------------------------------------------------- seated straddle: reaches and pancake

/**
 * seated straddle, legs straight with kneecaps up; `hp` is the left thigh for this pelvis tilt (fitted on the rig so the
 * heels stay put and the calves and heels rest on the mat with the seat resting on it)
 */
const STRAD = (s: number, hp: V3): Pose => {
  const r = (s * Math.PI) / 180;
  return { pos: [0, +seatY(s).toFixed(4), 0.004 + 0.055 * Math.sin(r)], rot: [0, s, 0, 0], ...sym({ hp, kn: 0, an: 6 }) };
};
const ST_TALL: Pose = pose(STAND, ARMS_UP, STRAD(0, [88.6, 50, -50]), { sp: [-2, 0, 0], ch: [-2, 0, 0], nk: [0, 0, 0] });
const ST_CENTER: Pose = pose(STAND, FLOOR_PALMS, STRAD(30, [106.8, 55.3, -79.6]), sym({ sh: [89, 3, 26.7], el: 22.9, sc: [0, 14] }), { sp: [14, 0, 0], ch: [10, 0, 0], nk: [-6, 0, 0] });
/** side reach along the left leg: the chest stays open to the front, the left hand slides to the foot, the right arm arcs over the head */
const ST_LEFT: Pose = pose(STAND, STRAD(12, [96.0, 51.4, -59.9]), {
  sp: [4, 26, -4],
  ch: [2, 26, -6],
  nk: [0, 8, -8],
  scR: [12, 0],
  shL: [100, 78, -14],
  elL: 65,
  prL: -30,
  wrL: [2, -7],
  hdL: 0.3,
  shR: [172, 92, 0],
  elR: 22,
  prR: 0,
  hdR: 0.1,
});
const ST_RIGHT: Pose = pose(ST_LEFT, mirror(ST_LEFT));
/** the left hand by the inside of the left foot */
const ST_FOOT: V3 = [0.62, 0.19, 0.4];
const STRAD_MAT: Motion['props'] = [{ kind: 'mat', z: 0.35, w: 1.9, d: 1.2, h: 0.01 }];
const straddleReach: Motion = {
  id: 'straddle-reach',
  name: 'Seated straddle reaches',
  view: 30,
  tilt: 14,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  props: STRAD_MAT,
  keys: [
    key(0, ST_TALL, { hold: 0.4 }),
    // toward the left foot, the right arm arcing over
    key(1.9, ST_LEFT, { hold: 1.2 }),
    key(4.0, ST_TALL, { hold: 0.2 }),
    // fold toward the centre
    key(5.8, ST_CENTER, { hold: 1.2 }),
    key(7.9, ST_TALL, { hold: 0.2 }),
    // and toward the right foot
    key(9.7, ST_RIGHT, { hold: 1.2 }),
    key(11.8, ST_TALL),
  ],
  contacts: [
    SEATED(11.8),
    { limb: 'hL', from: 1.9, to: 3.1, at: ST_FOOT },
    ...handsAt(5.8, 7.0, [0.16, 0.045, 0.72]),
    { limb: 'hR', from: 9.7, to: 10.9, at: [-ST_FOOT[0], ST_FOOT[1], ST_FOOT[2]] },
  ],
};

/** pancake: wide straddle, the pelvis tips forward and the chest lowers toward the floor */
const PK_TALL: Pose = pose(STAND, ARMS_UP, STRAD(0, [88.6, 65, -65]), { sp: [-2, 0, 0], ch: [-2, 0, 0], nk: [0, 0, 0] });
const PK_HINGE: Pose = pose(STAND, REACH_HANDS, STRAD(20, [96.6, 67.3, -85.7]), sym({ sh: [120, 10, 0], el: 6 }), { sp: [4, 0, 0], ch: [2, 0, 0], nk: [-8, 0, 0] });
const PK_HANDS: Pose = pose(STAND, FLOOR_PALMS, STRAD(40, [102.9, 72.3, -110.1]), sym({ sh: [94.5, 7.4, 5.1], el: 38.8 }), { sp: [12, 0, 0], ch: [10, 0, 0], nk: [-10, 0, 0] });
const PK_DEEP: Pose = pose(STAND, FLOOR_PALMS, STRAD(55, [106.4, 77.6, -130.9]), sym({ sh: [101.5, 34.4, -9.3], el: 93.8, wr: [10, 0] }), { sp: [14, 0, 0], ch: [12, 0, 0], nk: [-12, 0, 0] });
const pancake: Motion = {
  id: 'pancake',
  name: 'Pancake fold',
  view: 30,
  tilt: 14,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  props: STRAD_MAT,
  keys: [
    key(0, PK_TALL, { hold: 0.5 }),
    key(1.6, PK_HINGE),
    key(3.0, PK_HANDS, { hold: 0.4 }),
    key(4.9, PK_DEEP, { hold: 1.2 }),
    key(7.0, PK_DEEP, { sp: [16, 0, 0], ch: [14, 0, 0], hold: 0.6 }),
    key(8.6, PK_HANDS),
    key(9.8, PK_HINGE),
    key(10.9, PK_TALL),
  ],
  contacts: [SEATED(10.9), ...handsAt(3.0, 8.6, [0.2, 0.045, 0.8])],
};

// ---------------------------------------------------------------- 90/90 hip switches

/** seated, heels planted wide in front, hands behind: both knees sweep from one side to the other like windscreen wipers */
const HIP_FEET: V3 = [0.34, 0.077, 0.48];
const HS90_HANDS: V3 = [0.25, 0.04, -0.3];
/** knees down to the left: the left knee out to the side, the right knee in front (fitted to the thigh and shin lengths) */
const HS90_OUT: V3 = [0.505, 0.065, 0.1];
const HS90_IN: V3 = [0.074, 0.065, 0.453];
const HIP_C: Pose = pose(STAND, PALMS, FLOOR_PALMS, sym({ hp: [137.3, 27.9, -26.9], kn: 100.9, an: 10, ev: 0, sh: [-44.5, -9.9, 10.3], el: 10 }), {
  pos: [0, 0.15, -0.017],
  rot: [0, -36, 0, 0],
  sp: [8, 0, 0],
  ch: [6, 0, 0],
  nk: [14, 0, 0],
});
/** knees down to the left: left hip turned out, right hip turned in, chest facing the front knee */
const HIP_L: Pose = pose(STAND, PALMS, FLOOR_PALMS, {
  pos: [0, 0.15, -0.015],
  rot: [24, -34, 0, 0],
  sp: [8, 0, 0],
  ch: [6, 0, 0],
  nk: [16, 0, 0],
  hpL: [62.4, 57.8, -120.2],
  knL: 96.7,
  anL: -12,
  // the front foot rolls onto its outer edge, the back foot relaxes onto its inner side
  evL: 14,
  hpR: [49.3, 5.4, 87.4],
  knR: 106.1,
  anR: -18,
  evR: -10,
  shL: [-35.8, -52.7, 56.2],
  elL: 10,
  shR: [-38.7, 17.6, -22.3],
  elR: 4,
});
const HIP_R: Pose = pose(HIP_L, mirror(HIP_L));
const hipFeet = (side: number): [number, V3][] =>
  [0.8, 2.2, 3.6, 4.4, 5.8, 7.2].map((t, i) => [t, [side * HIP_FEET[0], i % 3 === 1 ? 0.095 : 0.058, HIP_FEET[2]]]);
const hipSwitch: Motion = {
  id: 'hip-switch',
  name: '90/90 hip switches',
  view: 25,
  tilt: 20,
  loop: 'cycle',
  speed: 0.6,
  still: 0,
  props: [{ kind: 'mat', z: 0.15, w: 1.2, d: 1.2, h: 0.01 }],
  keys: [
    key(0, HIP_L, { hold: 0.8 }),
    key(2.2, HIP_C),
    key(3.6, HIP_R, { hold: 0.8 }),
    key(5.8, HIP_C),
    key(7.2, HIP_L),
  ],
  contacts: [
    SEATED(7.2),
    // the ankles stay put; they rise a little in the middle, where the feet roll up onto the heels
    { limb: 'fL', from: 0, to: 7.2, moves: hipFeet(1) },
    { limb: 'fR', from: 0, to: 7.2, moves: hipFeet(-1) },
    // in each 90/90 both knees rest on the floor: the front knee on its outside, the back knee on its inside
    { limb: 'kL', from: 0, to: 0.8, at: HS90_OUT },
    { limb: 'kR', from: 0, to: 0.8, at: HS90_IN },
    { limb: 'kL', from: 3.6, to: 4.4, at: [-HS90_IN[0], HS90_IN[1], HS90_IN[2]] },
    { limb: 'kR', from: 3.6, to: 4.4, at: [-HS90_OUT[0], HS90_OUT[1], HS90_OUT[2]] },
    { limb: 'hL', from: 0, to: 7.2, at: HS90_HANDS, flat: true },
    { limb: 'hR', from: 0, to: 7.2, at: [-HS90_HANDS[0], HS90_HANDS[1], HS90_HANDS[2]], flat: true },
  ],
};

// ---------------------------------------------------------------- middle split family

/** full middle split: legs straight out to the sides at hip height, kneecaps and toes up, hands on the floor in front */
const MS_UP: Pose = pose(STAND, PALMS, FLOOR_PALMS, STRAD(18, [87.5, 91.2, -64]), sym({ sh: [48.3, 9.3, 27.1], el: 13.6 }), { sp: [10, 0, 0], ch: [10, 0, 0], nk: [-10, 0, 0] });
/** chest leans toward the floor, elbows soften */
const MS_LEAN: Pose = pose(STAND, PALMS, FLOOR_PALMS, STRAD(34, [86.4, 91.9, -80.7]), sym({ sh: [30.8, 35, 6.8], el: 93.6 }), { sp: [12, 0, 0], ch: [10, 0, 0], nk: [-10, 0, 0] });
const MS_MAT: Motion['props'] = [{ kind: 'mat', z: 0.15, w: 2.2, d: 0.9, h: 0.01 }];
const middleSplit: Motion = {
  id: 'middle-split',
  name: 'Middle split',
  view: 20,
  tilt: 12,
  loop: 'cycle',
  speed: 0.6,
  still: 0,
  props: MS_MAT,
  keys: [
    key(0, MS_UP, { hold: 0.8 }),
    key(2.4, MS_LEAN, { hold: 0.8 }),
    // breathe out and let the chest sink a little further
    key(4.4, MS_LEAN, { sp: [14, 0, 0], ch: [12, 0, 0], hold: 0.8 }),
    key(6.8, MS_UP),
  ],
  contacts: [SEATED(6.8), ...handsAt(0, 6.8, [0.22, 0.045, 0.44])],
};

/** supported middle split: hands on two blocks, heels sliding out while the hips lower between them */
const SMS_HI: Pose = pose(STAND, PALMS, FLOOR_PALMS, sym({ hp: [74.4, 77.9, -79.5], kn: 0, an: 6, sh: [60.4, 8, 9], el: 28.4 }), { pos: [0, 0.42, 0], rot: [0, 31, 0, 0], sp: [10, 0, 0], ch: [10, 0, 0], nk: [-8, 0, 0] });
/** where the slide starts: feet well apart, hips high, hands already on the blocks */
const SMS_START: Pose = pose(SMS_HI, sym({ hp: [80, 52, -82], an: 30, sh: [86, 22, 30], el: 46 }), { pos: [0, 0.64, -0.05], rot: [0, 64, 0, 0] });
const SMS_LOW: Pose = pose(SMS_HI, sym({ hp: [81.8, 85.1, -68], sh: [47.7, 9.4, 3.6], el: 46.4 }), { pos: [0, 0.28, 0], rot: [0, 22, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0] });
const supportedMiddleSplit: Motion = {
  id: 'supported-middle-split',
  name: 'Supported middle split',
  view: 20,
  tilt: 12,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [
    { kind: 'box', x: 0.22, z: 0.5, w: 0.1, d: 0.15, h: 0.24 },
    { kind: 'box', x: -0.22, z: 0.5, w: 0.1, d: 0.15, h: 0.24 },
    ...MS_MAT,
  ],
  keys: [
    key(0, SMS_START, { hold: 0.5 }),
    key(1.6, SMS_HI),
    key(3.2, SMS_LOW, { hold: 1.6 }),
    key(6.2, SMS_HI),
    key(7.6, SMS_START),
  ],
  contacts: handsAt(0, 7.6, [0.22, 0.275, 0.5]),
};

/** frog: on the forearms, knees wide and bent square, shins parallel; the hips rock back toward the heels and forward again */
const FROG_ARMS = sym({ pr: 80, wr: [0, 0], hd: 0.3 });
const FROG_MID: Pose = pose(STAND, FROG_ARMS, sym({ hp: [94.6, 66.8, -59.1], kn: 97.8, an: -40, sh: [80.4, 2.8, 3.6], el: 81.9 }), { pos: [0, 0.23, 0], rot: [0, 83.1, 0, 0], sp: [-6, 0, 0], ch: [-4, 0, 0], nk: [-25, 0, 0] });
const FROG_BACK: Pose = pose(FROG_MID, sym({ hp: [103.2, 66.9, -56.4], kn: 107.3, sh: [98.4, 3.7, 0.5], el: 69.3 }), { pos: [0, 0.215, -0.07], rot: [0, 80.5, 0, 0], ch: [4, 0, 0] });
const FROG_FWD: Pose = pose(FROG_MID, sym({ hp: [87.8, 71.6, -62.1], kn: 91, sh: [65.5, 3.3, 4.9], el: 89.1 }), { pos: [0, 0.205, 0.05], rot: [0, 81.4, 0, 0], ch: [-10, 0, 0] });
/** the start of the slide: knees only a little wider than the hips, hips high above them, shoulders at the same height as in the wide frog (fitted: knees at x 0.38) */
const FROG_NARROW: Pose = pose(FROG_MID, sym({ hp: [105.4, 44, -49.4], kn: 99.8, an: -56, sh: [96, 2.8, 3.6] }), { pos: [0, 0.364, -0.012], rot: [0, 99.1, 0, 0] });
/** knee joint positions of the poses above (x of the left knee; z 0; joint 6.4 cm up so the shins and feet rest on the mat) */
const frogKnees = (side: number): [number, V3][] =>
  (
    [
      [0.4, 0.38],
      [2.4, 0.486],
      [2.7, 0.486],
      [4.2, 0.477],
      [4.8, 0.477],
      [6.2, 0.486],
      [7.6, 0.5],
      [8.6, 0.5],
      [9.8, 0.486],
      [10.1, 0.486],
      [12.0, 0.38],
    ] as const
  ).map(([t, x]) => [t, [side * x, 0.064, 0]]);
const frog: Motion = {
  id: 'frog',
  name: 'Frog stretch',
  view: 210,
  tilt: 18,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  props: [{ kind: 'mat', z: 0.15, w: 1.4, d: 1.7, h: 0.01 }],
  keys: [
    key(0, FROG_NARROW, { hold: 0.4 }),
    // the knees slide out wide on the mat, shins parallel, and the hips sink to shoulder height
    key(2.4, FROG_MID, { hold: 0.3 }),
    // rock back toward the heels and settle, then forward
    key(4.2, FROG_BACK, { hold: 0.6 }),
    key(6.2, FROG_MID),
    key(7.6, FROG_FWD, { hold: 1.0 }),
    key(9.8, FROG_MID, { hold: 0.3 }),
    // the knees draw back in
    key(12.0, FROG_NARROW),
  ],
  contacts: [
    { limb: 'hL', from: 0, to: 12.0, at: [0.17, 0.045, 0.74], flat: true },
    { limb: 'hR', from: 0, to: 12.0, at: [-0.17, 0.045, 0.74], flat: true },
    { limb: 'kL', from: 0, to: 12.0, moves: frogKnees(1) },
    { limb: 'kR', from: 0, to: 12.0, moves: frogKnees(-1) },
  ],
};

/** straddle leg lifts: hands flat in front between the legs, one straight leg floats up, then the other */
export const SLL_BASE: Pose = pose(STAND, FLOOR_PALMS, STRAD(15, [98.0, 51.6, -63.3]), sym({ sh: [43.4, 1.4, 27.7], el: 26.7 }), { sp: [12, 0, 0], ch: [10, 0, 0], nk: [-8, 0, 0] });
const straddleLegLift: Motion = {
  id: 'straddle-leg-lift',
  name: 'Straddle leg lifts',
  view: 30,
  tilt: 14,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  props: STRAD_MAT,
  keys: [
    key(0, SLL_BASE, { hold: 0.4 }),
    key(1.2, SLL_BASE, { hpL: [110.0, 51.6, -63.3], anL: -24, sp: [14, -3, 0], hold: 0.8 }),
    key(2.8, SLL_BASE, { hold: 0.4 }),
    key(4.0, SLL_BASE, { hpR: [110.0, 51.6, -63.3], anR: -24, sp: [14, 3, 0], hold: 0.8 }),
    key(5.6, SLL_BASE),
  ],
  contacts: [SEATED(5.6), ...handsAt(0, 5.6, [0.14, 0.045, 0.42])],
};

// ---------------------------------------------------------------- wall straddle (on the back, legs up the wall)

/** legs straight up the wall, opening to the sides in the wall plane: [89.7, phi, -phi] keeps the kneecaps facing the head */
const WALL_V = (phi: number): Pose => sym({ hp: [88.5, phi, -phi], kn: 0, an: 4 });
export const WALL_LIE: Pose = pose(STAND, sym({ sh: [80, 100, 0], el: 20, pr: 80, hd: 0.2 }), { pos: [0, 0.115, 0], rot: [0, -90, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 0] });
const wallStraddle: Motion = {
  id: 'wall-straddle',
  name: 'Wall straddle',
  view: 200,
  tilt: 22,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [
    // seat close to the wall, the backs of the legs resting on it
    { kind: 'wall', z: 0.14 },
    { kind: 'mat', z: -0.45, w: 0.8, d: 1.1, h: 0.01 },
  ],
  keys: [
    key(0, WALL_LIE, WALL_V(4), { hold: 0.6 }),
    // let the legs fall open slowly under their own weight
    key(3.0, WALL_LIE, WALL_V(48), { hold: 0.8 }),
    key(5.4, WALL_LIE, WALL_V(56), { hold: 1.4 }),
    key(8.4, WALL_LIE, WALL_V(4)),
  ],
  // the back rests on the mat
  contacts: [SEATED(8.4)],
};

// ---------------------------------------------------------------- short-lever Copenhagen plank (left forearm down, right knee on the bench)

const CP_ARMS: Pose = { shL: [71.8, 90, 0], elL: 90, prL: -10, wrL: [0, 0], hdL: 0.55, shR: [43.4, 80, 93.3], elR: 93.5, prR: 0, wrR: [0, 0], hdR: 0.4 };
/** one line from the head to the knees; the top knee and shin lie on the bench, the bottom knee is lifted under it */
const CP_UP: Pose = pose(STAND, CP_ARMS, { pos: [0.3, 0.369, 0], rot: [0, 0, 72, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, -10, 0], hpL: [12, 0, 0], knL: 92, anL: -40, hpR: [21.5, 90, 0], knR: 88, anR: -40 });
const CP_DOWN: Pose = pose(CP_UP, { pos: [0.286, 0.25, 0], rot: [0, 0, 69.4, 0], sp: [0, -13.9, 0], hpL: [22, -50, 0], hpR: [40.2, 90, 0], shL: [66, 89, 9], elL: 91, prL: 0 });
const copenhagenPlank: Motion = {
  id: 'copenhagen-plank',
  name: 'Short-lever Copenhagen plank',
  view: -34,
  tilt: 10,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  props: [{ kind: 'bench', x: -0.2, z: -0.22, w: 0.3, d: 0.9, h: 0.4 }],
  keys: [key(0, CP_DOWN, { hold: 0.6 }), key(1.4, CP_UP, { hold: 2.6 }), key(5.2, CP_DOWN)],
  contacts: [{ limb: 'hL', from: 0, to: 5.2, at: [0.795, 0.045, 0.25] }],
};

// ---------------------------------------------------------------- front split (left leg forward)

/** hips square on the floor, torso over the front leg: front leg long with the knee up, back leg long with the knee down */
const SPLIT_FLOOR: Pose = pose(STAND, PALMS, sym({ sh: [62, 12, 10], el: 14 }), {
  pos: [0, 0.138, 0.024],
  rot: [0, 26, 0, 0],
  sp: [8, 0, 0],
  ch: [6, 0, 0],
  nk: [-10, 0, 0],
  hpL: [115.8, 0, 0],
  knL: 0,
  anL: -32,
  hpR: [62.2, 180, 0],
  knR: 0,
  anR: -60,
});
/** sitting up tall in the split, arms overhead */
const SPLIT_TALL: Pose = pose(SPLIT_FLOOR, ARMS_UP, {
  pos: [0, 0.141, 0.019],
  rot: [0, 20, 0, 0],
  sp: [-8, 0, 0],
  ch: [-8, 0, 0],
  nk: [-4, 0, 0],
  hpL: [109.8, 0, 0],
  hpR: [68.2, 180, 0],
});
/** on the way down: hips a hand above the floor, torso over the front leg, hands on the floor either side */
const SPLIT_HIGH: Pose = pose(SPLIT_FLOOR, sym({ sh: [70, 10, 10], el: 4 }), {
  pos: [0, 0.212, 0.029],
  rot: [0, 32, 0, 0],
  sp: [12, 0, 0],
  ch: [10, 0, 0],
  nk: [-12, 0, 0],
  hpL: [118, 0, 0],
  knL: 2,
  hpR: [50, 180, 0],
  knR: 3,
});

const split: Motion = {
  id: 'split',
  name: 'Front split',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  keys: [
    key(0, SPLIT_HIGH, { hold: 0.3 }),
    key(1.6, SPLIT_FLOOR),
    key(2.7, SPLIT_TALL, { hold: 0.2 }),
    // settle deeper: chest lifts, hips sink a touch
    key(4.9, SPLIT_TALL, { pos: [0, 0.14, 0.02], rot: [0, 22, 0, 0], sp: [-10, 0, 0], ch: [-10, 0, 0], nk: [-6, 0, 0], hpL: [111.8, 0, 0], hpR: [66.2, 180, 0], hold: 0.3 }),
    key(6.1, SPLIT_FLOOR),
    key(7.2, SPLIT_HIGH),
  ],
  contacts: [
    { limb: 'hL', from: 0, to: 1.85, at: [0.26, 0.03, 0.44], flat: true },
    { limb: 'hR', from: 0, to: 1.85, at: [-0.26, 0.03, 0.44], flat: true },
    { limb: 'hL', from: 5.95, to: 7.2, at: [0.26, 0.03, 0.44], flat: true },
    { limb: 'hR', from: 5.95, to: 7.2, at: [-0.26, 0.03, 0.44], flat: true },
  ],
};

// ---------------------------------------------------------------- half split and split slides (left leg forward)

/** low lunge on the right knee, hands on two yoga blocks either side of the front foot */
const HS_BLOCKS: Motion['props'] = [
  { kind: 'box', x: 0.22, z: 0.4, w: 0.1, d: 0.15, h: 0.28 },
  { kind: 'box', x: -0.22, z: 0.4, w: 0.1, d: 0.15, h: 0.28 },
  { kind: 'mat', z: 0.1, w: 0.7, d: 1.4, h: 0.01 },
];
const HS_ARMS = sym({ sh: [30, 12, 0], el: 8, pr: 88, wr: [75, 0], hd: 0 });
const HS_LUNGE: Pose = pose(STAND, PALMS, HS_ARMS, { pos: [0, 0.523, 0.04], rot: [0, 42, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], nk: [-10, 0, 0], hpL: [135.8, 0, 0], knL: 90, anL: -3.8, hpR: [28.1, 0, 0], knR: 77.1, anR: -58 });
/** half split: hips back over the knee, front leg long with the toes up, chest folding over it */
const HS_HALF: Pose = pose(STAND, PALMS, HS_ARMS, sym({ sh: [50, 12, 0], el: 20 }), { pos: [0, 0.53, -0.06], rot: [0, 50, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], nk: [-8, 0, 0], hpL: [112.2, 0, 0], knL: 0, anL: 2.4, hpR: [50.3, 0, 0], knR: 91.3, anR: -58 });
const HS_DEEP: Pose = pose(HS_HALF, sym({ sh: [62, 12, 0], el: 36 }), { rot: [0, 57, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], nk: [-4, 0, 0], hpL: [119.2, 0, 0], anL: 6, hpR: [57.3, 0, 0] });
const HS_BACK: V3 = [-0.092, 0.065, -0.515];
/** halfway: the front heel skims forward along the floor */
const HS_SLIDE: Pose = pose(HS_LUNGE, sym({ sh: [40, 12, 0], el: 14 }), { pos: [0, 0.527, -0.01], rot: [0, 46, 0, 0], sp: [11, 0, 0], ch: [8, 0, 0], hpL: [135.3, 0, 0], knL: 65.2, anL: -24.1, hpR: [39.2, 0, 0], knR: 84 });
const halfSplit: Motion = {
  id: 'half-split',
  name: 'Half split',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: HS_BLOCKS,
  keys: [
    key(0, HS_LUNGE, { hold: 0.5 }),
    // hips draw back over the knee and the front heel slides out until the leg is long
    key(1.1, HS_SLIDE),
    key(2.0, HS_HALF),
    key(3.2, HS_DEEP, { hold: 1.4 }),
    key(5.6, HS_HALF),
    key(6.5, HS_SLIDE),
    key(7.4, HS_LUNGE),
  ],
  contacts: [
    // the back knee and the top of the back foot stay down on the mat
    { limb: 'kR', from: 0, to: 7.4, at: [-0.092, 0, -0.1], y: 'surface' },
    { limb: 'fR', from: 0, to: 7.4, at: HS_BACK },
    { limb: 'fL', from: 0, to: 0.6, at: [0.092, 0, 0.46], y: 'surface', flat: true },
    // the front heel slides out along the mat until the leg is long, toes up, and back in
    {
      limb: 'fL',
      from: 0.6,
      to: 7.0,
      on: 'heel',
      y: 'surface',
      moves: [
        [0.6, [0.092, 0, 0.405]],
        [2.0, [0.092, 0, 0.691]],
        [5.6, [0.092, 0, 0.691]],
        [7.0, [0.092, 0, 0.405]],
      ],
    },
    { limb: 'fL', from: 7.0, to: 7.4, at: [0.092, 0, 0.46], y: 'surface', flat: true },
    ...handsAt(0, 7.4, [0.22, 0.315, 0.4]),
  ],
};

/** a front split held up on straight arms on two blocks; `y` is the pelvis height (fitted so the front heel and the back instep rest on the 1 cm mat) */
const SPL_BLOCKS: Motion['props'] = [
  { kind: 'box', x: 0.25, z: 0.12, w: 0.1, d: 0.15, h: 0.22 },
  { kind: 'box', x: -0.25, z: 0.12, w: 0.1, d: 0.15, h: 0.22 },
  { kind: 'mat', z: -0.25, w: 0.7, d: 2.2, h: 0.01 },
];
const SPL_ARMS = sym({ sh: [37.5, 12, 0], el: 4, pr: 88, wr: [75, 0], hd: 0 });
const SPL_44: Pose = pose(STAND, PALMS, SPL_ARMS, { pos: [0, 0.446, -0.135], rot: [0, 30, 0, 0], sp: [12, 0, 0], ch: [10, 0, 0], nk: [-10, 0, 0], hpL: [98.6, 0, 0], knL: 0, anL: -4, hpR: [36.1, 180, 0], knR: 0, anR: -86.6 });
const SPL_36: Pose = pose(SPL_44, sym({ sh: [34.4, 12, 0] }), { pos: [0, 0.366, -0.137], rot: [0, 16, 0, 0], hpL: [90.7, 0, 0], anL: -10.1, hpR: [56.3, 180, 0], anR: -80.4 });
const SPL_29: Pose = pose(SPL_44, sym({ sh: [40.6, 12, 0] }), { pos: [0, 0.296, -0.205], rot: [0, 6, 0, 0], hpL: [85.7, 0, 0], anL: -15.1, hpR: [71.3, 180, 0], anR: -75.4 });
const SPL_25: Pose = pose(SPL_44, sym({ sh: [44, 12, 0] }), { pos: [0, 0.256, -0.233], rot: [0, 2, 0, 0], sp: [8, 0, 0], ch: [5, 0, 0], hpL: [84.4, 0, 0], anL: -17.9, hpR: [78.1, 180, 0], anR: -72.6 });
const SPL_HANDS: V3 = [0.25, 0.255, 0.12];
/**
 * split slides: from a half split on the right knee, the front heel slides a long way out over the smooth floor and back.
 * `a` = degrees the back thigh leans forward over its planted knee, `lean` = pelvis tip, `b` = front leg from the vertical.
 */
const SPS_KNEE = -0.12;
const slideHips = (a: number, lean: number, b: number): Pose => {
  const r = (a * Math.PI) / 180;
  const s = (lean * Math.PI) / 180;
  return { pos: [0, 0.065 + 0.43 * Math.cos(r) + 0.055 * Math.cos(s), SPS_KNEE + 0.43 * Math.sin(r) + 0.055 * Math.sin(s)], rot: [0, lean, 0, 0], hpL: [lean + b, 0, 0], hpR: [lean - a, 0, 0], knR: 91.3 - a };
};
const SPS_IN: Pose = pose(HS_HALF, slideHips(0, 50, 62.2), sym({ sh: [43, 40, 12], el: 65, pr: 30, wr: [45, 15] }));
const SPS_MID: Pose = pose(SPS_IN, slideHips(33, 34, 66.5), sym({ sh: [22, 40, 15], el: 40, pr: 45, wr: [55, 15] }), { sp: [13, 0, 0], ch: [10, 0, 0] });
const SPS_OUT: Pose = pose(SPS_IN, slideHips(55, 14, 75.5), sym({ sh: [16, 55, 20], el: 42, pr: 45, wr: [55, 15] }), { sp: [4, 0, 0], ch: [2, 0, 0], nk: [-4, 0, 0] });
/** heel on the floor `z` in front */
const SLIDE_HEEL = (z: number): V3 => [0.092, 0.004, z];
const splitSlides: Motion = {
  id: 'split-slides',
  name: 'Split slides on blocks',
  view: 84,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [
    { kind: 'box', x: 0.24, z: 0.32, w: 0.1, d: 0.15, h: 0.24 },
    { kind: 'box', x: -0.24, z: 0.32, w: 0.1, d: 0.15, h: 0.24 },
    { kind: 'mat', z: -0.33, w: 0.7, d: 0.8, h: 0.01 },
  ],
  keys: [
    key(0, SPS_IN, { hold: 0.4 }),
    // the front heel slides out along the floor and the hips sink forward between the blocks
    key(1.8, SPS_MID),
    key(3.2, SPS_OUT, { hold: 0.9 }),
    // and the heel draws back in
    key(5.4, SPS_MID),
    key(6.8, SPS_IN),
  ],
  contacts: [
    ...handsAt(0, 6.8, [0.24, 0.275, 0.32]),
    { limb: 'kR', from: 0, to: 6.8, at: [-0.092, 0, SPS_KNEE], y: 'surface' },
    {
      limb: 'fL',
      from: 0,
      to: 6.8,
      on: 'heel',
      moves: [
        [0.4, SLIDE_HEEL(0.672)],
        [1.8, SLIDE_HEEL(0.925)],
        [3.2, SLIDE_HEEL(1.09)],
        [4.1, SLIDE_HEEL(1.09)],
        [5.4, SLIDE_HEEL(0.925)],
        [6.8, SLIDE_HEEL(0.672)],
      ],
    },
  ],
};

const splitAttempt: Motion = {
  id: 'split-attempt',
  name: 'Split attempt',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  props: SPL_BLOCKS,
  keys: [
    key(0, SPL_44, { hold: 0.5 }),
    key(2.0, SPL_36),
    key(3.6, SPL_29),
    // the edge of the range: breathe and let the hips settle
    key(5.0, SPL_25, { hold: 1.6 }),
    key(7.8, SPL_29),
    key(9.2, SPL_36),
    key(10.4, SPL_44),
  ],
  contacts: handsAt(0, 10.4, SPL_HANDS),
};

// ---------------------------------------------------------------- standing pike fold

/** feet together, legs long; the feet are pinned without `flat` (the pelvis tips past 90 degrees) so the ankle angle keeps the soles down */
const FOLD_FEET = sym({ hp: [0, 90, 0], kn: 0, an: 0 });
const FOLD_TALL: Pose = pose(STAND, FOLD_FEET, { pos: [0, 0.978, 0], anL: 2, anR: 2 });
/** flat-back hinge: hips back, chest long, arms hanging toward the floor */
const FOLD_HINGE: Pose = pose(STAND, FOLD_FEET, sym({ sh: [74, 12, 0], el: 8, hd: 0.25, an: -4, pr: 50, wr: [30, 0] }), {
  pos: [0, 0.94, -0.06],
  rot: [0, 66, 0, 0],
  sp: [-2, 0, 0],
  ch: [-2, 0, 0],
  nk: [-10, 0, 0],
  hpL: [72, 0, 0],
  hpR: [72, 0, 0],
});
/** folded: torso hanging in front of the legs, palms flat on the floor just past the toes */
const FOLD_DOWN: Pose = pose(STAND, PALMS, FOLD_FEET, sym({ hp: [115, 0, 0], an: -7, sh: [154, 14, 0], el: 5, pr: 88, wr: [82, 0] }), {
  pos: [0, 0.894, -0.072],
  rot: [0, 108, 0, 0],
  sp: [27, 0, 0],
  ch: [23, 0, 0],
  nk: [24, 0, 0],
});
/** each breath out sinks the chest a little closer to the legs */
const FOLD_DEEP: Pose = pose(FOLD_DOWN, sym({ hp: [119, 0, 0], sh: [148, 14, 0], el: 22 }), {
  pos: [0, 0.893, -0.073],
  rot: [0, 112, 0, 0],
  sp: [28, 0, 0],
  ch: [24, 0, 0],
  nk: [28, 0, 0],
});
/** rolling up: back rounded, head last */
const FOLD_ROLL: Pose = pose(STAND, FOLD_FEET, sym({ hp: [44, 0, 0], an: -3, sh: [24, 10, 0], el: 12, hd: 0.3 }), {
  pos: [0, 0.955, -0.035],
  rot: [0, 42, 0, 0],
  sp: [24, 0, 0],
  ch: [22, 0, 0],
  nk: [32, 0, 0],
});
const FOLD_HANDS: V3 = [0.135, 0.03, 0.235];

const pikeFold: Motion = {
  id: 'pike-fold',
  name: 'Standing pike fold',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.7,
  still: 3,
  keys: [
    key(0, FOLD_TALL, { hold: 0.4 }),
    key(1.3, FOLD_HINGE),
    key(2.3, FOLD_DOWN, { hold: 1.1 }),
    key(4.3, FOLD_DEEP, { hold: 1.0 }),
    key(6.2, FOLD_ROLL),
    key(7.1, FOLD_TALL),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 7.1, at: [0.09, 0.08, 0] },
    { limb: 'fR', from: 0, to: 7.1, at: [-0.09, 0.08, 0] },
    // palms already flat from the pose (pronated, wrists extended), so the pins only hold the hands in place
    { limb: 'hL', from: 2.3, to: 5.3, at: FOLD_HANDS },
    { limb: 'hR', from: 2.3, to: 5.3, at: [-FOLD_HANDS[0], FOLD_HANDS[1], FOLD_HANDS[2]] },
  ],
};

/** bent-knee fold: knees soft so the chest rests on the thighs and the palms reach the floor, then the legs straighten */
const BK_HANDS: V3 = [0.14, 0.035, 0.36];
const BK_FOLD: Pose = pose(STAND, PALMS, FOLD_FEET, sym({ hp: [137.5, 0, 0], kn: 55, an: 17.5, sh: [150, 14, 0], el: 8, pr: 88, wr: [82, 0] }), {
  pos: [0, 0.807, -0.083],
  rot: [0, 100, 0, 0],
  sp: [24, 0, 0],
  ch: [20, 0, 0],
  nk: [24, 0, 0],
});
/** knees straighten as far as the hamstrings allow, hands staying down */
const BK_LONG: Pose = pose(BK_FOLD, sym({ hp: [116.2, 0, 0], kn: 15, an: 5.5, sh: [152.5, 14, 0] }), { pos: [0, 0.901, 0.021], rot: [0, 106.6, 0, 0], sp: [26, 0, 0], ch: [22, 0, 0], nk: [26, 0, 0] });
const bentKneeFold: Motion = {
  id: 'bent-knee-fold',
  name: 'Bent-knee fold, then straighten',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  keys: [
    key(0, FOLD_TALL, { hold: 0.4 }),
    key(1.3, FOLD_HINGE, sym({ kn: 24, an: 10, hp: [80, 0, 0] }), { pos: [0, 0.9, -0.08] }),
    key(2.6, BK_FOLD, { hold: 0.8 }),
    key(4.6, BK_LONG, { hold: 1.2 }),
    key(6.8, BK_FOLD, { hold: 0.3 }),
    key(8.0, FOLD_ROLL, sym({ kn: 30, an: 12 }), { pos: [0, 0.89, -0.05] }),
    key(9.0, FOLD_TALL),
  ],
  contacts: [
    { limb: 'fL', from: 0, to: 9.0, at: [0.09, 0.08, 0] },
    { limb: 'fR', from: 0, to: 9.0, at: [-0.09, 0.08, 0] },
    { limb: 'hL', from: 2.6, to: 7.0, at: BK_HANDS },
    { limb: 'hR', from: 2.6, to: 7.0, at: [-BK_HANDS[0], BK_HANDS[1], BK_HANDS[2]] },
  ],
};

// ---------------------------------------------------------------- downward dog, pedalling the feet

const DOG: Pose = pose(STAND, PALMS, sym({ sh: [152.4, 59.9, 0], el: 0, pr: 88, wr: [70, 0], hd: 0, sc: [12, 6], hp: [91.5, 0, 0], kn: 0, an: 18.5, to: 20 }), {
  pos: [0, 0.796, -0.349],
  rot: [0, 124.1, 0, 0],
  sp: [2, 0, 0],
  ch: [2, 0, 0],
  nk: [-16, 0, 0],
});
/** left heel sinks to the floor while the right knee bends and its heel lifts */
const DOG_L: Pose = pose(DOG, { anL: 27, knL: 0, knR: 38, anR: -6, toR: 44, hpR: [96, 0, 0], rot: [0, 124.6, 0, 0], sp: [2, 0, -3] });
const DOG_R: Pose = pose(DOG_L, mirror(DOG_L));
const DOG_BALL: V3 = [0.092, 0.022, -0.72];
const downwardDog: Motion = {
  id: 'downward-dog',
  name: 'Downward dog, pedalling',
  view: 90,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 0,
  props: [{ kind: 'mat', z: -0.2, w: 0.7, d: 1.6, h: 0.01 }],
  keys: [key(0, DOG, { hold: 0.3 }), key(1.3, DOG_L, { hold: 0.5 }), key(2.8, DOG, { hold: 0.2 }), key(4.1, DOG_R, { hold: 0.5 }), key(5.6, DOG)],
  contacts: [
    { limb: 'hL', from: 0, to: 5.6, at: [0.17, 0.035, 0.38], flat: true, turn: 6 },
    { limb: 'hR', from: 0, to: 5.6, at: [-0.17, 0.035, 0.38], flat: true, turn: 6 },
    { limb: 'fL', from: 0, to: 5.6, at: DOG_BALL, on: 'toes' },
    { limb: 'fR', from: 0, to: 5.6, at: [-DOG_BALL[0], DOG_BALL[1], DOG_BALL[2]], on: 'toes' },
  ],
};

// ---------------------------------------------------------------- front-to-back leg swings

/** standing on the right leg, right palm flat on a wall beside it: the relaxed left leg swings like a pendulum, the pelvis tilting with it */
const LS_BASE: Pose = pose(STAND, {
  pos: [-0.04, 0.975, 0],
  rot: [0, 0, -2, 0],
  shR: [75, 85, -10],
  elR: 20,
  prR: 0,
  wrR: [85, 0],
  hdR: 0.1,
  shL: [25, 70, 0],
  elL: 25,
  hdL: 0.3,
});
const LS_BACK: Pose = pose(LS_BASE, { hpL: [-32, 0, 0], knL: 30, anL: -12, rot: [0, 6, -2, 0], sp: [4, 0, 0] });
const LS_MID: Pose = pose(LS_BASE, { hpL: [16, 0, 0], knL: 42, anL: 10 });
const LS_FRONT: Pose = pose(LS_BASE, { hpL: [78, 0, 0], knL: 6, anL: -15, rot: [0, -6, -2, 0], sp: [-2, 0, 0] });
const legSwing: Motion = {
  id: 'leg-swing',
  name: 'Front-to-back leg swings',
  view: 90,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [{ kind: 'wall', x: -0.7 }],
  keys: [key(0, LS_BACK, { hold: 0.15 }), key(0.8, LS_MID), key(1.6, LS_FRONT, { hold: 0.15 }), key(2.4, LS_MID), key(3.2, LS_BACK)],
  contacts: [
    { limb: 'fR', from: 0, to: 3.2, at: [-0.12, 0.08, 0], flat: true },
    // palm flat on the wall at shoulder height, fingers up
    { limb: 'hR', from: 0, to: 3.2, at: [-0.67, 1.3, 0.06], flat: true, face: [1, 0, 0] },
  ],
};

// ---------------------------------------------------------------- wrist and shoulder prep (cali-mobility)

/** hands and knees: hips over the knees, shoulders over the wrists, palms flat and fingers forward */
const QD: Pose = pose(STAND, PALMS, sym({ pr: 88, wr: [80, 0], hd: 0, hp: [82, 0, 0], kn: 91, an: -61.7, sh: [72.7, 0, 0], el: 0 }), {
  pos: [0, 0.486, 0],
  rot: [0, 82, 0, 0],
  sp: [0, 0, 0],
  ch: [-9.3, 0, 0],
  nk: [-12, 0, 0],
});
/** heels of the hands lift and the weight rolls onto the fingers; the shoulders rise a little */
const QD_FINGERS: Pose = pose(QD, sym({ hp: [74.5, 0, 0], sh: [71.1, 0, 0], wr: [76.4, 0], hd: 0.25 }), { pos: [0, 0.493, 0], rot: [0, 74.6, 0, 0] });
const fingertipRaise: Motion = {
  id: 'fingertip-raise',
  name: 'Fingertip raises',
  view: 70,
  tilt: 10,
  // the hands and forearms: the heels of the hands peel off the floor
  frame: { min: [-0.3, 0, -0.05], max: [0.3, 0.62, 0.75] },
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  props: [{ kind: 'mat', z: 0.1, w: 0.7, d: 1.4, h: 0.01 }],
  keys: [key(0, QD, { hold: 0.4 }), key(1.3, QD_FINGERS, { hold: 0.6 }), key(3.2, QD)],
};

/** arms straight out in front at shoulder height, palms down, as if holding the roller's pipe */
const ROLL_ARMS: Pose = pose(STAND, sym({ sh: [85, 8, 0], el: 4, pr: 80, hd: 1, wr: [0, 0] }), { nk: [4, 0, 0] });
/** one hand winds (wrist curls the knuckles up and over) while the other re-grips, then they swap; the arms give a little so the pipe stays level */
const ROLL_L: Pose = pose(ROLL_ARMS, { wrL: [38, 0], wrR: [-28, 0], shL: [80.5, 8, 0], shR: [88.5, 8, 0] });
const ROLL_R: Pose = pose(ROLL_ARMS, mirror(ROLL_L));
const wristRoller: Motion = {
  id: 'wrist-roller',
  name: 'Wrist roller',
  view: 60,
  tilt: 6,
  // the forearms, the pipe and the hanging weight
  frame: { min: [-0.35, 0.62, 0], max: [0.35, 1.62, 0.7] },
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  // the roller's pipe in both fists, the cord and a small plate hanging from its middle
  props: [{ kind: 'stick', w: 0.5, rope: 0.7 }],
  keys: [key(0, ROLL_L, { hold: 0.2 }), key(1.0, ROLL_R, { hold: 0.2 }), key(2.0, ROLL_L, { hold: 0.2 }), key(3.0, ROLL_R, { hold: 0.2 }), key(4.0, ROLL_L)],
};

/**
 * hand-on-hand presses: the left wrist works, the right hand gives the resistance, the left hand never moves.
 * One press per direction: back of the hand up, palm up, thumb side up, then little-finger side down.
 */
const PRESS_OVER: Pose = { shR: [30, 14, 43], elR: 62, prR: 65, wrR: [8, 30], hdR: 0.1 };
const PRESS_UNDER: Pose = { shR: [28, -13, 25], elR: 30, prR: -80, wrR: [-34, -25], hdR: 0.1 };
/** the right hand off to the side while the left forearm turns */
const PRESS_OFF: Pose = { shR: [30, 26, 10], elR: 58, prR: 30, wrR: [0, 10], hdR: 0.1 };
const PRESS_BACK: Pose = pose(STAND, PRESS_OVER, { nk: [16, 0, 0], shL: [26, 15, 42], elL: 55, prL: 66, wrL: [17, 15], hdL: 0.1 });
const PRESS_PALM: Pose = pose(PRESS_BACK, { shL: [21, -4, 23], prL: -80, wrL: [-18, -21] });
const PRESS_THUMB: Pose = pose(PRESS_BACK, { shL: [26, 14, 41], elL: 56, prL: -17, wrL: [-14, 16], shR: [31, 15, 42], elR: 66 });
const PRESS_LITTLE: Pose = pose(PRESS_THUMB, PRESS_UNDER);
const wristPress: Motion = {
  id: 'wrist-press',
  name: 'Hand-on-hand wrist presses',
  view: 32,
  tilt: 12,
  loop: 'cycle',
  speed: 0.6,
  still: 0,
  // the forearms and hands
  frame: { min: [-0.32, 0.92, 0], max: [0.32, 1.42, 0.5] },
  keys: [
    // palm down: the back of the left hand pushes up into the right
    key(0, PRESS_BACK, { hold: 1.4 }),
    key(2.0, pose(PRESS_BACK, { prL: -10 }), PRESS_OFF),
    // palm up: the palm pushes up
    key(2.6, PRESS_PALM, { hold: 1.4 }),
    key(4.6, pose(PRESS_PALM, { prL: -50 }), PRESS_OFF),
    // thumb on top: the thumb side pushes up
    key(5.2, PRESS_THUMB, { hold: 1.4 }),
    key(7.2, PRESS_THUMB, PRESS_OFF),
    // the right hand comes underneath: the little-finger side pushes down
    key(7.9, PRESS_LITTLE, { hold: 1.4 }),
    key(9.9, pose(PRESS_THUMB, { prL: 20 }), PRESS_OFF),
    key(10.6, PRESS_BACK),
  ],
};

/** lying on the left side, head on the left arm, right elbow tucked to the ribs; the forearm turns up toward the ceiling */
const SL_BASE: Pose = pose(STAND, sym({ hp: [35, 0, 0], kn: 60, an: 0 }), {
  pos: [0, 0.172, 0],
  rot: [0, 0, 90, 0],
  sp: [0, -8.4, 0],
  ch: [0, 0, 0],
  nk: [0, 6, 0],
  shL: [163.3, 103, 0],
  elL: 10,
  prL: 0,
  hdL: 0.3,
  hpR: [35, -11.5, 0],
  shR: [0, 0, 40],
  elR: 90,
  prR: 0,
  hdR: 1,
});
const SL_UP: Pose = pose(SL_BASE, { shR: [0, 0, -50] });
const sideLyingEr: Motion = {
  id: 'side-lying-er',
  name: 'Side-lying external rotation',
  view: 20,
  tilt: 30,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  props: [{ kind: 'mat', x: -0.1, w: 1.9, d: 0.7, h: 0.01 }],
  keys: [key(0, SL_BASE, { hold: 0.3 }), key(1.6, SL_UP, { hold: 0.5 }), key(3.8, SL_BASE)],
};

/** flat-back hinge with soft knees, arms hanging; light weights rise out to the sides, elbows leading */
const RD_LOW: Pose = pose(STAND, sym({ hp: [70, 0, 0], kn: 20, an: 8, sh: [60, 0, 0], el: 12, pr: 0, hd: 1 }), {
  pos: [0, 0.941, 0.015],
  rot: [0, 58, 0, 0],
  sp: [2, 0, 0],
  ch: [2, 0, 0],
  nk: [-16, 0, 0],
});
const RD_HIGH: Pose = pose(RD_LOW, sym({ sh: [84, 80, 0], el: 26, sc: [0, -12] }));
const rearDeltRaise: Motion = {
  id: 'rear-delt-raise',
  name: 'Rear-delt raises',
  view: 50,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  keys: [key(0, RD_LOW, { hold: 0.3 }), key(1.3, RD_HIGH, { hold: 0.5 }), key(3.3, RD_LOW)],
  contacts: [
    { limb: 'fL', from: 0, to: 3.3, at: [0.092, 0.08, 0], flat: true },
    { limb: 'fR', from: 0, to: 3.3, at: [-0.092, 0.08, 0], flat: true },
  ],
};

/** back flat on the wall: straight arms rise in front and overhead toward the wall without the ribs flaring */
const OW_DOWN: Pose = pose(STAND, sym({ sh: [4, 10, 0], el: 2, pr: 0, hd: 0.2 }), { sp: [-2, 0, 0], nk: [-4, 0, 0] });
const OW_MID: Pose = pose(OW_DOWN, sym({ sh: [92, 14, 0], el: 2 }));
const OW_UP: Pose = pose(OW_DOWN, sym({ sh: [170, 22, 0], el: 2, sc: [10, 0] }), { sp: [-3, 0, 0] });
const overheadWallReach: Motion = {
  id: 'overhead-wall-reach',
  name: 'Overhead wall reach',
  view: 70,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 2,
  props: [{ kind: 'wall', z: -0.135 }],
  keys: [key(0, OW_DOWN, { hold: 0.3 }), key(1.4, OW_MID), key(2.6, OW_UP, { hold: 1.2 }), key(4.6, OW_MID), key(5.8, OW_DOWN)],
};

/** seated, hands behind with the fingers pointing back; the hips slide forward away from the hands, chest up */
const SE_ARMS = sym({ pr: -71.6, hd: 0, el: 8 });
const SE_BACK: Pose = pose(STAND, SE_ARMS, sym({ hp: [138.8, 0, 0], kn: 72.9, an: -56, sh: [-38.8, -0.5, -20], wr: [64.9, 0] }), {
  pos: [0, 0.15, 0],
  rot: [0, -4, 0, 0],
  sp: [-10, 0, 0],
  ch: [-14, 0, 0],
  nk: [16, 0, 0],
});
const SE_MID: Pose = pose(SE_BACK, sym({ hp: [140.8, 0, 0], kn: 98.9, an: -43.3, sh: [-53.7, -0.4, -20], wr: [61.4, 0] }), { pos: [0, 0.15, 0.12], rot: [0, -14, 0, 0] });
const SE_FWD: Pose = pose(SE_BACK, sym({ hp: [142.6, 0, 0], kn: 120.6, an: -32.9, sh: [-69.1, -0.3, -20], wr: [55.8, 0] }), { pos: [0, 0.15, 0.24], rot: [0, -24, 0, 0] });
const shoulderExtensionStretch: Motion = {
  id: 'shoulder-extension-stretch',
  name: 'Shoulder extension stretch',
  view: 80,
  tilt: 10,
  loop: 'cycle',
  speed: 0.6,
  still: 3,
  props: [{ kind: 'mat', z: 0.2, w: 0.8, d: 1.3, h: 0.01 }],
  keys: [key(0, SE_BACK, { hold: 0.5 }), key(1.6, SE_MID), key(3.0, SE_FWD, { hold: 1.6 }), key(5.8, SE_MID), key(7.2, SE_BACK)],
  contacts: [
    SEATED(7.2),
    // palms flat behind, fingers pointing back
    { limb: 'hL', from: 0, to: 7.2, at: [0.2, 0.04, -0.22], flat: true, yaw: 180 },
    { limb: 'hR', from: 0, to: 7.2, at: [-0.2, 0.04, -0.22], flat: true, yaw: 180 },
    { limb: 'fL', from: 0, to: 7.2, at: [0.19, 0.08, 0.66], flat: true },
    { limb: 'fR', from: 0, to: 7.2, at: [-0.19, 0.08, 0.66], flat: true },
  ],
};

/** band pull-apart: straight arms at shoulder height pull the band out until it touches the chest, shoulder blades squeezing */
const BP_FRONT: Pose = pose(STAND, sym({ sh: [86, 6, 0], el: 3, pr: 80, hd: 1, wr: [0, 0] }), { nk: [2, 0, 0] });
const BP_OPEN: Pose = pose(BP_FRONT, sym({ sh: [84, 62, 0], el: 3, sc: [0, -14] }), { ch: [-3, 0, 0] });
const bandPullApart: Motion = {
  id: 'band-pull-apart',
  name: 'Band pull-apart',
  view: 30,
  tilt: 6,
  loop: 'cycle',
  speed: 0.6,
  still: 1,
  props: [{ kind: 'band', from: 'hL', to: 'hR' }],
  keys: [key(0, BP_FRONT, { hold: 0.3 }), key(1.2, BP_OPEN, { hold: 0.6 }), key(3.2, BP_FRONT)],
};

export const LEGS: Motion[] = [
  squat,
  pistol,
  split,
  pikeFold,
  deepSquat,
  squatHold,
  narrowSquat,
  tempoSquat,
  boxSquat,
  jumpSquat,
  sumoSquatHold,
  sitToStand,
  gluteBridge,
  singleLegBridge,
  towelCurl,
  nordicLean,
  nordicNegative,
  bandNordicNegative,
  nordicCurl,
  splitSquat,
  bulgarianSplitSquat,
  stepUp,
  curtsyLunge,
  boxPistol,
  eccentricPistol,
  assistedPistol,
  dragonSquat,
  assistedDragonSquat,
  dragonNegative,
  fingertipDragon,
  cossackSquat,
  singleLegDeadlift,
  goodMorning,
  calfRaiseStep,
  wallSitCalfRaise,
  ankleRock,
  wallCalfStretch,
  hipFlexorStretch,
  kneelingQuadStretch,
  jumpRope,
  pigeonLizard,
  butterfly,
  seatedToeReach,
  seatedPikeFold,
  pikeChestToThighs,
  contractRelaxPike,
  seatedPikeLift,
  pikeLiftForward,
  compressionHold,
  seatedLegLift,
  straddleReach,
  pancake,
  straddleLegLift,
  wallStraddle,
  copenhagenPlank,
  bentKneeFold,
  downwardDog,
  halfSplit,
  splitSlides,
  splitAttempt,
  middleSplit,
  supportedMiddleSplit,
  frog,
  hipSwitch,
  fingertipRaise,
  wristRoller,
  wristPress,
  sideLyingEr,
  rearDeltRaise,
  overheadWallReach,
  shoulderExtensionStretch,
  bandPullApart,
  legSwing,
];
