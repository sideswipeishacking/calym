import { GRIP, key, mirror, PALMS, pose, STAND, sym } from '../kit.ts';
import type { Contact, Motion, Pose } from '../types';

/*
 * Push-ups, dips and the planche family. Poses were placed with the rig's own forward kinematics:
 * straight arms keep the shoulder 0.54 m from the wrist, planted feet keep the balls of the feet on
 * the same spot, and every hold keeps the centre of mass over the hands.
 */

/** both hands flat on the floor (wrists at ±x, z), fingers turned out by `turn` degrees */
const hands = (from: number, to: number, x: number, z: number, turn: number, y = 0.03): Contact[] => [
  { limb: 'hL', from, to, at: [x, y, z], flat: true, turn },
  { limb: 'hR', from, to, at: [-x, y, z], flat: true, turn },
];
/** both kneecaps resting on the floor at z (knee push-ups and other kneeling work) */
const knees = (from: number, to: number, z: number, x = 0.092): Contact[] => [
  { limb: 'kL', from, to, at: [x, 0.055, z], y: 'floor' },
  { limb: 'kR', from, to, at: [-x, 0.055, z], y: 'floor' },
];
/** both feet on the balls (or tops) of the toes: at ball position [±x, z], or where the pose puts them at `from` */
const toes = (from: number, to: number, ball?: [number, number]): Contact[] =>
  ball
    ? [
        { limb: 'fL', from, to, at: [ball[0], 0.022, ball[1]], y: 'floor', on: 'toes' },
        { limb: 'fR', from, to, at: [-ball[0], 0.022, ball[1]], y: 'floor', on: 'toes' },
      ]
    : [{ limb: ['fL', 'fR'], from, to, y: 'floor', on: 'toes' }];

/** prone plank on straight arms, hands under the shoulders, on the toes */
export const PLANK_TOP: Pose = pose(PALMS, sym({ sh: [77.3, 11.3, 18.9], el: 0, wr: [0, 0], sc: [0, 8], hp: [0, 0, 0], kn: 0, an: -11.5, to: 70 }), {
  pos: [0, 0.464, -0.438],
  rot: [0, 71.3, 0, 0],
  sp: [3, 0, 0],
  ch: [2, 0, 0],
  nk: [-8, 0, 0],
});

/** bottom of a push-up: chest a few centimetres off the floor, elbows back at about 45 degrees */
export const PLANK_LOW: Pose = pose(PLANK_TOP, sym({ an: 7.8, sh: [20, 0, 30], el: 100, sc: [0, -6] }), {
  pos: [0, 0.22, -0.401],
  rot: [0, 87.3, 0, 0],
});

// ---------------------------------------------------------------- planche family
// hands flat at x ±0.2, z 0, fingers turned out about 45 degrees

/** plank with the hands under the shoulders and the heels pushed back over the balls of the feet */
export const PL_PLANK: Pose = pose(PALMS, sym({ sh: [72.3, 9.8, 11.3], el: 0, sc: [0, 8], hp: [0, 0, 0], kn: 0, an: 2.9, to: 64 }), {
  pos: [0, 0.466, -0.407],
  rot: [0, 71.6, 0, 0],
  sp: [3, 0, 0],
  ch: [2, 0, 0],
  nk: [-8, 0, 0],
});
/** the same plank pushed tall: shoulder blades spread, upper back slightly round, pelvis tucked */
export const PL_PRO: Pose = pose(PL_PLANK, sym({ an: 4.7, sc: [-4, 24], sh: [83.8, 27.4, -3], to: 60 }), { pos: [0, 0.521, -0.443], rot: [0, 67.8, 0, 0], sp: [7, 0, 0], ch: [9, 0, 0], nk: [-2, 0, 0] });
/** planche lean: up on the tips of the toes, shoulders about 10 cm past the wrists, arms locked */
export const PL_LEAN: Pose = pose(PL_PRO, sym({ sh: [68.7, 29.7, 2.2], an: -31.9, to: 92, sc: [-6, 24] }), { pos: [0, 0.492, -0.342], rot: [0, 68.2, 0, 0], sp: [4, 0, 0], ch: [6, 0, 0], nk: [-6, 0, 0] });
/** bottom of a pseudo planche push-up: chest low, shoulders far ahead of the hands, elbows brushing the ribs */
/** the two ends of a lean rock: shoulders 2 cm behind the wrists, and 13 cm ahead of them on the tips of the toes */
const ROCK_BACK: Pose = pose(PL_PLANK, sym({ sh: [78.1, 9.6, 13.3], an: 24.1 }), { pos: [0, 0.462, -0.468], rot: [0, 71.1, 0, 0] });
const ROCK_FWD: Pose = pose(PL_LEAN, sym({ sh: [63.9, 30.5, 2.6], an: -54, to: 95 }), { pos: [0, 0.474, -0.308], rot: [0, 66.8, 0, 0] });
export const PPP_LOW: Pose = pose(PL_LEAN, sym({ sh: [12, 0, 30], el: 100, sc: [-2, 0], an: -14, to: 95 }), { pos: [0, 0.22, -0.28], rot: [0, 86, 0, 0], sp: [2, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0] });

