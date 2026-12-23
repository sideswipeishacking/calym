/**
 * Twisting skills: jump turns, the aerial and twisting somersaults.
 * Take-off and landing poses are shared with flips.ts so every jump in the family starts and ends the same way.
 */
import { key, mirror, pose, STAND, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose, V3 } from '../types';
import { ABSORB, BALL, CATCH, DIP, DRIVE, LIFT, PUSH, TOUCH, feetFlat, feetToes, hurdle, hurdleContacts, blockContacts, BLOCK_Z } from './flips.ts';

/** rotate a point about the vertical axis through the origin (heading + turns left) */
const turnPt = (p: V3, deg: number): V3 => {
  const r = (deg * Math.PI) / 180;
  return [p[0] * Math.cos(r) + p[2] * Math.sin(r), p[1], -p[0] * Math.sin(r) + p[2] * Math.cos(r)];
};
/** a pose with its pelvis offset turned by deg and the heading added */
const turned = (p: Pose, deg: number): Pose => {
  const q = p.pos ?? [0, 0.98, 0];
  const r = p.rot ?? [0, 0, 0, 0];
  return { ...p, pos: turnPt(q, deg), rot: [r[0] + deg, r[1], r[2], r[3]] };
};
/** both feet pinned after a turn of deg (flat on the floor or on the balls) */
const feetTurned = (from: number, to: number, deg: number, toes = false): Contact[] =>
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
const WRAP: Pose = { shL: [34, 24, 40], shR: [34, 24, 40], elL: 122, elR: 122, hdL: 0.5, hdR: 0.5 };
/** a long, tight body for twisting: legs together, toes pointed, slight hollow */
const TWIST_BODY: Pose = pose(sym({ hp: [12, 0, 0], kn: 6, an: -38, to: 0 }), WRAP, { sp: [6, 0, 0], ch: [4, 0, 0], nk: [-2, 0, 0] });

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
function aerialKeys(): Key[] {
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
const aerialContacts = (): Contact[] => [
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
const backTakeOff = (): Key[] => [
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

