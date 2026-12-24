/** Motions of single balance steps: headstand, handstand, presses, one-arm handstand, L-sit, V-sit. */
import { key, pose, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose, V3 } from '../types';
import {
  aimHand, anklePins, armTo, BA_FLOAT, BA_HS, BA_MID, BA_RISE, BA_SET, BA_TOP, ballPin, both, BW, BW_LIGHT, closePins, comOf, DOLPH, elbowPins,
  feetAt, fingersFwd, fit, fk, FLAT_SIT, flatHands, floorHand, FROG, FROG_LIFT, FS_UP, FS_WALK, FS_WALL, FS_WALL_Z, gripPins, handPins, handPinsOf,
  handSteps, handsX, HD_KNEES, HD_SET, HD_TUCK, HD_UP, HD_WALK, HEAD_Z, HELP_TIP, helperOn, HIGH_PLANK, HS_B, HS_K, HSPU_MID, HSPU_TOP, HX, KICK_A,
  KICK_B, KICK_C, KICK_CD, KICK_D, KICK_DE, KICK_E, KICK_FRONT, legsAt, levelFeet, lowerTo, mid2, OFFSET, offsetBody, offWall, onElbows, onFloor,
  onTwo, PALM, PAR, PAR_WRIST, peel, pike, PIKE_BODY, pikeDown, pikeFeetPins, PR_HS, PR_HS_SET, pressOn, pt, seatedOn, SHIFT_L, shouldersAt,
  splitLegs, STEEP, STEEP_LOW, STEEP_MID, steepFeet, STRADDLE_HS, supportOn, swing, tipOf, TP_FLOAT, TP_OPEN, TP_RISE, TP_TUCK, TRI_HAND, TUCK_BODY,
  tween, unwrap, V_PAR, V_SUPPORT, VS_BOX, VS_H, WALK_BODY, WALL_B, WALL_P,
} from './core.ts';
import {
  CROW, CROW_LIGHT, CROW_SQUAT,
} from './push.ts';

type J = Parameters<typeof comOf>[0];

/** the hands of the wall push-ups */
const WALL_HANDS = [floorHand(HSPU_TOP, 'L', 0.033), floorHand(HSPU_TOP, 'R', 0.033)];

/** a clip with the usual slow-motion settings of this family */
const clip = (id: string, name: string, view: number, keys: Key[], contacts: Contact[], o: Partial<Motion> = {}): Motion => ({
  id, name, view, tilt: 6, loop: 'cycle', speed: 0.6, still: 0, keys: unwrap(keys), contacts, ...o,
});
/** both palms flat at ±x, z = 0 (fingers toward the head, turned out a little) */
const handPinsAt = (x: number, from: number, to: number, turn = 12): Contact[] => [
  { limb: 'hL', from, to, at: [x, 0.03, 0], flat: true, turn },
  { limb: 'hR', from, to, at: [-x, 0.03, 0], flat: true, turn },
];
const up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]];
/** waypoints of one step from a to b in the time d: lifted in the middle, down again at the end */
const stepPath = (t: number, d: number, a: V3, b: V3, lift: number): [number, V3][] => {
  const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + lift, (a[2] + b[2]) / 2];
  return [[t, a], [t + d * 0.5, m], [t + d, b]];
};

// ---------------------------------------------------------------- forearm stand and headstand

/** kneeling on the forearms: elbows under the shoulders, knees and tucked toes on the floor */
const KNEEL: Pose = levelFeet(
  onElbows(pose(DOLPH, sym({ hp: swing(95, -3), kn: 95, an: 8 }), { rot: [0, 100, 0, 0], sp: [2, 0, 0], nk: [-16, 0, 0] }), ['rot.1', 'sh.0', 'hp.0', 'kn'], (j) => [
    mid2(j, 'sh', 2) + 0.03, mid2(j, 'kn', 1) - 0.055, ...feetAt(-0.8)(j),
  ]),
);
/** between the two: the knees off the floor, half straight */
const KNEES_UP: Pose = levelFeet(onElbows(pose(DOLPH, sym({ hp: swing(120, -3), kn: 62, an: 0 }), { rot: [0, 122, 0, 0] }), ['rot.1', 'sh.0', 'hp.0'], (j) => [mid2(j, 'sh', 2) + 0.07, ...feetAt(-0.8)(j)]));
/** the forearm pike with the feet at zL and zR: the trailing foot high on its toes, the leading one flatter with a soft knee */
const walkIn = (zL: number, zR: number): Pose => {
  const u = ((zL + zR) / 2 + 0.8) / 0.38;
  const base = pose(DOLPH, sym({ hp: swing(100 + 40 * u, -3), kn: 10 }));
  const sh = (j: J) => mid2(j, 'sh', 2) + 0.1 - 0.09 * u;
  if (zL === zR) return levelFeet(onElbows(base, ['rot.1', 'sh.0', 'hp.0'], (j) => [sh(j), ...feetAt(zL)(j)]));
  const [near, far] = zL > zR ? ['L', 'R'] : ['R', 'L'];
  return levelFeet(
    onElbows(pose(base, { [`kn${near}`]: 28, [`an${near}`]: 6, [`an${far}`]: -34 }), ['rot.1', 'sh.0', 'hpL.0', 'hpR.0', `kn${near}`], (j) => [
      j.ballL[1] - 0.022, j.ballR[1] - 0.022, sh(j), j.ballL[2] - zL, j.ballR[2] - zR,
    ]),
  );
};
const WALK_IN = (() => {
  // feet from 0.8 m behind the elbows to 0.42 m, one after the other, and back out
  const stops: [number, number][] = [[-0.8, -0.8], [-0.67, -0.8], [-0.67, -0.54], [-0.42, -0.54], [-0.42, -0.42]];
  const P = stops.map(([l, r]) => walkIn(l, r));
  const x = pt(DOLPH, 'ballL')[0];
  const toe = (s: 'L' | 'R', z: number): V3 => [s === 'L' ? x : -x, 0.022, z];
  const D = 0.5;
  const path: Record<'L' | 'R', [number, V3][]> = { L: [[0, toe('L', -0.8)]], R: [[0, toe('R', -0.8)]] };
  const keys: Key[] = [key(0, KNEEL, { hold: 0.5 }), key(0.95, KNEES_UP), key(1.45, P[0], { hold: 0.2 })];
  let t = 1.7;
  const go = (i: number, k: number) => {
    const s = stops[i][0] !== stops[k][0] ? 'L' : 'R';
    const c = s === 'L' ? 0 : 1;
    path[s].push(...stepPath(t, D * 0.8, toe(s, stops[i][c]), toe(s, stops[k][c]), 0.05));
    t += D;
    keys.push(key(t, P[k]));
  };
  for (let i = 0; i < 4; i++) go(i, i + 1);
  keys[keys.length - 1].hold = 0.9;
  t += 1.0;
  for (let i = 4; i > 0; i--) go(i, i - 1);
  keys.push(key(t + 0.65, KNEES_UP));
  const end = t + 1.15;
  keys.push(key(end, KNEEL));
  const feet = (['L', 'R'] as const).map((s): Contact => ({ limb: `f${s}`, from: 0, to: end, moves: [...path[s], [end, toe(s, -0.8)]], on: 'toes' }));
  return { keys, contacts: [...elbowPins(FS_WALK, 0, end), ...feet] };
})();

/** wall forearm stand: one heel, then both, a clear gap off the wall, the weight over the pressing forearms */
const heelOff = (l: number, r: number): Pose => {
  const near = Math.min(l, r);
  const p = onElbows(FS_WALL, ['rot.1', 'sh.0'], (j) => [Math.max(j.heelL[2], j.heelR[2]) + 0.03 - FS_WALL_Z + near, mid2(j, 'sh', 2) - 0.02]);
  if (l === r) return p;
  const s = l > r ? 'L' : 'R';
  return fit(pose(p, { [`hp${s}`]: swing(10, -3) }), [`hp${s}.0`], (j) => [j[`heel${s}`][2] + 0.03 - FS_WALL_Z + Math.max(l, r)]);
};
const FS_OFF_ONE = heelOff(0.17, 0);
const FS_OFF: Pose = heelOff(0.13, 0.13);
/** coming down: the left leg lowers first, the right heel leaves the wall behind it, the feet land close to the elbows */
const FS_DOWN_ONE: Pose = offWall(pose(FS_WALL, splitLegs(64, -4), { sp: [-4, 0, 0] }), 'R', FS_WALL_Z - 0.01);
const FS_DOWN_HOP: Pose = onElbows(pose(FS_UP, { hpL: swing(150, -3), knL: 90, anL: -30, hpR: swing(110, -3), knR: 20, anR: -30 }, { sp: [6, 0, 0] }), ['rot.1', 'sh.0'], (j) => [comOf(j)[2] - 0.07, mid2(j, 'sh', 2)]);

