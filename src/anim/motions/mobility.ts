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

/** all fours with the shoulders rocked ~16 cm past the wrists: thighs and arms pivot on the knees and hands */
const ROCK = 0.16;
export const QUAD_FWD: Pose = pose(QUAD, sym({ sh: [63.4, 0, 10], hp: [58.2, 0, 0], kn: 68.2 }), {
  pos: quadPelvis(80, ROCK, -0.031),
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
export const FLEX_LEAN: Pose = pose(QUAD, FLEXOR_ARMS, quadBack(0.14), { nk: [-4, 0, 0] });
export const FLEX_DEEP: Pose = pose(QUAD, FLEXOR_ARMS, quadBack(0.17), { nk: [-4, 0, 0] });
export const EXT_START: Pose = pose(QUAD, EXTENSOR_ARMS, quadBack(0), sym({ wr: [-80, 0] }));
export const EXT_LEAN: Pose = pose(QUAD, EXTENSOR_ARMS, quadBack(0.095), sym({ wr: [-92, 0] }), { nk: [-4, 0, 0] });
export const EXT_DEEP: Pose = pose(QUAD, EXTENSOR_ARMS, quadBack(0.115), sym({ wr: [-94, 0] }), { nk: [-4, 0, 0] });

// ---------------------------------------------------------------- standing
/** both feet flat where the standing pose puts them, for a whole clip */
const feetFlat = (to: number, from = 0): Contact => ({ limb: ['fL', 'fR'], from, to, y: 'floor', flat: true });

/** relaxed standing, shoulders down, arms long */
export const TALL: Pose = pose(STAND, sym({ sc: [-2, 0], hd: 0.3 }));

/** slow neck roll: chin down, right ear to the right shoulder, a gentle look up, left ear down, around (ellipse in flex/side) */
const neckRoll = (deg: number): Pose => {
  const a = rad(deg);
  const flex = +(12 + 25 * Math.cos(a)).toFixed(1);
  const side = +(-38 * Math.sin(a)).toFixed(1);
  return pose(TALL, { nk: [flex, side, 0], ch: [0, +(-side * 0.08).toFixed(1), 0] });
};

/** forearms level in front of the chest, palms down; the wrists circle (extension cos, deviation sin) */
export const WRIST_ARMS: Pose = pose(TALL, sym({ sh: [32, 12, 0], el: 62, pr: 85, sc: [0, 4] }));
const wristCircle = (deg: number, fist: number): Pose => {
  const a = rad(deg);
  return pose(WRIST_ARMS, sym({ wr: [+(56 * Math.cos(a)).toFixed(1), +(26 * Math.sin(a) - 4).toFixed(1)], hd: fist }));
};

// circles and palm rocks in one: sitting on the heels for the circles, then down onto the palms
/** sitting back on the heels, forearms level in front; the wrists circle as in the standing version */
const heelCircle = (deg: number, fist: number): Pose => {
  const p = wristCircle(deg, fist);
  return pose(p, kneelBack(60, 4), sym({ an: -62, to: 0 }), { sp: [2, 0, 0], ch: [2, 0, 0], nk: [14, 0, 0] });
};
/** on the way to all fours: hips lifted off the heels, the open hands reaching down for the floor */
const PALMS_DOWN: Pose = pose(QUAD, kneelBack(30, 42), sym({ sh: [74, 0, 10], el: 22, wr: [48, 0], hd: 0 }), { sp: [6, 0, 0], ch: [4, 0, 0], nk: [6, 0, 0] });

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

// small to big: the arms start out to the sides and draw small cones, which open up to the full circle and close again
/** arm direction [x out, y up, z forward] from [elevation, plane] and back */
const toDir = ([e, p]: V3 | [number, number]): V3 => [Math.sin(rad(e)) * Math.sin(rad(p)), -Math.cos(rad(e)), Math.sin(rad(e)) * Math.cos(rad(p))];
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** v turned by the smallest rotation that takes unit vector a onto unit vector b */
const carry = (v: V3, a: V3, b: V3): V3 => {
  const w = cross3(a, b);
  const k = dot3(w, v) / (1 + dot3(a, b));
  const c = cross3(w, v);
  const d = dot3(a, b);
  return [v[0] * d + c[0] + w[0] * k, v[1] * d + c[1] + w[1] * k, v[2] * d + c[2] + w[2] * k];
};
/** the middle of the small circles: arms out to the sides at shoulder height, a little forward, thumbs up */
const SIDE: V3 = toDir([90, 82]);
/** where on the big circle (degrees, 0 = in front, 90 = overhead) */
const bigDir = (deg: number): V3 => {
  const i = (((deg % 360) + 360) % 360) / 22.5;
  const [a, b] = [toDir(CIRCLE[Math.floor(i)]), toDir(CIRCLE[Math.floor(i) + 1])];
  const f = i - Math.floor(i);
  const d = a.map((v, k) => v + (b[k] - v) * f) as V3;
  const n = Math.hypot(...d);
  return d.map((v) => v / n) as V3;
};
/** circles of the clip, and how long one takes: quick while small, slow while big */
const GROW = 6;
/** how far the circle has opened (0 = arms still, 1 = the full circle) after `c` circles */
const opened = (c: number) => {
  const ramp = (a: number, b: number) => {
    const x = Math.min(Math.max((c - a) / (b - a), 0), 1);
    return x * x * (3 - 2 * x);
  };
  return 0.19 + 0.81 * (ramp(1.4, 3.1) - ramp(4.5, 6));
};
const growKeys = (): Key[] => {
  const out: Key[] = [];
  let t = 0;
  let last = 0;
  for (let i = 0; i <= GROW * 16; i++) {
    const k = opened(i / 16);
    const big = bigDir(i * 22.5);
    // part of the way from the middle to the big circle, along the arc between them
    const ang = Math.acos(dot3(SIDE, big));
    const dir = SIDE.map((v, n) => (v * Math.sin((1 - k) * ang) + big[n] * Math.sin(k * ang)) / Math.sin(ang)) as V3;
    const e = (Math.acos(-dir[1]) * 180) / Math.PI;
    const p = (Math.atan2(dir[0], dir[2]) * 180) / Math.PI;
    // thumb up out to the side; it goes along with the arm by the shortest way, and turns forward as the arm hangs
    const thumb = carry([0, 1, 0], SIDE, dir);
    const plain = carry([0, 0, 1], [0, -1, 0], dir);
    let r = (Math.atan2(dot3(cross3(thumb, plain), dir), dot3(thumb, plain)) * -180) / Math.PI + 60 * Math.max(0, -dir[1]) ** 2;
    if (i) r += 360 * Math.round((last - r) / 360);
    last = r;
    const up = Math.max(0, dir[1]);
    const back = Math.max(0, -dir[2]);
    out.push(
      key(+t.toFixed(3), TALL, sym({ sh: [+e.toFixed(1), +p.toFixed(1), +r.toFixed(1)], el: 4, pr: 0, hd: 0.2, sc: [+(6 * up).toFixed(1), +(3 - 13 * back).toFixed(1)] }), {
        ch: [+(-3 * k * up - 4 * k * back).toFixed(1), 0, 0],
        nk: [2, 0, 0],
      }),
    );
    t += (0.75 + 1.25 * k) / 16;
  }
  out[out.length - 1] = { ...out[0], t: out[out.length - 1].t };
  return out;
};

const GROW_KEYS = growKeys();

/** neck side stretch (left ear to the left shoulder), the left hand resting over the head, right shoulder long */
const NECK_TILT: Pose = pose(TALL, { nk: [4, 26, 0], ch: [0, -1, 0], scR: [-8, 0], shR: [10, 90, 0], elR: 4, hdR: 0.2 });
/** the left hand on its way up, out to the side */
const NECK_LIFT: Pose = pose(NECK_TILT, { shL: [84, 72, -70], elL: 118, prL: -60, wrL: [-6, 2], hdL: 0.25, scL: [3, 0] });
const NECK_HAND: Pose = pose(NECK_TILT, { nk: [4, 34, 0], ch: [0, -2, 0], scR: [-10, 0], shL: [110.9, 85.8, -80.5], elL: 111.2, prL: -88, wrL: [-23.7, 0.6], hdL: 0.22, scL: [6, 0] });
const NECK_DEEP: Pose = pose(NECK_HAND, { nk: [5, 44, 0], scR: [-14, 0], shR: [14, 90, 0], shL: [100.7, 86.3, -80.3], elL: 117.9, prL: -88, wrL: [-18.4, 0.8] });

/** cross-body shoulder stretch: right arm straight across at chest height, left hand draws it in above the elbow */
export const CROSS: Pose = pose(TALL, { shR: [88, -34, 0], elR: 4, prR: 0, hdR: 0.2, scR: [0, 6], scL: [-2, 4], shL: [47.6, 15.1, 51.3], elL: 111.8, prL: -57.8, wrL: [-12.5, 10.3], hdL: 0.45 });
export const CROSS_DEEP: Pose = pose(CROSS, { shR: [88, -58, 0], scR: [-2, 12], shL: [42.8, 33.1, 47.7], elL: 134.2, prL: -56.8, wrL: [-4.7, 8.2] });
/** on the way in and out: the right arm rises in front, the left hand comes up to meet it */
export const CROSS_LIFT: Pose = pose(TALL, { shR: [66, -6, 0], elR: 8, prR: 0, hdR: 0.3, shL: [30, 16, 34], elL: 74, prL: -30, hdL: 0.35 });

/** overhead triceps stretch: right arm up, elbow bent, hand down the upper back; the left hand eases the elbow back */
const TRI: Pose = pose(TALL, { shR: [151.4, 51.1, -71.2], elR: 145.2, prR: -36, wrR: [-18.4, 10.4], hdR: 0.1, scR: [8, 0], shL: [160.4, 16.7, 50.9], elL: 61, prL: -66.3, wrL: [-18.8, 19.6], hdL: 0.4, scL: [4, 0], nk: [6, 0, 0] });
const TRI_MID: Pose = pose(TRI, { shR: [161.9, 75.7, -112.2], elR: 144.1, prR: -36.2, wrR: [-11.7, 7.2], shL: [163.2, 49.8, -15], elL: 67.7, prL: -74.7, wrL: [-20.1, 18.6] });
/** on the way up and down: elbows bent, hands passing the shoulders */
const TRI_LIFT: Pose = pose(TALL, { shR: [92, 48, -40], elR: 122, prR: -20, hdR: 0.2, shL: [86, 30, 20], elL: 100, prL: -40, hdL: 0.35 });
const TRI_DEEP: Pose = pose(TRI, { shR: [167.3, 111.1, -178.5], elR: 137.4, prR: -32.8, wrR: [-13, 9.1], scR: [9, -4], shL: [159.5, 78.8, -73.5], elL: 75.7, prL: -82.5, wrL: [-20, 17.9] });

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
/** running strides (left and right) before the bounces */
const JOG_N = 4;
const JOG_END = JOG_N * 2 * JOG_T;
/** quick bounces on the balls of both feet, arms hanging loose and shaking out */
const BOUNCES = 5;
const BOUNCE_T = 0.32;
const LOOSE: Pose = pose(TALL, sym({ kn: 16, hp: [9, 0, 0], an: -24, to: 32, sc: [-4, 0], hd: 0.25 }), { rot: [0, 2, 0, 0], nk: [-2, 0, 0] });
/** the arms shake out: elbows soft, forearms and hands flicking in and out */
const shake = (k: number): Pose => ({ shL: [8, 40, 0], shR: [8, 40, 0], elL: 22 + 14 * k, elR: 22 - 14 * k, prL: 25 + 35 * k, prR: 25 - 35 * k, wrL: [-22 * k, 0], wrR: [22 * k, 0] });
const BOUNCE_LOW: Pose = pose(LOOSE, sym({ kn: 24, hp: [13, 0, 0], an: -14, to: 26 }), { pos: [0, 0.982, 0.02] });
const BOUNCE_OFF: Pose = pose(LOOSE, sym({ kn: 8, hp: [4, 0, 0], an: -34, to: 36 }), { pos: [0, 1.022, 0.02] });
const jogKeys = (): Key[] => {
  const out: Key[] = [];
  for (let i = 0; i < JOG_N; i++) {
    const t = i * 2 * JOG_T;
    out.push(key(t, JOG_L), key(t + JOG_T * 0.5, JOG_LR), key(t + JOG_T, JOG_R), key(t + JOG_T * 1.5, JOG_RL));
  }
  out.push(key(JOG_END, JOG_L));
  const b0 = JOG_END + 0.3;
  for (let i = 0; i < BOUNCES; i++) {
    const t = b0 + i * BOUNCE_T;
    const k = i % 2 ? -1 : 1;
    out.push(key(t, BOUNCE_LOW, shake(-0.4 * k), i ? { land: true } : {}), key(t + 0.13, BOUNCE_OFF, shake(k), { air: 0.03 }));
  }
  const end = b0 + BOUNCES * BOUNCE_T;
  out.push(key(end, BOUNCE_LOW, shake(0), { land: true }), key(end + 0.32, JOG_L));
  return out;
};
const JOG_KEYS = jogKeys();
const JOG_D = JOG_KEYS[JOG_KEYS.length - 1].t;
/** where the balls of the feet come down */
const JOG_BALL: V3 = [0.092, 0.022, 0.02];
const jogPins = (): Contact[] => {
  const pin = (limb: 'fL' | 'fR', from: number, to: number): Contact => ({ limb, from, to, at: limb === 'fL' ? JOG_BALL : [-JOG_BALL[0], JOG_BALL[1], JOG_BALL[2]], y: 'floor', on: 'toes' });
  const out: Contact[] = [pin('fL', 0, JOG_T * 0.62)];
  for (let i = 0; i < JOG_N; i++) {
    const t = i * 2 * JOG_T;
    out.push(pin('fR', t + JOG_T * 0.38, t + JOG_T * 1.62));
    if (i < JOG_N - 1) out.push(pin('fL', t + JOG_T * 1.38, t + JOG_T * 2.62));
  }
  const b0 = JOG_END + 0.3;
  out.push(pin('fL', JOG_END - JOG_T * 0.62, b0 + 0.1), pin('fR', b0 - 0.08, b0 + 0.1));
  for (let i = 1; i < BOUNCES; i++) for (const l of ['fL', 'fR'] as const) out.push(pin(l, b0 + i * BOUNCE_T, b0 + i * BOUNCE_T + 0.1));
  const end = b0 + BOUNCES * BOUNCE_T;
  out.push(pin('fL', end, JOG_D), pin('fR', end, end + 0.08));
  return out;
};

/**
 * controlled kick: the straight right leg swings up to the front while the left hand reaches across to meet the toes,
 * standing tall on the flat left foot; then the left leg kicks to the right hand
 */
const KICK_READY: Pose = pose(TALL, { shL: [8, 30, 0], shR: [8, 30, 0], elL: 10, elR: 10, hdL: 0.3, hdR: 0.3 });
const KICK_R_UP: Pose = pose(TALL, {
  pos: [0, 0.968, 0.01],
  rot: [0, -3, 0, 0],
  sp: [13, 0, 11],
  ch: [14, 0, 13],
  nk: [2, 0, -6],
  hpR: [102, 2, 0], knR: 2, anR: -14, toR: 0,
  hpL: [0, 0, 0], knL: 4, anL: 0,
  shL: [95, -19.5, 50], elL: 12, prL: 30, hdL: 0.1,
  shR: [36, 120, 0], elR: 10, prR: 0, hdR: 0.2,
  scL: [0, 18],
});
/** halfway up and halfway down: hip about 45 degrees, the reaching hand on its way */
const KICK_R_MID: Pose = pose(TALL, {
  pos: [0, 0.977, 0.004],
  sp: [4, 0, 5],
  ch: [5, 0, 6],
  hpR: [46, 1, 0], knR: 6, anR: -12,
  hpL: [0, 0, 0], knL: 3,
  shL: [54, -8, 30], elL: 12, prL: 20, hdL: 0.2,
  shR: [22, 80, 0], elR: 10, hdR: 0.25,
  scL: [0, 9],
});
/** the first, easy kicks stay low */
const KICK_R_LOW: Pose = pose(KICK_R_MID, { pos: [0, 0.975, 0.006], sp: [6, 0, 6], ch: [7, 0, 8], nk: [6, 0, -4], hpR: [60, 1, 0], knR: 3, shL: [58, -10, 40], elL: 10 });
const KICK_L_UP: Pose = mirror(KICK_R_UP);
const KICK_L_MID: Pose = mirror(KICK_R_MID);
const KICK_L_LOW: Pose = mirror(KICK_R_LOW);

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
  sym({ hp: [116, 21, -19], kn: 142, an: 40, sh: [94, 8, 0], el: 8, hd: 0.2, pr: 0, sc: [0, 6] }),
  { pos: [0, 0.375, -0.11], rot: [0, 24, 0, 0], sp: [8, 0, 0], ch: [-2, 0, 0], nk: [-14, 0, 0] },
);
const SQC_MID: Pose = pose(
  sym({ hp: [62, 30, -14], kn: 72, an: 18, sh: [60, 8, 0], el: 10, hd: 0.2, pr: 0, sc: [0, 4] }),
  { pos: [0, 0.79, -0.1], rot: [0, 22, 0, 0], sp: [4, 0, 0], ch: [-3, 0, 0], nk: [-10, 0, 0] },
);
/** up on the balls of the feet, tall, arms long by the sides */
const SQC_RAISE: Pose = pose(SQC_STAND, sym({ an: -38, to: 36, kn: 12 }), { pos: [0, 1.05, 0.03] });

// ---------------------------------------------------------------- chest stretch on a wall
/**
 * side-on to a wall on the right: the straight right arm reaches a little back at shoulder height, palm flat on the
 * wall, fingers up; then hips, waist and chest turn away from the wall one after the other and the shoulder opens
 */
const CHEST_HAND: V3 = [-0.134, 1.42, 0.681];
const CHEST_WALL = 0.711;
const CHEST_ARM: Pose = pose(TALL, { pos: [0.03, 0.978, 0], rot: [90, 0, 0, 0], ch: [-2, 0, 0], shR: [88, 108, 0], elR: 22, prR: 0, wrR: [80, 0], hdR: 0.05, scR: [-2, 6], shL: [10, 40, 0], elL: 14, hdL: 0.3 });
const CHEST_TURN: Pose = pose(CHEST_ARM, { pos: [-0.01, 0.978, 0], rot: [98, 0, 0, 0], sp: [0, 0, 6], ch: [-3, 0, 10], nk: [0, 0, 8], scR: [-3, -6], shR: [88, 126, 0], elR: 14, knR: 6 });
const CHEST_DEEP: Pose = pose(CHEST_TURN, { pos: [-0.05, 0.976, 0], rot: [106, 0, 0, 0], sp: [0, 0, 10], ch: [-5, 0, 18], nk: [0, 0, 14], scR: [-4, -14], shR: [88, 140, 0], elR: 4, knR: 8, shL: [12, 60, 0] });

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
const PRONE_Y_UP: Pose = pose(PRONE, sym({ sh: [146, 95, 0], sc: [-6, -14], pr: -50 }), { ch: [-4, 0, 0] });

// ---------------------------------------------------------------- pigeon
/** left shin across in front, right leg long behind on the top of the foot, hips square and low, chest tall */
const PIGEON_TALL: Pose = pose(TALL, {
  pos: [0.03, 0.16, 0],
  rot: [0, 22, 8, 0],
  sp: [-6, 0, 0],
  ch: [-6, 0, 0],
  nk: [-4, 0, 0],
  hpL: [109.4, 9.5, -92.5], knL: 131.4, anL: 0,
  hpR: [63.6, 180, 0], knR: 0, anR: -61.7,
  shL: [24.6, 14, 0], elL: 4, prL: 88, wrL: [70, 0], hdL: 0,
  shR: [8, 14, 0], elR: 14, prR: 0, wrR: [0, 0], hdR: 0.1,
});
/** the hands walk out over the shin */
const PIGEON_REACH: Pose = pose(PIGEON_TALL, { rot: [0, 32, 8, 0], sp: [6, 0, 0], ch: [4, 0, 0], hpL: [118, 9, -93], hpR: [53.5, 180, 0], shL: [80, 0, 30], shR: [76, 8, -10], elL: 30, elR: 34, prR: 88, wrR: [50, 0], hdR: 0 });
const PIGEON_FOLD: Pose = pose(PIGEON_TALL, sym({ pr: 88, wr: [70, 0], hd: 0 }), {
  pos: [0.03, 0.16, 0.02],
  rot: [0, 42, 8, 0],
  sp: [18, 0, 0],
  ch: [12, 0, 0],
  nk: [-10, 0, 0],
  hpL: [127.3, 8.5, -93.7], knL: 131.3,
  hpR: [43, 180, 0], anR: -62.2,
  shL: [87.9, -6.5, 43.6], elL: 57.9,
  shR: [74.8, 10, -14.2], elR: 65.3,
});
/** the chest sinks toward the shin, onto the forearms, head heavy */
const PIGEON_DEEP: Pose = pose(PIGEON_FOLD, {
  pos: [0.03, 0.15, 0.03],
  rot: [0, 44.5, 8, 0],
  sp: [22, 0, 0],
  ch: [18, 0, 0],
  nk: [4, 0, 0],
  hpL: [130.8, 8.5, -95],
  hpR: [41.1, 180, 0], anR: -61.6,
  shL: [85.1, -9.9, 39], elL: 76.1,
  shR: [76.2, -6.9, -25.2], elR: 85.1,
});
const PIGEON_FRONT_FOOT: V3 = [-0.16, 0.07, 0.19];
const PIGEON_BACK_FOOT: V3 = [-0.12, 0.064, -0.855];
/** the hands: beside the front shin and on the back hip while sitting tall, then flat on the floor in front of the shin */
const PIGEON_REST_L: V3 = [0.27, 0.05, 0.25];
const PIGEON_REST_R: V3 = [-0.19, 0.175, 0.16];
const PIGEON_OUT_L: V3 = [0.08, 0.03, 0.68];
const PIGEON_OUT_R: V3 = [-0.2, 0.03, 0.68];

// ---------------------------------------------------------------- deep squat, elbows easing the knees out
const PRY_STAND: Pose = pose(TALL, sym({ hp: [10, 90, -20], kn: 4 }), { pos: [0, 0.966, 0] });
const PRY_DOWN: Pose = pose(TALL, sym({ hp: [62, 22, -18], kn: 72, an: 16, sh: [48, 6, 20], el: 62, pr: 10, hd: 0.15, wr: [10, 0] }), { pos: [0, 0.74, -0.08], rot: [0, 18, 0, 0], sp: [4, 0, 0], ch: [2, 0, 0], nk: [-10, 0, 0] });
/** at the bottom, heels down, palms together, the elbows resting against the inside of the knees */
const PRY_IN: Pose = pose(TALL, sym({ hp: [115.4, 26.4, -25.3], kn: 141, an: 41.9, sh: [45.5, 4.3, 37.1], el: 117.1, pr: 23.3, wr: [33.6, 5.6], hd: 0.05, sc: [-2, 6] }), { pos: [0, 0.37, -0.1], rot: [0, 18, 0, 0], sp: [8, 0, 0], ch: [2.7, 0, 0], nk: [-10, 0, 0] });
/** the elbows press the knees out over the toes and the chest lifts */
const PRY_OUT: Pose = pose(PRY_IN, sym({ hp: [113.9, 41.7, -53], kn: 140.9, an: 40.9, sh: [37.8, 23.8, 42.7], el: 117.3, pr: 18, wr: [47.8, 10.7] }), { sp: [3, 0, 0], ch: [1, 0, 0] });

// ---------------------------------------------------------------- kneeling hip flexor stretch (right knee down)
/** both hands on the front thigh, chest tall, hips over the back knee with a small natural arch in the lower back */
const SHIFT_BACK: Pose = pose(TALL, sym({ sc: [-3, 2], hd: 0.15 }), {
  pos: [0, 0.5494, -0.0923],
  rot: [0, 8, 0, 0],
  sp: [-4, 0, 0],
  ch: [-4, 0, 0],
  hpL: [96.1, 1.1, -2.8], knL: 68.4, anL: -19.6,
  hpR: [8.8, 0, 0], knR: 91.7, anR: -60, toR: -20,
  shL: [29.5, 60.6, 59.4], elL: 59.8, prL: 55.1, wrL: [36.6, -20.8],
  shR: [10.2, 18, 68.3], elR: 56.3, prR: 73.8, wrR: [30.5, -28],
});
/** the tailbone tucks under, the hips stay where they are */
const SHIFT_TUCK: Pose = pose(SHIFT_BACK, {
  pos: [0, 0.5494, -0.1077],
  rot: [0, -8, 0, 0],
  sp: [7, 0, 0],
  ch: [2, 0, 0],
  hpL: [80.1, 1.1, -2.5],
  hpR: [-7.2, 0, 0],
  shL: [31.1, 39.9, 58.9], elL: 47.4, prL: 52.4, wrL: [35.4, -20.9],
  shR: [18, 0.2, 67.1], elR: 48.2, prR: 71.5, wrR: [28.9, -28],
});
/** still tucked, the hips glide 20 cm forward until the front knee is over the toes; the front of the right hip opens */
const SHIFT_FWD: Pose = pose(SHIFT_TUCK, {
  pos: [0, 0.5032, 0.0923],
  hpL: [89, 1.1, -1.9], knL: 104.8, anL: 7.8,
  hpR: [-34.8, 0, 0], knR: 64.2,
  shL: [34.5, 49.1, 56.3], elL: 61.4, prL: 53.7, wrL: [34.6, -22.2],
  shR: [18, 10.5, 66.2], elR: 58.3, prR: 72.4, wrR: [27.7, -28],
});

// ---------------------------------------------------------------- butterfly, sitting tall
const FLY: Pose = pose(TALL, sym({ kn: 133.6, to: 0, sh: [42.2, -0.6, 73.8], el: 6, pr: -30, wr: [-10, 0], hd: 0.55, sc: [-3, 8] }), { pos: [0, 0.154, 0.007], sp: [1, 0, 0], ch: [1, 0, 0], nk: [-2, 0, 0] });
/** soles together, knees still high; then they sink halfway and low, the back staying long */
const FLY_UP: Pose = pose(FLY, sym({ hp: [134.1, 49.6, -111.2], an: -13.2, ev: 21.4 }));
const FLY_HALF: Pose = pose(FLY, sym({ hp: [117.8, 57.5, -132.2], an: -14.9, ev: 13.4 }));
const FLY_DOWN: Pose = pose(FLY, sym({ hp: [97.5, 61.1, -146.9], an: -16.7, ev: 3.7 }));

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
    frame: { min: [-0.34, 0, -0.42], max: [0.34, 0.8, 0.36] },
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
    view: 66,
    tilt: 12,
    frame: { min: [-0.34, 0, -0.42], max: [0.34, 0.8, 0.36] },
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
    view: 66,
    tilt: 12,
    frame: { min: [-0.34, 0, -0.42], max: [0.34, 0.8, 0.36] },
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
    view: 20,
    tilt: 4,
    frame: { min: [-0.3, 1.24, -0.16], max: [0.3, 1.84, 0.2] },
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
    view: 24,
    tilt: 12,
    frame: { min: [-0.36, 0.98, 0], max: [0.36, 1.72, 0.55] },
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
    // on the heels: one circle with the fingers spread, one with fists; then all fours, palms flat, two rocks over the wrists
    id: 'wrist-circles-palm-rocks',
    name: 'Wrist circles, then palm rocks',
    view: 50,
    tilt: 10,
    loop: 'cycle',
    speed: 0.8,
    still: 2,
    frame: { min: [-0.34, 0, -0.85], max: [0.34, 1.02, 0.34] },
    keys: [
      ...[0, 45, 90, 135, 180, 225, 270, 315].map((d, i) => key(i * 0.26, heelCircle(d, 0))),
      key(2.08, heelCircle(0, 0.15)),
      ...[45, 90, 135, 180, 225, 270, 315].map((d, i) => key(2.34 + i * 0.26, heelCircle(d, 1))),
      key(4.16, heelCircle(0, 0.2)),
      key(4.95, PALMS_DOWN),
      key(5.7, QUAD, { hold: 0.2 }),
      key(6.8, QUAD_FWD, { hold: 0.35 }),
      key(8.1, QUAD, { hold: 0.1 }),
      key(9.2, QUAD_FWD, { hold: 0.35 }),
      key(10.5, QUAD, { hold: 0.1 }),
      key(11.3, PALMS_DOWN),
      key(12.2, heelCircle(0, 0)),
    ],
    contacts: [
      { ...HANDS_QUAD[0], from: 5.65, to: 10.65 },
      { ...HANDS_QUAD[1], from: 5.65, to: 10.65 },
      kneesDown(12.2),
      { limb: ['fL', 'fR'], from: 0, to: 12.2 },
    ],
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
    // arms out to the sides: small circles that grow until the arms brush the ears, a full circle or two, and back to small
    id: 'arm-circles-grow',
    name: 'Arm circles, small to big',
    view: 42,
    tilt: 6,
    loop: 'cycle',
    speed: 0.8,
    still: 52,
    keys: GROW_KEYS,
    contacts: [feetFlat(GROW_KEYS[GROW_KEYS.length - 1].t)],
  },
  {
    // left ear toward the left shoulder, left hand rests on the head, right shoulder sinks
    id: 'neck-side-stretch',
    name: 'Neck side stretch',
    view: 8,
    tilt: 4,
    frame: { min: [-0.34, 1.12, -0.15], max: [0.44, 1.9, 0.2] },
    loop: 'cycle',
    speed: 0.8,
    still: 3,
    keys: [
      key(0, TALL, { hold: 0.4 }),
      key(1.3, NECK_LIFT),
      key(2.3, NECK_HAND, { hold: 0.3 }),
      key(4.0, NECK_DEEP, { hold: 0.8 }),
      key(5.5, NECK_LIFT),
      key(6.4, TALL),
    ],
    contacts: [feetFlat(6.4)],
  },
  {
    // right arm straight across the chest, the left hand draws it in just above the elbow
    id: 'cross-body-stretch',
    name: 'Cross-body shoulder stretch',
    view: 14,
    tilt: 6,
    frame: { min: [-0.42, 1.0, -0.25], max: [0.42, 1.86, 0.35] },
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
    view: -140,
    tilt: 6,
    frame: { min: [-0.42, 1.0, -0.25], max: [0.42, 1.86, 0.35] },
    loop: 'cycle',
    speed: 0.8,
    still: 2,
    keys: [key(0, TALL, { hold: 0.3 }), key(1.05, TRI_LIFT), key(1.75, TRI, { hold: 0.3 }), key(2.8, TRI_MID), key(3.8, TRI_DEEP, { hold: 0.9 }), key(5.4, TRI_MID), key(6.1, TRI_LIFT), key(6.8, TALL)],
    contacts: [feetFlat(6.8)],
  },
  {
    // light jog on the spot, soft on the balls of the feet; then a few quick bounces on both feet, arms shaking loose
    id: 'jog',
    name: 'Light jog on the spot',
    view: 60,
    tilt: 4,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: JOG_KEYS,
    contacts: jogPins(),
  },
  {
    // straight-leg kicks toward the opposite hand, standing tall on the flat support foot: a low pair, then a high pair
    id: 'kick',
    name: 'Opposite-hand leg kicks',
    view: 64,
    tilt: 4,
    loop: 'cycle',
    speed: 0.7,
    still: 5,
    keys: [
      key(0, KICK_READY, { hold: 0.15 }),
      key(0.6, KICK_R_LOW),
      key(1.15, KICK_READY, { hold: 0.1 }),
      key(1.7, KICK_L_LOW),
      key(2.25, KICK_READY, { hold: 0.1 }),
      key(2.65, KICK_R_MID),
      key(3.0, KICK_R_UP, { hold: 0.12 }),
      key(3.45, KICK_R_MID),
      key(3.85, KICK_READY, { hold: 0.1 }),
      key(4.25, KICK_L_MID),
      key(4.6, KICK_L_UP, { hold: 0.12 }),
      key(5.05, KICK_L_MID),
      key(5.45, KICK_READY),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 1.3, y: 'floor', flat: true },
      { limb: 'fR', from: 0, to: 0.18, y: 'floor', flat: true },
      { limb: 'fR', from: 1.02, to: 2.38, y: 'floor', flat: true },
      { limb: 'fL', from: 2.12, to: 3.98, y: 'floor', flat: true },
      { limb: 'fR', from: 3.68, to: 5.45, y: 'floor', flat: true },
      { limb: 'fL', from: 5.3, to: 5.45, y: 'floor', flat: true },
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
    view: 28,
    tilt: 16,
    frame: { min: [-0.62, 0, -0.5], max: [0.62, 0.36, 1.12] },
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
    view: 104,
    tilt: 8,
    frame: { min: [-0.25, 0.5, -0.35], max: [0.25, 1.86, 0.72] },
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
  {
    // left shin across in front, right leg long behind, hips square: sit tall, walk the hands out, sink the chest, come back up
    id: 'pigeon-stretch',
    name: 'Pigeon stretch',
    view: 58,
    tilt: 12,
    loop: 'cycle',
    speed: 0.8,
    still: 3,
    props: [{ kind: 'mat', z: -0.1, w: 0.9, d: 1.9, h: 0.01 }],
    keys: [
      key(0, PIGEON_TALL, { hold: 1.0 }),
      key(1.9, PIGEON_REACH),
      key(3.0, PIGEON_FOLD, { hold: 0.4 }),
      key(4.8, PIGEON_DEEP, { hold: 1.4 }),
      key(7.2, PIGEON_FOLD),
      key(8.3, PIGEON_REACH),
      key(9.4, PIGEON_TALL),
    ],
    contacts: [
      { limb: 'fR', from: 0, to: 9.4, at: PIGEON_BACK_FOOT },
      { limb: 'fL', from: 0, to: 9.4, at: PIGEON_FRONT_FOOT },
      { limb: 'hL', from: 0, to: 1.0, at: PIGEON_REST_L },
      { limb: 'hR', from: 0, to: 1.0, at: PIGEON_REST_R },
      { limb: 'hL', from: 1.0, to: 3.0, moves: [[1.0, PIGEON_REST_L], [2.0, [0.15, 0.1, 0.5]], [3.0, PIGEON_OUT_L]] },
      { limb: 'hR', from: 1.0, to: 3.0, moves: [[1.0, PIGEON_REST_R], [2.0, [-0.2, 0.12, 0.46]], [3.0, PIGEON_OUT_R]] },
      { limb: 'hL', from: 3.0, to: 7.2, at: PIGEON_OUT_L, flat: true },
      { limb: 'hR', from: 3.0, to: 7.2, at: PIGEON_OUT_R, flat: true },
      { limb: 'hL', from: 7.2, to: 9.1, moves: [[7.2, PIGEON_OUT_L], [8.2, [0.15, 0.1, 0.5]], [9.1, PIGEON_REST_L]] },
      { limb: 'hR', from: 7.2, to: 9.1, moves: [[7.2, PIGEON_OUT_R], [8.2, [-0.2, 0.12, 0.46]], [9.1, PIGEON_REST_R]] },
      { limb: 'hL', from: 9.1, to: 9.4, at: PIGEON_REST_L },
      { limb: 'hR', from: 9.1, to: 9.4, at: PIGEON_REST_R },
    ],
  },
  {
    // sink to the bottom, palms together, elbows inside the knees: press them out twice, chest lifting, then stand up
    id: 'deep-squat-pry',
    name: 'Deep squat, elbows easing the knees out',
    view: 24,
    tilt: 8,
    loop: 'cycle',
    speed: 0.8,
    still: 3,
    keys: [
      key(0, PRY_STAND, { hold: 0.2 }),
      key(0.95, PRY_DOWN),
      key(1.9, PRY_IN, { hold: 0.2 }),
      key(3.2, PRY_OUT, { hold: 0.9 }),
      key(5.0, PRY_IN, { hold: 0.1 }),
      key(6.3, PRY_OUT, { hold: 0.9 }),
      key(8.1, PRY_IN),
      key(9.0, PRY_DOWN),
      key(9.8, PRY_STAND),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 9.8, at: [0.19, 0.08, 0], flat: true, yaw: 24 },
      { limb: 'fR', from: 0, to: 9.8, at: [-0.19, 0.08, 0], flat: true, yaw: -24 },
    ],
  },
  {
    // right knee down, left foot in front, hands on the front thigh: the pelvis tucks under first, then the hips shift forward
    id: 'kneeling-hip-shift',
    name: 'Kneeling hip flexor stretch',
    view: 80,
    tilt: 6,
    loop: 'cycle',
    speed: 0.8,
    still: 2,
    props: [{ kind: 'mat', z: 0, w: 0.7, d: 1.5, h: 0.01 }],
    keys: [
      key(0, SHIFT_BACK, { hold: 0.5 }),
      key(1.5, SHIFT_TUCK, { hold: 0.3 }),
      key(3.3, SHIFT_FWD, { hold: 1.8 }),
      key(6.6, SHIFT_TUCK),
      key(7.5, SHIFT_BACK),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 7.5, at: [0.092, 0.08, 0.47], y: 'surface', flat: true },
      { limb: 'kR', from: 0, to: 7.5, at: [-0.092, 0, -0.094], y: 'surface' },
      { limb: 'fR', from: 0, to: 7.5, at: [-0.092, 0.072, -0.509] },
    ],
  },
  {
    // sitting tall, soles together, hands around the feet: the knees sink out and down a little lower with each breath
    id: 'butterfly-tall',
    name: 'Butterfly, sitting tall',
    view: 24,
    tilt: 10,
    loop: 'cycle',
    speed: 0.8,
    still: 2,
    props: [{ kind: 'mat', z: 0.15, w: 1.0, d: 1.0, h: 0.01 }],
    keys: [key(0, FLY_UP, { hold: 0.5 }), key(2.2, FLY_HALF, { hold: 0.4 }), key(4.2, FLY_DOWN, { hold: 1.4 }), key(7.2, FLY_UP)],
    contacts: [
      { limb: 'trunk', from: 0, to: 7.2, y: 'surface' },
      { limb: 'fL', from: 0, to: 7.2, at: [0.075, 0.095, 0.34] },
      { limb: 'fR', from: 0, to: 7.2, at: [-0.075, 0.095, 0.34] },
      { limb: 'hL', from: 0, to: 7.2, at: [0.1, 0.18, 0.39] },
      { limb: 'hR', from: 0, to: 7.2, at: [-0.1, 0.18, 0.39] },
    ],
  },
];
