/**
 * Twisting skills: jump turns, the aerial and twisting somersaults.
 * Take-off and landing poses are shared with flips.ts so every jump in the family starts and ends the same way.
 */
import { key, mirror, pose, STAND, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose, V3 } from '../types';
import { ABSORB, BALL, CATCH, DIP, DRIVE, LIFT, PUSH, TOUCH, feetFlat, feetToes, hurdle, hurdleContacts, blockContacts, BLOCK_Z, lean, RO_CONTACTS, RO_KEYS, slant, STAND_STEP } from './flips.ts';

/** rotate a point about the vertical axis through the origin (heading + turns left) */
export const turnPt = (p: V3, deg: number): V3 => {
  const r = (deg * Math.PI) / 180;
  return [p[0] * Math.cos(r) + p[2] * Math.sin(r), p[1], -p[0] * Math.sin(r) + p[2] * Math.cos(r)];
};
/** a pose with its pelvis offset turned by deg and the heading added */
export const turned = (p: Pose, deg: number): Pose => {
  const q = p.pos ?? [0, 0.98, 0];
  const r = p.rot ?? [0, 0, 0, 0];
  return { ...p, pos: turnPt(q, deg), rot: [r[0] + deg, r[1], r[2], r[3]] };
};
/** both feet pinned after a turn of deg (flat on the floor or on the balls) */
export const feetTurned = (from: number, to: number, deg: number, toes = false): Contact[] =>
  (toes
    ? [
        { limb: 'fL', at: turnPt([0.12, 0.022, 0.148], deg) },
        { limb: 'fR', at: turnPt([-0.12, 0.022, 0.148], deg) },
      ]
    : [
        { limb: 'fL', at: turnPt([0.12, 0.08, 0], deg) },
        { limb: 'fR', at: turnPt([-0.12, 0.08, 0], deg) },
      ]
  ).map((c) => ({ ...(c as Contact), from, to, y: 'floor', ...(toes ? { on: 'toes' } : { flat: true }) }) as Contact);

/** forearms folded across the chest: the arm position that makes a twist fast */
export const WRAP: Pose = { shL: [34, 24, 40], shR: [34, 24, 40], elL: 122, elR: 122, hdL: 0.5, hdR: 0.5 };
/** a long, tight body for twisting: legs together, toes pointed, slight hollow */
export const TWIST_BODY: Pose = pose(sym({ hp: [12, 0, 0], kn: 6, an: -38, to: 0 }), WRAP, { sp: [6, 0, 0], ch: [4, 0, 0], nk: [-2, 0, 0] });

// ---------------------------------------------------------------- jump turns
/**
 * A straight jump with a turn of `turn` degrees: wind the shoulders up the other way in the dip,
 * swing the arms up, pull them in to the chest at the top so the spin speeds up, open them to stop it,
 * land soft facing the new way.
 */
function jumpTurn(id: string, name: string, turn: number, flight: number, still: number): Motion {
  const lift = 0.95;
  const land = lift + flight;
  // apex height above the take-off point for this flight time
  const air = Math.max(0.1, (9.81 * flight * flight) / 8 - 0.045);
  const at = (f: number) => lift + f * flight;
  return {
    id,
    name,
    view: 24,
    tilt: 8,
    speed: 0.48,
    still,
    keys: [
      key(0, STAND, { hold: 0.3 }),
      // dip, arms back, shoulders wound up against the turn
      key(0.7, DIP, { rot: [-14, 18, 0, 0], ch: [0, 0, -12] }),
      key(0.84, DRIVE, { rot: [-8, 10, 0, 0], ch: [-4, 0, -6] }),
      key(0.91, PUSH, { rot: [0, 2, 0, 0], ch: [-4, 0, 4] }),
      // leave the floor already turning, arms high
      key(lift, LIFT, { rot: [turn * 0.04, 0, 0, 0], ch: [-4, 0, 8], air }),
      // arms pull in to the chest: the turn speeds up
      key(at(0.22), LIFT, WRAP, { rot: [turn * 0.18, 0, 0, 0], ch: [0, 0, 4] }),
      key(at(0.5), LIFT, WRAP, { rot: [turn * 0.56, 0, 0, 0], ch: [0, 0, 0] }),
      key(at(0.76), LIFT, WRAP, { rot: [turn * 0.88, 0, 0, 0], ch: [0, 0, -2] }),
      // arms open to stop the spin, legs reach for the floor
      key(land, turned(TOUCH, turn), { land: true }),
      key(land + 0.08, turned(CATCH, turn)),
      key(land + 0.28, turned(ABSORB, turn)),
      key(land + 0.95, turned(STAND, turn)),
    ],
    contacts: [
      ...feetFlat(0, 0.7),
      ...feetToes(0.7, 0.86),
      ...feetTurned(land, land + 0.08, turn, true),
      ...feetTurned(land + 0.1, land + 0.95, turn),
    ],
  };
}