/** tripod on a cushion: the crown on a folded mat, the hands on the floor behind it */
const CUSHION = 0.06;
const HD_UP_BY = (p: Pose, vars: string[] = [], res: (j: J) => number[] = () => []): Pose =>
  fit({ ...p, pos: up(p.pos!, CUSHION) }, ['pos.1', 'pos.2', 'nk.0', 'sh.0', 'sh.1', 'el', 'wr.0', 'pr', ...vars], (j) => [
    j.headTop[1] - 0.004 - CUSHION, j.headTop[2] - HEAD_Z, j.wrL[0] - TRI_HAND[0], mid2(j, 'wr', 1) - TRI_HAND[1], mid2(j, 'wr', 2) - TRI_HAND[2], mid2(j, 'el', 2) - mid2(j, 'wr', 2), ...fingersFwd(j), ...res(j),
  ]);
const TC_WALK = levelFeet(HD_UP_BY(HD_WALK, ['hp.0', 'kn'], feetAt(pt(HD_WALK, 'ballL')[2] + 0.03)));
/** the same tripod with the feet still further out at zL and zR, walked in one after the other */
const TC_NEAR = pt(TC_WALK, 'ballL')[2];
const tcFeet = (zL: number, zR: number): Pose => {
  const near = zL > zR ? 'L' : 'R';
  const base = pose(TC_WALK, sym({ hp: swing(125, -3), kn: 4 }), { rot: [0, TC_WALK.rot![1] - 14, 0, 0] });
  if (zL === zR) return levelFeet(HD_UP_BY(base, ['rot.1', 'hp.0'], feetAt(zL)));
  return levelFeet(
    HD_UP_BY(pose(base, { [`kn${near}`]: 24 }), ['rot.1', 'hpL.0', 'hpR.0', `kn${near}`], (j) => [j.ballL[1] - 0.022, j.ballR[1] - 0.022, j.ballL[2] - zL, j.ballR[2] - zR]),
  );
};
const TC_IN = (() => {
  const [far, mid] = [TC_NEAR - 0.34, TC_NEAR - 0.15];
  const x = pt(TC_WALK, 'ballL')[0];
  const toe = (s: 'L' | 'R', z: number): V3 => [s === 'L' ? x : -x, 0.022, z];
  const T = [0.5, 1.05, 1.6, 2.15];
  return {
    keys: [key(0, tcFeet(far, far), { hold: 0.5 }), key(T[1], tcFeet(mid, far)), key(T[2], tcFeet(mid, TC_NEAR)), key(T[3], TC_WALK, { hold: 0.4 })],
    contacts: [
      { limb: 'fL', from: 0, to: 2.8, moves: [[0, toe('L', far)], ...stepPath(T[0], 0.5, toe('L', far), toe('L', mid), 0.05), ...stepPath(T[2], 0.5, toe('L', mid), toe('L', TC_NEAR), 0.04)], on: 'toes' },
      { limb: 'fR', from: 0, to: 2.8, moves: [[0, toe('R', far)], ...stepPath(T[1], 0.5, toe('R', far), toe('R', TC_NEAR), 0.05)], on: 'toes' },
    ] as Contact[],
  };
})();
/** knees resting on the backs of the elbows, feet off the floor */
const TC_KNEES: Pose = HD_UP_BY(pose(HD_TUCK, sym({ hp: swing(125, 20), kn: 128 })), ['hp.0', 'hp.1'], (j) => [j.knL[1] - j.elL[1] - 0.085, j.knL[0] - j.elL[0]]);
const TC_TUCK = HD_UP_BY(HD_TUCK);
const TC_BENT = HD_UP_BY(HD_KNEES);
const TC_UP = HD_UP_BY(HD_UP);
const TC_SET = HD_UP_BY(HD_SET);

const HEADS: Motion[] = [
  clip('forearm-pike-walk-in', 'Forearm pike walk-in', 80, WALK_IN.keys, WALK_IN.contacts, { speed: 0.7, still: 6 }),
  clip(
    'tripod-headstand-cushion', 'Tripod headstand on a cushion', 62,
    [
      ...TC_IN.keys, key(3.6, TC_KNEES, { hold: 0.9 }), key(5.4, TC_TUCK), key(6.4, TC_BENT), key(7.4, TC_UP, { hold: 0.4 }), key(8.5, TC_SET, { hold: 0.6 }),
      key(9.8, TC_UP), key(10.7, TC_BENT), key(11.6, TC_TUCK), key(12.5, TC_KNEES, { hold: 0.2 }), key(13.8, TC_WALK, { hold: 0.4 }),
    ],
    [
      { limb: 'head', from: 0, to: 14.2, at: [0, 0, HEAD_Z], y: 'surface' },
      ...handPinsOf(TC_WALK, 0, 14.2, ['L', 'R'], 0),
      ...TC_IN.contacts,
      ballPin(TC_WALK, 'L', 13.6, 14.2), ballPin(TC_WALK, 'R', 13.6, 14.2),
    ],
    { loop: 'fade', speed: 0.8, still: 4, props: [{ kind: 'mat', z: HEAD_Z + 0.06, w: 0.3, d: 0.3, h: CUSHION }] },
  ),
  clip(
    'forearm-stand-wall-float', 'Forearm stand, floating off the wall', 90,
    [
      key(0, FS_WALL, { hold: 0.5 }), key(1.2, FS_OFF_ONE, { hold: 0.4 }), key(2.4, FS_OFF, { hold: 1.4 }), key(4.6, FS_WALL, { hold: 0.3 }),
      key(5.9, FS_DOWN_ONE), key(6.9, FS_DOWN_HOP), key(7.9, FS_WALK, { hold: 0.6 }),
    ],
    [...elbowPins(FS_WALK, 0, 8.5), ballPin(FS_WALK, 'L', 7.7, 8.5), ballPin(FS_WALK, 'R', 7.7, 8.5)],
    { loop: 'fade', props: [{ kind: 'wall', z: FS_WALL_Z }], still: 2 },
  ),
];

// ---------------------------------------------------------------- back to the wall

/** short high-hip pike facing the wall: shoulders over the hands, on the balls of the feet, one leg may lift */
const SHORT_Z = -0.5;
const shortOn = (p: Pose, vars: string[], res: (j: J) => number[], sz = 0): Pose => onFloor(p, ['rot.1', 'sh.0', 'sh.1', ...vars], both(shouldersAt(sz), handsX, res));
const SHORT: Pose = levelFeet(shortOn(pose(HS_K, sym({ sh: [146, 60, -60], hp: swing(125, -3), an: -14, to: 30 }), { rot: [0, 158, 0, 0] }), ['hp.0'], feetAt(SHORT_Z)));
/** the right leg lifts high, the left ball stays on the floor */
const legUp = (flex: number, knee: number, sz = 0): Pose =>
  pose(levelFeet(shortOn(pose(SHORT, { hpR: swing(flex, -3), knR: 0, anR: -38, knL: knee }), ['hpL.0'], (j) => [j.ballL[1] - 0.022, j.ballL[2] - SHORT_Z], sz)), { toR: 0 });
const LEG_UP = legUp(42, 0);
const LEG_DIP = legUp(56, 30, -0.02);
/** push off: the left foot leaves the floor while the right leg swings up over the hips */
const KICK_OFF: Pose = shortOn(pose(SHORT, { hpL: swing(118, -3), knL: 8, anL: -30, toL: 20, hpR: swing(24, -3), knR: 0, anR: -40, toR: 0 }, { rot: [0, 164, 0, 0] }), ['hpL.0'], (j) => [j.ballL[1] - 0.1, j.ballL[2] - SHORT_Z - 0.02]);
const KICK_HALF: Pose = offWall(shortOn(pose(KICK_OFF, splitLegs(84, 8), { rot: [0, 172, 0, 0] }), [], (j) => [mid2(j, 'sh', 2)].slice(1)), 'R', WALL_B - 0.05);

