/**
 * Pose library for the Mannequin explainer.
 * Angles are absolute directions in the body frame, in degrees: 0 = up, 90 = the way the figure faces,
 * 180 = down, 270 = behind. Each limb is [upper, lower] (upper arm/forearm, thigh/shin).
 * `rot` spins the whole body (negative = backwards), `air` lifts the lowest point off the floor.
 */
export interface Frame {
  t: number;
  a1: [number, number];
  a2: [number, number];
  l1: [number, number];
  l2: [number, number];
  rot?: number;
  air?: number;
  /** ms to move from this frame to the next */
  d?: number;
}

export type Prop = 'bar' | 'rings' | 'parallettes' | 'wall' | 'mat' | 'trampoline' | 'dipbars' | 'pole';

export interface PoseDef {
  view?: 'side' | 'front';
  anchor: 'floor' | 'bar';
  prop?: Prop;
  /** draw faint copies of every keyframe (motion study) */
  ghosts?: boolean;
  /** frame to show when motion is reduced */
  still?: number;
  frames: Frame[];
}

type L = [number, number];
const f = (t: number, a1: L, a2: L, l1: L, l2: L, o: Partial<Frame> = {}): Frame => ({ t, a1, a2, l1, l2, ...o });

const DOWN: L = [180, 180];
const UP: L = [0, 0];
const FWD: L = [90, 90];
const BACK: L = [270, 270];

// shared shapes
const stand = (o: Partial<Frame> = {}) => f(0, DOWN, DOWN, DOWN, DOWN, o);
const standUp = (o: Partial<Frame> = {}) => f(0, UP, UP, DOWN, DOWN, o);
const crouchSet = (o: Partial<Frame> = {}) => f(28, [215, 205], [210, 200], [125, 205], [130, 210], o);
const tuck = (o: Partial<Frame> = {}) => f(4, [120, 160], [125, 165], [35, 170], [40, 175], o);
const pikeOpen = (o: Partial<Frame> = {}) => f(0, [20, 20], [25, 25], [175, 175], [178, 178], o);
const land = (o: Partial<Frame> = {}) => f(22, [60, 70], [55, 65], [140, 205], [145, 210], o);
const star = (o: Partial<Frame> = {}) => f(0, [35, 30], [325, 330], [155, 155], [205, 205], o);

const hold = 2600;

