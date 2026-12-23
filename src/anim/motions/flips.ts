import { key, mirror, PALMS, pose, STAND, sym, TUCK } from '../kit.ts';
import type { Contact, Key, Motion, Pose, V3 } from '../types';

// ---------------------------------------------------------------- shared poses for jumps and flips

/** where the feet stand (ankles) and where the balls of the feet sit, hip width apart */
export const ANKLE_L: V3 = [0.12, 0.08, 0];
export const ANKLE_R: V3 = [-0.12, 0.08, 0];
export const BALL_L: V3 = [0.12, 0.022, 0.148];
export const BALL_R: V3 = [-0.12, 0.022, 0.148];
const at = (p: V3, dx = 0, dz = 0): V3 => [p[0] + dx, p[1], p[2] + dz];
/** a pose moved by (dx, dy, dz): reuse a calibrated pose at another spot */
export const shift = (p: Pose, dx: number, dy: number, dz: number): Pose => {
  const q = p.pos ?? [0, 0.98, 0];
  return { ...p, pos: [q[0] + dx, q[1] + dy, q[2] + dz] };
};

/**
 * counter-movement dip: hips back, knees over the toes, arms swung behind.
 * Arms behind the body are written as a negative forward elevation (sh [-55, 0, 0]) so the swing to the front
 * passes down past the hips instead of out to the sides.
 */
export const DIP: Pose = pose(STAND, sym({ hp: [72, 0, 0], kn: 88, an: 22, sh: [-55, 0, 0], el: 12, hd: 0.25 }), {
  pos: [0, 0.72, -0.1],
  rot: [0, 18, 0, 0],
  sp: [8, 0, 0],
  ch: [0, 0, 0],
  nk: [4, 0, 0],
});

/** half-way up: arms swinging forward through shoulder height, heels lifting */
export const DRIVE: Pose = pose(STAND, sym({ hp: [42, 0, 0], kn: 60, an: 0, to: 16, sh: [92, 0, 0], el: 12, hd: 0.2 }), {
  pos: [0, 0.905, 0.05],
  rot: [0, 10, 0, 0],
  sp: [3, 0, 0],
  ch: [-4, 0, 0],
  nk: [-6, 0, 0],
});

/** the instant the toes leave the floor: legs long, ankles pointed, arms stopped overhead */
export const LIFT: Pose = pose(STAND, sym({ hp: [-2, 0, 0], kn: 0, an: -32, to: 22, sh: [172, 0, 0], el: 6, hd: 0.15 }), {
  pos: [0, 1.09, 0.08],
  rot: [0, 0, 0, 0],
  sp: [0, 0, 0],
  ch: [-4, 0, 0],
  nk: [-6, 0, 0],
});

/** the last push through the toes, a moment before they leave the floor */
export const PUSH: Pose = pose(STAND, sym({ hp: [14, 0, 0], kn: 26, an: -30, to: 30, sh: [150, 0, 0], el: 8, hd: 0.15 }), {
  pos: [0, 1.03, 0.08],
  rot: [0, 2, 0, 0],
  sp: [1, 0, 0],
  ch: [-4, 0, 0],
  nk: [-6, 0, 0],
});

/** upright tuck at the top of a jump: knees pulled up to the chest, hands at the shins */
export const TUCK_UP: Pose = pose(sym({ hp: [124, 0, 0], kn: 134, an: -30, to: 0, sh: [46, 12, 8], el: 34, hd: 0.6 }), {
  rot: [0, 2, 0, 0],
  sp: [10, 0, 0],
  ch: [8, 0, 0],
  nk: [8, 0, 0],
});

/** a tight somersault tuck: knees to the chest, hands on the shins, chin in */
export const BALL: Pose = pose(sym({ hp: [132, 2, 0], kn: 142, an: -30, to: 0, sh: [52, 14, 0], el: 72, hd: 0.7 }), {
  sp: [24, 0, 0],
  ch: [14, 0, 0],
  nk: [12, 0, 0],
});

/** straight body at the top of a jump, arms overhead, a slight hollow */
export const STRETCH: Pose = pose(sym({ hp: [4, 0, 0], kn: 0, an: -38, to: 0, sh: [174, 0, 0], el: 4, hd: 0.1 }), {
  rot: [0, 0, 0, 0],
  sp: [4, 0, 0],
  ch: [2, 0, 0],
  nk: [2, 0, 0],
});

/** toes reaching for the floor at touchdown */
export const TOUCH: Pose = pose(sym({ hp: [16, 0, 0], kn: 18, an: -16, to: 10, sh: [110, 0, 0], el: 14, hd: 0.25 }), {
  pos: [0, 1.0, -0.04],
  rot: [0, 2, 0, 0],
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [0, 0, 0],
});

/** a moment after touchdown: the knees and hips have begun to give */
export const CATCH: Pose = pose(STAND, sym({ hp: [40, 0, 0], kn: 50, an: 8, to: 0, sh: [96, 4, 0], el: 16, hd: 0.25 }), {
  pos: [0, 0.86, -0.06],
  rot: [0, 8, 0, 0],
  sp: [6, 0, 0],
  ch: [2, 0, 0],
  nk: [-6, 0, 0],
});

/** bottom of a soft landing: hips and knees absorbing, arms forward for balance */
export const ABSORB: Pose = pose(STAND, sym({ hp: [70, 0, 0], kn: 84, an: 22, to: 0, sh: [78, 6, 0], el: 16, hd: 0.25 }), {
  pos: [0, 0.73, -0.1],
  rot: [0, 16, 0, 0],
  sp: [10, 0, 0],
  ch: [2, 0, 0],
  nk: [-12, 0, 0],
});

/** feet standing hip width, both pinned (flat) between two times */
export const feetFlat = (from: number, to: number, dz = 0) => [
  { limb: 'fL' as const, from, to, at: at(ANKLE_L, 0, dz), y: 'floor' as const, flat: true },
  { limb: 'fR' as const, from, to, at: at(ANKLE_R, 0, dz), y: 'floor' as const, flat: true },
];
/** on the balls of both feet (heels free) */
export const feetToes = (from: number, to: number, dz = 0) => [
  { limb: 'fL' as const, from, to, at: at(BALL_L, 0, dz), y: 'floor' as const, on: 'toes' as const },
  { limb: 'fR' as const, from, to, at: at(BALL_R, 0, dz), y: 'floor' as const, on: 'toes' as const },
];

/** one pogo hop lasts POGO seconds: 0.16 s on the balls of the feet, then a short flight */
const POGO = 0.44;
const POGO_LAND: Pose = pose(STAND, sym({ hp: [8, 0, 0], kn: 10, an: -18, to: 26, sh: [14, 20, 0], el: 40, hd: 0.3 }), { pos: [0, 1.03, 0.02], rot: [0, 2, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] });
const POGO_LOW: Pose = pose(POGO_LAND, sym({ hp: [16, 0, 0], kn: 22, an: -2, to: 22, sh: [10, 20, 0], el: 44 }), { pos: [0, 0.98, 0.01], rot: [0, 4, 0, 0] });
const POGO_OFF: Pose = pose(POGO_LAND, sym({ hp: [2, 0, 0], kn: 2, an: -32, to: 32, sh: [18, 20, 0], el: 38 }), { pos: [0, 1.05, 0.04], rot: [0, 0, 0, 0] });
function pogoKeys(n: number) {
  const keys = [];
  for (let i = 0; i < n; i++) {
    const t = i * POGO;
    keys.push(key(t, POGO_LAND, i === 0 ? {} : { land: true }), key(t + 0.08, POGO_LOW), key(t + 0.16, POGO_OFF, { air: 0.09 }));
  }
  keys.push(key(n * POGO, POGO_LAND, { land: true }));
  return keys;
}


// ---------------------------------------------------------------- the hurdle: one step and a hop into a two-foot block
/** where the block lands (ankles) for motions that run in along +z */
export const BLOCK_Z = -0.3;
/**
 * standing with the thighs in the forward plane (the rest pose keeps them in the side plane): stepping out of this
 * keeps the swinging leg moving straight forward instead of arcing out to the side on the way
 */
export const STAND_STEP: Pose = pose(STAND, sym({ hp: [2, 0, 0] }));
/** standing a step and a hop behind the block */
const RUN_START = shift(STAND_STEP, 0, 0, -1.55);
/** step, hurdle and block keys from t0; the block lands at t0 + 0.8 with the feet together at BLOCK_Z */
export function hurdle(t0: number): ReturnType<typeof key>[] {
  return [
    key(t0, RUN_START, { hold: 0.25 }),
    // weight onto the right leg, left leg swings through, arms in opposition
    key(t0 + 0.42, STAND, { pos: [0.01, 0.965, -1.38], rot: [0, 4, 0, 0], hpL: [30, 0, 0], knL: 40, anL: 4, hpR: [-7, 0, 0], knR: 4, anR: 4, toR: 0, shL: [-22, 0, 0], shR: [30, 0, 0], elL: 14, elR: 30 }),
    // left heel strikes a step ahead, right heel rises
    key(t0 + 0.6, STAND, { pos: [0.0, 0.955, -1.15], rot: [0, 2, 0, 0], hpL: [12, 0, 0], knL: 6, anL: 6, hpR: [-5, 0, 0], knR: 42, anR: -30, toR: 50, shL: [-40, 0, 0], shR: [-30, 0, 0], elL: 12, elR: 12 }),
    // hurdle: push off the left foot, right knee drives up, both arms swing forward and up
    key(t0 + 0.76, STAND, { pos: [0.0, 1.05, -0.86], rot: [0, -2, 0, 0], hpL: [-8, 0, 0], knL: 4, anL: -30, toL: 30, hpR: [60, 0, 0], knR: 80, anR: -20, toR: 0, shL: [120, 0, 0], shR: [120, 0, 0], elL: 10, elR: 10, sp: [0, 0, 0], ch: [-4, 0, 0], nk: [-4, 0, 0], air: 0.07 }),
    // a low hop: legs come together in front, arms reach overhead
    key(t0 + 0.92, STAND, sym({ hp: [22, 0, 0], kn: 16, an: -6, to: 0, sh: [172, 0, 0], el: 4 }), { rot: [0, -8, 0, 0], ch: [-6, 0, 0], nk: [-6, 0, 0] }),
    // block: both feet land together ahead of the hips, body leaning back, arms overhead
    key(t0 + 1.06, STAND, sym({ hp: [6, 0, 0], kn: 14, an: 6, to: 0, sh: [176, 0, 0], el: 4, hd: 0.1 }), { pos: [0, 0.955, BLOCK_Z - 0.15], rot: [0, -12, 0, 0], sp: [0, 0, 0], ch: [-6, 0, 0], nk: [-6, 0, 0], land: true }),
  ];
}
export const hurdleContacts = (t0: number) => [
  { limb: 'fL' as const, from: t0, to: t0 + 0.3, at: [0.12, 0.08, -1.55] as V3, y: 'floor' as const, flat: true },
  { limb: 'fR' as const, from: t0, to: t0 + 0.38, at: [-0.12, 0.08, -1.55] as V3, y: 'floor' as const, flat: true },
  { limb: 'fR' as const, from: t0 + 0.38, to: t0 + 0.56, at: [-0.12, 0.022, -1.42] as V3, y: 'floor' as const, on: 'toes' as const },
  { limb: 'fL' as const, from: t0 + 0.6, to: t0 + 0.66, at: [0.1, 0.08, -1.02] as V3, y: 'floor' as const, flat: true },
  { limb: 'fL' as const, from: t0 + 0.66, to: t0 + 0.7, at: [0.1, 0.022, -0.87] as V3, y: 'floor' as const, on: 'toes' as const },
];
/** both feet on the block, flat then on the balls for the push */
export const blockContacts = (from: number, toes: number, to: number) => [
  { limb: 'fL' as const, from, to: toes, at: [0.11, 0.08, BLOCK_Z] as V3, y: 'floor' as const, flat: true },
  { limb: 'fR' as const, from, to: toes, at: [-0.11, 0.08, BLOCK_Z] as V3, y: 'floor' as const, flat: true },
  { limb: 'fL' as const, from: toes, to, at: [0.11, 0.022, BLOCK_Z + 0.148] as V3, y: 'floor' as const, on: 'toes' as const },
  { limb: 'fR' as const, from: toes, to, at: [-0.11, 0.022, BLOCK_Z + 0.148] as V3, y: 'floor' as const, on: 'toes' as const },
];