/** the right heel arriving at the wall, the left leg following */
const KICK_LAND: Pose = onFloor(pose(HS_B, splitLegs(46, 16), { sp: [3, 0, 0] }), ['rot.1', 'hpR.0'], (j) => [j.heelR[2] + 0.02 - WALL_B, comOf(j)[2]]);

/** heels resting on the wall with the shoulders let down, before the line is pushed tall */
const BW_REST: Pose = onFloor(pose(BW, sym({ sc: [8, 0] }), { sp: [-2, 0, 0], ch: [-3, 0, 0] }), ['rot.1'], (j) => [Math.max(j.heelL[2], j.heelR[2]) + 0.006 - WALL_B]);

/** the way up from the pike, up to the right heel on the wall; what follows starts at 3.3 s */
const KICK_UP: Key[] = [key(0, SHORT, { hold: 0.4 }), key(1.1, LEG_UP, { hold: 0.2 }), key(1.75, LEG_DIP), key(2.1, KICK_OFF), key(2.4, KICK_HALF), key(2.75, KICK_LAND)];

const WALLS: Motion[] = [
  clip(
    'wall-kickup-from-pike', 'Kick-up to the wall from a pike', 88,
    [
      key(0, SHORT, { hold: 0.4 }), key(1.1, LEG_UP, { hold: 0.2 }), key(1.75, LEG_DIP), key(2.1, KICK_OFF), key(2.4, KICK_HALF), key(2.75, KICK_LAND), key(3.3, BW, { hold: 1.2 }),
      key(5.2, KICK_LAND), key(5.65, KICK_HALF), key(6.1, KICK_OFF), key(6.6, LEG_UP), key(7.5, SHORT),
    ],
    [
      ...handPins(0, 7.5, floorHand(BW, 'L'), floorHand(BW, 'R')),
      ballPin(SHORT, 'L', 0, 1.88), ballPin(SHORT, 'L', 6.5, 7.5), ballPin(SHORT, 'R', 0, 0.45), ballPin(SHORT, 'R', 7.4, 7.5),
    ],
    { props: [{ kind: 'wall', z: WALL_B }], still: 1 },
  ),
  clip(
    'back-to-wall-handstand', 'Back-to-wall handstand hold', 94,
    [
      ...KICK_UP, key(3.3, BW_REST, { hold: 0.4 }), key(4.6, BW_LIGHT, { hold: 2.4 }),
      key(7.7, KICK_LAND), key(8.15, KICK_HALF), key(8.6, KICK_OFF), key(9.1, LEG_UP), key(10.0, SHORT),
    ],
    [
      ...handPins(0, 10, floorHand(BW, 'L'), floorHand(BW, 'R')),
      ballPin(SHORT, 'L', 0, 1.88), ballPin(SHORT, 'L', 9.0, 10), ballPin(SHORT, 'R', 0, 0.45), ballPin(SHORT, 'R', 9.9, 10),
    ],
    { props: [{ kind: 'wall', z: WALL_B }], speed: 0.7, still: 7 },
  ),
];

// ---------------------------------------------------------------- pike and wall push-ups

/** feet on a high box: the legs nearly level, the trunk upright over the hands */
const HI = 0.75;
const HI_Z = -0.76;
const HI_PIKE: Pose = pike(pose(PIKE_BODY, sym({ sh: [150, 107, -60], hp: swing(84, -3), an: -30, to: 20 }), { rot: [0, 172, 0, 0] }), HI_Z, HI);
const HI_HANDS = [pt(HI_PIKE, 'wrL'), pt(HI_PIKE, 'wrR')];
const HI_MID = pikeDown(HI_PIKE, HI_HANDS, 0.18, 0.06, -6, HI_Z, HI);
const HI_LOW = pikeDown(HI_PIKE, HI_HANDS, 0.03, 0.18, 6, HI_Z, HI);

/** wall negative onto a folded mat: the head rests on it, then the legs come down one after the other */
const FOLD = 0.06;
const FOLD_Z = 0.19;
const heelWall = (j: J) => j.heelR[2] + 0.006 - WALL_P;
const WN_LOW: Pose = lowerTo(pose(HSPU_TOP, { sp: [4, 0, 0], nk: [5, 0, 0] }), WALL_HANDS, FOLD + 0.008, FOLD_Z, [], (j) => [Math.max(j.heelL[2], j.heelR[2]) + 0.006 - WALL_P]);
const WN_SPLIT: Pose = lowerTo(pose(WN_LOW, splitLegs(78, 2), { sp: [5, 0, 0] }), WALL_HANDS, FOLD + 0.008, FOLD_Z, [], (j) => [heelWall(j)]);
const WN_FEET_Z = -0.6;
const WN_TOE: Pose = lowerTo(pose(WN_SPLIT, { hpL: swing(128, -3), anL: 0, toL: 30, hpR: swing(52, -3), rot: [0, 160, 0, 0], sp: [6, 0, 0] }), WALL_HANDS, FOLD + 0.008, FOLD_Z, ['hpL.0'], (j) => [j.ballL[1] - 0.022, j.ballL[2] - WN_FEET_Z]);
const WN_DOWN: Pose = levelFeet(lowerTo(pose(WN_TOE, sym({ hp: swing(128, -3), an: 0, to: 30 })), WALL_HANDS, FOLD + 0.008, FOLD_Z, ['hp.0'], feetAt(WN_FEET_Z)));

/** the right heel arriving at the wall of the push-ups, a little further from the hands */
const LAND_P: Pose = onFloor(pose(HS_B, splitLegs(46, 16), { sp: [3, 0, 0] }), ['rot.1', 'hpR.0'], (j) => [j.heelR[2] + 0.07 - WALL_P, comOf(j)[2]]);

const PUSHES: Motion[] = [
  clip(
    'steep-pike-pushup', 'Steep pike push-up on a high box', 82,
    [key(0, HI_PIKE, { hold: 0.4 }), key(1.1, HI_MID), key(1.9, HI_LOW, { hold: 0.2 }), key(2.8, HI_MID), key(3.6, HI_PIKE)],
    [...handPinsOf(HI_PIKE, 0, 3.6, ['L', 'R'], 4), ...pikeFeetPins(HI_PIKE, 0, 3.6, HI)],
    { props: [{ kind: 'box', z: HI_Z - 0.06, h: HI, w: 0.55, d: 0.42 }] },
  ),
  clip(
    'wall-hspu-negative-mat', 'Wall handstand push-up negative to a mat', 86,
    [
      ...KICK_UP.slice(0, -1), key(2.75, LAND_P), key(3.3, HSPU_TOP, { hold: 0.5 }), key(5.7, HSPU_MID), key(7.3, WN_LOW, { hold: 0.9 }), key(9.0, WN_SPLIT), key(9.8, WN_TOE), key(10.5, WN_DOWN, { hold: 0.5 }),
    ],
    [
      ...handPins(0, 11, floorHand(HSPU_TOP, 'L'), floorHand(HSPU_TOP, 'R')), ballPin(SHORT, 'L', 0, 1.88), ballPin(SHORT, 'R', 0, 0.45),
      ballPin(WN_DOWN, 'L', 9.8, 11), ballPin(WN_DOWN, 'R', 10.5, 11),
    ],
    { loop: 'fade', speed: 0.7, props: [{ kind: 'wall', z: WALL_P }, { kind: 'mat', z: FOLD_Z + 0.04, w: 0.27, d: 0.32, h: FOLD }], still: 8 },
  ),
];

// ---------------------------------------------------------------- raised forearm stand to handstand

/** the elbows on a folded mat, the hands on the floor in front of it: the push starts higher */
const RISE_H = 0.12;
const raisedOn = (p: Pose): Pose =>
  fit(p, ['pos.1', 'pos.2', 'el', 'sh.0', 'sh.1', 'sh.2', 'rot.1'], (j) => [
    mid2(j, 'el', 1) - 0.045 - RISE_H, mid2(j, 'el', 2), j.elL[0] - 0.15, mid2(j, 'wr', 1) - 0.035, j.wrL[0] - 0.15, comOf(j)[2] - 0.07, mid2(j, 'sh', 2),
  ]);