// ---------------------------------------------------------------- the aerial
/** lunge on the left leg, facing +x along the line of travel, arms up by the ears */
const AER_LUNGE: Pose = pose(STAND, sym({ sh: [176, 10, 0], el: 2, hd: 0.1 }), {
  pos: [-0.62, 0.92, 0],
  rot: [0, 0, 4, 90],
  hpL: [42, 0, 0],
  knL: 40,
  anL: 8,
  hpR: [16, 180, 0],
  knR: 8,
  anR: 16,
  sp: [-4, 0, 0],
  ch: [0, 0, 0],
  nk: [2, 0, 0],
});
const AER_MID = 0.98;
const AER_CX = 0.1;
/** the way into the aerial, up to the inverted split in the middle of the flight */
const aerialIn: Key[] = [
  key(0, AER_LUNGE, { hold: 0.3 }),
  // the back heel peels up, arms on their way down
  key(0.42, AER_LUNGE, {
    pos: [-0.54, 0.89, 0],
    rot: [0, 0, 10, 90],
    hpL: [50, 0, 0],
    knL: 50,
    anL: 12,
    hpR: [2, 180, 0],
    knR: 44,
    anR: -10,
    toR: 48,
    shL: [40, 10, 0],
    shR: [40, 10, 0],
    elL: 8,
    elR: 8,
    sp: [4, 0, 0],
    ch: [4, 0, 0],
    nk: [-2, 0, 0],
  }),
  // arms swing down and back, the front knee loads, the chest starts to drop over it
  key(0.52, AER_LUNGE, {
    pos: [-0.46, 0.86, 0],
    rot: [0, 0, 16, 90],
    hpL: [58, 0, 0],
    knL: 62,
    anL: 16,
    hpR: [2, 180, 0],
    knR: 54,
    anR: -30,
    toR: 54,
    shL: [-40, 0, 0],
    shR: [-40, 0, 0],
    elL: 10,
    elR: 10,
    sp: [10, 0, 0],
    ch: [8, 0, 0],
    nk: [-6, 0, 0],
  }),
  // drive off the front leg, the back leg whips up and over, arms swing through to the sides
  key(0.73, {
    pos: [-0.3, 0.98, 0],
    rot: [0, 0, 64, 66],
    hpL: [72, 16, 0],
    knL: 26,
    anL: -26,
    toL: 40,
    hpR: [62, 140, 0],
    knR: 8,
    anR: -36,
    toR: 0,
    shL: [90, 80, 0],
    shR: [90, 80, 0],
    elL: 12,
    elR: 12,
    hdL: 0.3,
    hdR: 0.3,
    sp: [18, 4, 0],
    ch: [12, 4, 0],
    nk: [-14, 0, 0],
    air: 0.31,
  }),
  // legs split wide over the top, chest low and facing the camera, eyes on the floor
  key(0.86, {
    rot: [0, 0, 124, 30],
    hpL: [50, 70, 0],
    knL: 4,
    anL: -38,
    hpR: [74, 110, 0],
    knR: 2,
    anR: -38,
    shL: [84, 86, 0],
    shR: [84, 86, 0],
    sp: [16, 8, 0],
    ch: [10, 8, 0],
    nk: [-16, 0, 0],
  }),
  key(AER_MID, sym({ hp: [70, 90, 0], kn: 2, an: -38, to: 0, sh: [82, 88, 0], el: 12, hd: 0.3 }), {
    rot: [0, 0, 180, 0],
    sp: [14, 0, 0],
    ch: [10, 0, 0],
    nk: [-16, 0, 0],
  }),
];
/** mirror the way in about the middle of the flight for the way out (lands right foot first, then left) */
export function aerialKeys(): Key[] {
  const out: Key[] = [...aerialIn];
  let acc: Key = { t: 0 };
  const full = aerialIn.map((k) => (acc = { ...acc, ...k }));
  for (let i = full.length - 2; i >= 0; i--) {
    const m = mirror(full[i]);
    const hold = aerialIn[i].hold ?? 0;
    const [x, y, z] = m.pos ?? [0, 0, 0];
    const [h, s, r, tw] = m.rot ?? [0, 0, 0, 0];
    const k: Key = { ...m, pos: [x + 2 * AER_CX, y, z], rot: [h, s, r + 360, tw], t: 2 * AER_MID - full[i].t - hold };
    if (hold) k.hold = hold;
    // the take-off key becomes the landing key; in-air keys keep no pelvis position
    if (aerialIn[i].air) k.land = true;
    out.push(k);
  }
  return out;
}
const aerialInContacts: Contact[] = [
  { limb: 'fL', from: 0, to: 0.6, at: [-0.38, 0.08, -0.1], y: 'floor', flat: true },
  { limb: 'fL', from: 0.6, to: 0.72, at: [-0.232, 0.022, -0.1], y: 'floor', on: 'toes' },
  { limb: 'fR', from: 0, to: 0.34, at: [-0.95, 0.08, 0.1], y: 'floor', flat: true },
  { limb: 'fR', from: 0.34, to: 0.41, at: [-0.81, 0.022, 0.1], y: 'floor', on: 'toes' },
];
const SWAP = { fL: 'fR', fR: 'fL', hL: 'hR', hR: 'hL' } as const;
export const aerialContacts = (): Contact[] => [
  ...aerialInContacts,
  ...aerialInContacts.map((c) => ({
    ...c,
    limb: SWAP[c.limb as 'fL' | 'fR'],
    from: 2 * AER_MID - c.to,
    to: 2 * AER_MID - c.from,
    at: [2 * AER_CX - c.at![0], c.at![1], c.at![2]] as V3,
  })),
];

// ---------------------------------------------------------------- twisting backflips from a stand
/** the standing backflip take-off (as in the reference backflip), arms finishing high */
export const backTakeOff = (): Key[] => [
  key(0, STAND, { hold: 0.35 }),
  key(0.62, STAND, sym({ hp: [72, 0, 0], kn: 88, an: 22, sh: [-55, 0, 0], el: 12 }), { pos: [0, 0.72, -0.02], rot: [0, 18, 0, 0], sp: [8, 0, 0], nk: [4, 0, 0] }),
  key(0.82, STAND, sym({ hp: [30, 0, 0], kn: 34, an: -18, to: 30, sh: [120, 0, 0], el: 10 }), { pos: [0, 0.96, -0.04], rot: [0, 2, 0, 0], sp: [3, 0, 0], ch: [-4, 0, 0], nk: [-6, 0, 0] }),
];
const backContacts = (land: number, end: number, twist: number): Contact[] => [
  { limb: ['fL', 'fR'], from: 0, to: 0.66, y: 'floor', flat: true },
  { limb: ['fL', 'fR'], from: 0.66, to: 0.84, y: 'floor', on: 'toes' },
  { limb: 'fL', from: land, to: end, at: offset(turnPt([0.12, 0.08, 0], twist), 0, -0.4), y: 'floor', flat: true },
  { limb: 'fR', from: land, to: end, at: offset(turnPt([-0.12, 0.08, 0], twist), 0, -0.4), y: 'floor', flat: true },
];
const offset = (p: V3, dx: number, dz: number): V3 => [p[0] + dx, p[1], p[2] + dz];

