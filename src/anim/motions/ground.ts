import { key, mirror, PALMS, pose, STAND, sym } from '../kit.ts';
import type { Contact, Key, Limb, Motion, Pose, V3 } from '../types';
import { CORE } from './core.ts';

/** mat thickness: rolls happen on a 5 cm gym mat, so floor heights sit on top of it */
const MAT = 0.05;
/** wrist / ankle / ball-of-foot heights on top of the mat */
const ON = { hand: MAT + 0.03, foot: MAT + 0.08, ball: MAT + 0.022 };

/** arms straight up by the ears, hands shoulder-width apart (this rig's arm points straight up near 172 in the side plane) */
const ARMS_UP: Pose = sym({ sh: [160, 80, 0], el: 0, sc: [12, 0] });
/** arms overhead and angled back behind the ears, for arching back */
const ARMS_BACK: Pose = sym({ sh: [155, 120, 0], el: 0, sc: [14, 0] });

/** deep squat on the mat, arms forward, ready to roll */
export const ROLL_SQUAT: Pose = pose(PALMS, sym({ hp: [112, 10, -6], kn: 132, an: 26, sh: [70, 8, 0], el: 12, hd: 0.2 }), {
  pos: [0, 0.47 + MAT, -0.1],
  rot: [0, 32, 0, 0],
  sp: [10, 0, 0],
  ch: [8, 0, 0],
  nk: [-6, 0, 0],
});