const RF_UP: Pose = raisedOn({ ...FS_UP, pos: up(FS_UP.pos!, RISE_H) });
const RF_KICK: Pose = raisedOn(pose(RF_UP, sym({ hp: swing(36, -3) }), { sp: [8, 0, 0] }));
const RF_HANDS = [pt(RF_UP, 'wrL'), pt(RF_UP, 'wrR')];
const overRaised = (j: J) => [comOf(j)[2] - RF_HANDS[0][2] - PALM];
const RF_LOW = lowerTo(pose(HS_K, sym({ el: 80 }), { sp: [2, 0, 0], nk: [-6, 0, 0] }), RF_HANDS, 0.18, 0.08, [], overRaised);
const RF_MID = lowerTo(pose(HS_K, sym({ el: 45 }), { sp: [3, 0, 0], nk: [-8, 0, 0] }), RF_HANDS, 0.235, 0.16, [], overRaised);
const RF_TOP = onTwo(pose(HS_K, sym({ el: 3 })), RF_HANDS[0], RF_HANDS[1], 0, PALM);
const RF_SET = onTwo(pose(HS_K, sym({ el: 3 }), { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), RF_HANDS[0], RF_HANDS[1], 0, 0.05);
const rfElbows = (from: number, to: number): Contact[] =>
  (['L', 'R'] as const).map((s) => ({ limb: `e${s}` as const, from, to, at: [pt(RF_UP, `el${s}`)[0], RISE_H + 0.04, 0] }));

// ---------------------------------------------------------------- elbow lever to handstand

// the left hand is turned out a quarter turn with its elbow in the belly, the right hand stands on the floor beside it;
// both stay down from the lever to the handstand
const LV_L: V3 = [0.15, 0.033, -0.03];
const LV_R: V3 = [-0.19, 0.033, 0.07];
/** the left elbow's place: the belly rests on it while the body tips about it */
const LV_ELBOW: V3 = [LV_L[0] - 0.01, 0.258, LV_L[2] + 0.12];
const lvHands = (from: number, to: number): Contact[] => [
  { limb: 'hL', from, to, at: [LV_L[0], 0.03, LV_L[2]], flat: true, yaw: 80 },
  { limb: 'hR', from, to, at: [LV_R[0], 0.03, LV_R[2]], flat: true, yaw: -15 },
];
const leverArm = (p: Pose): Pose => armTo(pose(p, { hdR: 0, prR: 60 }), 'R', LV_R, [-0.6, 0.6, -0.5]);
/** the lever with the trunk at `salto` and the hips flexed by `flex` (+ = legs lower) */
const lever = (salto: number, flex: number, arch = 2, more: Pose = {}): Pose =>
  leverArm(
    fit(
      pose(HS_K, sym({ hp: swing(flex, -3), kn: 0, an: -40, to: 0 }), { shL: [21, -53.3, -36], elL: 70, prL: 0, hdL: 0, scL: [-6, 25], scR: [0, 8], wrL: [0, 0], wrR: [0, 0], pos: [0.13, 0.34, -0.1], rot: [0, salto, 0, 0], sp: [arch, 0, 0], ch: [2, 0, 0], nk: [-24, 0, 0] }, more),
      ['pos.0', 'pos.1', 'pos.2', 'shL.2', 'elL'],
      (j) => [0, 1, 2].flatMap((i) => [j.elL[i] - LV_ELBOW[i], j.wrL[i] - LV_L[i]]),
    ),
  );
const LV: Pose = lever(92, 0);
const LV_DOWN: Pose = lever(88, 5.5);
const LV_UP: Pose = lever(100, -11, -3);
/** the two ends of the swing: the straight legs a clear arc below and above the level line, the belly on the elbow */
const LV_LOW: Pose = lever(87, 8);
const LV_HIGH: Pose = lever(101, -14, -5);
/** feet still on the floor behind, before the lever */
const LV_SET: Pose = (() => {
  let salto = 82;
  for (let k = 0; k < 20; k++) salto -= (fk(lever(salto, 0, 2, sym({ an: -20, to: 70 }))).ballL[1] - 0.022) * 50;
  return lever(salto, 0, 2, sym({ an: -20, to: 95 }));
})();
/** on the way up over bent arms: the trunk at `salto`, shoulders `y` high, the weight over the hands */
const lvPress = (salto: number, y: number, x: number, flex: number, z: number): Pose => {
  let p: Pose = pose(HS_K, sym({ hp: swing(flex, -3), hd: 0 }), { pos: [x, 0.8, 0], rot: [0, salto, 0, 0], sp: [2, 0, 0], nk: [-20 + (salto - 100) * 0.08, 0, 0] });
  for (let k = 0; k < 3; k++) {
    p = fit(p, ['pos.1', 'pos.2'], (j) => [mid2(j, 'sh', 1) - y, comOf(j)[2] - z]);
    p = armTo(armTo(p, 'L', LV_L, [0.1, 0.4, -1]), 'R', LV_R, [-0.5, 0.5, -1]);
  }
  return p;
};
const LV_P1 = lvPress(118, 0.315, 0.11, -8, -0.02);
const LV_P2 = lvPress(138, 0.36, 0.07, -5, 0.02);
const LV_P3 = lvPress(160, 0.46, 0.02, -2, 0.05);
const LV_BODY: Pose = pose(HS_K, sym({ el: 3 }), { shL: [146, 107, -90] });
const LV_HS = onTwo(LV_BODY, LV_L, LV_R, -0.02, 0.035);
const LV_HS_SET = onTwo(pose(LV_BODY, { sp: [4.5, 0, 0], ch: [0.5, 0, 0] }), LV_L, LV_R, -0.02, 0.045);

/** a pose of the kick-up set on the lever's hands: the arms of that handstand, the shoulders where the kick-up has them */
const onLvHands = (p: Pose): Pose => {
  const arms: Pose = Object.fromEntries((['sc', 'sh', 'el', 'pr', 'wr', 'hd'] as const).flatMap((c) => (['L', 'R'] as const).map((s) => [c + s, LV_HS[`${c}${s}`]])));
  const z = mid2(fk(p), 'sh', 2) + 0.02;
  return fit(pose(p, arms, { pos: [LV_HS.pos![0], p.pos![1], p.pos![2] + 0.02], rot: [0, p.rot![1], LV_HS.rot![2], 0] }), ['pos.0', 'pos.1', 'pos.2', 'rot.2', 'shL.0', 'shL.1', 'shR.0', 'shR.1'], (j) => [
    ...[0, 1, 2].flatMap((i) => [j.wrL[i] - LV_L[i], j.wrR[i] - LV_R[i]]), mid2(j, 'sh', 0) + 0.02, mid2(j, 'sh', 2) - z,
  ]);
};
const LK_SHORT = levelFeet(onLvHands(SHORT));

const LEVERS: Motion[] = [
  clip(
    'raised-forearm-to-handstand', 'Raised forearm stand push to handstand', 90,
    [
      key(0, RF_UP, { hold: 0.8 }), key(1.6, RF_KICK), key(2.05, RF_UP), key(2.35, RF_LOW), key(2.75, RF_MID), key(3.3, RF_TOP, { hold: 0.8 }), key(4.8, RF_SET, { hold: 0.4 }), key(5.8, RF_TOP, { hold: 0.2 }),
      key(7.0, RF_MID), key(7.8, RF_LOW), key(8.4, RF_UP),
    ],
    [...handPinsOf(RF_UP, 0, 8.4, ['L', 'R'], 2), ...rfElbows(0, 2.15), ...rfElbows(8.25, 8.4)],
    { props: [{ kind: 'mat', z: -0.03, w: 0.5, d: 0.2, h: RISE_H }], still: 1 },
  ),
  clip(
    'elbow-lever-swings', 'Elbow lever swings', 86,
    [
      key(0, LV_SET, { hold: 0.5 }), key(1.2, LV, { hold: 0.4 }), key(2.2, LV_LOW), key(2.95, LV_HIGH), key(3.7, LV_LOW), key(4.45, LV_HIGH), key(5.2, LV_LOW), key(5.9, LV, { hold: 0.2 }), key(7.0, LV_SET),
    ],
    [...lvHands(0, 7), ...(['L', 'R'] as const).flatMap((s) => [ballPin(LV_SET, s, 0, 0.55), ballPin(LV_SET, s, 6.95, 7)])],
    { still: 3 },
  ),
  clip(
    'elbow-lever-punch', 'Elbow lever punch and return', 86,
    [key(0, LV, { hold: 0.5 }), key(1.1, LV_DOWN), key(1.55, LV_UP), key(1.85, LV_P1), key(2.25, LV_P2, { hold: 0.15 }), key(3.1, LV_P1), key(3.8, LV_UP), key(4.5, LV)],
    lvHands(0, 4.5),
    { still: 4 },
  ),
  clip(
    'handstand-to-elbow-lever', 'Handstand to elbow lever negative', 86,
    [
      key(0, LK_SHORT, { hold: 0.4 }), key(1.1, onLvHands(LEG_UP), { hold: 0.1 }), key(1.6, onLvHands(LEG_DIP)), key(1.95, onLvHands(KICK_OFF)), key(2.3, onLvHands(KICK_HALF)), key(2.7, onLvHands(KICK_LAND)),
      key(3.3, LV_HS, { hold: 0.7 }), key(4.9, LV_P3), key(5.9, LV_P2), key(6.9, LV_P1), key(7.7, LV_UP), key(8.4, LV, { hold: 1.4 }),
    ],
    [...lvHands(0, 9.8), ballPin(LK_SHORT, 'L', 0, 1.72), ballPin(LK_SHORT, 'R', 0, 0.45)],
    { loop: 'fade', still: 8 },
  ),
  clip(
    'elbow-lever-to-handstand', 'Elbow lever to handstand', 86,
    [
      key(0, LV_SET, { hold: 0.4 }), key(1.1, LV, { hold: 0.3 }), key(1.9, LV_DOWN), key(2.35, LV_UP), key(2.65, LV_P1), key(2.95, LV_P2), key(3.3, LV_P3), key(3.85, LV_HS, { hold: 0.5 }), key(5.0, LV_HS_SET, { hold: 0.5 }), key(6.2, LV_HS, { hold: 0.4 }),
    ],
    [...lvHands(0, 6.6), ballPin(LV_SET, 'L', 0, 0.45), ballPin(LV_SET, 'R', 0, 0.45)],
    { loop: 'fade', still: 5 },
  ),
];

// ---------------------------------------------------------------- toward walking on the hands

type Hand = 'L' | 'R';
/** a hand on the floor at z (lifted by `lift`), shoulder-width */
const hand = (s: Hand, z: number, lift = 0): V3 => [s === 'L' ? HX : -HX, 0.033 + lift, z];
/**
 * wheelbarrow skip: straight arms onto the hands at l and r, the shoulders at z = sz, the right leg held up behind;
 * the left ball at [y, z] on or above the floor, the trunk tipped to fit it (or held at `salto`)
 */
const barrow = (l: V3, r: V3, sz: number, foot: [number, number], o: { salto?: number; knee?: number; lifted?: number } = {}): Pose => {
  const { salto, knee = 10, lifted = -14 } = o;
  // the shoulder height that leaves the lower hand's arm just short of straight
  const reach = 0.541;
  const sy = Math.min(...[l, r].filter((h) => h[1] < 0.04).map((h) => h[1] + Math.sqrt(reach ** 2 - (h[2] - sz) ** 2)));
  let p = fit(
    pose(HS_K, sym({ sh: [118, 26, -60], sc: [8, 6] }), { hpR: swing(lifted, -3), knR: 4, anR: -36, hpL: swing(40, -3), knL: knee, anL: -16, toL: 30, pos: [0, 0.75, sz - 0.4], rot: [0, salto ?? 100, 0, 0], sp: [3, 0, 0], nk: [-14, 0, 0] }),
    ['pos.1', 'pos.2', 'hpL.0', salto === undefined ? 'rot.1' : 'knL'],
    (j) => [mid2(j, 'sh', 1) - sy, mid2(j, 'sh', 2) - sz, j.ballL[1] - foot[0] - 0.022, j.ballL[2] - foot[1]],
  );
  p = armTo(armTo(p, 'L', l, [0.6, 0.2, -1]), 'R', r, [-0.6, 0.2, -1]);
  return foot[0] ? pose(p, { anL: -36, toL: 0 }) : pose(levelFeet(p), { toR: 0 });
};
const SKIP = (() => {
  const PLANK_FEET = -1.25;
  const keys: Key[] = [];
  const pins: Contact[] = [];
  const both0 = barrow(hand('L', 0), hand('R', 0), 0, [0, PLANK_FEET], { lifted: 0, knee: 0 });
  const start = levelFeet(pose(both0, { hpR: both0.hpL, knR: both0.knL, anR: both0.anL }));
  keys.push(key(0, start, { hold: 0.4 }), key(1.1, barrow(hand('L', 0), hand('R', 0), 0.01, [0, PLANK_FEET], { knee: 4, lifted: -16 }), { hold: 0.15 }));
  pins.push(ballPin(start, 'R', 0, 0.45));
  const hop = [
    { feet: -0.98, salto: 108 },
    { feet: -0.62, salto: 120 },
    { feet: -0.3, salto: 132 },
  ];
  const STEP = 0.16;
  const since = { L: 0, R: 0, foot: 0 };
  let t = 1.6;
  let z = 0;
  let feet = PLANK_FEET;
  const floorPin = (s: Hand, from: number, to: number, at: number): Contact => ({ limb: `h${s}`, from, to, at: [s === 'L' ? HX : -HX, 0.03, at], flat: true, turn: 4 });
  const x = start.pos![0] + pt(start, 'ballL')[0];
  const footPin = (from: number, to: number): Contact => ({ limb: 'fL', from, to, at: [x, 0.022, feet], on: 'toes' });
  for (const h of hop) {
    const n = z + STEP;
    // load the left leg, push off, right hand then left hand skip ahead, the foot comes down closer
    keys.push(key(t, barrow(hand('L', z), hand('R', z), z + 0.02, [0, feet], { knee: 34, lifted: -6 })));
    const mid = (feet + h.feet) / 2;
    keys.push(key(t + 0.3, barrow(hand('L', z), hand('R', z + STEP / 2, 0.03), z + 0.07, [0.17, mid - 0.06], { salto: h.salto - 3, knee: 40, lifted: -20 })));
    keys.push(key(t + 0.56, barrow(hand('L', z + STEP / 2, 0.03), hand('R', n), z + 0.13, [0.17, mid + 0.06], { salto: h.salto, knee: 40, lifted: -20 })));
    keys.push(key(t + 0.84, barrow(hand('L', n), hand('R', n), n - 0.01, [0, h.feet], { knee: 24, lifted: -12 })));
    pins.push(floorPin('R', since.R, t + 0.16, z), floorPin('L', since.L, t + 0.42, z), footPin(since.foot, t + 0.12));
    since.R = t + 0.44;
    since.L = t + 0.7;
    since.foot = t + 0.84;
    z = n;
    feet = h.feet;
    t += 1.3;
  }
  keys.push(key(t, barrow(hand('L', z), hand('R', z), z, [0, feet], { knee: 8, lifted: -12 }), { hold: 0.4 }));
  pins.push(floorPin('R', since.R, t + 0.4, z), floorPin('L', since.L, t + 0.4, z), footPin(since.foot, t + 0.4));
  return { keys, pins };
})();

/** kick up, four small steps under the drifting weight, stop, and step back down one leg at a time */
const FIRST = (() => {
  const Z = 0.24;
  const at = (p: Pose): Pose => ({ ...p, pos: [p.pos![0], p.pos![1], p.pos![2] + Z] });
  const run = handSteps(WALK_BODY, 4.2, hand('L', 0), hand('R', 0), [{ s: 'R', to: hand('R', 0.08) }, { s: 'L', to: hand('L', 0.16) }, { s: 'R', to: hand('R', Z) }, { s: 'L', to: hand('L', Z) }], { dt: 0.6, ahead: 0.07 });
  const t = run.end.t;
  const down = t + 1.4;
  const end = down + 3.45;
  for (const c of run.contacts) if (c.from === 0) c.from = 1.6;
  const ballR = pt(KICK_A, 'ballR');
  const foot = (z: number): V3 => [KICK_FRONT[0], KICK_FRONT[1], KICK_FRONT[2] + z];
  const keys = [
    key(0, KICK_A, { hold: 0.4 }), key(1.0, KICK_B), key(1.6, KICK_C), key(1.825, KICK_CD), key(2.05, KICK_D), key(2.275, KICK_DE), key(2.5, KICK_E), key(3.05, HS_K, { hold: 0.35 }), key(3.8, onTwo(WALK_BODY, hand('L', 0), hand('R', 0), 0, 0.065)),
    ...run.keys,
    key(t + 0.7, at(HS_K), { hold: 0.7 }),
    key(down + 0.75, at(KICK_E)), key(down + 1.02, at(KICK_DE)), key(down + 1.3, at(KICK_D)), key(down + 1.58, at(KICK_CD)), key(down + 1.85, at(KICK_C)), key(down + 2.55, at(KICK_B)), key(end, at(KICK_A), { hold: 0.4 }),
  ];
  const contacts: Contact[] = [
    { limb: 'fL', from: 0, to: 1.68, at: foot(0), flat: true },
    { limb: 'fR', from: 0, to: 0.5, at: [ballR[0], 0.022, ballR[2]], on: 'toes' },
    ...run.contacts,
    ...closePins(run.end, down + 1.85),
    { limb: 'fL', from: down + 1.67, to: end + 0.4, at: foot(Z), flat: true },
    { limb: 'fR', from: end - 0.25, to: end + 0.4, at: [ballR[0], 0.022, ballR[2] + Z], on: 'toes' },
  ];
  return { keys, contacts };
})();

/** frog stand rocked d degrees about the wrists; the fingers claw the floor to stop it */
const crowRock = (d: number, hd: number): Pose => {
  const [c, n] = [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)];
  const [x, y, z] = CROW.pos!;
  return pose(CROW, sym({ hd }), { pos: [x, y * c - z * n, y * n + z * c], rot: [0, CROW.rot![1] + d, 0, 0], nk: [-40 + d, 0, 0] });
};
const CROW_0 = crowRock(0, 0);
const CROW_PRESS = crowRock(7, 0.24);
const CROW_BACK = crowRock(-3.5, 0);

