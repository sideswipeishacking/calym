/** Motions of single twist steps: 360s, arabian, b-twist, a-twist, h-twist. */
import { key, mirror, pose, raised, STAND, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose, V3 } from '../types';
import { ABSORB, BALL, CATCH, DIP, DRIVE, LIFT, PUSH, TOUCH, feetFlat, feetToes } from './flips.ts';
import { GROUND, SIDE_PLANK_L } from './ground.ts';
import { TWISTS, TWIST_BODY, WRAP, aerialContacts, aerialKeys, backTakeOff, feetTurned, turned, turnPt } from './twists.ts';

export const STEPS_TWIST: Motion[] = [];

const of = (list: Motion[], id: string) => list.find((m) => m.id === id)!;
/** a key moved in space (and in time by dt) */
const moved = (k: Key, d: V3, dt = 0): Key => ({ ...k, t: k.t + dt, ...(k.pos ? { pos: [k.pos[0] + d[0], k.pos[1] + d[1], k.pos[2] + d[2]] as V3 } : {}) });
/** a contact moved in space and time */
const movedPin = (c: Contact, d: V3, dt = 0): Contact => ({
  ...c,
  from: c.from + dt,
  to: c.to + dt,
  ...(c.at ? { at: [c.at[0] + d[0], c.at[1] + d[1], c.at[2] + d[2]] as V3 } : {}),
});

// ---------------------------------------------------------------- 360s
/**
 * One jump turn from a stand facing `h` (degrees) at time t0, turning by `turn` (+ left); without the closing stand,
 * which is at t0 + 0.95 + flight + 0.85.
 */
function spin(t0: number, h: number, turn: number, flight: number, hold: number): { keys: Key[]; contacts: Contact[]; end: number } {
  const s = Math.sign(turn);
  const lift = t0 + 0.9;
  const land = lift + flight;
  const air = Math.max(0.1, (9.81 * flight * flight) / 8 - 0.045);
  const at = (f: number) => lift + f * flight;
  const go = (t: number, base: Pose, rot: [number, number], ...more: Pose[]): Key => key(t, turned(pose(base, ...more, { rot: [rot[0], rot[1], 0, 0] }), h));
  return {
    keys: [
      key(t0, turned(STAND, h), { hold }),
      // dip, arms back, shoulders wound up against the turn
      go(t0 + 0.66, DIP, [-14 * s, 18], { ch: [0, 0, -12 * s] }),
      go(t0 + 0.79, DRIVE, [-8 * s, 10], { ch: [-4, 0, -6 * s] }),
      go(t0 + 0.86, PUSH, [0, 2], { ch: [-4, 0, 4 * s] }),
      { ...go(lift, LIFT, [turn * 0.04, 0], { ch: [-4, 0, 8 * s] }), air },
      go(at(0.24), LIFT, [turn * 0.2, 0], WRAP, { ch: [0, 0, 4 * s] }),
      go(at(0.5), LIFT, [turn * 0.56, 0], WRAP, { ch: [0, 0, 0] }),
      go(at(0.76), LIFT, [turn * 0.88, 0], WRAP, { ch: [0, 0, -2 * s] }),
      { ...key(land, turned(TOUCH, h + turn)), land: true },
      key(land + 0.08, turned(CATCH, h + turn)),
      key(land + 0.26, turned(ABSORB, h + turn)),
    ],
    contacts: [
      ...feetTurned(t0, t0 + 0.66, h),
      ...feetTurned(t0 + 0.66, t0 + 0.8, h, true),
      ...feetTurned(land, land + 0.08, h + turn, true),
      ...feetTurned(land + 0.1, land + 0.86, h + turn),
    ],
    end: land + 0.86,
  };
}
/** a turn to the left, then the same turn back to the right */
function bothWays(id: string, name: string, turn: number, flight: number, still: number): Motion {
  const a = spin(0, 0, turn, flight, 0.2);
  const b = spin(a.end, turn, -turn, flight, 0.15);
  return { id, name, view: 24, tilt: 8, speed: 0.5, loop: 'cycle', still, keys: [...a.keys, ...b.keys, key(b.end, STAND)], contacts: [...a.contacts, ...b.contacts] };
}

/** arms straight out to the sides */
const WIDE: Pose = sym({ sh: [88, 88, 0], el: 4, hd: 0.1 });
const armsIn = (): Motion => {
  const lift = 1.02;
  const land = lift + 0.6;
  return {
    // arms wide, dip with them wide, the head and shoulders lead off the floor, the arms snap to the chest so the turn
    // is done well before the floor; open again and stick it
    id: 'arms-in-360',
    name: 'Arms-in 360',
    view: 24,
    tilt: 8,
    loop: 'cycle',
    speed: 0.45,
    still: 5,
    keys: [
      key(0, STAND, WIDE, { hold: 0.35 }),
      key(0.76, DIP, WIDE, { pos: [0, 0.76, -0.08], rot: [-10, 14, 0, 0], ch: [0, 0, -16], nk: [2, 0, 4] }),
      key(0.9, DRIVE, WIDE, { rot: [-4, 8, 0, 0], ch: [-2, 0, -2], nk: [-2, 0, 14] }),
      // the head and shoulders turn while the toes still push
      key(0.98, PUSH, WIDE, { rot: [6, 2, 0, 0], ch: [-2, 0, 14], nk: [-2, 0, 26] }),
      key(lift, LIFT, WIDE, { rot: [20, 0, 0, 0], ch: [-2, 0, 18], nk: [-2, 0, 28], air: 0.38 }),
      // the arms snap in: the turn is fastest here, the body tight from head to feet
      key(lift + 0.16, LIFT, WRAP, { rot: [122, 0, 0, 0], sp: [2, 0, 0], ch: [0, 0, 8], nk: [0, 0, 14] }),
      key(lift + 0.28, LIFT, WRAP, { rot: [248, 0, 0, 0], sp: [2, 0, 0], ch: [0, 0, 2], nk: [0, 0, 6] }),
      key(lift + 0.39, LIFT, WRAP, { rot: [330, 0, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], nk: [-4, 0, 2] }),
      // turned early: the arms open again on the way down
      key(lift + 0.52, LIFT, WIDE, { rot: [357, 0, 0, 0], ch: [0, 0, 0], nk: [-6, 0, 0], shL: [84, 74, 0], shR: [84, 74, 0], elL: 16, elR: 16 }),
      key(land, turned(TOUCH, 360), WIDE, { land: true }),
      key(land + 0.08, turned(CATCH, 360), WIDE),
      key(land + 0.24, turned(ABSORB, 360), WIDE, { hold: 0.25 }),
      key(land + 1.12, turned(STAND, 360), WIDE),
    ],
    contacts: [...feetFlat(0, 0.76), ...feetToes(0.76, 0.93), ...feetToes(land, land + 0.08), ...feetFlat(land + 0.1, land + 1.12)],
  };
};

/** standing on the left foot, the right knee lifted, arms a little out */
const ONE_FOOT: Pose = pose(STAND, sym({ sh: [34, 78, 0], el: 14, hd: 0.2 }), {
  pos: [0.075, 0.972, 0],
  rot: [0, 0, 0, 0],
  hpL: [5, 90, 0],
  knL: 6,
  hpR: [66, 0, 0],
  knR: 82,
  anR: -14,
  sp: [0, 1, 0],
  ch: [0, 1, 0],
});

STEPS_TWIST.push(
  bothWays('jump-180-and-back', 'Half-turn jumps, there and back', 180, 0.5, 6),
  bothWays('jump-360-both-ways', '360 jump turn, left then right', 360, 0.58, 6),
  armsIn(),
  {
    // weight onto the left foot, the right knee lifts to hip height, hold still; then the other leg
    id: 'one-foot-balance',
    name: 'One-foot balance',
    view: 28,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [
      key(0, STAND, { hold: 0.15 }),
      key(0.5, STAND, { pos: [0.075, 0.972, 0], hpL: [5, 90, 0], knL: 6, hpR: [10, 40, 0], knR: 14 }),
      key(1.05, ONE_FOOT, { hold: 2.0 }),
      key(3.6, STAND, { hold: 0.15 }),
      key(4.1, mirror(pose(STAND, { pos: [0.075, 0.972, 0], hpL: [5, 90, 0], knL: 6, hpR: [10, 40, 0], knR: 14 }))),
      key(4.65, mirror(ONE_FOOT), { hold: 2.0 }),
      key(7.2, STAND),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 4.2, at: [0.1, 0.08, 0], y: 'floor', flat: true },
      { limb: 'fL', from: 7.1, to: 7.2, at: [0.1, 0.08, 0], y: 'floor', flat: true },
      { limb: 'fR', from: 0, to: 0.6, at: [-0.1, 0.08, 0], y: 'floor', flat: true },
      { limb: 'fR', from: 3.5, to: 7.2, at: [-0.1, 0.08, 0], y: 'floor', flat: true },
    ],
  },
);