// ---------------------------------------------------------------- the round-off, for the round-off backflip
/**
 * The round-off as in ground.ts (copied, so a change there cannot break the flip built on it): lunge facing the travel
 * (+x), left hand, right hand on one line (z = 0), the legs join overhead and snap down. Rotation is written as
 * [0, 0, roll, twist]: roll turns the body in the x-y plane, twist 90 faces +x and −90 faces back toward the start.
 * Facing −x, a further roll is a backward somersault in the same plane, so the rebound flip keeps counting the roll.
 */
const RO_LUNGE: Pose = pose(STAND, PALMS, sym({ sh: [176, 12, 0], el: 0, sc: [12, 0] }), {
  pos: [0.06, 0.9, 0],
  rot: [0, 0, 6, 90],
  hpL: [42, 0, 0],
  knL: 38,
  anL: 6,
  hpR: [-16, 0, -30],
  knR: 2,
  anR: 4,
  sp: [-4, 0, 0],
  nk: [4, 0, 0],
});
export const RO_KEYS: Key[] = [
  key(0, RO_LUNGE, { hold: 0.3 }),
  // weight rocks onto the bent front leg, the arms reach long along the line
  key(0.62, { pos: [0.2, 0.84, 0], rot: [0, 0, 30, 86], hpL: [70.7, 0.6, 0.3], knL: 63, hpR: [0.1, 150, -31.1], knR: 5, sp: [8, 0, 0], ch: [6, 0, 0], nk: [0, 0, 0], shL: [172, 10, 0], shR: [172, 10, 0] }),
  // first hand down on the line, the hips start to turn, the rear leg swings up
  key(0.98, {
    pos: [0.5, 0.841, 0], rot: [0, 0, 100, 60], hpL: [130.8, 27.8, -25.7], knL: 81, anL: 20, toL: 80, hpR: [39.8, 151.9, -20], anR: -35, sp: [16, 9, 0], ch: [14, 8, 0], nk: [-6, 0, 0], knR: 0,
    shL: [137.4, 37.1, 42.4], elL: 19, prL: 59.4, wrL: [61.4, -30], shR: [169.4, 90.2, -90.4], elR: 0, prR: 119.6, wrR: [102.3, 14.5],
  }),
  // the front leg has pushed away, the body turns over the straight left arm
  key(1.1, {
    pos: [0.74, 0.993, 0], rot: [0, 0, 126, 40], anL: -30, toL: 50, sp: [6, 10, 0], ch: [6, 10, 0], nk: [-10, 0, 0], hpL: [94.1, 50.7, -27.2], knL: 0, hpR: [43.2, 138.7, -45.1], knR: 0,
    shL: [133.1, 49.9, 8.2], elL: 18, prL: 96.3, wrL: [65.5, -30], shR: [150.5, 100.7, -90.3], elR: 29, prR: 119.6, wrR: [102.3, 14.5],
  }),
  // second hand down on the line, the legs split wide in the plane of the wheel
  key(1.22, {
    pos: [1.052, 1.048, 0], rot: [0, 0, 155, 18], sp: [4, 16, 0], ch: [4, 15, 0], toL: 0, nk: [-10, 0, 0], hpL: [86.9, 74, -28.4], knL: 0.1, hpR: [43.7, 106.9, -19.9], knR: 0,
    shL: [163.5, 87.4, -40.9], elL: 16, prL: 91.7, wrL: [73.3, -24.1], shR: [125.6, 105, -103.3], elR: 18, prR: 119.6, wrR: [102.3, 14.5],
  }),
  // legs together overhead, the hips turn over the second hand
  key(1.36, {
    pos: [1.4, 1.043, 0], rot: [0, 0, 192, -40], hpL: [8, 10, 0], hpR: [8, 10, 0], knL: 0, knR: 0, anL: -40, anR: -40, toL: 0, toR: 0, sp: [4, -2, 0], ch: [4, -2, 0], nk: [-10, 0, 0],
    shR: [138, 69.8, -66.6], elR: 47, prR: 109.1, wrR: [58.5, -1.6], shL: [140.9, 104.6, -13.3], elL: 10, prL: 91.7, wrL: [95, -10],
  }),
  // the hands leave the floor and the arms stay long as the chest starts to lift
  key(1.44, sym({ hp: [36, 7, 0], kn: 0, an: -40, sh: [150, 25, 0], el: 25, pr: 20, wr: [85, 0] }), { pos: [1.53, 1.12, 0], rot: [0, 0, 221, -66], sp: [10, -1, 0], ch: [7, -1, 0], nk: [-7, 0, 0] }),
  // the hands push the floor away, the hips snap the legs down in a pike while the chest starts to lift
  key(1.52, sym({ hp: [56, 4, 0], kn: 0, an: -25, sh: [168, 15, 0], el: 8, pr: 0, wr: [10, 0] }), { pos: [1.64, 1.1, 0], rot: [0, 0, 252, -88], sp: [14, 0, 0], ch: [10, 0, 0], nk: [-4, 0, 0] }),
];
export const RO_CONTACTS: Contact[] = [
  { limb: 'fR', from: 0, to: 0.62, at: [-0.28, 0.08, 0.07], flat: true, turn: 40 },
  { limb: 'fL', from: 0, to: 0.86, at: [0.3, 0.08, -0.07], flat: true },
  // the front foot pushes away through the ball of the foot
  { limb: 'fL', from: 0.86, to: 1.04, at: [0.448, 0.022, -0.073], on: 'toes', y: 'floor' },
  { limb: 'hL', from: 0.98, to: 1.32, at: [0.98, 0.03, 0], flat: false },
  { limb: 'hR', from: 1.22, to: 1.38, at: [1.46, 0.03, 0], flat: false },
];