/** frog stand on parallettes: fists round the bars, the feet still reach the floor to start */
const PB = 0.15;
const onBars = (p: Pose): Pose => ({ ...p, pos: up(p.pos!, PB), ...sym({ hd: 0.9 }) });
const toesDown: (j: J) => number[] = (j) => [mid2(j, 'ball', 1) - 0.022, mid2(j, 'ball', 2) + 0.42];
const PC_SQUAT: Pose = levelFeet(fit(onBars(CROW_SQUAT), ['hp.0', 'kn'], toesDown));
const PC_LIGHT: Pose = levelFeet(fit(onBars(CROW_LIGHT), ['hp.0', 'kn'], toesDown));
const PC_CROW: Pose = onBars(CROW);

/** wide straight-arm plank, the hands far outside the shoulders with the fingers straight ahead */
const WIDE = 0.42;
const widePlank = (sp: number, protract: number): Pose =>
  levelFeet(
    fit(pose(HIGH_PLANK, sym({ sh: [72, 30, 0], sc: [0, protract] }), { sp: [sp, 0, 0] }), ['pos.1', 'pos.2', 'rot.1', 'sh.0', 'sh.1'], (j) => [mid2(j, 'wr', 1) - 0.033, mid2(j, 'wr', 2), j.wrL[0] - WIDE, mid2(j, 'sh', 2), mid2(j, 'ball', 1) - 0.022]),
  );