// ---------------------------------------------------------------- corkscrew
/** the way the J-step comes in, from the figure's left and behind, so that the take-off faces the front */
const J_IN = -54;
const J_SPOT: V3 = [0.15, 0, 1.0];
/** a point of the J-step (stepped off along +z, taking off over J_SPOT) placed so that the take-off is at the origin */
const jPt = (p: V3): V3 => {
  const q = turnPt([p[0] - J_SPOT[0], p[1], p[2] - J_SPOT[2]], J_IN);
  return [q[0], q[1], q[2] + 0.06];
};
const jKey = (t: number, p: Pose, more: Partial<Key>): Key => {
  const k = key(t, p, more);
  const r = k.rot ?? [0, 0, 0, 0];
  return { ...k, pos: jPt(k.pos ?? [0, 0.98, 0]), rot: [r[0] + J_IN, r[1], r[2], r[3]] };
};
/** the tilt of the body's path: at most 2 x 56 degrees from upright, flat rather than upside down */
const CORK_B = 56;
/** `theta` of the way round the slanted axis with `turn` of the full twist done */
const cork = (theta: number, turn: number): [number, number, number, number] => {
  const r = slant(theta, CORK_B, 0);
  return [r[0], r[1], r[2], r[3] + turn];
};
/**
 * Corkscrew: a J-step curves in, the left foot plants turned out, the right leg kicks up across toward the left
 * shoulder, the body lays out flat and twists a full turn on the way round; the jump (left) foot lands first.
 * steps-full.ts reuses everything from the take-off (0.8) to the landing (1.46) and after.
 */