/** lying on the back, knees bent with the feet planted, palms flat beside the ears (fingers toward the shoulders) */
const SUPINE_HANDS: Pose = pose(PALMS, sym({ hp: [52, 6, -4], kn: 105, an: 8, sh: [168, 14, -10], el: 135, pr: 70, wr: [70, 15] }), {
  pos: [0, 0.125, 0],
  rot: [0, -90, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [6, 0, 0],
});

/** full bridge on straight arms: hips high, the arch spread through the hips, lower and upper back, shoulders open */
const BRIDGE_TOP: Pose = pose(PALMS, sym({ hp: [-22, 8, -6], kn: 70, an: 12, sh: [160, 10, -6], el: 2, pr: 70, wr: [80, 12] }), {
  pos: [0, 0.72, -0.08],
  rot: [0, -78, 0, 0],
  sp: [-30, 0, 0],
  ch: [-28, 0, 0],
  nk: [-26, 0, 0],
});

/** cartwheel lunge facing +x: left foot forward and bent, rear foot turned out, arms by the ears */
const CW_LUNGE: Pose = pose(STAND, PALMS, sym({ sh: [176, 12, 0], el: 0, sc: [12, 0] }), {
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

const SWAP: Record<Limb, Limb> = { hL: 'hR', hR: 'hL', fL: 'fR', fR: 'fL', kL: 'kR', kR: 'kL', eL: 'eR', eR: 'eL', head: 'head', trunk: 'trunk' };

/**
 * A wheel (cartwheel, one-hand cartwheel) is symmetric: the way out is the way in, mirrored across x = cx and
 * played backward around tMid. Give the keys up to the inverted middle (which must be symmetric itself); the
 * rest is built so both halves match exactly, the roll running on to 360 and the left and right sides swapped.
 */
function wheelKeys(entry: Key[], tMid: number, cx: number): Key[] {
  const out: Key[] = [...entry];
  let acc: Key = { t: 0 };
  const full = entry.map((k) => (acc = { ...acc, ...k }));
  for (let i = full.length - 2; i >= 0; i--) {
    const m = mirror(full[i]);
    const hold = entry[i].hold ?? 0;
    const [x, y, z] = m.pos ?? [0, 0, 0];
    const [h, s, r, tw] = m.rot ?? [0, 0, 0, 0];
    out.push({ ...m, pos: [x + 2 * cx, y, z], rot: [h, s, r + 360, tw], t: 2 * tMid - full[i].t - hold, ...(hold ? { hold } : {}) });
  }
  return out;
}

/** the contacts of the way in plus their mirror images for the way out (see wheelKeys) */
function wheelContacts(entry: Contact[], tMid: number, cx: number): Contact[] {
  const flip = (l: Limb | Limb[]) => (Array.isArray(l) ? l.map((x) => SWAP[x]) : SWAP[l]);
  return [
    ...entry,
    ...entry.map((c) => ({
      ...c,
      limb: flip(c.limb),
      from: 2 * tMid - c.to,
      to: 2 * tMid - c.from,
      ...(c.at ? { at: [2 * cx - c.at[0], c.at[1], c.at[2]] as [number, number, number] } : {}),
      ...(c.yaw !== undefined ? { yaw: -c.yaw } : {}),
    })),
  ];
}

/**
 * The way into a left cartwheel, up to the inverted middle at 1.38 s: lunge facing the travel (+x), first hand,
 * second hand on one line (z = 0). The round-off shares it up to the second hand.
 */
const CW_IN: Key[] = [
  // lunge, left foot forward, arms by the ears
  key(0, CW_LUNGE, { hold: 0.3 }),
  // weight rocks onto the bent front leg, the arms reach long along the line
  key(0.62, {
    pos: [0.2, 0.84, 0],
    rot: [0, 0, 30, 86],
    hpL: [70.7, 0.6, 0.3],
    knL: 63,
    hpR: [0.1, 150, -31.1],
    knR: 5,
    sp: [8, 0, 0],
    ch: [6, 0, 0],
    nk: [0, 0, 0],
    shL: [172, 10, 0],
    shR: [172, 10, 0],
  }),
  // first hand down on the line, the hips start to turn, the rear leg swings up
  key(0.98, {
    pos: [0.5, 0.841, 0],
    rot: [0, 0, 100, 60],
    hpL: [130.8, 27.8, -25.7],
    knL: 81,
    anL: 20,
    toL: 80,
    hpR: [39.8, 151.9, -20],
    anR: -35,
    sp: [16, 9, 0],
    ch: [14, 8, 0],
    nk: [-6, 0, 0],
    knR: 0,
    shL: [137.4, 37.1, 42.4],
    elL: 19,
    prL: 59.4,
    wrL: [61.4, -30],
    shR: [169.4, 90.2, -90.4],
    elR: 0,
    prR: 119.6,
    wrR: [102.3, 14.5],
  }),
  // the front leg has pushed away, the body turns over the straight left arm
  key(1.1, {
    pos: [0.74, 0.993, 0],
    rot: [0, 0, 126, 40],
    anL: -30,
    toL: 50,
    sp: [6, 10, 0],
    ch: [6, 10, 0],
    nk: [-10, 0, 0],
    hpL: [94.1, 50.7, -27.2],
    knL: 0,
    hpR: [43.2, 138.7, -45.1],
    knR: 0,
    shL: [133.1, 49.9, 8.2],
    elL: 18,
    prL: 96.3,
    wrL: [65.5, -30],
    shR: [150.5, 100.7, -90.3],
    elR: 29,
    prR: 119.6,
    wrR: [102.3, 14.5],
  }),
  // second hand down on the line, the legs split wide in the plane of the wheel
  key(1.22, {
    pos: [1.052, 1.048, 0],
    rot: [0, 0, 155, 18],
    sp: [4, 16, 0],
    ch: [4, 15, 0],
    toL: 0,
    nk: [-10, 0, 0],
    hpL: [86.9, 74, -28.4],
    knL: 0.1,
    hpR: [43.7, 106.9, -19.9],
    knR: 0,
    shL: [163.5, 87.4, -40.9],
    elL: 16,
    prL: 91.7,
    wrL: [73.3, -24.1],
    shR: [125.6, 105, -103.3],
    elR: 18,
    prR: 119.6,
    wrR: [102.3, 14.5],
  }),
  // wide straddle over both hands, body facing the camera
  key(1.38, sym({ hp: [62, 90, -10], kn: 0, an: -38 }), {
    pos: [1.22, 1.079, 0],
    rot: [0, 0, 180, 0],
    sp: [0, 0, 0],
    ch: [0, 0, 0],
    nk: [-10, 0, 0],
    shL: [143.3, 94.8, -74.9],
    elL: 18,
    prL: 120,
    wrL: [85.6, -13.8],
    shR: [143.3, 94.8, -74.9],
    elR: 18,
    prR: 120,
    wrR: [85.6, -13.8],
  }),
];

const CW_IN_CONTACTS: Contact[] = [
  { limb: 'fR', from: 0, to: 0.62, at: [-0.28, 0.08, 0.07], flat: true, turn: 40 },
  { limb: 'fL', from: 0, to: 0.86, at: [0.3, 0.08, -0.07], flat: true },
  // the front foot pushes away through the ball of the foot
  { limb: 'fL', from: 0.86, to: 1.04, at: [0.448, 0.022, -0.073], on: 'toes', y: 'floor' },
  // the first hand goes down on the line with its fingers along the travel, turned in toward the second hand; the
  // second hand (the mirror image) turns in toward the first
  { limb: 'hL', from: 0.98, to: 1.54, at: [0.98, 0.03, 0], flat: true, yaw: 110 },
];

/**
 * The second half of every kickover and back walkover, from the split over the hands (time t, hands on the floor at z = h)
 * to the lunge: arms stay straight, the hips fold down behind the hands, the first foot lands close to them, the other leg
 * stays high, then the chest rises over the front foot.
 */
const kickOver = (t: number, h: number): Key[] => [
  // the legs split over the hands
  key(t, PALMS, sym({ sh: [142, 60, -70], el: 10, pr: 33, wr: [90, 0], sc: [14, 0] }), {
    pos: [0, 1.07, h + 0.075],
    rot: [0, -150, 0, 0],
    sp: [-20, 0, 0],
    ch: [-20, 0, 0],
    nk: [-24, 0, 0],
    hpL: [110, 0, 0],
    hpR: [-45, 0, 0],
    knL: 0,
    knR: 0,
    anL: -40,
    anR: -40,
    toL: 0,
    toR: 0,
  }),
  key(t + 0.1, sym({ sh: [141, 48, -60], el: 8 }), { pos: [0.005, 1.07, h - 0.04], rot: [0, -171, 0, 0], sp: [-14, 0, 0], ch: [-13, 0, 0], nk: [-22, 0, 0], hpL: [117, 0, 0], hpR: [-47, 0, 0] }),
  // past the handstand: straight arms keep pressing, the first leg reaches for the floor
  key(t + 0.2, sym({ sh: [139, 38, -50], el: 8 }), {
    pos: [0.01, 1.05, h - 0.145],
    rot: [0, -192, 0, 0],
    sp: [-8, 0, 0],
    ch: [-6, 0, 0],
    nk: [-20, 0, 0],
    hpL: [124, 0, 0],
    knL: 8,
    anL: -24,
    hpR: [-48, 0, 0],
  }),
  key(t + 0.31, sym({ sh: [130, 26, -34], el: 6 }), { pos: [0.015, 0.985, h - 0.25], rot: [0, -209, 0, 0], sp: [-6, 0, 0], ch: [-4, 0, 0], nk: [-18, 0, 0], hpL: [130, 0, 0], knL: 18, anL: -10, hpR: [-49, 0, 0] }),
  // the first foot lands on its ball close behind the hands, the other leg stays high
  key(t + 0.42, sym({ sh: [116, 15, -18], el: 12 }), {
    pos: [0.02, 0.885, h - 0.355],
    rot: [0, -226, 0, 0],
    sp: [-4, 0, 0],
    ch: [-2, 0, 0],
    nk: [-16, 0, 0],
    hpL: [136, 0, 0],
    knL: 34,
    anL: 6,
    toL: 60,
    hpR: [-50, 0, 0],
  }),
  // the weight rolls onto the front foot, the hands peel off and the arms stay beside the ears
  key(t + 0.62, PALMS, ARMS_UP, sym({ wr: [10, 0] }), {
    pos: [0.02, 0.85, h - 0.55],
    rot: [0, -268, 0, 0],
    sp: [-6, 0, 0],
    ch: [-6, 0, 0],
    nk: [-8, 0, 0],
    hpL: [112, 0, 0],
    knL: 44,
    anL: 14,
    toL: 10,
    hpR: [-46, 0, 0],
  }),
  // the chest rises over the bent front leg, the back leg reaches down behind
  key(t + 0.88, PALMS, ARMS_UP, sym({ wr: [0, 0] }), {
    pos: [0.02, 0.9, h - 0.77],
    rot: [0, -335, 0, 0],
    sp: [-6, 0, 0],
    ch: [-6, 0, 0],
    nk: [0, 0, 0],
    hpL: [58.2, -1.4, -0.8],
    knL: 42,
    anL: 10,
    toL: 0,
    hpR: [-35, 0, 0],
    knR: 0,
    anR: 20,
  }),
  // a lunge, arms by the ears
  key(t + 1.28, PALMS, ARMS_UP, {
    pos: [0, 0.88, h - 0.89],
    rot: [0, -360, 0, 0],
    sp: [-4, 0, 0],
    ch: [-2, 0, 0],
    nk: [0, 0, 0],
    hpL: [39.9, -0.1, -0.1],
    knL: 40,
    anL: 8,
    hpR: [-7.2, -5.7, -3],
    knR: 33,
    anR: 4,
    hold: 0.5,
  }),
];
/** the kickover's bridge: ankles at z = 0, hands at z = BK_H, feet stepped in, shoulders pushed out past the wrists */
const BK_H = -0.65;
const HIGH_BRIDGE: Pose = pose(PALMS, sym({ hp: [-46, 4, -4], kn: 46, an: 2, to: 0, sh: [150, 10, -6], el: 4, pr: 70, wr: [90, 12], sc: [14, 0] }), {
  pos: [0, 0.82, -0.28],
  rot: [0, -82, 0, 0],
  sp: [-34, 0, 0],
  ch: [-32, 0, 0],
  nk: [-30, 0, 0],
});
/** the same bridge before the shoulders rock over the hands */
const HIGH_BRIDGE_BACK: Pose = pose(HIGH_BRIDGE, sym({ hp: [-36, 4, -4], kn: 66, an: 10 }), { pos: [0, 0.787, -0.153], rot: [0, -78, 0, 0] });
/** one leg lifted straight up toward the ceiling, hips held level; and the foot just off the floor on its way up or down */
const legUp = (side: 'L' | 'R'): Pose => ({ [`hp${side}`]: [98, 0, 0], [`kn${side}`]: 0, [`an${side}`]: -40, [`to${side}`]: 0 });
const footOff = (side: 'L' | 'R'): Pose => ({ [`hp${side}`]: [-24, 2, 0], [`kn${side}`]: 92, [`an${side}`]: 6 });

/** its pins: the hands (planted at `from`, x = ±hx) until the first foot carries the weight, then both feet of the lunge */
const kickOverPins = (t: number, h: number, from: number, hx = 0.2, flat = true): Contact[] => [
  { limb: 'hL', from, to: t + 0.42, at: [hx, 0.03, h], flat, ...(flat ? { turn: -10 } : {}) },
  { limb: 'hR', from, to: t + 0.42, at: [-hx, 0.03, h], flat, ...(flat ? { turn: -10 } : {}) },
  // the first foot lands on its ball, then the heel lowers
  { limb: 'fL', from: t + 0.4, to: t + 0.54, at: [0.094, 0.022, h - 0.47], on: 'toes', y: 'floor' },
  { limb: 'fL', from: t + 0.54, to: t + 1.78, at: [0.09, 0.08, h - 0.618], flat: true },
  { limb: 'fR', from: t + 1.13, to: t + 1.78, at: [-0.09, 0.08, h - 1.21], flat: true, turn: 30 },
];

/** the lunge kick-up of the handstand clip, up to the straight handstand, and its times when it leads into a snap-down */
const KICK_IN = CORE.find((m) => m.id === 'handstand-kickup')!.keys.slice(0, 8);
const KICK_TIMES = [0, 0.75, 1.18, 1.36, 1.52, 1.68, 1.86, 2.22];

export const GROUND: Motion[] = [
  {
    id: 'forward-roll',
    name: 'Forward roll',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 3,
    props: [{ kind: 'mat', z: 0.55, w: 1.3, d: 2.4, h: MAT }],
    keys: [
      key(0, ROLL_SQUAT, { hold: 0.3 }),
      // hands flat just in front of the feet, chin to chest
      key(0.45, ROLL_SQUAT, sym({ hp: [116, 8, -4], kn: 130, an: 28, to: 15, sh: [76.9, -2.4, -8.7], el: 34.1, pr: 69.4, wr: [82.6, 30] }), {
        pos: [0, 0.5 + MAT, -0.04],
        rot: [0, 62, 0, 0],
        sp: [22, 0, 0],
        ch: [20, 0, 0],
        nk: [36, 0, 0],
      }),
      // legs push the hips up onto the balls of the feet, shoulders travel over the hands
      key(0.74, sym({ hp: [132.7, 4.9, -4.3], kn: 83.6, an: 0, to: 50, sh: [98.4, -3.3, -8.9], el: 58.4, pr: 68.4, wr: [78.6, 30] }), {
        pos: [0, 0.72 + MAT, 0.1],
        rot: [0, 96, 0, 0],
        sp: [26, 0, 0],
        ch: [24, 0, 0],
        nk: [40, 0, 0],
      }),
      // hips over the hands, arms bend, the head tucks under without touching
      key(0.98, sym({ hp: [163.1, 5, -4.4], kn: 95.1, an: -5, to: 30, sh: [120, -10.1, -2.5], el: 110.8, pr: 75.7, wr: [53.2, 26.2] }), {
        pos: [0, 0.8, 0.36],
        rot: [0, 140, 0, 0],
        sp: [28, 0, 0],
        ch: [26, 0, 0],
        nk: [42, 0, 0],
      }),
      // overbalancing: arms lower the body, knees fold to the chest
      key(1.1, sym({ hp: [138, 5, -4], kn: 142, an: -25, sh: [121.2, -5.4, -4.8], el: 140.2, pr: 74.9, wr: [53.3, 18.2] }), {
        pos: [0, 0.63, 0.6],
        rot: [0, 172, 0, 0],
        sp: [28, 0, 0],
        ch: [25, 0, 0],
        nk: [44, 0, 0],
      }),
      // past vertical: the shoulder blades take the floor, legs tucked over
      key(1.22, sym({ hp: [128, 6, -4], kn: 146, an: -30, sh: [92.4, 2.6, -10.3], el: 144.6, pr: 87.5, wr: [100, 27] }), {
        pos: [0, 0.431, 0.81],
        rot: [0, 198, 0, 0],
        sp: [28, 0, 0],
        ch: [24, 0, 0],
        nk: [42, 0, 0],
      }),
      key(1.33, sym({ hp: [130, 6, -4], kn: 148, an: -28, sh: [80, 6, 0], el: 90, pr: 30, wr: [30, 0] }), {
        pos: [0, 0.306, 0.943],
        rot: [0, 222, 0, 0],
        sp: [27, 0, 0],
        ch: [23, 0, 0],
        nk: [38, 0, 0],
      }),
      // rolling down the rounded back, hands lift and reach forward
      key(1.44, sym({ hp: [130, 6, -4], kn: 148, an: -20, sh: [70, 10, 0], el: 40 }), {
        pos: [0, 0.193, 1.02],
        rot: [0, 245, 0, 0],
        sp: [26, 0, 0],
        ch: [22, 0, 0],
        nk: [32, 0, 0],
      }),
      // seat and sacrum, heels pulled in close
      key(1.62, sym({ hp: [130, 6, -4], kn: 148, an: 5, sh: [85, 8, 0], el: 20 }), {
        pos: [0, 0.189, 1.107],
        rot: [0, 290, 0, 0],
        sp: [22, 0, 0],
        ch: [16, 0, 0],
        nk: [24, 0, 0],
      }),
      // feet land right by the seat, chest and arms reach forward to carry the weight over the feet
      key(1.84, sym({ hp: [128, 8, -6], kn: 148, an: 30, sh: [100, 8, 0], el: 8 }), {
        pos: [0, 0.254, 1.17],
        rot: [0, 345, 0, 0],
        sp: [22, 0, 0],
        ch: [16, 0, 0],
        nk: [6, 0, 0],
      }),
      // balanced in the deep squat
      key(2.12, ROLL_SQUAT, sym({ sh: [92, 8, 0] }), { pos: [0, 0.502, 1.343], rot: [0, 392, 0, 0] }),
      // stand up tall
      key(2.85, STAND, sym({ hp: [4, 90, 0] }), { pos: [0, 0.97 + MAT, 1.4], rot: [0, 360, 0, 0], hold: 0.35 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.5, y: ON.foot, flat: true },
      { limb: ['fL', 'fR'], from: 0.5, to: 0.84, y: ON.ball, on: 'toes' },
      { limb: 'hL', from: 0.45, to: 1.14, at: [0.19, ON.hand, 0.3], flat: false },
      { limb: 'hR', from: 0.45, to: 1.14, at: [-0.19, ON.hand, 0.3], flat: false },
      // the rounded back rolls along the mat from the shoulder blades to the seat
      { limb: 'trunk', from: 1.24, to: 1.76, y: 'surface' },
      { limb: ['fL', 'fR'], from: 1.84, to: 3.2, y: ON.foot, flat: true },
    ],
  },
  {
    // lunge entry facing the travel (+x); left hand, right hand, right foot, left foot on one line (z = 0);
    // legs in a wide straddle over the top; finishing in a lunge facing back toward the start
    id: 'cartwheel',
    name: 'Cartwheel',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 4,
    keys: wheelKeys(CW_IN, 1.38, 1.22),
    contacts: wheelContacts(CW_IN_CONTACTS, 1.38, 1.22),
  },
  {
    // a cartwheel that turns a quarter over the second hand: the legs join overhead, the hands block off the floor
    // and both feet snap down together, landing facing back toward the start, ready to rebound backward
    id: 'round-off',
    name: 'Round-off',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 6,
    keys: [
      ...CW_IN.slice(0, 5),
      // legs together overhead, the hips turn over the second hand
      key(1.36, {
        pos: [1.4, 1.043, 0],
        rot: [0, 0, 192, -40],
        hpL: [8, 10, 0],
        hpR: [8, 10, 0],
        knL: 0,
        knR: 0,
        anL: -40,
        anR: -40,
        toL: 0,
        toR: 0,
        sp: [4, -2, 0],
        ch: [4, -2, 0],
        nk: [-10, 0, 0],
        shR: [138, 69.8, -66.6],
        elR: 47,
        prR: 109.1,
        wrR: [58.5, -1.6],
        shL: [140.9, 104.6, -13.3],
        elL: 10,
        prL: 91.7,
        wrL: [95, -10],
      }),
      // the hands leave the floor and the arms stay long as the chest starts to lift
      key(1.44, sym({ hp: [30, 7, 0], kn: 0, an: -40, sh: [150, 25, 0], el: 25, pr: 20, wr: [85, 0] }), {
        pos: [1.53, 1.12, 0],
        rot: [0, 0, 221, -66],
        sp: [6, -1, 0],
        ch: [5, -1, 0],
        nk: [-7, 0, 0],
      }),
      // the hands push the floor away, the legs snap down in a slight pike
      key(1.52, sym({ hp: [22, 4, 0], kn: 0, an: -25, sh: [168, 15, 0], el: 8, pr: 0, wr: [10, 0] }), {
        pos: [1.64, 1.08, 0],
        rot: [0, 0, 262, -88],
        sp: [8, 0, 0],
        ch: [6, 0, 0],
        nk: [-4, 0, 0],
      }),
      // both feet land together, knees soft, arms by the ears, chest rising
      key(1.64, sym({ hp: [30, 6, 0], kn: 35, an: 15, sh: [160, 15, 0], el: 6 }), {
        pos: [1.76, 0.86, 0],
        rot: [0, 0, 340, -90],
        sp: [6, 0, 0],
        ch: [4, 0, 0],
        nk: [0, 0, 0],
        hpL: [35, 2.1, -3],
        knL: 56.1,
        hpR: [35, 2.1, -3],
        knR: 56.1,
      }),
      // stand tall facing the start
      key(1.98, sym({ hp: [4, 4, 0], kn: 2, an: 0, sh: [176, 12, 0], el: 0, sc: [12, 0] }), {
        pos: [1.88, 0.98, 0],
        rot: [0, 0, 360, -90],
        sp: [0, 0, 0],
        ch: [0, 0, 0],
        nk: [0, 0, 0],
        hold: 0.4,
        hpL: [-0.5, 2, -3.1],
        knL: 4,
        hpR: [-0.5, 2, -3.1],
        knR: 4,
      }),
    ],
    contacts: [
      ...CW_IN_CONTACTS.slice(0, 3),
      // the hands make a T: the first along the travel, the second turned in across it toward the first
      { limb: 'hL', from: 0.98, to: 1.26, at: [0.98, 0.03, 0], flat: true, yaw: 110 },
      { limb: 'hR', from: 1.22, to: 1.38, at: [1.46, 0.03, 0], flat: true, yaw: -100 },
      { limb: 'fL', from: 1.64, to: 2.38, at: [1.94, 0.08, 0.09], flat: true },
      { limb: 'fR', from: 1.64, to: 2.38, at: [1.94, 0.08, -0.09], flat: true },
    ],
  },
  {
    // travels forward (+z): lunge, reach long to the floor, kick the back leg over, block through the shoulders
    // in the handstand, fly and land on both feet with the chest up and the arms by the ears
    id: 'front-handspring',
    name: 'Front handspring',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 3,
    keys: [
      // lunge, left foot forward, arms by the ears
      key(0, STAND, PALMS, ARMS_UP, {
        pos: [0, 0.9, 0.04],
        hpL: [33.6, -0.2, -0.1],
        knL: 22,
        anL: 6,
        hpR: [-16.3, 0.4, -0.2],
        knR: 16,
        anR: 4,
        hold: 0.3,
      }),
      // the back heel peels up, the weight rolls onto the front foot
      key(0.44, PALMS, ARMS_UP, {
        pos: [0, 0.873, 0.124],
        rot: [0, 19.9, 0, 0],
        sp: [3.6, 0, 0],
        ch: [2.7, 0, 0],
        nk: [-5.9, 0, 0],
        hpL: [56.1, -0.2, -0.1],
        knL: 37.8,
        anL: 9.6,
        toL: 0,
        hpR: [24.3, 0.1, -0.4],
        knR: 62,
        anR: 12,
        toR: 50,
      }),
      // the chest folds over the bent front leg, the arms reach long, the back leg lifts
      key(0.6, PALMS, ARMS_UP, {
        pos: [0, 0.84, 0.3],
        rot: [0, 62, 0, 0],
        hpL: [98.4, -0.1, -0.1],
        knL: 57,
        anL: 14,
        hpR: [-34, 0, 0],
        knR: 0,
        anR: -30,
        toR: 0,
        sp: [8, 0, 0],
        ch: [6, 0, 0],
        nk: [-14, 0, 0],
      }),
      // hands flat on the floor far ahead, the back leg swings up, the front leg is still bent
      key(0.88, PALMS, {
        pos: [0, 0.902, 0.6],
        rot: [0, 135, 0, 0],
        hpL: [147.2, -0.1, -0.1],
        knL: 45,
        anL: -10,
        toL: 60,
        hpR: [-60, 0, 0],
        knR: 0,
        anR: -40,
        sp: [2, 0, 0],
        ch: [0, 0, 0],
        nk: [-16, 0, 0],
        shL: [136.2, 47.7, -24.1],
        elL: 27,
        prL: 44.3,
        wrL: [64.6, -30],
        shR: [136.2, 47.7, -24.1],
        elR: 27,
        prR: 44.3,
        wrR: [64.6, -30],
      }),
      // the front leg pushes straight and leaves the floor from the toes
      key(0.95, PALMS, {
        pos: [0, 0.985, 0.74],
        rot: [0, 150, 0, 0],
        hpL: [117, 0, 0],
        knL: 12,
        anL: -30,
        toL: 50,
        hpR: [-50, 0, 0],
        anR: -40,
        sp: [0, 0, 0],
        ch: [-2, 0, 0],
        nk: [-16, 0, 0],
        shL: [138.2, 49.1, -42.7],
        elL: 28,
        prL: 60.2,
        wrL: [66.9, -30],
        shR: [138.2, 49.1, -42.7],
        elR: 28,
        prR: 60.2,
        wrR: [66.9, -30],
      }),
      // split handstand: the kick leg is already over, the push leg follows, shoulders open
      key(1.1, PALMS, {
        pos: [0, 1.068, 1.05],
        rot: [0, 180, 0, 0],
        hpL: [57, 0, 0],
        knL: 14,
        anL: -35,
        toL: 0,
        hpR: [-18, 0, 0],
        knR: 0,
        anR: -40,
        sp: [-6, 0, 0],
        ch: [-6, 0, 0],
        nk: [-14, 0, 0],
        shL: [143.3, 51.6, -71.2],
        elL: 27,
        prL: 84.3,
        wrL: [76.2, -30],
        shR: [143.3, 51.6, -71.2],
        elR: 27,
        prR: 84.3,
        wrR: [76.2, -30],
      }),
      // the shoulders block: hands leave the floor as the legs join, the body arches
      key(1.22, PALMS, sym({ hp: [-8, 4, 0], kn: 0, an: -38, to: 0 }), {
        hpL: [14, 4, 0],
        knL: 6,
        hpR: [-1, 4, 0],
        pos: [0, 1.085, 1.3],
        rot: [0, 214, 0, 0],
        sp: [-10, 0, 0],
        ch: [-10, 0, 0],
        nk: [-12, 0, 0],
        shL: [149, 138.1, -79.4],
        elL: 14,
        prL: -72.4,
        wrL: [96.2, -29.7],
        shR: [149, 138.1, -79.4],
        elR: 14,
        prR: -72.4,
        wrR: [96.2, -29.7],
      }),
      // flight: the body arches long and turns over, the feet reach for the floor first
      key(1.34, PALMS, ARMS_UP, sym({ hp: [-6, 4, 0], kn: 0, an: -20 }), {
        pos: [0, 1.1, 1.56],
        rot: [0, 262, 0, 0],
        sp: [-14, 0, 0],
        ch: [-14, 0, 0],
        nk: [-10, 0, 0],
      }),
      key(1.44, PALMS, ARMS_UP, sym({ hp: [-14, 4, 0], kn: 10, an: -10 }), {
        pos: [0, 0.98, 1.78],
        rot: [0, 306, 0, 0],
        sp: [-12, 0, 0],
        ch: [-12, 0, 0],
        nk: [-8, 0, 0],
        hpL: [-21.9, 2, 1.7],
        knL: 37,
        hpR: [-21.9, 2, 1.7],
        knR: 37,
      }),
      // both feet land ahead of the hips, the knees absorb, the chest comes up
      key(1.52, PALMS, ARMS_UP, sym({ hp: [8, 4, 0], kn: 36, an: 12 }), {
        pos: [0, 0.87, 1.86],
        rot: [0, 330, 0, 0],
        sp: [-8, 0, 0],
        ch: [-8, 0, 0],
        nk: [-6, 0, 0],
        hpL: [5.4, 3.8, -1.1],
        knL: 55,
        hpR: [5.4, 3.8, -1.1],
        knR: 55,
      }),
      key(1.66, PALMS, ARMS_UP, sym({ hp: [24, 4, 0], kn: 50, an: 18 }), {
        pos: [0, 0.83, 1.93],
        rot: [0, 346, 0, 0],
        sp: [-2, 0, 0],
        ch: [-2, 0, 0],
        nk: [-2, 0, 0],
        hpL: [24.2, 2.9, -2.3],
        knL: 68,
        hpR: [24.2, 2.9, -2.3],
        knR: 68,
      }),
      // stand tall
      key(2.0, STAND, PALMS, ARMS_UP, { pos: [0, 0.97, 1.98], rot: [0, 360, 0, 0], hold: 0.4, hpL: [10, 1.9, -3.1], knL: 18, hpR: [10, 1.9, -3.1], knR: 18 }),
    ],
    contacts: [
      { limb: 'fR', from: 0, to: 0.3, at: [-0.09, 0.08, -0.3], flat: true },
      // the back foot peels off the floor heel first
      { limb: 'fR', from: 0.3, to: 0.44, at: [-0.094, 0.022, -0.152], on: 'toes', y: 'floor' },
      { limb: 'fL', from: 0, to: 0.7, at: [0.09, 0.08, 0.36], flat: true },
      // the front foot drives through the ball of the foot
      { limb: 'fL', from: 0.7, to: 0.9, at: [0.094, 0.022, 0.508], on: 'toes', y: 'floor' },
      { limb: 'hL', from: 0.88, to: 1.16, at: [0.18, 0.03, 1.12], flat: false },
      { limb: 'hR', from: 0.88, to: 1.16, at: [-0.18, 0.03, 1.12], flat: false },
      // toes first, then the whole foot
      { limb: 'fL', from: 1.46, to: 1.54, at: [0.094, 0.022, 2.148], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 1.46, to: 1.54, at: [-0.094, 0.022, 2.148], on: 'toes', y: 'floor' },
      { limb: 'fL', from: 1.54, to: 2.4, at: [0.09, 0.08, 2.0], flat: true },
      { limb: 'fR', from: 1.54, to: 2.4, at: [-0.09, 0.08, 2.0], flat: true },
    ],
  },
  {
    // travels backward (−z): arch back from one leg, hands to the floor, the front leg kicks over through a split
    // handstand, step down onto it and stand up with the other leg lifted in front
    id: 'back-walkover',
    name: 'Back walkover',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 3,
    keys: [
      // tall on the right leg, arms by the ears, left leg pointed in front
      key(0, STAND, PALMS, ARMS_UP, { pos: [-0.03, 0.97, 0], hpL: [30, 0, 0], knL: 0, anL: -40, hold: 0.4 }),
      // hips push forward, the chest lifts and the arms reach back, the front leg rises
      key(0.75, PALMS, ARMS_BACK, {
        pos: [-0.03, 0.95, 0.08],
        rot: [0, -14, 0, 0],
        hpL: [55, 0, 0],
        hpR: [-7.7, 4.3, -7.5],
        sp: [-22, 0, 0],
        ch: [-24, 0, 0],
        nk: [-28, 0, 0],
        knR: 26,
      }),
      // hands reach the floor behind, an arch with open shoulders, the front leg high
      key(1.25, {
        pos: [-0.02, 0.861, 0.06],
        rot: [0, -85, 0, 0],
        hpL: [125, 0, 0],
        sp: [-50, 0, 0],
        ch: [-50, 0, 0],
        nk: [-38, 0, 0],
        hpR: [-63.2, 1.6, -1.6],
        knR: 58,
        shL: [134.3, 53.1, -23.3],
        elL: 21,
        prL: -10.3,
        wrL: [110, 16.5],
        shR: [135.9, 48.2, -23.8],
        elR: 24,
        prR: -13.9,
        wrR: [110, 30],
      }),
      // the support foot pushes away, over the hands, down into the lunge
      ...kickOver(1.65, -0.35),
    ],
    contacts: [
      { limb: 'fR', from: 0, to: 1.25, at: [-0.09, 0.08, 0], flat: true },
      // the support foot pushes away through the ball of the foot
      { limb: 'fR', from: 1.25, to: 1.38, at: [-0.094, 0.022, 0.148], on: 'toes', y: 'floor' },
      ...kickOverPins(1.65, -0.35, 1.25, 0.2, false),
    ],
  },
  {
    // travels backward (−z): sit close to the heels, roll over the rounded back, push the floor away, land in a squat
    id: 'backward-roll',
    name: 'Backward roll',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 4,
    props: [{ kind: 'mat', z: -0.75, w: 1.3, d: 2.6, h: MAT }],
    keys: [
      key(0, ROLL_SQUAT, { hold: 0.3 }),
      // sit back close to the heels, chin tucked, hands come up beside the ears, palms up
      key(0.55, sym({ hp: [108, 8, -6], kn: 145, an: 20, sh: [160, 20, -20], el: 145, pr: 0, wr: [80, 0], hd: 0 }), {
        pos: [0, 0.2, -0.3],
        rot: [0, -20, 0, 0],
        sp: [20, 0, 0],
        ch: [18, 0, 0],
        nk: [30, 0, 0],
      }),
      // rolling back along the rounded spine, knees to the chest
      key(0.78, sym({ hp: [134, 6, -6], kn: 150, an: -10 }), {
        pos: [0, 0.195, -0.45],
        rot: [0, -60, 0, 0],
        sp: [26, 0, 0],
        ch: [24, 0, 0],
        nk: [38, 0, 0],
      }),
      // upper back on the mat, hips over the shoulders, palms flat beside the ears
      key(0.98, sym({ hp: [128, 6, -6], kn: 140, an: -25, sh: [155.2, 17.3, -47], el: 144.3, pr: 65.3, wr: [65.1, 30] }), {
        pos: [0, 0.283, -0.628],
        rot: [0, -135, 0, 0],
        sp: [28, 0, 0],
        ch: [24, 0, 0],
        nk: [40, 0, 0],
      }),
      // push the floor away so the head clears, hips travel over the head, feet reach for the mat
      key(1.18, sym({ hp: [118, 6, -6], kn: 112, an: -10, sh: [123.9, 3.2, -16.1], el: 112.7, pr: 77.8, wr: [63.7, 22.6] }), {
        pos: [0, 0.772, -0.95],
        rot: [0, -195, 0, 0],
        sp: [26, 0, 0],
        ch: [20, 0, 0],
        nk: [34, 0, 0],
      }),
      key(1.28, sym({ hp: [130, 7, -6], kn: 95, an: 0, to: 10, sh: [106, -1, -9], el: 110.3, pr: 80.9, wr: [55.5, 21.1] }), {
        pos: [0, 0.862, -1.2],
        rot: [0, -218, 0, 0],
        sp: [23, 0, 0],
        ch: [17, 0, 0],
        nk: [28, 0, 0],
      }),
      // arms straighten, the head clears, balls of the feet touch behind
      key(1.38, sym({ hp: [141, 5.7, -6.9], kn: 68.9, an: 10, to: 30, sh: [101.6, -2.4, -8.3], el: 92.5, pr: 84.2, wr: [49.9, 21.3] }), {
        pos: [0, 0.8, -1.45],
        rot: [0, -240, 0, 0],
        sp: [20, 0, 0],
        ch: [14, 0, 0],
        nk: [22, 0, 0],
      }),
      // feet take the weight, hands peel off the mat
      key(1.52, sym({ hp: [128, 8, -6], kn: 110, an: 20, to: 20, sh: [48.6, 3.7, -5.9], el: 87.9, pr: 75.9, wr: [67.8, 22.4] }), {
        pos: [0, 0.645, -1.51],
        rot: [0, -275, 0, 0],
        sp: [18, 0, 0],
        ch: [12, 0, 0],
        nk: [14, 0, 0],
      }),
      // weight onto the feet in a deep squat, hands leave and come forward
      key(1.66, ROLL_SQUAT, { pos: [0, 0.502, -1.71], rot: [0, -328, 0, 0] }),
      key(2.4, STAND, sym({ hp: [4, 90, 0] }), { pos: [0, 0.97 + MAT, -1.65], rot: [0, -360, 0, 0], hold: 0.35 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.58, y: ON.foot, flat: true },
      // seat, then the rounded back, roll along the mat until the push lifts the head clear
      { limb: 'trunk', from: 0.55, to: 1.12, y: 'surface' },
      { limb: 'hL', from: 0.98, to: 1.44, at: [0.2, ON.hand, -1.22], flat: false },
      { limb: 'hR', from: 0.98, to: 1.44, at: [-0.2, ON.hand, -1.22], flat: false },
      { limb: ['fL', 'fR'], from: 1.38, to: 1.56, y: ON.ball, on: 'toes' },
      { limb: ['fL', 'fR'], from: 1.55, to: 2.75, y: ON.foot, flat: true },
    ],
  },
  {
    // rocking ball: from a deep squat sit back and roll along the rounded spine with the knees hugged in, then rock
    // forward onto the feet and stand up without using the hands
    id: 'rock-to-stand',
    name: 'Rock to stand',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 4,
    props: [{ kind: 'mat', z: -0.3, w: 1.3, d: 1.8, h: MAT }],
    keys: [
      key(0, ROLL_SQUAT, { hold: 0.3 }),
      // sit back close to the heels, chin tucked, arms hugging forward
      key(0.55, sym({ hp: [108, 8, -6], kn: 145, an: 20, sh: [62, 10, 0], el: 50, hd: 0.2 }), {
        pos: [0, 0.202, -0.3],
        rot: [0, -20, 0, 0],
        sp: [20, 0, 0],
        ch: [18, 0, 0],
        nk: [30, 0, 0],
      }),
      // rolling back along the rounded spine, knees to the chest
      key(0.8, sym({ hp: [132, 6, -6], kn: 150, an: -10, sh: [66, 10, 0], el: 46 }), {
        pos: [0, 0.201, -0.45],
        rot: [0, -60, 0, 0],
        sp: [26, 0, 0],
        ch: [24, 0, 0],
        nk: [38, 0, 0],
      }),
      // the far end of the rock: up on the shoulder blades, hips over the chest
      key(1.04, sym({ hp: [130, 6, -4], kn: 142, an: -24, sh: [70, 10, 0], el: 40 }), {
        pos: [0, 0.29, -0.63],
        rot: [0, -136, 0, 0],
        sp: [27, 0, 0],
        ch: [23, 0, 0],
        nk: [38, 0, 0],
      }),
      // rocking forward over the seat, arms reaching for the knees
      key(1.28, sym({ hp: [130, 6, -4], kn: 148, an: 5, sh: [85, 8, 0], el: 20 }), {
        pos: [0, 0.198, -0.474],
        rot: [0, -66, 0, 0],
        sp: [22, 0, 0],
        ch: [16, 0, 0],
        nk: [24, 0, 0],
      }),
      // feet land right by the seat, chest and arms reach forward to carry the weight over the feet
      key(1.5, sym({ hp: [128, 8, -6], kn: 148, an: 30, sh: [100, 8, 0], el: 8 }), {
        pos: [0, 0.254, -0.28],
        rot: [0, -15, 0, 0],
        sp: [22, 0, 0],
        ch: [16, 0, 0],
        nk: [6, 0, 0],
      }),
      // balanced in the deep squat
      key(1.78, ROLL_SQUAT, sym({ sh: [92, 8, 0] }), { pos: [0, 0.502, -0.1], rot: [0, 32, 0, 0] }),
      // stand up tall
      key(2.5, STAND, sym({ hp: [4, 90, 0] }), { pos: [0, 0.97 + MAT, -0.04], rot: [0, 0, 0, 0], hold: 0.35 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.58, y: ON.foot, flat: true },
      // the rounded back rocks along the mat from the seat to the shoulder blades and back
      { limb: 'trunk', from: 0.55, to: 1.45, y: 'surface' },
      { limb: ['fL', 'fR'], from: 1.5, to: 2.85, y: ON.foot, flat: true },
    ],
  },
  {
    // from a straight-arm bridge: the feet step a little closer, the shoulders rock out past the hands, one leg lifts and
    // kicks over, the other pushes away, the legs split over straight arms, step down onto the first foot into a lunge
    id: 'bridge-kickover',
    name: 'Bridge kickover',
    view: 90,
    tilt: 8,
    speed: 0.55,
    still: 7,
    keys: [
      // the bridge with the feet further out
      key(0, HIGH_BRIDGE, sym({ hp: [-20, 6, -5], kn: 44, an: 12 }), { pos: [0, 0.754, -0.142], rot: [0, -77, 0, 0], sp: [-30, 0, 0], ch: [-29, 0, 0], hold: 0.45 }),
      // left foot steps in, then the right
      key(0.68, HIGH_BRIDGE, { pos: [-0.01, 0.769, -0.144], rot: [0, -78, 0, 0], sp: [-31, 0, 0], ch: [-30, 0, 0], hpL: [-4, 6, -4], knL: 88, anL: 4, hpR: [-30, 6, -5], knR: 40, anR: 10 }),
      key(0.9, HIGH_BRIDGE, { pos: [0, 0.779, -0.147], rot: [0, -78, 0, 0], sp: [-33, 0, 0], ch: [-31, 0, 0], hpL: [-34, 4, -4], knL: 74, anL: 26, hpR: [-34, 6, -5], knR: 38, anR: 10 }),
      key(1.12, HIGH_BRIDGE, { pos: [0.01, 0.785, -0.15], rot: [0, -78, 0, 0], hpL: [-36, 4, -4], knL: 66, anL: 10, hpR: [-8, 6, -4], knR: 90, anR: 4 }),
      key(1.34, HIGH_BRIDGE_BACK, { hold: 0.1 }),
      // the shoulders rock out past the hands
      key(1.95, HIGH_BRIDGE, { hold: 0.12 }),
      // the left foot peels off the floor and the straight leg lifts high
      key(2.22, HIGH_BRIDGE, footOff('L')),
      key(2.55, HIGH_BRIDGE, legUp('L')),
      // the right foot pushes away, over the hands, down into the lunge
      ...kickOver(2.98, BK_H),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.56, at: [0.1, 0.08, 0.3], flat: true },
      { limb: 'fL', from: 0.9, to: 2.12, at: [0.1, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 1.0, at: [-0.1, 0.08, 0.3], flat: true },
      { limb: 'fR', from: 1.34, to: 2.55, at: [-0.1, 0.08, 0], flat: true },
      // the support foot pushes away through the ball of the foot
      { limb: 'fR', from: 2.55, to: 2.66, at: [-0.104, 0.022, 0.148], on: 'toes', y: 'floor' },
      ...kickOverPins(2.98, BK_H, 0),
    ],
  },
  {
    // two-foot take-off from standing: the arms swing through, the body flies long, the hands reach the mat
    // far ahead, the arms bend to absorb, the chin tucks and the roll goes over the rounded back to standing
    id: 'dive-roll',
    name: 'Dive roll',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 3,
    props: [{ kind: 'mat', z: 1.1, w: 1.3, d: 3.2, h: MAT }],
    keys: [
      key(0, STAND, PALMS, sym({ sh: [90, 10, 0], el: 6 }), { pos: [0, 0.97 + MAT, 0], hold: 0.3 }),
      // dip: knees bend, the arms swing down and back, chest over the knees
      key(0.5, PALMS, sym({ hp: [70, 6, 0], kn: 75, an: 22, sh: [-40, 0, 0], el: 6 }), {
        pos: [0, 0.76 + MAT, -0.06],
        rot: [0, 28, 0, 0],
        sp: [8, 0, 0],
        ch: [6, 0, 0],
        nk: [-10, 0, 0],
        hpL: [75.9, 1.2, -2.6],
        knL: 82,
        hpR: [75.9, 1.2, -2.6],
        knR: 82,
      }),
      // drive: legs extend through the toes, the arms swing forward and up
      key(0.74, PALMS, sym({ hp: [8, 6, 0], kn: 6, an: -35, to: 50, sh: [140, 20, 0], el: 4 }), {
        pos: [0, 0.98 + MAT, 0.22],
        rot: [0, 40, 0, 0],
        sp: [0, 0, 0],
        ch: [0, 0, 0],
        nk: [-12, 0, 0],
        hpL: [59.4, 3, -1.5],
        knL: 59,
        hpR: [59.4, 3, -1.5],
        knR: 59,
      }),
      // flight: a long body, arms reaching ahead for the mat
      key(0.9, PALMS, sym({ hp: [10, 6, 0], kn: 4, an: -40, to: 0, sh: [150, 20, 0], el: 6 }), {
        pos: [0, 1.06 + MAT, 0.55],
        rot: [0, 72, 0, 0],
        sp: [4, 0, 0],
        ch: [4, 0, 0],
        nk: [-6, 0, 0],
      }),
      // hands touch far ahead, elbows start to bend, the chin goes to the chest
      key(1.06, PALMS, sym({ hp: [40, 6, 0], kn: 20, an: -40, sh: [140, 15, 0], el: 30 }), {
        pos: [0, 0.804, 0.84],
        rot: [0, 108, 0, 0],
        sp: [14, 0, 0],
        ch: [14, 0, 0],
        nk: [24, 0, 0],
        shL: [95.1, 0.5, -5.2],
        elL: 44,
        prL: 60.7,
        wrL: [86.7, 30],
        shR: [95.1, 0.5, -5.2],
        elR: 44,
        prR: 60.7,
        wrR: [86.7, 30],
      }),
      // hips over the hands, arms bend, the head tucks under without touching
      key(1.2, sym({ hp: [163.1, 5, -4.4], kn: 95.1, an: -5, to: 30, sh: [120, -10.1, -2.5], el: 110.8, pr: 75.7, wr: [53.2, 26.2] }), {
        pos: [0, 0.8, 1.11],
        rot: [0, 140, 0, 0],
        sp: [28, 0, 0],
        ch: [26, 0, 0],
        nk: [42, 0, 0],
      }),
      // overbalancing: arms lower the body, knees fold to the chest
      key(1.32, sym({ hp: [138, 5, -4], kn: 142, an: -25, sh: [121.2, -5.4, -4.8], el: 140.2, pr: 74.9, wr: [53.3, 18.2] }), {
        pos: [0, 0.63, 1.35],
        rot: [0, 172, 0, 0],
        sp: [28, 0, 0],
        ch: [25, 0, 0],
        nk: [44, 0, 0],
      }),
      // past vertical: the shoulder blades take the floor, legs tucked over
      key(1.44, sym({ hp: [128, 6, -4], kn: 146, an: -30, sh: [92.4, 2.6, -10.3], el: 144.6, pr: 87.5, wr: [100, 27] }), {
        pos: [0, 0.431, 1.56],
        rot: [0, 198, 0, 0],
        sp: [28, 0, 0],
        ch: [24, 0, 0],
        nk: [42, 0, 0],
      }),
      key(1.55, sym({ hp: [130, 6, -4], kn: 148, an: -28, sh: [80, 6, 0], el: 90, pr: 30, wr: [30, 0] }), {
        pos: [0, 0.306, 1.693],
        rot: [0, 222, 0, 0],
        sp: [27, 0, 0],
        ch: [23, 0, 0],
        nk: [38, 0, 0],
      }),
      // rolling down the rounded back, hands lift and reach forward
      key(1.66, sym({ hp: [130, 6, -4], kn: 148, an: -20, sh: [70, 10, 0], el: 40 }), {
        pos: [0, 0.193, 1.77],
        rot: [0, 245, 0, 0],
        sp: [26, 0, 0],
        ch: [22, 0, 0],
        nk: [32, 0, 0],
      }),
      // seat and sacrum, heels pulled in close
      key(1.84, sym({ hp: [130, 6, -4], kn: 148, an: 5, sh: [85, 8, 0], el: 20 }), {
        pos: [0, 0.189, 1.857],
        rot: [0, 290, 0, 0],
        sp: [22, 0, 0],
        ch: [16, 0, 0],
        nk: [24, 0, 0],
      }),
      // feet land right by the seat, chest and arms reach forward to carry the weight over the feet
      key(2.06, sym({ hp: [128, 8, -6], kn: 148, an: 30, sh: [100, 8, 0], el: 8 }), {
        pos: [0, 0.254, 1.92],
        rot: [0, 345, 0, 0],
        sp: [22, 0, 0],
        ch: [16, 0, 0],
        nk: [6, 0, 0],
      }),
      // balanced in the deep squat
      key(2.34, ROLL_SQUAT, sym({ sh: [92, 8, 0] }), { pos: [0, 0.502, 2.093], rot: [0, 392, 0, 0] }),
      // stand up tall
      key(3.07, STAND, sym({ hp: [4, 90, 0] }), { pos: [0, 0.97 + MAT, 2.15], rot: [0, 360, 0, 0], hold: 0.35 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.58, at: [0.12, ON.foot, -0.014], flat: true },
      { limb: 'fR', from: 0, to: 0.58, at: [-0.12, ON.foot, -0.014], flat: true },
      { limb: 'fL', from: 0.58, to: 0.76, at: [0.12, ON.ball, 0.134], on: 'toes' },
      { limb: 'fR', from: 0.58, to: 0.76, at: [-0.12, ON.ball, 0.134], on: 'toes' },
      { limb: 'hL', from: 1.06, to: 1.36, at: [0.19, ON.hand, 1.05], flat: false },
      { limb: 'hR', from: 1.06, to: 1.36, at: [-0.19, ON.hand, 1.05], flat: false },
      // the rounded back rolls along the mat from the shoulder blades to the seat
      { limb: 'trunk', from: 1.46, to: 1.96, y: 'surface' },
      { limb: ['fL', 'fR'], from: 2.06, to: 3.42, y: ON.foot, flat: true },
    ],
  },
  {
    // handspring drill: kick up from a lunge into a straight handstand, a short pause, then the hips snap both legs down in
    // a hollow arc, the shoulders push the floor away through straight arms and the feet land under the hips, chest up and
    // arms by the ears (the second half of a back handspring)
    id: 'snap-down',
    name: 'Handstand snap-down',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 7,
    keys: [
      // the kick-up to the handstand (turned back a full turn, so the snap-down ends upright at -360)
      ...KICK_IN.map((k, i) => ({ ...k, t: KICK_TIMES[i], rot: [k.rot![0], k.rot![1] - 360, k.rot![2], k.rot![3]] as Key['rot'], hold: i === 0 ? 0.3 : i === 7 ? 0.35 : undefined })),
      // the hips pike a little, the shoulders push hard through straight arms
      key(2.72, sym({ sh: [146, 107, -60], el: 0, pr: -60, wr: [87, 0], sc: [20, 2], hp: [16, 4, 0], kn: 0, an: -36, to: 0 }), {
        pos: [0, 1.108, 0.03],
        rot: [0, -186, 0, 0],
        sp: [10, 0, 0],
        ch: [6, 0, 0],
        nk: [-8, 0, 0],
      }),
      // the hands leave the floor, the legs whip down in an arc, the chest starts to lift
      key(2.84, PALMS, sym({ sh: [150, 70, -20], el: 0, pr: -30, wr: [50, 0], sc: [16, 0] }), sym({ hp: [30, 4, 0], kn: 4, an: -20, to: 0 }), {
        pos: [0, 1.04, -0.1],
        rot: [0, -232, 0, 0],
        sp: [12, 0, 0],
        ch: [8, 0, 0],
        nk: [4, 0, 0],
      }),
      key(2.95, PALMS, sym({ sh: [155, 60, 0], el: 4, sc: [10, 0] }), sym({ hp: [44, 4, 0], kn: 12, an: -10, to: 45 }), {
        pos: [0, 0.9, -0.28],
        rot: [0, -290, 0, 0],
        sp: [12, 0, 0],
        ch: [6, 0, 0],
        nk: [4, 0, 0],
      }),
      // toes first, the knees absorb, chest up, arms by the ears
      key(3.05, PALMS, ARMS_UP, sym({ hp: [49.6, 0.9, -1.7], kn: 68, an: 14, to: 0 }), {
        pos: [0, 0.8, -0.54],
        rot: [0, -328, 0, 0],
        sp: [10, 0, 0],
        ch: [6, 0, 0],
        nk: [4, 0, 0],
      }),
      key(3.21, PALMS, ARMS_UP, sym({ hp: [49.8, 1, -1.5], kn: 84, an: 20 }), {
        pos: [0, 0.75, -0.62],
        rot: [0, -340, 0, 0],
        sp: [4, 0, 0],
        ch: [2, 0, 0],
        nk: [0, 0, 0],
      }),
      key(3.57, STAND, PALMS, ARMS_UP, sym({ hp: [8.8, 0.8, -1.7], kn: 18 }), { pos: [0, 0.97, -0.76], rot: [0, -360, 0, 0], hold: 0.4 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 1.24, at: [0.045, 0.08, -0.78], flat: true },
      { limb: 'fR', from: 0, to: 0.42, at: [0, 0.022, -1.329], on: 'toes' },
      { limb: 'hL', from: 1.18, to: 2.76, at: [0.19, 0.03, 0], flat: true, turn: 4 },
      { limb: 'hR', from: 1.18, to: 2.76, at: [-0.19, 0.03, 0], flat: true, turn: 4 },
      { limb: 'fL', from: 2.96, to: 3.07, at: [0.094, 0.022, -0.612], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 2.96, to: 3.07, at: [-0.094, 0.022, -0.612], on: 'toes', y: 'floor' },
      { limb: 'fL', from: 3.07, to: 3.97, at: [0.09, 0.08, -0.76], flat: true },
      { limb: 'fR', from: 3.07, to: 3.97, at: [-0.09, 0.08, -0.76], flat: true },
    ],
  },
  {
    // two-foot drop-back: arms by the ears, the hips push forward and the back arches until the hands reach the
    // floor behind, fingers toward the feet; a high bridge, then the hips drive forward and the chest rises to stand
    id: 'drop-back',
    name: 'Drop back to a bridge and stand up',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 3,
    keys: [
      key(0, STAND, PALMS, ARMS_UP, { pos: [0, 0.97, 0], hold: 0.4 }),
      // hips forward, chest lifts, the arms reach back over the head
      key(0.75, PALMS, ARMS_BACK, sym({ hp: [-8, 2, 0], kn: 26, an: 0, to: 0 }), {
        pos: [0, 0.94, 0.08],
        rot: [0, -14, 0, 0],
        sp: [-22, 0, 0],
        ch: [-24, 0, 0],
        nk: [-28, 0, 0],
      }),
      key(1.02, PALMS, sym({ hp: [-38, 2, -3], kn: 46, an: 0, to: 0 }), {
        pos: [0, 0.9, 0.075],
        rot: [0, -45, 0, 0],
        sp: [-40, 0, 0],
        ch: [-41, 0, 0],
        nk: [-35, 0, 0],
        shL: [143.4, 86.6, -9.8],
        shR: [144.2, 84.1, -9.5],
        elL: 10,
        elR: 12,
        prL: -2.8,
        prR: -4,
        wrL: [55, 8.1],
        wrR: [55, 15],
      }),
      key(1.17, PALMS, sym({ hp: [-58, 2, -2], kn: 56, an: 0, to: 0 }), {
        pos: [0, 0.86, 0.067],
        rot: [0, -69, 0, 0],
        sp: [-48, 0, 0],
        ch: [-48.3, 0, 0],
        nk: [-37.5, 0, 0],
        shL: [144.2, 108.3, -89.1],
        shR: [143.6, 106.3, -94.2],
        elL: 19,
        elR: 20,
        prL: -45.9,
        prR: -44.8,
        wrL: [105.6, 11.2],
        wrR: [105.1, 19],
      }),
      // a high bridge: shoulders open over the wrists
      key(1.3, PALMS, {
        pos: [0, 0.861, 0.06],
        rot: [0, -85, 0, 0],
        sp: [-50, 0, 0],
        ch: [-50, 0, 0],
        nk: [-38, 0, 0],
        shL: [134.3, 53.1, -23.3],
        shR: [135.9, 48.2, -23.8],
        elL: 21,
        elR: 24,
        prL: -10.3,
        prR: -13.9,
        wrL: [110, 16.5],
        wrR: [110, 30],
        hpL: [-63.2, 1.6, -1.6],
        hpR: [-63.2, 1.6, -1.6],
        knL: 58,
        knR: 58,
        anL: 0,
        anR: 0,
        toL: 0,
        toR: 0,
        scL: [14, 0],
        scR: [14, 0],
        hold: 0.8,
      }),
      // the knees drive forward over the toes, the shoulders shift over the hands
      key(2.4, PALMS, sym({ hp: [-56, 2, -2], kn: 74, an: 18, to: 0 }), {
        pos: [0, 0.84, 0.13],
        rot: [0, -80, 0, 0],
        sp: [-50, 0, 0],
        ch: [-50, 0, 0],
        nk: [-38, 0, 0],
        shL: [141.1, 45.7, -32.8],
        shR: [141, 45.8, -32.1],
        elL: 7,
        elR: 7,
        prL: 25.9,
        prR: 24.5,
        wrL: [110.2, 1.1],
        wrR: [110.2, 1.8],
      }),
      // the hips drive up and forward, the hands peel off the floor
      key(2.52, PALMS, sym({ hp: [-48, 2, -2], kn: 72, an: 18, to: 0 }), {
        pos: [0, 0.85, 0.16],
        rot: [0, -70, 0, 0],
        sp: [-46, 0, 0],
        ch: [-46, 0, 0],
        nk: [-36, 0, 0],
        shL: [151.9, 91.4, -68.3],
        shR: [151.9, 91.4, -67.3],
        elL: 0,
        elR: 0,
        prL: -9.7,
        prR: -10.8,
        wrL: [107.7, -14.7],
        wrR: [107.7, -14.6],
      }),
      // the chest rises with the arms, the hips stay forward
      key(2.78, PALMS, ARMS_BACK, sym({ hp: [-30, 2, -2], kn: 58, an: 14, to: 0 }), {
        pos: [0, 0.88, 0.17],
        rot: [0, -38, 0, 0],
        sp: [-34, 0, 0],
        ch: [-34, 0, 0],
        nk: [-30, 0, 0],
      }),
      key(3.06, PALMS, ARMS_UP, sym({ hp: [-8, 2, 0], kn: 26, an: 4, to: 0 }), {
        pos: [0, 0.94, 0.08],
        rot: [0, -14, 0, 0],
        sp: [-14, 0, 0],
        ch: [-14, 0, 0],
        nk: [-14, 0, 0],
      }),
      key(3.46, STAND, PALMS, ARMS_UP, { pos: [0, 0.97, 0], hold: 0.4 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 3.86, at: [0.09, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 3.86, at: [-0.09, 0.08, 0], flat: true },
      { limb: 'hL', from: 1.28, to: 2.46, at: [0.2, 0.03, -0.35], flat: false },
      { limb: 'hR', from: 1.28, to: 2.46, at: [-0.2, 0.03, -0.35], flat: false },
    ],
  },
  {
    // travels backward (−z): sit back with the arms swung down, jump back as the arms swing over the head, land on
    // the hands in an arch, snap the legs down through the handstand and land on both feet with the arms up
    id: 'back-handspring',
    name: 'Back handspring',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 3,
    keys: [
      key(0, STAND, PALMS, ARMS_UP, { pos: [0, 0.98, 0], hold: 0.3 }),
      // sit back like into a chair, shins upright, the arms swing down and back
      key(0.66, PALMS, sym({ sh: [-35, 0, 0], el: 8, sc: [0, 0] }), {
        pos: [0, 0.7, -0.2],
        rot: [0, 14, 0, 0],
        hpL: [75.4, 18.3, -33.6],
        knL: 88,
        anL: 10,
        hpR: [75.4, 18.3, -33.6],
        knR: 88,
        anR: 10,
        sp: [8, 0, 0],
        ch: [4, 0, 0],
        nk: [4, 0, 0],
      }),
      // the arms swing forward and up, the hips drive back, the legs push the floor away through the toes
      key(0.88, PALMS, sym({ sh: [150, 40, 0], el: 4, sc: [10, 0] }), {
        pos: [0, 0.9, -0.38],
        rot: [0, -30, 0, 0],
        hpL: [18.2, -0.2, -0.2],
        knL: 32,
        anL: -30,
        toL: 50,
        hpR: [18.2, -0.2, -0.2],
        knR: 32,
        anR: -30,
        toR: 50,
        sp: [-8, 0, 0],
        ch: [-10, 0, 0],
        nk: [-16, 0, 0],
      }),
      // flight: a long arch, arms and head back, reaching for the floor
      key(0.98, PALMS, ARMS_BACK, sym({ hp: [-6, 4, 0], kn: 6, an: -40, to: 0 }), {
        pos: [0, 0.98, -0.6],
        rot: [0, -70, 0, 0],
        sp: [-22, 0, 0],
        ch: [-24, 0, 0],
        nk: [-26, 0, 0],
      }),
      // hands land, fingers toward the feet, the body still arched
      key(1.12, sym({ hp: [-10, 4, 0], kn: 10, an: -40, to: 0 }), {
        pos: [0, 1.01, -0.98],
        rot: [0, -140, 0, 0],
        sp: [-20, 0, 0],
        ch: [-20, 0, 0],
        nk: [-20, 0, 0],
        shL: [140, 53.3, -33.9],
        elL: 22,
        prL: -13.8,
        wrL: [110, 30],
        shR: [140, 53.3, -33.9],
        elR: 22,
        prR: -13.8,
        wrR: [110, 30],
      }),
      // through the handstand the hips snap the legs down, the shoulders push the floor away
      key(1.22, sym({ hp: [16, 4, 0], kn: 0, an: -30, to: 0 }), {
        pos: [0, 1.077, -1.22],
        rot: [0, -186, 0, 0],
        sp: [10, 0, 0],
        ch: [6, 0, 0],
        nk: [-6, 0, 0],
        shL: [145.6, 112.8, -89.1],
        elL: 24,
        prL: -73.6,
        wrL: [106.5, 30],
        shR: [145.6, 112.8, -89.1],
        elR: 24,
        prR: -73.6,
        wrR: [106.5, 30],
      }),
      // the hands leave the floor, the legs whip down in an arc, the chest starts to lift
      key(1.34, PALMS, sym({ sh: [150, 40, 0], el: 10, sc: [8, 0] }), sym({ hp: [30, 4, 0], kn: 4, an: -20, to: 0 }), {
        pos: [0, 1.0, -1.4],
        rot: [0, -236, 0, 0],
        sp: [12, 0, 0],
        ch: [8, 0, 0],
        nk: [4, 0, 0],
      }),
      key(1.44, PALMS, sym({ sh: [155, 60, 0], el: 6, sc: [10, 0] }), sym({ hp: [44, 4, 0], kn: 12, an: -10, to: 45 }), {
        pos: [0, 0.9, -1.58],
        rot: [0, -290, 0, 0],
        sp: [12, 0, 0],
        ch: [6, 0, 0],
        nk: [4, 0, 0],
      }),
      // toes first, the knees absorb, chest up, arms by the ears
      key(1.54, PALMS, ARMS_UP, sym({ hp: [60, 4, 0], kn: 50, an: 14, to: 0 }), {
        pos: [0, 0.8, -1.84],
        rot: [0, -328, 0, 0],
        sp: [10, 0, 0],
        ch: [6, 0, 0],
        nk: [4, 0, 0],
        hpL: [49.6, 0.9, -1.7],
        knL: 68,
        hpR: [49.6, 0.9, -1.7],
        knR: 68,
      }),
      key(1.7, PALMS, ARMS_UP, sym({ hp: [56, 4, 0], kn: 64, an: 20 }), {
        pos: [0, 0.75, -1.92],
        rot: [0, -340, 0, 0],
        sp: [4, 0, 0],
        ch: [2, 0, 0],
        nk: [0, 0, 0],
        hpL: [49.8, 1, -1.5],
        knL: 84,
        hpR: [49.8, 1, -1.5],
        knR: 84,
      }),
      key(2.06, STAND, PALMS, ARMS_UP, { pos: [0, 0.97, -2.06], rot: [0, -360, 0, 0], hold: 0.4, hpL: [8.8, 0.8, -1.7], knL: 18, hpR: [8.8, 0.8, -1.7], knR: 18 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.8, at: [0.09, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 0.8, at: [-0.09, 0.08, 0], flat: true },
      // the push finishes through the balls of the feet
      { limb: 'fL', from: 0.8, to: 0.9, at: [0.094, 0.022, 0.148], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 0.8, to: 0.9, at: [-0.094, 0.022, 0.148], on: 'toes', y: 'floor' },
      { limb: 'hL', from: 1.12, to: 1.28, at: [0.17, 0.03, -1.3], flat: false },
      { limb: 'hR', from: 1.12, to: 1.28, at: [-0.17, 0.03, -1.3], flat: false },
      { limb: 'fL', from: 1.45, to: 1.56, at: [0.094, 0.022, -1.912], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 1.45, to: 1.56, at: [-0.094, 0.022, -1.912], on: 'toes', y: 'floor' },
      { limb: 'fL', from: 1.56, to: 2.46, at: [0.09, 0.08, -2.06], flat: true },
      { limb: 'fR', from: 1.56, to: 2.46, at: [-0.09, 0.08, -2.06], flat: true },
    ],
  },
  {
    // lying on the back: roll back onto the shoulders with the hands by the ears, kick the legs up and forward,
    // push with the hands, arch, and land on both feet in a squat; then stand
    id: 'kip-up',
    name: 'Kip-up',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 3,
    keys: [
      key(0, PALMS, sym({ hp: [4, 6, 0], kn: 4, an: -30, sh: [155, 20, -40], el: 140, pr: 60, wr: [65, 25] }), {
        pos: [0, 0.128, 0],
        rot: [0, -90, 0, 0],
        sp: [0, 0, 0],
        ch: [0, 0, 0],
        nk: [8, 0, 0],
        hold: 0.3,
        shL: [108.8, 82.8, -100.9],
        elL: 151,
        prL: 60,
        wrL: [65, 25],
        shR: [108.8, 82.8, -100.9],
        elR: 151,
        prR: 60,
        wrR: [65, 25],
      }),
      // rolling back: the hips lift, the hands come down beside the ears
      key(0.56, PALMS, {
        pos: [0, 0.284, -0.284],
        rot: [0, -130.5, 0, 0],
        sp: [16.2, 0, 0],
        ch: [13.5, 0, 0],
        nk: [25.6, 0, 0],
        shL: [113.5, 4.9, -9.7],
        shR: [113.5, 4.9, -9.7],
        elL: 137,
        elR: 137,
        prL: 68.5,
        prR: 68.5,
        wrL: [98.4, 21.9],
        wrR: [98.4, 21.9],
        hpL: [76.9, 6, 0],
        hpR: [76.9, 6, 0],
        knL: 10.8,
        knR: 10.8,
        anL: -30,
        anR: -30,
      }),
      // legs fold over the face, the hips roll up onto the shoulders, palms flat beside the ears
      key(0.72, PALMS, sym({ hp: [112, 6, 0], kn: 14, an: -30, sh: [160, 20, -40], el: 140, pr: 60, wr: [65, 25] }), {
        pos: [0, 0.351, -0.42],
        rot: [0, -150, 0, 0],
        sp: [24, 0, 0],
        ch: [20, 0, 0],
        nk: [34, 0, 0],
        shL: [126, -1.6, -5.3],
        elL: 150,
        prL: 76.1,
        wrL: [67.8, 16.1],
        shR: [126, -1.6, -5.3],
        elR: 150,
        prR: 76.1,
        wrR: [67.8, 16.1],
      }),
      // the legs whip up and forward, the hips open, the hands push the floor away
      key(0.94, PALMS, sym({ hp: [44, 6, 0], kn: 4, an: -30, sh: [150, 20, -30], el: 90, pr: 60, wr: [65, 25] }), {
        pos: [0, 0.517, -0.36],
        rot: [0, -118, 0, 0],
        sp: [-6, 0, 0],
        ch: [-8, 0, 0],
        nk: [16, 0, 0],
        shL: [133.3, -1.8, -7.6],
        elL: 120,
        prL: 77.6,
        wrL: [64.8, 17.8],
        shR: [133.3, -1.8, -7.6],
        elR: 120,
        prR: 77.6,
        wrR: [64.8, 17.8],
      }),
      // in the air: the body arches, the feet swing under the hips
      key(1.12, PALMS, sym({ hp: [40, 6, 0], kn: 70, an: 0, sh: [165, 30, 0], el: 20, pr: 20, wr: [20, 0] }), {
        pos: [0, 0.66, -0.2],
        rot: [0, -45, 0, 0],
        sp: [-14, 0, 0],
        ch: [-12, 0, 0],
        nk: [0, 0, 0],
        hpL: [38.4, 4.7, -2],
        knL: 110,
        hpR: [38.4, 4.7, -2],
        knR: 110,
      }),
      // land in a squat, chest up, arms forward
      key(1.28, PALMS, sym({ hp: [100, 8, 0], kn: 115, an: 22, sh: [150, 20, 0], el: 10, pr: 0, wr: [0, 0] }), {
        pos: [0, 0.52, -0.12],
        rot: [0, 6, 0, 0],
        sp: [8, 0, 0],
        ch: [6, 0, 0],
        nk: [-6, 0, 0],
        hpL: [87.8, 2.9, -3.2],
        knL: 120,
        hpR: [87.8, 2.9, -3.2],
        knR: 120,
      }),
      key(1.44, PALMS, sym({ hp: [96, 8, 0], kn: 118, an: 24, sh: [100, 10, 0], el: 10 }), {
        pos: [0, 0.48, -0.12],
        rot: [0, 20, 0, 0],
        sp: [10, 0, 0],
        ch: [6, 0, 0],
        nk: [-6, 0, 0],
        hpL: [107.6, 2.6, -3.5],
        knL: 125,
        hpR: [107.6, 2.6, -3.5],
        knR: 125,
      }),
      key(1.86, STAND, PALMS, { pos: [0, 0.97, 0], rot: [0, 0, 0, 0], hold: 0.4 }),
    ],
    contacts: [
      // the back rolls on the floor until the hands push the shoulders off it
      { limb: 'trunk', from: 0, to: 0.9, y: 'floor' },
      { limb: 'hL', from: 0.62, to: 0.94, at: [0.18, 0.03, -0.93], flat: false },
      { limb: 'hR', from: 0.62, to: 0.94, at: [-0.18, 0.03, -0.93], flat: false },
      { limb: 'fL', from: 1.18, to: 2.26, at: [0.1, 0.08, 0.04], flat: true },
      { limb: 'fR', from: 1.18, to: 2.26, at: [-0.1, 0.08, 0.04], flat: true },
    ],
  },
  {
    // lying → hips up onto the top of the head → press to straight arms → hold → chin tucks and the back lowers
    id: 'bridge',
    name: 'Bridge',
    view: 90,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    keys: [
      key(0, SUPINE_HANDS, { hold: 0.4 }),
      // hips lift first, shoulders still on the floor
      key(0.55, SUPINE_HANDS, sym({ hp: [22, 8, -6], kn: 95, sh: [168, 12, -8], el: 132 }), {
        pos: [0, 0.4, -0.02],
        rot: [0, -112, 0, 0],
        sp: [-6, 0, 0],
        ch: [2, 0, 0],
        nk: [8, 0, 0],
      }),
      // hands press, the top of the head rests on the floor, weight in the hands
      key(1.05, SUPINE_HANDS, sym({ hp: [8, 8, -6], kn: 88, an: 10, sh: [165, 12, -8], el: 115 }), {
        pos: [0, 0.446, -0.1],
        rot: [0, -80, 0, 0],
        sp: [-24, 0, 0],
        ch: [-22, 0, 0],
        nk: [-40, 0, 0],
      }),
      // arms press straight, head lifts off, shoulders open: the full bridge, held
      key(1.8, BRIDGE_TOP, { hold: 1.9 }),
      // chin tucks, arms bend, the upper back lowers first
      key(4.4, SUPINE_HANDS, sym({ hp: [30, 8, -6], kn: 96, sh: [166, 12, -8], el: 125 }), {
        pos: [0, 0.34, -0.02],
        rot: [0, -84, 0, 0],
        sp: [-14, 0, 0],
        ch: [4, 0, 0],
        nk: [30, 0, 0],
      }),
      key(5.1, SUPINE_HANDS),
    ],
    contacts: [
      // the back, then the top of the head, rests on the floor until the arms press the head off it; and again as
      // the back lowers
      { limb: 'trunk', from: 0, to: 1.05, y: 'floor' },
      { limb: 'trunk', from: 5.0, to: 5.1, y: 'floor' },
      { limb: 'hL', from: 0, to: 5.1, at: [0.21, 0.03, -0.62], flat: true, turn: -10 },
      { limb: 'hR', from: 0, to: 5.1, at: [-0.21, 0.03, -0.62], flat: true, turn: -10 },
      { limb: 'fL', from: 0, to: 5.1, at: [0.12, 0.08, 0.45], flat: true },
      { limb: 'fR', from: 0, to: 5.1, at: [-0.12, 0.08, 0.45], flat: true },
    ],
  },
  {
    // capoeira macaco from a low crouch: the right hand reaches back to the floor, the legs push, the left arm
    // swings over the head, the hips arc over the hand with bent legs, the left hand comes down, the feet land one
    // after the other behind the hands and the player rises into a low crouch facing the same way
    id: 'macaco',
    name: 'Macaco',
    view: 70,
    tilt: 8,
    speed: 0.5,
    still: 3,
    keys: [
      // low crouch, weight on the feet, the left forearm guards the face
      key(0, PALMS, {
        pos: [0, 0.46, 0],
        rot: [0, 22, 0, 0],
        sp: [10, 0, 0],
        ch: [8, 0, 0],
        nk: [-14, 0, 0],
        hpL: [100.2, 7.8, -3.9],
        knL: 132,
        anL: 28,
        hpR: [100.2, 7.8, -3.9],
        knR: 132,
        anR: 28,
        shL: [85, 25, 0],
        elL: 110,
        shR: [25, 30, 0],
        elR: 20,
        hold: 0.25,
      }),
      // sit low and lean back to the right: the right hand sets behind the hips, the head turns to it
      key(0.5, PALMS, {
        pos: [-0.04, 0.438, -0.06],
        rot: [0, -45, -24, -30],
        sp: [0, -8, 0],
        ch: [-4, -6, 0],
        nk: [-6, -6, -24],
        hpL: [41.7, -26.9, -10.6],
        knL: 124,
        anL: 24,
        hpR: [82.9, 35.5, 5.2],
        knR: 140,
        anR: 24,
        shL: [140, 50, 0],
        elL: 40,
        shR: [63.2, 137.1, 13.9],
        elR: 27,
        prR: 114.9,
        wrR: [66.4, -16.1],
      }),
      // the hips pop up into a one-hand arch, the free arm reaches over the head
      key(0.78, PALMS, {
        pos: [-0.1, 0.852, -0.2],
        rot: [0, -100, -16, -24],
        sp: [-24, -6, 0],
        ch: [-24, -4, 0],
        nk: [-24, -6, -16],
        hpL: [-53.4, 17.6, -17.6],
        knL: 41,
        anL: -20,
        toL: 50,
        hpR: [-46.6, -20.3, 29.4],
        knR: 65,
        anR: -20,
        toR: 50,
        shL: [150, 100, 0],
        elL: 30,
        shR: [137, 152.2, 17.8],
        elR: 27,
        prR: 102.8,
        wrR: [57, 10.4],
      }),
      // over the top: the far leg kicks over the planted arm, the other follows bent
      key(1.0, PALMS, {
        pos: [-0.1, 1.007, -0.42],
        rot: [0, -175, 0, -10],
        sp: [-20, 0, 0],
        ch: [-20, 0, 0],
        nk: [-22, -4, -8],
        hpL: [60, 12, 0],
        knL: 40,
        anL: -30,
        toL: 0,
        hpR: [20, 12, 0],
        knR: 70,
        anR: -30,
        toR: 0,
        shL: [60, 90, 0],
        elL: 90,
        shR: [133.3, 25.5, 35.4],
        elR: 15,
        prR: -24.9,
        wrR: [96.8, 30],
      }),
      // the left foot reaches down behind and lands, the right leg still high
      key(1.22, PALMS, {
        pos: [-0.08, 0.611, -0.68],
        rot: [0, -255, 0, 0],
        sp: [-6, 0, 0],
        ch: [-6, 0, 0],
        nk: [-14, 0, 0],
        hpL: [139.1, 4, -2.8],
        knL: 97,
        anL: 10,
        hpR: [127.4, 6.2, -0.5],
        knR: 144,
        anR: 0,
        shL: [60, 60, 0],
        elL: 70,
        shR: [70.3, 4.6, -1.6],
        elR: 31,
        prR: 66.7,
        wrR: [80.9, 30],
      }),
      // the right foot comes down onto the ball of the foot
      key(1.32, PALMS, {
        pos: [-0.08, 0.554, -0.753],
        rot: [0, -292.5, -2, 0],
        sp: [2.4, 0, 0],
        ch: [1.3, 0, 0],
        nk: [-11.4, 0, 0],
        shL: [69.4, 38.7, 0],
        elL: 73.5,
        shR: [51.9, 17.3, -0.8],
        elR: 30.7,
        prR: 33.3,
        wrR: [37.3, 15],
        hpL: [119.1, 3.9, -3.1],
        knL: 112.3,
        anL: 20.5,
        hpR: [124.4, 5.8, -2.5],
        knR: 123,
        anR: 40,
        toR: 40,
      }),
      // the right foot lands, the hand peels off the floor
      key(1.42, PALMS, {
        pos: [-0.08, 0.52, -0.8],
        rot: [0, -318, -4, 0],
        sp: [8, 0, 0],
        ch: [6, 0, 0],
        nk: [-10, 0, 0],
        hpL: [97.3, 3.9, -3.2],
        knL: 122,
        anL: 26,
        hpR: [100.4, 8.8, -3.2],
        knR: 124,
        anR: 24,
        shL: [80, 25, 0],
        elL: 80,
        shR: [40, 30, 0],
        elR: 30,
        prR: 0,
        wrR: [0, 0],
        toR: 0,
      }),
      // low crouch again, facing the same way, the left forearm guards the face
      key(1.8, PALMS, {
        pos: [-0.08, 0.46, -0.86],
        rot: [0, -338, 0, 0],
        sp: [10, 0, 0],
        ch: [8, 0, 0],
        nk: [-14, 0, 0],
        hpL: [90.7, 7.2, -1.5],
        knL: 134,
        anL: 28,
        hpR: [90.8, 8.7, -3.8],
        knR: 134,
        anR: 28,
        shL: [85, 25, 0],
        elL: 110,
        shR: [25, 30, 0],
        elR: 20,
        prR: 0,
        wrR: [0, 0],
        hold: 0.4,
      }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.62, at: [0.14, 0.08, 0.06], flat: true },
      { limb: 'fR', from: 0, to: 0.62, at: [-0.14, 0.08, 0.06], flat: true },
      { limb: 'fL', from: 0.62, to: 0.74, at: [0.144, 0.022, 0.208], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 0.62, to: 0.74, at: [-0.144, 0.022, 0.208], on: 'toes', y: 'floor' },
      // fingers turned back toward the body
      { limb: 'hR', from: 0.5, to: 1.22, at: [-0.3, 0.03, -0.3], flat: false },
      { limb: 'fL', from: 1.2, to: 2.2, at: [0.06, 0.08, -0.86], flat: true },
      { limb: 'fR', from: 1.3, to: 1.42, at: [-0.224, 0.022, -0.712], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 1.42, to: 2.2, at: [-0.22, 0.08, -0.86], flat: true },
    ],
  },
];

// ---------------------------------------------------------------- lying, kneeling and sitting drills

/** lying on the back, arms long by the sides with the palms down */
const SUPINE_DOWN: Pose = pose(PALMS, sym({ sc: [0, 0], sh: [-9, 8, 0], el: 4, pr: 85, hd: 0.08, kn: 0, an: -30, to: 0 }), {
  pos: [0, 0.12, 0],
  rot: [0, -92, 0, 0],
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [4, 0, 0],
});
/** reverse crunch start: knees over the hips, shins level */
const RC_TABLE: Pose = pose(SUPINE_DOWN, sym({ hp: [88, -3, 0], kn: 92, an: -20 }));
/** the hips curl off the floor, knees toward the chest, the upper back stays down */
const RC_TOP: Pose = pose(SUPINE_DOWN, sym({ hp: [126, -3, 0], kn: 108, an: -20, sh: [-13, 8, 0] }), { pos: [0, 0.12, -0.06], rot: [0, -140, 0, 0], sp: [30, 0, 0], ch: [14, 0, 0], nk: [12, 0, 0] });

/** lying long on the back, arms overhead on the floor, legs together */
const LONG_SUPINE: Pose = pose(PALMS, sym({ sc: [0, 0], sh: [184, 22, 0], el: 2, pr: 10, hd: 0.1, hp: [2, -4, 0], kn: 0, an: -36, to: 0 }), {
  pos: [0, 0.12, 0],
  rot: [0, -90, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [0, 0, 0],
});
/** the top of a V-up: balanced on the seat, legs and chest up, hands reaching the feet */
const V_TOP: Pose = pose(LONG_SUPINE, sym({ sc: [6, 14], sh: [122, 2, 0], el: 0, hp: [116, -3, 0], an: -38 }), { rot: [0, -47, 0, 0], sp: [24, 0, 0], ch: [24, 0, 0], nk: [4, 0, 0] });

/** lying face down, hands flat beside the chest, elbows bent and tucked, tops of the feet on the floor */
const PRONE_HANDS: Pose = pose(PALMS, sym({ sc: [0, 0], sh: [-6, 18, 0], el: 118, pr: 60, hd: 0, hp: [0, -4, 0], kn: 0, an: -60, to: 0 }), {
  pos: [0, 0.116, 0],
  rot: [0, 90, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [-8, 0, 0],
});
/** cobra press-up: arms straight, the arch shared by the whole spine, hips and legs on the floor, shoulders down */
const COBRA_TOP: Pose = pose(PRONE_HANDS, sym({ sh: [27, 17, 0], el: 16, pr: 85, wr: [50, 6], sc: [-4, 0], hp: [-25, -4, 0] }), { rot: [0, 63.5, 0, 0], sp: [-40, 0, 0], ch: [-36, 0, 0], nk: [-4, 0, 0] });
/** propped on the forearms: elbows under the shoulders, a low arch, hips and legs on the floor */
const SPHINX: Pose = pose(PRONE_HANDS, sym({ sh: [54, 4, -2], el: 90, pr: 86, wr: [0, 0], hp: [-9, -4, 0] }), { rot: [0, 81, 0, 0], sp: [-20, 0, 0], ch: [-22, 0, 0], nk: [-8, 0, 0] });
const PRONE_KNEE_Z = -0.48;
/** kneeling with the shins on the floor, the thighs `back` degrees behind upright, the pelvis tipped `tilt` forward */
const kneelBack = (back: number, tilt: number): Pose => {
  const r = Math.PI / 180;
  return pose(sym({ hp: [tilt + back, 0, 0], kn: 90 + back, an: -62, to: 0 }), {
    pos: [0, 0.055 + 0.43 * Math.cos(back * r) + 0.055 * Math.cos(tilt * r), PRONE_KNEE_Z - 0.43 * Math.sin(back * r) + 0.055 * Math.sin(tilt * r)],
    rot: [0, tilt, 0, 0],
    sp: [0, 0, 0],
    ch: [0, 0, 0],
    nk: [0, 0, 0],
  });
};
const LONG_ARMS: Pose = sym({ sc: [12, 4], sh: [120, 10, 0], el: 10, pr: 80, wr: [60, 0], hd: 0 });
/** resting in child's pose: seat toward the heels, chest on the thighs, arms long, forehead down */
const REST_BACK: Pose = pose(kneelBack(56, 75), sym({ sc: [16, 6], sh: [143.5, 84.7, -151.3], el: 27, pr: 74, wr: [6, -4], hd: 0 }), { sp: [24, 0, 0], ch: [16, 0, 0], nk: [18, 0, 0] });

/** sitting leaning back on the hands, knees bent, feet flat, fingers toward the feet */
const SIT_HANDS_BACK: Pose = pose(PALMS, sym({ sc: [0, 0], sh: [-38, 12, 0], el: 0, pr: 0, hp: [62, 4, 0], kn: 104, an: 6, to: 0 }), {
  pos: [0, 0.14, -0.3],
  rot: [0, -34, 0, 0],
  sp: [4, 0, 0],
  ch: [2, 0, 0],
  nk: [6, 0, 0],
});
/** bent-knee tabletop: hips up level with the shoulders and knees, shins upright, chest pressed up */
const TABLETOP: Pose = pose(PALMS, sym({ sh: [-84, 12, 0], el: 0, pr: 0, sc: [0, -8], hp: [8, 4, 0], kn: 88, an: 2, to: 0 }), {
  pos: [0, 0.5, -0.05],
  rot: [0, -82, 0, 0],
  sp: [-4, 0, 0],
  ch: [-4, 0, 0],
  nk: [4, 0, 0],
});

/** tall kneeling: knees under the hips, toes tucked under, arms by the sides */
export const TALL_KNEEL: Pose = pose(PALMS, sym({ sc: [0, 0], sh: [6, 10, 0], el: 8, hd: 0.3, hp: [0, 4, 0], kn: 90, an: 20, to: 70 }), {
  pos: [0, 0.54, 0],
  rot: [0, 0, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [0, 0, 0],
});
/** kneeling lean-back: hips pushed forward, the arch spread along the spine, hands on the heels */
const KNEEL_LEAN: Pose = pose(TALL_KNEEL, sym({ sh: [-72, 18, 0], el: 0, hd: 0.5, hp: [-32, 4, 0], kn: 82 }), {
  pos: [0, 0.535, 0.07],
  rot: [0, -18, 0, 0],
  sp: [-30, 0, 0],
  ch: [-34, 0, 0],
  nk: [-22, 0, 0],
});

/** forearm side plank on the left side, hips lifted, right hand on the hip (the values of core's side plank) */
export const SIDE_PLANK_L: Pose = {
  pos: [-0.495, 0.363, -0.039],
  rot: [0, 0, 71.7, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [0, 0, 0],
  scL: [0, 6],
  scR: [0, 0],
  shL: [71.6, 90, 0],
  shR: [-38.8, -57.6, 58.9],
  elL: 90,
  elR: 90.2,
  prL: -10,
  prR: 40,
  wrL: [0, 0],
  wrR: [10, 0],
  hdL: 0.55,
  hdR: 0.3,
  hpL: [4, -90, 0],
  hpR: [4, -90, 0],
  knL: 0,
  knR: 0,
  anL: -10,
  anR: -10,
  toL: 0,
  toR: 0,
};
/** the top leg lifts straight up to the side, toes forward */
const SIDE_PLANK_LIFT: Pose = pose(SIDE_PLANK_L, { hpR: [-38, -90, 0], anR: -30, rot: [0, 0, 70.5, 0] });

const DRILLS: Motion[] = [
  {
    // lying, knees over the hips: the abs curl the hips off the floor toward the chest, then lower them slowly
    id: 'reverse-crunch',
    name: 'Reverse crunch',
    view: 84,
    tilt: 12,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, RC_TABLE, { hold: 0.3 }), key(1.0, RC_TOP, { hold: 0.25 }), key(2.8, RC_TABLE)],
    contacts: [
      { limb: 'trunk', from: 0, to: 2.8, y: 'floor' },
      // palms pressed into the floor
      { limb: ['hL', 'hR'], from: 0, to: 2.8, y: 'floor' },
    ],
  },
  {
    // lying long: legs and chest fold up together into a V, hands to the shins, then lower slowly to lying
    id: 'v-up',
    name: 'V-up',
    view: 84,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, LONG_SUPINE, { hold: 0.3 }), key(0.75, V_TOP, { hold: 0.15 }), key(2.0, LONG_SUPINE)],
    contacts: [{ limb: 'trunk', from: 0, to: 2.0, y: 'floor' }],
  },
  {
    // lying face down: first propped on the forearms, elbows under the shoulders, hold, lower; then the arms press the chest
    // up to straight arms, the hips stay down, hold; then the hips sit back to the heels for a rest in child's pose
    id: 'cobra-press-up',
    name: 'Prone press-up arch',
    view: 70,
    tilt: 12,
    loop: 'fade',
    speed: 0.7,
    still: 5,
    keys: [
      key(0, PRONE_HANDS, { hold: 0.3 }),
      // the chest lifts and the forearms slide in under it
      key(0.75, SPHINX, sym({ sh: [30, 60, 0], el: 120, pr: 70, wr: [20, 0] }), { rot: [0, 86, 0, 0], sp: [-9, 0, 0], ch: [-12, 0, 0] }),
      key(1.25, SPHINX, { hold: 1.5 }),
      // lower the chest, the hands come back beside it
      key(3.3, SPHINX, sym({ sh: [30, 60, 0], el: 120, pr: 70, wr: [20, 0] }), { rot: [0, 87, 0, 0], sp: [-6, 0, 0], ch: [-8, 0, 0] }),
      key(3.75, PRONE_HANDS, { hold: 0.15 }),
      key(5.1, COBRA_TOP, { hold: 1.6 }),
      // the hips lift off and travel back over the knees
      key(7.2, kneelBack(-50, 84), LONG_ARMS, sym({ sh: [38, 12, 0], el: 40 }), { sp: [-14, 0, 0], ch: [-12, 0, 0] }),
      key(7.6, kneelBack(-16, 95), LONG_ARMS, sym({ sh: [100, 18, -10], el: 14 })),
      // one hand steps in, then the other
      key(7.85, kneelBack(-12, 96), LONG_ARMS, sym({ sh: [104, 18, -10], el: 14 }), { shL: [92, 14, 0], elL: 40, wrL: [40, 0] }),
      key(8.1, kneelBack(-8, 96), LONG_ARMS, { shL: [82, 17, -8], elL: 40, shR: [108, 18, -10], elR: 8 }),
      key(8.35, kneelBack(-3, 94), LONG_ARMS, { shL: [90, 17, -8], elL: 36, shR: [96, 14, 0], elR: 40, wrR: [40, 0] }),
      key(8.6, kneelBack(4, 90), LONG_ARMS, sym({ sh: [97, 21, -17], el: 40 }), { sp: [4, 0, 0], ch: [2, 0, 0] }),
      key(9.5, REST_BACK, { hold: 1.3 }),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 6.75, y: 'floor' },
      { limb: ['kL', 'kR'], from: 7.2, to: 10.8, y: 'floor' },
      { limb: ['fL', 'fR'], from: 7.6, to: 10.8 },
      // hands beside the chest, forward for the forearm prop, back beside the chest for the press-up, then a step in each
      { limb: 'hL', from: 0, to: 10.8, flat: true, moves: [[0.3, [0.22, 0.03, 0.47]], [0.75, [0.25, 0.07, 0.58]], [1.15, [0.2, 0.03, 0.67]], [2.75, [0.2, 0.03, 0.67]], [3.25, [0.25, 0.07, 0.57]], [3.7, [0.22, 0.03, 0.47]], [7.6, [0.22, 0.03, 0.47]], [7.85, [0.22, 0.1, 0.34]], [8.1, [0.21, 0.03, 0.21]]] },
      { limb: 'hR', from: 0, to: 10.8, flat: true, moves: [[0.3, [-0.22, 0.03, 0.47]], [0.75, [-0.25, 0.07, 0.58]], [1.15, [-0.2, 0.03, 0.67]], [2.75, [-0.2, 0.03, 0.67]], [3.25, [-0.25, 0.07, 0.57]], [3.7, [-0.22, 0.03, 0.47]], [8.1, [-0.22, 0.03, 0.47]], [8.35, [-0.22, 0.1, 0.34]], [8.6, [-0.21, 0.03, 0.21]]] },
      { limb: 'eL', from: 1.2, to: 2.7, at: [0.2, 0.04, 0.42] },
      { limb: 'eR', from: 1.2, to: 2.7, at: [-0.2, 0.04, 0.42] },
    ],
  },
  {
    // sitting, hands behind with the fingers toward the feet: the hips push up until the body is flat like a table
    id: 'tabletop-hold',
    name: 'Tabletop hold',
    view: 80,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, SIT_HANDS_BACK, { hold: 0.4 }), key(1.3, TABLETOP, { hold: 2.8 }), key(5.0, SIT_HANDS_BACK)],
    contacts: [
      { limb: 'trunk', from: 0, to: 0.4, y: 'floor' },
      { limb: 'trunk', from: 4.9, to: 5.0, y: 'floor' },
      { limb: 'hL', from: 0, to: 5.0, at: [0.2, 0.03, -0.62], y: 'floor' },
      { limb: 'hR', from: 0, to: 5.0, at: [-0.2, 0.03, -0.62], y: 'floor' },
      { limb: 'fL', from: 0, to: 5.0, at: [0.12, 0.08, 0.4], y: 'floor' },
      { limb: 'fR', from: 0, to: 5.0, at: [-0.12, 0.08, 0.4], y: 'floor' },
    ],
  },
  {
    // tall kneeling: the hips push forward, the back arches and the hands reach back onto the heels, hold, come up
    id: 'kneeling-lean-back',
    name: 'Kneeling lean-back',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, TALL_KNEEL, { hold: 0.4 }), key(1.5, KNEEL_LEAN, { hold: 2.6 }), key(5.4, TALL_KNEEL)],
    contacts: [
      { limb: ['kL', 'kR'], from: 0, to: 5.4, y: 'floor' },
      { limb: ['fL', 'fR'], from: 0, to: 5.4, y: 'floor', on: 'toes' },
      // the hands find the heels
      { limb: 'hL', from: 1.45, to: 4.1, at: [0.12, 0.25, -0.37] },
      { limb: 'hR', from: 1.45, to: 4.1, at: [-0.12, 0.25, -0.37] },
    ],
  },
  {
    // forearm side plank: the top leg lifts straight up and lowers under control, twice
    id: 'side-plank-leg-lift',
    name: 'Side plank with top-leg lift',
    view: 12,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, SIDE_PLANK_L, { hold: 0.4 }),
      key(1.0, SIDE_PLANK_LIFT, { hold: 0.3 }),
      key(2.1, SIDE_PLANK_L, { hold: 0.2 }),
      key(2.9, SIDE_PLANK_LIFT, { hold: 0.3 }),
      key(4.0, SIDE_PLANK_L),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 4.0, at: [-0.0085, 0.0703, 0.2536] },
      { limb: 'fL', from: 0, to: 4.0, at: [-1.3371, 0.05, -0.0394] },
    ],
  },
];
GROUND.push(...DRILLS);

// ---------------------------------------------------------------- downhill rolls on an incline mat

/** the incline mat: 35 cm high at z −0.2, sloping down to the floor at z 1.4 */
const SLOPE = { kind: 'wedge' as const, z: 0.6, w: 1.1, d: 1.6, h: 0.35 };
const SLOPE_DEG = (Math.atan2(SLOPE.h, SLOPE.d) * 180) / Math.PI;
const slopeTop = (z: number) => SLOPE.h * (1 - Math.min(Math.max((z - (SLOPE.z - SLOPE.d / 2)) / SLOPE.d, 0), 1));

/** a key turned half around (heading + 180): a roll that travelled −z now travels +z */
function turned(k: Key): Key {
  const out: Key = { ...k };
  if (k.pos) out.pos = [-k.pos[0], k.pos[1], -k.pos[2]];
  if (k.rot) out.rot = [k.rot[0] + 180, k.rot[1], k.rot[2], k.rot[3]];
  return out;
}

/**
 * a key rigidly laid onto the slope: the whole body pitched down the slope about the point z0 of the old mat top
 * (MAT high), which moves onto the slope. The heading must be 0 or 180 (the pitch adds to, or takes from, the salto).
 */
function onSlope(k: Key, z0: number): Key {
  if (!k.pos || !k.rot) return k;
  const a = (SLOPE_DEG * Math.PI) / 180;
  const dy = k.pos[1] - MAT;
  const dz = k.pos[2] - z0;
  const back = Math.abs((((k.rot[0] % 360) + 360) % 360) - 180) < 1;
  return {
    ...k,
    pos: [k.pos[0], slopeTop(z0) + dy * Math.cos(a) - dz * Math.sin(a), z0 + dy * Math.sin(a) + dz * Math.cos(a)],
    rot: [k.rot[0], k.rot[1] + (back ? -SLOPE_DEG : SLOPE_DEG), k.rot[2], k.rot[3]],
  };
}

/** a key moved by (dy, dz), upright */
function shifted(k: Key, dy: number, dz = 0): Key {
  return k.pos ? { ...k, pos: [k.pos[0], k.pos[1] + dy, k.pos[2] + dz] } : k;
}

const byId = (id: string) => GROUND.find((m) => m.id === id)!;
const FWD_ROLL = byId('forward-roll').keys;
const BACK_ROLL = byId('backward-roll').keys.map(turned);

const ROLLS: Motion[] = [
  {
    // a forward roll down an incline mat: the slope gives the roll its speed, so the tuck and the round back are all
    // there is to think about; it ends sitting at the low end of the slope
    id: 'downhill-forward-roll',
    name: 'Downhill forward roll',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 3,
    props: [SLOPE],
    keys: [
      // squat upright at the top of the slope
      shifted(FWD_ROLL[0], slopeTop(0) - MAT),
      ...FWD_ROLL.slice(1, 9).map((k) => onSlope(k, 0.3)),
      // the speed runs out: down to sitting at the low end, feet on the floor in front, chest up
      key(1.92, sym({ hp: [118, 5, -4], kn: 104, an: -30, sh: [84, 8, 0], el: 16 }), { pos: [0, 0.2, 1.17], rot: [0, 344, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], nk: [10, 0, 0] }),
      key(2.3, sym({ hp: [125, 4.5, -3], kn: 105, an: -30, sh: [62, 8, 0], el: 14 }), { pos: [0, 0.17, 1.18], rot: [0, 350, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], nk: [-2, 0, 0], hold: 0.7 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.5, y: 'surface', flat: true },
      { limb: ['fL', 'fR'], from: 0.5, to: 0.84, y: 'surface', on: 'toes' },
      { limb: 'hL', from: 0.45, to: 1.14, at: [0.19, 0, 0.3], y: 'surface', flat: false },
      { limb: 'hR', from: 0.45, to: 1.14, at: [-0.19, 0, 0.3], y: 'surface', flat: false },
      // the rounded back rolls down the slope: heights that keep the part of the back nearest the slope on it
      {
        limb: 'trunk',
        from: 1.2,
        to: 1.8,
        moves: [[1.2, [0, 0.197, 0.5]], [1.26, [0, 0.19, 0.54]], [1.32, [0, 0.175, 0.588]], [1.38, [0, 0.16, 0.683]], [1.44, [0, 0.132, 0.732]], [1.5, [0, 0.071, 1.121]], [1.56, [0, 0.069, 1.114]], [1.62, [0, 0.067, 1.125]], [1.68, [0, 0.067, 1.127]], [1.74, [0, 0.066, 1.127]], [1.8, [0, 0.064, 1.136]]],
      },
      { limb: 'trunk', from: 1.86, to: 3.0, y: 'surface' },
      { limb: 'fL', from: 1.88, to: 3.0, at: [0.14, 0, 1.7], y: 'surface', flat: true },
      { limb: 'fR', from: 1.88, to: 3.0, at: [-0.14, 0, 1.7], y: 'surface', flat: true },
    ],
  },
  {
    // a backward roll down an incline mat, starting at the high end facing up the slope
    id: 'downhill-back-roll',
    name: 'Downhill back roll',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 4,
    props: [SLOPE],
    keys: [
      shifted(BACK_ROLL[0], slopeTop(0) - MAT),
      ...BACK_ROLL.slice(1, 8).map((k) => onSlope(k, 0.3)),
      ...BACK_ROLL.slice(8).map((k) => shifted(k, -MAT)),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.58, y: 'surface', flat: true },
      // seat, then the rounded back, roll down the slope until the push lifts the head clear
      {
        limb: 'trunk',
        from: 0.55,
        to: 1.12,
        moves: [[0.5, [0, 0.254, 0.266]], [0.56, [0, 0.24, 0.319]], [0.62, [0, 0.235, 0.358]], [0.68, [0, 0.23, 0.369]], [0.74, [0, 0.225, 0.403]], [0.8, [0, 0.219, 0.436]], [0.86, [0, 0.217, 0.46]], [0.92, [0, 0.13, 0.829]], [0.98, [0, 0.102, 0.916]], [1.04, [0, 0.091, 0.997]], [1.1, [0, 0.025, 1.316]], [1.16, [0, 0.038, 1.266]]],
      },
      { limb: 'hL', from: 0.98, to: 1.44, at: [-0.2, 0, 1.205], y: 'surface', flat: false },
      { limb: 'hR', from: 0.98, to: 1.44, at: [0.2, 0, 1.205], y: 'surface', flat: false },
      { limb: ['fL', 'fR'], from: 1.38, to: 1.56, y: 'surface', on: 'toes' },
      { limb: ['fL', 'fR'], from: 1.55, to: 2.75, y: 'surface', flat: true },
    ],
  },
];
GROUND.push(...ROLLS);

// ---------------------------------------------------------------- rolls over one shoulder

/** a key with the body tipped onto its right side: roll (head to the left) and twist (right side back) added, the head turned left */
export function overRight(k: Key, roll: number, twist: number, head: number): Key {
  const out: Key = { ...k };
  if (k.rot) out.rot = [k.rot[0], k.rot[1], k.rot[2] + roll, k.rot[3] + twist];
  const nk = k.nk ?? [0, 0, 0];
  out.nk = [nk[0], nk[1] + head * 0.4, nk[2] + head];
  return out;
}

/** how far each key of the forward roll tips over the right shoulder: [roll, twist, head turn] */
const SHOULDER_TIP: [number, number, number][] = [
  [0, 0, 0],
  [0, 0, 10],
  [4, -6, 30],
  [10, -14, 40],
  [16, -22, 40],
  [16, -26, 40],
  [12, -18, 34],
  [6, 0, 24],
  [0, 14, 12],
  [0, 8, 0],
  [0, 0, 0],
  [0, 0, 0],
];

/** the backward roll tipped the same way, key by key */
const BACK_SHOULDER_TIP: [number, number, number][] = [
  [0, 0, 0],
  [0, -6, 20],
  [6, -16, 40],
  [18, -28, 60],
  [28, -30, 70],
  [24, -24, 60],
  [10, -14, 30],
  [4, -6, 16],
  [0, 0, 0],
  [0, 0, 0],
];

const SHOULDER_ROLLS: Motion[] = [
  {
    // forward roll for harder ground: hands down, the head turns away, and the roll runs diagonally from the right
    // shoulder across the back to the left hip, so the spine never takes the floor
    id: 'shoulder-roll',
    name: 'Shoulder roll',
    view: 30,
    tilt: 18,
    speed: 0.5,
    still: 3,
    props: [{ kind: 'mat', z: 0.55, w: 1.3, d: 2.4, h: MAT }],
    keys: FWD_ROLL.map((k, i) => overRight(k, ...SHOULDER_TIP[i])),
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.5, y: ON.foot, flat: true },
      { limb: ['fL', 'fR'], from: 0.5, to: 0.84, y: ON.ball, on: 'toes' },
      { limb: 'hL', from: 0.45, to: 1.14, at: [0.19, ON.hand, 0.3], flat: false },
      // the right hand lies flat so the arm can turn under as the right shoulder comes down
      { limb: 'hR', from: 0.45, to: 1.14, at: [-0.19, ON.hand, 0.3], flat: true },
      // the right shoulder blade, then the back on a diagonal, then the left hip roll along the mat
      { limb: 'trunk', from: 1.2, to: 1.76, y: 'surface' },
      { limb: ['fL', 'fR'], from: 1.84, to: 3.2, y: ON.foot, flat: true },
    ],
  },
  {
    // backward roll over the right shoulder instead of the head: the head turns left, the right hand pushes beside
    // the shoulder as the hips come over, and the roll comes down onto the feet
    id: 'back-shoulder-roll',
    name: 'Back shoulder roll',
    view: 60,
    tilt: 10,
    speed: 0.5,
    still: 4,
    props: [{ kind: 'mat', z: -0.75, w: 1.3, d: 2.6, h: MAT }],
    keys: byId('backward-roll').keys.map((k, i) => overRight(k, ...BACK_SHOULDER_TIP[i])),
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.58, y: ON.foot, flat: true },
      { limb: 'trunk', from: 0.55, to: 1.0, y: 'surface' },
      { limb: 'hL', from: 0.98, to: 1.44, y: ON.hand, flat: false },
      { limb: 'hR', from: 0.98, to: 1.44, y: ON.hand, flat: false },
      { limb: ['fL', 'fR'], from: 1.38, to: 1.56, y: ON.ball, on: 'toes' },
      { limb: ['fL', 'fR'], from: 1.55, to: 2.75, y: ON.foot, flat: true },
    ],
  },
];
GROUND.push(...SHOULDER_ROLLS);