const WP = widePlank(2, 6);
const WP_SET = widePlank(4.5, 12);
const WALKS: Motion[] = [
  clip('wheelbarrow-skip-walk', 'Wheelbarrow skip walk', 82, SKIP.keys, SKIP.pins, { loop: 'fade', speed: 0.55, still: 3 }),
  clip('handstand-first-steps', 'First steps on the hands', 88, FIRST.keys, FIRST.contacts, { loop: 'fade', speed: 0.7, still: 9 }),
  clip(
    'crow-finger-press', 'Frog stand with finger presses', 74,
    [key(0, CROW_0, { hold: 0.4 }), key(1.1, CROW_PRESS, { hold: 0.4 }), key(2.2, CROW_0, { hold: 0.1 }), key(3.0, CROW_BACK, { hold: 0.15 }), key(4.0, CROW_0)],
    handPinsAt(0.2, 0, 4.0),
    { frame: { min: [-0.36, 0, -0.44], max: [0.36, 0.72, 0.42] } },
  ),
  clip(
    'crow-parallettes', 'Frog stand on parallettes', 66,
    [key(0, PC_SQUAT, { hold: 0.4 }), key(1.3, PC_LIGHT), key(2.2, PC_CROW, { hold: 2.6 }), key(5.7, PC_LIGHT), key(6.6, PC_SQUAT)],
    [
      { limb: 'hL', from: 0, to: 6.6, at: [0.2, PB + 0.03, 0] }, { limb: 'hR', from: 0, to: 6.6, at: [-0.2, PB + 0.03, 0] },
      ...(['L', 'R'] as const).flatMap((s) => [ballPin(PC_SQUAT, s, 0, 1.3), ballPin(PC_SQUAT, s, 5.7, 6.6)]),
    ],
    { props: [{ kind: 'parallettes', gap: 0.4 }], still: 2, tilt: 8 },
  ),
  clip(
    'wide-plank-wrists-forward', 'Wide plank, wrists forward', 32,
    [key(0, WP, { hold: 1.2 }), key(2.1, WP_SET, { hold: 1.0 }), key(4.0, WP)],
    [...handPinsOf(WP, 0, 4, ['L', 'R'], 0), ballPin(WP, 'L', 0, 4), ballPin(WP, 'R', 0, 4)],
    { tilt: 14 },
  ),
];

// ---------------------------------------------------------------- crouch entries: over a wall, out of a squat, a tuck jump, a box

const CR_Z = -0.3;
/** crouched on the balls of the feet (on something `h` high), knees `open`, palms flat, shoulders `sz` past the hands */
const crouch = (sz: number, o: { h?: number; z?: number; open?: number; knee?: number; legs?: Pose } = {}): Pose => {
  const { h = 0, z = CR_Z, open = 6, knee = 132, legs = {} } = o;
  return levelFeet(
    onFloor(pose(TUCK_BODY, sym({ sc: [16, 4], hp: swing(146, open), kn: knee }), legs), ['rot.1', 'hp.0', 'sh.0', 'sh.1'], both((j) => [mid2(j, 'ball', 1) - 0.022 - h, mid2(j, 'ball', 2) - z], shouldersAt(sz), handsX)),
  );
};
const crouchFeet = (p: Pose, from: number, to: number, h = 0): Contact[] =>
  (['L', 'R'] as const).map((s) => ({ limb: `f${s}` as const, from, to, at: up(ballPin(p, s, 0, 1).at!, h), on: 'toes' as const }));
const CR_SQUAT = crouch(0.06);
const CR_LEAN = crouch(0.14);

/** the wall behind the back: far enough away for the head in the frog stand, near enough to catch an overshoot */
const CATCH_Z = 0.7;
const CAUGHT: Pose = onFloor(pose(HS_B, sym({ hp: swing(-12, -3), kn: 6, an: -20 }), { sp: [-3, 0, 0], ch: [-2, 0, 0], nk: [-18, 0, 0] }), ['rot.1', 'sh.0', 'sh.1'], both(shouldersAt(0.07), handsX, (j) => [mid2(j, 'heel', 2) + 0.004 - CATCH_Z]));
const TIPPING: Pose = onFloor(pose(HS_B, sym({ hp: swing(8, -3), kn: 26, an: -34 }), { sp: [1, 0, 0], nk: [-16, 0, 0] }), ['rot.1', 'sh.0', 'sh.1'], both(shouldersAt(0.03), handsX, (j) => [comOf(j)[2] - 0.13]));

/** a deep loose squat on the balls of the feet, the arms hanging between the knees */
const LOOSE = (lean: number, arms: Pose): Pose =>
  levelFeet(
    fit(
      pose(CR_SQUAT, sym({ sc: [0, 4], hd: 0.25, wr: [20, 0], pr: 88 }), arms, { rot: [0, lean, 0, 0], sp: [16, 0, 0], ch: [8, 0, 0], nk: [-22, 0, 0], pos: [0, 0.36, -0.5] }),
      ['pos.1', 'pos.2', 'hp.0', 'kn', 'an'],
      (j) => [mid2(j, 'ball', 1) - 0.022, mid2(j, 'ball', 2) - CR_Z, mid2(j, 'heel', 1) - 0.09, comOf(j)[2] - CR_Z + 0.02, j.pelvis[1] - 0.37],
    ),
  );
const LOOSE_A = LOOSE(26, sym({ sh: [66, 14, 0], el: 40 }));
const LOOSE_B = LOOSE(33, sym({ sh: [54, 14, 0], el: 30 }));