function corkscrew(): Motion {
  return {
    id: 'corkscrew',
    name: 'Corkscrew',
    view: 80,
    tilt: 10,
    speed: 0.42,
    still: 9,
    keys: [
      jKey(0, STAND_STEP, { hold: 0.08 }),
      // step out onto the right (kicking) leg, arms forward
      jKey(0.22, STAND, { pos: [0, 0.965, 0.13], rot: [0, 4, 0, 0], hpR: [32, 0, 0], knR: 42, anR: 4, hpL: [-7, 0, 0], knL: 4, anL: 6, shL: [50, 6, 0], shR: [50, 6, 0], elL: 12, elR: 12 }),
      jKey(0.33, STAND, { pos: [-0.02, 0.945, 0.33], rot: [2, 2, 0, 0], hpR: [16, 0, 0], knR: 6, anR: 8, hpL: [-12, 0, 0], knL: 30, anL: -24, toL: 46, shL: [84, 8, 0], shR: [84, 8, 0], elL: 8, elR: 8 }),
      jKey(0.44, STAND, { pos: [-0.02, 0.94, 0.58], rot: [12, 4, 0, 0], hpR: [-4, 0, 0], knR: 8, anR: 12, hpL: [38, 0, -10], knL: 70, anL: 10, toL: 0, shL: [44, 8, 0], shR: [44, 8, 0], elL: 10, elR: 10 }),
      // the left foot plants turned out, arms swung back, chest a little behind the hips
      jKey(0.55, STAND, { pos: [0.02, 0.915, 0.83], rot: [30, -2, 0, 0], hpL: [24, 0, -14], knL: 12, anL: 6, hpR: [-14, 0, 0], knR: 30, anR: -24, toR: 46, shL: [-48, 4, 0], shR: [-48, 4, 0], elL: 8, elR: 8, ch: [0, 0, -4] }),
      // the left knee loads as the right leg starts through
      jKey(0.68, STAND, { pos: [0.1, 0.875, 0.95], rot: [44, -2, 0, 0], hpL: [26, 0, 0], knL: 44, anL: 20, hpR: [30, 0, 0], knR: 96, anR: 0, toR: 0, shL: [56, 10, 0], shR: [56, 6, 0], elL: 10, elR: 10, ch: [0, 0, 0] }),
      jKey(0.745, STAND, { pos: [0.13, 0.94, 0.98], rot: [50, -8, 0, 2], hpL: [18, 0, 0], knL: 38, anL: -6, toL: 24, hpR: [74, -10, 0], knR: 36, anR: -20, shL: [116, 14, 0], shR: [114, -8, 0], elL: 8, elR: 8, ch: [-4, 0, 4], nk: [-6, 0, 4] }),
      // take-off: the right leg kicks up across the body, arms drive up and over to the left
      key(0.8, STAND, { pos: [0.0, 1.0, 0.06], rot: cork(22, 0), hpL: [4, 0, 0], knL: 22, anL: -32, toL: 30, hpR: [110, -16, 0], knR: 6, anR: -30, shL: [150, 18, 0], shR: [148, -14, 0], elL: 8, elR: 10, sp: [0, 0, 0], ch: [-10, 0, 6], nk: [-14, 0, 6], air: 0.5 }),
      // laid out flat on the way round, the twist starting
      key(0.95, sym({ sh: [140, 20, 0], el: 12, hd: 0.3 }), { rot: cork(96, 46), hpR: [92, -10, 0], knR: 8, anR: -36, hpL: [26, 0, 0], knL: 18, anL: -30, sp: [2, 0, 0], ch: [-4, 0, 0], nk: [-12, 0, 0] }),
      key(1.08, TWIST_BODY, { rot: cork(162, 150), sp: [0, 0, 0], ch: [-2, 0, 0] }),
      key(1.14, { rot: cork(192, 202) }),
      key(1.2, TWIST_BODY, { rot: cork(223, 254) }),
      // opening: the left leg reaches for the floor
      key(1.32, sym({ sh: [100, 30, 0], el: 20, hd: 0.3 }), { rot: cork(290, 330), hpL: [56, 0, 0], knL: 24, anL: -10, hpR: [40, 0, 0], knR: 70, anR: -20, sp: [8, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0] }),
      key(1.46, STAND, { pos: [0, 0.9, -0.24], rot: cork(342, 360), hpL: [30, 0, 0], knL: 34, anL: 10, toL: 0, hpR: [70, 0, 0], knR: 96, anR: 12, shL: [86, 24, 0], shR: [86, 24, 0], elL: 14, elR: 14, sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
      key(1.54, STAND, { pos: [0, 0.83, -0.28], rot: lean(180, 540, 12), hpL: [46, 0, 0], knL: 56, anL: 18, hpR: [44, 0, 0], knR: 56, anR: 14, toR: 0, shL: [80, 18, 0], shR: [80, 18, 0], elL: 14, elR: 14, sp: [8, 0, 0], nk: [-8, 0, 0] }),
      key(1.9, sym({ hp: [70, 0, 0], kn: 84, an: 24, to: 0, sh: [76, 14, 0], el: 14 }), { pos: [0, 0.73, -0.36], rot: lean(180, 540, 16), sp: [10, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
      key(2.55, STAND, { pos: [0, 0.98, -0.28], rot: [180, 0, 0, 540], hold: 0.3 }),
    ],
    contacts: [
      { limb: 'fR', from: 0, to: 0.1, at: jPt([-0.12, 0.08, 0]), y: 'floor', flat: true, yaw: J_IN },
      { limb: 'fL', from: 0, to: 0.23, at: jPt([0.12, 0.08, 0]), y: 'floor', flat: true, yaw: J_IN },
      { limb: 'fL', from: 0.23, to: 0.34, at: jPt([0.12, 0.022, 0.148]), y: 'floor', on: 'toes' },
      { limb: 'fR', from: 0.33, to: 0.48, at: jPt([-0.1, 0.08, 0.52]), y: 'floor', flat: true, yaw: J_IN },
      { limb: 'fR', from: 0.48, to: 0.56, at: jPt([-0.1, 0.022, 0.668]), y: 'floor', on: 'toes' },
      { limb: 'fL', from: 0.55, to: 0.69, at: jPt([0.16, 0.08, 1.0]), y: 'floor', flat: true, yaw: 45 + J_IN },
      { limb: 'fL', from: 0.69, to: 0.785, at: jPt([0.265, 0.022, 1.105]), y: 'floor', on: 'toes' },
      { limb: 'fL', from: 1.46, to: 2.85, y: 'floor', flat: true },
      { limb: 'fR', from: 1.54, to: 2.85, y: 'floor', flat: true },
    ],
  };
}

export const TWISTS: Motion[] = [
  jumpTurn('jump-180', 'Half-turn jump', 180, 0.5, 6),
  jumpTurn('jump-360', '360 jump turn', 360, 0.58, 6),
  jumpTurn('jump-540', '540 jump turn', 540, 0.64, 6),
  {
    // a cartwheel with no hands: lunge, throw the chest down over the front leg, whip the back leg over,
    // split wide through the top and land one foot after the other
    id: 'aerial',
    name: 'Aerial',
    view: 'front',
    tilt: 8,
    speed: 0.45,
    still: 4,
    keys: aerialKeys(),
    contacts: aerialContacts(),
  },
  {
    // standing back full: a backflip with one full twist, set tall, arms pulled in to the chest for the twist,
    // opened again to stop it before the landing
    id: 'back-full',
    name: 'Back full',
    view: 90,
    tilt: 6,
    speed: 0.42,
    still: 5,
    keys: [
      ...backTakeOff(),
      key(0.95, STAND, sym({ hp: [-4, 0, 0], kn: 0, an: -30, to: 10, sh: [170, 0, 0], el: 6 }), { pos: [0, 1.12, -0.06], rot: [0, -10, 0, 0], sp: [0, 0, 0], ch: [-8, 0, 0], nk: [-12, 0, 0], air: 0.64 }),
      // rising, body long and slightly arched, the twist starts as the arms come in
      key(1.13, TWIST_BODY, { rot: [0, -70, 0, 30], sp: [-2, 0, 0], ch: [-6, 0, 0], nk: [-12, 0, 0] }),
      // twisting fast with the arms on the chest
      key(1.28, TWIST_BODY, { rot: [0, -160, 0, 170] }),
      key(1.43, TWIST_BODY, { rot: [0, -250, 0, 310] }),
      // arms open, twist stops, eyes find the floor
      key(1.58, sym({ hp: [40, 0, 0], kn: 46, an: -14, sh: [96, 34, 0], el: 20, hd: 0.3 }), { rot: [0, -318, 0, 356], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-6, 0, 0] }),
      key(1.74, sym({ hp: [42, 0, 0], kn: 42, an: 12, to: 0, sh: [84, 22, 0], el: 14 }), { pos: [0, 0.87, -0.4], rot: [0, -354, 0, 360], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
      key(2.0, sym({ hp: [78, 0, 0], kn: 88, an: 26, sh: [78, 16, 0] }), { pos: [0, 0.72, -0.42], rot: [0, -342, 0, 360], sp: [10, 0, 0], nk: [-10, 0, 0] }),
      key(2.62, STAND, { pos: [0, 0.97, -0.4], rot: [0, -360, 0, 360], hold: 0.3 }),
    ],
    contacts: backContacts(1.74, 2.92, 0),
  },
  {
    // arabian: jump up and back, make the half turn early while still upright, then a front tuck the new way
    id: 'arabian',
    name: 'Arabian',
    view: 90,
    tilt: 6,
    speed: 0.42,
    still: 6,
    keys: [
      ...backTakeOff(),
      key(0.95, STAND, sym({ hp: [-4, 0, 0], kn: 0, an: -30, to: 10, sh: [170, 0, 0], el: 6 }), { pos: [0, 1.12, -0.06], rot: [0, -6, 0, 0], sp: [0, 0, 0], ch: [-6, 0, 0], nk: [-10, 0, 0], air: 0.6 }),
      // half turn with the arms in, body still upright
      key(1.06, TWIST_BODY, { rot: [0, -12, 0, 70] }),
      key(1.16, TWIST_BODY, { rot: [0, -34, 0, 170], sp: [10, 0, 0] }),
      // now facing the other way: chest drops, knees in, front tuck
      key(1.27, sym({ hp: [90, 0, 0], kn: 96, an: -30, sh: [70, 10, 0], el: 40, hd: 0.5 }), { rot: [0, -110, 0, 180], sp: [16, 0, 0], ch: [10, 0, 0], nk: [12, 0, 0] }),
      key(1.38, BALL, { rot: [0, -212, 0, 180] }),
      key(1.49, BALL, { rot: [0, -300, 0, 180], nk: [-2, 0, 0] }),
      key(1.6, sym({ hp: [84, 4, 0], kn: 92, an: -12, sh: [84, 10, 0], el: 20, hd: 0.3 }), { rot: [0, -346, 0, 180], sp: [12, 0, 0], ch: [6, 0, 0], nk: [-14, 0, 0] }),
      // land facing back the way the jump came from, chest over the knees
      key(1.73, sym({ hp: [62, 8, -4], kn: 64, an: 14, sh: [88, 8, 0], el: 14 }), { pos: [0, 0.84, -0.46], rot: [0, -388, 0, 180], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-22, 0, 0], land: true }),
      key(1.97, sym({ hp: [100, 12, -8], kn: 118, an: 28, sh: [86, 8, 0], el: 10 }), { pos: [0, 0.52, -0.36], rot: [0, -388, 0, 180], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-22, 0, 0] }),
      key(2.65, STAND, { pos: [0, 0.98, -0.5], rot: [0, -360, 0, 180], hold: 0.3 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.66, y: 'floor', flat: true },
      { limb: ['fL', 'fR'], from: 0.66, to: 0.84, y: 'floor', on: 'toes' },
      { limb: 'fL', from: 1.73, to: 2.95, at: [-0.16, 0.08, -0.43], y: 'floor', flat: true },
      { limb: 'fR', from: 1.73, to: 2.95, at: [0.16, 0.08, -0.43], y: 'floor', flat: true },
    ],
  },
  {
    // front full: hurdle and block as for the front flip, rise long, then a full twist in the second half
    id: 'front-full',
    name: 'Front full',
    view: 90,
    tilt: 6,
    speed: 0.42,
    still: 11,
    keys: [
      ...hurdle(0),
      key(1.12, STAND, sym({ hp: [24, 0, 0], kn: 26, an: 4, to: 10, sh: [176, 0, 0], el: 4 }), { pos: [0, 0.9, BLOCK_Z - 0.1], rot: [0, -6, 0, 0], ch: [-4, 0, 0] }),
      key(1.22, STAND, sym({ hp: [22, 0, 0], kn: 24, an: -20, to: 30, sh: [150, 0, 0], el: 4 }), { pos: [0, 1.0, BLOCK_Z + 0.03], rot: [0, 10, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0] }),
      key(1.28, STAND, sym({ hp: [10, 0, 0], kn: 0, an: -36, to: 24, sh: [150, 0, 0], el: 6 }), { pos: [0, 1.1, BLOCK_Z + 0.12], rot: [0, 18, 0, 0], sp: [4, 0, 0], ch: [0, 0, 0], nk: [6, 0, 0], air: 0.6 }),
      // a piked front half-somersault first
      key(1.44, sym({ hp: [70, 0, 0], kn: 20, an: -36, sh: [120, 20, 0], el: 20, hd: 0.4 }), { rot: [0, 90, 0, 0], sp: [14, 0, 0], ch: [8, 0, 0], nk: [10, 0, 0] }),
      // open long and twist with the arms in
      key(1.6, TWIST_BODY, { rot: [0, 178, 0, 70] }),
      key(1.74, TWIST_BODY, { rot: [0, 256, 0, 220] }),
      key(1.88, TWIST_BODY, { rot: [0, 318, 0, 330], sp: [10, 0, 0] }),
      key(2.06, sym({ hp: [64, 10, -4], kn: 66, an: 14, sh: [88, 8, 0], el: 14 }), { pos: [0, 0.84, 0.62], rot: [0, 386, 0, 360], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-22, 0, 0], land: true }),
      key(2.3, sym({ hp: [100, 14, -8], kn: 118, an: 28, sh: [86, 8, 0], el: 10 }), { pos: [0, 0.52, 0.52], rot: [0, 388, 0, 360], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-22, 0, 0] }),
      key(3.0, STAND, { pos: [0, 0.98, 0.6], rot: [0, 360, 0, 360], hold: 0.3 }),
    ],
    contacts: [
      ...hurdleContacts(0),
      ...blockContacts(1.06, 1.17, 1.2),
      { limb: 'fL', from: 2.06, to: 3.3, at: [0.18, 0.08, 0.59], y: 'floor', flat: true },
      { limb: 'fR', from: 2.06, to: 3.3, at: [-0.18, 0.08, 0.59], y: 'floor', flat: true },
    ],
  },
];


// ---------------------------------------------------------------- twisting tricks
/** the aerial with a full twist added in the inverted middle of the flight: `D` more seconds in the air */
function aTwist(): Motion {
  const D = 0.16;
  const base = aerialKeys();
  const tk = base.findIndex((k) => k.air);
  const keys: Key[] = base.filter((k) => k.t <= 0.86).map((k, i) => (i === tk ? { ...k, air: 0.5 } : k));
  keys.push(
    // legs close, arms wrap: the twist starts while upside down
    key(0.97, TWIST_BODY, { rot: [0, 0, 162, -64], shL: [70, 50, 20], shR: [70, 50, 20], elL: 80, elR: 80, sp: [8, 0, 0], ch: [6, 0, 0], nk: [-10, 0, 0] }),
    key(1.1, TWIST_BODY, { rot: [0, 0, 196, -250] }),
  );
  for (const k of base) {
    if (k.t <= AER_MID + 0.01) continue;
    const [h, s2, r, tw] = k.rot ?? [0, 0, 0, 0];
    keys.push({ ...k, t: k.t + D, rot: [h, s2, r, tw - 360] });
  }
  const contacts = aerialContacts().map((c) => (c.from > AER_MID ? { ...c, from: c.from + D, to: c.to + D } : c));
  return { id: 'a-twist', name: 'A-twist', view: 'front', tilt: 8, speed: 0.42, still: 4, keys, contacts };
}

TWISTS.push(
  aTwist(),
  {
    // standing full: arms up, a big swing down and back into the dip, then up; rise first with the body long and
    // only then pull the arms in and twist, open to stop it and land facing the front again
    id: 'standing-full',
    name: 'Standing full',
    view: 90,
    tilt: 6,
    speed: 0.42,
    still: 5,
    keys: [
      key(0, STAND, { hold: 0.15 }),
      // arms swing up to start the rhythm, onto the toes
      key(0.52, STAND, sym({ sh: [172, 4, 0], el: 4 }), { ch: [-4, 0, 0], nk: [-4, 0, 0] }),
      // the arms whip down and back into the dip
      key(0.9, STAND, sym({ hp: [74, 0, 0], kn: 90, an: 22, sh: [-56, 0, 0], el: 10 }), { pos: [0, 0.71, -0.02], rot: [0, 18, 0, 0], sp: [8, 0, 0], nk: [4, 0, 0] }),
      key(1.08, STAND, sym({ hp: [30, 0, 0], kn: 34, an: -18, to: 30, sh: [124, 0, 0], el: 8 }), { pos: [0, 0.96, -0.04], rot: [0, 2, 0, 0], sp: [3, 0, 0], ch: [-4, 0, 0], nk: [-6, 0, 0] }),
      key(1.18, STAND, sym({ hp: [-4, 0, 0], kn: 0, an: -32, to: 10, sh: [174, 0, 0], el: 4 }), { pos: [0, 1.12, -0.06], rot: [0, -8, 0, 0], sp: [0, 0, 0], ch: [-8, 0, 0], nk: [-12, 0, 0], air: 0.62 }),
      // up first: long body, arms still high, only a little rotation
      key(1.34, STAND, sym({ hp: [-2, 0, 0], kn: 2, an: -36, to: 0, sh: [170, 4, 0], el: 6 }), { rot: [0, -58, 0, 0], sp: [-2, 0, 0], ch: [-8, 0, 0], nk: [-12, 0, 0] }),
      // then the arms come in and the twist goes
      key(1.46, TWIST_BODY, { rot: [0, -124, 0, 70], sp: [-2, 0, 0], ch: [-6, 0, 0], nk: [-10, 0, 0] }),
      key(1.58, TWIST_BODY, { rot: [0, -204, 0, 214] }),
      key(1.7, TWIST_BODY, { rot: [0, -276, 0, 330] }),
      // arms open, the twist stops, the feet come under
      key(1.82, sym({ hp: [40, 0, 0], kn: 46, an: -14, sh: [96, 34, 0], el: 20, hd: 0.3 }), { rot: [0, -326, 0, 358], sp: [8, 0, 0], ch: [4, 0, 0], nk: [-6, 0, 0] }),
      key(1.95, sym({ hp: [42, 0, 0], kn: 42, an: 12, to: 0, sh: [84, 22, 0], el: 14 }), { pos: [0, 0.87, -0.4], rot: [0, -354, 0, 360], sp: [4, 0, 0], ch: [0, 0, 0], nk: [-8, 0, 0], land: true }),
      key(2.2, sym({ hp: [78, 0, 0], kn: 88, an: 26, sh: [78, 16, 0] }), { pos: [0, 0.72, -0.42], rot: [0, -342, 0, 360], sp: [10, 0, 0], nk: [-10, 0, 0] }),
      key(2.82, STAND, { pos: [0, 0.97, -0.4], rot: [0, -360, 0, 360], hold: 0.3 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.94, y: 'floor', flat: true },
      { limb: ['fL', 'fR'], from: 0.94, to: 1.12, y: 'floor', on: 'toes' },
      { limb: 'fL', from: 1.95, to: 3.12, at: [0.12, 0.08, -0.4], y: 'floor', flat: true },
      { limb: 'fR', from: 1.95, to: 3.12, at: [-0.12, 0.08, -0.4], y: 'floor', flat: true },
    ],
  },
  corkscrew(),
  {
    // b-twist: wind the arms to the right, pivot on the left foot as the chest dips down to horizontal, the right
    // leg kicks up behind and the left leg follows off the floor; the flat body sweeps round like a butterfly kick
    // and turns over once along its length, landing on the right foot and then the left, facing the front again
    id: 'b-twist',
    name: 'B-twist',
    view: 30,
    tilt: 14,
    speed: 0.42,
    still: 5,
    keys: [
      key(0, STAND, { pos: [0, 0.98, 0], hold: 0.3 }),
      // wind up: arms to the right, shoulders turned, knees soft, weight going onto the left foot
      key(0.42, STAND, { pos: [0.08, 0.92, 0], rot: [-36, 8, 0, 0], hpL: [24, 0, 0], knL: 30, anL: 10, hpR: [16, 0, 0], knR: 24, anR: 6, sp: [2, 0, -8], ch: [0, 0, -14], shL: [90, 60, 0], shR: [70, 120, 0], elL: 30, elR: 20 }),
      // pivot on the left foot: the chest drops toward the floor, arms sweep down and round to the left
      key(0.66, STAND, { pos: [0.14, 0.86, 0.06], rot: [50, 52, 0, 0], hpL: [86, 0, 0], knL: 64, anL: 18, hpR: [10, 0, 0], knR: 40, anR: -20, toR: 30, sp: [8, 0, 0], ch: [6, 0, 0], nk: [-20, 0, 0], shL: [60, 60, 0], shR: [70, 30, 0], elL: 20, elR: 20 }),
      // take-off off the left foot, the right leg already kicking up behind, chest down
      key(0.8, STAND, { pos: [0.2, 1.08, 0.1], rot: [96, 78, 0, 0], hpL: [72, 0, 0], knL: 10, anL: -34, toL: 30, hpR: [-20, 0, 0], knR: 4, anR: -36, sp: [0, 0, 0], ch: [-4, 0, 0], nk: [-26, 0, 0], shL: [70, 70, 0], shR: [80, 60, 0], elL: 16, elR: 16, air: 0.38 }),
      // scissor through: the left leg rises to join the right, the body sweeps round flat
      key(0.92, sym({ sh: [50, 40, 30], el: 70, hd: 0.4 }), { rot: [148, 86, 0, 40], hpL: [30, 0, 0], knL: 10, anL: -36, hpR: [-6, 0, 0], knR: 4, anR: -36, sp: [2, 0, 0], ch: [0, 0, 0], nk: [-20, 0, 0] }),
      // legs together, arms in: once over along the body's length
      key(1.03, TWIST_BODY, { rot: [196, 88, 0, 150], nk: [-10, 0, 0] }),
      key(1.14, TWIST_BODY, { rot: [244, 86, 0, 280] }),
      // open: the right leg reaches down for the floor as the chest comes up
      key(1.26, sym({ sh: [96, 50, 0], el: 20, hd: 0.3 }), { rot: [292, 56, 0, 348], hpR: [70, 0, 0], knR: 10, anR: -20, hpL: [10, 0, 0], knL: 20, anL: -30, sp: [6, 0, 0], ch: [2, 0, 0], nk: [-12, 0, 0] }),
      key(1.4, STAND, { pos: [0.5, 0.88, 0.02], rot: [334, 14, 0, 360], hpR: [30, 0, 0], knR: 36, anR: 12, toR: 0, hpL: [70, 0, 0], knL: 100, anL: 10, toL: 0, shL: [90, 50, 0], shR: [90, 50, 0], elL: 14, elR: 14, sp: [6, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0], land: true }),
      // the left foot comes down beside it
      key(1.52, STAND, { pos: [0.5, 0.82, 0.0], rot: [346, 14, 0, 360], hpR: [50, 0, 0], knR: 62, anR: 20, hpL: [44, 0, 0], knL: 56, anL: 14, toL: 0, shL: [84, 30, 0], shR: [84, 30, 0], elL: 14, elR: 14, sp: [8, 0, 0], nk: [-8, 0, 0] }),
      key(1.84, sym({ hp: [70, 0, 0], kn: 84, an: 24, to: 0, sh: [76, 14, 0], el: 14 }), { pos: [0.5, 0.73, -0.06], rot: [356, 14, 0, 360], sp: [10, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
      key(2.5, STAND, { pos: [0.5, 0.98, 0.0], rot: [360, 0, 0, 360], hold: 0.3 }),
    ],
    contacts: [
      { limb: 'fR', from: 0, to: 0.5, at: [-0.12, 0.08, 0], y: 'floor', flat: true },
      { limb: 'fR', from: 0.5, to: 0.62, y: 'floor', on: 'toes' },
      { limb: 'fL', from: 0, to: 0.62, at: [0.12, 0.08, 0], y: 'floor', flat: true, pivot: true },
      { limb: 'fL', from: 0.62, to: 0.74, y: 'floor', on: 'toes' },
      { limb: 'fR', from: 1.4, to: 2.8, y: 'floor', flat: true },
      { limb: 'fL', from: 1.52, to: 2.8, y: 'floor', flat: true },
    ],
  },
  {
    // h-twist: from a lunge, lean out over the front (left) leg and jump off it as the back leg kicks up, no
    // dip; the body tips well over toward the floor and twists one and a half times along its length,
    // landing on the kicking leg facing the other way
    id: 'h-twist',
    name: 'H-twist',
    view: 70,
    tilt: 10,
    speed: 0.42,
    still: 5,
    keys: [
      key(0, STAND, { pos: [0, 0.94, -0.1], hpL: [30, 0, 0], knL: 30, anL: 10, hpR: [-14, 0, 0], knR: 10, anR: -6, toR: 30, shL: [20, 10, 0], shR: [20, 10, 0], hold: 0.3 }),
      // lean out over the front leg, arms swing down and back, the back leg loads
      key(0.5, STAND, { pos: [0.0, 0.86, 0.02], rot: [0, 26, 0, 0], hpL: [64, 0, 0], knL: 56, anL: 20, hpR: [-10, 0, 0], knR: 30, anR: -24, toR: 40, sp: [6, 0, 0], ch: [4, 0, 0], nk: [-14, 0, 0], shL: [-40, 10, 0], shR: [-40, 10, 0], elL: 12, elR: 12 }),
      // jump and kick at once: the right leg sweeps up behind, arms drive up and round to the left
      key(0.68, STAND, { pos: [0.02, 1.1, 0.12], rot: [0, 38, 0, 30], hpL: [40, 0, 0], knL: 10, anL: -34, toL: 30, hpR: [-24, 10, 0], knR: 6, anR: -36, sp: [0, 0, 0], ch: [-4, 0, 10], nk: [-14, 0, 10], shL: [150, 30, 0], shR: [120, 60, 0], elL: 14, elR: 30, air: 0.5 }),
      // tipped over, legs coming together, arms pulling in
      key(0.8, TWIST_BODY, { rot: [0, 58, 0, 150], hpL: [20, 0, 0], hpR: [0, 0, 0], shL: [80, 40, 20], shR: [80, 40, 20], elL: 90, elR: 90, nk: [-10, 0, 0] }),
      key(0.92, TWIST_BODY, { rot: [0, 66, 0, 290] }),
      key(1.04, TWIST_BODY, { rot: [0, 60, 0, 420] }),
      // open: the right leg reaches for the floor, the body rights itself
      key(1.16, sym({ sh: [96, 50, 0], el: 20, hd: 0.3 }), { rot: [0, 40, 0, 506], hpR: [60, 0, 0], knR: 14, anR: -20, hpL: [30, 0, 0], knL: 50, anL: -10, sp: [6, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0] }),
      key(1.3, STAND, { pos: [0.02, 0.88, 0.49], rot: [0, 14, 0, 534], hpR: [30, 0, 0], knR: 36, anR: 12, toR: 0, hpL: [50, 0, 0], knL: 90, anL: 10, toL: 0, shL: [90, 50, 0], shR: [90, 50, 0], elL: 14, elR: 14, sp: [6, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0], land: true }),
      key(1.42, STAND, { pos: [0.02, 0.82, 0.5], rot: [0, -4, 0, 540], hpR: [50, 0, 0], knR: 62, anR: 20, hpL: [44, 0, 0], knL: 56, anL: 14, toL: 0, shL: [84, 30, 0], shR: [84, 30, 0], elL: 14, elR: 14, sp: [8, 0, 0], nk: [-8, 0, 0] }),
      key(1.74, sym({ hp: [70, 0, 0], kn: 84, an: 24, to: 0, sh: [76, 14, 0], el: 14 }), { pos: [0.02, 0.73, 0.53], rot: [0, -16, 0, 540], sp: [10, 0, 0], ch: [0, 0, 0], nk: [-10, 0, 0] }),
      key(2.4, STAND, { pos: [0.02, 0.98, 0.47], rot: [0, 0, 0, 540], hold: 0.3 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.56, at: [0.12, 0.08, 0.16], y: 'floor', flat: true },
      { limb: 'fL', from: 0.54, to: 0.64, y: 'floor', on: 'toes' },
      { limb: 'fR', from: 0, to: 0.36, at: [-0.12, 0.08, -0.36], y: 'floor', flat: true },
      { limb: 'fR', from: 0.36, to: 0.6, y: 'floor', on: 'toes' },
      { limb: 'fR', from: 1.3, to: 2.7, at: [0.14, 0.08, 0.47], y: 'floor', flat: true },
      { limb: 'fL', from: 1.42, to: 2.7, at: [-0.1, 0.08, 0.47], y: 'floor', flat: true },
    ],
  },
  {
    // cart full: a cartwheel coming in at an angle, both feet land together off the hands, jump straight up,
    // reach the right arm up and across, the hips lift sideways and the body wraps a full turn tucked
    id: 'cart-full',
    name: 'Cart full',
    view: 'front',
    tilt: 8,
    speed: 0.42,
    still: 12,
    keys: [
      ...RO_KEYS.filter((k) => k.t <= 1.45),
      // both feet land together, knees bent, arms high
      key(1.6, sym({ hp: [30, 4, 0], kn: 38, an: 10, sh: [160, 20, 0], el: 14, pr: 0, wr: [0, 0] }), { pos: [1.76, 0.94, 0], rot: [0, 0, 338, -58], sp: [4, 0, 0], ch: [2, 0, 0], nk: [-6, 0, 0], land: true }),
      key(1.67, sym({ hp: [44, 4, 0], kn: 56, an: 18, sh: [150, 20, 0], el: 14 }), { pos: [1.82, 0.92, 0], rot: [0, 0, 348, -58], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-6, 0, 0] }),
      key(1.73, sym({ hp: [24, 4, 0], kn: 30, an: -10, to: 10, sh: [150, 20, 0], el: 12 }), { pos: [1.86, 0.99, 0], rot: [0, 0, 356, -56], sp: [4, 0, 0], ch: [0, 0, 4], nk: [-6, 0, 4] }),
      // jump up off both feet, the right arm reaching up and across
      key(1.8, sym({ hp: [0, 4, 0], kn: 0, an: -34, to: 20, el: 10 }), { pos: [1.9, 1.11, 0], rot: [0, 0, 362, -50], shL: [150, 30, 0], shR: [170, -10, 30], sp: [0, 0, 0], ch: [-4, 0, 8], nk: [-8, 0, 8], air: 0.52 }),
      // hips lift sideways, knees in, arms wrap
      key(1.91, sym({ hp: [80, 6, 0], kn: 90, an: -30 }), WRAP, { rot: [0, 0, 412, 6], sp: [12, 0, 0], ch: [8, 0, 0], nk: [4, 0, 0] }),
      key(2.03, BALL, WRAP, { rot: [0, 0, 494, 116] }),
      key(2.15, BALL, WRAP, { rot: [0, 0, 582, 226] }),
      // open, spot the floor
      key(2.27, sym({ hp: [70, 6, 0], kn: 72, an: -10, sh: [90, 40, 0], el: 24, hd: 0.3 }), { rot: [0, 0, 660, 290], sp: [10, 0, 0], ch: [4, 0, 0], nk: [-8, 0, 0] }),
      key(2.4, sym({ hp: [40, 8, -4], kn: 42, an: 10, sh: [86, 40, 0], el: 16 }), { pos: [2.24, 0.88, 0], rot: [0, 0, 710, 308], sp: [6, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0], land: true }),
      key(2.64, sym({ hp: [76, 8, -6], kn: 88, an: 24, sh: [80, 36, 0], el: 14 }), { pos: [2.26, 0.72, 0], rot: [0, 0, 714, 310], sp: [10, 0, 0], ch: [2, 0, 0], nk: [-12, 0, 0] }),
      key(3.28, STAND, { pos: [2.24, 0.98, 0], rot: [0, 0, 720, 310], hold: 0.3 }),
    ],
    contacts: [
      ...RO_CONTACTS,
      { limb: ['fL', 'fR'], from: 1.6, to: 1.66, y: 'floor', flat: true },
      { limb: ['fL', 'fR'], from: 1.66, to: 1.73, y: 'floor', on: 'toes' },
      { limb: 'fL', from: 2.4, to: 3.58, at: [2.317, 0.08, 0.092], y: 'floor', flat: true },
      { limb: 'fR', from: 2.4, to: 3.58, at: [2.163, 0.08, -0.092], y: 'floor', flat: true },
    ],
  },
);