// ---------------------------------------------------------------- safe falling

const ROCK = byId('rock-to-stand').keys;
/** a smaller rock for the fall: the rounded back between the hips and the shoulder blades on the mat, the arms free to slap */
const FALL_BACK: Pose = pose(sym({ hp: [130, 6, -4], kn: 148, an: -20 }), { pos: [0, 0.185, -0.563], rot: [0, -112, 0, 0], sp: [26, 0, 0], ch: [22, 0, 0], nk: [34, 0, 0] });
/** squat feet on the mat, the same place at the start and the end so the loop closes */
const SQUAT_FEET: [number, number, number][] = [
  [0.158, ON.foot, -0.039],
  [-0.158, ON.foot, -0.039],
];

const FALLS: Motion[] = [
  {
    // from a squat, sit down close to the heels and roll back onto the rounded upper back, chin tucked; the arms
    // slap the mat at an angle to the body as the back lands, spreading the landing; rock back up to the squat
    id: 'back-sit-fall',
    name: 'Backward sit-fall',
    view: 70,
    tilt: 10,
    loop: 'cycle',
    speed: 0.5,
    still: 3,
    props: [{ kind: 'mat', z: -0.3, w: 1.6, d: 1.8, h: MAT }],
    keys: [
      key(0, ROLL_SQUAT, { hold: 0.3 }),
      key(0.55, ROCK[1]),
      key(0.8, ROCK[2], sym({ sh: [42, 62, 0], el: 14, pr: 60 })),
      // back down, arms out at an angle, palms slapping the mat
      key(1.0, FALL_BACK, sym({ sh: [46, 84, 0], el: 4, pr: 85, hd: 0 }), { hold: 0.12 }),
      key(1.44, ROCK[4]),
      key(1.66, ROCK[5]),
      key(2.1, ROLL_SQUAT),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.58, at: SQUAT_FEET[0], flat: true },
      { limb: 'fR', from: 0, to: 0.58, at: SQUAT_FEET[1], flat: true },
      { limb: 'trunk', from: 0.55, to: 1.56, y: 'surface' },
      { limb: ['hL', 'hR'], from: 0.92, to: 1.2, y: 'surface' },
      { limb: 'fL', from: 1.66, to: 2.1, at: SQUAT_FEET[0], flat: true },
      { limb: 'fR', from: 1.66, to: 2.1, at: SQUAT_FEET[1], flat: true },
    ],
  },
  {
    // from tall kneeling, fall forward as one piece, catch the floor with arms that are already soft and keep bending,
    // turn the head to one side and lower the chest to the mat under control
    id: 'forward-fall-catch',
    name: 'Forward fall catch',
    view: 75,
    tilt: 10,
    loop: 'fade',
    speed: 0.5,
    still: 2,
    props: [{ kind: 'mat', z: 0.45, w: 1.3, d: 1.8, h: MAT }],
    keys: [
      key(0, TALL_KNEEL, sym({ sh: [24, 10, 10], el: 24 }), { pos: [0, 0.54 + MAT, 0], hold: 0.3 }),
      // tipping forward from the knees, body straight, arms reaching ahead
      key(0.55, TALL_KNEEL, sym({ sh: [72, 10, 16], el: 12, hp: [4, 4, 0], kn: 60 }), { pos: [0, 0.475 + MAT, 0.243], rot: [0, 30, 0, 0], nk: [-4, 0, 10] }),
      // the hands meet the mat ahead of the shoulders, elbows already soft
      key(0.85, TALL_KNEEL, sym({ sh: [86, 10, 20], el: 18, hp: [12, 4, 0], kn: 42 }), { pos: [0, 0.3 + MAT, 0.42], rot: [0, 60, 0, 0], nk: [-6, 0, 30] }),
      // the arms keep giving, the head turns aside
      key(1.35, TALL_KNEEL, sym({ sh: [30, 14, 10], el: 75, pr: 30, hp: [6, 4, 0], kn: 18 }), { pos: [0, 0.17 + MAT, 0.47], rot: [0, 78, 0, 0], nk: [-8, 0, 55] }),
      // chest down on the mat, cheek turned to the side, hands beside the shoulders
      key(1.8, TALL_KNEEL, sym({ sh: [-6, 18, 0], el: 118, pr: 60, hp: [0, 4, 0], kn: 2 }), { pos: [0, 0.12 + MAT, 0.475], rot: [0, 89, 0, 0], nk: [-6, 0, 70], hold: 0.8 }),
    ],
    contacts: [
      { limb: ['kL', 'kR'], from: 0, to: 2.6, y: 'surface' },
      { limb: ['fL', 'fR'], from: 0, to: 2.6, y: 'surface', on: 'toes' },
      { limb: 'hL', from: 0.85, to: 2.6, at: [0.24, ON.hand, 1.0], flat: true, turn: 8 },
      { limb: 'hR', from: 0.85, to: 2.6, at: [-0.24, ON.hand, 1.0], flat: true, turn: 8 },
      { limb: 'trunk', from: 1.7, to: 2.6, y: 'surface' },
    ],
  },
  {
    // side breakfall from a squat: the right leg sweeps across in front, the seat sits down close to the left heel,
    // and the body rolls onto the right side of the back in one curve while the right arm slaps the mat at an angle
    // to the body; chin tucked, the left arm guards the face, the left foot stays planted
    id: 'side-fall',
    name: 'Side fall',
    view: -60,
    tilt: 14,
    loop: 'fade',
    speed: 0.5,
    still: 3,
    props: [{ kind: 'mat', x: -0.2, z: -0.3, w: 1.6, d: 1.8, h: MAT }],
    keys: [
      key(0, ROLL_SQUAT, { hold: 0.3 }),
      // the right leg starts across, the weight sinks onto the left foot
      key(0.5, ROLL_SQUAT, {
        pos: [0.02, 0.4 + MAT, -0.14],
        rot: [0, 18, 0, -12],
        hpR: [90, -20, 0],
        knR: 10,
        anR: -20,
        shL: [70, -10, 0],
        elL: 70,
        shR: [50, 30, 0],
        elR: 20,
        nk: [10, 0, 10],
      }),
      // the seat sits down beside the left heel, the right arm swings down to the side
      key(0.8, PALMS, {
        pos: [-0.04, 0.2 + MAT, -0.3],
        rot: [0, -30, 0, -24],
        sp: [20, 0, 0],
        ch: [18, 0, 0],
        nk: [30, 0, 22],
        hpL: [104, 10, -4],
        knL: 132,
        anL: 18,
        hpR: [78, -12, 0],
        knR: 12,
        anR: -20,
        shL: [70, -30, 0],
        elL: 118,
        prL: 40,
        shR: [96, 70, 0],
        elR: 12,
        prR: 70,
      }),
      // rolled onto the right side of the back: the right arm slaps the mat at an angle, the left arm guards the face
      key(1.08, PALMS, {
        pos: [-0.06, 0.13 + MAT, -0.42],
        rot: [0, -106, 0, -34],
        sp: [14, 0, 0],
        ch: [12, 0, 0],
        nk: [32, 0, 26],
        hpL: [72, 10, -4],
        knL: 112,
        anL: 10,
        hpR: [34, -6, 0],
        knR: 6,
        anR: -30,
        shL: [64, -30, 0],
        elL: 124,
        prL: 40,
        shR: [62, 60, 0],
        elR: 6,
        prR: 85,
        hold: 1.0,
      }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 2.6, at: SQUAT_FEET[0], flat: true },
      { limb: 'fR', from: 0, to: 0.3, at: SQUAT_FEET[1], flat: true },
      // the right heel slides forward across in front of the left foot
      { limb: 'fR', from: 0.32, to: 0.62, y: 'surface', on: 'heel', moves: [[0.32, [-0.158, 0, 0.0]], [0.58, [0.05, 0, 0.58]]] },
      { limb: 'trunk', from: 0.78, to: 2.6, y: 'surface' },
      { limb: 'hR', from: 1.0, to: 2.6, y: 'surface' },
    ],
  },
  {
    // standing side-on to a wall about an arm's length away: drop into it along a curve, hand first, then the
    // forearm, then the back of the shoulder, the elbow giving the whole time; push back up to standing
    id: 'wall-side-fall',
    name: 'Side fall against a wall',
    view: 10,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 3,
    props: [{ kind: 'wall', x: -0.75 }],
    keys: [
      key(0, STAND, PALMS, { pos: [0, 0.97, 0], hold: 0.4 }),
      // the near arm rises toward the wall
      key(0.6, STAND, PALMS, { pos: [-0.02, 0.97, 0], rot: [0, 0, -3, 0], shR: [70, 80, 0], elR: 66, prR: 0, wrR: [70, 0], nk: [0, 6, 0] }),
      // the hand meets the wall, the body tips toward it
      key(1.0, STAND, PALMS, { pos: [-0.14, 0.96, 0], rot: [0, 0, -9, 0], shR: [70, 80, 0], elR: 70, prR: 0, wrR: [85, 0], nk: [4, 10, 0] }),
      // forearm and the back of the shoulder against the wall, the elbow bent, chin tucked
      key(1.55, STAND, PALMS, {
        pos: [-0.33, 0.893, 0],
        rot: [0, 0, -24, 14],
        ch: [4, 0, 8],
        shR: [92, 14, 0],
        elR: 104,
        prR: 60,
        wrR: [10, 0],
        hpL: [0, 4, 0],
        shL: [20, 40, 0],
        elL: 60,
        nk: [12, 16, 0],
        hold: 0.8,
      }),
      // push off the wall back to standing
      key(2.9, STAND, PALMS, { ch: [0, 0, 0], pos: [-0.1, 0.965, 0], rot: [0, 0, -6, 0], shR: [66, 80, 0], elR: 76, prR: 0, wrR: [70, 0], nk: [2, 6, 0] }),
      key(3.6, STAND, PALMS, { pos: [0, 0.97, 0] }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 3.6, at: [0.1, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 3.6, at: [-0.12, 0.08, 0], flat: true },
      // the palm meets the wall, then the hand rolls onto its outer edge as the forearm comes down on the wall
      { limb: 'hR', from: 0.95, to: 1.25, at: [-0.72, 1.48, 0.3], flat: true, face: [1, 0, 0] },
      { limb: 'hR', from: 1.25, to: 2.75, at: [-0.7, 1.48, 0.3], flat: false },
      { limb: 'eR', from: 1.26, to: 2.4, moves: [[1.24, [-0.71, 1.222, 0.265]], [1.5, [-0.71, 1.235, 0.37]]] },
    ],
  },
  {
    // standing side-on to a pole, elbow tucked at the side and bent to a right angle: the forearm turns out against
    // the band and back in slowly, the elbow never leaving the ribs
    id: 'band-external-rotation',
    name: 'Band external rotation',
    view: 20,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [
      { kind: 'pole', x: 0.75, z: 0.27 },
      { kind: 'band', from: [0.73, 1.15, 0.27], to: 'hR' },
    ],
    keys: [
      key(0, STAND, PALMS, { pos: [0, 0.97, 0], shR: [4, 4, 18], elR: 90, prR: 0, hdR: 1, hold: 0.3 }),
      key(1.2, STAND, PALMS, { pos: [0, 0.97, 0], shR: [4, 4, -62], elR: 90, prR: 0, hdR: 1, hold: 0.4 }),
      key(3.0, STAND, PALMS, { pos: [0, 0.97, 0], shR: [4, 4, 18], elR: 90, prR: 0, hdR: 1 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 3.0, at: [0.12, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 3.0, at: [-0.12, 0.08, 0], flat: true },
    ],
  },
];
GROUND.push(...FALLS);

// ---------------------------------------------------------------- bridge progressions

const BRIDGE = byId('bridge').keys;

const BRIDGES: Motion[] = [
  {
    // lying, feet planted and palms beside the ears: the hips lift and the body rolls onto the top of the head,
    // most of the weight in the hands; hold, then the chin tucks and the back lowers
    id: 'head-bridge',
    name: 'Head-supported bridge',
    view: 90,
    tilt: 10,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    keys: [
      key(0, BRIDGE[0]),
      key(0.55, BRIDGE[1]),
      key(1.1, BRIDGE[2], { hold: 2.2 }),
      // chin tucks, the head rolls off, the back lowers from the top down
      key(4.1, BRIDGE[1]),
      key(4.8, BRIDGE[0]),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 1.0, y: 'floor' },
      // the top of the head carries part of the weight
      { limb: 'head', from: 1.1, to: 3.9, y: 'floor' },
      { limb: 'trunk', from: 3.95, to: 4.8, y: 'floor' },
      { limb: 'hL', from: 0, to: 4.8, at: [0.21, 0.03, -0.62], flat: true, turn: -10 },
      { limb: 'hR', from: 0, to: 4.8, at: [-0.21, 0.03, -0.62], flat: true, turn: -10 },
      { limb: 'fL', from: 0, to: 4.8, at: [0.12, 0.08, 0.45], flat: true },
      { limb: 'fR', from: 0, to: 4.8, at: [-0.12, 0.08, 0.45], flat: true },
    ],
  },
  {
    // in a high bridge with the shoulders pushed out over the hands: one straight leg lifts toward the ceiling and
    // holds without the hips sinking, comes down, then the other
    id: 'one-leg-bridge',
    name: 'One-leg bridge',
    view: 90,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    keys: [
      key(0, HIGH_BRIDGE, { hold: 0.5 }),
      key(0.9, HIGH_BRIDGE, footOff('L')),
      key(1.35, HIGH_BRIDGE, legUp('L'), { hold: 1.2 }),
      key(3.0, HIGH_BRIDGE, footOff('L')),
      key(3.4, HIGH_BRIDGE, { hold: 0.4 }),
      key(4.3, HIGH_BRIDGE, footOff('R')),
      key(4.75, HIGH_BRIDGE, legUp('R'), { hold: 1.2 }),
      key(6.4, HIGH_BRIDGE, footOff('R')),
      key(6.8, HIGH_BRIDGE),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 6.8, at: [0.2, 0.03, BK_H], flat: true, turn: -10 },
      { limb: 'hR', from: 0, to: 6.8, at: [-0.2, 0.03, BK_H], flat: true, turn: -10 },
      { limb: 'fL', from: 0, to: 0.76, at: [0.1, 0.08, 0], flat: true },
      { limb: 'fL', from: 3.2, to: 6.8, at: [0.1, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 4.16, at: [-0.1, 0.08, 0], flat: true },
      { limb: 'fR', from: 6.6, to: 6.8, at: [-0.1, 0.08, 0], flat: true },
    ],
  },
];
GROUND.push(...BRIDGES);

// ---------------------------------------------------------------- power drills

/** kneeling on the shins with the tops of the feet on the floor */
const SHIN_KNEEL: Pose = pose(TALL_KNEEL, sym({ an: -62, to: 0 }));

/** the bottom of a lunge, left foot forward: front shin upright, rear knee just above the floor on the ball of the foot */
const LUNGE_LOW_L: Pose = {
  pos: [0, 0.581, -0.015],
  rot: [0, 4, 0, 0],
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [0, 0, 0],
  ...sym({ sc: [0, 0], sh: [10, 14, 0], el: 14, pr: 0, wr: [0, 0], hd: 0.2 }),
  hpL: [89.4, 0, 0],
  hpR: [-11.2, 180, 0],
  knL: 92.3,
  knR: 100.7,
  anL: 6.9,
  anR: -24.5,
  toL: 0,
  toR: 85,
  evL: 0,
  evR: 0,
};
/** arms swinging up for the drive */
const LUNGE_DRIVE: Pose = sym({ sh: [50, 14, 0], el: 14 });

/** sitting leaned back, knees bent and feet flat */
const SEAT_BACK: Pose = pose(PALMS, sym({ sc: [0, 0], hp: [80, 6, 0], kn: 110, an: 10, to: 0 }), {
  pos: [0, 0.14, 0],
  rot: [0, -40, 0, 0],
  sp: [10, 0, 0],
  ch: [6, 0, 0],
  nk: [10, 0, 0],
});
/** both hands on the sides of a ball held against the chest */
const BALL_AT_CHEST: Pose = sym({ sh: [33.4, 20, 22.7], el: 72.7, pr: 30, wr: [20, 0], hd: 0.3 });

const POWER: Motion[] = [
  {
    // kneeling on the shins: sit back toward the heels with the arms back, then swing the arms up, snap the hips
    // forward and pull the knees up fast to land on the feet in a squat; the legs drive the lift
    id: 'kneeling-leg-kip',
    name: 'Kneeling leg kip',
    view: 80,
    tilt: 6,
    loop: 'fade',
    speed: 0.5,
    still: 1,
    props: [{ kind: 'mat', z: 0, w: 1.3, d: 1.6, h: MAT }],
    keys: [
      key(0, SHIN_KNEEL, { pos: [0, 0.54 + MAT, 0], hold: 0.15 }),
      key(0.3, SHIN_KNEEL, sym({ sh: [-26, 10, 0], el: 10, hp: [47, 4, 0], kn: 120 }), { pos: [0, 0.52, -0.24], rot: [0, 17, 0, 0], sp: [6, 0, 0], nk: [-6, 0, 0] }),
      // load: hips back over the heels, chest forward, arms back
      key(0.6, SHIN_KNEEL, sym({ sh: [-52, 10, 0], el: 10, hp: [94, 4, 0], kn: 150 }), { pos: [0, 0.28 + MAT, -0.37], rot: [0, 34, 0, 0], sp: [10, 0, 0], nk: [-10, 0, 0] }),
      // the hips swing up and forward over the knees as the arms come through
      key(0.75, SHIN_KNEEL, sym({ sh: [40, 10, 0], el: 10, hp: [46, 4, 0], kn: 120 }), { pos: [0, 0.52, -0.24], rot: [0, 16, 0, 0], sp: [4, 0, 0], nk: [-6, 0, 0] }),
      // the arms swing up, the hips snap forward and lift off the shins
      key(0.86, SHIN_KNEEL, sym({ sh: [120, 10, 0], el: 6, hp: [-6, 4, 0], kn: 95, an: -50 }), { pos: [0, 0.52 + MAT, -0.04], rot: [0, -4, 0, 0], sp: [-4, 0, 0], air: 0.12 }),
      // the knees lift first, heels to the seat
      key(0.95, SHIN_KNEEL, sym({ sh: [125, 10, 0], el: 8, hp: [60, 5, -2], kn: 140, an: -30 }), { rot: [0, 6, 0, 0], sp: [2, 0, 0] }),
      // the knees pull up to the chest, the feet come under the hips
      key(1.06, SHIN_KNEEL, sym({ sh: [110, 10, 0], el: 10, hp: [104, 6, -4], kn: 128, an: 10, to: 0 }), { rot: [0, 18, 0, 0], sp: [8, 0, 0] }),
      // land on the feet in a squat, arms forward
      key(1.2, ROLL_SQUAT, sym({ sh: [96, 8, 0] }), { pos: [0, 0.47 + MAT, -0.02], rot: [0, 22, 0, 0], land: true }),
      key(1.55, ROLL_SQUAT, sym({ sh: [90, 8, 0] }), { pos: [0, 0.49 + MAT, -0.04], rot: [0, 26, 0, 0], hold: 0.6 }),
    ],
    contacts: [
      { limb: ['kL', 'kR'], from: 0, to: 0.74, y: 'surface' },
      { limb: ['fL', 'fR'], from: 0, to: 0.74, y: 'surface', flat: false },
      { limb: ['fL', 'fR'], from: 1.2, to: 2.15, y: 'surface', flat: true },
    ],
  },
  {
    // standing broad jump: arms up, swing down and back into a deep hinge, swing through and drive forward off
    // both feet, tuck the legs forward in the air and land with the feet ahead, sinking deep to absorb, then stand
    id: 'broad-jump',
    name: 'Broad jump',
    view: 90,
    tilt: 6,
    loop: 'fade',
    speed: 0.5,
    still: 1,
    props: [{ kind: 'line', z: 0.2, along: 'x', len: 0.8 }],
    keys: [
      key(0, STAND, PALMS, sym({ sh: [150, 10, 0], el: 6 }), { pos: [0, 0.97, 0], hold: 0.3 }),
      // the arms swing down and back, the hips hinge back, the knees bend
      key(0.65, STAND, PALMS, sym({ sh: [-60, 8, 0], el: 12, hp: [86, 4, 0], kn: 92, an: 24 }), { pos: [0, 0.7, -0.12], rot: [0, 30, 0, 0], sp: [10, 0, 0], nk: [-8, 0, 0] }),
      // the arms swing through, the legs drive, the heels rise
      key(0.9, STAND, PALMS, sym({ sh: [80, 8, 0], el: 10, hp: [57, 4, 0], kn: 88, an: -6, to: 24 }), { pos: [0, 0.76, 0.3], rot: [0, 34, 0, 0], sp: [4, 0, 0], nk: [-10, 0, 0] }),
      key(0.98, STAND, PALMS, sym({ sh: [128, 10, 0], el: 8, hp: [37, 4, 0], kn: 67, an: -30, to: 24 }), { pos: [0, 0.82, 0.56], rot: [0, 37, 0, 0], sp: [2, 0, 0], nk: [-8, 0, 0] }),
      // take-off: long and leaning forward, arms high, ankles extended
      key(1.04, STAND, PALMS, sym({ sh: [150, 10, 0], el: 6, hp: [8, 4, 0], kn: 24, an: -44, to: 20 }), { pos: [0, 0.886, 0.738], rot: [0, 38, 0, 0], sp: [0, 0, 0], nk: [-6, 0, 0], air: 0.1 }),
      // in the air the knees come up and the body rises upright
      key(1.22, STAND, PALMS, sym({ sh: [120, 10, 0], el: 10, hp: [76, 6, 0], kn: 80, an: 0, to: 0 }), { rot: [0, 18, 0, 0], sp: [10, 0, 0], nk: [-4, 0, 0] }),
      // the feet reach forward, the arms swing down ahead
      key(1.33, STAND, PALMS, sym({ sh: [70, 10, 0], el: 12, hp: [100, 6, 0], kn: 46, an: 8 }), { rot: [0, 16, 0, 0], sp: [12, 0, 0], nk: [-4, 0, 0] }),
      // land with the feet ahead of the hips
      key(1.41, STAND, PALMS, sym({ sh: [70, 10, 0], el: 10, hp: [80, 6, 0], kn: 75, an: 18 }), { pos: [0, 0.74, 1.9], rot: [0, 20, 0, 0], sp: [10, 0, 0], nk: [-6, 0, 0], land: true }),
      // sink deep to absorb, chest over the knees
      key(1.65, STAND, PALMS, sym({ sh: [80, 10, 0], el: 12, hp: [100, 6, 0], kn: 105, an: 28 }), { pos: [0, 0.62, 1.96], rot: [0, 30, 0, 0], sp: [10, 0, 0], nk: [-8, 0, 0] }),
      key(2.4, STAND, PALMS, { pos: [0, 0.97, 2.17], hold: 0.4 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.84, at: [0.12, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 0.84, at: [-0.12, 0.08, 0], flat: true },
      { limb: 'fL', from: 0.86, to: 1.03, at: [0.12, 0.022, 0.148], y: 'floor', on: 'toes' },
      { limb: 'fR', from: 0.86, to: 1.03, at: [-0.12, 0.022, 0.148], y: 'floor', on: 'toes' },
      { limb: 'fL', from: 1.41, to: 2.8, at: [0.12, 0.08, 2.17], flat: true },
      { limb: 'fR', from: 1.41, to: 2.8, at: [-0.12, 0.08, 2.17], flat: true },
    ],
  },
  {
    // jump lunges: from the bottom of a lunge, drive up off both feet, switch the legs in the air and land softly in
    // the other lunge, sinking straight into the next rep
    id: 'jump-lunge',
    name: 'Jump lunges',
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    keys: [
      key(0, LUNGE_LOW_L, { hold: 0.08 }),
      // drive up through both legs, arms swinging up
      key(0.24, LUNGE_LOW_L, LUNGE_DRIVE, { pos: [0, 0.76, 0.0], hpL: [64.7, 0, 0], knL: 62.3, hpR: [-9.4, 120, 12.3], knR: 70.3 }),
      key(0.36, LUNGE_LOW_L, sym({ sh: [70, 14, 0], el: 12 }), { pos: [0, 0.88, 0.02], hpL: [47.8, 0, 0], knL: 41.5, anL: 4, toL: 0, hpR: [-1.7, 0, 0], knR: 47.7, anR: -22, toR: 70, air: 0.13 }),
      // the legs scissor under the hips
      key(0.52, LUNGE_LOW_L, sym({ hp: [20, 0, 0], kn: 72, an: -20, to: 0, sh: [40, 14, 0] })),
      // land in the other lunge and sink into it
      key(0.73, mirror(LUNGE_LOW_L), LUNGE_DRIVE, { pos: [0, 0.8, 0.0], hpR: [58.4, 0, 0], knR: 52.4, hpL: [-5.6, 120, 8.5], knL: 61.9, land: true }),
      key(0.98, mirror(LUNGE_LOW_L), { hold: 0.08 }),
      key(1.22, mirror(LUNGE_LOW_L), LUNGE_DRIVE, { pos: [0, 0.76, 0.0], hpR: [64.7, 0, 0], knR: 62.3, hpL: [-9.4, 120, 12.3], knL: 70.3 }),
      key(1.34, mirror(LUNGE_LOW_L), sym({ sh: [70, 14, 0], el: 12 }), { pos: [0, 0.88, 0.02], hpR: [47.8, 0, 0], knR: 41.5, anR: 4, toR: 0, hpL: [-1.7, 0, 0], knL: 47.7, anL: -22, toL: 70, air: 0.13 }),
      key(1.5, mirror(LUNGE_LOW_L), sym({ hp: [20, 0, 0], kn: 72, an: -20, to: 0, sh: [40, 14, 0] })),
      key(1.71, LUNGE_LOW_L, LUNGE_DRIVE, { pos: [0, 0.8, 0.0], hpL: [58.4, 0, 0], knL: 52.4, hpR: [-5.6, 120, 8.5], knR: 61.9, land: true }),
      key(1.96, LUNGE_LOW_L),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.3, at: [0.092, 0.08, 0.36], flat: true },
      { limb: 'fR', from: 0, to: 0.3, at: [-0.092, 0.022, -0.5], y: 'floor', on: 'toes' },
      { limb: 'fR', from: 0.73, to: 1.28, at: [-0.092, 0.08, 0.36], flat: true },
      { limb: 'fL', from: 0.73, to: 1.28, at: [0.092, 0.022, -0.5], y: 'floor', on: 'toes' },
      { limb: 'fL', from: 1.71, to: 1.96, at: [0.092, 0.08, 0.36], flat: true },
      { limb: 'fR', from: 1.71, to: 1.96, at: [-0.092, 0.022, -0.5], y: 'floor', on: 'toes' },
    ],
  },
  {
    // sitting leaned back with the knees bent and a medicine ball at the chest: sit up hard and throw the ball
    // forward from the chest in one move, arms finishing long; then lean back again
    id: 'seated-chest-throw',
    name: 'Seated chest throw',
    view: 75,
    tilt: 8,
    loop: 'fade',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'ball', on: 'hands', r: 0.12, moves: [[0.86, [0, 0.793, 0.516]], [1.14, [0, 0.98, 1.3]], [1.5, [0, 0.98, 2.2]]] }],
    keys: [
      key(0, SEAT_BACK, BALL_AT_CHEST, { hold: 0.3 }),
      // lean a little further back, the ball pulled in
      key(0.6, SEAT_BACK, BALL_AT_CHEST, sym({ sh: [26.2, 23.7, 21.9], el: 74.4 }), { pos: [0, 0.135, -0.02], rot: [0, -52, 0, 0] }),
      // sit up hard and push the ball away from the chest
      key(0.88, SEAT_BACK, sym({ sh: [105, -2, 0], el: 4, pr: 0, wr: [30, 0], hd: 0.3 }), { pos: [0, 0.14, 0], rot: [0, -14, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], nk: [-4, 0, 0] }),
      key(1.2, SEAT_BACK, sym({ sh: [108, 0, 0], el: 2, pr: 0, wr: [10, 0], hd: 0.2 }), { pos: [0, 0.14, 0], rot: [0, -10, 0, 0], sp: [10, 0, 0], ch: [6, 0, 0], nk: [-2, 0, 0], hold: 0.3 }),
      key(2.2, SEAT_BACK, sym({ sh: [30, 30, 0], el: 100 }), { hold: 0.3 }),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 2.5, y: 'floor' },
      { limb: 'fL', from: 0, to: 2.5, at: [0.13, 0.08, 0.62], flat: true },
      { limb: 'fR', from: 0, to: 2.5, at: [-0.13, 0.08, 0.62], flat: true },
    ],
  },
];
GROUND.push(...POWER);