export const FLIPS: Motion[] = [
  {
    id: 'backflip',
    name: 'Backflip',
    view: 90,
    tilt: 6,
    speed: 0.45,
    still: 4,
    keys: [
      key(0, STAND, { hold: 0.35 }),
      // dip and swing the arms back
      key(0.62, STAND, sym({ hp: [72, 0, 0], kn: 88, an: 22, sh: [55, 180, 0], el: 12 }), {
        pos: [0, 0.72, -0.02],
        rot: [0, 18, 0, 0],
        sp: [8, 0, 0],
        nk: [4, 0, 0],
      }),
      // drive up: heels rise, arms swing forward and up
      key(0.82, STAND, sym({ hp: [30, 0, 0], kn: 34, an: -18, to: 30, sh: [120, 0, 0], el: 10 }), {
        pos: [0, 0.96, -0.04],
        rot: [0, 2, 0, 0],
        sp: [3, 0, 0],
        ch: [-4, 0, 0],
        nk: [-6, 0, 0],
      }),
      // jump straight up, arms drive overhead
      key(0.95, STAND, sym({ hp: [-4, 0, 0], kn: 0, an: -30, to: 10, sh: [170, 0, 0], el: 6 }), {
        pos: [0, 1.12, -0.05],
        rot: [0, -8, 0, 0],
        sp: [0, 0, 0],
        ch: [-8, 0, 0],
        nk: [-12, 0, 0],
        air: 0.5,
      }),
      // knees come up, rotation builds
      key(1.18, sym({ hp: [72, 0, 0], kn: 82, an: -30, sh: [150, 0, 0], el: 10 }), { rot: [0, -78, 0, 0], ch: [0, 0, 0], nk: [-16, 0, 0] }),
      // tight tuck through the inverted point
      key(1.38, TUCK, { rot: [0, -192, 0, 0], nk: [-6, 0, 0] }),
      // open toward the floor
      key(1.56, sym({ hp: [62, 0, 0], kn: 72, an: -10, sh: [100, 30, 0], el: 20, hd: 0.3 }), { rot: [0, -302, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] }),
      key(1.72, sym({ hp: [42, 0, 0], kn: 42, an: 12, sh: [82, 22, 0], el: 14 }), { pos: [0, 0.87, -0.36], rot: [0, -354, 0, 0], land: true }),
      // absorb the landing
      key(1.98, sym({ hp: [78, 0, 0], kn: 88, an: 26, sh: [78, 16, 0] }), { pos: [0, 0.72, -0.37], rot: [0, -342, 0, 0], sp: [10, 0, 0], nk: [-10, 0, 0] }),
      key(2.6, STAND, { pos: [0, 0.97, -0.37], rot: [0, -360, 0, 0], hold: 0.3 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.66, y: 'floor', flat: true },
      { limb: ['fL', 'fR'], from: 0.66, to: 0.84, y: 'floor', on: 'toes' },
      { limb: ['fL', 'fR'], from: 1.72, to: 2.9, y: 'floor', flat: true },
    ],
  },
  {
    // repeated jumps on the spot: dip, swing, knees to the chest at the top, open, soft landing
    id: 'tuck-jump',
    name: 'Tuck jump',
    view: 74,
    tilt: 6,
    loop: 'cycle',
    speed: 0.5,
    still: 5,
    keys: [
      key(0, STAND, { hold: 0.3 }),
      key(0.7, DIP),
      key(0.84, DRIVE),
      key(0.91, PUSH),
      key(0.95, LIFT, { air: 0.42 }),
      key(1.09, LIFT, sym({ hp: [40, 0, 0], kn: 50, an: -30, sh: [150, 4, 0], el: 14 }), { sp: [4, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] }),
      key(1.25, TUCK_UP),
      key(1.41, sym({ hp: [56, 0, 0], kn: 52, an: -24, to: 0, sh: [86, 10, 0], el: 30, hd: 0.3 }), { rot: [0, 4, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [0, 0, 0] }),
      key(1.57, TOUCH, { land: true }),
      key(1.65, CATCH),
      key(1.84, ABSORB),
      key(2.5, STAND),
    ],
    contacts: [
      ...feetFlat(0, 0.7),
      ...feetToes(0.7, 0.86),
      ...feetToes(1.57, 1.65),
      ...feetFlat(1.67, 2.5),
    ],
  },
  {
    // continuous arm-swing jumps from a loaded start: swing, push through the toes, stop the arms overhead
    id: 'arm-swing-jump',
    name: 'Arm-swing power jump',
    view: 76,
    tilt: 6,
    loop: 'cycle',
    speed: 0.5,
    still: 4,
    keys: [
      key(0, DIP, { hold: 0.3 }),
      key(0.44, DRIVE),
      key(0.51, PUSH),
      key(0.55, LIFT, { air: 0.45 }),
      key(0.86, STRETCH),
      key(1.18, TOUCH, sym({ sh: [150, 0, 0] }), { land: true }),
      key(1.26, CATCH, sym({ sh: [110, 0, 0] })),
      key(1.46, ABSORB, sym({ sh: [40, 0, 0], el: 14 })),
      key(1.86, DIP),
    ],
    contacts: [...feetFlat(0, 0.32), ...feetToes(0.34, 0.46), ...feetToes(1.18, 1.26), ...feetFlat(1.28, 1.86)],
  },
  {
    // a small two-foot jump, land on the balls of the feet into a quarter squat and freeze
    id: 'jump-stick',
    name: 'Jump and stick',
    view: 64,
    tilt: 8,
    loop: 'cycle',
    speed: 0.55,
    still: 7,
    keys: [
      key(0, STAND, { hold: 0.3 }),
      key(0.62, DIP, sym({ hp: [52, 0, 0], kn: 62, an: 16, sh: [-40, 0, 0] }), { pos: [0, 0.82, -0.08], rot: [0, 12, 0, 0] }),
      key(0.76, DRIVE, { pos: [0, 0.93, 0.05] }),
      key(0.83, PUSH, sym({ sh: [120, 0, 0] })),
      key(0.87, LIFT, sym({ sh: [130, 0, 0] }), { pos: [0, 1.06, 0.08], air: 0.12 }),
      key(1.22, TOUCH, sym({ sh: [100, 0, 0] }), { land: true }),
      key(1.3, CATCH, sym({ sh: [88, 0, 0] })),
      // the stick: quarter squat, knees over the toes, arms forward
      key(1.5, ABSORB, sym({ hp: [52, 0, 0], kn: 60, an: 16, sh: [84, 4, 0], el: 10 }), { pos: [0, 0.83, -0.08], rot: [0, 12, 0, 0], hold: 1.6 }),
      key(3.55, STAND),
    ],
    contacts: [...feetFlat(0, 0.66), ...feetToes(0.66, 0.79), ...feetToes(1.22, 1.31), ...feetFlat(1.33, 3.55)],
  },
  {
    // quick, stiff-ankled hops on the balls of the feet
    id: 'pogo-jump',
    name: 'Pogo jumps',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.5,
    still: 2,
    keys: pogoKeys(4),
    contacts: [0, 1, 2, 3].flatMap((i) => feetToes(i * POGO + 0.02, i * POGO + 0.07)).concat(feetToes(4 * POGO + 0.01, 4 * POGO + 0.02)),
  },
  {
    // step, hurdle, block, throw the arms and pop the hips, tight front tuck, open early and land in a squat
    id: 'front-flip',
    name: 'Front flip',
    view: 90,
    tilt: 6,
    speed: 0.45,
    still: 11,
    keys: [
      ...hurdle(0),
      // the block compresses a little while the arms start their throw
      key(1.12, STAND, sym({ hp: [24, 0, 0], kn: 26, an: 4, to: 10, sh: [176, 0, 0], el: 4 }), { pos: [0, 0.9, BLOCK_Z - 0.1], rot: [0, -6, 0, 0], ch: [-4, 0, 0] }),
      // drive up and forward through the toes, arms throwing forward
      key(1.22, STAND, sym({ hp: [22, 0, 0], kn: 24, an: -20, to: 30, sh: [150, 0, 0], el: 4 }), { pos: [0, 1.0, BLOCK_Z + 0.03], rot: [0, 10, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] }),
      // take-off: hips pop up behind, chest drops, arms thrown down in front
      key(1.28, STAND, sym({ hp: [14, 0, 0], kn: 0, an: -36, to: 24, sh: [132, 0, 0], el: 6 }), { pos: [0, 1.1, BLOCK_Z + 0.12], rot: [0, 22, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [8, 0, 0], air: 0.55 }),
      // knees drive in, rotation builds
      key(1.42, sym({ hp: [80, 0, 0], kn: 84, an: -30, sh: [70, 6, 0], el: 30, hd: 0.5 }), { rot: [0, 96, 0, 0], sp: [18, 0, 0], ch: [10, 0, 0], nk: [12, 0, 0] }),
      // tight tuck, hands on the shins: fastest through the top
      key(1.56, BALL, { rot: [0, 190, 0, 0] }),
      key(1.7, BALL, { rot: [0, 292, 0, 0], nk: [-2, 0, 0] }),
      // open toward the floor as it comes into view
      key(1.84, sym({ hp: [86, 4, 0], kn: 92, an: -12, sh: [84, 10, 0], el: 20, hd: 0.3 }), { rot: [0, 338, 0, 0], sp: [12, 0, 0], ch: [6, 0, 0], nk: [-14, 0, 0] }),
      // land in a squat, feet apart, arms forward, chest still turning down over the knees
      key(2.02, sym({ hp: [64, 10, -4], kn: 66, an: 14, sh: [88, 8, 0], el: 14 }), { pos: [0, 0.84, 0.56], rot: [0, 392, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-24, 0, 0], land: true }),
      key(2.26, sym({ hp: [102, 14, -8], kn: 120, an: 28, sh: [86, 8, 0], el: 10 }), { pos: [0, 0.5, 0.45], rot: [0, 390, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-24, 0, 0] }),
      key(2.95, STAND, { pos: [0, 0.98, 0.53], rot: [0, 360, 0, 0], hold: 0.3 }),
    ],
    contacts: [
      ...hurdleContacts(0),
      ...blockContacts(1.06, 1.17, 1.2),
      { limb: 'fL', from: 2.02, to: 3.25, at: [0.18, 0.08, 0.53], y: 'floor', flat: true },
      { limb: 'fR', from: 2.02, to: 3.25, at: [-0.18, 0.08, 0.53], y: 'floor', flat: true },
    ],
  },
  {
    // step into a split stance, punch the right arm up and over, pull the left down, tuck and turn sideways
    // (head to the left) through the frontal plane, spot the floor and land on both feet
    id: 'side-flip',
    name: 'Side flip',
    view: 'front',
    tilt: 6,
    speed: 0.45,
    still: 7,
    keys: [
      key(0, STAND_STEP, { pos: [0, 0.98, -0.75], hold: 0.3 }),
      // the left foot steps forward into the block, arms swing back
      key(0.56, STAND, { pos: [0.02, 0.92, -0.52], rot: [0, 6, 0, 0], hpL: [26, 0, 0], knL: 26, anL: 6, hpR: [-14, 0, 0], knR: 16, anR: -10, toR: 20, shL: [-30, 0, 0], shR: [-30, 0, 0], elL: 12, elR: 12 }),
      // dip into the angled block, shoulders turned a little to the right, arms back
      key(0.76, STAND, { pos: [0.02, 0.8, -0.5], rot: [-10, 14, 0, 0], sp: [6, 0, -6], ch: [2, 0, -8], nk: [0, 0, 6], hpL: [62, 0, 0], knL: 74, anL: 20, hpR: [26, 0, 0], knR: 58, anR: -8, toR: 30, shL: [-50, 0, 0], shR: [-50, 0, 0], elL: 14, elR: 14 }),
      // drive off both feet, right arm punching up, left arm coming through low
      key(0.92, STAND, { pos: [0.0, 1.0, -0.46], rot: [-4, 4, 6, 0], sp: [2, 4, 0], ch: [0, 4, 0], nk: [0, 0, 0], hpL: [24, 0, 0], knL: 28, anL: -18, toL: 28, hpR: [8, 0, 0], knR: 22, anR: -24, toR: 30, shL: [60, 30, 0], shR: [140, 10, 0], elL: 20, elR: 10 }),
      // take-off: tall, off the toes, right arm over the head, left arm pulled down, the turn starts
      key(1.0, STAND, sym({ kn: 0, an: -36, to: 20 }), { pos: [0.0, 1.1, -0.45], rot: [0, 0, 18, 0], sp: [0, 8, 0], ch: [0, 8, 0], nk: [0, 10, 0], hpL: [6, 0, 0], hpR: [-2, 0, 0], shL: [30, 60, 0], shR: [176, -10, 0], elL: 30, elR: 6, air: 0.5 }),
      // knees come up as the body tips onto its side
      key(1.14, sym({ hp: [70, 4, 0], kn: 80, an: -30, sh: [70, 20, 0], el: 50, hd: 0.5 }), { rot: [0, 4, 86, 0], sp: [14, 6, 0], ch: [8, 4, 0], nk: [8, 8, 0] }),
      // tight tuck through the upside-down point
      key(1.28, BALL, { rot: [0, 6, 180, 0] }),
      key(1.42, BALL, { rot: [0, 4, 272, 0], nk: [2, 0, 0] }),
      // open and spot the floor
      key(1.56, sym({ hp: [70, 6, 0], kn: 76, an: -10, sh: [80, 40, 0], el: 24, hd: 0.3 }), { rot: [0, 4, 326, 0], sp: [10, -2, 0], ch: [4, -2, 0], nk: [-8, -6, 0] }),
      key(1.7, sym({ hp: [42, 12, -4], kn: 44, an: 10, sh: [86, 40, 0], el: 16 }), { pos: [0.12, 0.88, -0.45], rot: [0, 6, 352, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0], land: true }),
      key(1.94, sym({ hp: [76, 12, -6], kn: 88, an: 24, sh: [80, 36, 0], el: 14 }), { pos: [0.12, 0.72, -0.5], rot: [0, 16, 358, 0], sp: [10, 0, 0], ch: [2, 0, 0], nk: [-12, 0, 0] }),
      key(2.6, STAND, { pos: [0.12, 0.98, -0.45], rot: [0, 0, 360, 0], hold: 0.3 }),
    ],
    contacts: [
      { limb: 'fR', from: 0, to: 0.7, at: [-0.12, 0.08, -0.75], y: 'floor', flat: true },
      { limb: 'fR', from: 0.7, to: 0.9, at: [-0.12, 0.022, -0.6], y: 'floor', on: 'toes' },
      { limb: 'fL', from: 0, to: 0.22, at: [0.12, 0.08, -0.75], y: 'floor', flat: true },
      { limb: 'fL', from: 0.5, to: 0.8, at: [0.12, 0.08, -0.32], y: 'floor', flat: true },
      { limb: 'fL', from: 0.8, to: 0.9, at: [0.12, 0.022, -0.17], y: 'floor', on: 'toes' },
      { limb: 'fL', from: 1.7, to: 2.9, at: [0.27, 0.08, -0.45], y: 'floor', flat: true },
      { limb: 'fR', from: 1.7, to: 2.9, at: [-0.03, 0.08, -0.45], y: 'floor', flat: true },
    ],
  },
  {
    // on a trampoline: one settling bounce, a big rise, two tucked turns (seeing the bed in between), open and land
    id: 'double-backflip',
    name: 'Double backflip',
    view: 90,
    tilt: 4,
    speed: 0.42,
    still: 9,
    props: [{ kind: 'trampoline' }],
    keys: [
      key(0, STAND, { hold: 0.2 }),
      // sink into the bed with the arms swinging down and back
      key(0.5, DIP, sym({ hp: [52, 0, 0], kn: 64, an: 16 }), { pos: [0, 0.83, -0.08], rot: [0, 12, 0, 0] }),
      key(0.66, PUSH, { pos: [0, 1.03, 0.07] }),
      // launched: tall, arms stopped overhead, chest up
      key(0.72, LIFT, { pos: [0, 1.12, 0.06], rot: [0, -6, 0, 0], ch: [-8, 0, 0], nk: [-10, 0, 0], air: 1.3 }),
      key(0.88, STRETCH, sym({ hp: [40, 0, 0], kn: 50, sh: [160, 0, 0] }), { rot: [0, -60, 0, 0], nk: [-12, 0, 0] }),
      // first turn in a tight ball
      key(1.02, BALL, { rot: [0, -170, 0, 0] }),
      key(1.16, BALL, { rot: [0, -300, 0, 0] }),
      // the bed comes into view after the first turn: stay tight
      key(1.3, BALL, { rot: [0, -425, 0, 0], nk: [4, 0, 0] }),
      key(1.44, BALL, { rot: [0, -550, 0, 0] }),
      key(1.57, sym({ hp: [96, 0, 0], kn: 104, an: -20, sh: [86, 20, 0], el: 40, hd: 0.4 }), { rot: [0, -640, 0, 0], sp: [14, 0, 0], ch: [6, 0, 0], nk: [-6, 0, 0] }),
      // open and find the bed
      key(1.7, sym({ hp: [56, 0, 0], kn: 62, an: -6, sh: [100, 26, 0], el: 20, hd: 0.3 }), { rot: [0, -690, 0, 0], sp: [8, 0, 0], ch: [2, 0, 0], nk: [-8, 0, 0] }),
      key(1.84, sym({ hp: [36, 0, 0], kn: 38, an: 10, sh: [92, 24, 0], el: 14 }), { pos: [0, 0.89, -0.2], rot: [0, -712, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
      key(2.08, sym({ hp: [74, 0, 0], kn: 86, an: 24, sh: [78, 18, 0], el: 14 }), { pos: [0, 0.73, -0.3], rot: [0, -704, 0, 0], sp: [10, 0, 0], nk: [-10, 0, 0] }),
      key(2.72, STAND, { pos: [0, 0.98, -0.2], rot: [0, -720, 0, 0], hold: 0.3 }),
    ],
    contacts: [
      ...feetFlat(0, 0.46),
      ...feetToes(0.48, 0.62),
      { limb: 'fL', from: 1.84, to: 3.02, at: [0.12, 0.08, -0.2], y: 'floor', flat: true },
      { limb: 'fR', from: 1.84, to: 3.02, at: [-0.12, 0.08, -0.2], y: 'floor', flat: true },
    ],
  },
  {
    // walk in, last step on the right (kicking) leg, left foot onto the wall, push up and away while the right leg
    // and both arms swing up, lean back into a tucked backflip and land facing the wall
    id: 'wall-flip',
    name: 'Wall flip',
    view: 90,
    tilt: 6,
    speed: 0.45,
    still: 8,
    props: [{ kind: 'wall', z: 0.79 }],
    keys: [
      key(0, STAND_STEP, { pos: [0, 0.98, -0.62], hold: 0.25 }),
      // right foot steps in, arms swing back
      key(0.5, STAND, { pos: [0.0, 0.95, -0.26], rot: [0, 4, 0, 0], hpR: [18, 0, 0], knR: 10, anR: 6, hpL: [-2, 0, 0], knL: 56, anL: -30, toL: 60, shL: [-30, 0, 0], shR: [-30, 0, 0], elL: 12, elR: 12 }),
      // weight over the right foot, the left foot lifts toward the wall, arms low behind
      key(0.68, STAND, { pos: [0.0, 0.93, -0.06], rot: [0, 6, 0, 0], hpR: [10, 0, 0], knR: 24, anR: 12, hpL: [70, 0, 0], knL: 90, anL: 10, toL: 0, shL: [-46, 0, 0], shR: [-46, 0, 0], elL: 14, elR: 14 }),
      // left foot on the wall at knee height, right leg loads
      key(0.84, STAND, { pos: [0.0, 0.95, 0.02], rot: [0, 0, 0, 0], sp: [2, 0, 0], hpR: [22, 0, 0], knR: 54, anR: -26, toR: 36, hpL: [76, 0, 0], knL: 84, anL: 30, toL: 40, shL: [40, 0, 0], shR: [40, 0, 0], elL: 14, elR: 14 }),
      // the wall leg starts to straighten, the right knee drives up, arms swinging through
      key(0.92, STAND, { pos: [0.0, 1.03, 0.01], rot: [0, -10, 0, 0], sp: [0, 0, 0], ch: [-6, 0, 0], nk: [-10, 0, 0], hpR: [62, 0, 0], knR: 96, anR: -24, toR: 10, hpL: [52, 0, 0], knL: 48, anL: 14, toL: 30, shL: [120, 0, 0], shR: [120, 0, 0], elL: 8, elR: 8 }),
      // push away up the wall: chest lifts and leans back, arms stop overhead, right knee high
      key(1.0, STAND, { pos: [0.0, 1.14, -0.04], rot: [0, -28, 0, 0], sp: [0, 0, 0], ch: [-10, 0, 0], nk: [-16, 0, 0], hpR: [100, 0, 0], knR: 110, anR: -30, toR: 0, hpL: [30, 0, 0], knL: 40, anL: -20, toL: 20, shL: [168, 0, 0], shR: [168, 0, 0], elL: 6, elR: 6, air: 0.45 }),
      // over the top: the wall leg folds in to join the tuck
      key(1.1, sym({ hp: [96, 0, 0], kn: 108, an: -30, sh: [150, 0, 0], el: 14, hd: 0.4 }), { rot: [0, -72, 0, 0], sp: [8, 0, 0], ch: [0, 0, 0], nk: [-16, 0, 0], hpL: [70, 0, 0], knL: 110 }),
      key(1.2, BALL, { rot: [0, -142, 0, 0], nk: [-8, 0, 0] }),
      key(1.32, BALL, { rot: [0, -222, 0, 0], nk: [-4, 0, 0] }),
      // open, eyes on the floor
      key(1.48, sym({ hp: [64, 0, 0], kn: 74, an: -10, sh: [100, 30, 0], el: 20, hd: 0.3 }), { rot: [0, -305, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] }),
      key(1.68, sym({ hp: [40, 0, 0], kn: 42, an: 12, sh: [84, 22, 0], el: 14 }), { pos: [0, 0.88, -0.5], rot: [0, -352, 0, 0], sp: [4, 0, 0], nk: [-6, 0, 0], land: true }),
      key(1.92, sym({ hp: [76, 0, 0], kn: 86, an: 24, sh: [78, 16, 0] }), { pos: [0, 0.73, -0.6], rot: [0, -344, 0, 0], sp: [10, 0, 0], nk: [-10, 0, 0] }),
      key(2.55, STAND, { pos: [0, 0.98, -0.5], rot: [0, -360, 0, 0], hold: 0.3 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.26, at: [0.12, 0.08, -0.62], y: 'floor', flat: true },
      { limb: 'fL', from: 0.26, to: 0.4, at: [0.12, 0.022, -0.47], y: 'floor', on: 'toes' },
      { limb: 'fR', from: 0, to: 0.18, at: [-0.12, 0.08, -0.62], y: 'floor', flat: true },
      { limb: 'fR', from: 0.46, to: 0.8, at: [-0.11, 0.08, -0.08], y: 'floor', flat: true },
      { limb: 'fR', from: 0.8, to: 0.84, at: [-0.11, 0.022, 0.07], y: 'floor', on: 'toes' },
      // the jump foot flat against the wall, toes up, a little below hip height
      { limb: 'fL', from: 0.84, to: 0.92, at: [0.1, 0.52, 0.71], flat: true, face: [0, 0, -1] },
      { limb: 'fL', from: 1.68, to: 2.85, at: [0.12, 0.08, -0.5], y: 'floor', flat: true },
      { limb: 'fR', from: 1.68, to: 2.85, at: [-0.12, 0.08, -0.5], y: 'floor', flat: true },
    ],
  },
  {
    // walk in, hop into a two-foot block just ahead of the hips, turn the forward speed into a tall straight jump
    // and land close to where the feet blocked
    id: 'block-jump',
    name: 'Block jump',
    view: 90,
    tilt: 6,
    speed: 0.48,
    still: 9,
    keys: [
      ...hurdle(0),
      key(1.12, STAND, sym({ hp: [24, 0, 0], kn: 26, an: 4, to: 10, sh: [176, 0, 0], el: 4 }), { pos: [0, 0.9, BLOCK_Z - 0.1], rot: [0, -6, 0, 0], ch: [-4, 0, 0] }),
      key(1.22, STAND, sym({ hp: [18, 0, 0], kn: 24, an: -20, to: 30, sh: [160, 0, 0], el: 4 }), { pos: [0, 1.0, BLOCK_Z + 0.02], rot: [0, 2, 0, 0], sp: [2, 0, 0], ch: [-2, 0, 0], nk: [-4, 0, 0] }),
      key(1.28, LIFT, { pos: [0, 1.1, BLOCK_Z + 0.08], rot: [0, -2, 0, 0], air: 0.36 }),
      key(1.58, STRETCH, { rot: [0, 0, 0, 0] }),
      key(1.86, shift(TOUCH, 0, 0, BLOCK_Z + 0.12), { land: true }),
      key(1.94, shift(CATCH, 0, 0, BLOCK_Z + 0.12)),
      key(2.14, shift(ABSORB, 0, 0, BLOCK_Z + 0.12)),
      key(2.8, shift(STAND, 0, 0, BLOCK_Z + 0.12), { hold: 0.3 }),
    ],
    contacts: [
      ...hurdleContacts(0),
      ...blockContacts(1.06, 1.17, 1.2),
      ...feetToes(1.86, 1.94, BLOCK_Z + 0.12),
      ...feetFlat(1.96, 3.1, BLOCK_Z + 0.12),
    ],
  },
  {
    // a backflip with a flash kick: one leg kicks straight up past the face as the body goes back, the other tucks,
    // the legs scissor back together and both feet land
    id: 'flash-kick',
    name: 'Flash kick',
    view: 90,
    tilt: 6,
    speed: 0.45,
    still: 5,
    keys: [
      key(0, STAND, { hold: 0.35 }),
      key(0.62, STAND, sym({ hp: [72, 0, 0], kn: 88, an: 22, sh: [-55, 0, 0], el: 12 }), { pos: [0, 0.72, -0.02], rot: [0, 18, 0, 0], sp: [8, 0, 0], nk: [4, 0, 0] }),
      key(0.82, STAND, sym({ hp: [30, 0, 0], kn: 34, an: -18, to: 30, sh: [120, 0, 0], el: 10 }), { pos: [0, 0.96, -0.04], rot: [0, 2, 0, 0], sp: [3, 0, 0], ch: [-4, 0, 0], nk: [-6, 0, 0] }),
      key(0.95, STAND, sym({ hp: [-4, 0, 0], kn: 0, an: -30, to: 10, sh: [170, 0, 0], el: 6 }), { pos: [0, 1.12, -0.05], rot: [0, -8, 0, 0], sp: [0, 0, 0], ch: [-8, 0, 0], nk: [-12, 0, 0], air: 0.5 }),
      // the right leg kicks straight up, the left knee comes in
      key(1.16, sym({ sh: [150, 10, 0], el: 10, hd: 0.3 }), { rot: [0, -72, 0, 0], hpR: [118, 0, 0], knR: 0, anR: -36, hpL: [70, 0, 0], knL: 90, anL: -30, sp: [4, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0] }),
      // split over the top
      key(1.36, sym({ sh: [120, 30, 0], el: 20, hd: 0.4 }), { rot: [0, -190, 0, 0], hpR: [140, 0, 0], knR: 4, anR: -36, hpL: [96, 0, 0], knL: 120, anL: -30, sp: [10, 0, 0], ch: [4, 0, 0], nk: [-6, 0, 0] }),
      // legs scissor together and open toward the floor
      key(1.56, sym({ hp: [62, 0, 0], kn: 66, an: -10, sh: [100, 30, 0], el: 20, hd: 0.3 }), { rot: [0, -302, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] }),
      key(1.72, sym({ hp: [42, 0, 0], kn: 42, an: 12, sh: [82, 22, 0], el: 14 }), { pos: [0, 0.87, -0.36], rot: [0, -354, 0, 0], land: true }),
      key(1.98, sym({ hp: [78, 0, 0], kn: 88, an: 26, sh: [78, 16, 0] }), { pos: [0, 0.72, -0.37], rot: [0, -342, 0, 0], sp: [10, 0, 0], nk: [-10, 0, 0] }),
      key(2.6, STAND, { pos: [0, 0.97, -0.37], rot: [0, -360, 0, 0], hold: 0.3 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.66, y: 'floor', flat: true },
      { limb: ['fL', 'fR'], from: 0.66, to: 0.84, y: 'floor', on: 'toes' },
      { limb: ['fL', 'fR'], from: 1.72, to: 2.9, y: 'floor', flat: true },
    ],
  },
  {
    // a two-foot jump with a straight-leg kick at the top, hands reaching to meet the foot
    id: 'jump-kick',
    name: 'Jump kick',
    view: 70,
    tilt: 6,
    speed: 0.5,
    still: 5,
    keys: [
      key(0, STAND, { hold: 0.3 }),
      key(0.7, DIP),
      key(0.84, DRIVE),
      key(0.91, PUSH),
      key(0.95, LIFT, { air: 0.34 }),
      key(1.12, LIFT, { hpR: [92, 0, 0], knR: 10, anR: -34, hpL: [30, 0, 0], knL: 50, anL: -30, shL: [96, 0, 0], shR: [70, 20, 0], elL: 6, elR: 20, sp: [10, 0, 0], ch: [6, 0, 0], nk: [4, 0, 0] }),
      key(1.26, LIFT, { hpR: [112, 0, 0], knR: 2, anR: -36, hpL: [36, 0, 0], knL: 60, anL: -30, shL: [104, 0, 0], shR: [60, 30, 0], elL: 4, elR: 24, sp: [14, 0, 0], ch: [8, 0, 0], nk: [6, 0, 0] }),
      key(1.4, sym({ hp: [30, 0, 0], kn: 30, an: -24, to: 0, sh: [90, 10, 0], el: 20, hd: 0.3 }), { rot: [0, 4, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [0, 0, 0] }),
      key(1.53, TOUCH, { land: true }),
      key(1.61, CATCH),
      key(1.8, ABSORB),
      key(2.45, STAND),
    ],
    contacts: [...feetFlat(0, 0.7), ...feetToes(0.7, 0.86), ...feetToes(1.53, 1.61), ...feetFlat(1.63, 2.45)],
  },
  {
    // dip, swing and jump up onto a knee-high box, knees pulled up, land soft and stand tall on top
    id: 'box-jump',
    name: 'Box jump',
    view: 70,
    tilt: 6,
    speed: 0.5,
    still: 5,
    // the box's front edge sits about 0.22 m ahead of the toes; the feet land in the middle of its top
    props: [{ kind: 'box', z: 0.66 }],
    keys: [
      key(0, STAND, { hold: 0.3 }),
      key(0.7, DIP),
      key(0.84, DRIVE),
      key(0.91, PUSH),
      key(0.95, LIFT, { pos: [0, 1.09, 0.1], air: 0.14 }),
      // the heels snap up under the hips straight after take-off, so the toes rise clear of the box edge
      key(1.05, sym({ hp: [52, 0, 0], kn: 104, an: -26, to: 0, sh: [150, 4, 0], el: 10, hd: 0.2 }), { rot: [0, 2, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-4, 0, 0] }),
      // knees high over the edge, arms swinging down in front, feet flexing for the landing
      key(1.2, sym({ hp: [84, 0, 0], kn: 104, an: -4, to: 0, sh: [104, 6, 0], el: 14, hd: 0.25 }), { rot: [0, 8, 0, 0], sp: [8, 0, 0], ch: [2, 0, 0], nk: [-6, 0, 0] }),
      key(1.34, sym({ hp: [62, 0, 0], kn: 70, an: 4, to: 0, sh: [100, 6, 0], el: 14, hd: 0.25 }), { rot: [0, 8, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-6, 0, 0] }),
      key(1.44, shift(CATCH, 0, 0.45, 0.56), { land: true }),
      key(1.68, shift(ABSORB, 0, 0.45, 0.56)),
      key(2.4, shift(STAND, 0, 0.45, 0.56), { hold: 0.3 }),
    ],
    contacts: [
      ...feetFlat(0, 0.7),
      ...feetToes(0.7, 0.86),
      { limb: 'fL', from: 1.44, to: 2.7, at: [0.12, 0, 0.56], y: 'surface', flat: true },
      { limb: 'fR', from: 1.44, to: 2.7, at: [-0.12, 0, 0.56], y: 'surface', flat: true },
    ],
  },
  {
    // one step, take off from the left foot while the right leg and both arms swing back and up,
    // hips pop over, tuck right after leaving the floor and open to land on both feet
    id: 'webster',
    name: 'Webster',
    view: 90,
    tilt: 6,
    speed: 0.45,
    still: 7,
    keys: [
      key(0, STAND_STEP, { pos: [0, 0.98, -0.95], hold: 0.25 }),
      // step: the left heel lands ahead, arms rise in front
      key(0.48, STAND, { pos: [0.01, 0.94, -0.72], rot: [0, 4, 0, 0], hpL: [24, 0, 0], knL: 8, anL: 6, hpR: [-14, 0, 0], knR: 46, anR: -20, toR: 54, shL: [110, 0, 0], shR: [110, 0, 0], elL: 10, elR: 10 }),
      // load the left leg, chest starts down, arms overhead
      key(0.64, STAND, { pos: [0.0, 0.88, -0.52], rot: [0, 22, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [4, 0, 0], hpL: [48, 0, 0], knL: 56, anL: 18, toL: 0, hpR: [-28, 0, 0], knR: 40, anR: -30, toR: 40, shL: [170, 0, 0], shR: [170, 0, 0], elL: 4, elR: 4 }),
      // drive up through the left leg, the right leg swinging up behind
      key(0.8, STAND, { pos: [0.0, 0.95, -0.27], rot: [0, 50, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], nk: [10, 0, 0], hpL: [52, 0, 0], knL: 34, anL: -20, toL: 50, hpR: [-52, 0, 0], knR: 24, anR: -30, toR: 10, shL: [150, 0, 0], shR: [150, 0, 0], elL: 6, elR: 6 }),
      // take-off from the toes of the left foot, the right leg whips up behind, head drops
      key(0.84, STAND, { pos: [0.0, 0.99, -0.22], rot: [0, 54, 0, 0], sp: [12, 0, 0], ch: [8, 0, 0], nk: [16, 0, 0], hpL: [44, 0, 0], knL: 12, anL: -32, toL: 46, hpR: [-70, 0, 0], knR: 10, anR: -30, toR: 0, shL: [120, 0, 0], shR: [120, 0, 0], elL: 6, elR: 6, air: 0.5 }),
      key(0.94, sym({ sh: [80, 10, 0], el: 40, hd: 0.5 }), { rot: [0, 132, 0, 0], hpL: [86, 0, 0], knL: 104, anL: -30, hpR: [30, 0, 0], knR: 70, anR: -30, sp: [18, 0, 0], ch: [10, 0, 0], nk: [12, 0, 0] }),
      key(1.08, BALL, { rot: [0, 222, 0, 0] }),
      key(1.22, BALL, { rot: [0, 300, 0, 0], nk: [-2, 0, 0] }),
      key(1.36, sym({ hp: [86, 4, 0], kn: 92, an: -12, sh: [84, 10, 0], el: 20, hd: 0.3 }), { rot: [0, 340, 0, 0], sp: [12, 0, 0], ch: [6, 0, 0], nk: [-14, 0, 0] }),
      key(1.52, sym({ hp: [64, 10, -4], kn: 66, an: 14, sh: [88, 8, 0], el: 14 }), { pos: [0, 0.84, 0.52], rot: [0, 392, 0, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-24, 0, 0], land: true }),
      key(1.76, sym({ hp: [102, 14, -8], kn: 120, an: 28, sh: [86, 8, 0], el: 10 }), { pos: [0, 0.5, 0.41], rot: [0, 390, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-24, 0, 0] }),
      key(2.45, STAND, { pos: [0, 0.98, 0.49], rot: [0, 360, 0, 0], hold: 0.3 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.24, at: [0.12, 0.08, -0.95], y: 'floor', flat: true },
      { limb: 'fR', from: 0, to: 0.34, at: [-0.12, 0.08, -0.95], y: 'floor', flat: true },
      { limb: 'fR', from: 0.34, to: 0.43, at: [-0.12, 0.022, -0.8], y: 'floor', on: 'toes' },
      { limb: 'fL', from: 0.48, to: 0.68, at: [0.1, 0.08, -0.6], y: 'floor', flat: true },
      { limb: 'fL', from: 0.68, to: 0.8, at: [0.1, 0.022, -0.45], y: 'floor', on: 'toes' },
      { limb: 'fL', from: 1.52, to: 2.75, at: [0.18, 0.08, 0.49], y: 'floor', flat: true },
      { limb: 'fR', from: 1.52, to: 2.75, at: [-0.18, 0.08, 0.49], y: 'floor', flat: true },
    ],
  },
  {
    // step onto the left foot, swing the right leg up and over as the chest stays up and the hips go back,
    // a backward somersault off one leg; the kicking foot lands first and the other follows
    id: 'cheat-gainer',
    name: 'Gainer off one leg',
    view: 90,
    tilt: 6,
    speed: 0.45,
    still: 5,
    keys: [
      key(0, STAND_STEP, { pos: [0, 0.98, -0.3], hold: 0.25 }),
      // step, arms swinging back
      key(0.5, STAND, { pos: [0.01, 0.94, -0.12], rot: [0, 4, 0, 0], hpL: [24, 0, 0], knL: 8, anL: 6, hpR: [-2, 0, 0], knR: 50, anR: -16, toR: 56, shL: [-40, 0, 0], shR: [-40, 0, 0], elL: 10, elR: 10 }),
      // plant: the left knee loads, the right leg swings through, arms come forward
      key(0.66, STAND, { pos: [0.0, 0.9, 0.04], rot: [0, -2, 0, 0], hpL: [20, 0, 0], knL: 40, anL: 18, toL: 0, hpR: [46, 0, 0], knR: 90, anR: 0, toR: 0, shL: [60, 0, 0], shR: [60, 0, 0], elL: 10, elR: 10, sp: [2, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] }),
      key(0.74, STAND, { pos: [0.0, 0.94, 0.06], rot: [0, -10, 0, 0], hpL: [20, 0, 0], knL: 48, anL: -6, toL: 26, hpR: [80, 0, 0], knR: 40, anR: -20, toR: 0, shL: [130, 0, 0], shR: [130, 0, 0], elL: 8, elR: 8, sp: [0, 0, 0], ch: [-6, 0, 0], nk: [-8, 0, 0] }),
      // take-off: the right leg kicks up high, arms drive overhead, chest up, hips back
      key(0.8, STAND, { pos: [0.0, 1.0, 0.06], rot: [0, -16, 0, 0], hpL: [4, 0, 0], knL: 22, anL: -32, toL: 30, hpR: [110, 0, 0], knR: 6, anR: -30, shL: [170, 0, 0], shR: [170, 0, 0], elL: 6, elR: 6, sp: [0, 0, 0], ch: [-10, 0, 0], nk: [-14, 0, 0], air: 0.42 }),
      key(0.96, sym({ sh: [150, 10, 0], el: 10, hd: 0.3 }), { rot: [0, -92, 0, 0], hpR: [146, 0, 0], knR: 12, anR: -36, hpL: [74, 0, 0], knL: 96, anL: -30, sp: [6, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0] }),
      key(1.12, sym({ sh: [110, 30, 0], el: 20, hd: 0.4 }), { rot: [0, -196, 0, 0], hpR: [120, 0, 0], knR: 40, anR: -36, hpL: [116, 0, 0], knL: 128, anL: -30, sp: [12, 0, 0], ch: [6, 0, 0], nk: [-6, 0, 0] }),
      // the kicking leg reaches for the floor first
      key(1.28, sym({ sh: [100, 30, 0], el: 20, hd: 0.3 }), { rot: [0, -292, 0, 0], hpR: [56, 0, 0], knR: 24, anR: -10, hpL: [98, 0, 0], knL: 110, anL: -20, sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] }),
      key(1.42, STAND, { pos: [0, 0.9, -0.24], rot: [0, -344, 0, 0], hpR: [30, 0, 0], knR: 34, anR: 10, toR: 0, hpL: [70, 0, 0], knL: 96, anL: 12, shL: [86, 24, 0], shR: [86, 24, 0], elL: 14, elR: 14, sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
      key(1.5, STAND, { pos: [0, 0.83, -0.28], rot: [0, -349, 0, 0], hpR: [46, 0, 0], knR: 56, anR: 18, hpL: [44, 0, 0], knL: 56, anL: 14, toL: 0, shL: [80, 18, 0], shR: [80, 18, 0], elL: 14, elR: 14, sp: [8, 0, 0], nk: [-8, 0, 0] }),
      key(1.86, sym({ hp: [70, 0, 0], kn: 84, an: 24, to: 0, sh: [76, 14, 0], el: 14 }), { pos: [0, 0.73, -0.36], rot: [0, -344, 0, 0], sp: [10, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
      key(2.5, STAND, { pos: [0, 0.98, -0.3], rot: [0, -360, 0, 0], hold: 0.3 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.24, at: [0.12, 0.08, -0.3], y: 'floor', flat: true },
      { limb: 'fR', from: 0, to: 0.34, at: [-0.12, 0.08, -0.3], y: 'floor', flat: true },
      { limb: 'fR', from: 0.34, to: 0.45, at: [-0.12, 0.022, -0.15], y: 'floor', on: 'toes' },
      { limb: 'fL', from: 0.5, to: 0.66, at: [0.1, 0.08, 0.1], y: 'floor', flat: true },
      { limb: 'fL', from: 0.66, to: 0.79, at: [0.1, 0.022, 0.25], y: 'floor', on: 'toes' },
      { limb: 'fR', from: 1.42, to: 2.8, at: [-0.12, 0.08, -0.26], y: 'floor', flat: true },
      { limb: 'fL', from: 1.5, to: 2.8, at: [0.12, 0.08, -0.32], y: 'floor', flat: true },
    ],
  },
  {
    // hands on a waist-high box, jump so the hips lift high behind while the shoulders stay over the hands, land back
    id: 'hip-pop',
    name: 'Hip pop on a box',
    view: 80,
    tilt: 6,
    speed: 0.5,
    still: 4,
    props: [{ kind: 'box', z: 0.5, h: 0.9, w: 0.6, d: 0.5 }],
    keys: [
      // standing with straight arms on the box top, slight forward lean
      key(0, STAND, { pos: [0, 0.95, 0.0], rot: [0, 20, 0, 0], hpL: [6, 0, 0], hpR: [6, 0, 0], shL: [70, 0, 0], shR: [70, 0, 0], elL: 0, elR: 0, hdL: 0, hdR: 0, wrL: [70, 0], wrR: [70, 0], nk: [-10, 0, 0], hold: 0.3 }),
      key(0.62, STAND, sym({ hp: [56, 0, 0], kn: 70, an: 22, sh: [62, 0, 0], el: 4, hd: 0 }), { pos: [0, 0.78, -0.08], rot: [0, 30, 0, 0], sp: [6, 0, 0], nk: [-12, 0, 0], wrL: [70, 0], wrR: [70, 0] }),
      key(0.78, STAND, sym({ hp: [34, 0, 0], kn: 22, an: -24, to: 50, sh: [70, 0, 0], el: 0, hd: 0 }), { pos: [0, 0.98, 0.0], rot: [0, 36, 0, 0], sp: [4, 0, 0], nk: [-12, 0, 0], wrL: [70, 0], wrR: [70, 0] }),
      // hips pop up behind the shoulders, legs together, feet off the floor
      key(0.86, STAND, sym({ hp: [16, 0, 0], kn: 26, an: -30, to: 40, sh: [84, 0, 0], el: 0, hd: 0 }), { pos: [0, 1.06, 0.02], rot: [0, 50, 0, 0], sp: [4, 0, 0], nk: [-14, 0, 0], wrL: [76, 0], wrR: [76, 0], air: 0.13 }),
      key(1.04, sym({ hp: [36, 0, 0], kn: 8, an: -36, to: 0, sh: [100, 0, 0], el: 10, hd: 0 }), { pos: [0, 1.16, -0.04], rot: [0, 72, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-16, 0, 0], wrL: [82, 0], wrR: [82, 0] }),
      key(1.24, STAND, sym({ hp: [32, 0, 0], kn: 24, an: -18, to: 30, sh: [74, 0, 0], el: 0, hd: 0 }), { pos: [0, 0.97, 0.0], rot: [0, 34, 0, 0], sp: [4, 0, 0], nk: [-12, 0, 0], wrL: [70, 0], wrR: [70, 0], land: true }),
      key(1.42, STAND, sym({ hp: [50, 0, 0], kn: 60, an: 20, to: 0, sh: [64, 0, 0], el: 2, hd: 0 }), { pos: [0, 0.82, -0.06], rot: [0, 30, 0, 0], sp: [6, 0, 0], nk: [-12, 0, 0], wrL: [70, 0], wrR: [70, 0] }),
      key(2.0, STAND, { pos: [0, 0.95, 0.0], rot: [0, 20, 0, 0], hpL: [6, 0, 0], hpR: [6, 0, 0], shL: [70, 0, 0], shR: [70, 0, 0], elL: 0, elR: 0, hdL: 0, hdR: 0, wrL: [70, 0], wrR: [70, 0], nk: [-10, 0, 0] }),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 2.0, at: [0.2, 0.93, 0.33], flat: true },
      { limb: 'hR', from: 0, to: 2.0, at: [-0.2, 0.93, 0.33], flat: true },
      ...feetFlat(0, 0.64, -0.2),
      ...feetToes(0.64, 0.78, -0.2),
      ...feetToes(1.24, 1.32, -0.2),
      ...feetFlat(1.34, 2.0, -0.2),
    ],
  },
];

// round-off, then the rebound punches straight up and back into a tucked backflip, travelling on along +x
FLIPS.push({
  id: 'round-off-backflip',
  name: 'Round-off backflip',
  view: 'front',
  tilt: 8,
  speed: 0.45,
  still: 12,
  keys: [
    ...RO_KEYS,
    // both feet land together a little ahead of the hips, legs nearly straight, arms by the ears, chest up
    key(1.62, sym({ hp: [22, 4, 0], kn: 20, an: 6, to: 0, sh: [168, 14, 0], el: 6, pr: 0, wr: [10, 0], hd: 0.15 }), { pos: [1.75, 0.975, 0], rot: [0, 0, 338, -90], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-2, 0, 0] }),
    // the rebound: a short, stiff block, the body rotating back over the feet
    key(1.69, sym({ hp: [24, 4, 0], kn: 28, an: 12, to: 10, sh: [172, 12, 0], el: 4 }), { pos: [1.83, 0.945, 0], rot: [0, 0, 350, -90], sp: [2, 0, 0], ch: [-2, 0, 0], nk: [-6, 0, 0] }),
    // take-off: tall off the toes, arms stopped overhead, chest lifted, already turning backward
    key(1.77, sym({ hp: [-2, 4, 0], kn: 0, an: -34, to: 20, sh: [174, 8, 0], el: 4 }), { pos: [1.92, 1.1, 0], rot: [0, 0, 366, -90], sp: [0, 0, 0], ch: [-8, 0, 0], nk: [-12, 0, 0], air: 0.55 }),
    // knees drive up, the rotation builds
    key(1.92, sym({ hp: [76, 2, 0], kn: 86, an: -30, sh: [150, 10, 0], el: 10, hd: 0.3 }), { rot: [0, 0, 440, -90], sp: [6, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0] }),
    // tight tuck through the upside-down point: fastest here
    key(2.05, BALL, { rot: [0, 0, 548, -90], nk: [-6, 0, 0] }),
    key(2.18, BALL, { rot: [0, 0, 648, -90], nk: [2, 0, 0] }),
    // open as the floor comes into view
    key(2.32, sym({ hp: [64, 2, 0], kn: 72, an: -10, sh: [100, 30, 0], el: 20, hd: 0.3 }), { rot: [0, 0, 700, -90], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] }),
    key(2.46, sym({ hp: [34, 4, 0], kn: 42, an: 12, sh: [84, 22, 0], el: 14 }), { pos: [2.38, 0.88, 0], rot: [0, 0, 713, -90], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
    // absorb, then stand tall
    key(2.72, sym({ hp: [76, 4, 0], kn: 86, an: 24, sh: [78, 16, 0], el: 14 }), { pos: [2.4, 0.73, 0], rot: [0, 0, 703, -90], sp: [10, 0, 0], nk: [-10, 0, 0] }),
    key(3.34, STAND, sym({ hp: [2, 4, 0] }), { pos: [2.28, 0.98, 0], rot: [0, 0, 720, -90], hold: 0.3 }),
  ],
  contacts: [
    ...RO_CONTACTS,
    // the rebound: flat for an instant, then off the balls of the feet
    { limb: 'fL', from: 1.62, to: 1.66, at: [1.97, 0.08, 0.1], y: 'floor', flat: true },
    { limb: 'fR', from: 1.62, to: 1.66, at: [1.97, 0.08, -0.1], y: 'floor', flat: true },
    { limb: 'fL', from: 1.66, to: 1.68, at: [1.822, 0.022, 0.1], y: 'floor', on: 'toes' },
    { limb: 'fR', from: 1.66, to: 1.68, at: [1.822, 0.022, -0.1], y: 'floor', on: 'toes' },
    { limb: ['fL', 'fR'], from: 2.46, to: 3.64, y: 'floor', flat: true },
  ],
});

/**
 * hack flip over the left shoulder: a backward somersault about a diagonal axis (45° between the left-right and the
 * front-back axis). Written as heading −45 with twist +45: at salto 0 that is facing forward again, and the salto
 * then turns about the diagonal, so the head goes back and to the left and the floor stays in view.
 */
const HACK = (s: number): [number, number, number, number] => [-45, s, 0, 45];
FLIPS.push({
  id: 'hack-flip',
  name: 'Hack flip',
  view: 40,
  tilt: 8,
  speed: 0.45,
  still: 6,
  keys: [
    key(0, STAND, { hold: 0.35 }),
    // dip, arms swung back, chest wound a little to the right against the throw
    key(0.62, STAND, sym({ hp: [70, 0, 0], kn: 86, an: 22, sh: [-50, 0, 0], el: 12 }), { pos: [0, 0.73, -0.02], rot: [0, 18, 0, 0], sp: [8, 0, -4], ch: [0, 0, -8], nk: [4, 0, 4] }),
    // drive: heels up, the right arm leads up and across toward the left shoulder
    key(0.82, STAND, sym({ hp: [30, 0, 0], kn: 34, an: -18, to: 30, el: 12 }), { pos: [0, 0.96, -0.04], rot: HACK(2), shL: [100, 30, 0], shR: [118, -14, 0], sp: [3, 2, 0], ch: [-4, 4, 4], nk: [-6, 0, 8] }),
    // take-off: tall, the right arm thrown over the left shoulder, the left arm pulled down and back, eyes turning to the floor
    key(0.95, STAND, sym({ hp: [-4, 0, 0], kn: 0, an: -30, to: 10, el: 8 }), { pos: [0, 1.1, -0.05], rot: HACK(-8), shL: [120, 60, 0], shR: [170, -16, 0], elL: 24, sp: [0, 6, 0], ch: [-6, 8, 6], nk: [-8, 10, 22], air: 0.42 }),
    // knees snap in, the head looks over the left shoulder for the floor
    key(1.14, sym({ hp: [76, 4, 0], kn: 86, an: -30, sh: [120, 20, 0], el: 30, hd: 0.4 }), { rot: HACK(-84), sp: [10, 6, 0], ch: [4, 6, 6], nk: [-6, 16, 28] }),
    // tight tuck, the floor in view the whole way
    key(1.3, BALL, { rot: HACK(-196), nk: [0, 16, 30] }),
    key(1.44, BALL, { rot: HACK(-292), nk: [2, 12, 24] }),
    // open and reach the legs down
    key(1.56, sym({ hp: [62, 4, 0], kn: 70, an: -10, sh: [96, 34, 0], el: 20, hd: 0.3 }), { rot: HACK(-336), sp: [8, 2, 0], ch: [4, 2, 2], nk: [-4, 6, 10] }),
    key(1.68, sym({ hp: [34, 4, 0], kn: 40, an: 12, sh: [84, 24, 0], el: 14 }), { pos: [0.2, 0.88, -0.22], rot: HACK(-354), sp: [4, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 0], land: true }),
    // land with control, chest up
    key(1.92, sym({ hp: [72, 4, 0], kn: 84, an: 24, sh: [78, 16, 0], el: 14 }), { pos: [0.21, 0.74, -0.2], rot: HACK(-344), sp: [10, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
    key(2.55, STAND, { pos: [0.22, 0.98, -0.1], rot: HACK(-360), hold: 0.3 }),
  ],
  contacts: [
    { limb: ['fL', 'fR'], from: 0, to: 0.66, y: 'floor', flat: true },
    { limb: ['fL', 'fR'], from: 0.66, to: 0.84, y: 'floor', on: 'toes' },
    { limb: ['fL', 'fR'], from: 1.68, to: 2.85, y: 'floor', flat: true },
  ],
});

// ---------------------------------------------------------------- trampoline front drops
/** a small bounce on the bed, then the hips lift behind and the body tips forward into a front drop */
const dropIn = (): Key[] => [
  key(0, STAND, { hold: 0.3 }),
  key(0.5, DIP, sym({ hp: [44, 0, 0], kn: 54, an: 14, sh: [-30, 0, 0] }), { pos: [0, 0.85, -0.06], rot: [0, 10, 0, 0] }),
  key(0.66, PUSH, sym({ sh: [110, 0, 0] }), { pos: [0, 1.04, 0.04] }),
  // off the bed: the arms reach forward, the hips lift behind, the chest tips toward the bed
  key(0.72, LIFT, sym({ sh: [120, 0, 0], el: 10 }), { pos: [0, 1.1, 0.06], rot: [0, 4, 0, 0], air: 0.12 }),
  key(0.92, sym({ hp: [-6, 0, 0], kn: 20, an: -30, to: 0, sh: [140, 20, 0], el: 40, hd: 0.2 }), { rot: [0, 38, 0, 0], sp: [-4, 0, 0], ch: [-4, 0, 0], nk: [-10, 0, 0] }),
  key(1.12, sym({ hp: [-8, 0, 0], kn: 40, an: -30, sh: [140, 34, 0], el: 80, hd: 0.1 }), { rot: [0, 74, 0, 0], sp: [-6, 0, 0], ch: [-6, 0, 0], nk: [-16, 0, 0] }),
];
/** flat on the front: chest, belly and thighs on the bed, shins lifted, forearms flat in front of the face */
const FRONT_DROP: Pose = pose(PALMS, sym({ hp: [-6, 4, 0], kn: 52, an: -30, to: 0, sh: [128, 34, 0], el: 104, pr: 80, wr: [4, 0] }), {
  rot: [0, 90, 0, 0],
  sp: [-6, 0, 0],
  ch: [-8, 0, 0],
  nk: [-22, 0, 0],
});
/** the front drop's contact: the belly rests on the bed (the forearms are posed flat beside it) */
const dropContacts = (from: number, to: number): Contact[] => [{ limb: 'trunk', from, to, y: 'floor' }];

FLIPS.push({
  // bounce, drop flat onto the front, then the bed throws the body back up: push with the forearms, pull the legs
  // under and land on the feet
  id: 'stomach-drop',
  name: 'Stomach drop to feet',
  view: 84,
  tilt: 8,
  speed: 0.5,
  still: 7,
  props: [{ kind: 'trampoline' }],
  keys: [
    ...dropIn(),
    key(1.3, FRONT_DROP, { pos: [0, 0.135, 0.14], land: true }),
    // the bed throws back: forearms push, knees bend, chest lifts
    key(1.42, FRONT_DROP, sym({ hp: [4, 4, 0], kn: 70, sh: [120, 30, 0], el: 80 }), { pos: [0, 0.16, 0.14], rot: [0, 84, 0, 0], nk: [-26, 0, 0], air: 0.24 }),
    key(1.62, sym({ hp: [56, 4, 0], kn: 96, an: -20, to: 0, sh: [96, 24, 0], el: 40, hd: 0.25 }), { rot: [0, 50, 0, 0], sp: [6, 0, 0], ch: [0, 0, 0], nk: [-24, 0, 0] }),
    key(1.84, sym({ hp: [46, 2, 0], kn: 58, an: -16, to: 0, sh: [96, 16, 0], el: 20, hd: 0.25 }), { rot: [0, 16, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
    key(2.12, TOUCH, sym({ sh: [96, 10, 0] }), { pos: [0, 1.0, 0.2], land: true }),
    key(2.2, CATCH, { pos: [0, 0.86, 0.18] }),
    key(2.4, ABSORB, sym({ hp: [52, 0, 0], kn: 62, an: 16 }), { pos: [0, 0.82, 0.16], rot: [0, 12, 0, 0] }),
    key(3.0, STAND, { pos: [0, 0.98, 0.24], hold: 0.3 }),
  ],
  contacts: [...feetFlat(0, 0.48), ...feetToes(0.48, 0.64), ...dropContacts(1.3, 1.38), ...feetToes(2.12, 2.2, 0.24), ...feetFlat(2.22, 3.3, 0.24)],
});

FLIPS.push({
  // the Cody: front drop, a small flick of the feet as the bed throws back, tuck at once and turn back over
  // (one and a quarter turns from lying on the front) to land on the feet in the middle of the bed
  id: 'cody',
  name: 'Cody',
  view: 84,
  tilt: 6,
  speed: 0.42,
  still: 11,
  props: [{ kind: 'trampoline' }],
  keys: [
    ...dropIn(),
    key(1.3, FRONT_DROP, { pos: [0, 0.135, 0.14], land: true }),
    // the bed throws back: a small flick of the feet down into it starts the backward turn
    key(1.42, FRONT_DROP, sym({ hp: [-8, 4, 0], kn: 22, an: -36, sh: [120, 30, 0], el: 70 }), { pos: [0, 0.17, 0.12], rot: [0, 80, 0, 0], nk: [-24, 0, 0], air: 0.6 }),
    // the feet pull in at once, chest lifting: the turn speeds up as the tuck closes
    key(1.58, sym({ hp: [70, 4, 0], kn: 104, an: -30, to: 0, sh: [110, 20, 0], el: 50, hd: 0.5 }), { rot: [0, 36, 0, 0], sp: [12, 0, 0], ch: [6, 0, 0], nk: [-14, 0, 0] }),
    key(1.74, BALL, { rot: [0, -46, 0, 0], nk: [-6, 0, 0] }),
    key(1.9, BALL, { rot: [0, -152, 0, 0] }),
    key(2.06, BALL, { rot: [0, -256, 0, 0], nk: [2, 0, 0] }),
    // open as the bed comes into view
    key(2.2, sym({ hp: [62, 2, 0], kn: 72, an: -10, sh: [100, 30, 0], el: 20, hd: 0.3 }), { rot: [0, -322, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] }),
    key(2.32, sym({ hp: [34, 2, 0], kn: 38, an: 10, sh: [92, 24, 0], el: 14 }), { pos: [0, 0.9, -0.04], rot: [0, -352, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
    key(2.56, sym({ hp: [70, 2, 0], kn: 84, an: 24, sh: [78, 18, 0], el: 14 }), { pos: [0, 0.74, -0.1], rot: [0, -346, 0, 0], sp: [10, 0, 0], nk: [-10, 0, 0] }),
    key(3.2, STAND, { pos: [0, 0.98, 0.0], rot: [0, -360, 0, 0], hold: 0.3 }),
  ],
  contacts: [...feetFlat(0, 0.48), ...feetToes(0.48, 0.64), ...dropContacts(1.3, 1.38), { limb: ['fL', 'fR'], from: 2.32, to: 3.5, y: 'floor', flat: true }],
});

// ---------------------------------------------------------------- wall tricks with the hands
/** where the wall's face is for the palm flip (in front of the figure) */
const PALM_WALL = 0.62;
FLIPS.push({
  // hop at the wall, catch it on both palms with the body leaning in, shove it away as the knees drive up,
  // tuck backward and land facing the wall
  id: 'palm-flip',
  name: 'Palm flip',
  view: 90,
  tilt: 6,
  speed: 0.45,
  still: 7,
  props: [{ kind: 'wall', z: PALM_WALL }],
  keys: [
    key(0, STAND, { pos: [0, 0.98, -0.42], hold: 0.3 }),
    // dip, arms back
    key(0.6, DIP, { pos: [0, 0.74, -0.52], rot: [0, 20, 0, 0] }),
    key(0.74, DRIVE, sym({ sh: [80, 0, 0] }), { pos: [0, 0.91, -0.38] }),
    // hop in toward the wall, arms reaching for it
    key(0.8, PUSH, sym({ sh: [110, 0, 0], el: 10 }), { pos: [0, 1.04, -0.32], rot: [0, 8, 0, 0], nk: [-10, 0, 0] }),
    key(0.84, LIFT, sym({ sh: [128, 0, 0], el: 12 }), { pos: [0, 1.1, -0.28], rot: [0, 12, 0, 0], nk: [-12, 0, 0], air: 0.06 }),
    // the palms catch the wall at head height, body straight and leaning in, feet off the floor
    key(1.08, sym({ hp: [6, 0, 0], kn: 10, an: -30, to: 0, sh: [140, 4, 0], el: 26, hd: 0, wr: [70, 0] }), { pos: [0, 1.1, -0.1], rot: [0, 26, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0], land: true }),
    // the arms give a little, then shove the wall away while the knees drive up and the chest goes back
    key(1.16, sym({ hp: [40, 0, 0], kn: 60, an: -30, sh: [132, 4, 0], el: 44, hd: 0, wr: [70, 0] }), { pos: [0, 1.12, -0.04], rot: [0, 22, 0, 0], sp: [4, 0, 0], ch: [-2, 0, 0], nk: [-16, 0, 0] }),
    key(1.26, sym({ hp: [72, 0, 0], kn: 92, an: -30, sh: [150, 4, 0], el: 6, hd: 0.1, wr: [40, 0] }), { pos: [0, 1.18, -0.14], rot: [0, 4, 0, 0], sp: [6, 0, 0], ch: [-4, 0, 0], nk: [-18, 0, 0], air: 0.42 }),
    key(1.4, sym({ hp: [100, 0, 0], kn: 116, an: -30, sh: [130, 10, 0], el: 30, hd: 0.4 }), { rot: [0, -82, 0, 0], sp: [14, 0, 0], ch: [6, 0, 0], nk: [-12, 0, 0] }),
    key(1.54, BALL, { rot: [0, -192, 0, 0], nk: [-4, 0, 0] }),
    key(1.68, BALL, { rot: [0, -288, 0, 0], nk: [2, 0, 0] }),
    // open, eyes on the floor
    key(1.8, sym({ hp: [62, 0, 0], kn: 70, an: -10, sh: [100, 30, 0], el: 20, hd: 0.3 }), { rot: [0, -332, 0, 0], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] }),
    key(1.92, sym({ hp: [34, 0, 0], kn: 40, an: 12, sh: [84, 22, 0], el: 14 }), { pos: [0, 0.88, -0.56], rot: [0, -354, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
    key(2.16, sym({ hp: [72, 0, 0], kn: 84, an: 24, sh: [78, 16, 0], el: 14 }), { pos: [0, 0.74, -0.58], rot: [0, -344, 0, 0], sp: [10, 0, 0], nk: [-10, 0, 0] }),
    key(2.78, STAND, { pos: [0, 0.98, -0.5], rot: [0, -360, 0, 0], hold: 0.3 }),
  ],
  contacts: [
    ...feetFlat(0, 0.62, -0.42),
    ...feetToes(0.62, 0.76, -0.42),
    // both palms on the wall, fingers up
    { limb: 'hL', from: 1.08, to: 1.22, at: [0.2, 1.62, PALM_WALL - 0.03], flat: true, face: [0, 0, -1] },
    { limb: 'hR', from: 1.08, to: 1.22, at: [-0.2, 1.62, PALM_WALL - 0.03], flat: true, face: [0, 0, -1] },
    { limb: ['fL', 'fR'], from: 1.92, to: 3.08, y: 'floor', flat: true },
  ],
});

/** where the wall's face is for the wall spin (in front of the figure) */
const SPIN_WALL = 0.53;
FLIPS.push({
  // facing the wall: the left (lower) hand, then the right (upper) hand go on the wall, jump high and swing the
  // tucked legs up the right side, over the hands and down the left: a full sideways turn about the hands,
  // landing facing the wall half a metre to the left
  id: 'wall-spin',
  name: 'Wall spin',
  view: 'back',
  tilt: 8,
  speed: 0.45,
  still: 6,
  props: [{ kind: 'wall', z: SPIN_WALL }],
  keys: [
    key(0, STAND, { pos: [0, 0.98, -0.12], hold: 0.3 }),
    // lean in and set the left hand low on the wall, the right hand above it
    key(0.55, STAND, sym({ hp: [30, 0, 0], kn: 36, an: 14 }), { pos: [0.02, 0.9, -0.12], wrL: [70, 0], wrR: [70, 0], rot: [0, 14, 10, 0], sp: [4, 4, 0], ch: [2, 4, 0], nk: [-8, 0, 0], shL: [76, -10, 0], shR: [74, -10, 0], elL: 46, elR: 84, hdL: 0, hdR: 0 }),
    // dip with both hands on the wall
    key(0.74, STAND, sym({ hp: [62, 0, 0], kn: 82, an: 22 }), { pos: [0.04, 0.78, -0.12], wrL: [70, 0], wrR: [70, 0], rot: [0, 20, 14, 0], sp: [8, 4, 0], ch: [4, 4, 0], nk: [-8, 0, 0], shL: [70, -10, 0], shR: [92, -16, 0], elL: 56, elR: 60 }),
    // jump off both feet, the hips start up the right side as the head goes left
    key(0.9, STAND, sym({ hp: [30, 0, 0], kn: 30, an: -30, to: 30 }), { pos: [0.0, 1.04, -0.04], wrL: [70, 0], wrR: [70, 0], rot: [0, 14, 34, 0], sp: [6, 6, 0], ch: [4, 6, 0], nk: [-8, 6, 0], shL: [74, -10, 0], shR: [90, -14, 0], elL: 60, elR: 56 }),
    // knees tucked, pulled over the hands
    key(1.02, sym({ hp: [96, 6, 0], kn: 118, an: -30, to: 0 }), { pos: [-0.2, 1.32, -0.08], wrL: [70, 0], wrR: [70, 0], rot: [0, 12, 88, 0], sp: [14, 6, 0], ch: [8, 6, 0], nk: [-10, 8, 0], shL: [80, 0, 0], shR: [30, 60, 0], elL: 44, elR: 110 }),
    key(1.13, sym({ hp: [104, 6, 0], kn: 124, an: -30 }), { pos: [-0.04, 1.56, -0.04], wrL: [80, 0], wrR: [70, 0], rot: [0, 10, 150, 0], sp: [16, 4, 0], ch: [10, 4, 0], nk: [-10, 6, 0], shL: [80, 10, 0], shR: [70, 70, 0], elL: 70, elR: 80 }),
    // hips over the hands: the upper hand has let go, the lower hand pushes the wall away
    key(1.24, sym({ hp: [100, 6, 0], kn: 120, an: -30 }), { pos: [0.18, 1.6, -0.08], wrL: [70, 0], wrR: [70, 0], rot: [0, 8, 206, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [-10, 0, 0], shL: [50, 60, 0], shR: [80, 80, 0], elL: 100, elR: 60, air: 0.04 }),
    // coming round: the legs open toward the floor
    key(1.4, sym({ hp: [84, 6, 0], kn: 100, an: -24, sh: [100, 96, 0], el: 30 }), { rot: [0, 6, 280, 0], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-8, -6, 0] }),
    key(1.56, sym({ hp: [54, 6, 0], kn: 62, an: -8, sh: [92, 86, 0], el: 20 }), { rot: [0, 6, 334, 0], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-8, -4, 0] }),
    key(1.7, sym({ hp: [36, 4, 0], kn: 40, an: 12, to: 0, sh: [84, 70, 0], el: 16, hd: 0.2 }), { pos: [0.5, 0.88, -0.1], rot: [0, 6, 354, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
    key(1.94, sym({ hp: [70, 4, 0], kn: 84, an: 24, sh: [70, 50, 0], el: 14 }), { pos: [0.5, 0.74, -0.16], rot: [0, 14, 360, 0], sp: [10, 0, 0], nk: [-10, 0, 0] }),
    key(2.6, STAND, { pos: [0.5, 0.98, -0.06], rot: [0, 0, 360, 0], hold: 0.3 }),
  ],
  contacts: [
    ...feetFlat(0, 0.78, -0.08),
    ...feetToes(0.78, 0.86, -0.08),
    // the lower hand leads and stays longest, the upper hand guides and lets go as the legs pass over
    { limb: 'hL', from: 0.56, to: 1.12, at: [0.2, 1.06, SPIN_WALL - 0.03], flat: true, face: [0, 0, -1], turn: -140 },
    { limb: 'hR', from: 0.62, to: 1.0, at: [-0.02, 1.38, SPIN_WALL - 0.03], flat: true, face: [0, 0, -1] },
    { limb: ['fL', 'fR'], from: 1.7, to: 2.9, y: 'floor', flat: true },
  ],
});

// the same backflip done on a trampoline: the bed gives the height, the body does the same work
FLIPS.push({ ...FLIPS.find((m) => m.id === 'backflip')!, id: 'trampoline-backflip', name: 'Backflip on a trampoline', props: [{ kind: 'trampoline' }] });

// bounding on one leg: the pogo rhythm on the left foot, the right knee held up in front, hips over the hopping foot
FLIPS.push({
  id: 'single-leg-bound',
  name: 'Single-leg bounds',
  view: 64,
  tilt: 6,
  speed: 0.5,
  still: 2,
  keys: pogoKeys(4).map((k) => {
    const q = k.pos ?? [0, 1.03, 0.02];
    return { ...k, pos: [q[0] + 0.05, q[1], q[2]] as V3, rot: [0, (k.rot?.[1] ?? 0) + 4, -3, 0] as [number, number, number, number], hpR: [46, 0, 0] as V3, knR: 84, anR: -24, toR: 0, shL: [40, 0, 0] as V3, shR: [-30, 0, 0] as V3, elL: 70, elR: 30 };
  }),
  contacts: [0, 1, 2, 3]
    .flatMap((i) => feetToes(i * POGO + 0.02, i * POGO + 0.07))
    .concat(feetToes(4 * POGO + 0.01, 4 * POGO + 0.02))
    .filter((c) => c.limb === 'fL'),
});

// ---------------------------------------------------------------- conditioning drills for the flips and twists
/** lying on the back: pelvis on the floor, head toward −z */
const SUP: Pose = pose(STAND, { pos: [0, 0.11, 0], rot: [0, -90, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] });
const lyingTrunk = (from: number, to: number, y: 'floor' | 'surface' = 'floor'): Contact[] => [{ limb: 'trunk', from, to, y }];

FLIPS.push(
  {
    // lying long with the arms overhead, then knees to the chest and chest to the knees, balanced on the seat,
    // and long again
    id: 'lying-tuck-up',
    name: 'Lying tuck-ups',
    view: 84,
    tilt: 14,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [
      key(0, SUP, sym({ hp: [2, 4, 0], kn: 2, an: -30, sh: [172, 20, 0], el: 6, hd: 0.2 }), { hold: 0.25 }),
      key(0.7, SUP, sym({ hp: [118, 6, 0], kn: 124, an: -30, sh: [62, 14, 0], el: 30, hd: 0.3 }), { pos: [0, 0.155, 0.04], rot: [0, -36, 0, 0], sp: [22, 0, 0], ch: [16, 0, 0], nk: [12, 0, 0], hold: 0.15 }),
      key(1.6, SUP, sym({ hp: [2, 4, 0], kn: 2, an: -30, sh: [172, 20, 0], el: 6, hd: 0.2 })),
    ],
    contacts: [...lyingTrunk(0, 0.3), ...lyingTrunk(1.45, 1.6)],
  },
  {
    // on the back, arms out in a T, legs straight up: lower both legs to one side with the shoulders flat,
    // back through the middle and down the other side
    id: 'lying-windshield-wipers',
    name: 'Lying windshield wipers',
    view: 'back',
    tilt: 30,
    loop: 'cycle',
    speed: 0.7,
    still: 0,
    keys: [0, 1, 2, 3, 4].map((i) => {
      const side = [0, 1, 0, -1, 0][i];
      return key(i * 1.3, SUP, sym({ hp: [90, 4, 0], kn: 4, an: -30, sh: [90, 90, 0], el: 4, pr: 80, hd: 0.1 }), {
        pos: [0, 0.11 + Math.abs(side) * 0.06, 0],
        rot: [0, -90, 0, side * 64],
        sp: [0, 0, -side * 34],
        ch: [0, 0, -side * 30],
        nk: [0, 0, 0],
        hold: 0.3,
      });
    }),
    contacts: [
      { limb: ['hL', 'hR'], from: 0, to: 5.2, y: 'floor', flat: true },
    ],
  },
);

/** low lunge, left foot in front flat, right foot behind on the ball, arms opposite to the legs */
const LUNGE_LOW: Pose = pose(STAND, {
  pos: [0, 0.62, 0.02],
  rot: [0, 6, 0, 0],
  hpL: [84, 4, 0],
  knL: 96,
  anL: 16,
  hpR: [-8, 4, 0],
  knR: 98,
  anR: -28,
  toR: 50,
  shL: [-30, 10, 0],
  shR: [50, 10, 0],
  elL: 20,
  elR: 40,
  sp: [2, 0, 0],
  nk: [-4, 0, 0],
});
/** legs driving the lunge up, still on the floor */
const LUNGE_DRIVE: Pose = pose(LUNGE_LOW, { pos: [0, 0.88, 0.02], hpL: [44, 4, 0], knL: 40, anL: -4, hpR: [-6, 4, 0], knR: 34, anR: -36, toR: 40, shL: [-10, 10, 0], shR: [70, 10, 0], elR: 50 });
/** the last push off both feet */
const LUNGE_PUSH: Pose = pose(LUNGE_LOW, { pos: [0, 1.0, 0.02], hpL: [30, 4, 0], knL: 10, anL: -30, hpR: [-10, 4, 0], knR: 10, anR: -40, toR: 30, shL: [10, 10, 0], shR: [60, 10, 0], elR: 50 });
/** in the air with the legs passing each other */
const LUNGE_SWITCH: Pose = pose(LUNGE_LOW, sym({ hp: [36, 4, 0], kn: 70, an: -24, to: 0, sh: [20, 10, 0], el: 40 }), { rot: [0, 4, 0, 0] });
/** landing on the other side, legs already split, knees soft */
const LUNGE_TOUCH: Pose = pose(LUNGE_LOW, { pos: [0, 0.91, 0.02], hpL: [-10, 4, 0], knL: 20, anL: -30, toL: 40, hpR: [50, 4, 0], knR: 46, anR: 0, toR: 0, shL: [40, 10, 0], shR: [-20, 10, 0], elL: 40, elR: 20 });

/** feet of the left-forward lunge: front flat at z 0.38, back on the ball at z −0.4 */
const lungeFeet = (from: number, to: number, leftFront: boolean): Contact[] => {
  const f = leftFront ? 'fL' : 'fR';
  const b = leftFront ? 'fR' : 'fL';
  const x = leftFront ? 0.12 : -0.12;
  return [
    { limb: f, from, to, at: [x, 0.08, 0.36], y: 'floor', flat: true },
    { limb: b, from, to, at: [-x, 0.022, -0.36], y: 'floor', on: 'toes' },
  ];
};

FLIPS.push(
  {
    // jumping switch lunges: sink into the lunge, drive up, swap the legs in the air, land soft in the other lunge
    id: 'jump-switch-lunge',
    name: 'Jumping switch lunges',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [
      key(0, LUNGE_LOW),
      key(0.2, LUNGE_DRIVE),
      key(0.28, LUNGE_PUSH, { air: 0.19 }),
      key(0.42, LUNGE_SWITCH),
      key(0.7, LUNGE_TOUCH, { land: true }),
      key(0.92, mirror(LUNGE_LOW)),
      key(1.12, mirror(LUNGE_DRIVE)),
      key(1.2, mirror(LUNGE_PUSH), { air: 0.19 }),
      key(1.34, mirror(LUNGE_SWITCH)),
      key(1.62, mirror(LUNGE_TOUCH), { land: true }),
      key(1.84, LUNGE_LOW),
    ],
    contacts: [...lungeFeet(0, 0.24, true), ...lungeFeet(0.7, 1.16, false), ...lungeFeet(1.62, 1.84, true)],
  },
  {
    // on the back on a thick mat, legs straight up: whip the legs down and brake them hard just above the mat;
    // the stop throws the back up off the mat, it lands, the legs come back up
    id: 'leg-swing-back-bounce',
    name: 'Leg-swing back bounce',
    view: 84,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'mat', z: -0.2 }],
    keys: [
      key(0, SUP, sym({ hp: [90, 4, 0], kn: 4, an: -30, sh: [-6, 12, 0], el: 10, pr: 80, hd: 0.1 }), { pos: [0, 0.31, 0], hold: 0.3 }),
      // the legs tip a little past vertical to load the swing
      key(0.6, SUP, sym({ hp: [104, 4, 0], kn: 4, an: -30, sh: [-6, 12, 0], el: 10, pr: 80, hd: 0.1 }), { pos: [0, 0.31, 0] }),
      // whip down, brake hard: the body leaves the mat
      key(0.76, SUP, sym({ hp: [30, 4, 0], kn: 2, an: -36, sh: [-4, 14, 0], el: 10, pr: 80, hd: 0.1 }), { pos: [0, 0.33, 0], rot: [0, -86, 0, 0], sp: [4, 0, 0], ch: [6, 0, 0], nk: [8, 0, 0], air: 0.07 }),
      key(0.88, SUP, sym({ hp: [26, 4, 0], kn: 4, an: -36, sh: [-2, 16, 0], el: 12, pr: 80, hd: 0.1 }), { rot: [0, -78, 0, 0], sp: [8, 0, 0], ch: [8, 0, 0], nk: [12, 0, 0] }),
      key(1.0, SUP, sym({ hp: [28, 4, 0], kn: 6, an: -34, sh: [-6, 12, 0], el: 10, pr: 80, hd: 0.1 }), { pos: [0, 0.31, 0], rot: [0, -90, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0], land: true }),
      // the legs come back up slowly
      key(1.9, SUP, sym({ hp: [90, 4, 0], kn: 4, an: -30, sh: [-6, 12, 0], el: 10, pr: 80, hd: 0.1 }), { pos: [0, 0.31, 0] }),
    ],
    contacts: [...lyingTrunk(0, 0.62, 'surface'), ...lyingTrunk(1.02, 1.9, 'surface')],
  },
);

FLIPS.push({
  // neck isometrics: the palm presses gently on the forehead, then the right side, the left side and the back of the
  // head while the neck holds the head still against it
  id: 'neck-isometrics',
  name: 'Neck isometrics',
  view: 34,
  tilt: 4,
  loop: 'cycle',
  speed: 0.8,
  still: 1,
  keys: [
    key(0, STAND, { hold: 0.4 }),
    // right palm on the forehead
    key(1.0, STAND, { shR: [115, 40, 0], elR: 110, prR: -40, wrR: [0, 0], hdR: 0.1, nk: [-2, 0, 0], hold: 2.0 }),
    // right palm on the right side of the head
    key(3.8, STAND, { shR: [115, 40, -30], elR: 125, prR: 80, wrR: [0, 0], hdR: 0.1, nk: [0, -2, 0], hold: 2.0 }),
    key(6.4, STAND, { nk: [0, 0, 0], hold: 0.2 }),
    // left palm on the left side of the head
    key(7.2, STAND, { shL: [115, 40, -30], elL: 125, prL: 80, wrL: [0, 0], hdL: 0.1, nk: [0, 2, 0], hold: 2.0 }),
    // both hands on the back of the head, elbows out
    key(10.0, STAND, sym({ sh: [130, 80, -90], el: 125, pr: 80, wr: [0, 0], hd: 0.1 }), { nk: [2, 0, 0], hold: 2.0 }),
    key(12.8, STAND),
  ],
});