// ---------------------------------------------------------------- side plank with rotation
/** forearm side plank on the left, the top arm straight up */
const PLANK_OPEN: Pose = pose(SIDE_PLANK_L, { pos: [-0.495, 0.361, -0.04], shL: [70.3, 99.8, -10.2], elL: 94, shR: [92, 88, 0], elR: 3, prR: 0, wrR: [0, 0], hdR: 0.1, ch: [0, 0, -6], nk: [0, 0, -14] });
/** the chest turned toward the floor, the top arm threaded under the ribs */
const PLANK_THREAD: Pose = pose(SIDE_PLANK_L, {
  pos: [-0.467, 0.325, 0.01],
  rot: [0, 0, 74.6, 14],
  sp: [4, 0, 16],
  ch: [6, 0, 24],
  nk: [6, 0, 8],
  scR: [0, 14],
  shL: [75.6, 20.2, 54.2],
  elL: 76.5,
  shR: [40, -60, 60],
  elR: 60,
  prR: 0,
  wrR: [0, 0],
  hdR: 0.1,
});
/** on the way: the bent arm passes in front of the chest */
const PLANK_PASS: Pose = pose(SIDE_PLANK_L, {
  pos: [-0.48, 0.343, -0.015],
  rot: [0, 0, 73, 6],
  sp: [2, 0, 7],
  ch: [3, 0, 8],
  nk: [2, 0, -4],
  scR: [0, 8],
  shL: [73, 60, 20],
  elL: 86,
  shR: [58, 4, 30],
  elR: 98,
  prR: 0,
  wrR: [0, 0],
  hdR: 0.1,
});
STEPS_TWIST.push({
  // forearm side plank: the top arm reaches up, then sweeps down and threads under the ribs as the chest turns to
  // the floor, and opens up again; hips stay high
  id: 'side-plank-rotation',
  name: 'Side plank with rotation',
  view: 12,
  tilt: 8,
  loop: 'cycle',
  speed: 0.6,
  still: 0,
  keys: [
    key(0, PLANK_OPEN, { hold: 0.4 }),
    key(1.05, PLANK_PASS),
    key(1.6, PLANK_THREAD, { hold: 0.25 }),
    key(2.35, PLANK_PASS),
    key(3.0, PLANK_OPEN, { hold: 0.3 }),
    key(3.95, PLANK_PASS),
    key(4.5, PLANK_THREAD, { hold: 0.25 }),
    key(5.25, PLANK_PASS),
    key(5.9, PLANK_OPEN),
  ],
  contacts: [
    { limb: 'eL', from: 0, to: 5.9, at: [-0.0085, 0.045, 0.0] },
    { limb: 'hL', from: 0, to: 5.9, at: [-0.0085, 0.0703, 0.2536] },
    { limb: 'fL', from: 0, to: 5.9, at: [-1.3371, 0.05, -0.0394] },
  ],
});

// ---------------------------------------------------------------- arabian steps
const MAT = 0.05;
const rollMotion = of(GROUND, 'forward-roll');
const turnXZ = (dz: number, deg: number): [number, number] => [dz * Math.sin((deg * Math.PI) / 180), dz * Math.cos((deg * Math.PI) / 180)];

/**
 * The plain forward roll on a curve: the arms swing down, up and down into the squat, the body goes over the right
 * shoulder and its heading keeps turning left through the roll, so it comes out facing the start.
 */
function turningRoll(): Motion {
  const DT = 1.05;
  const src = rollMotion.keys.slice(1);
  const turn = [6, 16, 32, 48, 72, 98, 122, 152, 172, 180, 180];
  const lean = [0, -4, -10, -14, -16, -14, -10, -4, 0, 0, 0];
  let [x, z] = [0, src[0].pos![2]];
  const keys: Key[] = [
    key(0, STAND, { pos: [0, 0.98 + MAT, -0.06], hold: 0.2 }),
    // arms swing down and back, knees soft
    key(0.45, STAND, sym({ hp: [30, 0, 0], kn: 38, an: 12, sh: [-40, 0, 0], el: 10 }), { pos: [0, 0.92 + MAT, -0.1], rot: [0, 12, 0, 0] }),
    // and up overhead
    key(0.85, STAND, sym({ hp: [4, 0, 0], kn: 4, an: 0, sh: [168, 0, 0], el: 6 }), { pos: [0, 0.975 + MAT, -0.05], rot: [0, 0, 0, 0], ch: [-4, 0, 0], nk: [-4, 0, 0] }),
  ];
  src.forEach((k, i) => {
    if (i) {
      const [dx, dz] = turnXZ(k.pos![2] - src[i - 1].pos![2], (turn[i] + turn[i - 1]) / 2);
      x += dx;
      z += dz;
    }
    keys.push({ ...k, t: k.t + DT, pos: [x, k.pos![1], z], rot: [turn[i], k.rot![1], lean[i], 0] });
  });
  const end = keys[keys.length - 1];
  return {
    id: 'turning-front-roll',
    name: 'Front roll with a half turn',
    view: 62,
    tilt: 16,
    speed: 0.5,
    still: 6,
    props: [{ kind: 'mat', x: 0.4, z: 0.35, w: 1.9, d: 2.2, h: MAT }],
    keys,
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.5 + DT, y: MAT + 0.08, flat: true },
      { limb: ['fL', 'fR'], from: 0.5 + DT, to: 0.8 + DT, y: MAT + 0.022, on: 'toes' },
      { limb: 'hL', from: 0.45 + DT, to: 1.08 + DT, at: [0.2, MAT + 0.03, 0.24], flat: true, yaw: 22 },
      { limb: 'hR', from: 0.45 + DT, to: 1.1 + DT, at: [-0.16, MAT + 0.03, 0.34], flat: true, yaw: 22 },
      { limb: 'trunk', from: 1.24 + DT, to: 1.76 + DT, y: 'surface' },
      { limb: ['fL', 'fR'], from: 1.84 + DT, to: end.t + (end.hold ?? 0), y: MAT + 0.08, flat: true },
    ],
  };
}

/** a forward-roll key travelling +z turned into the same roll seen from the arabian's side: travelling −z, half twisted */
const rolledBack = (k: Key, x: number): Key => ({ ...k, pos: [x, k.pos![1], -k.pos![2]], rot: [0, -k.rot![1], 0, -180] });

/** right hand down behind as in a macaco, half a twist over it, then both hands and a forward roll out */
function handDown(): Motion {
  const mac = of(GROUND, 'macaco').keys;
  const up: V3 = [0, MAT, 0];
  const roll = rollMotion.keys.filter((k) => k.t >= 1.09);
  const xs = [-0.32, -0.34, -0.35, -0.36, -0.36, -0.36, -0.36, -0.36];
  return {
    id: 'arabian-hand-down',
    name: 'Hand-down half turn into a roll',
    view: 62,
    tilt: 12,
    speed: 0.5,
    still: 3,
    props: [{ kind: 'mat', x: -0.2, z: -0.65, w: 1.5, d: 2.6, h: MAT }],
    keys: [
      moved(mac[0], up),
      { ...moved(mac[1], up), shR: [55.2, 149, -37.2], elR: 17.2, prR: 65.4, wrR: [90, -40] },
      { ...moved(mac[2], up), shR: [140.8, 168.2, -25.5], elR: 29.9, prR: 42.6, wrR: [92, -40] },
      // the left arm swings over the top, the chest turns to the floor, the legs kick over bent
      key(0.95, mac[2], {
        pos: [-0.22, 0.86 + MAT, -0.32],
        rot: [0, -136, -8, -106],
        sp: [2, 0, 0],
        ch: [0, 0, 0],
        nk: [-8, 0, 0],
        hpL: [40, 10, 0],
        knL: 60,
        anL: -20,
        toL: 0,
        hpR: [14, 10, 0],
        knR: 56,
        anR: -20,
        toR: 0,
        shL: [117.2, -47, 29.7],
        elL: 2,
        prL: 27,
        wrL: [40, 10],
        shR: [124.5, 113.9, 2.2],
        elR: 84.1,
        prR: 22.9,
        wrR: [92, -18],
      }),
      ...roll.map((k, i) => ({ ...rolledBack(k, xs[i]), ...(i ? {} : { shR: [135.3, 13.9, 9.3] as V3, elR: 136, prR: 88, wrR: [40, 20] as [number, number] }) })),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.62, at: [0.14, 0.08 + MAT, 0.06], flat: true },
      { limb: 'fR', from: 0, to: 0.62, at: [-0.14, 0.08 + MAT, 0.06], flat: true },
      { limb: 'fL', from: 0.62, to: 0.76, at: [0.144, 0.022 + MAT, 0.208], on: 'toes' },
      { limb: 'fR', from: 0.62, to: 0.74, at: [-0.144, 0.022 + MAT, 0.208], on: 'toes' },
      { limb: 'hR', from: 0.5, to: 1.02, at: [-0.24, 0.03 + MAT, -0.34], flat: true, yaw: -130 },
      { limb: 'hL', from: 1.02, to: 1.14, at: [-0.56, 0.03 + MAT, -0.38], flat: true, yaw: 170 },
      { limb: 'trunk', from: 1.24, to: 1.76, y: 'surface' },
      { limb: ['fL', 'fR'], from: 1.84, to: 3.2, y: MAT + 0.08, flat: true },
    ],
  };
}