// ---------------------------------------------------------------- wheel lead-ups

/** low squat, hands reaching to the floor ahead */
const HOP_SQUAT: Pose = pose(ROLL_SQUAT, sym({ sh: [62, 10, 0], el: 10 }), { pos: [0, 0.47, -0.1], rot: [0, 34, 0, 0] });
/** rounded over the hands planted ahead, eyes forward */
const HANDS_DOWN: Pose = pose(sym({ sh: [64, 10, 0], el: 4 }), { rot: [0, 52, 0, 0], sp: [24, 0, 0], ch: [22, 0, 0], nk: [-24, 0, 0] });

const WHEEL_LEADUPS: Motion[] = [
  {
    // squatting beside a line on the left: both hands go down astride it, the weight shifts onto them and the feet
    // hop over the line to the other side, then back, a moment of weight on the hands each time
    id: 'line-hop',
    name: 'Hop over a line',
    view: 20,
    tilt: 16,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'line', x: 0.26, z: 0.1, along: 'z', len: 1.4 }],
    keys: [
      // squatting right of the line, both hands down astride it, weight leaning onto them
      key(0, HOP_SQUAT, HANDS_DOWN, { pos: [0.08, 0.45, -0.06], hold: 0.15 }),
      // the hips lift over the hands and carry the tucked legs across the line
      key(0.4, HOP_SQUAT, HANDS_DOWN, sym({ hp: [130, 8, -4], kn: 140, an: 20, sh: [90, 10, 0] }), { pos: [0.26, 0.6, 0.1], rot: [0, 72, -12, 0] }),
      // the feet land on the far side
      key(0.66, HOP_SQUAT, HANDS_DOWN, { pos: [0.44, 0.45, -0.06], hold: 0.2 }),
      // and back
      key(1.26, HOP_SQUAT, HANDS_DOWN, sym({ hp: [130, 8, -4], kn: 140, an: 20, sh: [90, 10, 0] }), { pos: [0.26, 0.6, 0.1], rot: [0, 72, 12, 0] }),
      key(1.52, HOP_SQUAT, HANDS_DOWN, { pos: [0.08, 0.45, -0.06] }),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 1.52, at: [0.41, 0.03, 0.46], flat: true },
      { limb: 'hR', from: 0, to: 1.52, at: [0.11, 0.03, 0.46], flat: true },
      { limb: 'fL', from: 0, to: 0.26, at: [0.2, 0.08, -0.04], flat: true },
      { limb: 'fR', from: 0, to: 0.26, at: [-0.04, 0.08, -0.04], flat: true },
      { limb: 'fL', from: 0.54, to: 1.06, at: [0.56, 0.08, -0.04], flat: true },
      { limb: 'fR', from: 0.54, to: 1.04, at: [0.32, 0.08, -0.04], flat: true },
      { limb: 'fL', from: 1.4, to: 1.52, at: [0.2, 0.08, -0.04], flat: true },
      { limb: 'fR', from: 1.4, to: 1.52, at: [-0.04, 0.08, -0.04], flat: true },
    ],
  },
];
GROUND.push(...WHEEL_LEADUPS);

