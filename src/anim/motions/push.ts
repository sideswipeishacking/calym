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
/** both feet on the balls (or tops) of the toes: at ball position [±x, z], or where the pose puts them at `from` */
const toes = (from: number, to: number, ball?: [number, number]): Contact[] =>
  ball
    ? [
        { limb: 'fL', from, to, at: [ball[0], 0.022, ball[1]], y: 'floor', on: 'toes' },
        { limb: 'fR', from, to, at: [-ball[0], 0.022, ball[1]], y: 'floor', on: 'toes' },
      ]
    : [{ limb: ['fL', 'fR'], from, to, y: 'floor', on: 'toes' }];

/** prone plank on straight arms, hands under the shoulders, on the toes */
const PLANK_TOP: Pose = pose(PALMS, sym({ sh: [77.8, 11.3, 20], el: 0, wr: [0, 0], sc: [0, 8], hp: [0, 0, 0], kn: 0, an: -10, to: 70 }), {
  pos: [0, 0.458, -0.439],
  rot: [0, 71.8, 0, 0],
  sp: [3, 0, 0],
  ch: [2, 0, 0],
  nk: [-8, 0, 0],
});

/** bottom of a push-up: chest a few centimetres off the floor, elbows back at about 45 degrees */
const PLANK_LOW: Pose = pose(PLANK_TOP, sym({ sh: [20, 0, 30], el: 100, sc: [0, -6] }), {
  pos: [0, 0.205, -0.4],
  rot: [0, 85.5, 0, 0],
});

// ---------------------------------------------------------------- planche family
// hands flat at x ±0.2, z 0, fingers turned out about 45 degrees

/** plank with the hands under the shoulders and the heels pushed back over the balls of the feet */
const PL_PLANK: Pose = pose(PALMS, sym({ sh: [72, 0, 18], el: 0, sc: [0, 8], hp: [0, 0, 0], kn: 0, an: 4, to: 64 }), {
  pos: [0, 0.457, -0.408],
  rot: [0, 71.8, 0, 0],
  sp: [3, 0, 0],
  ch: [2, 0, 0],
  nk: [-8, 0, 0],
});
/** the same plank pushed tall: shoulder blades spread, upper back slightly round, pelvis tucked */
const PL_PRO: Pose = pose(PL_PLANK, sym({ sc: [-4, 24], sh: [70, 0, 18], to: 60 }), { pos: [0, 0.512, -0.439], rot: [0, 68, 0, 0], sp: [7, 0, 0], ch: [9, 0, 0], nk: [-2, 0, 0] });
/** planche lean: up on the tips of the toes, shoulders about 10 cm past the wrists, arms locked */
const PL_LEAN: Pose = pose(PL_PRO, sym({ sh: [55, 0, 16], an: -30, to: 92, sc: [-6, 24] }), { pos: [0, 0.484, -0.344], rot: [0, 68.5, 0, 0], sp: [4, 0, 0], ch: [6, 0, 0], nk: [-6, 0, 0] });
/** bottom of a pseudo planche push-up: chest low, shoulders far ahead of the hands, elbows brushing the ribs */
const PPP_LOW: Pose = pose(PL_LEAN, sym({ sh: [12, 0, 30], el: 100, sc: [-2, 0], an: -14, to: 95 }), { pos: [0, 0.22, -0.28], rot: [0, 86, 0, 0], sp: [2, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0] });