export const POSES: Record<string, PoseDef> = {
  stand: { anchor: 'floor', frames: [stand({ d: 1800 }), standUp({ d: 1800 })] },

  // ---------------- warm-up ----------------
  jog: {
    anchor: 'floor',
    frames: [
      f(4, [210, 120], [150, 60], [150, 200], [195, 240], { air: 6, d: 280 }),
      f(4, [150, 60], [210, 120], [195, 240], [150, 200], { air: 6, d: 280 }),
    ],
  },
  'arm-circles': {
    anchor: 'floor',
    frames: [
      f(0, UP, UP, DOWN, DOWN, { d: 380 }),
      f(0, FWD, FWD, DOWN, DOWN, { d: 380 }),
      f(0, DOWN, DOWN, DOWN, DOWN, { d: 380 }),
      f(0, BACK, BACK, DOWN, DOWN, { d: 380 }),
      f(0, [360, 360], [360, 360], DOWN, DOWN, { d: 10 }),
    ],
  },
  quadruped: {
    anchor: 'floor',
    frames: [
      f(90, DOWN, DOWN, [180, 270], [180, 270], { d: 800 }),
      f(84, [158, 160], [158, 160], [196, 272], [196, 272], { d: 800 }),
    ],
  },
  kick: {
    anchor: 'floor',
    frames: [
      stand({ d: 300 }),
      f(4, [180, 180], [88, 90], [82, 84], [180, 180], { d: 420 }),
      stand({ d: 300 }),
      f(4, [88, 90], [180, 180], [180, 180], [82, 84], { d: 420 }),
    ],
  },

  // ---------------- push ----------------
  pushup: {
    anchor: 'floor',
    still: 0,
    frames: [f(76, DOWN, DOWN, [256, 256], [256, 256], { d: 900 }), f(88, [252, 172], [250, 170], [262, 262], [262, 262], { d: 900 })],
  },
  'pike-pushup': {
    anchor: 'floor',
    frames: [f(138, DOWN, DOWN, [205, 200], [206, 201], { d: 900 }), f(150, [228, 150], [226, 148], [212, 205], [213, 206], { d: 900 })],
  },
  dip: {
    anchor: 'bar',
    prop: 'dipbars',
    frames: [f(4, DOWN, DOWN, [175, 175], [180, 180], { d: 900 }), f(22, [245, 178], [243, 176], [170, 175], [175, 180], { d: 900 })],
  },
  'planche-lean': {
    anchor: 'floor',
    frames: [f(74, DOWN, DOWN, [256, 256], [256, 256], { d: 1200 }), f(80, [206, 206], [206, 206], [258, 258], [258, 258], { d: hold })],
  },
  'tuck-planche': {
    anchor: 'floor',
    prop: 'parallettes',
    frames: [f(100, [204, 204], [204, 204], [140, 265], [145, 268], { d: hold })],
  },
  'adv-tuck-planche': {
    anchor: 'floor',
    prop: 'parallettes',
    frames: [f(93, [206, 206], [206, 206], [185, 272], [188, 274], { d: hold })],
  },
  'straddle-planche': {
    anchor: 'floor',
    prop: 'parallettes',
    frames: [f(95, [208, 208], [208, 208], [262, 262], [278, 278], { d: hold })],
  },
  planche: {
    anchor: 'floor',
    prop: 'parallettes',
    frames: [f(96, [208, 208], [208, 208], [272, 272], [272, 272], { d: hold })],
  },
  'elbow-lever': {
    anchor: 'floor',
    frames: [f(94, [232, 180], [232, 180], [272, 272], [272, 272], { d: hold })],
  },

  // ---------------- core ----------------
  plank: { anchor: 'floor', frames: [f(82, [180, 92], [180, 92], [258, 258], [258, 258], { d: hold })] },
  hollow: { anchor: 'floor', frames: [f(80, [84, 84], [86, 86], [278, 278], [279, 279], { d: hold })] },
  'l-sit': { anchor: 'floor', prop: 'parallettes', frames: [f(2, DOWN, DOWN, FWD, FWD, { d: hold })] },
  'v-sit': { anchor: 'floor', prop: 'parallettes', frames: [f(-22, [190, 190], [190, 190], [35, 35], [37, 37], { d: hold })] },

  // ---------------- inversions ----------------
  headstand: {
    anchor: 'floor',
    frames: [f(170, [130, 215], [128, 213], [120, 200], [122, 202], { d: 1400 }), f(180, [140, 220], [138, 218], UP, UP, { d: hold })],
  },
  crow: { anchor: 'floor', frames: [f(118, [196, 182], [196, 182], [112, 250], [115, 252], { d: hold })] },
  handstand: {
    anchor: 'floor',
    still: 3,
    frames: [
      standUp({ d: 700 }),
      f(70, [70, 70], [70, 70], [170, 175], [235, 240], { d: 600 }),
      f(160, DOWN, DOWN, [330, 330], [210, 205], { d: 900 }),
      f(180, DOWN, DOWN, UP, UP, { d: hold }),
    ],
  },
  'wall-handstand': { anchor: 'floor', prop: 'wall', frames: [f(178, DOWN, DOWN, [2, 2], [2, 2], { d: hold })] },
  hspu: {
    anchor: 'floor',
    frames: [f(180, DOWN, DOWN, UP, UP, { d: 1000 }), f(168, [128, 215], [126, 213], [358, 358], [358, 358], { d: 1000 })],
  },
  'press-handstand': {
    anchor: 'floor',
    still: 3,
    frames: [
      f(10, DOWN, DOWN, FWD, FWD, { d: 900 }),
      f(110, [200, 200], [200, 200], [60, 60], [62, 62], { d: 900 }),
      f(170, DOWN, DOWN, [20, 20], [22, 22], { d: 900 }),
      f(180, DOWN, DOWN, UP, UP, { d: hold }),
    ],
  },
  'one-arm-handstand': {
    anchor: 'floor',
    frames: [f(182, DOWN, [100, 100], [345, 345], [25, 25], { d: hold })],
  },

  // ---------------- pull ----------------
  'dead-hang': { anchor: 'bar', prop: 'bar', frames: [f(0, UP, UP, DOWN, DOWN, { d: hold })] },
  'australian-row': {
    anchor: 'bar',
    prop: 'bar',
    frames: [f(70, [10, 10], [10, 10], [250, 250], [250, 250], { d: 900 }), f(70, [130, 30], [128, 28], [250, 250], [250, 250], { d: 900 })],
  },
  pullup: {
    anchor: 'bar',
    prop: 'bar',
    still: 1,
    frames: [f(0, UP, UP, [185, 185], [178, 178], { d: 1000 }), f(-6, [165, 12], [163, 10], [190, 190], [184, 184], { d: 1000 })],
  },
  'muscle-up': {
    anchor: 'bar',
    prop: 'bar',
    still: 3,
    frames: [
      f(0, UP, UP, [185, 185], [180, 180], { d: 700 }),
      f(-12, [160, 18], [158, 16], [200, 200], [196, 196], { d: 500 }),
      f(40, [230, 60], [228, 58], [175, 175], [170, 170], { d: 700 }),
      f(6, DOWN, DOWN, [176, 176], [172, 172], { d: 1600 }),
    ],
  },
  'tuck-front-lever': { anchor: 'bar', prop: 'bar', frames: [f(92, [2, 2], [2, 2], [40, 250], [44, 252], { d: hold })] },
  'adv-tuck-front-lever': { anchor: 'bar', prop: 'bar', frames: [f(90, UP, UP, [2, 272], [5, 274], { d: hold })] },
  'front-lever': { anchor: 'bar', prop: 'bar', frames: [f(90, [358, 358], [358, 358], BACK, BACK, { d: hold })] },
  'back-lever': { anchor: 'bar', prop: 'rings', frames: [f(90, [318, 318], [318, 318], BACK, BACK, { d: hold })] },
  'skin-the-cat': {
    anchor: 'bar',
    prop: 'rings',
    still: 2,
    frames: [
      f(0, UP, UP, DOWN, DOWN, { d: 900 }),
      f(160, [330, 330], [330, 330], [40, 200], [42, 202], { d: 900 }),
      f(215, [305, 305], [305, 305], [210, 210], [212, 212], { d: 1600 }),
    ],
  },
  'human-flag': { view: 'front', anchor: 'bar', prop: 'pole', frames: [f(90, [345, 345], [200, 200], [272, 272], [268, 268], { d: hold })] },

  // ---------------- legs & mobility ----------------
  squat: {
    anchor: 'floor',
    frames: [stand({ d: 900 }), f(38, [82, 82], [84, 84], [98, 205], [100, 207], { d: 900 })],
  },
  pistol: {
    anchor: 'floor',
    still: 1,
    frames: [f(0, [80, 80], [82, 82], DOWN, [100, 100], { d: 1100 }), f(42, [84, 84], [86, 86], [92, 212], [92, 92], { d: 1100 })],
  },
  bridge: { anchor: 'floor', frames: [f(248, [198, 198], [198, 198], [140, 192], [142, 194], { d: hold })] },
  'pike-fold': { anchor: 'floor', frames: [f(-10, UP, UP, FWD, FWD, { d: 1000 }), f(70, [100, 100], [100, 100], FWD, FWD, { d: hold })] },
  split: { anchor: 'floor', frames: [f(0, [100, 100], [260, 260], [92, 92], [268, 268], { d: hold })] },

  // ---------------- tumbling ----------------
  'forward-roll': {
    anchor: 'floor',
    ghosts: true,
    still: 2,
    frames: [
      standUp({ d: 600 }),
      f(60, [150, 175], [150, 175], [125, 210], [128, 212], { d: 500 }),
      f(40, [130, 170], [130, 170], [45, 175], [48, 178], { rot: 90, d: 380 }),
      f(40, [130, 170], [130, 170], [45, 175], [48, 178], { rot: 180, d: 380 }),
      f(40, [130, 170], [130, 170], [45, 175], [48, 178], { rot: 270, d: 450 }),
      f(30, [90, 90], [90, 90], [125, 205], [128, 208], { rot: 360, d: 700 }),
    ],
  },
  'backward-roll': {
    anchor: 'floor',
    ghosts: true,
    still: 2,
    frames: [
      stand({ d: 500 }),
      f(30, [90, 90], [90, 90], [125, 205], [128, 208], { d: 500 }),
      f(30, [20, 330], [22, 332], [45, 175], [48, 178], { rot: -90, d: 380 }),
      f(30, [20, 330], [22, 332], [45, 175], [48, 178], { rot: -180, d: 380 }),
      f(30, [20, 330], [22, 332], [45, 175], [48, 178], { rot: -270, d: 450 }),
      f(30, [90, 90], [90, 90], [125, 205], [128, 208], { rot: -360, d: 700 }),
    ],
  },
  cartwheel: {
    view: 'front',
    anchor: 'floor',
    ghosts: true,
    still: 2,
    frames: [
      star({ d: 450 }),
      star({ rot: -90, d: 450 }),
      star({ rot: -180, d: 450 }),
      star({ rot: -270, d: 450 }),
      star({ rot: -360, d: 900 }),
    ],
  },
  'round-off': {
    view: 'front',
    anchor: 'floor',
    ghosts: true,
    still: 2,
    frames: [
      star({ d: 420 }),
      star({ rot: -90, d: 380 }),
      f(0, [25, 25], [335, 335], [178, 178], [182, 182], { rot: -180, d: 380 }),
      f(0, [10, 10], [350, 350], [180, 180], [180, 180], { rot: -300, air: 18, d: 380 }),
      land({ rot: -360, d: 900 }),
    ],
  },
  aerial: {
    view: 'front',
    anchor: 'floor',
    ghosts: true,
    still: 2,
    frames: [
      star({ d: 420 }),
      f(0, [100, 100], [260, 260], [150, 150], [210, 210], { rot: -90, air: 30, d: 360 }),
      f(0, [100, 100], [260, 260], [150, 150], [210, 210], { rot: -180, air: 42, d: 360 }),
      f(0, [100, 100], [260, 260], [150, 150], [210, 210], { rot: -270, air: 26, d: 400 }),
      star({ rot: -360, d: 900 }),
    ],
  },
  'side-flip': {
    view: 'front',
    anchor: 'floor',
    ghosts: true,
    still: 3,
    frames: [
      standUp({ d: 450 }),
      f(0, [200, 200], [160, 160], [160, 200], [200, 160], { d: 380 }),
      f(0, UP, UP, DOWN, DOWN, { air: 26, rot: -30, d: 330 }),
      f(0, [120, 150], [240, 210], [120, 210], [240, 150], { air: 56, rot: -180, d: 360 }),
      f(0, [40, 40], [320, 320], [170, 175], [190, 185], { air: 26, rot: -310, d: 330 }),
      f(0, [60, 60], [300, 300], [160, 200], [200, 160], { rot: -360, d: 900 }),
    ],
  },
  backflip: {
    anchor: 'floor',
    ghosts: true,
    still: 3,
    frames: [
      standUp({ d: 450 }),
      crouchSet({ d: 380 }),
      pikeOpen({ air: 28, rot: -25, d: 300 }),
      tuck({ air: 60, rot: -150, d: 300 }),
      tuck({ air: 56, rot: -250, d: 300 }),
      pikeOpen({ air: 26, rot: -320, d: 280 }),
      land({ rot: -360, d: 900 }),
    ],
  },
  'front-flip': {
    anchor: 'floor',
    ghosts: true,
    still: 3,
    frames: [
      standUp({ d: 450 }),
      f(10, UP, UP, [150, 200], [152, 202], { d: 300 }),
      pikeOpen({ air: 26, rot: 30, d: 300 }),
      tuck({ air: 58, rot: 150, d: 300 }),
      tuck({ air: 52, rot: 250, d: 300 }),
      pikeOpen({ air: 24, rot: 320, d: 280 }),
      land({ rot: 360, d: 900 }),
    ],
  },
  'double-backflip': {
    anchor: 'floor',
    ghosts: true,
    prop: 'trampoline',
    still: 4,
    frames: [
      standUp({ d: 400 }),
      crouchSet({ d: 320 }),
      pikeOpen({ air: 40, rot: -30, d: 260 }),
      tuck({ air: 80, rot: -200, d: 260 }),
      tuck({ air: 92, rot: -380, d: 260 }),
      tuck({ air: 70, rot: -560, d: 260 }),
      pikeOpen({ air: 28, rot: -680, d: 260 }),
      land({ rot: -720, d: 900 }),
    ],
  },
  'back-handspring': {
    anchor: 'floor',
    ghosts: true,
    still: 3,
    frames: [
      standUp({ d: 450 }),
      f(-12, FWD, FWD, [120, 200], [122, 202], { d: 380 }),
      f(-25, [330, 330], [332, 332], [200, 200], [202, 202], { air: 16, rot: -70, d: 300 }),
      f(-30, [345, 345], [347, 347], [205, 205], [207, 207], { rot: -180, d: 300 }),
      f(20, UP, UP, [150, 150], [152, 152], { air: 12, rot: -290, d: 300 }),
      land({ rot: -360, d: 900 }),
    ],
  },
  'front-handspring': {
    anchor: 'floor',
    ghosts: true,
    still: 3,
    frames: [
      standUp({ d: 450 }),
      f(60, [70, 70], [70, 70], [170, 175], [235, 240], { d: 360 }),
      f(0, UP, UP, [190, 190], [170, 170], { rot: 110, d: 300 }),
      f(-20, UP, UP, [195, 195], [193, 193], { rot: 200, air: 14, d: 300 }),
      f(-10, UP, UP, [185, 185], [183, 183], { rot: 300, air: 16, d: 300 }),
      land({ rot: 360, d: 900 }),
    ],
  },
  'back-walkover': {
    anchor: 'floor',
    ghosts: true,
    still: 2,
    frames: [
      standUp({ d: 600 }),
      f(-40, [340, 340], [340, 340], [175, 175], [178, 178], { d: 700 }),
      f(248, [198, 198], [198, 198], [140, 192], [60, 60], { rot: 0, d: 700 }),
      f(200, DOWN, DOWN, [10, 10], [150, 160], { d: 700 }),
      f(10, UP, UP, [175, 175], [230, 230], { rot: 0, d: 900 }),
    ],
  },
  'kip-up': {
    anchor: 'floor',
    ghosts: true,
    still: 2,
    frames: [
      f(0, [0, 0], [0, 0], [30, 150], [32, 152], { rot: -90, d: 500 }),
      f(0, [330, 300], [332, 302], [10, 10], [12, 12], { rot: -125, d: 360 }),
      f(10, [300, 300], [302, 302], [140, 150], [142, 152], { rot: -55, air: 16, d: 330 }),
      land({ d: 500 }),
      standUp({ d: 900 }),
    ],
  },
  'tuck-jump': {
    anchor: 'floor',
    ghosts: true,
    still: 3,
    frames: [
      standUp({ d: 450 }),
      crouchSet({ d: 300 }),
      f(0, UP, UP, DOWN, DOWN, { air: 30, d: 220 }),
      f(6, [100, 140], [104, 144], [40, 170], [44, 174], { air: 48, d: 240 }),
      f(0, [60, 60], [55, 55], DOWN, DOWN, { air: 18, d: 220 }),
      land({ d: 800 }),
    ],
  },
  'wall-flip': {
    anchor: 'floor',
    prop: 'wall',
    ghosts: true,
    still: 3,
    frames: [
      standUp({ d: 450 }),
      f(10, [60, 60], [60, 60], [60, 180], [180, 180], { d: 300 }),
      pikeOpen({ air: 40, rot: -40, d: 300 }),
      tuck({ air: 62, rot: -170, d: 300 }),
      tuck({ air: 50, rot: -270, d: 300 }),
      land({ rot: -360, d: 900 }),
    ],
  },
};

/** pose used when a skill has none of its own */
export const BRANCH_POSES: Record<string, string> = {
  push: 'pushup',
  pull: 'pullup',
  core: 'l-sit',
  invert: 'handstand',
  planche: 'planche',
  lever: 'front-lever',
  legs: 'pistol',
  mobility: 'bridge',
  ground: 'forward-roll',
  wheel: 'cartwheel',
  spring: 'back-handspring',
  flip: 'backflip',
  twist: 'aerial',
  kip: 'kip-up',
  wall: 'wall-flip',
  flex: 'split',
};