// ---------------------------------------------------------------- headspring and no-hands kip-up

/** hands and the front of the head in a triangle on the floor, feet walked in so the hips rise over the shoulders */
const HS_SET: Pose = {
  pos: [0, 0.788, -0.071],
  rot: [0, 158.2, 0, 0],
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [24.7, 0, 0],
  ...sym({ sc: [8, 4], sh: [81.4, 25.7, 0], el: 83.9, pr: 62.2, wr: [92.8, 0], hd: 0, hp: [120.9, -4.2, 0], kn: 0, an: -10, to: 50.5, ev: 0 }),
};
const HS_HEAD: V3 = [0, 0, 0.1];
const HS_FEET: V3 = [0.048, 0.022, -0.545];

const HEADSPRING: Motion[] = [
  {
    // travels forward (+z): from the head-and-hands pike the hips tip past the head, one leg swings up as the other
    // springs off, then the hips snap open and the arms push, the body arches over and lands in a deep wide squat
    id: 'headspring',
    name: 'Headspring',
    view: 90,
    tilt: 8,
    loop: 'fade',
    speed: 0.5,
    still: 4,
    keys: [
      key(0, HS_SET, { hold: 0.4 }),
      // the hips tip forward past the head, the left leg swings up, the right foot is still on the floor
      key(0.5, HS_SET, { rot: [0, 164, 0, 0], hpL: [40, -4, 0], anL: -30, toL: 0 }),
      // the right foot springs off: both legs piked over the head, hips past it
      key(0.7, HS_SET, sym({ hp: [96, -4, 0], kn: 0, an: -30, to: 0 }), { pos: [0, 0.8, 0.1], rot: [0, 184, 0, 0] }),
      // the snap: the hips open hard as the arms push the floor away
      key(0.86, HS_SET, sym({ hp: [-6, 4, 0], kn: 0, an: -34, to: 0, sh: [150, 30, 0], el: 30 }), { pos: [0, 0.9, 0.36], rot: [0, 236, 0, 0], sp: [-10, 0, 0], ch: [-10, 0, 0], nk: [-4, 0, 0] }),
      // flight: arched, turning over, the arms by the ears
      key(1.0, PALMS, ARMS_UP, sym({ hp: [-12, 4, 0], kn: 6, an: -24, to: 0 }), { pos: [0, 0.98, 0.7], rot: [0, 284, 0, 0], sp: [-14, 0, 0], ch: [-14, 0, 0], nk: [-10, 0, 0] }),
      key(1.1, PALMS, ARMS_UP, sym({ hp: [-8, 10, 0], kn: 30, an: -10, to: 0 }), { pos: [0, 0.9, 0.92], rot: [0, 318, 0, 0], sp: [-10, 0, 0], ch: [-10, 0, 0], nk: [-8, 0, 0] }),
      // the feet land wide ahead of the hips and the knees sink into a deep squat, chest coming up
      key(1.2, PALMS, ARMS_UP, sym({ hp: [30, 14, -8], kn: 70, an: 14, to: 0 }), { pos: [0, 0.74, 1.02], rot: [0, 340, 0, 0], sp: [-4, 0, 0], ch: [-4, 0, 0], nk: [-4, 0, 0] }),
      key(1.42, PALMS, sym({ hp: [104, 18, -10], kn: 122, an: 26, to: 0, sh: [110, 14, 0], el: 6 }), { pos: [0, 0.5, 1.03], rot: [0, 386, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], nk: [-10, 0, 0], hold: 0.2 }),
      key(2.1, STAND, PALMS, { pos: [0, 0.97, 1.16], rot: [0, 360, 0, 0], hold: 0.4 }),
    ],
    contacts: [
      { limb: 'head', from: 0, to: 0.78, at: HS_HEAD, y: 'floor' },
      { limb: 'hL', from: 0, to: 0.86, at: [0.177, 0.03, -0.19], flat: true },
      { limb: 'hR', from: 0, to: 0.86, at: [-0.177, 0.03, -0.19], flat: true },
      { limb: 'fL', from: 0, to: 0.3, at: HS_FEET, y: 'floor', on: 'toes' },
      { limb: 'fR', from: 0, to: 0.4, at: [-HS_FEET[0], HS_FEET[1], HS_FEET[2]], y: 'floor', on: 'toes' },
      // the balls of the feet touch first, then the heels
      { limb: 'fL', from: 1.08, to: 1.16, at: [0.14, 0.022, 1.32], y: 'floor', on: 'toes' },
      { limb: 'fR', from: 1.08, to: 1.16, at: [-0.14, 0.022, 1.32], y: 'floor', on: 'toes' },
      { limb: 'fL', from: 1.16, to: 2.5, at: [0.16, 0.08, 1.16], flat: true },
      { limb: 'fR', from: 1.16, to: 2.5, at: [-0.16, 0.08, 1.16], flat: true },
    ],
  },
];
GROUND.push(...HEADSPRING);