STEPS_TWIST.push(turningRoll(), handDown());

/** both feet flat, facing back (heading or twist 180), the ankles at depth z on whatever is there */
const feetBack = (from: number, to: number, z: number, w = 0.14): Contact[] => [
  { limb: 'fL', from, to, at: [-w, 0.08, z], y: 'surface', flat: true },
  { limb: 'fR', from, to, at: [w, 0.08, z], y: 'surface', flat: true },
];

STEPS_TWIST.push(
  {
    // trampoline: a forward take-off, tucked front somersault with a half twist toward the left, so the bed stays in
    // sight; feet to feet, landing facing the other way
    id: 'front-half-trampoline',
    name: 'Front flip with a half twist on a trampoline',
    view: 74,
    tilt: 14,
    speed: 0.42,
    still: 6,
    props: [{ kind: 'trampoline' }],
    bed: [[0, 0.03], [0.5, 0.17], [0.74, 0], [1.58, 0], [1.84, 0.2], [2.45, 0.03]],
    keys: [
      key(0, STAND, { pos: [0, 0.98, -0.2], hold: 0.2 }),
      key(0.52, DIP, sym({ hp: [52, 0, 0], kn: 64, an: 16, sh: [-40, 0, 0] }), { pos: [0, 0.83, -0.28], rot: [0, 12, 0, 0] }),
      key(0.68, PUSH, { pos: [0, 1.03, -0.14], rot: [0, 6, 0, 0] }),
      // off the bed forward: the arms throw, the hips lift behind
      key(0.74, LIFT, sym({ hp: [12, 0, 0], sh: [150, 0, 0] }), { pos: [0, 1.1, -0.12], rot: [0, 16, 0, 0], sp: [4, 0, 0], ch: [0, 0, 4], nk: [4, 0, 0], air: 0.84 }),
      key(0.9, sym({ hp: [70, 2, 0], kn: 70, an: -30, to: 0, el: 30, hd: 0.4 }), { rot: [0, 78, 0, 8], sp: [14, 0, 6], ch: [8, 0, 10], nk: [4, 0, 0], shL: [80, -10, 0], shR: [96, 10, 0] }),
      // tight tuck, both hands over the right knee: the half twist goes through the top
      key(1.04, BALL, { rot: [0, 158, 0, 42], sp: [20, 0, 8], ch: [12, 0, 12], nk: [0, 0, 0], shL: [58, -8, 0], shR: [50, 20, 0] }),
      key(1.18, BALL, { rot: [0, 236, 0, 112], sp: [18, 0, 6], ch: [10, 0, 8], nk: [-8, 0, 0] }),
      key(1.32, sym({ hp: [96, 4, 0], kn: 106, an: -20, sh: [84, 20, 0], el: 40, hd: 0.4 }), { rot: [0, 300, 0, 160], sp: [14, 0, 0], ch: [6, 0, 0], nk: [-12, 0, 0] }),
      // open and see the bed
      key(1.45, sym({ hp: [56, 2, 0], kn: 62, an: -6, sh: [96, 26, 0], el: 22, hd: 0.3 }), { rot: [0, 338, 0, 178], sp: [8, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0] }),
      key(1.58, sym({ hp: [36, 2, 0], kn: 38, an: 10, sh: [92, 24, 0], el: 14 }), { pos: [0, 0.9, 0.14], rot: [0, 354, 0, 180], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
      key(1.84, sym({ hp: [72, 2, 0], kn: 84, an: 24, sh: [78, 18, 0], el: 14 }), { pos: [0, 0.74, 0.22], rot: [0, 344, 0, 180], sp: [10, 0, 0], nk: [-10, 0, 0] }),
      key(2.5, STAND, { pos: [0, 0.98, 0.12], rot: [0, 360, 0, 180], hold: 0.3 }),
    ],
    contacts: [...feetFlat(0, 0.48, -0.2), ...feetToes(0.5, 0.64, -0.2), ...feetBack(1.58, 2.8, 0.12, 0.12)],
  },
  {
    // jump tall and finish the half turn first with the arms still high, only then lift the hips into a tight front
    // tuck; soft landing on a stack of crash mats
    id: 'arabian-soft-landing',
    name: 'Arabian into a soft landing',
    view: 78,
    tilt: 8,
    speed: 0.42,
    still: 7,
    props: [
      { kind: 'mat', z: -1.32, w: 2.0, d: 2.3, h: 0.18 },
      { kind: 'mat', z: -1.32, w: 1.84, d: 2.14, h: 0.35 },
    ],
    keys: [
      ...backTakeOff(),
      key(0.95, STAND, sym({ hp: [-4, 0, 0], kn: 0, an: -30, to: 10, sh: [172, 0, 0], el: 4 }), { pos: [0, 1.12, -0.06], rot: [0, -5, 0, 4], sp: [0, 0, 0], ch: [-6, 0, 8], nk: [-10, 0, 8], air: 0.66 }),
      // the half turn while still upright, arms by the ears
      key(1.07, STAND, sym({ hp: [2, 0, 0], kn: 2, an: -38, to: 0, sh: [166, 10, 0], el: 14 }), { rot: [0, -9, 0, 84], sp: [2, 0, 0], ch: [0, 0, 8], nk: [-6, 0, 8] }),
      key(1.19, STAND, sym({ hp: [16, 0, 0], kn: 10, an: -38, sh: [158, 8, 0], el: 16 }), { rot: [0, -22, 0, 172], sp: [8, 0, 0], ch: [2, 0, 0], nk: [0, 0, 0] }),
      // hips lift, knees pull in
      key(1.3, sym({ hp: [92, 0, 0], kn: 98, an: -30, sh: [80, 10, 0], el: 36, hd: 0.5 }), { rot: [0, -92, 0, 180], sp: [16, 0, 0], ch: [10, 0, 0], nk: [12, 0, 0] }),
      key(1.41, BALL, { rot: [0, -196, 0, 180] }),
      key(1.51, BALL, { rot: [0, -284, 0, 180], nk: [-2, 0, 0] }),
      key(1.61, sym({ hp: [84, 4, 0], kn: 92, an: -12, sh: [84, 10, 0], el: 20, hd: 0.3 }), { rot: [0, -340, 0, 180], sp: [12, 0, 0], ch: [6, 0, 0], nk: [-14, 0, 0] }),
      key(1.73, sym({ hp: [62, 8, -4], kn: 64, an: 14, sh: [88, 8, 0], el: 14 }), { pos: [0, 1.19, -0.86], rot: [0, -386, 0, 180], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-22, 0, 0], land: true }),
      // sink into the mats
      key(1.98, sym({ hp: [106, 14, -8], kn: 126, an: 28, sh: [84, 10, 0], el: 10 }), { pos: [0, 0.82, -0.76], rot: [0, -390, 0, 180], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-22, 0, 0], hold: 0.1 }),
      key(2.8, STAND, { pos: [0, 1.33, -0.9], rot: [0, -360, 0, 180], hold: 0.3 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.66, y: 'floor', flat: true },
      { limb: ['fL', 'fR'], from: 0.66, to: 0.84, y: 'floor', on: 'toes' },
      ...feetBack(1.73, 3.1, -0.83, 0.16),
    ],
  },
);

/** the arabian from a small two-foot scoot step back, landing on a crash mat */
function scootArabian(): Motion {
  const DT = 0.3;
  const h = 0.22;
  const src = of(TWISTS, 'arabian');
  const keys = src.keys.slice(1).map((k): Key => {
    const land = k.t > 1.7;
    return moved(k, land ? [0, h, -0.22] : [0, 0, 0], DT);
  });
  return {
    ...src,
    id: 'arabian-crash-mat',
    name: 'Arabian onto a crash mat',
    view: 78,
    tilt: 8,
    still: 9,
    props: [{ kind: 'mat', z: -1.3, w: 1.8, d: 2.2, h }],
    keys: [
      key(0, STAND, { pos: [0, 0.98, 0.34], hold: 0.2 }),
      // a small hop back off both feet, arms coming up in front
      key(0.46, STAND, sym({ hp: [34, 0, 0], kn: 42, an: 14, sh: [40, 0, 0], el: 10 }), { pos: [0, 0.9, 0.31], rot: [0, 10, 0, 0], sp: [2, 0, 0] }),
      key(0.57, STAND, sym({ hp: [14, 0, 0], kn: 16, an: -18, to: 24, sh: [66, 0, 0], el: 10 }), { pos: [0, 1.0, 0.24], rot: [0, 4, 0, 0], air: 0.03 }),
      // land it straight into the dip, the arms swinging back
      key(0.72, STAND, sym({ hp: [28, 0, 0], kn: 30, an: 2, to: 0, sh: [30, 0, 0], el: 10 }), { pos: [0, 0.94, 0.02], rot: [0, 8, 0, 0], sp: [3, 0, 0], land: true }),
      ...keys,
    ],
    contacts: [
      ...feetFlat(0, 0.44, 0.34),
      ...feetToes(0.46, 0.53, 0.34),
      ...feetFlat(0.73, 0.96),
      ...feetToes(0.96, 1.14),
      ...feetBack(1.73 + DT, 2.95 + DT, -0.65, 0.16),
    ],
  };
}
STEPS_TWIST.push(scootArabian());

// ---------------------------------------------------------------- b-twist steps
/**
 * The b-twist entry, travelling toward +z and turning left: the front (left) foot points along the travel, the back
 * foot behind it at a right angle; the chest drops over the back leg and sweeps low round to the front leg.
 */
const BT_STANCE: Pose = pose(STAND, {
  pos: [0.0, 0.93, -0.03],
  rot: [-48, 4, 0, 0],
  hpL: [26, 40, -30],
  knL: 20,
  anL: 4,
  hpR: [14, 60, -20],
  knR: 18,
  anR: 6,
  shL: [70, 70, 0],
  shR: [70, 96, 0],
  elL: 18,
  elR: 14,
  hdL: 0.2,
  hdR: 0.2,
});
const btIn = (deep: number): Key[] => [
  key(0, BT_STANCE, { hold: 0.3 }),
  // wind up: weight over the back leg, arms round to the right
  key(0.55, BT_STANCE, { pos: [-0.05, 0.88, -0.14], rot: [-74, 18, 0, 0], hpL: [40, 70, -40], knL: 22, hpR: [46, 10, 0], knR: 50, anR: 16, sp: [4, 0, -8], ch: [2, 0, -12], nk: [0, 0, 8], shL: [80, 20, 0], shR: [80, 110, 0], elL: 24 }),
  // the chest drops over the back leg
  key(0.82, BT_STANCE, { pos: [-0.04, 0.84, -0.04], rot: [-58, 26 + 34 * deep, 0, 0], hpL: [60, 60, -40], knL: 30, anL: 10, hpR: [80, 6, 0], knR: 46, anR: 16, sp: [8, 0, -4], ch: [6, 0, -4], nk: [-14, 0, 4], shL: [70, 50, 0], shR: [66, 80, 0], elL: 18, elR: 18 }),
  // and sweeps low round to the front leg, the back heel peels off
  key(1.02, BT_STANCE, { pos: [0.05, 0.85, 0.12], rot: [-10, 24 + 44 * deep, 0, 0], hpL: [88, 4, 0], knL: 58, anL: 44 * deep - 12, hpR: [14, 20, 0], knR: 26, anR: -24, toR: 40, sp: [8, 0, 0], ch: [6, 0, 4], nk: [-20, 0, 4], shL: [66, 70, 0], shR: [70, 50, 0], elL: 18, elR: 18 }),
];
const btInPins = (): Contact[] => [
  { limb: 'fL', from: 0, to: 1.0, at: [0.1, 0.08, 0.24], y: 'floor', flat: true, yaw: 0 },
  { limb: 'fL', from: 1.02, to: 1.13, at: [0.1, 0.022, 0.388], y: 'floor', on: 'toes' },
  { limb: 'fR', from: 0, to: 0.84, at: [-0.06, 0.08, -0.3], y: 'floor', flat: true, yaw: -90 },
  { limb: 'fR', from: 0.88, to: 0.98, at: [-0.2, 0.022, -0.3], y: 'floor', on: 'toes' },
];

STEPS_TWIST.push({
  // stance, dip and sweep, then the back leg kicks up behind and the front foot pushes off last: a low butterfly kick
  // for half a turn, chest down, legs passing high; lands on the kicking leg, then the other, facing the start
  id: 'low-butterfly-half-turn',
  name: 'Low butterfly-kick half turn',
  view: 58,
  tilt: 12,
  speed: 0.45,
  still: 5,
  keys: [
    ...btIn(1),
    // take-off: the right leg kicks up behind, the left foot leaves last
    key(1.18, STAND, { pos: [0.12, 1.02, 0.3], rot: [44, 80, 0, 0], hpL: [66, 2, 0], knL: 10, anL: -32, toL: 30, hpR: [-26, 6, 0], knR: 6, anR: -36, toR: 0, sp: [0, 0, 0], ch: [-6, 0, 4], nk: [-26, 0, 0], shL: [80, 74, 0], shR: [80, 66, 0], elL: 14, elR: 14, air: 0.17 }),
    // the legs scissor behind, the chest still low
    key(1.32, sym({ sh: [84, 72, 0], el: 14, hd: 0.2 }), { rot: [92, 80, 0, 0], hpL: [2, 14, 0], knL: 18, anL: -36, toL: 0, hpR: [4, 14, 0], knR: 4, anR: -36, sp: [-4, 0, 0], ch: [-8, 0, 0], nk: [-26, 0, 0] }),
    // the right leg reaches down, the left is the high one now
    key(1.46, sym({ sh: [84, 66, 0], el: 14 }), { rot: [136, 60, 0, 0], hpL: [-24, 10, 0], knL: 12, anL: -36, hpR: [54, 4, 0], knR: 10, anR: -10, sp: [0, 0, 0], ch: [-4, 0, 0], nk: [-20, 0, 0] }),
    key(1.6, STAND, sym({ sh: [80, 60, 0], el: 14 }), { pos: [0.16, 0.89, 0.78], rot: [160, 34, 0, 0], hpL: [-20, 10, 0], knL: 24, anL: -30, hpR: [52, 0, 0], knR: 34, anR: 12, toR: 0, sp: [4, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0], land: true }),
    // the left foot swings round close to the floor and lands beside it
    key(1.71, STAND, sym({ sh: [76, 52, 0], el: 14 }), { pos: [0.14, 0.85, 0.82], rot: [170, 26, 0, 0], hpL: [44, 14, 0], knL: 104, anL: 0, hpR: [56, 0, 0], knR: 52, anR: 18, sp: [6, 0, 0], ch: [0, 0, 0], nk: [-12, 0, 0] }),
    key(1.84, STAND, sym({ sh: [70, 40, 0], el: 14 }), { pos: [0.1, 0.83, 0.83], rot: [178, 20, 0, 0], hpL: [60, 6, 0], knL: 76, anL: 14, hpR: [54, 0, 0], knR: 62, anR: 20, sp: [8, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0] }),
    key(2.05, STAND, sym({ hp: [58, 0, 0], kn: 70, an: 22, sh: [50, 30, 0], el: 14 }), { pos: [0.06, 0.8, 0.84], rot: [180, 14, 0, 0], sp: [8, 0, 0], nk: [-8, 0, 0] }),
    key(2.7, STAND, { pos: [0.06, 0.98, 0.78], rot: [180, 0, 0, 0], hold: 0.3 }),
  ],
  contacts: [
    ...btInPins(),
    { limb: 'fR', from: 1.6, to: 3.0, at: [0.18, 0.08, 0.78], y: 'floor', flat: true },
    { limb: 'fL', from: 1.86, to: 3.0, at: [-0.06, 0.08, 0.78], y: 'floor', flat: true, yaw: 180 },
  ],
});

/** the landing of the b-twist steps: right foot, then left, facing the start; from time t, pelvis landing at z */
const btOut = (t: number, z: number): Key[] => [
  key(t, STAND, sym({ sh: [84, 54, 0], el: 14 }), { pos: [0.16, 0.89, z], rot: [164, 24, 0, 360], hpL: [6, 8, 0], knL: 54, anL: -20, toL: 0, hpR: [44, 0, 0], knR: 34, anR: 12, toR: 0, sp: [4, 0, 0], ch: [0, 0, 0], nk: [-12, 0, 0], land: true }),
  key(t + 0.11, STAND, sym({ sh: [78, 46, 0], el: 14 }), { pos: [0.13, 0.84, z + 0.03], rot: [173, 20, 0, 360], hpL: [58, 10, 0], knL: 106, anL: 6, hpR: [54, 0, 0], knR: 56, anR: 20, sp: [6, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
  key(t + 0.24, STAND, sym({ sh: [70, 38, 0], el: 14 }), { pos: [0.1, 0.82, z + 0.05], rot: [179, 16, 0, 360], hpL: [66, 4, 0], knL: 84, anL: 16, hpR: [54, 0, 0], knR: 66, anR: 22, sp: [8, 0, 0], nk: [-8, 0, 0] }),
  key(t + 0.45, STAND, sym({ hp: [58, 0, 0], kn: 70, an: 22, sh: [50, 30, 0], el: 14 }), { pos: [0.06, 0.8, z + 0.06], rot: [180, 14, 0, 360], sp: [8, 0, 0], nk: [-8, 0, 0] }),
  key(t + 1.1, STAND, { pos: [0.06, 0.98, z], rot: [180, 0, 0, 360], hold: 0.3 }),
];
const btOutPins = (t: number, z: number): Contact[] => [
  { limb: 'fR', from: t, to: t + 1.4, at: [0.18, 0.08, z], y: 'surface', flat: true },
  { limb: 'fL', from: t + 0.26, to: t + 1.4, at: [-0.06, 0.08, z], y: 'surface', flat: true, yaw: 180 },
];

STEPS_TWIST.push(
  {
    // the dip joined to the arms-in spin: a half dip, a small back-leg kick, off the front foot, then once round
    // tilted, landing facing the start
    id: 'dipped-540',
    name: 'Dipped 540',
    view: 58,
    tilt: 10,
    speed: 0.45,
    still: 6,
    keys: [
      ...btIn(0.4),
      key(1.18, STAND, { pos: [0.1, 1.05, 0.28], rot: [30, 40, 0, 20], hpL: [36, 2, 0], knL: 10, anL: -32, toL: 30, hpR: [-20, 6, 0], knR: 14, anR: -34, toR: 0, sp: [0, 0, 0], ch: [-6, 0, 8], nk: [-16, 0, 8], shL: [110, 60, 0], shR: [96, 50, 0], elL: 24, elR: 30, air: 0.3 }),
      // arms in, legs together: the body turns round its tilted length
      key(1.32, TWIST_BODY, { rot: [58, 46, 0, 122], hpR: [2, 0, 0], knR: 16, nk: [-8, 0, 0] }),
      key(1.45, TWIST_BODY, { rot: [92, 44, 0, 240], nk: [-8, 0, 0] }),
      key(1.58, sym({ sh: [84, 44, 0], el: 40, hd: 0.3 }), { rot: [132, 36, 0, 328], hpR: [40, 0, 0], knR: 18, anR: -20, hpL: [4, 4, 0], knL: 30, anL: -30, sp: [4, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
      ...btOut(1.74, 0.66),
    ],
    contacts: [...btInPins(), ...btOutPins(1.74, 0.66)],
  },
  {
    // over a low stack of cushions onto a mattress: back leg up, front foot off last, one flat twist, down on the
    // knees facing the start
    id: 'b-twist-over-cushions',
    name: 'B-twist over cushions onto a mattress',
    view: 56,
    tilt: 12,
    speed: 0.42,
    still: 6,
    props: [
      { kind: 'box', x: 0.05, z: 0.74, w: 0.94, d: 0.38, h: 0.15, soft: true },
      { kind: 'box', x: 0.05, z: 0.74, w: 0.84, d: 0.32, h: 0.3, soft: true },
      { kind: 'mat', x: 0.05, z: 1.78, w: 1.7, d: 1.6, h: 0.22 },
    ],
    keys: [
      ...btIn(1),
      key(1.18, STAND, { pos: [0.12, 1.05, 0.32], rot: [44, 78, 0, 6], hpL: [66, 2, 0], knL: 10, anL: -32, toL: 30, hpR: [-26, 6, 0], knR: 6, anR: -36, toR: 0, sp: [0, 0, 0], ch: [-6, 0, 4], nk: [-22, 0, 0], shL: [80, 74, 0], shR: [80, 66, 0], elL: 14, elR: 14, air: 0.42 }),
      // the left leg rises to join the right, arms pulling in
      key(1.32, sym({ sh: [54, 40, 30], el: 70, hd: 0.4 }), { rot: [74, 86, 0, 66], hpL: [24, 0, 0], knL: 10, anL: -36, toL: 0, hpR: [-4, 0, 0], knR: 6, sp: [2, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0] }),
      key(1.45, TWIST_BODY, { rot: [96, 88, 0, 184], nk: [-8, 0, 0] }),
      key(1.58, TWIST_BODY, { rot: [118, 82, 0, 296], nk: [-8, 0, 0] }),
      // open, the knees fold under
      key(1.72, sym({ hp: [34, 6, 0], kn: 70, an: -30, sh: [90, 40, 0], el: 24, hd: 0.3 }), { rot: [152, 52, 0, 350], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-12, 0, 0] }),
      key(1.86, sym({ kn: 99, an: -15, sh: [84, 34, 0], el: 16 }), { pos: [0.061, 0.759, 1.325], rot: [174, 18, 0, 360], hpL: [15.7, 7, -6.3], hpR: [18.8, 8, 5.3], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0], land: true }),
      // the hips sink back toward the heels
      key(1.92, sym({ kn: 112.8, an: -15, sh: [82, 32, 0], el: 16 }), { pos: [0.06, 0.746, 1.424], rot: [175.5, 19, 0, 360], hpL: [30.1, 6.3, -4.8], hpR: [32.2, 3.1, 4.1] }),
      key(2.03, sym({ kn: 130.6, an: -15, sh: [80, 30, 0], el: 15 }), { pos: [0.06, 0.695, 1.547], rot: [177, 20, 0, 360], hpL: [49.8, 4.8, -3], hpR: [51.1, 1.6, 3.1], sp: [6, 0, 0], ch: [1, 0, 0], nk: [-10, 0, 0] }),
      key(2.24, sym({ hp: [65.5, 2.7, 0], kn: 139.7, an: -15, sh: [70, 24, 0], el: 14 }), { pos: [0.06, 0.655, 1.597], rot: [180, 26, 0, 360], sp: [8, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0] }),
      key(2.8, sym({ hp: [7, 12.3, 0], kn: 104.6, an: -15, sh: [12, 60, 0], el: 14 }), { pos: [0.06, 0.76, 1.382], rot: [180, 2, 0, 360], sp: [0, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0], hold: 0.35 }),
    ],
    contacts: [
      ...btInPins(),
      { limb: 'kL', from: 1.86, to: 3.15, at: [-0.05, 0, 1.36], y: 'surface' },
      { limb: 'kR', from: 1.86, to: 3.15, at: [0.17, 0, 1.36], y: 'surface' },
    ],
  },
);

/** hip-high padded barrier for the b-twist roll: 1.2 m long across the travel, half a metre deep */
const BARRIER = { x: 0.06, z: 0.9, w: 1.2, d: 0.48, h: 0.78 };

STEPS_TWIST.push({
  // padded barrier: dip, the right shoulder lands on the pad as the back leg kicks up, roll across the back and spin
  // off the far side onto the feet, facing the start
  id: 'b-twist-barrier-roll',
  name: 'B-twist roll over a padded barrier',
  view: 52,
  tilt: 12,
  speed: 0.5,
  still: 6,
  props: [
    { kind: 'box', ...BARRIER, soft: true },
    { kind: 'mat', x: 0.06, z: 1.86, w: 1.4, d: 1.4, h: 0.06 },
  ],
  keys: [
    // the left arm folds in, the right one reaches over the pad
    ...btIn(0.8).map((k): Key => (k.t > 0.7 ? { ...k, shR: k.t > 0.9 ? [142, 34, 0] : [92, 80, 0], elR: 34, shL: [58, 14, 40], elL: 130 } : k)),
    // the back leg kicks up first, the front foot pushes off, the right arm dips over the pad
    key(1.2, STAND, { pos: [0.08, 1.0, 0.3], rot: [50, 74, 0, 24], hpL: [62, 2, 0], knL: 16, anL: -28, toL: 34, hpR: [-20, 6, 0], knR: 14, anR: -34, toR: 0, sp: [4, 0, 0], ch: [2, 0, 6], nk: [-6, 0, 0], shL: [58, 14, 40], shR: [140, 0, 20], elL: 126, elR: 80 }),
    // right shoulder on the pad
    key(1.4, sym({ sh: [50, 16, 30], el: 100, hd: 0.4 }), { pos: [-0.08, 1.02, 0.62], rot: [82, 90, 0, 92], hpL: [44, 4, 0], knL: 40, anL: -34, toL: 0, hpR: [14, 0, 0], knR: 30, sp: [10, 0, 0], ch: [8, 0, 0], nk: [10, 0, 0] }),
    // across the back, knees a little tucked
    key(1.62, sym({ hp: [58, 4, 0], kn: 62, an: -34, sh: [44, 14, 40], el: 116, hd: 0.5 }), { pos: [-0.14, 0.93, 0.86], rot: [92, 92, 0, 180], sp: [12, 0, 0], ch: [10, 0, 0], nk: [16, 0, 0] }),
    // over the left side, the legs start down the far side
    key(1.84, sym({ hp: [52, 4, 0], kn: 50, an: -30, sh: [54, 20, 30], el: 96, hd: 0.4 }), { pos: [-0.12, 0.95, 1.08], rot: [104, 84, 0, 272], sp: [10, 0, 0], ch: [8, 0, 0], nk: [6, 0, 0] }),
    // the left arm stays folded on the chest while the body turns over it
    key(1.95, sym({ hp: [54, 5, 0], kn: 42, an: -18 }), { pos: [-0.08, 0.97, 1.2], rot: [122, 70, 0, 312], shL: [66, 0, 50], elL: 126, shR: [70, 26, 20], elR: 60, sp: [9, 0, 0], ch: [6, 0, 0], nk: [-2, 0, 0] }),
    // chest down, spinning off: the feet reach for the mat
    key(2.06, sym({ hp: [56, 6, 0], kn: 38, an: 0, hd: 0.2 }), { hpL: [68, 6, 0], knL: 64, shL: [86, 6, 30], elL: 104, shR: [80, 30, 0], elR: 40, pos: [-0.04, 0.99, 1.32], rot: [140, 52, 0, 346], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-10, 0, 0] }),
    key(2.24, STAND, sym({ hp: [52, 4, 0], kn: 48, an: 14, to: 0, sh: [78, 30, 0], el: 20 }), { pos: [0.02, 0.92, 1.55], rot: [170, 24, 0, 360], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-8, 0, 0] }),
    key(2.46, STAND, sym({ hp: [66, 4, 0], kn: 80, an: 24, sh: [60, 26, 0], el: 14 }), { pos: [0.06, 0.82, 1.63], rot: [180, 16, 0, 360], sp: [8, 0, 0], nk: [-8, 0, 0] }),
    key(3.1, STAND, { pos: [0.06, 1.04, 1.55], rot: [180, 0, 0, 360], hold: 0.3 }),
  ],
  contacts: [
    ...btInPins().map((c) => (c.from > 1.0 ? { ...c, to: 1.16 } : c)),
    { limb: 'trunk', from: 1.42, to: 1.86, y: BARRIER.h - 0.03 },
    { limb: 'fR', from: 2.22, to: 3.4, at: [0.18, 0, 1.55], y: 'surface', flat: true },
    { limb: 'fL', from: 2.3, to: 3.4, at: [-0.06, 0, 1.55], y: 'surface', flat: true, yaw: 180 },
  ],
});

/**
 * A finished skill done on the trampoline: the flight between take-off and landing lasts `f` times longer and rises
 * `air` metres, everything moves by `by`, and the bed gives under the push and the landing.
 */
function onBed(m: Motion, o: { id: string; name: string; take: number; land: number; f: number; air: number; by?: V3; push?: number; prep?: number; view?: Motion['view']; still?: number; rise?: (k: Key) => Key }): Motion {
  const D = (o.land - o.take) * (o.f - 1);
  const by = o.by ?? [0, 0, 0];
  const take = o.take * (o.prep ?? 1);
  const time = (t: number) => (t <= o.take ? t * (o.prep ?? 1) : t >= o.land ? take + D + (t - o.take) : take + (t - o.take) * o.f);
  const last = m.keys[m.keys.length - 1];
  const end = time(last.t) + (last.hold ?? 0);
  const L = time(o.land);
  const push = o.push ?? 0.16;
  return {
    ...m,
    id: o.id,
    name: o.name,
    tilt: 14,
    view: o.view ?? m.view,
    still: o.still ?? m.still,
    props: [{ kind: 'trampoline' }],
    bed: [[0, 0.03], [take - 0.22, push], [take, 0], [L, 0], [L + 0.26, 0.2], [L + 0.95, 0.03], [end, 0.03]],
    keys: m.keys.map((k) => {
      const q = moved({ ...k, t: time(k.t) }, by);
      if (k.air) q.air = o.air;
      return o.rise ? o.rise(q) : q;
    }),
    // the pushing foot stays on the bed right up to the take-off
    contacts: (m.contacts ?? []).map((c) => movedPin({ ...c, from: time(c.from), to: Math.abs(c.to - o.take) < 0.05 ? take - 0.01 : time(c.to) }, by)),
  };
}

STEPS_TWIST.push(
  // the b-twist on the trampoline: front foot in the middle of the bed, more height and time, feet landing
  onBed(of(TWISTS, 'b-twist'), { id: 'b-twist-trampoline', name: 'B-twist on a trampoline', take: 0.8, land: 1.4, f: 1.32, air: 0.74, by: [-0.3, 0, 0], view: 30, prep: 1.12 }),
);

/** the twist stance: left foot in front pointing into the twist, back foot turned out at a right angle */
const TWIST_STANCE: Pose = pose(STAND, {
  pos: [0, 0.94, 0],
  rot: [-30, 0, 0, 0],
  hpL: [18, 26, -16],
  knL: 14,
  anL: 4,
  hpR: [8, 56, -16],
  knR: 14,
  anR: 4,
  shL: [30, 40, 0],
  shR: [30, 60, 0],
  elL: 20,
  elR: 20,
});
const stancePins = (off: number, both: boolean): Contact[] => [
  { limb: 'fL', from: 0, to: off - 0.16, at: [0.1, 0.08, 0.16], y: 'floor', flat: true, yaw: 0 },
  { limb: 'fL', from: off - 0.1, to: off - 0.01, at: [0.1, 0.022, 0.308], y: 'floor', on: 'toes' },
  { limb: 'fR', from: 0, to: off - 0.34, at: [-0.04, 0.08, -0.22], y: 'floor', flat: true, yaw: -90 },
  { limb: 'fR', from: off - 0.3, to: both ? off - 0.03 : off - 0.2, at: [-0.188, 0.022, -0.22], y: 'floor', on: 'toes' },
];
/** an upright spin of `turn` degrees to the left from the twist stance; off the front foot alone, or off both */
function stanceSpin(o: { id: string; name: string; turn: number; flight: number; oneFoot: boolean; view: number; still: number }): Motion {
  const { turn, oneFoot } = o;
  const lift = 1.0;
  const land = lift + o.flight;
  const air = (9.81 * o.flight * o.flight) / 8 - 0.02;
  const at = (f: number) => lift + f * o.flight;
  const z = 0.34;
  const foot = (x: number, toes = false): V3 => {
    const p = turnPt(toes ? [x, 0.022, 0.148] : [x, 0.08, 0], turn);
    return [p[0], p[1], p[2] + z];
  };
  const down = (t: number, base: Pose, ...more: Pose[]): Key => {
    const q = turned(pose(base, ...more), turn);
    return key(t, q, { pos: [q.pos![0], q.pos![1], q.pos![2] + z] });
  };
  return {
    id: o.id,
    name: o.name,
    view: o.view,
    tilt: 8,
    speed: 0.48,
    still: o.still,
    keys: [
      key(0, TWIST_STANCE, { hold: 0.35 }),
      // wind up against the turn, weight over the back leg
      key(0.56, TWIST_STANCE, { pos: [-0.03, 0.87, -0.06], rot: [-60, 10, 0, 0], hpL: [34, 52, -30], knL: 30, anL: 10, hpR: [40, 18, 0], knR: 50, anR: 18, ch: [0, 0, -10], nk: [0, 0, 12], shL: [66, 0, 0], shR: [40, 110, 0], elL: 30 }),
      // onto the front leg, the arms sweeping round
      key(0.84, TWIST_STANCE, { pos: [0.01, 0.9, 0.1], rot: [-14, 8, 0, 0], hpL: [44, 4, 0], knL: 52, anL: 20, hpR: oneFoot ? [30, 12, 0] : [20, 16, 6], knR: oneFoot ? 74 : 65, anR: -8, toR: 10, ch: [0, 0, -4], nk: [0, 0, 4], shL: [70, 50, 0], shR: [60, 70, 0], elL: 20, elR: 20 }),
      // up off the front foot, arms rising
      key(lift, STAND, { pos: oneFoot ? [0, 1.03, 0.29] : [-0.044, 1.0, 0.065], rot: [turn * 0.05, 0, 0, 0], hpL: oneFoot ? [10, 0, 0] : [18, -10, 5], knL: 18, anL: -27, toL: 24, hpR: oneFoot ? [74, 0, 0] : [-10, 14, -5], knR: oneFoot ? 86 : 26, anR: -28, toR: oneFoot ? 0 : 20, ch: [-4, 0, 8], nk: [-2, 0, 8], shL: [130, 30, 0], shR: [130, 10, 0], elL: 24, elR: 30, air }),
      key(at(0.24), STAND, WRAP, { rot: [turn * 0.2, 0, 0, 0], hpL: [2, 0, 0], knL: 6, anL: -34, toL: 0, hpR: oneFoot ? [66, 0, 0] : [2, 0, 0], knR: oneFoot ? 80 : 6, anR: -30, toR: 0, ch: [0, 0, 4] }),
      key(at(0.5), STAND, WRAP, { rot: [turn * 0.55, 0, 0, 0], hpL: [2, 0, 0], knL: 10, anL: -34, hpR: oneFoot ? [40, 0, 0] : [2, 0, 0], knR: oneFoot ? 46 : 6, anR: -30 }),
      key(at(0.77), STAND, WRAP, { rot: [turn * 0.88, 0, 0, 0], hpL: oneFoot ? [14, 0, 0] : [6, 0, 0], knL: oneFoot ? 40 : 12, anL: -30, hpR: [12, 0, 0], knR: 14, anR: -26, ch: [0, 0, -2] }),
      ...(oneFoot
        ? [
            // down on the right foot first, arms open
            { ...down(land, STAND, { pos: [0, 0.95, -0.02], hpL: [40, 2, 0], knL: 84, anL: -8, hpR: [24, 0, 0], knR: 26, anR: -2, shL: [84, 50, 0], shR: [84, 50, 0], elL: 16, elR: 16 }), land: true },
            down(land + 0.16, STAND, sym({ sh: [80, 40, 0], el: 16 }), { pos: [0, 0.86, -0.05], rot: [0, 10, 0, 0], hpL: [54, 2, 0], knL: 66, anL: 12, hpR: [50, 0, 0], knR: 60, anR: 16, sp: [4, 0, 0] }),
            down(land + 0.34, STAND, sym({ hp: [60, 0, 0], kn: 72, an: 22, sh: [66, 26, 0], el: 16 }), { pos: [0, 0.81, -0.06], rot: [0, 13, 0, 0], sp: [6, 0, 0] }),
          ]
        : [{ ...down(land, TOUCH), land: true }, down(land + 0.08, CATCH), down(land + 0.28, ABSORB)]),
      down(land + 0.95, STAND, { pos: [0, 0.98, 0] }),
    ],
    contacts: [
      ...stancePins(lift, !oneFoot),
      ...(oneFoot
        ? [
            { limb: 'fR' as const, from: land + 0.04, to: land + 1.2, at: foot(-0.11), y: 'floor' as const, flat: true },
            { limb: 'fL' as const, from: land + 0.18, to: land + 1.2, at: foot(0.11), y: 'floor' as const, flat: true },
          ]
        : [
            { limb: 'fR' as const, from: land, to: land + 0.08, at: foot(-0.11, true), y: 'floor' as const, on: 'toes' as const },
            { limb: 'fL' as const, from: land, to: land + 0.08, at: foot(0.11, true), y: 'floor' as const, on: 'toes' as const },
            { limb: 'fR' as const, from: land + 0.1, to: land + 1.2, at: foot(-0.11), y: 'floor' as const, flat: true },
            { limb: 'fL' as const, from: land + 0.1, to: land + 1.2, at: foot(0.11), y: 'floor' as const, flat: true },
          ]),
    ],
  };
}

/**
 * Spins off the front foot that grow: 180, then 360, then 540. After each landing the left foot stays where it is and
 * the right foot steps back out into the twist stance, facing whichever way the turn ended.
 */
function growingSpins(): Motion {
  const keys: Key[] = [];
  const contacts: Contact[] = [];
  /** start time, heading and spot of the spin being added */
  let [t0, facing, spot]: [number, number, V3] = [0, 0, [0, 0, 0]];
  const spins = [[180, 0.4], [360, 0.46], [540, 0.58]] as const;
  spins.forEach(([turn, flight], i) => {
    const m = stanceSpin({ id: '', name: '', turn, flight, oneFoot: true, view: 0, still: 0 });
    const land = 1.0 + flight;
    const put = (p: V3): V3 => {
      const q = turnPt(p, facing);
      return [q[0] + spot[0], q[1], q[2] + spot[2]];
    };
    const place = (k: Key): Key => ({
      ...k,
      t: k.t + t0,
      ...(k.pos ? { pos: put(k.pos) } : {}),
      ...(k.rot ? { rot: [k.rot[0] + facing, k.rot[1], k.rot[2], k.rot[3]] as Pose['rot'] } : {}),
    });
    const more = i < spins.length - 1;
    const own = m.keys.map((k, n) => (n === 0 && i > 0 ? { ...k, hold: 0.15 } : k));
    if (more) {
      own.pop();
      // weight on the left foot, the right foot lifts to step back
      const step = turned(pose(STAND, { pos: [0.06, 0.95, -0.03], rot: [-10, 2, 0, 0], hpL: [12, 8, 0], knL: 18, anL: 8, hpR: [14, 40, 0], knR: 84, anR: 14, shL: [34, 34, 0], shR: [34, 44, 0], elL: 18, elR: 18 }), turn);
      own.push(key(land + 0.8, step, { pos: [step.pos![0], step.pos![1], step.pos![2] + 0.34] }));
    }
    keys.push(...own.map(place));
    for (const c of m.contacts ?? []) {
      const landing = c.from >= land;
      const to = landing && more ? (c.limb === 'fR' ? land + 0.5 : land + 1.1) : c.to;
      contacts.push({ ...c, from: c.from + t0 - (i > 0 && c.from === 0 && c.limb === 'fR' ? 0.1 : 0), to: to + t0, ...(c.at ? { at: put(c.at) } : {}), ...(c.on ? {} : { yaw: (c.yaw ?? turn) + facing }) });
    }
    spot = put([0, 0, 0.34]);
    facing += turn;
    spot = put([0.01, 0, -0.16]);
    t0 += land + 1.12;
  });
  return {
    id: 'one-foot-spin-360',
    name: '180, 360 and 540 off the front foot',
    view: 40,
    tilt: 8,
    speed: 0.55,
    still: 13,
    keys,
    contacts,
  };
}

/**
 * An h-twist key with its tilt in the air scaled by `f`; from the landing (time `land`) on, the chest comes forward
 * over the feet while the knees give.
 */
const hLand = (k: Key, land: number, f: number): Key => {
  if (!k.rot) return k;
  const [h, s, r, tw] = k.rot;
  if (k.t > land + 0.05) return { ...k, rot: [h, k.t < land + 0.3 ? -4 : s ? -16 : 0, r, tw] };
  return s > (f < 1 ? 35 : 45) ? { ...k, rot: [h, s * f, r, tw] } : k;
};

STEPS_TWIST.push(
  // the dip left out: the right knee drives up and the body turns upright off the front foot alone, half a turn more
  // each time
  growingSpins(),
  // a 540 from the twist stance, landing facing back
  stanceSpin({ id: 'twist-stance-540', name: '540 from the twist stance', turn: 540, flight: 0.58, oneFoot: false, view: 40, still: 0 }),
  // front foot in the middle of the bed, more height and time for the same dip, kick and wrap
  onBed(of(TWISTS, 'a-twist'), { id: 'a-twist-trampoline', name: 'A-twist on a trampoline', take: 0.73, land: 1.39, f: 1.3, air: 0.82, by: [0, 0, 0], prep: 1.1 }),
  // lean further and kick harder: nearly flat over the bed, back on the feet
  onBed(of(TWISTS, 'h-twist'), {
    id: 'h-twist-trampoline',
    name: 'H-twist, flatter, on a trampoline',
    take: 0.68,
    land: 1.3,
    f: 1.3,
    air: 0.82,
    by: [0, 0, -0.2],
    prep: 1.25,
    push: 0.13,
    rise: (k) => hLand(k.air ? { ...k, pos: [0.02, 1.07, -0.08], hpL: [46, 0, 0], knL: 24, anL: -30 } : k, 1.65, 1.28),
  }),
);

/** a short walk-in step (right foot, then left into the lunge) before a motion that starts from the aerial lunge */
const WALK = 0.7;
const walkIn: Key[] = [
  key(0, STAND, { pos: [-1.42, 0.98, 0], rot: [0, 0, 0, 90], hpR: [0, 180, 0], hold: 0.15 }),
  key(0.34, STAND, sym({ sh: [30, 6, 0], el: 14 }), { pos: [-1.24, 0.95, 0], rot: [0, 0, 3, 90], hpR: [-32, 180, 0], knR: 22, anR: 2, hpL: [-8, 0, 0], knL: 16, anL: -10, toL: 30 }),
  key(0.62, STAND, sym({ sh: [112, 6, 0], el: 12 }), { pos: [-0.98, 0.955, 0], rot: [0, 0, 3, 90], hpR: [-4, 180, 0], knR: 16, anR: 10, hpL: [36, 0, 0], knL: 72, anL: 4, toL: 0 }),
];

/** the aerial slower and lower: the left hand catches the floor under the shoulder as the body turns over */
function handCatch(): Motion {
  const F = 1.25;
  const T0 = 0.52;
  const time = (t: number) => (t <= T0 ? t : T0 + (t - T0) * F);
  /** pelvis and catching arm through the middle */
  const low: Record<string, Pose> = {
    0.73: { pos: [-0.3, 1.03, 0], shL: [110, 70, -60], elL: 30, prL: 90, wrL: [40, 0] },
    0.86: { pos: [-0.09, 0.96, 0], knL: 26, shL: [143, 100, -70], elL: 50, prL: 115, wrL: [70, 0] },
    0.98: { pos: [0.1, 0.92, 0], shL: [143, 130, -70], elL: 60, prL: 115, wrL: [70, 0] },
    1.1: { pos: [0.29, 0.97, 0], knR: 30, shL: [104, 130, -50], elL: 74, prL: 90, wrL: [80, 0] },
    1.23: { pos: [0.5, 1.015, 0] },
  };
  const keys = aerialKeys().map((k): Key => {
    const { air: _a, land: _l, ...q } = k;
    const at = low[k.t.toFixed(2).replace(/0$/, '')];
    return { ...q, t: time(k.t), ...at };
  });
  return {
    ...of(TWISTS, 'aerial'),
    id: 'a-twist-hand-catch',
    name: 'Inverted dip with a hand catch',
    keys,
    contacts: [
      // the pushing foot leaves as the hand comes down, the landing foot is down before the hand has left for long
      ...aerialContacts().map((c) => ({ ...c, from: c.from === 1.24 ? time(1.2) : time(c.from), to: c.to === 0.72 ? 0.82 : time(c.to) })),
      { limb: 'hL', from: 0.95, to: 1.14, at: [0.09, 0.03, -0.1], flat: true, yaw: 110 },
    ],
  };
}

STEPS_TWIST.push(
  handCatch(),
  {
    // a short walk-in step, then dip, kick and twist with no hands onto a thick mat, right foot first, then left
    ...raised(of(TWISTS, 'a-twist'), { id: 'a-twist-thick-mat', name: 'A-twist onto a thick mat', land: 1.39, h: 0.24 }),
  },
  {
    // the front leg stays put: the chest dips toward the front leg, the back leg walks over behind for half a turn and
    // steps down ahead, then the other foot joins; no jump, facing the start at the end
    id: 'front-foot-dip-half-turn',
    name: 'Front-foot dip half turn',
    view: 52,
    tilt: 12,
    speed: 0.5,
    still: 4,
    keys: [
      key(0, STAND, { pos: [0.02, 0.93, -0.02], hpL: [30, 0, 0], knL: 32, anL: 8, hpR: [-16, 0, 0], knR: 10, anR: 0, toR: 20, shL: [50, 70, 0], shR: [50, 70, 0], elL: 14, elR: 14, hold: 0.3 }),
      // the chest dips straight toward the front leg, arms sweeping down
      key(0.62, STAND, { pos: [0.04, 0.88, 0.08], rot: [4, 46, 0, 0], hpL: [80, 0, 0], knL: 44, anL: 14, hpR: [16, 0, 0], knR: 22, anR: -14, toR: 40, sp: [8, 0, 0], ch: [6, 0, 6], nk: [-12, 0, 0], shL: [60, 60, 0], shR: [76, 40, 0], elL: 16, elR: 16 }),
      // the back leg walks up and over behind, the front foot starts to pivot
      key(0.92, STAND, { pos: [0.05, 0.93, 0.2], rot: [44, 74, 0, 0], hpL: [78, 6, 0], knL: 20, anL: 4, hpR: [-10, 10, 0], knR: 8, anR: -34, toR: 0, sp: [6, 0, 0], ch: [2, 0, 8], nk: [-18, 0, 0], shL: [80, 74, 0], shR: [80, 70, 0], elL: 14, elR: 14 }),
      key(1.16, STAND, { pos: [0.05, 0.96, 0.32], rot: [98, 72, 0, 0], hpL: [76, 6, 0], knL: 14, anL: -4, hpR: [-6, 20, 0], knR: 6, anR: -34, sp: [4, 0, 0], ch: [0, 0, 4], nk: [-20, 0, 0], shL: [84, 74, 0], shR: [84, 74, 0], elL: 14, elR: 14 }),
      // the right leg reaches down ahead
      key(1.4, STAND, { pos: [0.06, 0.94, 0.46], rot: [142, 52, 0, 0], hpL: [66, 0, 0], knL: 14, anL: -6, hpR: [10, 6, 0], knR: 10, anR: -20, sp: [4, 0, 0], ch: [0, 0, 0], nk: [-16, 0, 0], shL: [80, 64, 0], shR: [80, 64, 0], elL: 14, elR: 14 }),
      key(1.62, STAND, { pos: [0.08, 0.9, 0.6], rot: [166, 28, 0, 0], hpL: [50, 0, 0], knL: 16, anL: -4, toL: 20, hpR: [18, 0, 0], knR: 32, anR: 10, sp: [4, 0, 0], ch: [0, 0, 0], nk: [-12, 0, 0], shL: [70, 54, 0], shR: [70, 54, 0], elL: 14, elR: 14 }),
      // weight onto it, the left foot steps back beside it
      key(1.86, STAND, { pos: [0.12, 0.9, 0.78], rot: [178, 12, 0, 0], hpL: [58, 0, 0], knL: 82, anL: 4, toL: 0, hpR: [30, 0, 0], knR: 36, anR: 14, sp: [4, 0, 0], nk: [-8, 0, 0], shL: [56, 44, 0], shR: [56, 44, 0], elL: 14, elR: 14 }),
      key(2.1, STAND, sym({ hp: [34, 0, 0], kn: 42, an: 16, sh: [40, 36, 0], el: 14 }), { pos: [0.08, 0.91, 0.86], rot: [180, 8, 0, 0], sp: [4, 0, 0], nk: [-6, 0, 0] }),
      key(2.7, STAND, { pos: [0.08, 0.98, 0.82], rot: [180, 0, 0, 0], hold: 0.3 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.6, at: [0.12, 0.08, 0.16], y: 'floor', flat: true, yaw: 0 },
      { limb: 'fL', from: 0.66, to: 1.64, at: [0.12, 0.022, 0.308], y: 'floor', on: 'toes' },
      { limb: 'fR', from: 0, to: 0.44, at: [-0.12, 0.08, -0.34], y: 'floor', flat: true, yaw: -30 },
      { limb: 'fR', from: 0.48, to: 0.64, at: [-0.194, 0.022, -0.212], y: 'floor', on: 'toes' },
      { limb: 'fR', from: 1.54, to: 3.0, at: [0.2, 0.08, 0.82], y: 'floor', flat: true, yaw: 180 },
      { limb: 'fL', from: 2.02, to: 3.0, at: [-0.04, 0.08, 0.82], y: 'floor', flat: true, yaw: 180 },
    ],
  },
);
{
  // the walk-in step in front of the a-twist onto the thick mat
  const m = of(STEPS_TWIST, 'a-twist-thick-mat');
  const lunge = m.keys[0];
  m.props = [{ kind: 'mat', x: 1.02, z: 0, w: 1.9, d: 1.6, h: 0.24 }];
  m.still = 7;
  m.keys = [
    ...walkIn,
    { ...lunge, t: 0.92, hold: 0.05 },
    ...m.keys.slice(1).map((k) => {
      const q = moved(k, [0, 0, 0], WALK);
      if (k.air) q.air = 0.4;
      return q;
    }),
  ];
  m.contacts = [
    { limb: 'fL', from: 0, to: 0.22, at: [-1.42, 0.08, -0.1], y: 'floor', flat: true },
    { limb: 'fL', from: 0.26, to: 0.44, at: [-1.272, 0.022, -0.1], y: 'floor', on: 'toes' },
    { limb: 'fR', from: 0, to: 0.12, at: [-1.42, 0.08, 0.1], y: 'floor', flat: true },
    ...(m.contacts ?? []).map((c) => {
      const q = movedPin(c, [0, 0, 0], WALK);
      if (c.from === 0) q.from = c.limb === 'fR' ? 0.36 : 0.9;
      return q;
    }),
  ];
}

STEPS_TWIST.push(
  {
    // lean out over the front leg, jump off it and kick the back leg up in one moment; only slightly tilted
    ...of(TWISTS, 'h-twist'),
    id: 'h-twist-small-lean',
    name: 'Lean and kick, small tilt',
    keys: of(TWISTS, 'h-twist').keys.map((k): Key => {
      const q = hLand(k, 1.3, 0.46);
      if (k.t === 0.5) return { ...q, rot: [0, 18, 0, 0] };
      return k.air ? { ...q, rot: [0, 26, 0, 30], hpR: [-16, 10, 0], knR: 26 } : q;
    }),
  },
  (() => {
    // the flat version off the ground: the lean and kick lay the body out, arms in for the turn, open to land
    const h = 0.22;
    const m = raised(of(TWISTS, 'h-twist'), { id: 'h-twist-crash-mat', name: 'H-twist onto a crash mat', land: 1.3, h });
    return {
      ...m,
      props: [{ kind: 'mat', x: 0.02, z: 1.45, w: 1.7, d: 2.0, h }],
      keys: m.keys.map((k): Key => {
        const q = moved(hLand(k, 1.3, 1.24), k.t > 1.2 ? [0, 0, 0.42] : [0, 0, 0]);
        if (k.air) q.air = 0.4;
        if (k.t === 1.16) q.hpR = [48, 0, 0];
        return q;
      }),
      contacts: (m.contacts ?? []).map((c) => (c.from >= 1.3 ? movedPin(c, [0, 0, 0.42]) : c)),
    } satisfies Motion;
  })(),
);