/** straight planche arms: locked, shoulder blades pushed apart and down */
const PL_ARMS = (e: number): Pose => sym({ sh: [e, 0, 14], el: 0, sc: [-8, 26], wr: [0, 0], hd: 0 });
/** crouched with the hands on the floor, shoulders over the wrists, on the balls of the feet */
export const CROUCH: Pose = pose(PALMS, PL_ARMS(64), sym({ sh: [85.9, 16.1, 1.4], sc: [0, 14], hp: [129, 0, 0], kn: 136, an: -14, to: 75 }), {
  pos: [0, 0.519, -0.421],
  rot: [0, 65.2, 0, 0],
  sp: [14, 0, 0],
  ch: [10, 0, 0],
  nk: [-22, 0, 0],
});
/** rocked forward until the feet go light: weight over the hands, toes still touching */
export const TUCK_LIFT: Pose = pose(PL_ARMS(46), sym({ sh: [68.6, 32.8, 1.6], hp: [98, 0, 0], kn: 118, an: -24, to: 90 }), { pos: [0, 0.529, -0.123], rot: [0, 72.1, 0, 0], sp: [16, 0, 0], ch: [13, 0, 0], nk: [-14, 0, 0] });
/** tuck planche: knees to the chest, hips at shoulder height, back rounded, arms locked */
export const TUCK_PL: Pose = pose(PL_ARMS(42), sym({ sh: [71.7, 32.2, 2.5], hp: [132, 0, 0], kn: 142, an: -40, to: 36 }), { pos: [0, 0.531, -0.163], rot: [0, 67.3, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], nk: [-14, 0, 0] });
/** on the way from tuck to advanced tuck: knees pass under the hips with the hips lifted */
export const ADV_MID: Pose = pose(PL_ARMS(44), sym({ el: 14, sh: [62.5, 37.5, 1], hp: [80, 0, 0], kn: 128, an: -40, to: 30 }), { pos: [0, 0.564, -0.061], rot: [0, 88.7, 0, 0], sp: [10, 0, 0], ch: [9, 0, 0], nk: [-14, 0, 0] });
/** advanced tuck: flat back, hips open, knees bent behind and below the hips */
export const ADV_PL: Pose = pose(PL_ARMS(42), sym({ sh: [43.6, 39.6, 5.1], hp: [38, 0, 0], kn: 70, an: -40, to: 30 }), { pos: [0, 0.423, -0.01], rot: [0, 84.8, 0, 0], sp: [4, 0, 0], ch: [5, 0, 0], nk: [-14, 0, 0] });
/** straddle planche: legs wide and straight, hips level with the shoulders */
export const STR_PL: Pose = pose(PL_ARMS(40), sym({ sh: [34.8, 43.9, 6.3], hp: [44, 108, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.374, -0.016], rot: [0, 81.8, 0, 0], sp: [1, 0, 0], ch: [2, 0, 0], nk: [-14, 0, 0] });
/** deep straddle lean with the feet still down on the tops of the toes */
export const STR_LEAN: Pose = pose(STR_PL, sym({ sh: [26.3, 50.8, 7.1], hp: [44, 96, 0], an: -60, to: -54 }), { pos: [0, 0.3, -0.042], rot: [0, 66.2, 0, 0] });
/** full planche: one straight line from shoulders to toes, level with the floor */
export const FULL_PL: Pose = pose(PL_ARMS(40), sym({ sh: [28.8, 48.3, 6.9], hp: [-10, 0, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.329, 0.015], rot: [0, 82.1, 0, 0], sp: [1, 0, 0], ch: [1, 0, 0], nk: [-14, 0, 0] });
/** deep planche lean, legs together, feet down on the tops of the toes */
export const FULL_LEAN: Pose = pose(FULL_PL, sym({ sh: [28.5, 48.6, 6.9], hp: [0, 0, 0], an: -62, to: -43 }), { pos: [0, 0.326, -0.022], rot: [0, 74.7, 0, 0] });
/** bent-arm planche: body level and low, elbows bent against the hips */
const BAP: Pose = pose(PALMS, sym({ sh: [10, 0, 30], el: 85, sc: [-6, 4], hp: [-6, 0, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.272, 0.01], rot: [0, 88.4, 0, 0], sp: [1, 0, 0], ch: [1, 0, 0], nk: [-18, 0, 0] });
const BAP_START: Pose = pose(BAP, sym({ hp: [0, 0, 0], an: -62, to: -38 }), { pos: [0, 0.226, -0.06], rot: [0, 79.9, 0, 0] });

// ---------------------------------------------------------------- balances on bent arms

/** frog stand: knees resting on the backs of the bent elbows, hips high, head forward, feet tucked behind */
export const CROW: Pose = pose(PALMS, sym({ sh: [60, 0, 10], el: 90, sc: [-4, 16], hp: [131.5, 27.3, -45], kn: 128, an: -40, to: 0 }), {
  pos: [0, 0.734, -0.048],
  rot: [0, 121.2, 0, 0],
  sp: [12.3, 0, 0],
  ch: [16, 0, 0],
  nk: [-40, 0, 0],
});
/** deep squat on the balls of the feet, hands down, knees pressed against the elbows, weight still back */
export const CROW_SQUAT: Pose = pose(CROW, sym({ hp: [131.4, 27.3, -45], kn: 131.6, an: -22, to: 92 }), { pos: [0, 0.54, -0.334], rot: [0, 69.7, 0, 0], nk: [-30, 0, 0] });
/** leaning in: weight into the hands, toes just touching */
export const CROW_LIGHT: Pose = pose(CROW, sym({ kn: 128, an: 0, to: 92 }), { pos: [0, 0.65, -0.2], rot: [0, 95, 0, 0], nk: [-36, 0, 0] });

/** elbow lever: body level, balanced on the elbows dug into the belly, fingers turned back */
export const ELBOW_LEVER: Pose = pose(PALMS, { shL: [15.4, -39.7, -18.1], shR: [15.4, -39.7, -18.1], elL: 67, elR: 67, scL: [-6, 10], scR: [-6, 10] }, sym({ hp: [0, 0, 0], kn: 0, an: -40, to: 0 }), {
  pos: [0, 0.344, 0],
  rot: [0, 92.8, 0, 0],
  sp: [2, 0, 0],
  ch: [2, 0, 0],
  nk: [-24, 0, 0],
});
/** set up for the lever: elbows in, toes still on the floor */
export const ELBOW_SET: Pose = pose(ELBOW_LEVER, sym({ an: -20, to: 70 }), { pos: [0, 0.309, -0.013], rot: [0, 80.3, 0, 0], nk: [-10, 0, 0] });

// ---------------------------------------------------------------- dips
// parallel bars along z at x ±0.26; wrists 5 cm above the grip

const DIP_H = 1.35;
/** both hands gripping the dip bars */
const bars = (from: number, to: number, h = DIP_H): Contact[] => [
  { limb: 'hL', from, to, at: [0.26, h + 0.05, 0] },
  { limb: 'hR', from, to, at: [-0.26, h + 0.05, 0] },
];
/** straight-arm support: shoulders pushed down away from the ears, legs together and still */
export const DIP_TOP: Pose = pose(STAND, GRIP, sym({ sh: [20.4, 84.9, -0.3], el: 0, pr: 0, sc: [-12, 4], hp: [10, 0, 0], kn: 12, an: -30, hd: 0.9 }), {
  pos: [0, 1.513, -0.02],
  rot: [0, 4, 0, 0],
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [4, 0, 0],
});
/** halfway down: chest tipping forward, elbows travelling back */
export const DIP_MID: Pose = pose(DIP_TOP, sym({ sh: [30, 160, 4], el: 50, sc: [-4, 0], hp: [16, 0, 0], kn: 16 }), { pos: [0, 1.376, -0.026], rot: [0, 13, 0, 0], sp: [3, 0, 0], ch: [2, 0, 0], nk: [5, 0, 0] });
/** bottom: upper arms level with the floor, chest forward, elbows back */
export const DIP_LOW: Pose = pose(DIP_TOP, sym({ sh: [58, 172, 8], el: 98, sc: [4, -6], hp: [24, 0, 0], kn: 22 }), { pos: [0, 1.226, -0.042], rot: [0, 24, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0], nk: [6, 0, 0] });
/** support with the shoulders let up toward the ears (the bottom of a support shrug) */
const DIP_SINK: Pose = pose(DIP_TOP, sym({ sh: [-7.7, 114.8, -2.8], sc: [16, 2] }), { pos: [0, 1.44, -0.02], nk: [8, 0, 0] });

// support hold on low bars: stand, jump to straight arms, hold, step back down
const SUP_H = 1.0;
export const SUP_TOP: Pose = pose(DIP_TOP, sym({ sh: [20.2, 89.5, -0.4], hp: [12, 0, 0], kn: 64 }), { pos: [0, 1.162, -0.004] });
export const SUP_STAND: Pose = pose(STAND, GRIP, sym({ sh: [34, 150, 0], el: 95, pr: 0, sc: [6, 0], hd: 0.9 }), { pos: [0, 0.975, -0.04] });
export const SUP_DIP: Pose = pose(SUP_STAND, sym({ hp: [40, 0, 0], kn: 62, an: 24, sh: [40, 160, 0], el: 105 }), { pos: [0, 0.858, -0.012], rot: [0, 12, 0, 0], sp: [6, 0, 0] });
export const SUP_DRIVE: Pose = pose(SUP_STAND, sym({ hp: [16, 0, 0], kn: 24, an: -20, to: 34, sh: [24, 120, 0], el: 60, sc: [0, 2] }), { pos: [0, 1.036, 0.032], rot: [0, 6, 0, 0], sp: [3, 0, 0] });
/** feet flat beside each other between the bars: ankles, and balls of the feet for the push-off */
const SUP_FEET = { ankle: [0.1, -0.054] as [number, number], ball: [0.095, 0.091] as [number, number] };
const feetFlat = (from: number, to: number, a: [number, number]): Contact[] => [
  { limb: 'fL', from, to, at: [a[0], 0.08, a[1]], y: 'floor', flat: true },
  { limb: 'fR', from, to, at: [-a[0], 0.08, a[1]], y: 'floor', flat: true },
];

// ---------------------------------------------------------------- push-up variants
// every pose below was solved with the rig's forward kinematics: straight arms keep the shoulder 0.535 m
// from the wrist, the balls of the feet (or the knees) stay on one spot through the rep

/** one rep: top → slow lowering → short pause → press, the top held for a breath */
function rep(id: string, name: string, top: Pose, low: Pose, contacts: (end: number) => Contact[], o: { view?: number; tilt?: number; down?: number; up?: number; pause?: number; props?: Motion['props'] } = {}): Motion {
  const down = o.down ?? 1.15;
  const up = o.up ?? 0.95;
  const pause = o.pause ?? 0.15;
  const end = 0.35 + down + pause + up;
  return {
    id,
    name,
    view: o.view ?? 66,
    tilt: o.tilt,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: o.props,
    keys: [key(0, top, { hold: 0.35 }), key(0.35 + down, low, { hold: pause }), key(end, top)],
    contacts: contacts(end),
  };
}
/** both hands flat, explicit positions (for uneven hand placements) */
const handAt = (from: number, to: number, l: [number, number, number], r: [number, number, number], turn = 8): Contact[] => [
  { limb: 'hL', from, to, at: l, flat: true, turn },
  { limb: 'hR', from, to, at: r, flat: true, turn },
];

// wide hands (±0.42), fingers turned out
export const WIDE_TOP: Pose = pose(PLANK_TOP, sym({ an: -10.3, sh: [79.3, 34.1, 5.3], el: 0 }), { pos: [0, 0.429, -0.453], rot: [0, 73.6, 0, 0] });
export const WIDE_LOW: Pose = pose(WIDE_TOP, sym({ an: -9.8, sh: [14, 62, 25], el: 95, sc: [0, -6] }), { pos: [0, 0.168, -0.378], rot: [0, 89.4, 0, 0] });
// close grip (±0.12), elbows brushing the ribs
export const CLOSE_TOP: Pose = pose(PLANK_TOP, sym({ an: -11.7, sh: [76.5, 4.3, 13.4], el: 0 }), { pos: [0, 0.464, -0.449], rot: [0, 71.3, 0, 0] });
export const CLOSE_LOW: Pose = pose(CLOSE_TOP, sym({ an: -9.9, sh: [22, 0, 8], el: 108, sc: [0, -6] }), { pos: [0, 0.182, -0.362], rot: [0, 88.6, 0, 0] });
// diamond: hands together under the chest, fingers turned in
export const DIA_TOP: Pose = pose(PLANK_TOP, sym({ an: -15.5, sh: [68, -0.3, 36.6], el: 0 }), { pos: [0, 0.457, -0.363], rot: [0, 71.6, 0, 0] });
export const DIA_LOW: Pose = pose(DIA_TOP, sym({ an: -10.1, sh: [12, 40, 58], el: 112, sc: [0, -4] }), { pos: [0, 0.202, -0.292], rot: [0, 87.4, 0, 0] });
// archer: hands very wide (±0.56), feet a little apart; the low shifts over the bending arm, the other arm stays long
export const ARCH_TOP: Pose = pose(PALMS, sym({ sh: [83.5, 52, -3.5], el: 0, sc: [0, 8], hp: [8, 90, 0], kn: 0, an: -9.5, to: 70 }), {
  pos: [0, 0.363, -0.46],
  rot: [0, 77.7, 0, 0],
  sp: [3, 0, 0],
  ch: [2, 0, 0],
  nk: [-8, 0, 0],
});
export const ARCH_LOW: Pose = pose(
  ARCH_TOP,
  { shL: [14, 50, 20], elL: 100, shR: [92.4, 84.2, 0], elR: 0, scL: [0, -4], scR: [0, 10], hpL: [-1.6, 90, 0], hpR: [18.9, 90, 0], anL: 29.8, anR: 13 },
  { pos: [0.159, 0.211, -0.511], rot: [0, 87.9, 0, 0], sp: [3, -5.7, 0], ch: [2, 6, 0] },
);
// one-arm: feet wide, the working hand under the chest, the free hand on the lower back
export const OA_TOP: Pose = pose(PALMS, sym({ sc: [0, 8], hp: [22, 90, -10], kn: 0, an: -11.2, to: 70 }), { shL: [76.8, 0.9, 12.6], elL: 0, shR: [30, 150, 70], elR: 95, prR: 40 }, {
  pos: [-0.001, 0.449, -0.478],
  rot: [0, 70.6, 0, 0],
  sp: [3, -13, 0],
  ch: [2, 0, 0],
  nk: [-8, 0, 0],
});
export const OA_LOW: Pose = pose(OA_TOP, sym({ an: -10 }), { shL: [24, 20, 10], elL: 105, scL: [0, -4] }, { pos: [-0.001, 0.236, -0.4], rot: [0, 84.9, 0, 0], sp: [3, -11.8, 0] });
/** the free hand out to the side on its fingertips (pinned with on: 'fingers') */
const ASSIST: Pose = { shR: [50, 80, 0], elR: 10, prR: 0, wrR: [70, 0], hdR: 0.2 };
// incline one-arm: the hand on a counter-high surface (0.9 m), feet wide
const OAI_H = 0.9;
const OAI_TOP: Pose = pose(OA_TOP, { shL: [68.6, -1.8, 9], elL: 0 }, sym({ an: -6, to: 60 }), { pos: [0.006, 0.906, -0.572], rot: [0, 22, 0, 0], sp: [3, -14, 0], nk: [-10, 0, 0] });
const OAI_LOW: Pose = pose(OAI_TOP, sym({ an: 16.4 }), { shL: [36, 20, 10], elL: 105, scL: [0, -4] }, { pos: [0.006, 0.79, -0.402], rot: [0, 36.6, 0, 0], sp: [3, -12.9, 0] });
// scapula push-up: arms locked, only the shoulder blades move
const SCAP_IN: Pose = pose(PLANK_TOP, sym({ sh: [73.2, -16.6, 42], sc: [2, -20], an: -9.6 }), { pos: [0, 0.402, -0.415], rot: [0, 75.4, 0, 0], ch: [-4, 0, 0], sp: [2, 0, 0], nk: [-6, 0, 0] });
const SCAP_OUT: Pose = pose(PLANK_TOP, sym({ sh: [84.1, 33.5, -3.9], sc: [-4, 28], an: -19.9 }), { pos: [0, 0.513, -0.445], rot: [0, 67.8, 0, 0], ch: [10, 0, 0], sp: [4, 0, 0], nk: [-4, 0, 0] });
// knee push-up: kneecaps on the floor, shins up, one line from knees to head
/** where the kneecaps rest in every knee push-up pose */
const KNEE_Z = -0.779;
const KNEE_TOP: Pose = pose(PLANK_TOP, sym({ sh: [56.2, 10.2, 19.6], hp: [-4, 0, 0], kn: 105, an: -30, to: 0 }), { pos: [0, 0.334, -0.369], rot: [0, 53.5, 0, 0] });
const KNEE_LOW: Pose = pose(KNEE_TOP, sym({ sh: [20, 0, 30], el: 100, sc: [0, -6] }), { pos: [0, 0.103, -0.296], rot: [0, 81.3, 0, 0] });
const KNEE_AIR: Pose = pose(KNEE_TOP, sym({ sh: [69, -1, 20], el: 30, wr: [40, 0] }), { pos: [0, 0.392, -0.426], rot: [0, 43.2, 0, 0] });
const KNEE_PRESS: Pose = pose(KNEE_TOP, sym({ sh: [56.4, 10.2, 20], el: 0, wr: [70, 0] }), { pos: [0, 0.342, -0.384], rot: [0, 50.9, 0, 0] });
// incline push-up: hands on a box top (0.45 m), shoulders a little behind the hands at the top
const INC_H = 0.45;
export const INC_TOP: Pose = pose(PLANK_TOP, sym({ sh: [66, 10, 13.8], el: 0, an: -3.5, to: 60 }), { pos: [0, 0.753, -0.479], rot: [0, 50.2, 0, 0], nk: [-12, 0, 0] });
export const INC_LOW: Pose = pose(INC_TOP, sym({ sh: [32, 0, 30], el: 100, sc: [0, -6], an: 5.9 }), { pos: [0, 0.486, -0.295], rot: [0, 70.2, 0, 0] });
const INC_AIR: Pose = pose(INC_TOP, sym({ kn: 13, an: 7.2, sh: [67, 8, 20], el: 10, wr: [70, 0] }), { pos: [0, 0.824, -0.595], rot: [0, 36.6, 0, 0] });
const INC_PRESS: Pose = pose(INC_TOP, sym({ kn: 13, an: 7.2, sh: [68.5, 9.9, 20], el: 0, wr: [70, 0] }), { pos: [0, 0.747, -0.495], rot: [0, 44.1, 0, 0] });
/** landing on the box: elbows and knees soft */
const INC_CATCH: Pose = pose(INC_TOP, sym({ an: 3.7, el: 16, kn: 8, wr: [70, 0] }), { pos: [0, 0.73, -0.468], rot: [0, 48.2, 0, 0] });
// wall push-up: hands on the wall at shoulder height, feet flat about 1.1 m away
const WALL_Z = 0.45;
const WALL_TOP: Pose = pose(STAND, PALMS, sym({ sh: [112, 5.3, 0.2], el: 0, wr: [80, 0], an: 18, kn: 0 }), { pos: [0, 0.903, -0.322], rot: [0, 23.9, 0, 0], sp: [2, 0, 0], nk: [-4, 0, 0] });
const WALL_LOW: Pose = pose(WALL_TOP, sym({ sh: [70, 40, 30], el: 105, sc: [0, -6], an: 32 }), { pos: [0, 0.766, -0.105], rot: [0, 39.4, 0, 0], nk: [-14, 0, 0] });
// deep push-up on parallettes: the chest sinks below the hands
const DEEP_TOP: Pose = pose(PLANK_TOP, GRIP, sym({ an: -12.6, sh: [70, 15.5, -5.6], el: 0, pr: 0, wr: [10, 0], hd: 0.9 }), { pos: [0, 0.562, -0.431], rot: [0, 64.8, 0, 0] });
const DEEP_LOW: Pose = pose(DEEP_TOP, sym({ an: -10.1, sh: [-2, 0, 40], el: 118, sc: [0, -8] }), { pos: [0, 0.151, -0.286], rot: [0, 90.4, 0, 0], nk: [-24, 0, 0] });
// explosive push-ups: the body pivots on the toes while the hands are off the floor
const AIR_BODY = sym({ an: -6, to: 66, kn: 4 });
const EXPL_AIR: Pose = pose(PLANK_TOP, AIR_BODY, sym({ kn: 13, an: 7.2, sh: [83, 11, 20], el: 8, wr: [70, 0] }), { pos: [0, 0.518, -0.504], rot: [0, 61.9, 0, 0] });
/** the clap: palms meet under the chest, fingers forward */
const CLAP_AIR: Pose = pose(PLANK_TOP, AIR_BODY, sym({ kn: 13, an: 7, sh: [66.5, -13.6, 5], el: 42, wr: [15, 0] }), { pos: [0, 0.558, -0.529], rot: [0, 59.1, 0, 0] });
const CHEST_AIR: Pose = pose(PLANK_TOP, AIR_BODY, sym({ kn: 13, an: 7.2, sh: [40, 30, 70], el: 130, wr: [0, 0] }), { pos: [0, 0.597, -0.557], rot: [0, 56.2, 0, 0] });
const HIP_AIR: Pose = pose(PLANK_TOP, AIR_BODY, sym({ kn: 13, an: 7.3, sh: [12, 20, 0], el: 10, wr: [0, 0] }), { pos: [0, 0.663, -0.611], rot: [0, 51.2, 0, 0] });
const BACK_AIR: Pose = pose(PLANK_TOP, AIR_BODY, sym({ kn: 13, an: 6.9, sh: [34, 172, 30], el: 20, wr: [0, 0] }), { pos: [0, 0.702, -0.647], rot: [0, 47.9, 0, 0] });
/** soft catch after a flight: elbows give a little */
const CATCH: Pose = pose(PLANK_TOP, sym({ an: -5, el: 50, sh: [61.6, 31.5, 20], wr: [70, 0], kn: 8 }), { pos: [0, 0.409, -0.421], rot: [0, 71.2, 0, 0] });
/** arms locked at the top, wrists set so the hands leave the floor flat */
const PRESS: Pose = pose(PLANK_TOP, AIR_BODY, sym({ kn: 13, an: 7.1, sh: [80.5, 11.2, 20], wr: [70, 0] }), { pos: [0, 0.452, -0.468], rot: [0, 66.4, 0, 0] });
// whole-body flights from the bottom of a push-up
const LAUNCH: Pose = PRESS;
const FLY: Pose = pose(PLANK_TOP, sym({ sh: [84, 11, 20], el: 14, an: -20, to: 30, kn: 4, wr: [70, 0] }), { rot: [0, 86, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0] });
const SUPERMAN: Pose = pose(FLY, sym({ sh: [172, 0, 0], el: 0, sc: [12, 6], hp: [-6, 0, 0], an: -45 }), { rot: [0, 88, 0, 0], sp: [-8, 0, 0], ch: [-8, 0, 0], nk: [-16, 0, 0] });

// ---------------------------------------------------------------- bench dips and triceps extension
// box behind the figure (near edge at z −0.25), hands on its edge, fingers forward
const BENCH_Z = -0.475;
const BENCH_HANDS: [number, number] = [0.2, -0.285];
const BENCH_ARMS = sym({ sh: [30, 180, 0], el: 0, wr: [80, 0], sc: [-8, -4], pr: 0, hd: 0.55 });
const BD_TOP: Pose = pose(STAND, PALMS, sym({ sh: [20, 148.2, 3.3], hp: [80, 0, 0], kn: 88, an: 0, to: 0 }), BENCH_ARMS, { pos: [0, 0.577, -0.108], rot: [0, -7.3, 0, 0], sp: [2, 0, 0], nk: [4, 0, 0] });
const BD_LOW: Pose = pose(BD_TOP, sym({ sh: [62, 180, 0], el: 92, sc: [6, -8], hp: [129.7, 0, 0], kn: 126.7 }), { pos: [0, 0.268, -0.035], rot: [0, -1.1, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0] });
const BDS_TOP: Pose = pose(BD_TOP, sym({ sh: [29.6, 158.3, 3.3], hp: [43.7, 0, 0], kn: 0, an: 10 }), { pos: [0, 0.581, -0.024], rot: [0, -14.5, 0, 0] });
const BDS_LOW: Pose = pose(BD_LOW, sym({ hp: [91, 0, 0], kn: 0, an: 10 }), { pos: [0, 0.277, -0.115], rot: [0, 11.1, 0, 0] });
const BDE_TOP: Pose = pose(BD_TOP, sym({ sh: [24.4, 153.8, 3.3], hp: [78, 0, 0], kn: 0, an: 10 }), { pos: [0, 0.584, -0.072], rot: [0, -12.1, 0, 0] });
const BDE_LOW: Pose = pose(BD_LOW, sym({ hp: [107.1, 0, 0], kn: 0, an: 10 }), { pos: [0, 0.268, -0.006], rot: [0, -4.5, 0, 0] });
// triceps extension on a low bar (0.8 m): the body stays straight, only the elbows bend
const TRI_BAR = 0.8;
const TRI_TOP: Pose = pose(PLANK_TOP, GRIP, sym({ sh: [127.2, 11, -13], el: 0, an: -0.1, to: 60, pr: 84, wr: [0, 0], hd: 0.9 }), { pos: [0, 0.748, -0.978], rot: [0, 50.3, 0, 0], nk: [-10, 0, 0] });
/** bottom: the head drops just under and behind the bar, elbows pointing down */
const TRI_LOW: Pose = pose(TRI_TOP, sym({ sh: [118.4, 20.8, -32.7], el: 125, sc: [8, 10], an: -20, pr: 91 }), { pos: [0, 0.516, -0.736], rot: [0, 67.6, 0, 0], nk: [14, 0, 0] });
/** the overhand grip turns around the bar with the forearm: the wrist goes from above and behind the bar to right under it */
const triHand = (limb: 'hL' | 'hR'): Contact => {
  const at = (y: number, z: number): [number, number, number] => [limb === 'hL' ? 0.16 : -0.16, y, z];
  const [top, mid, low] = [at(0.853, -0.067), at(0.772, -0.081), at(0.716, -0.016)];
  return { limb, from: 0, to: 2.65, moves: [[0.35, top], [1.0, mid], [1.5, low], [1.65, low], [2.1, mid], [2.65, top]] };
};

/** pelvis position and body angles part way from a to b (for an in-between key) */
const between = (a: Pose, b: Pose, f: number): Pose => {
  const mix = (u: number[], v: number[]) => u.map((x, i) => +(x + (v[i] - x) * f).toFixed(3));
  return { pos: mix(a.pos!, b.pos!) as Pose['pos'], rot: mix(a.rot!, b.rot!) as Pose['rot'] };
};
/** slow lowering, a fast press that throws the hands off the floor (the body pivots on the toes or knees), a soft catch */
function explosive(id: string, name: string, air: Pose, airtime = 0.32, o: { top?: Pose; low?: Pose; press?: Pose; catch?: Pose; y?: number; knees?: boolean; props?: Motion['props'] } = {}): Motion {
  const top = o.top ?? PLANK_TOP;
  const low = o.low ?? PLANK_LOW;
  const t1 = 1.76;
  const t2 = 1.88;
  const t3 = t2 + airtime / 2;
  const t4 = t2 + airtime;
  const end = t4 + 0.75;
  const x = o.knees || o.y ? 0.2 : 0.215;
  const z = o.knees || o.y ? 0 : 0.02;
  const y = o.y ?? 0.03;
  const catchPose = o.catch ?? (o.top ? pose(top, sym({ el: 16, wr: [70, 0] })) : CATCH);
  return {
    id,
    name,
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: o.props,
    keys: [
      key(0, top, { hold: 0.3 }),
      key(1.35, low, { hold: 0.08 }),
      key(t1, catchPose),
      key(t2, o.press ?? PRESS),
      key(t3, air),
      key(t3 + (t4 - t3) * 0.55, between(air, catchPose, 0.5), sym({ sh: [45, 25, 20], el: 45, wr: [60, 0] })),
      key(t4, catchPose),
      key(end, top),
    ],
    contacts: [...hands(0, t1, x, z, 8, y), ...hands(t4, end, x, z, 8, y), ...(o.knees ? knees(0, end, KNEE_Z) : toes(0, end))],
  };
}
/** in-air keys between take-off pose a and landing pose b: the pelvis follows a parabola rising `rise` above the line */
const airKeys = (t2: number, t4: number, a: Pose, b: Pose, rise: number, inAir: Pose[]) =>
  inAir.map((p, i) => {
    const u = (i + 1) / (inAir.length + 1);
    const pa = a.pos!;
    const pb = b.pos!;
    const pos: Pose['pos'] = [0, +(pa[1] + (pb[1] - pa[1]) * u + 4 * rise * u * (1 - u)).toFixed(3), +(pa[2] + (pb[2] - pa[2]) * u).toFixed(3)];
    return key(+(t2 + (t4 - t2) * u).toFixed(3), p, { pos });
  });
/** a whole-body flight from the bottom of a push-up: hands and feet leave together and land together */
function flight(id: string, name: string, inAir: Pose[], rise = 0.2): Motion {
  const t2 = 1.62;
  const t4 = t2 + 2 * Math.sqrt((2 * rise) / 9.81);
  const end = t4 + 0.8;
  return {
    id,
    name,
    view: 75,
    tilt: 6,
    loop: 'cycle',
    speed: 0.5,
    still: 1,
    keys: [
      key(0, PLANK_TOP, { hold: 0.3 }),
      key(1.3, PLANK_LOW),
      key(t2 - 0.12, CATCH),
      key(t2, LAUNCH),
      ...airKeys(t2, t4, LAUNCH, CATCH, rise, inAir),
      key(t4, CATCH),
      key(end, PLANK_TOP),
    ],
    contacts: [
      ...hands(0, t2 - 0.12, 0.215, 0.02, 8),
      ...toes(0, t2 - 0.04, [0.092, -1.33]),
      ...hands(t4, end, 0.215, 0.02, 8),
      ...toes(t4, end, [0.092, -1.33]),
    ],
  };
}
/** hands on the bench edge behind the hips, fingers forward */
const benchHands = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: [BENCH_HANDS[0], 0.48, BENCH_HANDS[1]], y: 'surface', flat: true, yaw: 0 },
  { limb: 'hR', from, to, at: [-BENCH_HANDS[0], 0.48, BENCH_HANDS[1]], y: 'surface', flat: true, yaw: 0 },
];
/** both heels resting at [±0.092, y, z] (ankle position) */
const heels = (from: number, to: number, z: number, y: number): Contact[] => [
  { limb: 'fL', from, to, at: [0.092, y, z] },
  { limb: 'fR', from, to, at: [-0.092, y, z] },
];

/** a lift into a static hold and back: start (feet down) → hold → start, feet pinned while down */
function liftHold(id: string, name: string, start: Pose, top: Pose, feet: [number, number], o: { lift?: Pose; up?: number; hold?: number; view?: number; turn?: number } = {}): Motion {
  const up = o.up ?? 1.3;
  const hold = o.hold ?? 3;
  const keys = o.lift
    ? [key(0, start, { hold: 0.35 }), key(1.25, o.lift), key(1.25 + up * 0.7, top, { hold }), key(1.25 + up * 0.7 + hold + up * 0.7, o.lift), key(2.5 + up * 1.4 + hold, start)]
    : [key(0, start, { hold: 0.4 }), key(0.4 + up, top, { hold }), key(0.4 + up * 2 + hold, start)];
  const end = keys[keys.length - 1].t;
  const lift = o.lift ? 1.25 : 0.4;
  const down = o.lift ? keys[3].t : end - up * 0.1;
  return {
    id,
    name,
    view: o.view ?? 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: o.lift ? 2 : 1,
    keys,
    contacts: [...hands(0, end, 0.2, 0, o.turn ?? 45), ...toes(0, lift, feet), ...toes(down, end, feet)],
  };
}

// ---------------------------------------------------------------- block A1: box-, band- and weight-assisted planche work (new poses)
// solved with the rig's forward kinematics: hands at ±0.2 turned out 45° (as the other planche work), arms posed straight
// onto the wrist pins. Box leans: the tops of the toes rest on a box behind; the set has the shoulders about 10 cm
// further back (the feet carry weight), the lean brings the centre of mass to 1 cm behind the hands.
/** both feet resting on the box top at [±x, z] (on the tops of the toes, as posed) */
const boxToes = (from: number, to: number, x: number, z: number): Contact[] => [
  { limb: 'fL', from, to, at: [x, 0.022, z], y: 'surface', on: 'toes' },
  { limb: 'fR', from, to, at: [-x, 0.022, z], y: 'surface', on: 'toes' },
];
// tuck lean, feet on a 20 cm box: the hips open a little from the tuck (116°) so the shoulders can travel
const BOX_TUCK = { kind: 'box' as const, z: -0.6, h: 0.2 };
const BTL_LEAN: Pose = pose(TUCK_PL, sym({ sh: [74.7, 31.6, 14], hp: [116, 0, 0], kn: 143.7, an: -45, to: -40 }), { pos: [0, 0.543, -0.191], rot: [0, 67.1, 0, 0] });
const BTL_SET: Pose = pose(BTL_LEAN, sym({ sh: [82.2, 16.2, 14], sc: [-2, 14], hp: [139.1, 0, 0], kn: 153.8 }), { pos: [0, 0.529, -0.311], rot: [0, 64, 0, 0] });
// advanced tuck lean: flat back, knees behind and below the hips (7 cm clear of the floor), feet on a box at hip height
const BOX_ADV = { kind: 'box' as const, z: -1.115, h: 0.338 };
const BAL_LEAN: Pose = pose(ADV_PL, sym({ sh: [46.2, 38.6, 14], hp: [36, 0, 0], kn: 72, an: -55, to: -45 }), { pos: [0, 0.44, -0.05], rot: [0, 81.5, 0, 0] });
const BAL_SET: Pose = pose(BAL_LEAN, sym({ sh: [59.5, 17.7, 14], sc: [-2, 14], hp: [54.7, 0, 0], kn: 89.8 }), { pos: [0, 0.503, -0.153], rot: [0, 83.6, 0, 0] });
// straddle lean, feet wide on a long 15 cm box; in the set the hips sit a little above the shoulders
const BOX_STR = { kind: 'box' as const, z: -0.96, w: 1.9, d: 0.4, h: 0.15 };
const BSL_LEAN: Pose = pose(STR_PL, sym({ sh: [36.2, 43, 13.8], hp: [44, 89.1, 0], an: -60, to: -54 }), { pos: [0, 0.382, -0.055], rot: [0, 77, 0, 0] });
const BSL_SET: Pose = pose(BSL_LEAN, sym({ sh: [61.1, 17.6, 14], sc: [-2, 14], hp: [53.2, 60.7, 0] }), { pos: [0, 0.544, -0.132], rot: [0, 93.7, 0, 0] });
/** bottom of the box straddle planche push-up: body level and 15 cm lower, shoulders still far past the hands, elbows back */
const BSP_LOW: Pose = pose(BSL_LEAN, sym({ sh: [19.8, 82.1, 30], el: 62.4, sc: [-2, 0], hp: [44.1, 86.7, 0] }), { pos: [0, 0.23, -0.029], rot: [0, 90.5, 0, 0] });
// band-assisted holds: a loop from a rack bar straight above the hips. The clips zoom in on the body (frame), so the
// rack is extra wide (w) to keep its uprights out of the picture; the band runs out of the top
const PL_BAR = 1.8;
const bandRig = (z: number, w = 4.4): Motion['props'] => [
  { kind: 'bar', h: PL_BAR, z, w },
  { kind: 'band', from: [0, PL_BAR, z], to: 'hips', loop: true },
];

// (block A1 poses end)

// ---------------------------------------------------------------- block A2: tuck and straddle bent-arm planche, straight-arm frog, tuck negatives and leans (new poses)
// solved with the rig's forward kinematics. Bent-arm planche stages: hands at ±0.2 turned out 45°, elbows bent about 90°
// and tucked in (elbow x 0.205) against the sides of the hips, forearms near vertical, centre of mass over the hands.
// Feet-down tuck poses put the balls of the feet on the tuck-planche spot [±0.092, −0.524].
/** straight-arm frog: from the frog stand the arms lock, the shoulder blades spread and the upper back rounds; knees on the arms */
const SA_FROG: Pose = pose(CROW, sym({ sh: [87.6, 29.5, 14], el: 0, sc: [-6, 26], wr: [0, 0], hp: [128.4, 28, -14.9], kn: 145 }), { pos: [0, 0.616, -0.159], rot: [0, 78.8, 0, 0], sp: [14, 0, 0], ch: [22, 0, 0], nk: [-34, 0, 0] });
/** tuck bent-arm planche: knees tucked to the chest, shoulders 27 cm ahead of the hands, feet afloat */
const TBAP: Pose = pose(TUCK_PL, sym({ sc: [-6, 6], sh: [38.8, 20.3, -4.4], el: 91.8 }), { pos: [0, 0.483, -0.127], rot: [0, 96.3, 0, 0], sp: [20, 0, 0], ch: [8, 0, 0], nk: [-30, 0, 0] });
/** the same set-up with the balls of the feet still down, weight just behind the hands */
const TBAP_START: Pose = pose(TBAP, sym({ sh: [47.2, 17.4, -4.4], el: 94.2, hp: [124.6, 0, 0], kn: 128.4, an: -10, to: 95 }), { pos: [0, 0.482, -0.213], rot: [0, 89.4, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], nk: [-20, 0, 0] });
/** straddle bent-arm planche: legs straight and wide, body level, the lean further forward */
const SBAP: Pose = pose(BAP, sym({ sc: [-6, 6], sh: [14.8, 49.2, -0.9], el: 50.7, hp: [44, 108, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.3, -0.019], rot: [0, 88.8, 0, 0], sp: [2, 0, 0], ch: [3, 0, 0], nk: [-18, 0, 0] });
/** on the way between: knees swung out to the sides at hip height, shins back (keeps the knees off the floor) */
const SBAP_MID: Pose = pose(TBAP, sym({ sh: [28.6, 23.2, -4.4], el: 65.5, hp: [85, 90, -80], kn: 60, an: -40, to: 10 }), { pos: [0, 0.41, -0.072], rot: [0, 91, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [-19, 0, 0] });
/** forward-lean tuck push-up: arms locked with the shoulders 18 cm ahead of the hands, balls of the feet at z −0.5 */
export const TLP_TOP: Pose = pose(CROUCH, sym({ sc: [-8, 26], sh: [83.9, 30.1, 14], hp: [112.6, 0, 0], kn: 117.3, an: -15, to: 80 }), { pos: [0, 0.6, -0.244], rot: [0, 73.8, 0, 0], sp: [16, 0, 0], ch: [13, 0, 0], nk: [-16, 0, 0] });
/** bottom: elbows back by the ribs, shoulders still 18 cm ahead of the hands */
export const TLP_LOW: Pose = pose(TUCK_PL, sym({ sc: [-6, 6], sh: [45.3, 18.3, -4.4], el: 106.9, hp: [134.9, 0, 0], kn: 130.4, an: -15, to: 80 }), { pos: [0, 0.473, -0.215], rot: [0, 94.5, 0, 0], nk: [-20, 0, 0] });
/** hips-high lean: hips over the hands, shoulders 25 cm ahead, arms a little bent, toes just off the floor */
const HHL_LEAN: Pose = pose(CROUCH, sym({ sc: [-4, 18], sh: [105, 29.8, 14], el: 25, hp: [112.2, 0, 0], kn: 42.5, an: -10, to: 90 }), { pos: [0, 0.84, -0.057], rot: [0, 122.8, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [-25, 0, 0] });
/** its start: feet walked in to z −0.5 on the balls, hips high, knees soft, shoulders over the hands */
const HHL_START: Pose = pose(HHL_LEAN, sym({ sh: [127.3, 29.7, 14], el: 12, hp: [116.1, 0, 0], kn: 35, an: 10, to: 60 }), { pos: [0, 0.881, -0.312], rot: [0, 116.8, 0, 0], nk: [-20, 0, 0] });

// (block A2 poses end)

// ---------------------------------------------------------------- block A3: 90-degree push-ups and the 360 turn-through (new poses)
// 90-degree push-ups: hands flat at ±0.2, z 0 (the planche spots, fingers turned out 45). Every key was solved with the
// rig's forward kinematics so the wrists sit on the pins and the centre of mass stays 3 cm past the wrists, over the
// palms: as the body tips from the handstand toward level the shoulders travel out past the fingers and the elbows bend,
// tucked in over the hands (elbow 2.5 cm outside the wrist)

/** freestanding handstand on the planche hand spots: shrugged tall, elbow pits forward */
export const N90_HS: Pose = pose(PALMS, sym({ sh: [146, 92, -60], el: 0, pr: -60, wr: [87, 0], sc: [20, 2], hp: [4, -90, 0], kn: 0, an: -42, to: 0 }), { pos: [0, 1.106, 0.036], rot: [0, 179.3, 0, 0], sp: [3, 0, 0], ch: [0, 0, 0], nk: [-14, 0, 0] });
// straight body, legs together: the line from shoulders to toes stays straight the whole way down
const N90_1: Pose = pose(PALMS, sym({ sh: [123, 29, -50], el: 52.5, pr: -60, wr: [87, 0], sc: [14, 3], hp: [0, 0, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 1.004, 0.04], rot: [0, 167, 0, 0], sp: [3, 0, 0], ch: [0, 0, 0], nk: [-16, 0, 0] });
const N90_2: Pose = pose(PALMS, sym({ sh: [82.1, 11.7, -7.4], el: 63.2, pr: -40, wr: [87, 0], sc: [6, 4], hp: [0, 0, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.812, 0.034], rot: [0, 147, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], nk: [-18, 0, 0] });
const N90_3: Pose = pose(PALMS, sym({ sh: [49.7, 14.6, 6.4], el: 50.8, pr: -25, wr: [87, 0], sc: [0, 4], hp: [-3, 0, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.589, 0.025], rot: [0, 124, 0, 0], sp: [1, 0, 0], ch: [1, 0, 0], nk: [-18, 0, 0] });
const N90_4: Pose = pose(PALMS, sym({ sh: [29.4, 28.1, 14.7], el: 38.4, pr: -10, wr: [87, 0], sc: [-4, 4], hp: [-5, 0, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.392, 0.023], rot: [0, 104, 0, 0], sp: [1, 0, 0], ch: [1, 0, 0], nk: [-18, 0, 0] });
/** straight-body bent-arm planche: level, shoulders far past the fingers, hips at shoulder height */
const N90_LOW: Pose = pose(PALMS, sym({ sh: [16.7, 61.1, 16], el: 37.7, pr: 0, wr: [87, 0], sc: [-6, 4], hp: [-6, 0, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.25, 0.025], rot: [0, 88.9, 0, 0], sp: [1, 0, 0], ch: [1, 0, 0], nk: [-18, 0, 0] });
// tuck: the knees fold in on the way down, hips stay over the shoulders until the last part
const T90_1: Pose = pose(PALMS, sym({ sh: [124.5, 28.7, -50], el: 44, pr: -60, wr: [87, 0], sc: [14, 3], hp: [55, 0, 0], kn: 75, an: -40, to: 0 }), { pos: [0, 1.006, 0.104], rot: [0, 166, 0, 0], sp: [5, 0, 0], ch: [2, 0, 0], nk: [-16, 0, 0] });
const T90_2: Pose = pose(PALMS, sym({ sh: [92.1, 14.2, -12.3], el: 61.8, pr: -40, wr: [87, 0], sc: [6, 5], hp: [115, 0, 0], kn: 128, an: -40, to: 0 }), { pos: [0, 0.84, 0.025], rot: [0, 142.1, 0, 0], sp: [8, 0, 0], ch: [5, 0, 0], nk: [-18, 0, 0] });
const T90_3: Pose = pose(PALMS, sym({ sh: [59.1, 16.7, -4.1], el: 78.2, pr: -25, wr: [87, 0], sc: [0, 7], hp: [134, 0, 0], kn: 140, an: -40, to: 0 }), { pos: [0, 0.65, -0.068], rot: [0, 121.4, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], nk: [-18, 0, 0] });
/** tuck bent-arm planche: knees pulled to the chest inside the elbows, hips a little above the shoulders, forearms upright */
const T90_LOW: Pose = pose(PALMS, sym({ sh: [42.6, 24.8, -3.1], el: 84.6, pr: 0, wr: [87, 0], sc: [-4, 8], hp: [140, 0, 0], kn: 145, an: -40, to: 0 }), { pos: [0, 0.54, -0.108], rot: [0, 109.7, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], nk: [-18, 0, 0] });
/** end of the tuck negative: the feet touch down behind the hands, arms still bent */
const T90_TOUCH: Pose = pose(PALMS, sym({ sh: [28.5, 29.5, -4.5], el: 94.9, pr: 0, wr: [87, 0], sc: [-2, 8], hp: [131, 0, 0], kn: 140, an: -10, to: 60 }), { pos: [0, 0.409, -0.246], rot: [0, 88.8, 0, 0], sp: [8, 0, 0], ch: [6, 0, 0], nk: [-18, 0, 0] });
// straddle: the legs open wide as the body tips toward level
const S90_1: Pose = pose(PALMS, sym({ sh: [122.9, 30, -50], el: 53, pr: -60, wr: [87, 0], sc: [14, 3], hp: [14, 96, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 1.004, 0.036], rot: [0, 167, 0, 0], sp: [3, 0, 0], ch: [0, 0, 0], nk: [-16, 0, 0] });
const S90_2: Pose = pose(PALMS, sym({ sh: [81.9, 11.7, -8.4], el: 67.8, pr: -40, wr: [87, 0], sc: [6, 4], hp: [30, 102, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.812, 0.015], rot: [0, 147, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], nk: [-18, 0, 0] });
const S90_3: Pose = pose(PALMS, sym({ sh: [46.5, 16.2, 2.2], el: 62.7, pr: -25, wr: [87, 0], sc: [0, 5], hp: [40, 106, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.591, -0.008], rot: [0, 124, 0, 0], sp: [1, 0, 0], ch: [1, 0, 0], nk: [-18, 0, 0] });
/** straddle bent-arm planche: legs wide and level with the hips */
const S90_LOW: Pose = pose(PALMS, sym({ sh: [15.3, 71.6, 8.9], el: 50.9, pr: 0, wr: [87, 0], sc: [-6, 5], hp: [44, 108, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.27, -0.009], rot: [0, 89.2, 0, 0], sp: [1, 0, 0], ch: [1, 0, 0], nk: [-18, 0, 0] });

/** handstand → slow lowering through the given keys → bent-arm planche → press back the same way */
function ninety(id: string, name: string, down: Pose[], gaps: number[]): Motion {
  const keys: Motion['keys'] = [key(0, N90_HS, { hold: 0.6 })];
  let t = 0.6;
  down.forEach((p, i) => {
    t += gaps[i];
    keys.push(key(+t.toFixed(2), p, i === down.length - 1 ? { hold: 0.4 } : {}));
  });
  t += 0.4;
  const back = [...down.slice(0, -1).reverse(), N90_HS];
  back.forEach((p, i) => {
    t += gaps[down.length - 1 - i] * 1.08;
    keys.push(key(+t.toFixed(2), p));
  });
  return { id, name, view: 90, tilt: 6, loop: 'cycle', speed: 0.7, still: down.length, keys, contacts: hands(0, t, 0.2, 0, 45) };
}

// 360 turn-through: from the push-up top the body rolls about its long axis (twist) over the left hand and the left
// foot into a side plank, the right arm and right leg lift and swing over, the right hand and heel come down into a
// reverse plank, then the same over the right hand and foot back to the push-up, a body width to the left. Each key
// was solved so the planted hands and feet sit on their spots and, in the side planks, the centre of mass is over the
// line from hand to foot. The support foot rolls from its ball onto its outer edge and onto its heel (an ankle pin
// following the solved ankle, between a ball pin and a heel pin).
/** weight shifting onto the left hand: left elbow softening, right shoulder blade pushing the hand light */
const TT_SHIFT: Pose = pose(PALMS, { pos: [0.043, 0.47, -0.446], rot: [0.9, 72.7, 0, -10], sp: [3, 0, 0], ch: [2, 0, 0], nk: [-8, 0, 0], scL: [1.2, -4.4], scR: [-1.6, 19.2], shL: [74.1, 5.6, 20], shR: [80, 17.9, 20], elL: 11.1, elR: 0, wrL: [0, 0], wrR: [80, 0], prR: 45, hpL: [1.1, -1.5, 0], hpR: [2.9, -0.9, 0], knL: 0, knR: 0, anL: -10, anR: -10, toL: 70, toR: 70 });
/** right hand and right foot off the floor, rolling open on the left hand and the ball of the left foot */
const TT_OPEN: Pose = pose(PALMS, { pos: [0.205, 0.54, -0.477], rot: [2.7, 68, 0, -50], sp: [2, 0, 0], ch: [1, 0, 0], nk: [-6, 0, 0], scL: [0, 8], scR: [0, 8], shL: [71.9, 45.2, 0], shR: [70, 75, 0], elL: 0, elR: 30, wrL: [0, 0], wrR: [30, 0], prR: 20, hpL: [0.5, 0, 0], hpR: [14, 90, 0], knL: 0, knR: 0, anL: -5, anR: -25, toL: 50, toR: 10 });
/** side plank on the left hand and the outside edge of the left foot, right arm straight up, right leg raised */
const TT_SIDE: Pose = pose(PALMS, { pos: [0.18, 0.529, -0.515], rot: [6.9, 63.2, 0, -90], sp: [0, 0, 0], ch: [0, 0, 0], nk: [-4, 0, 0], scL: [0, 8], scR: [0, 8], shL: [67.7, 96.5, 0], shR: [90, 90, 0], elL: 0, elR: 0, wrL: [0, 0], wrR: [0, 0], hpL: [-2.9, 13.1, 0], hpR: [34, 90, 0], knL: 0, knR: 0, anL: 0, anR: -20, toL: 0, toR: 0 });
/** the right leg swings over the left, the right hand reaches down for its spot, hips held up */
const TT_OVER: Pose = pose(PALMS, { pos: [0.237, 0.474, -0.49], rot: [9.3, 64.6, 0, -138], sp: [-1, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0], scL: [0, 8], scR: [0, 8], shL: [69.1, 150.5, 0], shR: [84.2, 217.2, 0], elL: 0, elR: 0, wrL: [0, 0], wrR: [60, 0], prR: 90, hpL: [-7.9, 65.6, 0], hpR: [24, 85, 0], knL: 0, knR: 0, anL: -15, anR: -20, toL: 0, toR: 0 });
/** reverse plank: face up on both hands and both heels, hips up, a straight line from shoulders to heels */
const TT_SUP: Pose = pose(PALMS, { pos: [0.377, 0.413, -0.411], rot: [0.8, 69.8, 0, -180], sp: [-2, 0, 0], ch: [-2, 0, 0], nk: [6, 0, 0], scL: [0, 8], scR: [0, 8], shL: [73.3, 189.7, 0], shR: [73.8, 189.3, 0], elL: 0, elR: 0, wrL: [85, 0], wrR: [85, 0], prL: 90, prR: 90, hpL: [6.5, 88.7, 0], hpR: [-0.4, 90.1, 0], knL: 0, knR: 0, anL: -30, anR: -30, toL: 0, toR: 0 });
/** weight onto the right hand and heel, the left hand and left leg lifting */
const TT_OPEN2: Pose = pose(PALMS, { pos: [0.474, 0.457, -0.478], rot: [-1.4, 62.3, 0, -222], sp: [-1, 0, 0], ch: [0, 0, 0], nk: [0, 0, 0], scL: [0, 8], scR: [0, 8], shL: [80, 120, 0], shR: [67, 151.9, 0], elL: 15, elR: 0, wrL: [40, 0], wrR: [0, 0], prL: 60, hpL: [18, 88, 0], hpR: [-8.8, 92.1, 0], knL: 0, knR: 0, anL: -25, anR: -15, toL: 0, toR: 0 });
/** side plank on the right hand and the outside edge of the right foot, left arm up, left leg raised */
const TT_SIDE2: Pose = pose(PALMS, { pos: [0.529, 0.528, -0.514], rot: [-0.6, 63.1, 0, -270], sp: [0, 0, 0], ch: [0, 0, 0], nk: [-4, 0, 0], scL: [0, 8], scR: [0, 8], shL: [90, 90, 0], shR: [67.5, 96.2, 0], elL: 0, elR: 0, wrL: [0, 0], wrR: [0, 0], hpL: [34, 90, 0], hpR: [-3.2, 13.1, 0], knL: 0, knR: 0, anL: -20, anR: 0, toL: 0, toR: 0 });
/** the left leg swings over, the left hand reaches down for the floor, the right foot rolls onto its ball */
const TT_OVER2: Pose = pose(PALMS, { pos: [0.597, 0.528, -0.469], rot: [5.4, 66.3, 0, -315], sp: [2, 0, 0], ch: [1, 0, 0], nk: [-6, 0, 0], scL: [0, 8], scR: [0, 8], shL: [80.5, -16.8, 0], shR: [68.8, 49.7, 0], elL: 0, elR: 0, wrL: [70, 0], prL: 50, wrR: [0, 0], hpL: [18, 75, 0], hpR: [-3.8, -0.4, 0], knL: 0, knR: 0, anL: -25, anR: -5, toL: 10, toR: 50 });
/** back in the push-up top, a body width to the left and turned a few degrees */
const TT_END: Pose = pose(PLANK_TOP, sym({ sh: [77.2, 11.3, 20] }), { pos: [0.719, 0.464, -0.457], rot: [6.3, 71.4, 0, -360], wrL: [85, 0], prL: 40 });
const TT_E = 7.4;
const TT_FWD: Motion['keys'] = [
  key(0, PLANK_TOP, { hold: 0.3 }),
  key(0.7, TT_SHIFT),
  key(1.35, TT_OPEN),
  key(2.0, TT_SIDE, { hold: 0.3 }),
  key(2.95, TT_OVER),
  key(3.6, TT_SUP, { hold: 0.4 }),
  key(4.6, TT_OPEN2),
  key(5.3, TT_SIDE2, { hold: 0.3 }),
  key(6.25, TT_OVER2),
  key(6.9, TT_END, { hold: TT_E - 6.9 }),
];
const TT_PINS: Contact[] = [
  // the support hand turns on its palm as the body rolls over it (fingers toward the head, out to the side, toward the feet)
  { limb: 'hL', from: 0, to: 4.1, at: [0.215, 0.03, 0.02], flat: true, pivot: true },
  { limb: 'hR', from: 0, to: 0.8, at: [-0.215, 0.03, 0.02], flat: true },
  { limb: 'hR', from: 3.45, to: TT_E, at: [0.555, 0.03, 0.02], flat: true, pivot: true },
  { limb: 'hL', from: 6.75, to: TT_E, at: [0.983, 0.03, -0.027], flat: true },
  { limb: 'fL', from: 0, to: 1.15, at: [0.092, 0.022, -1.33], y: 'floor', on: 'toes' },
  // the swinging leg's ankle path ends where the heel pin puts the ankle, so the handover to the heel is smooth
  { limb: 'fL', from: 1.15, to: 3.6, moves: [[1.35, [0.22, 0.133, -1.285]], [2.0, [0.129, 0.05, -1.28]], [2.95, [0.15, 0.068, -1.281]], [3.6, [0.178, 0.095, -1.244]]] },
  { limb: 'fL', from: 3.3, to: 4.15, at: [0.173, 0.004, -1.257], y: 'floor', on: 'heel' },
  { limb: 'fR', from: 0, to: 0.8, at: [-0.092, 0.022, -1.33], y: 'floor', on: 'toes' },
  { limb: 'fR', from: 3.45, to: 4.6, at: [0.451, 0.004, -1.266], y: 'floor', on: 'heel' },
  { limb: 'fR', from: 4.6, to: 6.1, moves: [[4.6, [0.469, 0.068, -1.28]], [5.3, [0.491, 0.049, -1.279]], [6.25, [0.416, 0.143, -1.268]]] },
  { limb: 'fR', from: 6.1, to: TT_E, at: [0.53, 0.022, -1.33], y: 'floor', on: 'toes' },
  { limb: 'fL', from: 6.75, to: TT_E, at: [0.713, 0.022, -1.35], y: 'floor', on: 'toes' },
];
/**
 * the keys and pins played forward and then back the same way: the turn one way, a pause, and the turn back the other
 * way to the start (pins that reach the end of the forward part stay planted through the turnaround)
 */
function retrace(fwd: Motion['keys'], pins: Contact[]): Pick<Motion, 'keys' | 'contacts'> {
  const n = fwd.length;
  const t = fwd.map((k) => k.t);
  const h = fwd.map((k) => k.hold ?? 0);
  const E = t[n - 1] + h[n - 1];
  const b: number[] = [];
  b[n - 1] = t[n - 1];
  for (let i = n - 2; i >= 0; i--) b[i] = (i === n - 2 ? E : b[i + 1] + h[i + 1]) + (t[i + 1] - t[i] - h[i]);
  /** the moment on the way back that shows the same pose as forward time s */
  const back = (s: number): number => {
    if (s >= t[n - 1]) return s;
    for (let i = n - 2; i >= 0; i--) {
      if (s >= t[i] + h[i]) return b[i] - (s - t[i] - h[i]);
      if (s >= t[i]) return b[i] + (t[i] + h[i] - s);
    }
    return b[0];
  };
  const r3 = (x: number) => +x.toFixed(3);
  const keys = [...fwd];
  for (let i = n - 2; i >= 0; i--) {
    const { t: _t, hold: _h, ...p } = fwd[i];
    keys.push(key(r3(b[i]), p, i > 0 && h[i] ? { hold: h[i] } : {}));
  }
  const contacts: Contact[] = [];
  for (const c of pins) {
    const moves = c.moves?.map(([s, q]) => [r3(back(s)), q] as [number, [number, number, number]]).reverse();
    if (c.to >= E) contacts.push({ ...c, to: r3(back(c.from)) });
    else contacts.push(c, { ...c, from: r3(back(c.to)), to: r3(back(c.from)), ...(moves ? { moves } : {}) });
  }
  return { keys, contacts };
}

// (block A3 poses end)

// ---------------------------------------------------------------- block A4: push-up and dip variants (new poses)
// close-grip incline push-up: hands just inside shoulder width on the box, elbows brushing the ribs
const CGI_TOP: Pose = pose(INC_TOP, sym({ sh: [66.1, 4.2, 16], el: 0, an: -3.4 }), { pos: [0, 0.752, -0.479], rot: [0, 50.3, 0, 0] });
const CGI_LOW: Pose = pose(INC_LOW, sym({ an: 5.9, sh: [22, 0, 10], el: 110 }), { pos: [0, 0.486, -0.295], rot: [0, 70.2, 0, 0] });
// weighted dip: the belt plate hangs in front of the hips, so the thighs stay back and the knees bend with the shins behind
const WD_TOP: Pose = pose(DIP_TOP, sym({ hp: [-6, 0, 0], kn: 80, an: -25 }));
const WD_MID: Pose = pose(DIP_MID, sym({ hp: [0, 0, 0], kn: 82, an: -25 }));
const WD_LOW: Pose = pose(DIP_LOW, sym({ hp: [6, 0, 0], kn: 85, an: -25 }));
// negative push-up with a knee press: lower as one plank, the knees go down where they are with the toes still tucked,
// press up from the knees (body straight from the knees, shoulders just behind the hands), then straighten the legs
const NK_Z = -0.86;
export const NK_LOW: Pose = pose(PLANK_LOW, sym({ hp: [5, 0, 0], kn: 29.6, an: 11.5 }), { pos: [0, 0.168, -0.391], rot: [0, 80.9, 0, 0] });
export const NK_TOP: Pose = pose(PLANK_TOP, sym({ sh: [68.2, 11.6, 18.9], hp: [-2, 0, 0], kn: 49, an: 10.7 }), { pos: [0, 0.333, -0.458], rot: [0, 54.4, 0, 0] });
// slide push-up: the right hand slides out to x -0.59 while the body lowers over the left arm (hips 8 cm toward it)
const SLIDE_OUT = 0.59;
const SL_LOW: Pose = pose(PLANK_LOW, sym({ an: 6.3 }), { shL: [38.1, 27.1, 30], elL: 127.8, shR: [81.3, 64.5, 0], elR: 14.7 }, { rot: [0, 86.3, 0, 0], pos: [0.08, 0.236, -0.4] });
/** a hand that stays put for one rep and slides out and back on the other (from/to: the slide's start and end) */
const slideHand = (limb: 'hL' | 'hR', x: number, a: number, b: number, c: number, d: number, end: number): Contact => ({
  limb,
  from: 0,
  to: end,
  moves: [
    [a, [x, 0.03, 0.02]],
    [b, [x * (SLIDE_OUT / 0.215), 0.03, 0.02]],
    [c, [x * (SLIDE_OUT / 0.215), 0.03, 0.02]],
    [d, [x, 0.03, 0.02]],
  ],
  flat: true,
  turn: 8,
});
// band-assisted dip: a band looped around the front of both bars, kneeling in it: thighs a little forward, shins back
const BAND_DIP_Z = 0.3;
const BND_TOP: Pose = pose(DIP_TOP, sym({ hp: [38, 0, 0], kn: 92, an: -25 }));
const BND_MID: Pose = pose(DIP_MID, sym({ hp: [47, 0, 0], kn: 92, an: -25 }));
const BND_LOW: Pose = pose(DIP_LOW, sym({ hp: [58, 0, 0], kn: 92, an: -25 }));
/** the band runs from the left bar down under both knees and back up to the right bar */
const KNEE_BAND: Motion['props'] = [
  { kind: 'band', from: [0.26, DIP_H, BAND_DIP_Z], to: 'kL', loop: true },
  { kind: 'band', from: 'kL', to: 'kR', loop: true },
  { kind: 'band', from: [-0.26, DIP_H, BAND_DIP_Z], to: 'kR', loop: true },
];

// (block A4 poses end)

// ---------------------------------------------------------------- block B: one-arm elbow lever, airchair, side crow (new poses)
/*
 * One-arm elbow lever: the left hand sits flat under the belly with the fingers turned back, the left elbow pressed into
 * the belly beside the navel. Every pose keeps that elbow in the same spot on the trunk and the centre of mass over the
 * left palm (holds) or between the palm and the toes (leans). The body rolls onto the working side as it leans in.
 */
const OAE: Pose = pose(ELBOW_LEVER, { scL: [-6, 25], scR: [0, 8], prR: 0, hdR: 0 });
/** the working (left) hand: wrist at the origin, flat, fingers turned back */
const oaeHand = (from: number, to: number): Contact => ({ limb: 'hL', from, to, at: [0, 0.03, 0], flat: true, turn: 180 });
/** the free (right) hand flat on the floor ahead (or on the block: y 'surface') */
const oaeFree = (from: number, to: number, at: [number, number, number] = [-0.27, 0.03, 0.47], y?: 'surface'): Contact => ({ limb: 'hR', from, to, at, flat: true, turn: 20, ...(y ? { y } : {}) });
/** the free hand's fingertips on the floor */
const oaeTips = (from: number, to: number): Contact => ({ limb: 'hR', from, to, at: [-0.4, 0.006, 0.6], on: 'fingers' });
/** balls of the feet behind (legs together, or straddled at `at`) */
const oaeFoot = (limb: 'fL' | 'fR', from: number, to: number, at?: [number, number]): Contact => ({ limb, from, to, at: at ? [at[0], 0.022, at[1]] : limb === 'fL' ? [0.079, 0.022, -1.091] : [-0.109, 0.022, -1.083], y: 'floor', on: 'toes' });
const oaeFeet = (from: number, to: number): Contact[] => [oaeFoot('fL', from, to), oaeFoot('fR', from, to)];
/** the block under the free hand (step 3) */
const OAE_BLOCK_PROP = { kind: 'box' as const, x: -0.4, z: 0.62, w: 0.15, d: 0.23, h: 0.1 };
/** feet down, weight back on the toes, free hand flat ahead */
const OAE_BACK: Pose = pose(OAE, { pos: [-0.017, 0.336, -0.232], rot: [0, 83.6, 0, 0.5], shL: [21, -53.3, -17.3], elL: 89.7, shR: [127.4, 72.1, 15], elR: 85.8, hpL: [4, 0, 0], hpR: [4, 0, 0], anL: 20.7, anR: 23.5, toL: 59, toR: 56, nk: [-14, 0, 0] });
/** leaning in: centre of mass over the working palm, toes still touching */
const OAE_LEAN: Pose = pose(OAE, { pos: [0.021, 0.329, -0.124], rot: [0, 81.9, 0, -12], shL: [21, -53.3, -36], elL: 69.1, shR: [87.8, 46.7, 15], elR: 83.5, hpL: [2, 0, 0], hpR: [4.5, 0, 0], anL: -20, anR: -20, toL: 100, toR: 97, nk: [-18, 0, 0] });
const OAE_LIFT_L: Pose = pose(OAE, { pos: [0, 0.312, -0.115], rot: [0, 77.2, 0, -12], shL: [21, -53.3, -44.3], elL: 64.3, shR: [76.6, 35.5, 15], elR: 79, hpL: [-14, 0, 0], hpR: [-1.8, 0, 0], anR: -20, toL: 20, toR: 99, nk: [-18, 0, 0] });
const OAE_LIFT_R: Pose = pose(OAE, { pos: [-0.012, 0.301, -0.116], rot: [0, 74.9, 0, -12], shL: [21, -53.7, -48], elL: 63.5, shR: [73.4, 30.9, 15], elR: 77, hpL: [-7.4, 0, 0], hpR: [-14, 0, 0], anL: -20, toL: 102, toR: 20, nk: [-18, 0, 0] });
/** leans with the free hand on the block / on its fingertips, and straddled */
const OAE_BLOCK_LEAN: Pose = pose(OAE, { pos: [0.03, 0.34, -0.129], rot: [0, 83.9, 0, -12], shL: [21, -52.9, -32.5], elL: 71.4, shR: [127.7, 82.2, 15], elR: 79.2, hpL: [4.8, 0, 0], hpR: [7.3, 0, 0], anL: -20, anR: -20, toL: 99, toR: 96, nk: [-18, 0, 0] });
const OAE_TIP_LEAN: Pose = pose(OAE, { pos: [0.033, 0.342, -0.13], rot: [0, 84.4, 0, -12], shL: [21, -52.8, -31.7], elL: 72, shR: [142.3, 94.7, 15], elR: 88.1, wrR: [36.8, 0], hpL: [5.5, 0, 0], hpR: [8, 0, 0], anL: -20, anR: -20, toL: 99, toR: 96, nk: [-18, 0, 0] });
const OAE_STR_LEAN: Pose = pose(OAE, { pos: [0.032, 0.311, -0.141], rot: [0, 79.4, 0, 0.4], shL: [21, -53.3, -17.9], elL: 61.8, shR: [144.8, 103.9, 15], elR: 91.2, wrR: [39.1, 0], hpL: [20, 90, 0], hpR: [25.6, 90, 0], anL: -20, anR: -20, toL: 100, toR: 100, nk: [-18, 0, 0] });
/** feet afloat, body level: free hand on the block, on its fingertips (legs together or straddled), or off */
const OAE_BLOCK: Pose = pose(OAE, { pos: [0.008, 0.357, -0.114], rot: [0, 88.9, 0, -20], shL: [21, -53.3, -45.4], elL: 81, shR: [132.5, 79.7, 15], elR: 85.8, hpL: [-5.7, 0, 0], hpR: [-1.2, 0, 0] });
const OAE_TIPS: Pose = pose(OAE, { pos: [0.006, 0.358, -0.116], rot: [0, 88.5, 0, -20], shL: [21, -53.2, -45.8], elL: 81.2, shR: [147.4, 92.1, 15], elR: 90.7, wrR: [42.2, 0], hpL: [-6.1, 0, 0], hpR: [-1.6, 0, 0] });
/** the same with only the index finger down */
const OAE_ONE: Pose = pose(OAE_TIPS, { hdR: 0.9, ixR: 1 });
const OAE_STRADDLE: Pose = pose(OAE, { pos: [0.004, 0.36, -0.126], rot: [0, 88.5, 0, -20], shL: [21, -53.2, -45.1], elL: 83.5, shR: [148.3, 91.9, 15], elR: 89.4, wrR: [41.4, 0], hpL: [24, 105, 0], hpR: [24, 105, 0] });
const OAE_HOLD: Pose = pose(OAE, { pos: [0.006, 0.358, -0.117], rot: [0, 88.8, 0, -20], shL: [21, -53.2, -45.4], elL: 81.9, shR: [142.7, 99.6, 0], elR: 8, wrR: [10, 0], hpL: [-5.7, 0, 0], hpR: [-1.2, 0, 0] });
/** elbow lever toe taps: the elbow-lever lean (feet light, toes flat under the balls) with one leg lifted level */
const ELT_LEAN: Pose = pose(ELBOW_SET, sym({ to: 100 }));
const ELT_UP_L: Pose = pose(ELBOW_SET, { hpL: [-8.3, 0, 0], anL: -40, toL: 0, toR: 100 });
const ELT_UP_R: Pose = pose(ELBOW_SET, { hpR: [-8.3, 0, 0], anR: -40, toR: 0, toL: 100 });
const ELT_BALL: [number, number] = [0.092, -0.984];
/** elbow lever on parallettes 30 cm apart (wrists 5 cm above the grips), level and tilted onto the left arm */
const TEL_PROP = { kind: 'parallettes' as const, gap: 0.3 };
const telHands = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: [0.15, 0.18, 0.12] },
  { limb: 'hR', from, to, at: [-0.15, 0.18, 0.12] },
];
const TEL: Pose = pose(ELBOW_LEVER, sym({ hd: 1, pr: 60 }));
const TEL_SET: Pose = pose(TEL, sym({ sh: [19.8, -44.8, -51.7], el: 53.3, hp: [0.6, 0, 0], an: -20, to: 94 }), { pos: [0, 0.417, 0.05], rot: [0, 74.4, 0, 0], nk: [-14, 0, 0] });
const TEL_MID: Pose = pose(TEL, sym({ sh: [19.8, -44.8, -47.1], el: 57.2, hp: [-3.3, 0, 0] }), { pos: [0, 0.443, 0.093], rot: [0, 88.8, 0, 0] });
const TEL_LEFT: Pose = pose(TEL, { shL: [19.9, -47, -48.2], elL: 58, shR: [26.2, -11.3, -38.5], elR: 36.7, hpL: [-5.2, 0, 0], hpR: [-1.6, 0, 0], pos: [0.076, 0.467, 0.092], rot: [0, 88.9, 0, -16] });
const TEL_RIGHT: Pose = pose(TEL_LEFT, mirror(TEL_LEFT));
/*
 * Airchair family, left arm: the left hand flat with the fingers turned back, the left elbow pressed into the side of the
 * waist just above the hip, the body rolled onto its left side with the chest opening to the ceiling. Side crow is the same
 * set-up with the knees tucked onto the right elbow and the right hand still down.
 */
const ACH: Pose = pose(ELBOW_LEVER, { scL: [-14, 20], scR: [0, 8], prR: 0, hdR: 0.3, wrR: [0, 0] });
/** balls of the feet: hips-up turn (and its push-ups), wide tiptoe base, side-crow squat */
const ACH_TURN_FEET: [number, number][] = [[0.137, -1.061], [-0.184, -1.084]];
const ACH_WIDE_FEET: [number, number][] = [[0.255, -1.09], [-0.752, -0.541]];
const SC_FEET: [number, number][] = [[-0.293, -0.201], [-0.093, -0.575]];
const achFeet = (from: number, to: number, f: [number, number][]): Contact[] => [oaeFoot('fL', from, to, f[0]), oaeFoot('fR', from, to, f[1])];
/** the free hand flat ahead, fingers turned well out */
const achFree = (from: number, to: number): Contact => ({ limb: 'hR', from, to, at: [-0.27, 0.03, 0.47], flat: true, turn: 55 });
/** the free hand's fingertips on the floor beside the head (airchair) */
const achTips = (from: number, to: number): Contact => ({ limb: 'hR', from, to, at: [-0.25, 0.006, 0.45], on: 'fingers' });
const ACH_LEAN: Pose = pose(ACH, { pos: [-0.094, 0.345, -0.116], rot: [-12.5, 83.6, 0, -32], shL: [-17.5, -42.8, -49.2], elL: 83.8, shR: [90.8, -57.9, 15], elR: 51.7, hdR: 0, hpL: [6.1, 0, 0], hpR: [12.4, 0, 0], knL: 0, knR: 0, anL: -35, anR: -26.3, toL: 105, toR: 96, sp: [2, -8, 0], ch: [2, 10, 0], nk: [-18, 0, 0] });
const ACH_TURN: Pose = pose(ACH, { pos: [-0.012, 0.38, -0.109], rot: [-21.6, 85.4, 0, -52], shL: [-17.2, -40.2, -62.8], elL: 88.4, shR: [113.5, -55.4, 15], elR: -1, hdR: 0, hpL: [14.5, 0, 0], hpR: [35.3, 0, 0], knL: 0, knR: 0, anL: -28.5, anR: -65.6, toL: 97, toR: 105, sp: [2, -5.6, 0], ch: [2, 10, 0], nk: [-18, 0, 0] });
const ACH_PUSH_LOW: Pose = pose(ACH, { pos: [-0.008, 0.369, -0.105], rot: [-21.6, 86.4, 0, -52], shL: [-16.2, -30, -63], elL: 98.6, shR: [107.8, -75.9, 15], elR: 50.4, hdR: 0, hpL: [14.9, 0, 0], hpR: [36.2, 0, 0], knL: 0, knR: 0, anL: -28.2, anR: -68.6, toL: 97, toR: 105, sp: [2, 0, 0], ch: [2, 10, 0], nk: [-18, 0, 0] });
const ACH_HOLD: Pose = pose(ACH, { pos: [0.07, 0.396, -0.172], rot: [0, 96.3, 0, -133], shL: [-17, -38, -165.6], elL: 107, shR: [150, 30, 0], elR: 30, hdR: 0.3, hpL: [80, 20, 0], hpR: [80, 20, 0], knL: 100, knR: 100, anL: -35, anR: -35, toL: 0, toR: 0, sp: [2, -0.7, 0], ch: [2, 10, 0], nk: [-24, 0, 0] });
const ACH_TOE: Pose = pose(ACH, { pos: [0.025, 0.407, -0.135], rot: [-38.1, 87.3, 0, -60], shL: [-17.6, -41.9, -77.4], elL: 90.5, shR: [40, 160, 0], elR: 10, hdR: 0.3, hpL: [31.7, 0, 0], hpR: [95, 0, 0], knL: 0, knR: 0, anL: -69.8, anR: -23, toL: 105, toR: 13, sp: [2, -8.2, 0], ch: [2, 10, 0], nk: [-18, 0, 0] });
const ACH_TOE_ONE: Pose = pose(ACH, { pos: [0.04, 0.384, -0.116], rot: [-19.4, 74.9, 0, -90], shL: [-15.4, -34.3, -107], elL: 81.7, shR: [40, 160, 0], elR: 10, hdR: 0.3, hpL: [8.5, 0, 0], hpR: [80, 20, 0], knL: 0, knR: 100, anL: -78.4, anR: -35, toL: 70, toR: 0, sp: [2, -0.1, 0], ch: [2, 10, 0], nk: [-18, 0, 0] });
const ACH_HOLD_BACK: Pose = pose(ACH, { pos: [0.055, 0.4, -0.151], rot: [0, 96.6, 0, -132.7], shL: [-17, -37.7, -167.1], elL: 102.4, shR: [40, 160, 0], elR: 10, hdR: 0.3, hpL: [80, 20, 0], hpR: [80, 20, 0], knL: 100, knR: 100, anL: -35, anR: -35, toL: 0, toR: 0, sp: [2, -0.6, 0], ch: [2, 10, 0], nk: [-24, 0, 0] });
const ACH_TIPS: Pose = pose(ACH, { pos: [0.064, 0.398, -0.165], rot: [0, 96.4, 0, -132.8], shL: [-17, -37.8, -166.2], elL: 105.6, shR: [142.4, -46.5, 178.6], elR: 56, wrR: [40, 0], hdR: 0.1, hpL: [80, 20, 0], hpR: [80, 20, 0], knL: 100, knR: 100, anL: -35, anR: -35, toL: 0, toR: 0, sp: [2, -0.6, 0], ch: [2, 10, 0], nk: [-24, 0, 0] });
const SC_CROW: Pose = pose(ACH, { pos: [0.041, 0.388, -0.105], rot: [-52.3, 86.1, 0, -52], shL: [-17.6, -41.9, -64], elL: 88.8, shR: [73.9, -61.8, 16.3], elR: 25.6, hdR: 0, hpL: [170.6, 0, 0], hpR: [170.6, 0, 0], knL: 155, knR: 135, anL: -40, anR: -40, toL: 0, toR: 0, sp: [2, -5.6, 0], ch: [2, 10, 0], nk: [-18, 0, 0], wrR: [80, 0] });
const SC_SQUAT: Pose = pose(ACH, { pos: [0.146, 0.313, -0.148], rot: [-52.3, 76, 0, -52], shL: [-17.1, -24, -57.4], elL: 106.1, shR: [71.6, -52.8, 42.8], elR: 34.9, hdR: 0, hpL: [184.2, 0, 0], hpR: [143.4, 0, 0], knL: 125, knR: 125, anL: -10, anR: -10, toL: 19, toR: 60, sp: [2, -5.6, 0], ch: [2, 10, 0], nk: [-18, 0, 0], wrR: [80, 0] });
/** side crow: the weight shifts onto the left hand, the right hand goes onto its fingertips, then lifts */
const SC_TIP: Pose = pose(SC_CROW, { shR: [60.2, -86.6, 16.3], elR: 71.5, wrR: [46.1, 0], hdR: 0.2 });
const SC_LIFT: Pose = pose(SC_TIP, { elR: 90 });
// (block B poses end)

export const PUSH: Motion[] = [
  {
    id: 'pushup',
    name: 'Push-up',
    view: 66,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, PLANK_TOP, { hold: 0.35 }), key(1.45, PLANK_LOW, { hold: 0.15 }), key(2.55, PLANK_TOP)],
    contacts: [
      { limb: 'hL', from: 0, to: 2.55, at: [0.215, 0.03, 0.02], flat: true, turn: 8 },
      { limb: 'hR', from: 0, to: 2.55, at: [-0.215, 0.03, 0.02], flat: true, turn: 8 },
      { limb: ['fL', 'fR'], from: 0, to: 2.55, y: 'floor', on: 'toes' },
    ],
  },

  // ---------------------------------------------------------------- planche family
  {
    id: 'protracted-plank',
    name: 'Protracted plank',
    view: 92,
    tilt: 9,
    frame: { min: [-0.22, 0, -0.8], max: [0.22, 0.8, 0.28] }, // head to thighs: the upper back spreading and rising
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, PL_PLANK, { hold: 0.4 }), key(1.1, PL_PRO, { hold: 3 }), key(5.0, PL_PLANK)],
    contacts: [...hands(0, 5, 0.2, 0, 10), ...toes(0, 5)],
  },
  {
    id: 'planche-lean',
    name: 'Planche lean',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [key(0, PL_PLANK, { hold: 0.3 }), key(0.9, PL_PRO), key(2.3, PL_LEAN, { hold: 3 }), key(6.3, PL_PRO), key(7.0, PL_PLANK)],
    contacts: [...hands(0, 7, 0.2, 0, 45), ...toes(0, 7)],
  },
  {
    id: 'pseudo-planche-pushup',
    name: 'Pseudo planche push-up',
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, PL_LEAN, { hold: 0.3 }), key(2.2, PPP_LOW, { hold: 0.2 }), key(3.6, PL_LEAN)],
    contacts: [...hands(0, 3.6, 0.2, 0, 45), ...toes(0, 3.6)],
  },
  liftHold('tuck-planche', 'Tuck planche', CROUCH, TUCK_PL, [0.092, -0.524], { lift: TUCK_LIFT }),
  {
    // lift into the tuck, then push the knees back to flatten the back and open the hips
    id: 'adv-tuck-planche',
    name: 'Advanced tuck planche',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    keys: [
      key(0, CROUCH, { hold: 0.3 }),
      key(1.15, TUCK_LIFT),
      key(1.75, TUCK_PL),
      key(2.2, ADV_MID),
      key(2.8, ADV_PL, { hold: 2.4 }),
      key(5.8, ADV_MID),
      key(6.25, TUCK_PL),
      key(6.85, TUCK_LIFT),
      key(7.7, CROUCH),
    ],
    contacts: [...hands(0, 7.7, 0.2, 0, 45), ...toes(0, 1.15, [0.092, -0.524]), ...toes(6.85, 7.7, [0.092, -0.524])],
  },
  liftHold('straddle-planche', 'Straddle planche', STR_LEAN, STR_PL, [0.785, -0.779], { view: 70 }),
  liftHold('planche', 'Planche', FULL_LEAN, FULL_PL, [0.092, -1.044]),
  liftHold('bent-arm-planche', 'Bent-arm planche', BAP_START, BAP, [0.092, -1.098], { hold: 2.5 }),

  {
    id: 'crow',
    name: 'Frog stand',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    keys: [key(0, CROW_SQUAT, { hold: 0.4 }), key(1.3, CROW_LIGHT), key(2.2, CROW, { hold: 2.8 }), key(5.9, CROW_LIGHT), key(6.8, CROW_SQUAT)],
    contacts: [...hands(0, 6.8, 0.2, 0, 12), ...toes(0, 1.3, [0.173, -0.402]), ...toes(5.9, 6.8, [0.173, -0.402])],
  },
  {
    id: 'elbow-lever',
    name: 'Elbow lever',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, ELBOW_SET, { hold: 0.4 }), key(1.7, ELBOW_LEVER, { hold: 3 }), key(6.0, ELBOW_SET)],
    contacts: [...hands(0, 6, 0.104, 0.072, 150), ...toes(0, 0.45, [0.092, -0.984]), ...toes(5.9, 6, [0.092, -0.984])],
  },

  // ---------------------------------------------------------------- dips
  {
    id: 'dip',
    name: 'Dip',
    view: 62,
    tilt: 4,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'dipbars', h: DIP_H }],
    keys: [key(0, DIP_TOP, { hold: 0.4 }), key(1.2, DIP_MID), key(2.0, DIP_LOW, { hold: 0.15 }), key(2.75, DIP_MID), key(3.3, DIP_TOP)],
    contacts: bars(0, 3.3),
  },
  {
    id: 'support-shrug',
    name: 'Support shrug',
    view: 22,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'dipbars', h: DIP_H }],
    frame: { min: [-0.35, 1.2, -0.3], max: [0.35, 2.28, 0.3] }, // head to hips: the shoulders rising to the ears and pushing away
    keys: [key(0, DIP_TOP, { hold: 0.5 }), key(1.3, DIP_SINK, { hold: 0.3 }), key(2.5, DIP_TOP)],
    contacts: bars(0, 2.5),
  },
  {
    id: 'support-hold',
    name: 'Support hold',
    view: 55,
    tilt: 4,
    loop: 'cycle',
    speed: 0.6,
    still: 4,
    props: [{ kind: 'dipbars', h: SUP_H }],
    keys: [
      key(0, SUP_STAND, { hold: 0.4 }),
      key(0.9, SUP_DIP),
      key(1.15, SUP_DRIVE),
      key(1.55, SUP_TOP, sym({ kn: 40 }), { pos: [0, 1.15, -0.01] }),
      key(1.95, SUP_TOP, { hold: 2.4 }),
      key(5.2, SUP_DRIVE),
      key(5.55, SUP_DIP, sym({ kn: 50, hp: [30, 0, 0] }), { pos: [0, 0.92, -0.02] }),
      key(6.3, SUP_STAND),
    ],
    contacts: [
      ...bars(0, 6.3, SUP_H),
      ...feetFlat(0, 0.75, SUP_FEET.ankle),
      ...toes(0.75, 1.08, SUP_FEET.ball),
      ...toes(5.2, 5.45, SUP_FEET.ball),
      ...feetFlat(5.45, 6.3, SUP_FEET.ankle),
    ],
  },

  // ---------------------------------------------------------------- push-up variants
  rep('wall-pushup', 'Wall push-up', WALL_TOP, WALL_LOW, (e) => [
    { limb: 'hL', from: 0, to: e, at: [0.21, 1.3, WALL_Z - 0.03] },
    { limb: 'hR', from: 0, to: e, at: [-0.21, 1.3, WALL_Z - 0.03] },
    { limb: 'fL', from: 0, to: e, at: [0.121, 0.08, -0.687], y: 'floor', flat: true },
    { limb: 'fR', from: 0, to: e, at: [-0.121, 0.08, -0.687], y: 'floor', flat: true },
  ], { view: 108, props: [{ kind: 'wall', z: WALL_Z }] }), // from the room side: from the front the wall hides the head and hands
  rep('incline-pushup', 'Incline push-up', INC_TOP, INC_LOW, (e) => [...hands(0, e, 0.2, 0, 8, INC_H + 0.03), ...toes(0, e)], { view: 72, props: [{ kind: 'box', z: 0.12, w: 0.7, h: INC_H }] }),
  rep('incline-diamond-pushup', 'Incline diamond push-up', pose(INC_TOP, sym({ sh: [80, -8, 40], el: 10 })), pose(INC_LOW, sym({ sh: [10, 40, 75], el: 112 })), (e) => [...hands(0, e, 0.11, 0, -35, INC_H + 0.03), ...toes(0, e)], {
    view: 60,
    props: [{ kind: 'box', z: 0.12, w: 0.7, h: INC_H }],
  }),
  rep('knee-pushup', 'Knee push-up', KNEE_TOP, KNEE_LOW, (e) => [...hands(0, e, 0.2, 0, 8), ...knees(0, e, KNEE_Z)], { view: 70 }),
  rep('wide-pushup', 'Wide push-up', WIDE_TOP, WIDE_LOW, (e) => [...hands(0, e, 0.42, 0, 30), ...toes(0, e)], { view: 40, tilt: 14 }),
  rep('close-grip-pushup', 'Close-grip push-up', CLOSE_TOP, CLOSE_LOW, (e) => [...hands(0, e, 0.15, 0, 0), ...toes(0, e)], { view: 70 }),
  rep('diamond-pushup', 'Diamond push-up', DIA_TOP, DIA_LOW, (e) => [...hands(0, e, 0.11, 0, -35), ...toes(0, e)], { view: 50, tilt: 12 }),
  rep('staggered-pushup', 'Staggered-hand push-up', PLANK_TOP, PLANK_LOW, (e) => [...handAt(0, e, [0.22, 0.03, 0.17], [-0.22, 0.03, -0.1]), ...toes(0, e)], { view: 45, tilt: 12 }),
  rep('deep-pushup', 'Deep push-up on parallettes', DEEP_TOP, DEEP_LOW, (e) => [
    { limb: 'hL', from: 0, to: e, at: [0.25, 0.18, 0] },
    { limb: 'hR', from: 0, to: e, at: [-0.25, 0.18, 0] },
    ...toes(0, e),
  ], { view: 75, down: 1.4, pause: 0.25, up: 1.1, props: [{ kind: 'parallettes', gap: 0.5 }] }),
  {
    id: 'negative-pushup',
    name: 'Negative push-up',
    view: 70,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, PLANK_TOP, { hold: 0.4 }), key(1.6, pose(PLANK_TOP, sym({ sh: [48, 0, 26], el: 60, an: -1.9, kn: 0 })), { pos: [0, 0.33, -0.406], rot: [0, 80.1, 0, 0] }), key(3.6, PLANK_LOW, { hold: 0.4 }), key(5.2, PLANK_TOP)],
    contacts: [...hands(0, 5.2, 0.215, 0.02, 8), ...toes(0, 5.2)],
  },
  {
    id: 'scapula-pushup',
    name: 'Scapula push-up',
    view: 102,
    tilt: 13,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    frame: { min: [-0.22, 0, -0.72], max: [0.22, 0.8, 0.26] }, // head to hips: the chest sinking between the shoulders
    keys: [key(0, SCAP_OUT, { hold: 0.4 }), key(1.5, SCAP_IN, { hold: 0.5 }), key(3.1, SCAP_OUT)],
    contacts: [...hands(0, 3.1, 0.215, 0.02, 8), ...toes(0, 3.1)],
  },
  {
    id: 'pushup-plus',
    name: 'Push-up plus',
    view: 92,
    tilt: 9,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    frame: { min: [-0.22, 0, -0.85], max: [0.22, 0.8, 0.28] }, // head to thighs: the extra push at the top must read
    keys: [key(0, PLANK_TOP, { hold: 0.3 }), key(1.4, PLANK_LOW, { hold: 0.15 }), key(2.5, PLANK_TOP, { hold: 0.2 }), key(3.4, SCAP_OUT, { hold: 0.45 }), key(4.5, PLANK_TOP)],
    contacts: [...hands(0, 4.5, 0.215, 0.02, 8), ...toes(0, 4.5)],
  },
  {
    id: 'archer-pushup',
    name: 'Archer push-up',
    view: 20,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, ARCH_TOP, { hold: 0.3 }), key(1.6, ARCH_LOW, { hold: 0.2 }), key(2.8, ARCH_TOP, { hold: 0.3 }), key(4.4, mirror(ARCH_LOW), { hold: 0.2 }), key(5.6, ARCH_TOP)],
    contacts: [...hands(0, 5.6, 0.56, 0, 45), ...toes(0, 5.6, [0.221, -1.381])],
  },
  {
    id: 'one-arm-pushup',
    name: 'One-arm push-up',
    view: 35,
    tilt: 12,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, OA_TOP, { hold: 0.35 }), key(1.6, OA_LOW, { hold: 0.15 }), key(2.8, OA_TOP)],
    contacts: [{ limb: 'hL', from: 0, to: 2.8, at: [0.07, 0.03, 0], flat: true, turn: 20 }, ...toes(0, 2.8, [0.46, -1.291])],
  },
  {
    id: 'assisted-one-arm-pushup',
    name: 'Assisted one-arm push-up',
    view: 35,
    tilt: 12,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, OA_TOP, ASSIST, { hold: 0.35 }), key(1.6, OA_LOW, ASSIST, { elR: 60 }, { hold: 0.15 }), key(2.8, OA_TOP, ASSIST)],
    contacts: [
      { limb: 'hL', from: 0, to: 2.8, at: [0.07, 0.03, 0], flat: true, turn: 20 },
      { limb: 'hR', from: 0, to: 2.8, at: [-0.46, 0.006, 0.2], on: 'fingers' },
      ...toes(0, 2.8, [0.46, -1.291]),
    ],
  },
  {
    id: 'incline-one-arm-pushup',
    name: 'Incline one-arm push-up',
    view: 40,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'box', z: 0.18, w: 0.5, d: 0.4, h: OAI_H }],
    keys: [key(0, OAI_TOP, { hold: 0.35 }), key(1.6, OAI_LOW, { hold: 0.15 }), key(2.8, OAI_TOP)],
    contacts: [{ limb: 'hL', from: 0, to: 2.8, at: [0.07, OAI_H + 0.03, 0], flat: true, turn: 20 }, ...toes(0, 2.8)],
  },

  // ---------------------------------------------------------------- explosive push-ups: slow lowering, a fast press, hands in the air
  explosive('explosive-pushup', 'Explosive push-up', EXPL_AIR),
  explosive('clap-pushup', 'Clap push-up', CLAP_AIR, 0.38),
  explosive('chest-tap-pushup', 'Chest-tap push-up', CHEST_AIR, 0.5),
  explosive('hip-tap-pushup', 'Hands-to-hips push-up', HIP_AIR, 0.6),
  explosive('back-clap-pushup', 'Behind-the-back clap push-up', BACK_AIR, 0.66),
  explosive('knee-clap-pushup', 'Knee clap push-up', KNEE_AIR, 0.36, { top: KNEE_TOP, low: KNEE_LOW, press: KNEE_PRESS, knees: true }),
  explosive('explosive-incline-pushup', 'Explosive incline push-up', INC_AIR, 0.36, { top: INC_TOP, low: INC_LOW, press: INC_PRESS, catch: INC_CATCH, y: INC_H + 0.03, props: [{ kind: 'box', z: 0.12, w: 0.7, h: INC_H }] }),
  flight('full-body-pushup', 'Full-body explosive push-up', [FLY]),
  flight('superman-pushup', 'Superman push-up', [pose(FLY, sym({ sh: [130, 0, 0], el: 0 })), SUPERMAN, pose(FLY, sym({ sh: [110, 0, 0], el: 6 }))], 0.28),
  {
    id: '360-pushup',
    name: '360 push-up',
    view: 30,
    tilt: 10,
    loop: 'cycle',
    speed: 0.5,
    still: 1,
    keys: [
      key(0, PLANK_TOP, { hold: 0.3 }),
      key(1.3, PLANK_LOW),
      key(1.5, CATCH),
      key(1.62, LAUNCH),
      ...airKeys(1.62, 2.12, LAUNCH, CATCH, 0.3, [
        pose(FLY, sym({ sh: [20, 30, 0], el: 90 }), { rot: [0, 84, 0, 40] }),
        pose(FLY, sym({ sh: [10, 20, 0], el: 110 }), { rot: [0, 88, 0, 150] }),
        pose(FLY, sym({ sh: [20, 30, 0], el: 90 }), { rot: [0, 87, 0, 260] }),
        pose(FLY, { rot: [0, 82, 0, 335] }),
      ]),
      key(2.12, CATCH, { rot: [0, 71.2, 0, 360] }),
      key(2.9, PLANK_TOP, { rot: [0, 71.3, 0, 360], hold: 0.4 }),
      key(4.2, PLANK_LOW, { rot: [0, 87.3, 0, 360] }),
      key(4.4, CATCH, { rot: [0, 71.2, 0, 360] }),
      key(4.52, LAUNCH, { rot: [0, 66.4, 0, 360] }),
      ...airKeys(4.52, 5.02, LAUNCH, CATCH, 0.3, [
        pose(FLY, sym({ sh: [20, 30, 0], el: 90 }), { rot: [0, 84, 0, 320] }),
        pose(FLY, sym({ sh: [10, 20, 0], el: 110 }), { rot: [0, 88, 0, 210] }),
        pose(FLY, sym({ sh: [20, 30, 0], el: 90 }), { rot: [0, 87, 0, 100] }),
        pose(FLY, { rot: [0, 82, 0, 25] }),
      ]),
      key(5.02, CATCH, { rot: [0, 71.2, 0, 0] }),
      key(5.8, PLANK_TOP, { rot: [0, 71.3, 0, 0] }),
    ],
    contacts: [
      ...hands(0, 1.5, 0.215, 0.02, 8),
      ...toes(0, 1.58, [0.092, -1.33]),
      ...hands(2.12, 4.4, 0.215, 0.02, 8),
      ...toes(2.12, 4.48, [0.092, -1.33]),
      ...hands(5.02, 5.8, 0.215, 0.02, 8),
      ...toes(5.02, 5.8, [0.092, -1.33]),
    ],
  },

  // ---------------------------------------------------------------- bench dips and triceps extension
  {
    id: 'bench-dip',
    name: 'Bench dip',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'box', z: BENCH_Z, w: 0.8, h: 0.45 }],
    keys: [key(0, BD_TOP, { hold: 0.35 }), key(1.45, BD_LOW, { hold: 0.15 }), key(2.55, BD_TOP)],
    contacts: [...benchHands(0, 2.55), ...feetFlat(0, 2.55, [0.092, 0.321])],
  },
  {
    id: 'straight-leg-bench-dip',
    name: 'Straight-leg bench dip',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'box', z: BENCH_Z, w: 0.8, h: 0.45 }],
    keys: [key(0, BDS_TOP, { hold: 0.35 }), key(1.45, BDS_LOW, { hold: 0.15 }), key(2.55, BDS_TOP)],
    contacts: [...benchHands(0, 2.55), ...heels(0, 2.55, 0.706, 0.075)],
  },
  {
    id: 'feet-elevated-bench-dip',
    name: 'Feet-elevated bench dip',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [
      { kind: 'box', z: BENCH_Z, w: 0.8, h: 0.45 },
      { kind: 'box', z: 0.8, w: 0.6, d: 0.35, h: 0.45 },
    ],
    keys: [key(0, BDE_TOP, { hold: 0.35 }), key(1.45, BDE_LOW, { hold: 0.15 }), key(2.55, BDE_TOP)],
    contacts: [...benchHands(0, 2.55), ...heels(0, 2.55, 0.784, 0.525)],
  },
  {
    id: 'triceps-extension',
    name: 'Bodyweight triceps extension',
    view: 55,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'bar', h: TRI_BAR, z: 0 }],
    keys: [key(0, TRI_TOP, { hold: 0.35 }), key(1.5, TRI_LOW, { hold: 0.15 }), key(2.65, TRI_TOP)],
    contacts: [triHand('hL'), triHand('hR'), ...toes(0, 2.65)],
  },

  // ---------------------------------------------------------------- lean drills
  {
    id: 'lean-rocks',
    name: 'Forward-lean rocks',
    view: 84,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    frame: { min: [-0.24, 0, -0.95], max: [0.24, 0.8, 0.45] }, // head to knees: the shoulders travelling over the hands
    keys: [key(0, ROCK_BACK, { hold: 0.2 }), key(1.5, ROCK_FWD, { hold: 0.35 }), key(3.1, ROCK_BACK)],
    contacts: [...hands(0, 3.1, 0.2, 0, 45), ...toes(0, 3.1)],
  },

  // ---------------------------------------------------------------- block A1 motions: box-, band- and weight-assisted planche work
  {
    id: 'box-tuck-lean',
    name: 'Box-supported tuck planche lean',
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    props: [BOX_TUCK],
    keys: [key(0, BTL_SET, { hold: 0.5 }), key(1.9, BTL_LEAN, { hold: 3 }), key(6.4, BTL_SET)],
    contacts: [...hands(0, 6.4, 0.2, 0, 45), ...boxToes(0, 6.4, 0.092, -0.482)],
  },
  { ...liftHold('band-tuck-planche', 'Band-assisted tuck planche', CROUCH, TUCK_PL, [0.092, -0.524], { lift: TUCK_LIFT, view: 64 }), props: bandRig(-0.17), frame: { min: [-0.3, 0, -0.5], max: [0.3, 1, 0.7] } },
  {
    id: 'box-adv-tuck-lean',
    name: 'Box-supported advanced tuck planche lean',
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    props: [BOX_ADV],
    keys: [key(0, BAL_SET, { hold: 0.5 }), key(1.9, BAL_LEAN, { hold: 3 }), key(6.4, BAL_SET)],
    contacts: [...hands(0, 6.4, 0.2, 0, 45), ...boxToes(0, 6.4, 0.092, -0.934)],
  },
  {
    // the advanced tuck planche path (crouch, tuck, open to advanced tuck and back) inside a band from the bar
    id: 'band-adv-tuck-planche',
    name: 'Band-assisted advanced tuck planche',
    view: 66,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 4,
    props: bandRig(-0.03),
    frame: { min: [-0.3, 0, -0.65], max: [0.3, 1, 0.75] },
    keys: [
      key(0, CROUCH, { hold: 0.3 }),
      key(1.15, TUCK_LIFT),
      key(1.75, TUCK_PL),
      key(2.2, ADV_MID),
      key(2.8, ADV_PL, { hold: 2.4 }),
      key(5.8, ADV_MID),
      key(6.25, TUCK_PL),
      key(6.85, TUCK_LIFT),
      key(7.7, CROUCH),
    ],
    contacts: [...hands(0, 7.7, 0.2, 0, 45), ...toes(0, 1.15, [0.092, -0.524]), ...toes(6.85, 7.7, [0.092, -0.524])],
  },
  {
    id: 'box-straddle-lean',
    name: 'Box-supported straddle planche lean',
    view: 115,
    tilt: 18,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    props: [BOX_STR],
    keys: [key(0, BSL_SET, { hold: 0.5 }), key(1.9, BSL_LEAN, { hold: 3 }), key(6.4, BSL_SET)],
    contacts: [...hands(0, 6.4, 0.2, 0, 45), ...boxToes(0, 6.4, 0.788, -0.803)],
  },
  {
    id: 'box-straddle-planche-pushup',
    name: 'Box-supported straddle planche push-up',
    view: 115,
    tilt: 18,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [BOX_STR],
    keys: [key(0, BSL_LEAN, { hold: 0.4 }), key(2.1, BSP_LOW, { hold: 0.2 }), key(3.5, BSL_LEAN)],
    contacts: [...hands(0, 3.5, 0.2, 0, 45), ...boxToes(0, 3.5, 0.788, -0.803)],
  },
  { ...liftHold('band-straddle-planche', 'Band-assisted straddle planche', STR_LEAN, STR_PL, [0.785, -0.779], { view: 32 }), props: bandRig(-0.03), tilt: 12, frame: { min: [-0.75, 0, -0.9], max: [0.75, 0.9, 0.7] } },
  { ...liftHold('band-planche', 'Band-assisted planche', FULL_LEAN, FULL_PL, [0.092, -1.044], { view: 66 }), props: bandRig(0), frame: { min: [-0.3, 0, -1.2], max: [0.3, 0.9, 0.75] } },
  {
    // the pseudo planche push-up with a loaded backpack (the engine has no weight vest)
    id: 'weighted-pseudo-planche-pushup',
    name: 'Weighted pseudo planche push-up',
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'weight', type: 'backpack' }],
    keys: [key(0, PL_LEAN, { hold: 0.3 }), key(2.2, PPP_LOW, { hold: 0.2 }), key(3.6, PL_LEAN)],
    contacts: [...hands(0, 3.6, 0.2, 0, 45), ...toes(0, 3.6)],
  },

  // (block A1 motions end)

  // ---------------------------------------------------------------- block A2 motions: bent-arm planche stages, straight-arm frog, tuck negatives and leans
  {
    // frog stand first, then the arms push straight and the upper back rounds; back down through the frog to the feet
    id: 'straight-arm-frog',
    name: 'Straight-arm frog',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    keys: [key(0, CROW_SQUAT, { hold: 0.3 }), key(1.1, CROW_LIGHT), key(1.9, CROW, { hold: 0.5 }), key(3.1, SA_FROG, { hold: 2.2 }), key(6.2, CROW), key(7.0, CROW_LIGHT), key(7.8, CROW_SQUAT)],
    contacts: [...hands(0, 7.8, 0.2, 0, 12), ...toes(0, 1.1, [0.173, -0.402]), ...toes(7.0, 7.8, [0.173, -0.402])],
  },
  liftHold('tuck-bent-arm-planche', 'Tuck bent-arm planche', TBAP_START, TBAP, [0.092, -0.524], { hold: 2.5 }),
  {
    // float into the tuck, then open the legs wide and straight while leaning further; back to the tuck and the feet
    id: 'straddle-bent-arm-planche',
    name: 'Straddle bent-arm planche',
    view: 70,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [
      key(0, TBAP_START, { hold: 0.4 }),
      key(1.6, TBAP, { hold: 0.3 }),
      key(2.35, SBAP_MID),
      key(2.95, SBAP, { hold: 2.45 }),
      key(6.0, SBAP_MID),
      key(6.6, TBAP),
      key(7.7, TBAP_START),
    ],
    contacts: [...hands(0, 7.7, 0.2, 0, 45), ...toes(0, 0.4, [0.092, -0.524]), ...toes(7.6, 7.7, [0.092, -0.524])],
  },
  {
    // up into the tuck planche, lower for 3 s to the tuck bent-arm planche, hold, feet down and reset
    id: 'tuck-planche-negative',
    name: 'Tuck planche negative',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    keys: [key(0, CROUCH, { hold: 0.2 }), key(0.95, TUCK_LIFT), key(1.45, TUCK_PL, { hold: 0.3 }), key(4.75, TBAP, { hold: 1.8 }), key(7.25, TBAP_START), key(8.0, CROUCH)],
    contacts: [...hands(0, 8, 0.2, 0, 45), ...toes(0, 0.95, [0.092, -0.524]), ...toes(7.15, 8, [0.092, -0.524])],
  },
  rep('tuck-lean-pushup', 'Tuck lean push-up', TLP_TOP, TLP_LOW, (end) => [...hands(0, end, 0.2, 0, 45), ...toes(0, end, [0.092, -0.5])], { view: 80, tilt: 6, down: 1.3, up: 1.1 }),
  {
    // hips high over the hands, lean until the toes leave the floor, then back
    id: 'hips-high-lean',
    name: 'Hips-high lean',
    view: 70,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, HHL_START, { hold: 0.5 }), key(2.0, HHL_LEAN, { hold: 1.2 }), key(4.6, HHL_START)],
    contacts: [...hands(0, 4.6, 0.2, 0, 12), ...toes(0, 1.75, [0.092, -0.5]), ...toes(3.35, 4.6, [0.092, -0.5])],
  },

  // (block A2 motions end)

  // ---------------------------------------------------------------- block A3 motions: 90-degree push-ups and the 360 turn-through
  ninety('ninety-degree-pushup', '90-degree push-up', [N90_1, N90_2, N90_3, N90_4, N90_LOW], [0.65, 0.65, 0.65, 0.6, 0.5]),
  ninety('tuck-ninety-pushup', 'Tuck 90-degree push-up', [T90_1, T90_2, T90_3, T90_LOW], [0.6, 0.7, 0.7, 0.6]),
  ninety('straddle-ninety-pushup', 'Straddle 90-degree push-up', [S90_1, S90_2, S90_3, S90_LOW], [0.65, 0.65, 0.7, 0.65]),
  {
    // as slow as possible from the handstand into the tuck bent-arm planche, a pause, then the feet come down behind the
    // hands and the hips sit back into the crouch; the rep fades out and starts again from the top
    id: 'tuck-ninety-negative',
    name: 'Tuck 90-degree push-up negative',
    view: 90,
    tilt: 6,
    loop: 'fade',
    speed: 0.7,
    still: 4,
    keys: [
      key(0, N90_HS, { hold: 0.6 }),
      key(1.7, T90_1),
      key(2.8, T90_2),
      key(3.8, T90_3),
      key(4.6, T90_LOW, { hold: 0.6 }),
      key(6.0, T90_TOUCH, { hold: 0.2 }),
      key(7.1, CROUCH, { hold: 0.6 }),
    ],
    contacts: [...hands(0, 7.7, 0.2, 0, 45), ...toes(5.9, 7.7, [0.092, -0.524])],
  },
  {
    // the 360 turn-through, slowly one way (to the left, over the left hand first) and back the other way
    id: 'pushup-turn-through',
    name: '360 turn-through',
    view: 20,
    tilt: 12,
    loop: 'cycle',
    speed: 0.8,
    still: 5,
    ...retrace(TT_FWD, TT_PINS),
  },

  // (block A3 motions end)

  // ---------------------------------------------------------------- block A4 motions: push-up and dip variants
  rep('close-grip-incline-pushup', 'Close-grip incline push-up', CGI_TOP, CGI_LOW, (e) => [...hands(0, e, 0.15, 0, 0, INC_H + 0.03), ...toes(0, e)], {
    view: 70,
    props: [{ kind: 'box', z: 0.12, w: 0.7, h: INC_H }],
  }),
  {
    // a plate on a dipping belt: the same dip, a little slower
    id: 'weighted-dip',
    name: 'Weighted dip',
    view: 62,
    tilt: 4,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'dipbars', h: DIP_H }, { kind: 'weight', type: 'belt' }],
    keys: [key(0, WD_TOP, { hold: 0.4 }), key(1.35, WD_MID), key(2.25, WD_LOW, { hold: 0.2 }), key(3.1, WD_MID), key(3.75, WD_TOP)],
    contacts: bars(0, 3.75),
  },
  {
    // kneeling in a band looped around the front of the bars: it stretches and helps most at the bottom
    id: 'band-dip',
    name: 'Band-assisted dip',
    view: 62,
    tilt: 4,
    loop: 'cycle',
    speed: 0.6,
    still: 2,
    props: [{ kind: 'dipbars', h: DIP_H }, ...KNEE_BAND!],
    keys: [key(0, BND_TOP, { hold: 0.4 }), key(1.2, BND_MID), key(2.0, BND_LOW, { hold: 0.15 }), key(2.75, BND_MID), key(3.3, BND_TOP)],
    contacts: bars(0, 3.3),
  },
  {
    // the alternating push-up: a slow negative, knees down at the bottom, press up from the knees, legs straight again
    id: 'negative-knee-pushup',
    name: 'Negative push-up with knee press',
    view: 66,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, PLANK_TOP, { hold: 0.3 }), key(2.8, PLANK_LOW, { hold: 0.15 }), key(3.25, NK_LOW, { hold: 0.2 }), key(4.45, NK_TOP, { hold: 0.2 }), key(5.35, PLANK_TOP)],
    contacts: [...hands(0, 5.35, 0.215, 0.02, 8), ...toes(0, 5.35, [0.092, -1.33]), ...knees(3.15, 4.65, NK_Z)],
  },
  {
    // one hand slides out along the floor as the body lowers over the other arm, and back in on the press; both sides
    id: 'slide-pushup',
    name: 'Slide push-up',
    view: 20,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, PLANK_TOP, { hold: 0.3 }), key(1.8, SL_LOW, { hold: 0.2 }), key(3.0, PLANK_TOP, { hold: 0.3 }), key(4.8, mirror(SL_LOW), { hold: 0.2 }), key(6.0, PLANK_TOP)],
    contacts: [slideHand('hR', -0.215, 0.3, 1.8, 2.0, 3.0, 6.0), slideHand('hL', 0.215, 3.3, 4.8, 5.0, 6.0, 6.0), ...toes(0, 6.0)],
  },

  // (block A4 motions end)

  // ---------------------------------------------------------------- block B motions
  {
    id: 'one-arm-elbow-lever-set',
    name: 'One-arm elbow lever set',
    view: 60,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, OAE_BACK, { hold: 0.5 }), key(1.6, OAE_LEAN, { hold: 2.5 }), key(5.3, OAE_BACK)],
    contacts: [oaeHand(0, 5.3), oaeFree(0, 5.3), ...oaeFeet(0, 5.3)],
  },
  {
    id: 'one-arm-elbow-lever-foot-lifts',
    name: 'One-arm elbow lever foot lifts',
    view: 60,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, OAE_LEAN, { hold: 0.4 }), key(1.1, OAE_LIFT_L, { hold: 0.8 }), key(2.6, OAE_LEAN, { hold: 0.3 }), key(3.6, OAE_LIFT_R, { hold: 0.8 }), key(5.1, OAE_LEAN)],
    contacts: [oaeHand(0, 5.1), oaeFree(0, 5.1), oaeFoot('fL', 0, 0.45), oaeFoot('fL', 2.5, 5.1), oaeFoot('fR', 0, 2.95), oaeFoot('fR', 5.0, 5.1)],
  },
  {
    id: 'one-arm-elbow-lever-block',
    name: 'One-arm elbow lever, hand on a block',
    view: 60,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, OAE_BLOCK_LEAN, { hold: 0.4 }), key(1.5, OAE_BLOCK, { hold: 2.5 }), key(5.2, OAE_BLOCK_LEAN)],
    contacts: [oaeHand(0, 5.2), oaeFree(0, 5.2, [-0.4, 0.13, 0.56], 'surface'), ...oaeFeet(0, 0.5), ...oaeFeet(5.1, 5.2)],
    props: [OAE_BLOCK_PROP],
  },
  {
    id: 'one-arm-elbow-lever-fingertip',
    name: 'One-arm elbow lever, fingertip assist',
    view: 60,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, OAE_TIP_LEAN, { hold: 0.4 }), key(1.5, OAE_TIPS, { hold: 2.5 }), key(5.2, OAE_TIP_LEAN)],
    contacts: [oaeHand(0, 5.2), oaeTips(0, 5.2), ...oaeFeet(0, 0.5), ...oaeFeet(5.1, 5.2)],
  },
  {
    id: 'one-arm-elbow-lever-finger',
    name: 'One-arm elbow lever, one-finger assist',
    view: 38,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [key(0, OAE_STR_LEAN, { hold: 0.4 }), key(1.5, OAE_STRADDLE, { hold: 0.8 }), key(3.2, OAE_ONE, { hold: 2 }), key(6.1, OAE_STRADDLE, { ixR: 0, hold: 0.3 }), key(7.3, OAE_STR_LEAN)],
    contacts: [oaeHand(0, 7.3), oaeTips(0, 2.4), { ...oaeTips(2.95, 5.4), on: 'finger' }, oaeTips(5.95, 7.3), oaeFoot('fL', 0, 0.5, [0.45, -1.051]), oaeFoot('fR', 0, 0.5, [-0.47, -1.015]), oaeFoot('fL', 7.2, 7.3, [0.45, -1.051]), oaeFoot('fR', 7.2, 7.3, [-0.47, -1.015])],
  },
  {
    id: 'one-arm-elbow-lever',
    name: 'One-arm elbow lever',
    view: 60,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    keys: [key(0, OAE_TIP_LEAN, { hold: 0.4 }), key(1.5, OAE_TIPS, { hold: 0.5 }), key(2.9, OAE_HOLD, { hold: 3 }), key(7.2, OAE_TIPS, { hold: 0.3 }), key(8.4, OAE_TIP_LEAN)],
    contacts: [oaeHand(0, 8.4), oaeTips(0, 2.05), oaeTips(7.1, 8.4), ...oaeFeet(0, 0.5), ...oaeFeet(8.3, 8.4)],
  },
  {
    id: 'elbow-lever-toe-taps',
    name: 'Elbow lever toe taps',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, ELT_LEAN, { hold: 0.3 }), key(0.8, ELT_UP_L, { hold: 0.5 }), key(1.8, ELT_LEAN, { hold: 0.3 }), key(2.6, ELT_UP_R, { hold: 0.5 }), key(3.6, ELT_LEAN)],
    contacts: [...hands(0, 3.6, 0.104, 0.072, 150), oaeFoot('fL', 0, 0.35, ELT_BALL), oaeFoot('fL', 1.7, 3.6, ELT_BALL), oaeFoot('fR', 0, 2.15, [-ELT_BALL[0], ELT_BALL[1]]), oaeFoot('fR', 3.5, 3.6, [-ELT_BALL[0], ELT_BALL[1]])],
  },
  {
    id: 'tilted-elbow-lever',
    name: 'Tilted elbow lever on parallettes',
    view: 14, // nearly head-on: the body tipping from one hand to the other
    tilt: 10,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [key(0, TEL_SET, { hold: 0.4 }), key(1.5, TEL_MID, { hold: 0.4 }), key(2.8, TEL_LEFT, { hold: 2 }), key(5.8, TEL_MID, { hold: 0.3 }), key(7.1, TEL_RIGHT, { hold: 2 }), key(10.1, TEL_MID, { hold: 0.3 }), key(11.3, TEL_SET)],
    contacts: [...telHands(0, 11.3), ...toes(0, 0.5, [0.092, -0.882]), ...toes(11.2, 11.3, [0.092, -0.882])],
    props: [TEL_PROP],
  },
  {
    id: 'side-crow',
    name: 'Side crow with finger assist',
    view: 238, // from the free side: the feet leaving the floor and the free hand lifting
    tilt: 14,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, SC_SQUAT, { hold: 0.4 }), key(1.4, SC_CROW, { hold: 1.2 }), key(3.2, SC_TIP, { hold: 0.4 }), key(3.9, SC_LIFT, { hold: 0.8 }), key(5.6, SC_CROW, { hold: 0.6 }), key(7.0, SC_SQUAT)],
    contacts: [oaeHand(0, 7.0), { limb: 'hR', from: 0, to: 2.7, at: [-0.286, 0.03, 0.079], flat: true, turn: 180 }, { limb: 'hR', from: 2.75, to: 3.6, at: [-0.27, 0.006, -0.09], on: 'fingers' }, { limb: 'hR', from: 5.55, to: 7.0, at: [-0.286, 0.03, 0.079], flat: true, turn: 180 }, ...achFeet(0, 0.5, SC_FEET), ...achFeet(6.9, 7.0, SC_FEET)],
  },
  {
    id: 'airchair-lean',
    name: 'Side-chair lean',
    view: 30,
    tilt: 10,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, OAE_LEAN, { hold: 0.5 }), key(1.7, ACH_LEAN, { hold: 2.2 }), key(5.1, OAE_LEAN)],
    contacts: [oaeHand(0, 5.1), achFree(0, 5.1), ...oaeFeet(0, 5.1)],
  },
  {
    id: 'airchair-hip-turn',
    name: 'Airchair hips-up turn',
    view: 30,
    tilt: 10,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, ACH_LEAN, { hold: 0.4 }), key(1.5, ACH_TURN, { hold: 2.2 }), key(4.9, ACH_LEAN)],
    contacts: [
      oaeHand(0, 4.9),
      achFree(0, 4.9),
      { limb: 'fL', from: 0, to: 4.9, moves: [[0.4, [0.079, 0.022, -1.091]], [1.5, [0.137, 0.022, -1.061]], [3.7, [0.137, 0.022, -1.061]], [4.9, [0.079, 0.022, -1.091]]], y: 'floor', on: 'toes' },
      { limb: 'fR', from: 0, to: 4.9, moves: [[0.4, [-0.109, 0.022, -1.083]], [1.5, [-0.184, 0.022, -1.084]], [3.7, [-0.184, 0.022, -1.084]], [4.9, [-0.109, 0.022, -1.083]]], y: 'floor', on: 'toes' },
    ],
  },
  {
    id: 'airchair-pushup',
    name: 'Airchair-position push-up',
    view: 30,
    tilt: 10,
    loop: 'cycle',
    speed: 0.7,
    still: 0,
    keys: [key(0, ACH_TURN, { hold: 0.4 }), key(1.4, ACH_PUSH_LOW, { hold: 0.2 }), key(2.4, ACH_TURN)],
    contacts: [oaeHand(0, 2.4), achFree(0, 2.4), ...achFeet(0, 2.4, ACH_TURN_FEET)],
  },
  {
    id: 'airchair-tiptoe',
    name: 'Airchair tiptoe',
    view: 30,
    tilt: 10,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    keys: [key(0, ACH_TOE, { hold: 0.5 }), key(1.4, ACH_TOE_ONE, { hold: 0.6 }), key(2.9, ACH_HOLD_BACK, { hold: 1.5 }), key(5.4, ACH_TOE_ONE, { hold: 0.4 }), key(6.7, ACH_TOE)],
    contacts: [oaeHand(0, 6.7), oaeFoot('fL', 0, 2.05, ACH_WIDE_FEET[0]), oaeFoot('fL', 5.35, 6.7, ACH_WIDE_FEET[0]), oaeFoot('fR', 0, 0.55, ACH_WIDE_FEET[1]), oaeFoot('fR', 6.6, 6.7, ACH_WIDE_FEET[1])],
  },
  {
    id: 'airchair-fingertip',
    name: 'Fingertip-assisted airchair',
    view: 30,
    tilt: 10,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [key(0, ACH_TOE, { hold: 0.5 }), key(1.4, ACH_TOE_ONE, { hold: 0.3 }), key(2.8, ACH_TIPS, { hold: 2.5 }), key(6.2, ACH_TOE_ONE, { hold: 0.3 }), key(7.5, ACH_TOE)],
    contacts: [oaeHand(0, 7.5), achTips(2.8, 5.3), oaeFoot('fL', 0, 1.75, ACH_WIDE_FEET[0]), oaeFoot('fL', 6.15, 7.5, ACH_WIDE_FEET[0]), oaeFoot('fR', 0, 0.55, ACH_WIDE_FEET[1]), oaeFoot('fR', 7.4, 7.5, ACH_WIDE_FEET[1])],
  },
  {
    id: 'airchair',
    name: 'Airchair',
    view: 30,
    tilt: 10,
    loop: 'cycle',
    speed: 0.7,
    still: 3,
    keys: [key(0, ACH_TOE, { hold: 0.5 }), key(1.4, ACH_TOE_ONE, { hold: 0.3 }), key(2.8, ACH_TIPS, { hold: 0.6 }), key(3.9, ACH_HOLD, { hold: 3 }), key(7.8, ACH_TIPS, { hold: 0.4 }), key(9.1, ACH_TOE_ONE, { hold: 0.3 }), key(10.4, ACH_TOE)],
    contacts: [oaeHand(0, 10.4), achTips(2.8, 3.45), achTips(7.75, 8.2), oaeFoot('fL', 0, 1.75, ACH_WIDE_FEET[0]), oaeFoot('fL', 9.05, 10.4, ACH_WIDE_FEET[0]), oaeFoot('fR', 0, 0.55, ACH_WIDE_FEET[1]), oaeFoot('fR', 10.3, 10.4, ACH_WIDE_FEET[1])],
  },
  // (block B motions end)
];