const KIP = byId('kip-up').keys;
/** arms long beside the body, `lift` degrees above the floor; `chest` is the chest's salto (pelvis salto + sp + ch) */
const armsAlongFloor = (chest: number, lift = 0): Pose => sym({ sh: [chest + 90 + lift, 10, 0], el: 4, pr: 85, wr: [0, 0], hd: 0.1 });

const NO_HANDS: Motion[] = [
  {
    // a kip-up without the hands: the arms stay long on the floor beside the body while the legs fold over the
    // face, then a sharper, shorter leg whip and the chest driving forward bring the athlete up into a deep squat
    // with the knees wide and the arms reaching forward
    id: 'no-hands-kip-up',
    name: 'No-hands kip-up',
    view: 90,
    tilt: 8,
    speed: 0.5,
    still: 4,
    keys: [
      key(0, KIP[0], armsAlongFloor(-90, -10), { hold: 0.3 }),
      // rolling back, the arms lift just off the floor and stay long beside the body
      key(0.56, KIP[1], armsAlongFloor(-100.8, -2)),
      key(0.72, KIP[2], armsAlongFloor(-102, 2), { rot: [0, -146, 0, 0] }),
      // the whip: the legs kick up and over in a short arc, the arms leave the floor and swing forward
      key(0.94, KIP[3], sym({ sh: [-10, 14, 0], el: 10, pr: 40, wr: [0, 0], hd: 0.2 })),
      key(1.12, KIP[4], sym({ sh: [70, 16, 0], el: 10, pr: 0, wr: [0, 0], hp: [44, 22, -10] })),
      // land in a deep squat, knees wide, chest between the knees, arms reaching forward
      key(1.3, KIP[5], sym({ sh: [100, 14, 0], el: 6, pr: 0, wr: [0, 0], hp: [96, 24, -12], kn: 124 }), { pos: [0, 0.48, -0.12], rot: [0, 16, 0, 0] }),
      key(1.48, KIP[6], sym({ sh: [96, 12, 0], el: 6, pr: 0, hp: [104, 24, -12], kn: 128 }), { pos: [0, 0.45, -0.12], rot: [0, 28, 0, 0], hold: 0.2 }),
      key(2.0, KIP[7]),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 0.92, y: 'floor' },
      { limb: 'fL', from: 1.22, to: 2.4, at: [0.17, 0.08, 0.04], flat: true },
      { limb: 'fR', from: 1.22, to: 2.4, at: [-0.17, 0.08, 0.04], flat: true },
    ],
  },
];
GROUND.push(...NO_HANDS);