/** the same crouch with the hands coming down fingers first pointing ahead */
const CR_LAND: Pose = crouch(0.05, { legs: sym({ sh: [80, 3, 0], pr: 88, wr: [80, 0], el: 6 }) });

/** tuck jump: a dip, a push off both feet with the hips already high, knees pulled in on the way up */
const TJ_DIP = crouch(0.04, { open: -3, knee: 138 });
const TJ_START = crouch(0.06, { open: -3 });
const TJ_PUSH = crouch(0.09, { open: -3, knee: 72, legs: sym({ an: -20, to: 60, hp: swing(120, -3) }) });
const TJ_FLY: Pose = pressOn(pose(tween(TP_FLOAT, TP_TUCK, 0.62), sym({ hp: swing(138, -3), kn: 128, an: -34 })), 0.12, []);
const TJ_CATCH: Pose = pressOn(pose(HS_B, sym({ el: 6, hp: swing(116, -3), kn: 142, an: -36 }), { sp: [10, 0, 0], ch: [3, 0, 0] }), 0.045, []);

/** feet on a low box, the hands on the floor in front of it */
const BOX_H = 0.22;
const BOX_FEET = -0.42;
const BX_ARMS = sym({ sh: [112, 16, -60] });
const BX_SQUAT = crouch(0.05, { h: BOX_H, z: BOX_FEET, open: -3, knee: 112, legs: BX_ARMS });
const BX_LEAN = crouch(0.15, { h: BOX_H, z: BOX_FEET, open: -3, knee: 114, legs: BX_ARMS });
const BX_FLOAT: Pose = pressOn(pose(tween(TP_FLOAT, TP_TUCK, 0.22), sym({ hp: swing(143, -3), kn: 146, an: -30 })), 0.24, []);

const CROUCHES: Motion[] = [
  clip(
    'crow-to-handstand-wall', 'Frog to handstand with a wall behind', 90,
    [key(0, CR_SQUAT, { hold: 0.4 }), key(1.2, CR_LEAN), key(2.2, FROG, { hold: 0.6 }), key(3.6, FROG_LIFT), key(4.6, TP_TUCK), key(5.4, TP_OPEN), key(6.0, TIPPING), key(6.7, CAUGHT, { hold: 1.8 })],
    [
      ...flatHands(CR_SQUAT, 0, 8.5), ...crouchFeet(CR_SQUAT, 0, 1.6),
      ...(['L', 'R'] as const).map((s): Contact => ({ limb: `f${s}`, from: 6.7, to: 8.5, at: [pt(CAUGHT, `heel${s}`)[0], pt(CAUGHT, `heel${s}`)[1], CATCH_Z - 0.004], on: 'heel' })),
    ],
    { loop: 'fade', props: [{ kind: 'wall', z: CATCH_Z }] },
  ),
  clip(
    'squat-flow-crow-to-handstand', 'Squat entry, frog to handstand', 88,
    [
      key(0, LOOSE_A, { hold: 0.2 }), key(0.8, LOOSE_B), key(1.5, LOOSE_A), key(2.2, CR_LAND), key(2.8, CR_LEAN), key(3.5, FROG), key(4.3, FROG_LIFT), key(5.1, TP_TUCK), key(6.0, TP_OPEN), key(6.9, PR_HS, { hold: 0.7 }), key(8.4, PR_HS_SET, { hold: 0.6 }), key(9.6, PR_HS, { hold: 0.2 }),
    ],
    [...flatHands(CR_SQUAT, 2.2, 9.8), ...crouchFeet(CR_SQUAT, 0, 3.0)],
    { loop: 'fade', still: 7 },
  ),
  clip(
    'tuck-jump-handstand', 'Tuck jump to handstand', 80,
    [
      key(0, TJ_START, { hold: 0.5 }), key(0.9, TJ_DIP), key(1.32, TJ_PUSH), key(1.76, TJ_FLY), key(2.3, TJ_CATCH, { hold: 0.2 }), key(3.0, TP_TUCK, { hold: 1.2 }), key(5.0, TP_RISE), key(5.8, TP_FLOAT), key(6.7, TJ_START),
    ],
    [...flatHands(TJ_START, 0, 6.7), ...crouchFeet(TJ_START, 0, 1.36), ...crouchFeet(TJ_START, 6.5, 6.7)],
    { still: 3 },
  ),
  clip(
    'tuck-press-box', 'Tuck press from a box', 74,
    [
      key(0, BX_SQUAT, { hold: 0.5 }), key(1.3, BX_LEAN, { hold: 0.2 }), key(2.4, BX_FLOAT, { hold: 0.4 }), key(3.7, TP_TUCK, { hold: 1.2 }), key(6.0, BX_FLOAT, { hold: 0.2 }), key(7.3, BX_LEAN), key(8.3, BX_SQUAT),
    ],
    [...flatHands(BX_SQUAT, 0, 8.3), ...crouchFeet(BX_SQUAT, 0, 1.75, BOX_H), ...crouchFeet(BX_SQUAT, 7.1, 8.3, BOX_H)],
    { props: [{ kind: 'box', z: BOX_FEET - 0.13, w: 0.55, d: 0.36, h: BOX_H }], still: 2 },
  ),
];

// ---------------------------------------------------------------- free negative and the way to one arm

/** a thin folded mat under the head; the bottom hold keeps the head just off it */
const PAD_H = 0.03;
const NEG_FREE: Motion = clip(
  'freestanding-hspu-negative', 'Free handstand negative with a bottom hold', 90,
  [
    key(0, BA_TOP, { hold: 0.8 }), key(3.2, BA_MID), key(4.8, BA_HS, { hold: 0.6 }), key(6.2, BA_SET, { hold: 0.6 }), key(7.5, BA_HS, { hold: 0.4 }), key(9.0, BA_RISE), key(10.0, BA_FLOAT), key(10.8, STEEP_LOW, { hold: 0.2 }), key(11.8, STEEP_MID), key(12.6, STEEP, { hold: 0.4 }),
  ],
  [...handPinsOf(STEEP, 0, 13, ['L', 'R']), ...steepFeet(10.8, 13)],
  { loop: 'fade', props: [{ kind: 'mat', z: 0.22, w: 0.4, d: 0.3, h: PAD_H }], still: 3 },
);

/** helper on one fingertip further out: the arm almost straight, the index finger pointing down, the others curled */
const ONE_DIR: V3 = [-0.42, -0.9, -0.05];
const oneFinger = (p: Pose): Pose => aimHand(pose(helperOn(p, 0.16, 0.525), { hdR: 0.9, ixR: 1 }), 'R', ONE_DIR);
const OF_ON = oneFinger(offsetBody(0.9, 0.032, 53));
const OF_SET = oneFinger(offsetBody(0.93, 0.026, 54));
const OF_TIP = tipOf(OF_ON, 'R');
/** the finger a hand's width off the floor, the body still over the working hand */
const OF_TAP: Pose = aimHand(armTo(pose(offsetBody(0.97, 0.03, 53), { shR: OF_ON.shR, elR: OF_ON.elR, prR: 80, wrR: OF_ON.wrR, hdR: 0.9, ixR: 1 }), 'R', up(pt(OF_ON, 'wrR'), 0.09), [0, 1, -0.3]), 'R', ONE_DIR);
/** close-up of both hands, the arms and the shoulders above them */
const HANDS_ONLY: Motion['frame'] = { min: [-0.62, 0, -0.15], max: [0.34, 0.86, 0.2] };
/** halfway out, the fingers just leaving the floor */
const OF_MOVE: Pose = aimHand(armTo(pose(offsetBody(0.94, 0.03, 53), { shR: OFFSET.shR, elR: OFFSET.elR, prR: 80, wrR: OFFSET.wrR, hdR: 0.7, ixR: 0.6 }), 'R', [(pt(OFFSET, 'wrR')[0] + pt(OF_ON, 'wrR')[0]) / 2, 0.19, pt(OFFSET, 'wrR')[2]], [0, 1, -0.3]), 'R', [-0.6, -0.8, -0.05]);
const OFFSET_HOLD = helperOn(offsetBody(0.76, 0.028, 54));
const workHand = (p: Pose, from: number, to: number): Contact => ({ limb: 'hL', from, to, at: floorHand(p, 'L'), flat: true, turn: 4 });
const HELPER_UP: Pose = peel(offsetBody(0.75, 0.033, 50), 'R', pt(STRADDLE_HS, 'wrR'), 0.09, -0.02);
/** the helper hand on its way from the flat palm to its fingertips further out */
const HELPER_MOVE: Pose = aimHand(armTo(pose(offsetBody(0.8, 0.032, 51), { shR: OFFSET.shR, elR: 20, prR: 80, wrR: [40, 0], hdR: 0.45 }), 'R', [-0.21, 0.2, -0.02], [0, 1, -0.3]), 'R', [-0.8, -0.25, 0.3]);