/** straight planche arms: locked, shoulder blades pushed apart and down */
const PL_ARMS = (e: number): Pose => sym({ sh: [e, 0, 14], el: 0, sc: [-8, 26], wr: [0, 0], hd: 0 });
/** crouched with the hands on the floor, shoulders over the wrists, on the balls of the feet */
const CROUCH: Pose = pose(PALMS, PL_ARMS(64), sym({ sc: [0, 14], hp: [129, 0, 0], kn: 136, an: -14, to: 75 }), {
  pos: [0, 0.508, -0.416],
  rot: [0, 65.2, 0, 0],
  sp: [14, 0, 0],
  ch: [10, 0, 0],
  nk: [-22, 0, 0],
});
/** rocked forward until the feet go light: weight over the hands, toes still touching */
const TUCK_LIFT: Pose = pose(PL_ARMS(46), sym({ hp: [98, 0, 0], kn: 118, an: -24, to: 90 }), { pos: [0, 0.521, -0.128], rot: [0, 72.1, 0, 0], sp: [16, 0, 0], ch: [13, 0, 0], nk: [-14, 0, 0] });
/** tuck planche: knees to the chest, hips at shoulder height, back rounded, arms locked */
const TUCK_PL: Pose = pose(PL_ARMS(42), sym({ hp: [132, 0, 0], kn: 142, an: -40, to: 36 }), { pos: [0, 0.522, -0.167], rot: [0, 67.3, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], nk: [-14, 0, 0] });
/** on the way from tuck to advanced tuck: knees pass under the hips with the hips lifted */
const ADV_MID: Pose = pose(PL_ARMS(44), sym({ hp: [80, 0, 0], kn: 128, an: -40, to: 30 }), { pos: [0, 0.551, -0.072], rot: [0, 88.7, 0, 0], sp: [10, 0, 0], ch: [9, 0, 0], nk: [-14, 0, 0] });
/** advanced tuck: flat back, hips open, knees bent behind and below the hips */
const ADV_PL: Pose = pose(PL_ARMS(42), sym({ hp: [38, 0, 0], kn: 70, an: -40, to: 30 }), { pos: [0, 0.416, -0.018], rot: [0, 84.8, 0, 0], sp: [4, 0, 0], ch: [5, 0, 0], nk: [-14, 0, 0] });
/** straddle planche: legs wide and straight, hips level with the shoulders */
const STR_PL: Pose = pose(PL_ARMS(40), sym({ hp: [44, 108, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.369, -0.022], rot: [0, 81.8, 0, 0], sp: [1, 0, 0], ch: [2, 0, 0], nk: [-14, 0, 0] });
/** deep straddle lean with the feet still down on the tops of the toes */
const STR_LEAN: Pose = pose(STR_PL, sym({ hp: [44, 96, 0], an: -60, to: -54 }), { pos: [0, 0.294, -0.048], rot: [0, 66.2, 0, 0] });
/** full planche: one straight line from shoulders to toes, level with the floor */
const FULL_PL: Pose = pose(PL_ARMS(40), sym({ hp: [-10, 0, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.325, 0.009], rot: [0, 82.1, 0, 0], sp: [1, 0, 0], ch: [1, 0, 0], nk: [-14, 0, 0] });
/** deep planche lean, legs together, feet down on the tops of the toes */
const FULL_LEAN: Pose = pose(FULL_PL, sym({ hp: [0, 0, 0], an: -62, to: -43 }), { pos: [0, 0.321, -0.028], rot: [0, 74.7, 0, 0] });
/** bent-arm planche: body level and low, elbows bent against the hips */
const BAP: Pose = pose(PALMS, sym({ sh: [10, 0, 30], el: 85, sc: [-6, 4], hp: [-6, 0, 0], kn: 0, an: -40, to: 0 }), { pos: [0, 0.272, 0.01], rot: [0, 88.4, 0, 0], sp: [1, 0, 0], ch: [1, 0, 0], nk: [-18, 0, 0] });
const BAP_START: Pose = pose(BAP, sym({ hp: [0, 0, 0], an: -62, to: -38 }), { pos: [0, 0.226, -0.06], rot: [0, 79.9, 0, 0] });

// ---------------------------------------------------------------- balances on bent arms

/** frog stand: knees resting on the backs of the bent elbows, hips high, head forward, feet tucked behind */
const CROW: Pose = pose(PALMS, sym({ sh: [60, 0, 10], el: 90, sc: [-4, 16], hp: [131.5, 27.3, -45], kn: 128, an: -40, to: 0 }), {
  pos: [0, 0.734, -0.048],
  rot: [0, 121.2, 0, 0],
  sp: [12.3, 0, 0],
  ch: [16, 0, 0],
  nk: [-40, 0, 0],
});
/** deep squat on the balls of the feet, hands down, knees pressed against the elbows, weight still back */
const CROW_SQUAT: Pose = pose(CROW, sym({ hp: [131.4, 27.3, -45], kn: 131.6, an: -22, to: 92 }), { pos: [0, 0.54, -0.334], rot: [0, 69.7, 0, 0], nk: [-30, 0, 0] });
/** leaning in: weight into the hands, toes just touching */
const CROW_LIGHT: Pose = pose(CROW, sym({ kn: 128, an: 0, to: 92 }), { pos: [0, 0.65, -0.2], rot: [0, 95, 0, 0], nk: [-36, 0, 0] });

/** elbow lever: body level, balanced on the elbows dug into the belly, fingers turned back */
const ELBOW_LEVER: Pose = pose(PALMS, { shL: [15.4, -39.7, -18.1], shR: [15.4, -39.7, -18.1], elL: 67, elR: 67, scL: [-6, 10], scR: [-6, 10] }, sym({ hp: [0, 0, 0], kn: 0, an: -40, to: 0 }), {
  pos: [0, 0.344, 0],
  rot: [0, 92.8, 0, 0],
  sp: [2, 0, 0],
  ch: [2, 0, 0],
  nk: [-24, 0, 0],
});
/** set up for the lever: elbows in, toes still on the floor */
const ELBOW_SET: Pose = pose(ELBOW_LEVER, sym({ an: -20, to: 70 }), { pos: [0, 0.309, -0.013], rot: [0, 80.3, 0, 0], nk: [-10, 0, 0] });

// ---------------------------------------------------------------- dips
// parallel bars along z at x ±0.26; wrists 5 cm above the grip

const DIP_H = 1.35;
/** both hands gripping the dip bars */
const bars = (from: number, to: number, h = DIP_H): Contact[] => [
  { limb: 'hL', from, to, at: [0.26, h + 0.05, 0] },
  { limb: 'hR', from, to, at: [-0.26, h + 0.05, 0] },
];
/** straight-arm support: shoulders pushed down away from the ears, legs together and still */
const DIP_TOP: Pose = pose(STAND, GRIP, sym({ sh: [8, 90, 0], el: 0, pr: 0, sc: [-12, 4], hp: [10, 0, 0], kn: 12, an: -30, hd: 0.9 }), {
  pos: [0, 1.503, -0.02],
  rot: [0, 4, 0, 0],
  sp: [2, 0, 0],
  ch: [0, 0, 0],
  nk: [4, 0, 0],
});
/** halfway down: chest tipping forward, elbows travelling back */
const DIP_MID: Pose = pose(DIP_TOP, sym({ sh: [30, 160, 4], el: 50, sc: [-4, 0], hp: [16, 0, 0], kn: 16 }), { pos: [0, 1.376, -0.026], rot: [0, 13, 0, 0], sp: [3, 0, 0], ch: [2, 0, 0], nk: [5, 0, 0] });
/** bottom: upper arms level with the floor, chest forward, elbows back */
const DIP_LOW: Pose = pose(DIP_TOP, sym({ sh: [58, 172, 8], el: 98, sc: [4, -6], hp: [24, 0, 0], kn: 22 }), { pos: [0, 1.226, -0.042], rot: [0, 24, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0], nk: [6, 0, 0] });
/** support with the shoulders let up toward the ears (the bottom of a support shrug) */
const DIP_SINK: Pose = pose(DIP_TOP, sym({ sc: [16, 2] }), { pos: [0, 1.429, -0.021], nk: [8, 0, 0] });

// support hold on low bars: stand, jump to straight arms, hold, step back down
const SUP_H = 1.0;
const SUP_TOP: Pose = pose(DIP_TOP, sym({ hp: [12, 0, 0], kn: 64 }), { pos: [0, 1.152, -0.005] });
const SUP_STAND: Pose = pose(STAND, GRIP, sym({ sh: [34, 150, 0], el: 95, pr: 0, sc: [6, 0], hd: 0.9 }), { pos: [0, 0.975, -0.04] });
const SUP_DIP: Pose = pose(SUP_STAND, sym({ hp: [40, 0, 0], kn: 62, an: 24, sh: [40, 160, 0], el: 105 }), { pos: [0, 0.858, -0.012], rot: [0, 12, 0, 0], sp: [6, 0, 0] });
const SUP_DRIVE: Pose = pose(SUP_STAND, sym({ hp: [16, 0, 0], kn: 24, an: -20, to: 34, sh: [24, 120, 0], el: 60, sc: [0, 2] }), { pos: [0, 1.036, 0.032], rot: [0, 6, 0, 0], sp: [3, 0, 0] });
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
const WIDE_TOP: Pose = pose(PLANK_TOP, sym({ sh: [66, 38, 10], el: 0 }), { pos: [0, 0.422, -0.451], rot: [0, 74.1, 0, 0] });
const WIDE_LOW: Pose = pose(WIDE_TOP, sym({ sh: [14, 62, 25], el: 95, sc: [0, -6] }), { pos: [0, 0.168, -0.378], rot: [0, 89.4, 0, 0] });
// close grip (±0.12), elbows brushing the ribs
const CLOSE_TOP: Pose = pose(PLANK_TOP, sym({ sh: [74, -6, 20], el: 0 }), { pos: [0, 0.456, -0.449], rot: [0, 71.9, 0, 0] });
const CLOSE_LOW: Pose = pose(CLOSE_TOP, sym({ sh: [22, 0, 8], el: 108, sc: [0, -6] }), { pos: [0, 0.182, -0.362], rot: [0, 88.6, 0, 0] });
// diamond: hands together under the chest, fingers turned in
const DIA_TOP: Pose = pose(PLANK_TOP, sym({ sh: [74, -12, 30], el: 0 }), { pos: [0, 0.443, -0.37], rot: [0, 72.7, 0, 0] });
const DIA_LOW: Pose = pose(DIA_TOP, sym({ sh: [22, 40, 40], el: 112, sc: [0, -4] }), { pos: [0, 0.202, -0.292], rot: [0, 87.4, 0, 0] });
// archer: hands very wide (±0.56), feet a little apart; the low shifts over the bending arm, the other arm stays long
const ARCH_TOP: Pose = pose(PALMS, sym({ sh: [55, 60, 10], el: 0, sc: [0, 8], hp: [8, 90, 0], kn: 0, an: -10, to: 70 }), {
  pos: [0, 0.354, -0.456],
  rot: [0, 78.2, 0, 0],
  sp: [3, 0, 0],
  ch: [2, 0, 0],
  nk: [-8, 0, 0],
});
const ARCH_LOW: Pose = pose(
  ARCH_TOP,
  { shL: [14, 50, 20], elL: 100, shR: [55, 85, 0], elR: 0, scL: [0, -4], scR: [0, 10], hpL: [-1.6, 90, 0], hpR: [18.9, 90, 0], anL: 29.8, anR: 13 },
  { pos: [0.152, 0.211, -0.511], rot: [0, 87.9, 0, 0], sp: [3, -5.7, 0], ch: [2, 6, 0] },
);
// one-arm: feet wide, the working hand under the chest, the free hand on the lower back
const OA_TOP: Pose = pose(PALMS, sym({ sc: [0, 8], hp: [22, 90, -10], kn: 0, an: -10, to: 70 }), { shL: [72, -10, 20], elL: 0, shR: [30, 150, 70], elR: 95, prR: 40 }, {
  pos: [-0.001, 0.443, -0.477],
  rot: [0, 71, 0, 0],
  sp: [3, -13, 0],
  ch: [2, 0, 0],
  nk: [-8, 0, 0],
});
const OA_LOW: Pose = pose(OA_TOP, { shL: [24, 20, 10], elL: 105, scL: [0, -4] }, { pos: [-0.001, 0.236, -0.4], rot: [0, 84.9, 0, 0], sp: [3, -11.8, 0] });
/** the free hand out to the side on its fingertips */
const ASSIST: Pose = { shR: [50, 80, 0], elR: 10, prR: 0, wrR: [70, 0], hdR: 0.2 };
// incline one-arm: the hand on a table (0.75 m), feet wide
const OAI_H = 0.75;
const OAI_TOP: Pose = pose(OA_TOP, { shL: [84, -10, 20], elL: 0 }, sym({ an: 0, to: 60 }), { pos: [0.006, 0.858, -0.505], rot: [0, 30.2, 0, 0], sp: [3, -14, 0], nk: [-10, 0, 0] });
const OAI_LOW: Pose = pose(OAI_TOP, { shL: [36, 20, 10], elL: 105, scL: [0, -4] }, { pos: [0.006, 0.736, -0.284], rot: [0, 46.4, 0, 0], sp: [3, -12.9, 0] });
// scapula push-up: arms locked, only the shoulder blades move
const SCAP_IN: Pose = pose(PLANK_TOP, sym({ sc: [0, -12], el: 0 }), { pos: [0, 0.417, -0.42], rot: [0, 74.4, 0, 0], ch: [-2, 0, 0] });
const SCAP_OUT: Pose = pose(PLANK_TOP, sym({ sc: [-2, 26], el: 0 }), { pos: [0, 0.512, -0.467], rot: [0, 68.2, 0, 0], ch: [10, 0, 0], sp: [6, 0, 0], nk: [-2, 0, 0] });
// knee push-up: kneecaps on the floor, shins up, one line from knees to head
const KNEE_TOP: Pose = pose(PLANK_TOP, sym({ hp: [-4, 0, 0], kn: 105, an: -30, to: 0 }), { pos: [0, 0.323, -0.372], rot: [0, 53.5, 0, 0] });
const KNEE_LOW: Pose = pose(KNEE_TOP, sym({ sh: [20, 0, 30], el: 100, sc: [0, -6] }), { pos: [0, 0.103, -0.296], rot: [0, 81.3, 0, 0] });
const KNEE_AIR: Pose = pose(KNEE_TOP, sym({ sh: [69, -1, 20], el: 30, wr: [40, 0] }), { pos: [0, 0.392, -0.426], rot: [0, 43.2, 0, 0] });
const KNEE_PRESS: Pose = pose(KNEE_TOP, sym({ sh: [56.4, 10.2, 20], el: 0, wr: [70, 0] }), { pos: [0, 0.342, -0.384], rot: [0, 50.9, 0, 0] });
// incline push-up: hands on a box top (0.45 m), shoulders a little behind the hands at the top
const INC_H = 0.45;
const INC_TOP: Pose = pose(PLANK_TOP, sym({ sh: [80, 0, 20], el: 0, an: 0, to: 60 }), { pos: [0, 0.744, -0.482], rot: [0, 50.7, 0, 0], nk: [-12, 0, 0] });
const INC_LOW: Pose = pose(INC_TOP, sym({ sh: [32, 0, 30], el: 100, sc: [0, -6], an: 6 }), { pos: [0, 0.486, -0.295], rot: [0, 70.2, 0, 0] });
const INC_AIR: Pose = pose(INC_TOP, sym({ sh: [67, 8, 20], el: 10, wr: [70, 0] }), { pos: [0, 0.846, -0.618], rot: [0, 40.6, 0, 0] });
const INC_PRESS: Pose = pose(INC_TOP, sym({ sh: [68.5, 9.9, 20], el: 0, wr: [70, 0] }), { pos: [0, 0.772, -0.515], rot: [0, 48.1, 0, 0] });
// wall push-up: hands on the wall at shoulder height, feet flat about 1.1 m away
const WALL_Z = 0.45;
const WALL_TOP: Pose = pose(STAND, PALMS, sym({ sh: [88, 0, 10], el: 0, wr: [80, 0], an: 18 }), { pos: [0, 0.897, -0.309], rot: [0, 23.9, 0, 0], sp: [2, 0, 0], nk: [-4, 0, 0] });
const WALL_LOW: Pose = pose(WALL_TOP, sym({ sh: [70, 40, 30], el: 105, sc: [0, -6], an: 32 }), { pos: [0, 0.766, -0.105], rot: [0, 39.4, 0, 0], nk: [-14, 0, 0] });
// deep push-up on parallettes: the chest sinks below the hands
const DEEP_TOP: Pose = pose(PLANK_TOP, GRIP, sym({ sh: [72, 8, 0], el: 0, pr: 0, wr: [10, 0], hd: 0.9 }), { pos: [0, 0.555, -0.433], rot: [0, 65.4, 0, 0] });
const DEEP_LOW: Pose = pose(DEEP_TOP, sym({ sh: [-2, 0, 40], el: 118, sc: [0, -8] }), { pos: [0, 0.151, -0.286], rot: [0, 90.4, 0, 0], nk: [-24, 0, 0] });
// explosive push-ups: the body pivots on the toes while the hands are off the floor
const AIR_BODY = sym({ an: -6, to: 66, kn: 4 });
const EXPL_AIR: Pose = pose(PLANK_TOP, AIR_BODY, sym({ sh: [83, 11, 20], el: 8, wr: [70, 0] }), { pos: [0, 0.548, -0.516], rot: [0, 65.9, 0, 0] });
const CLAP_AIR: Pose = pose(PLANK_TOP, AIR_BODY, sym({ sh: [66, -14, -5], el: 30, wr: [40, 0] }), { pos: [0, 0.587, -0.542], rot: [0, 63.1, 0, 0] });
const CHEST_AIR: Pose = pose(PLANK_TOP, AIR_BODY, sym({ sh: [40, 30, 70], el: 130, wr: [0, 0] }), { pos: [0, 0.626, -0.572], rot: [0, 60.2, 0, 0] });
const HIP_AIR: Pose = pose(PLANK_TOP, AIR_BODY, sym({ sh: [12, 20, 0], el: 10, wr: [0, 0] }), { pos: [0, 0.69, -0.628], rot: [0, 55.2, 0, 0] });
const BACK_AIR: Pose = pose(PLANK_TOP, AIR_BODY, sym({ sh: [34, 172, 30], el: 20, wr: [0, 0] }), { pos: [0, 0.729, -0.666], rot: [0, 52, 0, 0] });
/** soft catch after a flight: elbows give a little */
const CATCH: Pose = pose(PLANK_TOP, sym({ el: 50, sh: [61.6, 31.5, 20], wr: [70, 0], kn: 3 }), { pos: [0, 0.429, -0.425], rot: [0, 73.7, 0, 0] });
/** arms locked at the top, wrists set so the hands leave the floor flat */
const PRESS: Pose = pose(PLANK_TOP, AIR_BODY, sym({ sh: [80.5, 11.2, 20], wr: [70, 0] }), { pos: [0, 0.483, -0.477], rot: [0, 70.4, 0, 0] });
// whole-body flights from the bottom of a push-up
const LAUNCH: Pose = PRESS;
const FLY: Pose = pose(PLANK_TOP, sym({ sh: [84, 11, 20], el: 14, an: -20, to: 30, kn: 4, wr: [70, 0] }), { rot: [0, 86, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0] });
const SUPERMAN: Pose = pose(FLY, sym({ sh: [172, 0, 0], el: 0, sc: [12, 6], hp: [-6, 0, 0], an: -45 }), { rot: [0, 88, 0, 0], sp: [-8, 0, 0], ch: [-8, 0, 0], nk: [-16, 0, 0] });

// ---------------------------------------------------------------- bench dips and triceps extension
// box behind the figure (near edge at z −0.25), hands on its edge, fingers forward
const BENCH_Z = -0.475;
const BENCH_HANDS: [number, number] = [0.2, -0.27];
const BENCH_ARMS = sym({ sh: [30, 180, 0], el: 0, wr: [80, 0], sc: [-8, -4], pr: 0, hd: 0.2 });
const BD_TOP: Pose = pose(STAND, PALMS, sym({ hp: [80, 0, 0], kn: 88, an: 0, to: 0 }), BENCH_ARMS, { pos: [0, 0.57, -0.11], rot: [0, -7.3, 0, 0], sp: [2, 0, 0], nk: [4, 0, 0] });
const BD_LOW: Pose = pose(BD_TOP, sym({ sh: [62, 180, 0], el: 92, sc: [6, -8], hp: [129.7, 0, 0], kn: 126.7 }), { pos: [0, 0.268, -0.035], rot: [0, -1.1, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0] });
const BDS_TOP: Pose = pose(BD_TOP, sym({ hp: [45, 0, 0], kn: 0, an: 10 }), { pos: [0, 0.578, -0.068], rot: [0, -12.9, 0, 0] });
const BDS_LOW: Pose = pose(BD_LOW, sym({ hp: [92.9, 0, 0], kn: 0, an: 10 }), { pos: [0, 0.288, -0.157], rot: [0, 13.8, 0, 0] });
const BDE_TOP: Pose = pose(BD_TOP, sym({ hp: [78, 0, 0], kn: 0, an: 10 }), { pos: [0, 0.577, -0.073], rot: [0, -12.1, 0, 0] });
const BDE_LOW: Pose = pose(BD_LOW, sym({ hp: [107.1, 0, 0], kn: 0, an: 10 }), { pos: [0, 0.268, -0.006], rot: [0, -4.5, 0, 0] });
// triceps extension on a low bar (0.8 m): the body stays straight, only the elbows bend
const TRI_BAR = 0.8;
const TRI_TOP: Pose = pose(PLANK_TOP, GRIP, sym({ sh: [110, 0, 0], el: 10, an: 0, to: 60, pr: 0, hd: 0.9 }), { pos: [0, 0.791, -0.847], rot: [0, 46.3, 0, 0], nk: [-10, 0, 0] });
/** bottom: the head drops just under the bar, elbows pointing down */
const TRI_LOW: Pose = pose(TRI_TOP, sym({ sh: [150, 0, 0], el: 125, sc: [8, 10] }), { pos: [0, 0.492, -0.589], rot: [0, 69.8, 0, 0], nk: [4, 0, 0] });

/** pelvis position and body angles part way from a to b (for an in-between key) */
const between = (a: Pose, b: Pose, f: number): Pose => {
  const mix = (u: number[], v: number[]) => u.map((x, i) => +(x + (v[i] - x) * f).toFixed(3));
  return { pos: mix(a.pos!, b.pos!) as Pose['pos'], rot: mix(a.rot!, b.rot!) as Pose['rot'] };
};
/** slow lowering, a fast press that throws the hands off the floor (the body pivots on the toes or knees), a soft catch */
function explosive(id: string, name: string, air: Pose, airtime = 0.32, o: { top?: Pose; low?: Pose; press?: Pose; y?: number; knees?: boolean; props?: Motion['props'] } = {}): Motion {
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
  const catchPose = o.top ? pose(top, sym({ el: 16, wr: [70, 0] })) : CATCH;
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
    contacts: [...hands(0, t1, x, z, 8, y), ...hands(t4, end, x, z, 8, y), ...(o.knees ? [] : toes(0, end))],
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
  { limb: 'hL', from, to, at: [BENCH_HANDS[0], 0.48, BENCH_HANDS[1]] },
  { limb: 'hR', from, to, at: [-BENCH_HANDS[0], 0.48, BENCH_HANDS[1]] },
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
    view: 72,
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
    view: 40,
    tilt: 4,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'dipbars', h: DIP_H }],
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
  ], { view: 80, props: [{ kind: 'wall', z: WALL_Z }] }),
  rep('incline-pushup', 'Incline push-up', INC_TOP, INC_LOW, (e) => [...hands(0, e, 0.2, 0, 8, INC_H + 0.03), ...toes(0, e)], { view: 72, props: [{ kind: 'box', z: 0.12, w: 0.7, h: INC_H }] }),
  rep('incline-diamond-pushup', 'Incline diamond push-up', pose(INC_TOP, sym({ sh: [80, -12, 30], el: 10 })), pose(INC_LOW, sym({ sh: [32, 40, 40], el: 108 })), (e) => [...hands(0, e, 0.06, 0, -40, INC_H + 0.03), ...toes(0, e)], {
    view: 60,
    props: [{ kind: 'box', z: 0.12, w: 0.7, h: INC_H }],
  }),
  rep('knee-pushup', 'Knee push-up', KNEE_TOP, KNEE_LOW, (e) => hands(0, e, 0.2, 0, 8), { view: 70 }),
  rep('wide-pushup', 'Wide push-up', WIDE_TOP, WIDE_LOW, (e) => [...hands(0, e, 0.42, 0, 30), ...toes(0, e)], { view: 40, tilt: 14 }),
  rep('close-grip-pushup', 'Close-grip push-up', CLOSE_TOP, CLOSE_LOW, (e) => [...hands(0, e, 0.12, 0, 0), ...toes(0, e)], { view: 70 }),
  rep('diamond-pushup', 'Diamond push-up', DIA_TOP, DIA_LOW, (e) => [...hands(0, e, 0.06, 0, -40), ...toes(0, e)], { view: 50, tilt: 12 }),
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
    keys: [key(0, PLANK_TOP, { hold: 0.4 }), key(1.6, pose(PLANK_TOP, sym({ sh: [48, 0, 26], el: 50 })), { pos: [0, 0.33, -0.42], rot: [0, 78.5, 0, 0] }), key(3.6, PLANK_LOW, { hold: 0.4 }), key(5.2, PLANK_TOP)],
    contacts: [...hands(0, 5.2, 0.215, 0.02, 8), ...toes(0, 5.2)],
  },
  {
    id: 'scapula-pushup',
    name: 'Scapula push-up',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, SCAP_IN, { hold: 0.35 }), key(1.2, SCAP_OUT, { hold: 0.35 }), key(2.4, SCAP_IN)],
    contacts: [...hands(0, 2.4, 0.215, 0.02, 8), ...toes(0, 2.4)],
  },
  {
    id: 'pushup-plus',
    name: 'Push-up plus',
    view: 72,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, PLANK_TOP, { hold: 0.3 }), key(1.4, PLANK_LOW, { hold: 0.15 }), key(2.5, PLANK_TOP), key(3.3, SCAP_OUT, { hold: 0.4 }), key(4.4, PLANK_TOP)],
    contacts: [...hands(0, 4.4, 0.215, 0.02, 8), ...toes(0, 4.4)],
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
      { limb: 'hR', from: 0, to: 2.8, at: [-0.42, 0.06, 0.04] },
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
    props: [{ kind: 'box', z: 0.18, w: 0.6, h: OAI_H }],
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
  explosive('explosive-incline-pushup', 'Explosive incline push-up', INC_AIR, 0.36, { top: INC_TOP, low: INC_LOW, press: INC_PRESS, y: INC_H + 0.03, props: [{ kind: 'box', z: 0.12, w: 0.7, h: INC_H }] }),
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
      key(2.12, CATCH, { rot: [0, 73.7, 0, 360] }),
      key(2.9, PLANK_TOP, { rot: [0, 71.8, 0, 360], hold: 0.4 }),
      key(4.2, PLANK_LOW, { rot: [0, 85.5, 0, 360] }),
      key(4.4, CATCH, { rot: [0, 73.7, 0, 360] }),
      key(4.52, LAUNCH, { rot: [0, 70.4, 0, 360] }),
      ...airKeys(4.52, 5.02, LAUNCH, CATCH, 0.3, [
        pose(FLY, sym({ sh: [20, 30, 0], el: 90 }), { rot: [0, 84, 0, 320] }),
        pose(FLY, sym({ sh: [10, 20, 0], el: 110 }), { rot: [0, 88, 0, 210] }),
        pose(FLY, sym({ sh: [20, 30, 0], el: 90 }), { rot: [0, 87, 0, 100] }),
        pose(FLY, { rot: [0, 82, 0, 25] }),
      ]),
      key(5.02, CATCH, { rot: [0, 73.7, 0, 0] }),
      key(5.8, PLANK_TOP, { rot: [0, 71.8, 0, 0] }),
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
    contacts: [...benchHands(0, 2.55), ...heels(0, 2.55, 0.66, 0.075)],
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
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    props: [{ kind: 'bar', h: TRI_BAR, z: 0 }],
    keys: [key(0, TRI_TOP, { hold: 0.35 }), key(1.5, TRI_LOW, { hold: 0.15 }), key(2.65, TRI_TOP)],
    contacts: [
      { limb: 'hL', from: 0, to: 2.65, at: [0.15, TRI_BAR + 0.05, 0] },
      { limb: 'hR', from: 0, to: 2.65, at: [-0.15, TRI_BAR + 0.05, 0] },
      ...toes(0, 2.65),
    ],
  },

  // ---------------------------------------------------------------- lean drills
  {
    id: 'lean-rocks',
    name: 'Forward-lean rocks',
    view: 90,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [key(0, PL_PLANK, { hold: 0.2 }), key(0.8, PL_PRO), key(1.8, PL_LEAN, { hold: 0.3 }), key(2.9, PL_PRO), key(3.5, PL_PLANK)],
    contacts: [...hands(0, 3.5, 0.2, 0, 45), ...toes(0, 3.5)],
  },
];