// ---------------------------------------------------------------- back extension roll

const BR = byId('backward-roll').keys;
const BER_HANDS_Z = -1.22;
/** straight handstand on the mat, chest toward −z, hands at BER_HANDS_Z */
const BER_HS: Pose = pose(PALMS, sym({ sh: [170, 20, 0], el: 0, sc: [12, 0], hp: [0, 4, 0], kn: 0, an: -30, to: 0 }), {
  pos: [0, 1.093 + MAT, BER_HANDS_Z + 0.02],
  rot: [0, -180, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [-6, 0, 0],
});

const BACK_EXTENSION: Motion[] = [
  {
    // travels backward (−z): a backward roll in which, as the hips pass over the head, the hips pop up and the arms
    // push straight together, extending into a handstand; balance, then step down into a lunge facing the hands
    id: 'back-extension-roll',
    name: 'Back extension roll to handstand',
    view: 90,
    tilt: 8,
    loop: 'fade',
    speed: 0.5,
    still: 5,
    props: [{ kind: 'mat', z: -1.05, w: 1.3, d: 3.5, h: MAT }],
    keys: [
      BR[0],
      BR[1],
      BR[2],
      BR[3],
      // the pop: the hips drive up toward the ceiling as the arms start to push
      key(1.12, sym({ hp: [70, 6, -6], kn: 60, an: -20, sh: [150, 12, -30], el: 125, pr: 70, wr: [65, 25] }), {
        pos: [0, 0.5, -0.86],
        rot: [0, -152, 0, 0],
        sp: [18, 0, 0],
        ch: [14, 0, 0],
        nk: [30, 0, 0],
      }),
      key(1.26, sym({ hp: [22, 4, 0], kn: 10, an: -30, sh: [168, 18, -10], el: 36, pr: 40, wr: [80, 10] }), {
        pos: [0, 0.92, -1.1],
        rot: [0, -170, 0, 0],
        sp: [6, 0, 0],
        ch: [4, 0, 0],
        nk: [10, 0, 0],
      }),
      // locked out in the handstand
      key(1.48, BER_HS, { hold: 0.6 }),
      // step down: the left leg lowers in front, the body tips over toward it
      key(2.3, BER_HS, { hpL: [84, 4, 0], hpR: [-14, 4, 0], pos: [0, 1.07 + MAT, -1.27], rot: [0, -192, 0, 0], sp: [-4, 0, 0] }),
      key(2.6, BER_HS, sym({ sh: [108, 27, 13], el: 37 }), { hpL: [120.9, 0, 0], knL: 17.6, anL: 10, hpR: [-24, 4, 0], pos: [0, 0.85 + MAT, -1.58], rot: [0, -232, 0, 0] }),
      // the hands push off and the chest rises over the front foot, the right leg comes down behind
      key(2.8, PALMS, ARMS_UP, sym({ an: -30, to: 0 }), { hpL: [100, 4, 0], knL: 70, anL: 20, hpR: [-22, 4, 0], knR: 10, pos: [0, 0.84 + MAT, -1.82], rot: [0, -296, 0, 0], sp: [-4, 0, 0], ch: [-4, 0, 0], nk: [0, 0, 0] }),
      key(3.1, STAND, PALMS, ARMS_UP, { pos: [0, 0.9 + MAT, -2.17], rot: [0, -360, 0, 0], hpL: [33.6, 0, 0], knL: 22, anL: 6, hpR: [-16.3, 0, 0], knR: 16, anR: 4, hold: 0.5 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.58, y: ON.foot, flat: true },
      { limb: 'trunk', from: 0.55, to: 1.1, y: 'surface' },
      { limb: 'hL', from: 0.98, to: 2.6, at: [0.2, ON.hand, BER_HANDS_Z], flat: true },
      { limb: 'hR', from: 0.98, to: 2.6, at: [-0.2, ON.hand, BER_HANDS_Z], flat: true },
      { limb: 'fL', from: 2.6, to: 3.6, at: [0.09, ON.foot, -1.85], flat: true },
      { limb: 'fR', from: 3.0, to: 3.6, at: [-0.09, ON.foot, -2.51], flat: true },
    ],
  },
];
GROUND.push(...BACK_EXTENSION);

// ---------------------------------------------------------------- one-hand cartwheels

const CW_FULL = wheelKeys(CW_IN, 1.38, 1.22);
/** the free arm folded in front of the chest, clear of the floor while the body turns over */
const freeArm = (side: 'L' | 'R'): Pose => ({ [`sh${side}`]: [70, 20, 0], [`el${side}`]: 90, [`pr${side}`]: 0, [`wr${side}`]: [0, 0] }) as Pose;
/** the cartwheel with only one hand on the floor (x = hx, from a to b); the other arm is free from f0 to f1 */
function oneHandWheel(hand: 'L' | 'R', hx: number, a: number, b: number, f0: number, f1: number): { keys: Key[]; contacts: Contact[] } {
  const free = hand === 'L' ? 'R' : 'L';
  // the free arm rises toward the ear again as the feet come down
  const rising = { [`sh${free}`]: [150, 40, 0], [`el${free}`]: 10, [`pr${free}`]: 0, [`wr${free}`]: [0, 0] } as Pose;
  const keys = CW_FULL.map((k) => (k.t >= f0 && k.t <= f1 ? { ...k, ...freeArm(free) } : k.t > f1 && k.t < 2.2 ? { ...k, ...rising } : k));
  const contacts = wheelContacts(CW_IN_CONTACTS, 1.38, 1.22).filter((c) => c.limb !== 'hL' && c.limb !== 'hR');
  const yaw = hand === 'L' ? 110 : -100;
  contacts.push({ limb: `h${hand}`, from: a, to: b, at: [hx, 0.03, 0], flat: true, yaw });
  return { keys, contacts };
}
const FIRST_HAND = oneHandWheel('L', 1.1, 1.0, 1.6, 0.8, 1.9);
const SECOND_HAND = oneHandWheel('R', 1.34, 1.16, 1.76, 0.8, 1.96);

const ONE_HAND_WHEELS: Motion[] = [
  {
    // a cartwheel over the first hand only: lean into the left arm, push from the shoulder and kick hard so the legs
    // pass over the single hand; the right arm stays up and out of the way
    id: 'one-hand-cartwheel',
    name: 'One-handed cartwheel',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 4,
    keys: FIRST_HAND.keys,
    contacts: FIRST_HAND.contacts,
  },
  {
    // the first hand stays up: reach past it and place only the second hand, the body turning around that arm
    // (the version closest to the aerial)
    id: 'second-hand-cartwheel',
    name: 'Second-hand cartwheel',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 4,
    keys: SECOND_HAND.keys,
    contacts: SECOND_HAND.contacts,
  },
];
GROUND.push(...ONE_HAND_WHEELS);

// ---------------------------------------------------------------- kickovers from the wall

const STEP_H = 0.2; // the low step under the feet in the raised-feet kickover
/** the kickover's bridge with the feet up on the step: hips higher than the hands, shoulders out past the wrists */
const RAISED_BRIDGE: Pose = pose(HIGH_BRIDGE, sym({ hp: [-40, 4, -4], kn: 74, an: 10 }), { pos: [0, 0.892, -0.338], rot: [0, -93, 0, 0] });
const KW = 0.25; // the wall's face, just beyond the toes of the bridge
const KW_DZ = -0.34; // the floor bridge moved toward the wall (its feet then pinned 7 cm nearer the hands)
const KW_FEET_Z = KW - 0.21; // ankles of the feet on the floor: the toes touch the base of the wall
const KW_HANDS_Z = -0.62 + KW_DZ;
/** the floor bridge's straight-arm top, feet at the base of the wall */
const KW_BRIDGE: Pose = { ...BRIDGE[3], t: undefined, hold: undefined, pos: [0, 0.72, -0.08 + KW_DZ] } as unknown as Pose;
/** a foot with its sole on the wall at height y */
const wallFoot = (limb: Limb, from: number, to: number, y: number): Contact => ({
  limb,
  from,
  to,
  at: [limb === 'fL' ? 0.12 : -0.12, y, KW - 0.08],
  flat: true,
  face: [0, 0, -1],
});
/** halfway between two keys (every channel averaged), with the stepping leg lifted off its support */
function stepBetween(a: Key, b: Key, side: 'L' | 'R', t: number): Key {
  const A = a as unknown as Record<string, number | number[]>;
  const B = b as unknown as Record<string, number | number[]>;
  const out: Record<string, number | number[]> = {};
  for (const ch of Object.keys(B)) {
    if (ch === 't' || ch === 'hold') continue;
    const x = A[ch] ?? B[ch];
    const y = B[ch];
    out[ch] = Array.isArray(y) ? y.map((v, i) => ((x as number[])[i] + v) / 2) : ((x as number) + y) / 2;
  }
  const hp = out[`hp${side}`] as number[];
  out[`hp${side}`] = [hp[0] + 25, hp[1], hp[2]];
  out[`kn${side}`] = (out[`kn${side}`] as number) + 55;
  out[`an${side}`] = 62;
  return { ...(out as unknown as Key), t };
}
/** walking the feet up the wall: the left foot steps first, then the right, a step higher each time */
const WK_WALK: Key[] = [
  key(0, KW_BRIDGE, { hold: 0.6 }),
  key(1.0, KW_BRIDGE, { pos: [0, 0.76, -0.45], rot: [0, -84, 0, 0], hpL: [3.9, 8.6, 3.3], knL: 67.2, hpR: [-42.8, -3.4, -4.5], knR: 8.9, anL: 62 }),
  key(1.7, KW_BRIDGE, { pos: [0, 0.8, -0.49], rot: [0, -92, 0, 0], ...sym({ hp: [-13.6, 2.4, 6.2], kn: 50.7 }), ...sym({ an: 62 }) }),
  key(2.4, KW_BRIDGE, { pos: [0, 0.86, -0.49], rot: [0, -108, 0, 0], sp: [-26, 0, 0], ch: [-24, 0, 0], hpL: [-0.3, 8, 4], knL: 77.6, hpR: [-42.8, -3.5, -0.2], knR: 32, ...sym({ an: 62 }) }),
  key(3.1, KW_BRIDGE, { pos: [0, 0.94, -0.59], rot: [0, -122, 0, 0], sp: [-24, 0, 0], ch: [-22, 0, 0], ...sym({ hp: [-35.6, -2.9, 1.9], kn: 41.2 }), ...sym({ an: 62 }) }),
  key(3.75, KW_BRIDGE, { pos: [0, 0.95, -0.57], rot: [0, -138, 0, 0], sp: [-22, 0, 0], ch: [-20, 0, 0], nk: [-24, 0, 0], hpL: [-34.6, -0.9, 3.8], knL: 58.1, hpR: [-51.7, -2.1, 2.1], knR: 44.1, ...sym({ sh: [143.2, 26.5, -10.4], el: 14 }), ...sym({ an: 62 }) }),
  key(4.4, KW_BRIDGE, { pos: [0, 0.95, -0.61], rot: [0, -150, 0, 0], sp: [-20, 0, 0], ch: [-20, 0, 0], nk: [-24, 0, 0], ...sym({ hp: [-53.3, -2.1, 2.1], kn: 43.4, sh: [137.2, 14, -6], el: 0 }), hold: 0.3, ...sym({ an: 62 }) }),
];
/** the walk with a lifted-foot key in the middle of each step (left, right, left, ...) */
const WK_STEPS: Key[] = WK_WALK.flatMap((k, i) => {
  if (i === 0) return [k];
  const a = WK_WALK[i - 1];
  return [stepBetween(a, k, i % 2 ? 'L' : 'R', (a.t + (a.hold ?? 0) + k.t) / 2), k];
});
/** a foot's pins up the wall: floor, then each step; `steps` are [release, land, height] */
function wallSteps(limb: Limb, floorTo: number, steps: [number, number, number][], lastTo: number): Contact[] {
  const out: Contact[] = [{ limb, from: 0, to: floorTo, at: [limb === 'fL' ? 0.12 : -0.12, 0.08, KW_FEET_Z], flat: true }];
  steps.forEach(([, land, y], i) => out.push(wallFoot(limb, land, i + 1 < steps.length ? steps[i + 1][0] : lastTo, y)));
  return out;
}

const WALL_KICKOVERS: Motion[] = [
  {
    // a bridge with the feet at the base of a wall: walk the feet up the wall until the hips are over the shoulders
    // and the shoulders over the hands (an arched L), then kick the left leg off the wall and over, the right
    // pushing away after it, and step down into a lunge
    id: 'wall-kickover',
    name: 'Walk up the wall and kick over',
    view: 90,
    tilt: 8,
    loop: 'fade',
    speed: 0.6,
    still: 5,
    props: [{ kind: 'wall', z: KW }],
    keys: [
      ...WK_STEPS,
      // the left knee comes off the wall toward the chest, then the leg swings up over the hands
      key(4.85, WK_WALK[6], { hpL: [-10, 0, 0], knL: 95, anL: -20, hold: undefined }),
      key(5.05, WK_WALK[6], { pos: [0, 0.94, -0.63], rot: [0, -152, 0, 0], ...sym({ sh: [137, 13.9, -6], el: 0 }), hpL: [60, 0, 0], knL: 0, anL: -40, hpR: [-57.3, -2, 2], knR: 38.8, hold: undefined }),
      // the right foot pushes off the wall, the legs split over the hands, step down into a lunge
      ...kickOver(5.3, KW_HANDS_Z),
    ],
    contacts: [
      ...wallSteps('fL', 0.68, [[0.68, 1.0, 0.35], [1.93, 2.4, 0.65], [3.31, 3.75, 0.8]], 4.75),
      ...wallSteps('fR', 1.23, [[1.23, 1.7, 0.35], [2.63, 3.1, 0.65], [3.96, 4.4, 0.8]], 5.05),
      ...kickOverPins(5.3, KW_HANDS_Z, 0, 0.21),
    ],
  },
  {
    // only the push foot (right) goes up the wall; the kicking leg lifts straight up and stays there, so the kick
    // and the shoulder push do more of the work; then over into a lunge
    id: 'one-foot-wall-kickover',
    name: 'Kickover with one foot on the wall',
    view: 90,
    tilt: 8,
    loop: 'fade',
    speed: 0.6,
    still: 4,
    props: [{ kind: 'wall', z: KW }],
    keys: [
      key(0, KW_BRIDGE, { hold: 0.6 }),
      key(0.8, KW_BRIDGE, { pos: [0, 0.74, -0.43], rot: [0, -82, 0, 0], hpL: [-26.3, -1.4, 4], knL: 47.3, hpR: [5, 0, 0], knR: 110, anR: 62 }),
      key(1.0, KW_BRIDGE, { pos: [0, 0.76, -0.45], rot: [0, -84, 0, 0], hpL: [-33.4, -3.3, 1.4], knL: 36.3, hpR: [4.4, 8.7, 3.1], knR: 69.2, anR: 62 }),
      key(1.4, KW_BRIDGE, { pos: [0, 0.8, -0.46], rot: [0, -92, 0, 0], hpL: [-51.3, -2.2, 1.9], knL: 18.1, hpR: [10, 0, 0], knR: 110, anR: 62 }),
      key(1.8, KW_BRIDGE, { pos: [0, 0.8, -0.42], rot: [0, -96, 0, 0], sp: [-26, 0, 0], ch: [-24, 0, 0], hpL: [-52.2, -2.1, 2], knL: 29.4, hpR: [25.6, 8.1, -0.1], knR: 97.3, anR: 62 }),
      // the kicking leg folds off the floor, knee to the chest, and straightens up toward the ceiling
      key(2.12, KW_BRIDGE, { pos: [0, 0.85, -0.48], rot: [0, -106, 0, 0], sp: [-26, 0, 0], ch: [-24, 0, 0], hpL: [-10, 0, 0], knL: 135, anL: -20, hpR: [8, 7, 3], knR: 85, anR: 62 }),
      key(2.26, KW_BRIDGE, { pos: [0, 0.86, -0.5], rot: [0, -109, 0, 0], sp: [-26, 0, 0], ch: [-24, 0, 0], hpL: [60, 0, 0], knL: 120, anL: -30, hpR: [0, 6, 4], knR: 78, anR: 62 }),
      key(2.4, KW_BRIDGE, { pos: [0, 0.88, -0.52], rot: [0, -112, 0, 0], sp: [-26, 0, 0], ch: [-24, 0, 0], hpL: [75, 0, 0], knL: 30, anL: -30, hpR: [-8.7, 6, 5.3], knR: 71.2, anR: 62 }),
      key(2.8, KW_BRIDGE, { pos: [0, 0.9, -0.55], rot: [0, -118, 0, 0], sp: [-24, 0, 0], ch: [-22, 0, 0], hpL: [70, 0, 0], knL: 0, anL: -40, hpR: [-20.4, 1.9, 5.4], knR: 61.5, anR: 62, hold: 0.5 }),
      // kick: the leg swings over the hands as the right foot drives off the wall
      key(3.6, KW_BRIDGE, { pos: [0, 0.94, -0.6], rot: [0, -140, 0, 0], sp: [-22, 0, 0], ch: [-20, 0, 0], nk: [-24, 0, 0], ...sym({ sh: [134.6, 28.5, -12], el: 32 }), hpL: [105, 0, 0], knL: 0, anL: -40, hpR: [-53.5, -2.1, 2.1], knR: 41.5, anR: 62 }),
      ...kickOver(3.9, KW_HANDS_Z),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 1.9, at: [0.12, 0.08, KW_FEET_Z], flat: true },
      { limb: 'fR', from: 0, to: 0.62, at: [-0.12, 0.08, KW_FEET_Z], flat: true },
      wallFoot('fR', 1.0, 1.22, 0.35),
      wallFoot('fR', 1.8, 3.62, 0.65),
      ...kickOverPins(3.9, KW_HANDS_Z, 0, 0.21),
    ],
  },
  {
    // away from the wall: the bridge starts with the feet on a low firm step so the hips sit higher than the hands;
    // rock the shoulders over, lift the kicking leg, push off the standing foot and pass over into a lunge
    id: 'raised-feet-kickover',
    name: 'Kickover from raised feet',
    view: 90,
    tilt: 8,
    loop: 'fade',
    speed: 0.5,
    still: 3,
    props: [{ kind: 'box', z: 0.1, w: 0.6, d: 0.36, h: STEP_H }],
    keys: [
      key(0, RAISED_BRIDGE, sym({ hp: [-30, 4, -4], kn: 88, an: 16 }), { pos: [0, 0.854, -0.208], rot: [0, -89, 0, 0], hold: 0.5 }),
      // the shoulders rock out past the hands
      key(1.1, RAISED_BRIDGE, { hold: 0.12 }),
      key(1.4, RAISED_BRIDGE, { hpL: [-14, 2, 0], knL: 112, anL: 6 }),
      key(1.72, RAISED_BRIDGE, legUp('L'), { anR: -20 }),
      ...kickOver(2.15, BK_H),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 1.28, at: [0.1, 0, 0], y: 'surface', flat: true },
      { limb: 'fR', from: 0, to: 1.72, at: [-0.1, 0, 0], y: 'surface', flat: true },
      { limb: 'fR', from: 1.72, to: 1.84, at: [-0.104, 0, 0.148], on: 'toes', y: 'surface' },
      ...kickOverPins(2.15, BK_H, 0),
    ],
  },
];
GROUND.push(...WALL_KICKOVERS);

