import { key, mirror, pose, STAND, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose, V3 } from '../types';

const rad = (d: number) => (d * Math.PI) / 180;

// ---------------------------------------------------------------- all fours
// Knees under the hips, hands under the shoulders, tops of the feet on the floor.
// The pelvis is placed so the hip joints stay over the planted knees whatever the pelvis tilt.

/** hip joints when kneeling upright on the knees (knee joint ~5.5 cm off the floor, thigh 0.43) */
const KNEE_Z = -0.5;
const HIP_Y = 0.485;
/** pelvis position for a pelvis tilt s (salto) with the hip joints at (HIP_Y + dy, KNEE_Z + dz) */
const quadPelvis = (s: number, dz = 0, dy = 0): V3 => [0, +(HIP_Y + dy + 0.055 * Math.cos(rad(s))).toFixed(4), +(KNEE_Z + dz + 0.055 * Math.sin(rad(s))).toFixed(4)];

/** arms long under the shoulders, forearms turned so the palms can sit flat, fingers forward */
const QUAD_ARMS: Pose = sym({ el: 3, pr: 88, wr: [85, 0], hd: 0, sc: [0, 4] });
const QUAD_LEGS: Pose = sym({ kn: 90, an: -62, to: 0 });

/** neutral all fours: flat back, head in line, eyes on the floor just ahead of the hands */
export const QUAD: Pose = pose(QUAD_ARMS, QUAD_LEGS, sym({ sh: [80, 0, 10], hp: [80, 0, 0] }), {
  pos: quadPelvis(80),
  rot: [0, 80, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [-8, 0, 0],
});

/** cat: tailbone tucked, back rounded up, floor pushed away, chin toward the chest */
const CAT: Pose = pose(QUAD, sym({ sh: [94, 0, 10], hp: [58, 0, 0], sc: [4, 15] }), {
  pos: quadPelvis(58),
  rot: [0, 58, 0, 0],
  sp: [18, 0, 0],
  ch: [18, 0, 0],
  nk: [30, 0, 0],
});

/** cow: tailbone up, chest sinks between the shoulders, eyes forward */
const COW: Pose = pose(QUAD, sym({ sh: [66.5, 0, 10], hp: [98.5, 0, 0], sc: [-2, -9] }), {
  pos: quadPelvis(98.5),
  rot: [0, 98.5, 0, 0],
  sp: [-18, 0, 0],
  ch: [-14, 0, 0],
  nk: [-28, 0, 0],
});

/** all fours with the shoulders rocked ~12 cm past the wrists: thighs and arms pivot on the knees and hands */
const ROCK = 0.12;
export const QUAD_FWD: Pose = pose(QUAD, sym({ sh: [67.6, 0, 10], hp: [63.8, 0, 0] }), {
  pos: quadPelvis(80, ROCK, -0.017),
  nk: [-4, 0, 0],
});

// thread the needle (right arm under): hips stay over the knees, the chest turns left and lowers
// until the right shoulder and the right side of the head rest on the floor
/** body on the way down, f = 0 (hand just lifted) to 1 (right shoulder and temple on the floor) */
const threadBody = (f: number): Pose => {
  const l = (a: number, b: number) => +(a + (b - a) * f).toFixed(1);
  const s = l(84, 98);
  return pose(QUAD, {
    pos: quadPelvis(s),
    rot: [0, s, 0, 0],
    sp: [l(4, 18), 0, l(6, 16)],
    ch: [l(6, 20), 0, l(14, 40)],
    nk: [l(6, 3), l(0, 8), l(10, 34)],
    hpL: [s, 0, 0],
    hpR: [s, 0, 0],
    shL: [l(86, 117), l(0, -38), l(14, 20)],
    elL: l(18, 70),
    scR: [0, l(4, 14)],
    scL: [l(0, 6), l(4, -6)],
  });
};
/** the right hand lifts, threads through under the chest palm turning up, and lays down beyond the left hand */
const THREAD_LIFT: Pose = pose(threadBody(0), { shR: [50.8, -10, -20], elR: 116, prR: 27, wrR: [6, 0], hdR: 0.3 });
const THREAD_MID: Pose = pose(threadBody(0.4), { shR: [80.7, -40, 12], elR: 100.5, prR: -2, wrR: [-24, 0], hdR: 0.3 });
const THREAD_REACH: Pose = pose(threadBody(0.6), { shR: [72.1, -40, 15.5], elR: 83, prR: 30, wrR: [-20, -5], hdR: 0.3 });
const THREAD_NEAR: Pose = pose(threadBody(0.8), { shR: [106.9, -30, -46], elR: 11.5, prR: 0, wrR: [10, -10], hdR: 0.28 });
const THREAD: Pose = pose(threadBody(1), { shR: [111, -19, -47], elR: 6, prR: -90, wrR: [30, 0], hdR: 0.25 });
const THREAD_DEEP: Pose = pose(THREAD, { sp: [19, 0, 18], ch: [21, 0, 43], nk: [2, 12, 36], elL: 76 });

// child's pose: from a long all-fours (hands a hand's length ahead), sit the hips back toward the heels
const HANDS_FWD = 0.19;
/**
 * kneeling with the thighs pivoted `back` degrees behind vertical on the planted knees (shins stay on the floor):
 * pelvis tilt s, hip flexion and knee bend follow from the thigh angle
 */
const kneelBack = (back: number, s: number): Pose => {
  const hy = 0.055 + 0.43 * Math.cos(rad(back));
  const hz = KNEE_Z - 0.43 * Math.sin(rad(back));
  return pose(sym({ hp: [s + back, 0, 0], kn: 90 + back }), {
    pos: [0, +(hy + 0.055 * Math.cos(rad(s))).toFixed(4), +(hz + 0.055 * Math.sin(rad(s))).toFixed(4)],
    rot: [0, s, 0, 0],
  });
};
const LONG_QUAD: Pose = pose(QUAD, kneelBack(6, 84.2), sym({ sh: [105, 0, 10] }), { nk: [-6, 0, 0] });
/** halfway back: hips over the calves, chest lowering, arms reaching long */
const CHILD_MID: Pose = pose(QUAD, kneelBack(30, 77), sym({ sh: [128, 0, 10], sc: [8, 6] }), { sp: [12, 0, 0], ch: [8, 0, 0], nk: [8, 0, 0] });
/** thighs pivot 56 degrees back on the knees, chest down on the thighs, arms long overhead, forehead down */
const CHILD: Pose = pose(QUAD, kneelBack(56, 75), sym({ sh: [160, 0, 10], sc: [16, 6] }), { sp: [24, 0, 0], ch: [16, 0, 0], nk: [18, 0, 0] });
const CHILD_DEEP: Pose = pose(CHILD, kneelBack(59, 75), sym({ sh: [166, 0, 10], sc: [18, 6] }), { sp: [24, 0, 0], ch: [16, 0, 0], nk: [10, 0, 0] });

// kneeling wrist stretches: the shoulders ease back behind the hands, thighs pivot back on the knees
/** palms flat, fingers turned back toward the knees: forearms supinated, elbow creases forward */
const FLEXOR_ARMS: Pose = sym({ pr: -85, wr: [88, 0], hd: 0, el: 2, sc: [0, 2] });
/** backs of the hands on the floor, fingers toward the knees: forearms pronated, wrists flexed */
const EXTENSOR_ARMS: Pose = sym({ pr: 88, hd: 0.15, el: 2, sc: [0, 2] });
/** all fours with the shoulders `back` metres behind the hands (thighs tilted back to match) */
const quadBack = (back: number, s = 80): Pose => {
  const arm = (Math.asin(back / 0.54) * 180) / Math.PI;
  const thigh = (Math.asin(back / 0.43) * 180) / Math.PI;
  const drop = 0.43 * (1 - Math.cos(rad(thigh)));
  // the knee bends by as much as the thigh tips back, so the shin and the top of the foot stay flat on the floor
  return pose(sym({ sh: [s + arm, 0, 0], hp: [s + thigh, 0, 0], kn: 90 + thigh }), { pos: quadPelvis(s, -back, -drop), rot: [0, s, 0, 0] });
};
export const FLEX_START: Pose = pose(QUAD, FLEXOR_ARMS, quadBack(0.02));
export const FLEX_LEAN: Pose = pose(QUAD, FLEXOR_ARMS, quadBack(0.09), { nk: [-4, 0, 0] });
export const FLEX_DEEP: Pose = pose(QUAD, FLEXOR_ARMS, quadBack(0.11), { nk: [-4, 0, 0] });
export const EXT_START: Pose = pose(QUAD, EXTENSOR_ARMS, quadBack(0.02), sym({ wr: [-80, 0] }));
export const EXT_LEAN: Pose = pose(QUAD, EXTENSOR_ARMS, quadBack(0.07), sym({ wr: [-88, 0] }), { nk: [-4, 0, 0] });
export const EXT_DEEP: Pose = pose(QUAD, EXTENSOR_ARMS, quadBack(0.085), sym({ wr: [-90, 0] }), { nk: [-4, 0, 0] });

// ---------------------------------------------------------------- standing
/** both feet flat where the standing pose puts them, for a whole clip */
const feetFlat = (to: number, from = 0): Contact => ({ limb: ['fL', 'fR'], from, to, y: 'floor', flat: true });

/** relaxed standing, shoulders down, arms long */
export const TALL: Pose = pose(STAND, sym({ sc: [-2, 0], hd: 0.3 }));

/** slow neck roll: chin down, right ear to the right shoulder, a gentle look up, left ear down, around (ellipse in flex/side) */
const neckRoll = (deg: number): Pose => {
  const a = rad(deg);
  const flex = +(8 + 18 * Math.cos(a)).toFixed(1);
  const side = +(-32 * Math.sin(a)).toFixed(1);
  return pose(TALL, { nk: [flex, side, 0], ch: [0, +(-side * 0.08).toFixed(1), 0] });
};

/** forearms level in front of the chest, palms down; the wrists circle (extension cos, deviation sin) */
export const WRIST_ARMS: Pose = pose(TALL, sym({ sh: [32, 12, 0], el: 62, pr: 85, sc: [0, 4] }));
const wristCircle = (deg: number, fist: number): Pose => {
  const a = rad(deg);
  return pose(WRIST_ARMS, sym({ wr: [+(50 * Math.cos(a)).toFixed(1), +(22 * Math.sin(a) - 6).toFixed(1)], hd: fist }));
};

/**
 * big backward arm circles, both arms: up in front, past the ears, down behind and out to the side.
 * [elevation, plane, rotation] every 22.5 degrees of the circle; the rotation is solved so the palm follows a
 * natural minimal-twist path (thumb up in front, palm toward the head overhead, turning in behind).
 */
const CIRCLE: V3[] = [
  [90, 8, 0],
  [113.2, 6.9, -9.5],
  [135, 10, -25.5],
  [157.5, 18.6, -52.5],
  [170, 35, -95.5],
  [157.4, 67.9, -171],
  [135, 100, -241],
  [113.8, 113.4, -273],
  [92, 118, -290],
  [71.6, 118.8, -301.5],
  [52, 112, -309],
  [29.8, 94, -316],
  [16, 70, -325],
  [24.9, 40.9, -334.5],
  [44, 16, -341],
  [65.9, 8.5, -349.5],
  [90, 8, -360],
];
const CIRCLE_STEP = 0.175;
/** shoulder blades through the circle: up overhead, squeezed behind, a little forward in front */
const circleKeys = (): Key[] =>
  CIRCLE.map((sh, i) => {
    const a = rad(i * 22.5);
    const up = Math.max(0, Math.sin(a));
    const back = Math.max(0, -Math.cos(a));
    return key(+(i * CIRCLE_STEP).toFixed(3), TALL, sym({ sh, el: 5, pr: 0, hd: 0.25, sc: [+(6 * up).toFixed(1), +(4 - 14 * back).toFixed(1)] }), {
      ch: [+(-3 * up - 3 * back).toFixed(1), 0, 0],
      nk: [2, 0, 0],
    });
  });

/** neck side stretch (left ear to the left shoulder), the left hand resting over the head, right shoulder long */
const NECK_TILT: Pose = pose(TALL, { nk: [6, 26, 0], ch: [0, -2, 0], scR: [-8, 0], shR: [10, 90, 0], elR: 4, hdR: 0.2 });
const NECK_HAND: Pose = pose(NECK_TILT, { shL: [133, 11, 0], elL: 98.4, prL: -13, wrL: [-48, 28], hdL: 0.3, scL: [6, 0] });
const NECK_DEEP: Pose = pose(NECK_HAND, { nk: [7, 33, 0], scR: [-11, 0], shR: [14, 90, 0], shL: [133.6, 13.9, 0], elL: 99.7 });

/** cross-body shoulder stretch: right arm straight across at chest height, left hand draws it in above the elbow */
export const CROSS: Pose = pose(TALL, { shR: [88, -48, 0], elR: 6, prR: 0, hdR: 0.3, shL: [55, 10, 30], elL: 105, prL: 30, hdL: 0.5 });
export const CROSS_DEEP: Pose = pose(CROSS, { shR: [90, -58, 0] });
/** on the way in and out: the right arm rises in front, the left hand comes up to meet it */
export const CROSS_LIFT: Pose = pose(TALL, { shR: [62, -8, 0], elR: 10, prR: 0, hdR: 0.3, shL: [30, 10, 20], elL: 70, prL: 20, hdL: 0.4 });

/** overhead triceps stretch: right arm up, elbow bent, hand down the upper back; left hand on the right elbow */
const TRI: Pose = pose(TALL, { shR: [165, 100, -172.3], elR: 136, prR: 0, hdR: 0.3, scR: [8, 0], shL: [150, 23.7, 0], elL: 82.8, prL: -20, wrL: [-32, 0], hdL: 0.5, scL: [6, 0] });
const TRI_DEEP: Pose = pose(TRI, { shR: [170, 110, -189.2], elR: 145.8, shL: [150.4, 23.3, 0], elL: 82.8, nk: [4, 0, 0] });

// ---------------------------------------------------------------- jog and kicks
/** light jog on the spot, left foot on the floor (ball of the foot, heel kissing down), right heel lifting behind */
const JOG_L: Pose = pose(TALL, {
  pos: [0, 0.962, 0.0],
  rot: [0, 4, 0, 0],
  sp: [2, 0, 3],
  ch: [2, 0, -6],
  nk: [-2, 0, 3],
  hpL: [8, 0, 0], knL: 18, anL: 4, toL: 22,
  hpR: [26, 0, 0], knR: 92, anR: -6, toR: 0,
  shL: [-22, 4, 0], elL: 82, prL: 0, hdL: 0.45,
  shR: [34, 4, 0], elR: 92, prR: 0, hdR: 0.45,
  scL: [0, -4], scR: [0, 6],
});
/** both feet passing low: the left pushes off the ball of the foot, the right reaches down to land */
const JOG_LR: Pose = pose(TALL, {
  pos: [0, 0.996, 0.0],
  rot: [0, 4, 0, 0],
  sp: [2, 0, 0],
  ch: [2, 0, 0],
  nk: [-2, 0, 0],
  hpL: [2, 0, 0], knL: 14, anL: -20, toL: 42,
  hpR: [18, 0, 0], knR: 48, anR: -6, toR: 30,
  shL: [6, 4, 0], elL: 86, prL: 0, hdL: 0.45,
  shR: [6, 4, 0], elR: 86, prR: 0, hdR: 0.45,
  scL: [0, 1], scR: [0, 1],
});
const JOG_R: Pose = mirror(JOG_L);
const JOG_RL: Pose = mirror(JOG_LR);
const JOG_T = 0.36;

/**
 * controlled kick: the straight right leg swings up to the front while the left hand reaches across to meet the toes,
 * standing tall on the flat left foot; then the left leg kicks to the right hand
 */
const KICK_READY: Pose = pose(TALL, { shL: [8, 30, 0], shR: [8, 30, 0], elL: 10, elR: 10, hdL: 0.3, hdR: 0.3 });
const KICK_R_UP: Pose = pose(TALL, {
  pos: [0, 0.972, 0.01],
  rot: [0, -2, 0, 0],
  sp: [8, 0, 10],
  ch: [10, 0, 12],
  nk: [6, 0, -6],
  hpR: [86, 2, 0], knR: 2, anR: -18, toR: 0,
  hpL: [0, 0, 0], knL: 4, anL: 0,
  shL: [96, -22, 0], elL: 4, prL: 0, hdL: 0.1,
  shR: [40, 120, 0], elR: 10, prR: 0, hdR: 0.2,
  scL: [0, 14],
});
/** halfway up and halfway down: hip about 45 degrees, the reaching hand on its way */
const KICK_R_MID: Pose = pose(TALL, {
  pos: [0, 0.977, 0.004],
  sp: [4, 0, 5],
  ch: [5, 0, 6],
  hpR: [44, 1, 0], knR: 6, anR: -12,
  hpL: [0, 0, 0], knL: 3,
  shL: [58, -6, 0], elL: 8, hdL: 0.2,
  shR: [26, 80, 0], elR: 10, hdR: 0.25,
  scL: [0, 7],
});
const KICK_L_UP: Pose = mirror(KICK_R_UP);
const KICK_L_MID: Pose = mirror(KICK_R_MID);

// ---------------------------------------------------------------- wall slides and squat to calf raise
/** wall slides: back, head and the backs of the arms against a wall just behind the figure */
const WALL_Z = -0.135;
const SLIDE_BODY: Pose = pose(TALL, { pos: [0, 0.975, 0], sp: [-2, 0, 0], ch: [-2, 0, 0], nk: [4, 0, 0] }, sym({ kn: 4, hp: [4, 90, 0] }));
/** goal-post arms: elbows at shoulder height, forearms up, backs of the hands on the wall */
const SLIDE_W: Pose = pose(SLIDE_BODY, sym({ sh: [90, 100, -91.8], el: 94.9, pr: 0, wr: [10, 0], hd: 0.15, sc: [-2, -6] }));
/** arms slid up into a Y: still on the wall, elbows nearly straight */
const SLIDE_Y: Pose = pose(SLIDE_BODY, sym({ sh: [140.1, 100, -91], el: 14, pr: 0, wr: [10, 0], hd: 0.1, sc: [12, 0] }));
const SLIDE_MID: Pose = pose(SLIDE_BODY, sym({ sh: [111.1, 100, -90.8], el: 60.8, pr: 0, wr: [10, 0], hd: 0.12, sc: [5, -3] }));

/** squat to calf raise: feet a little wider than the hips, toes slightly out */
const FEET_X = 0.15;
const SQC_STAND: Pose = pose(TALL, sym({ hp: [4, 90, -12], kn: 5, an: 2 }), { pos: [0, 0.972, 0] });
/** deep squat, heels down: hips back and down, chest up, arms forward for balance */
const SQC_LOW: Pose = pose(
  sym({ hp: [105, 18, -14], kn: 125, an: 28, sh: [88, 8, 0], el: 8, hd: 0.2, pr: 0, sc: [0, 6] }),
  { pos: [0, 0.48, -0.14], rot: [0, 30, 0, 0], sp: [6, 0, 0], ch: [-6, 0, 0], nk: [-14, 0, 0] },
);
const SQC_MID: Pose = pose(
  sym({ hp: [62, 30, -14], kn: 72, an: 18, sh: [60, 8, 0], el: 10, hd: 0.2, pr: 0, sc: [0, 4] }),
  { pos: [0, 0.79, -0.1], rot: [0, 22, 0, 0], sp: [4, 0, 0], ch: [-3, 0, 0], nk: [-10, 0, 0] },
);
/** up on the balls of the feet, tall, arms long by the sides */
const SQC_RAISE: Pose = pose(SQC_STAND, sym({ an: -38, to: 36, kn: 12 }), { pos: [0, 1.05, 0.03] });

// ---------------------------------------------------------------- chest stretch on a wall
/**
 * side-on to a wall on the right: the straight right arm reaches back at shoulder height, palm flat on the wall,
 * fingers up; then the chest turns slowly away from the wall
 */
const CHEST_HAND: V3 = [-0.172, 1.43, 0.695];
const CHEST_WALL = 0.725;
const CHEST_BASE: Pose = pose(TALL, { rot: [90, 0, 0, 0] });
const CHEST_ARM: Pose = pose(CHEST_BASE, { shR: [87.6, 105.8, 0], elR: 12, prR: 0, wrR: [86, 0], hdR: 0.05, scR: [0, -6], shL: [12, 40, 0], elL: 30, hdL: 0.3 });
const CHEST_TURN: Pose = pose(CHEST_ARM, { sp: [0, 0, 5], ch: [0, 0, 9], nk: [0, 0, 8], scR: [0, -10], shR: [89.3, 119.5, 0], elR: 13.4 });
const CHEST_DEEP: Pose = pose(CHEST_TURN, { sp: [0, 0, 7], ch: [0, 0, 13], nk: [0, 0, 11], shR: [88.3, 124.4, 0], elR: 6.5 });

// ---------------------------------------------------------------- prone Y raise
/** face down on a mat, legs long, tops of the feet down, forehead just off the mat */
const PRONE: Pose = pose(sym({ hp: [6, 0, 0], kn: 0, an: -65, to: -40, el: 2, hd: 0.25, sc: [0, 0] }), {
  pos: [0, 0.12, 0],
  rot: [0, 90, 0, 0],
  sp: [0, 0, 0],
  ch: [0, 0, 0],
  nk: [-6, 0, 0],
});
/** arms long overhead in a Y on the mat, thumbs up */
const PRONE_Y: Pose = pose(PRONE, sym({ sh: [146, 82, 0], pr: -40 }));
/** shoulder blades down and back lift the straight arms off the mat; chest and forehead stay down */
const PRONE_Y_UP: Pose = pose(PRONE, sym({ sh: [146, 86.5, 0], sc: [-4, -10], pr: -50 }), { ch: [-4, 0, 0] });

// ---------------------------------------------------------------- scap push-ups
/** high plank, arms locked, hands under the shoulders, on the balls of the feet */
const SCAP_PLANK: Pose = pose(sym({ sh: [72, 0, 18], el: 0, sc: [0, 8], hp: [0, 0, 0], kn: 0, an: 4, to: 64, hd: 0, pr: 0 }), {
  pos: [0, 0.468, -0.405],
  rot: [0, 71.8, 0, 0],
  sp: [3, 0, 0],
  ch: [2, 0, 0],
  nk: [-8, 0, 0],
});
/** chest sinks between the shoulders: blades squeeze together, arms stay straight */
const SCAP_SINK: Pose = pose(SCAP_PLANK, sym({ sc: [0, -10], sh: [73, 0, 18] }), { pos: [0, 0.42, -0.39], rot: [0, 74.5, 0, 0], sp: [2, 0, 0], ch: [-3, 0, 0], nk: [-10, 0, 0] });
/** push the floor away: blades spread wide, upper back slightly round */
const SCAP_PUSH: Pose = pose(SCAP_PLANK, sym({ sc: [-4, 24], sh: [70, 0, 18], to: 60 }), { pos: [0, 0.523, -0.436], rot: [0, 68, 0, 0], sp: [7, 0, 0], ch: [9, 0, 0], nk: [-2, 0, 0] });

const HANDS_QUAD = [
  { limb: 'hL' as const, at: [0.2, 0.03, 0] as V3, flat: true, turn: 6 },
  { limb: 'hR' as const, at: [-0.2, 0.03, 0] as V3, flat: true, turn: 6 },
];

/** both knees planted on the floor where the pose puts them, for a whole kneeling clip */
const kneesDown = (to: number): Contact => ({ limb: ['kL', 'kR'], from: 0, to, y: 'floor' });

/** hands flat, knees planted and both feet pinned for a whole all-fours clip */
const quadContacts = (to: number): Contact[] => [...HANDS_QUAD.map((h) => ({ ...h, from: 0, to })), kneesDown(to), { limb: ['fL', 'fR'], from: 0, to }];

/** warm-up moves and stretches */
export const MOBILITY: Motion[] = [
  {
    // cat-cow, moving with the breath: exhale round up, inhale sink and look forward
    id: 'quadruped',
    name: 'Cat-cow on all fours',
    view: 72,
    tilt: 10,
    loop: 'cycle',
    speed: 0.8,
    still: 0,
    keys: [key(0, CAT, { hold: 0.8 }), key(2.8, COW, { hold: 0.8 }), key(5.6, CAT)],
    contacts: quadContacts(5.6),
  },
  {
    // fingers forward, shoulders rock past the wrists and back
    id: 'wrist-rocks',
    name: 'Wrist rocks on all fours',
    view: 74,
    tilt: 10,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, QUAD, { hold: 0.35 }), key(1.45, QUAD_FWD, { hold: 0.5 }), key(3.1, QUAD)],
    contacts: quadContacts(3.1),
  },
  {
    // right arm slides under to the left until the right shoulder and temple rest on the floor
    id: 'thread-needle',
    name: 'Thread the needle',
    view: 40,
    tilt: 14,
    loop: 'cycle',
    speed: 0.8,
    still: 6,
    keys: [
      key(0, QUAD, { hold: 0.4 }),
      key(0.85, THREAD_LIFT),
      key(1.45, THREAD_MID),
      key(1.73, THREAD_REACH),
      key(2.0, THREAD_NEAR),
      key(2.35, THREAD, { hold: 0.3 }),
      key(4.1, THREAD_DEEP, { hold: 0.5 }),
      key(5.0, THREAD_NEAR),
      key(5.23, THREAD_REACH),
      key(5.45, THREAD_MID),
      key(5.95, THREAD_LIFT),
      key(6.4, QUAD),
    ],
    contacts: [
      { ...HANDS_QUAD[0], from: 0, to: 6.4 },
      { ...HANDS_QUAD[1], from: 0, to: 0.45 },
      { limb: 'hR', from: 2.3, to: 4.65, y: 0.035 },
      { ...HANDS_QUAD[1], from: 6.3, to: 6.4 },
      kneesDown(6.4),
      { limb: ['fL', 'fR'], from: 0, to: 6.4 },
    ],
  },
  {
    // from a long all-fours, sit back toward the heels, arms long, forehead down
    id: 'child-pose',
    name: "Child's pose",
    view: 62,
    tilt: 10,
    loop: 'cycle',
    speed: 0.8,
    still: 3,
    keys: [
      key(0, LONG_QUAD, { hold: 0.4 }),
      key(1.25, CHILD_MID),
      key(2.1, CHILD, { hold: 0.4 }),
      key(4.0, CHILD_DEEP, { hold: 0.7 }),
      key(5.35, CHILD_MID),
      key(6.2, LONG_QUAD),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 6.2, at: [0.21, 0.03, HANDS_FWD], flat: true, turn: 6 },
      { limb: 'hR', from: 0, to: 6.2, at: [-0.21, 0.03, HANDS_FWD], flat: true, turn: 6 },
      kneesDown(6.2),
      { limb: ['fL', 'fR'], from: 0, to: 6.2 },
    ],
  },
  {
    // palms flat, fingers pointing back at the knees, shoulders ease back behind the hands
    id: 'wrist-flexor-stretch',
    name: 'Wrist flexor stretch',
    view: 58,
    tilt: 12,
    loop: 'cycle',
    speed: 0.8,
    still: 2,
    keys: [key(0, FLEX_START, { hold: 0.4 }), key(1.8, FLEX_LEAN, { hold: 0.4 }), key(3.4, FLEX_DEEP, { hold: 0.6 }), key(5.2, FLEX_START)],
    contacts: [
      { limb: 'hL', from: 0, to: 5.2, at: [0.2, 0.03, 0], flat: true, turn: 165 },
      { limb: 'hR', from: 0, to: 5.2, at: [-0.2, 0.03, 0], flat: true, turn: 165 },
      kneesDown(5.2),
      { limb: ['fL', 'fR'], from: 0, to: 5.2 },
    ],
  },
  {
    // backs of the hands on the floor, fingers toward the knees, shoulders ease back
    id: 'wrist-extensor-stretch',
    name: 'Wrist extensor stretch',
    view: 58,
    tilt: 12,
    loop: 'cycle',
    speed: 0.8,
    still: 2,
    keys: [key(0, EXT_START, { hold: 0.4 }), key(1.8, EXT_LEAN, { hold: 0.4 }), key(3.4, EXT_DEEP, { hold: 0.6 }), key(5.2, EXT_START)],
    contacts: [
      { limb: 'hL', from: 0, to: 5.2, at: [0.19, 0.032, 0] },
      { limb: 'hR', from: 0, to: 5.2, at: [-0.19, 0.032, 0] },
      kneesDown(5.2),
      { limb: ['fL', 'fR'], from: 0, to: 5.2 },
    ],
  },
  {
    // one slow circle: chin down, right ear to the shoulder, a gentle look up, left ear down, back to the chin
    id: 'neck-rolls',
    name: 'Slow neck rolls',
    view: 28,
    tilt: 6,
    loop: 'cycle',
    speed: 0.8,
    still: 2,
    keys: [0, 45, 90, 135, 180, 225, 270, 315, 360].map((d, i) => key(i * 0.8, neckRoll(d))),
    contacts: [feetFlat(6.4)],
  },
  {
    // forearms level, palms down: one circle with the fingers spread, one with closed fists
    id: 'wrist-circles',
    name: 'Wrist circles',
    view: 30,
    tilt: 10,
    loop: 'cycle',
    speed: 0.7,
    still: 2,
    keys: [
      ...[0, 45, 90, 135, 180, 225, 270, 315].map((d, i) => key(i * 0.28, wristCircle(d, 0))),
      key(2.24, wristCircle(0, 0.15)),
      ...[45, 90, 135, 180, 225, 270, 315].map((d, i) => key(2.52 + i * 0.28, wristCircle(d, 1))),
      key(4.48, wristCircle(0, 0)),
    ],
    contacts: [feetFlat(4.48)],
  },
  {
    // big backward circles, both arms together: up in front, brushing the ears, down behind and out
    id: 'arm-circles',
    name: 'Arm circles',
    view: 62,
    tilt: 6,
    loop: 'cycle',
    speed: 0.6,
    still: 4,
    keys: circleKeys(),
    contacts: [feetFlat(16 * CIRCLE_STEP)],
  },
  {
    // left ear toward the left shoulder, left hand rests on the head, right shoulder sinks
    id: 'neck-side-stretch',
    name: 'Neck side stretch',
    view: 20,
    tilt: 6,
    loop: 'cycle',
    speed: 0.8,
    still: 3,
    keys: [
      key(0, TALL, { hold: 0.4 }),
      key(1.4, NECK_TILT),
      key(2.3, NECK_HAND, { hold: 0.3 }),
      key(4.1, NECK_DEEP, { hold: 0.6 }),
      key(5.3, NECK_TILT),
      key(6.4, TALL),
    ],
    contacts: [feetFlat(6.4)],
  },
  {
    // right arm straight across the chest, the left hand draws it in just above the elbow
    id: 'cross-body-stretch',
    name: 'Cross-body shoulder stretch',
    view: 35,
    tilt: 6,
    loop: 'cycle',
    speed: 0.8,
    still: 2,
    keys: [
      key(0, TALL, { hold: 0.4 }),
      key(0.95, CROSS_LIFT),
      key(1.5, CROSS, { hold: 0.3 }),
      key(3.4, CROSS_DEEP, { hold: 0.7 }),
      key(4.75, CROSS_LIFT),
      key(5.4, TALL),
    ],
    contacts: [feetFlat(5.4)],
  },
  {
    // right arm overhead with the elbow bent, the left hand eases the elbow back
    id: 'triceps-stretch',
    name: 'Overhead triceps stretch',
    view: 40,
    tilt: 6,
    loop: 'cycle',
    speed: 0.8,
    still: 2,
    keys: [key(0, TALL, { hold: 0.4 }), key(1.6, TRI, { hold: 0.3 }), key(3.5, TRI_DEEP, { hold: 0.7 }), key(5.6, TALL)],
    contacts: [feetFlat(5.6)],
  },
  {
    // light jog on the spot: land softly on the balls of the feet, heels lift behind, relaxed bent arms swing
    id: 'jog',
    name: 'Light jog on the spot',
    view: 70,
    tilt: 4,
    loop: 'cycle',
    speed: 0.55,
    still: 1,
    keys: [
      key(0, JOG_L),
      key(JOG_T * 0.5, JOG_LR),
      key(JOG_T, JOG_R),
      key(JOG_T * 1.5, JOG_RL),
      key(JOG_T * 2, JOG_L),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: JOG_T * 0.62, y: 'floor', on: 'toes' },
      { limb: 'fL', from: JOG_T * 1.38, to: JOG_T * 2, y: 'floor', on: 'toes' },
      { limb: 'fR', from: JOG_T * 0.38, to: JOG_T * 1.62, y: 'floor', on: 'toes' },
    ],
  },
  {
    // straight-leg kick to the opposite hand, right then left, standing tall on the flat support foot
    id: 'kick',
    name: 'Opposite-hand leg kicks',
    view: 70,
    tilt: 4,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, KICK_READY, { hold: 0.2 }),
      key(0.45, KICK_R_MID),
      key(0.8, KICK_R_UP, { hold: 0.12 }),
      key(1.25, KICK_R_MID),
      key(1.7, KICK_READY, { hold: 0.2 }),
      key(2.15, KICK_L_MID),
      key(2.5, KICK_L_UP, { hold: 0.12 }),
      key(2.95, KICK_L_MID),
      key(3.4, KICK_READY),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 1.85, y: 'floor', flat: true },
      { limb: 'fR', from: 0, to: 0.2, y: 'floor', flat: true },
      { limb: 'fR', from: 1.5, to: 3.4, y: 'floor', flat: true },
      { limb: 'fL', from: 3.25, to: 3.4, y: 'floor', flat: true },
    ],
  },
  {
    // scap push-ups: arms locked, the chest sinks between the shoulders, then the hands push the floor away
    id: 'scap-hollow',
    name: 'Scap push-ups',
    view: 72,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, SCAP_PLANK, { hold: 0.2 }), key(1.1, SCAP_SINK, { hold: 0.35 }), key(2.4, SCAP_PUSH, { hold: 0.4 }), key(3.5, SCAP_PLANK)],
    contacts: [
      { limb: 'hL', from: 0, to: 3.5, at: [0.2, 0.03, 0], flat: true, turn: 10 },
      { limb: 'hR', from: 0, to: 3.5, at: [-0.2, 0.03, 0], flat: true, turn: 10 },
      { limb: ['fL', 'fR'], from: 0, to: 3.5, y: 'floor', on: 'toes' },
    ],
  },
  {
    // back against the wall: elbows bent at shoulder height, slide the arms up into a Y and back down, staying on the wall
    id: 'wall-slides',
    name: 'Wall slides',
    view: 30,
    tilt: 6,
    loop: 'cycle',
    speed: 0.75,
    still: 1,
    props: [{ kind: 'wall', z: WALL_Z }],
    keys: [
      key(0, SLIDE_W, { hold: 0.3 }),
      key(1.0, SLIDE_MID),
      key(1.9, SLIDE_Y, { hold: 0.4 }),
      key(2.9, SLIDE_MID),
      key(3.8, SLIDE_W),
    ],
    contacts: [feetFlat(3.8)],
  },
  {
    // sink into a deep squat with the heels down, pause, stand and rise onto the toes, lower
    id: 'squat-calf-raise',
    name: 'Deep squat to calf raise',
    view: 62,
    tilt: 6,
    loop: 'cycle',
    speed: 0.75,
    still: 2,
    keys: [
      key(0, SQC_STAND, { hold: 0.2 }),
      key(0.9, SQC_MID),
      key(1.7, SQC_LOW, { hold: 0.5 }),
      key(2.6, SQC_MID),
      key(3.4, SQC_STAND),
      key(4.2, SQC_RAISE, { hold: 0.5 }),
      key(5.3, SQC_STAND),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 3.6, at: [FEET_X, 0.08, 0], flat: true, turn: 12 },
      { limb: 'fR', from: 0, to: 3.6, at: [-FEET_X, 0.08, 0], flat: true, turn: 12 },
      { limb: ['fL', 'fR'], from: 3.55, to: 5.05, y: 'floor', on: 'toes' },
      { limb: 'fL', from: 5.0, to: 5.3, at: [FEET_X, 0.08, 0], flat: true, turn: 12 },
      { limb: 'fR', from: 5.0, to: 5.3, at: [-FEET_X, 0.08, 0], flat: true, turn: 12 },
    ],
  },
  {
    // face down, arms in a Y: lift the thumbs off the mat with the shoulder blades, hold, lower
    id: 'prone-y-raise',
    name: 'Prone Y raise',
    view: 30,
    tilt: 30,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    props: [{ kind: 'mat', z: 0, w: 1.0, d: 2.5, h: 0.01 }],
    keys: [key(0, PRONE_Y, { hold: 0.4 }), key(1.2, PRONE_Y_UP, { hold: 1.2 }), key(3.6, PRONE_Y)],
    contacts: [{ limb: 'trunk', from: 0, to: 3.6, y: 'surface' }],
  },
  {
    // right palm on the wall behind the shoulder, arm long; the chest turns away until the front of the shoulder opens
    id: 'chest-wall-stretch',
    name: 'Wall chest stretch',
    view: 150,
    tilt: 6,
    loop: 'cycle',
    speed: 0.8,
    still: 2,
    props: [{ kind: 'wall', z: CHEST_WALL }],
    keys: [
      key(0, CHEST_ARM, { hold: 0.5 }),
      key(1.8, CHEST_TURN, { hold: 0.3 }),
      key(3.6, CHEST_DEEP, { hold: 0.7 }),
      key(5.6, CHEST_ARM),
    ],
    contacts: [feetFlat(5.6), { limb: 'hR', from: 0, to: 5.6, at: CHEST_HAND, flat: true, face: [0, 0, -1] }],
  },
];