const ONE_ARMS: Motion[] = [
  clip(
    'offset-handstand-hold', 'Offset handstand hold on the fingertips', 4,
    [key(0, STRADDLE_HS, { hold: 0.5 }), key(1.6, SHIFT_L, { hold: 0.2 }), key(2.3, HELPER_UP), key(2.75, HELPER_MOVE), key(3.4, OFFSET, { hold: 1.4 }), key(5.6, OFFSET_HOLD, { hold: 1.0 }), key(7.6, OFFSET, { hold: 0.9 })],
    [workHand(STRADDLE_HS, 0, 8.5), { limb: 'hR', from: 0, to: 1.95, at: floorHand(STRADDLE_HS, 'R'), flat: true, turn: 4 }, { limb: 'hR', from: 3.4, to: 8.5, at: HELP_TIP, on: 'fingers' }],
    { loop: 'fade', still: 4 },
  ),
  clip(
    'three-fingers-to-one-handstand', 'Offset handstand, fingers then one finger', 4,
    [key(0, OFFSET, { hold: 1.6 }), key(2.2, OF_MOVE), key(2.9, OF_ON, { hold: 1.0 }), key(4.6, OF_SET, { hold: 0.8 }), key(6.0, OF_ON, { hold: 0.2 }), key(6.8, OF_MOVE), key(7.5, OFFSET)],
    [workHand(OFFSET, 0, 7.5), { limb: 'hR', from: 0, to: 1.7, at: HELP_TIP, on: 'fingers' }, { limb: 'hR', from: 2.9, to: 6.25, at: OF_TIP, on: 'finger' }, { limb: 'hR', from: 7.45, to: 7.5, at: HELP_TIP, on: 'fingers' }],
    { still: 2, frame: HANDS_ONLY },
  ),
  clip(
    'one-finger-taps-handstand', 'One-arm handstand finger taps', 4,
    [key(0, OF_ON, { hold: 0.7 }), key(1.15, OF_TAP), key(1.6, OF_ON, { hold: 0.35 }), key(2.4, OF_TAP), key(2.85, OF_ON, { hold: 0.35 }), key(3.65, OF_TAP), key(4.1, OF_ON)],
    [workHand(OF_ON, 0, 4.1), { limb: 'hR', from: 0, to: 0.75, at: OF_TIP, on: 'finger' }, { limb: 'hR', from: 1.6, to: 2.0, at: OF_TIP, on: 'finger' }, { limb: 'hR', from: 2.85, to: 3.25, at: OF_TIP, on: 'finger' }, { limb: 'hR', from: 4.08, to: 4.1, at: OF_TIP, on: 'finger' }],
    { still: 1, frame: HANDS_ONLY },
  ),
];

// ---------------------------------------------------------------- L-sit and V-sit set-ups

/** L-sit with the palms flat on two blocks h high, the wrists at ±x: from the heels on the floor to the held L and back */
const blockSit = (id: string, name: string, h: number, x: number, w: number): Motion => {
  const wrist: V3 = [x, h + 0.033, 0];
  const L = supportOn(pose(FLAT_SIT, sym({ sc: [-14, 6] })), wrist, ['hp.0'], legsAt(0), 0);
  const L2 = supportOn(pose(FLAT_SIT, sym({ sc: [-17, 6], an: -44 }), { sp: [8, 0, 0], ch: [7, 0, 0] }), wrist, ['hp.0'], legsAt(0.012), 0);
  const start = fit(pose(L, { rot: [0, 2, 0, 0] }), ['pos.1', 'pos.2', 'sh.0', 'sh.1', 'hp.0'], (j) => [
    j.wrL[0] - wrist[0], mid2(j, 'wr', 1) - wrist[1], mid2(j, 'wr', 2) - wrist[2], mid2(j, 'heel', 1) - 0.002, comOf(j)[2] - 0.06,
  ]);
  const hands = (['L', 'R'] as const).map((s): Contact => ({ limb: `h${s}`, from: 0, to: 6.8, at: [s === 'L' ? x : -x, h + 0.03, 0], flat: true, turn: 6 }));
  return clip(id, name, 74, [key(0, start, { hold: 0.5 }), key(1.5, L, { hold: 1.5 }), key(3.7, L2, { hold: 1.1 }), key(5.5, L, { hold: 0.2 }), key(6.8, start)], [...hands, ...anklePins(start, 0, 0.55), ...anklePins(start, 6.6, 6.8)], {
    tilt: 8, still: 1, props: [{ kind: 'box', x, z: 0.03, w, d: 0.3, h }, { kind: 'box', x: -x, z: 0.03, w, d: 0.3, h }],
  });
};

/** sitting between the parallettes with both heels already on the stool */
const VS_SEAT: Pose = seatedOn(
  pose(V_SUPPORT, sym({ el: 60, sh: [20, 150, 0], sc: [0, 0] }), { rot: [0, -16, 0, 0], sp: [4, 0, 0], ch: [3, 0, 0] }),
  PAR_WRIST,
  ['el', 'hp.0', 'sh.2'],
  (j) => [j.elL[0] - j.wrL[0] - 0.02, mid2(j, 'heel', 1) - VS_H - 0.002, mid2(j, 'heel', 2) - pt(V_SUPPORT, 'heelL')[2]],
  0.03,
);
const VS_SET: Pose = supportOn(pose(V_SUPPORT, sym({ sc: [-16, 6] }), { sp: [8, 0, 0], ch: [6, 0, 0] }), PAR_WRIST, ['hp.0'], (j) => [mid2(j, 'heel', 1) - VS_H - 0.002], 0);
/** both heels off the stool, the straight legs held above it */
const vsFree = (gap: number, o: Pose = {}): Pose => supportOn(pose(V_PAR, sym({ an: -40 }), { rot: [0, -16, 0, 0] }, o), PAR_WRIST, ['hp.0'], (j) => [mid2(j, 'heel', 1) - VS_H - gap], 0);
const VS_FREE = vsFree(0.15);
const VS_FREE_SET = vsFree(0.17, { sp: [8, 0, 0], ch: [5, 0, 0] });

const SITS: Motion[] = [
  blockSit('l-sit-tall-blocks', 'L-sit on tall blocks', 0.26, 0.29, 0.16),
  blockSit('l-sit-low-hands', 'Low-hands L-sit', 0.06, 0.25, 0.15),
  clip(
    'supported-vsit-hold', 'Feet-supported V-sit hold', 78,
    [key(0, VS_SEAT, { hold: 0.6 }), key(1.5, V_SUPPORT, { hold: 1.4 }), key(3.8, VS_SET, { hold: 1.0 }), key(5.5, V_SUPPORT, { hold: 0.2 }), key(6.9, VS_SEAT)],
    [...gripPins(0, 6.9), ...anklePins(V_SUPPORT, 0, 6.9), { limb: 'trunk', from: 0, to: 0.65, y: 'floor' }, { limb: 'trunk', from: 6.8, to: 6.9, y: 'floor' }],
    { tilt: 8, still: 2, props: [PAR, VS_BOX] },
  ),
  clip(
    'free-vsit-over-stool', 'Free V-sit above the stool', 78,
    [key(0, V_SUPPORT, { hold: 0.6 }), key(1.6, VS_FREE, { hold: 1.4 }), key(3.8, VS_FREE_SET, { hold: 1.0 }), key(5.4, VS_FREE, { hold: 0.2 }), key(6.6, V_SUPPORT)],
    [...gripPins(0, 6.6), ...anklePins(V_SUPPORT, 0, 0.65), ...anklePins(V_SUPPORT, 6.5, 6.6)],
    { tilt: 8, still: 1, props: [PAR, VS_BOX] },
  ),
];

export const STEPS_BALANCE: Motion[] = [...HEADS, ...WALLS, ...PUSHES, ...LEVERS, ...WALKS, ...CROUCHES, NEG_FREE, ...ONE_ARMS, ...SITS];