// ---------------------------------------------------------------- wall walk-down

const DB = byId('drop-back').keys;
/** every channel of a and b mixed: f = 0 gives a, 1 gives b (channels missing on one side are taken from the other) */
function mixPose(a: Pose, b: Pose, f: number): Pose {
  const A = a as unknown as Record<string, number | number[]>;
  const B = b as unknown as Record<string, number | number[]>;
  const out: Record<string, number | number[]> = {};
  for (const ch of new Set([...Object.keys(A), ...Object.keys(B)])) {
    if (ch === 't' || ch === 'hold' || ch === 'air' || ch === 'land') continue;
    const x = A[ch] ?? B[ch];
    const y = B[ch] ?? A[ch];
    out[ch] = Array.isArray(x) ? x.map((v, i) => v + ((y as number[])[i] - v) * f) : (x as number) + ((y as number) - (x as number)) * f;
  }
  return out as Pose;
}
/** the drop-back's body at time t of its own timeline (each key carrying the channels set before it) */
const DB_FULL: Key[] = (() => {
  let acc: Key = { t: 0 };
  return DB.map((k) => (acc = { ...acc, ...k, hold: k.hold }));
})();
function dropBackAt(t: number): Pose {
  let i = 0;
  while (i + 1 < DB_FULL.length && DB_FULL[i + 1].t <= t) i++;
  const a = DB_FULL[i];
  const b = DB_FULL[Math.min(i + 1, DB_FULL.length - 1)];
  const a1 = a.t + (a.hold ?? 0);
  const f = b === a || t <= a1 ? 0 : Math.min(1, (t - a1) / (b.t - a1));
  return mixPose(a, b, f);
}

const WWD_WALL = -0.74; // the wall's face, a step behind the heels
/** heights of the hands as they walk down the wall, then the floor; the drop-back time whose arch fits each */
const WWD_LEVELS = [1.3, 1.05, 0.8, 0.55];
const WWD_ARCH = [0.75, 0.9, 1.0, 1.1, 1.3];
/** the hips push forward (knees bending) so the arched back stays clear of the wall */
const WWD_SHIFT = [0.02, 0.05, 0.06, 0.04, 0];
const wwdBody = (j: number): Pose => {
  const p = dropBackAt(WWD_ARCH[j]);
  const [x, y, z] = p.pos!;
  return { ...p, pos: [x, y, z + WWD_SHIFT[j]] };
};
/** arm angles that put the hands on the wall at each level (and halfway, for the hand that is moving) */
const wwdArm = (side: 'L' | 'R', sh: V3, el: number): Pose => ({ [`sh${side}`]: sh, [`el${side}`]: el, [`pr${side}`]: 0, [`wr${side}`]: [0, 0] }) as Pose;
const wwdArms = (l: [V3, number], r: [V3, number] = l): Pose => ({ ...wwdArm('L', ...l), ...wwdArm('R', ...r) });
// the third sh value turns each upper arm so the forearm can follow a hand laid fingers-down on the wall
// the third sh value turns each upper arm out (elbow pits up) so the forearm can follow a hand laid fingers-down
const WWD_A: [V3, number][] = [
  [[163.5, 147.3, -120], 57],
  [[189.9, 121.7, -120], 88.4],
  [[181.8, 100.5, -120], 84.1],
  [[161.1, 65.3, -120], 66.2],
  [[145.8, 64.6, -120], 26.3],
];
const WWD_ARMS: Pose[] = WWD_A.map((a) => wwdArms(a));
// halfway keys: the left hand has just reached the next level, the right is about to leave the last one
const WWD_MID_ARMS: Pose[] = [
  {},
  wwdArms([[182.4, 129.7, -120], 83.4], [[175.3, 102.8, -120], 75.3]),
  wwdArms([[185.6, 115.5, -120], 81.9], [[163.8, 71.2, -120], 84]),
  wwdArms([[169.1, 80.8, -120], 64.8], [[145.3, 55.7, -120], 80]),
  wwdArms([[146.1, 37.4, -117.6], 17.5], [[81.2, -6.6, -42], 25.6]),
];
/** wrists bent back so the fingers point toward the feet when a hand leaves the wall for the floor */
const WWD_TO_FLOOR: Pose = sym({ wr: [100, 10], pr: -40 });
/** how far each hand on the wall is turned from fingers-up (180 = fingers down, 90 = fingers out to the side), per spot */
const WWD_TURN = [180, 180, 180, 180];
const wallHand = (limb: 'hL' | 'hR', from: number, to: number, y: number, turn = 180): Contact => ({
  limb,
  from,
  to,
  at: [limb === 'hL' ? 0.2 : -0.2, y, WWD_WALL + 0.03],
  flat: true,
  face: [0, 0, 1],
  turn,
});
const WWD_T1 = 1.2; // the left hand leaves the first spot
const WWD_DOWN = WWD_T1 + 4 * 0.8; // both hands on the floor
const WWD_HOLD = 1.0;
const wwdUp = (t: number) => WWD_DOWN + WWD_HOLD + (WWD_DOWN - t);
function wallWalkKeys(): Key[] {
  const down: Key[] = [
    key(0, STAND, PALMS, ARMS_UP, { pos: [0, 0.97, 0], hold: 0.4 }),
    key(0.9, wwdBody(0), WWD_ARMS[0], sym({ wr: [90, 0] }), { hold: WWD_T1 - 0.9 }),
  ];
  for (let j = 1; j <= 4; j++) {
    const T = WWD_T1 + (j - 1) * 0.8;
    // the body sinks most of the way toward the next spot's arch as the first hand moves (nearly all of it before a hand reaches the floor)
    down.push(key(T + 0.4, mixPose(wwdBody(j - 1), wwdBody(j), j === 4 ? 0.9 : 0.75), WWD_MID_ARMS[j], j === 4 ? { wrL: WWD_TO_FLOOR.wrL, prL: WWD_TO_FLOOR.prL, wrR: [100, 0] } : {}));
    // the left hand leaves the lowest wall spot first, then the right
    const toFloor = j === 4 ? WWD_TO_FLOOR : {};
    down.push(key(T + 0.8, wwdBody(j), WWD_ARMS[j], toFloor, j === 4 ? { hold: WWD_HOLD } : {}));
  }
  const up = down
    .slice(0, -1)
    .reverse()
    .map((k) => {
      const hold = k.hold ?? 0;
      return { ...k, t: wwdUp(k.t) - hold, ...(hold ? { hold } : {}) };
    });
  return [...down, ...up];
}
function wallWalkContacts(): Contact[] {
  const down: Contact[] = [wallHand('hL', 0.9, WWD_T1, WWD_LEVELS[0], WWD_TURN[0]), wallHand('hR', 0.9, WWD_T1 + 0.4, WWD_LEVELS[0], WWD_TURN[0])];
  const T4 = WWD_T1 + 3 * 0.8;
  for (const limb of ['hL', 'hR'] as const) {
    const x = limb === 'hL' ? 0.2 : -0.2;
    const leave = limb === 'hL' ? T4 : T4 + 0.4;
    // the hands come back over the head (wrists bending back) and meet the wall palm first, fingers down
    down.push({ limb, from: 0.6, to: 0.9, moves: [[0.6, [x * 1.6, 1.95, -0.15]], [0.9, [x, WWD_LEVELS[0], WWD_WALL + 0.03]]], flat: false });
    // from the lowest spot each hand slides off the wall and turns onto the floor, fingers toward the feet
    down.push({ ...wallHand(limb, leave, leave + 0.1, 0, WWD_TURN[3]), at: undefined, moves: [[leave, [x, WWD_LEVELS[3], WWD_WALL + 0.03]], [leave + 0.1, [x, 0.45, WWD_WALL + 0.05]]] });
    const lift: V3 = [x, 0.2, -0.56];
    down.push({ limb, from: leave + 0.1, to: leave + 0.4, moves: [[leave + 0.1, [x, 0.45, WWD_WALL + 0.05]], [leave + 0.25, lift], [leave + 0.4, [x, 0.03, -0.35]]], flat: false });
  }
  for (let j = 1; j <= 3; j++) {
    const T = WWD_T1 + (j - 1) * 0.8;
    down.push(wallHand('hL', T + 0.4, T + 0.8, WWD_LEVELS[j], WWD_TURN[j]));
    down.push(wallHand('hR', T + 0.8, T + 1.2, WWD_LEVELS[j], WWD_TURN[j]));
    // each hand travels down to its next spot with the palm kept on the wall (a short walk, no swing through it)
    for (const [limb, a] of [['hL', T], ['hR', T + 0.4]] as const) {
      const x = limb === 'hL' ? 0.2 : -0.2;
      down.push({ ...wallHand(limb, a, a + 0.4, 0, WWD_TURN[j]), at: undefined, moves: [[a, [x, WWD_LEVELS[j - 1], WWD_WALL + 0.03]], [a + 0.4, [x, WWD_LEVELS[j], WWD_WALL + 0.03]]] });
    }
  }
  const up = down.map((c) => ({
    ...c,
    from: wwdUp(c.to),
    to: wwdUp(c.from),
    ...(c.moves ? { moves: c.moves.map(([t, p]) => [wwdUp(t), p] as [number, V3]).reverse() } : {}),
  }));
  return [
    ...down,
    ...up,
    { limb: 'hL', from: T4 + 0.4, to: wwdUp(T4 + 0.4), at: [0.2, 0.03, -0.35], flat: true },
    { limb: 'hR', from: T4 + 0.8, to: wwdUp(T4 + 0.8), at: [-0.2, 0.03, -0.35], flat: true },
    { limb: 'fL', from: 0, to: wwdUp(0) + 0.4, at: [0.09, 0.08, 0], flat: true },
    { limb: 'fR', from: 0, to: wwdUp(0) + 0.4, at: [-0.09, 0.08, 0], flat: true },
  ];
}

const WALL_WALK: Motion[] = [
  {
    // back to a wall a step away: reach up and back, hands on the wall fingers down, and walk them down one at a
    // time into a bridge on the floor; then walk them back up the wall to standing
    id: 'wall-walk-down',
    name: 'Wall walk-down to a bridge',
    view: 90,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 6,
    props: [{ kind: 'wall', z: WWD_WALL }],
    keys: wallWalkKeys(),
    contacts: wallWalkContacts(),
  },
];
GROUND.push(...WALL_WALK);

// ---------------------------------------------------------------- squat to one-hand bridge

const OHB_FEET = 0.11;
const OHB_HAND: V3 = [-0.28, 0.03, -0.32];
const OHB_HAND_L: V3 = [0.16, 0.03, -0.35];
/** the left hand's sweep: up above the shoulder, then back over the head toward the floor */
const OHB_SWEEP: V3[] = [
  [0.3, 1.12, -0.45],
  [0.32, 0.5, -0.6],
];
/** low squat, heels down, arms forward for balance */
const OHB_SQUAT: Pose = pose(STAND, PALMS, sym({ hp: [102.8, 5.2, -5.5], kn: 131.9, an: 28, sh: [70, 10, 0], el: 20, hd: 0.3 }), {
  pos: [0, 0.46, -0.08],
  rot: [0, 22, 0, 0],
  sp: [10, 0, 0],
  ch: [8, 0, 0],
  nk: [-10, 0, 0],
});
/** sitting low and leaning back to the right: the right hand sets on the floor behind the hips, fingers turned in (as in the macaco's set) */
const OHB_SET: Pose = pose(OHB_SQUAT, {
  pos: [-0.04, 0.438, -0.06],
  rot: [0, -45, -24, -30],
  sp: [0, -8, 0],
  ch: [-4, -6, 0],
  nk: [-6, -6, -24],
  hpL: [34.8, -30, -19.3],
  knL: 126.3,
  anL: 24,
  hpR: [75.2, 43.5, 4.9],
  knR: 142.8,
  anR: 24,
  shL: [120, 40, 0],
  elL: 40,
  shR: [63.3, 139.6, 14.4],
  elR: 25.6,
  prR: 114.9,
  wrR: [66.4, -16.1],
});
/** the full bridge: the drop-back's, shifted a little toward the right hand */
const OHB_BRIDGE: Pose = (() => {
  const b = dropBackAt(1.3);
  return {
    ...b,
    pos: [b.pos![0] - 0.04, b.pos![1] - 0.02, b.pos![2] - 0.02],
    hpL: [-61, -4.5, 4.5],
    knL: 61,
    hpR: [-61, 1.7, -1.7],
    knR: 61,
    shR: [125, 150, 0],
    elR: 30,
    prR: 40,
    wrR: [90, 10],
    shL: [130, 56, -29],
    elL: 37,
  };
})();
/** the legs push the hips up over the right hand, the body turns back square, the left arm sweeps up over the head */
const OHB_PUSH: Pose = pose(mixPose(OHB_SET, OHB_BRIDGE, 0.55), {
  pos: [-0.05, 0.66, -0.0],
  rot: [0, -62, -14, -12],
  hpL: [-21.4, -6.4, -17.5],
  knL: 92.2,
  hpR: [-20.7, 7, 21.4],
  knR: 102.1,
  shR: [106.5, 159, -5.5],
  elR: 2.4,
  prR: 44.1,
  wrR: [90.4, 9.3],
  shL: [58, 70.6, 35.9],
  elL: 39.7,
  prL: 0,
  wrL: [20, 0],
});
const ONE_HAND_BRIDGE: Motion[] = [
  {
    // from a low squat the right hand reaches back to the floor, fingers turned in; the legs push the hips up and
    // the left arm sweeps over the head into a full bridge; then the same way back down to the squat
    id: 'one-hand-bridge',
    name: 'Squat to one-hand bridge',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 3,
    keys: [
      key(0, OHB_SQUAT, { hold: 0.3 }),
      key(0.9, OHB_SET),
      key(1.6, OHB_PUSH),
      key(2.3, OHB_BRIDGE, { hold: 1.0 }),
      key(4.0, OHB_PUSH),
      key(4.7, OHB_SET),
      key(5.6, OHB_SQUAT),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 5.6, at: [OHB_FEET, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 5.6, at: [-OHB_FEET, 0.08, 0], flat: true },
      // the right hand: fingers turned in toward the heels
      // the right hand reaches back and comes down onto the floor (and lifts off the same way)
      { limb: 'hR', from: 0.7, to: 0.9, moves: [[0.7, [-0.6, 0.25, -0.26]], [0.82, [-0.33, 0.13, -0.31]], [0.9, OHB_HAND]], flat: false },
      { limb: 'hR', from: 0.9, to: 4.7, at: OHB_HAND, flat: true, turn: 20 },
      { limb: 'hR', from: 4.7, to: 4.9, moves: [[4.7, OHB_HAND], [4.78, [-0.33, 0.13, -0.31]], [4.9, [-0.6, 0.25, -0.26]]], flat: false },
      // the left arm sweeps up and over the head and the hand comes down to the floor palm first
      { limb: 'hL', from: 1.6, to: 2.25, moves: [[1.6, OHB_SWEEP[0]], [1.95, OHB_SWEEP[1]], [2.25, OHB_HAND_L]], flat: false },
      { limb: 'hL', from: 2.25, to: 3.35, at: OHB_HAND_L, flat: true, turn: -10 },
      { limb: 'hL', from: 3.35, to: 4.0, moves: [[3.35, OHB_HAND_L], [3.65, OHB_SWEEP[1]], [4.0, OHB_SWEEP[0]]], flat: false },
    ],
  },
];
GROUND.push(...ONE_HAND_BRIDGE);

// ---------------------------------------------------------------- sideways leg swings

/** facing a wall, both palms on it at shoulder height, standing on the right leg: the relaxed left leg swings out to the side and back across in front of the standing leg */
const SLS_BASE: Pose = pose(STAND, {
  pos: [-0.03, 0.972, 0],
  rot: [0, 4, 0, 0],
  shL: [69.5, 16.2, 2.8],
  elL: 37.2,
  shR: [67.1, 9.3, 6.8],
  elR: 41.9,
  prL: 0,
  prR: 0,
  wrL: [70, 0],
  wrR: [70, 0],
});
const SLS_OUT: Pose = pose(SLS_BASE, { hpL: [58, 90, 0], knL: 4, anL: -8, sp: [0, -5, 0] });
const SLS_MID: Pose = pose(SLS_BASE, { hpL: [6, 20, 0], knL: 22, anL: 6 });
const SLS_IN: Pose = pose(SLS_BASE, { hpL: [32, -60, 0], knL: 8, anL: -10, sp: [0, 3, 0] });
const SIDE_LEG_SWING: Motion[] = [
  {
    id: 'side-leg-swing',
    name: 'Sideways leg swings',
    view: 200,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 0,
    props: [{ kind: 'wall', z: 0.56 }],
    keys: [key(0, SLS_OUT, { hold: 0.15 }), key(0.8, SLS_MID), key(1.6, SLS_IN, { hold: 0.15 }), key(2.4, SLS_MID), key(3.2, SLS_OUT)],
    contacts: [
      { limb: 'fR', from: 0, to: 3.2, at: [-0.15, 0.08, -0.07], flat: true },
      // palms flat on the wall at shoulder height, fingers up
      { limb: 'hL', from: 0, to: 3.2, at: [0.25, 1.36, 0.53], flat: true, face: [0, 0, -1] },
      { limb: 'hR', from: 0, to: 3.2, at: [-0.25, 1.36, 0.53], flat: true, face: [0, 0, -1] },
    ],
  },
];
GROUND.push(...SIDE_LEG_SWING);
