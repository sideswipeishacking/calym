/**
 * Authoring helpers for motions. Plain data, no three.js.
 *
 *   key(0.4, STAND, sym({ sh: [180, 0, 0], el: 0 }), { pos: [0, 0.98, 0] })
 *
 * merges left to right, so later parts override earlier ones.
 */
import type { Contact, Key, Limb, Motion, Pose, V2, V3 } from './types';
import { REST } from './timeline.ts';

export { REST };

type SymPose = {
  sc?: V2;
  sh?: V3;
  el?: number;
  pr?: number;
  wr?: V2;
  hd?: number;
  ix?: number;
  hp?: V3;
  kn?: number;
  an?: number;
  /** foot roll: + = inversion (soles turn toward each other), − = eversion */
  ev?: number;
  to?: number;
};

/** the same values on the left and right side: sym({ sh: [180, 0, 0], el: 0 }) */
export function sym(p: SymPose): Pose {
  const out: Pose = {};
  if (p.sc) out.scL = out.scR = p.sc;
  if (p.sh) out.shL = out.shR = p.sh;
  if (p.el !== undefined) out.elL = out.elR = p.el;
  if (p.pr !== undefined) out.prL = out.prR = p.pr;
  if (p.wr) out.wrL = out.wrR = p.wr;
  if (p.hd !== undefined) out.hdL = out.hdR = p.hd;
  if (p.ix !== undefined) out.ixL = out.ixR = p.ix;
  if (p.hp) out.hpL = out.hpR = p.hp;
  if (p.kn !== undefined) out.knL = out.knR = p.kn;
  if (p.an !== undefined) out.anL = out.anR = p.an;
  if (p.ev !== undefined) out.evL = out.evR = p.ev;
  if (p.to !== undefined) out.toL = out.toR = p.to;
  return out;
}

/** swap left and right (for the second side of one-sided moves); heading/roll/twist and side/twist channels flip too */
export function mirror(p: Pose): Pose {
  const o: Pose = {};
  const swap: [keyof Pose, keyof Pose][] = [
    ['scL', 'scR'],
    ['shL', 'shR'],
    ['elL', 'elR'],
    ['prL', 'prR'],
    ['wrL', 'wrR'],
    ['hdL', 'hdR'],
    ['hpL', 'hpR'],
    ['knL', 'knR'],
    ['anL', 'anR'],
    ['evL', 'evR'],
    ['toL', 'toR'],
    ['ixL', 'ixR'],
  ];
  for (const [l, r] of swap) {
    if (p[l] !== undefined) (o as Record<string, unknown>)[r] = p[l];
    if (p[r] !== undefined) (o as Record<string, unknown>)[l] = p[r];
  }
  if (p.pos) o.pos = [-p.pos[0], p.pos[1], p.pos[2]];
  if (p.rot) o.rot = [-p.rot[0], p.rot[1], -p.rot[2], -p.rot[3]];
  for (const c of ['sp', 'ch', 'nk'] as const) {
    const v = p[c];
    if (v) o[c] = [v[0], -v[1], -v[2]];
  }
  return o;
}

/** merge pose parts into one, later parts win */
export const pose = (...parts: Pose[]): Pose => Object.assign({}, ...parts);

/** a keyframe at time t built from pose parts, plus optional key options as the last part */
export const key = (t: number, ...parts: (Pose & Partial<Omit<Key, 't'>>)[]): Key => Object.assign({}, ...parts, { t });

// ---------------------------------------------------------------- base poses

/** relaxed standing */
export const STAND: Pose = { ...REST };

/** standing tall, arms straight overhead (handstand line) */
export const REACH: Pose = pose(STAND, sym({ sh: [178, 0, 0], el: 0, sc: [14, 0], hd: 0 }));

/** arms straight forward at shoulder height */
export const ARMS_FWD: Pose = sym({ sh: [90, 0, 0], el: 0, hd: 0.2 });

/** arms out to the sides (T) */
export const ARMS_T: Pose = sym({ sh: [90, 90, 0], el: 0, hd: 0.15 });

/** a tight tuck in the air: knees to chest, hands on shins */
export const TUCK: Pose = pose(sym({ hp: [125, 0, 0], kn: 135, an: -25, sh: [55, 15, 0], el: 85, hd: 0.7 }), {
  sp: [22, 0, 0],
  ch: [12, 0, 0],
  nk: [10, 0, 0],
});

/** hollow body: ribs down, legs together, toes pointed */
export const HOLLOW: Pose = pose(sym({ an: -35, kn: 0, hp: [8, 0, 0] }), { sp: [10, 0, 0], ch: [8, 0, 0], nk: [12, 0, 0] });

/** arched body (back extension), legs straight */
export const ARCH: Pose = pose(sym({ an: -30, kn: 0, hp: [-14, 0, 0] }), { sp: [-16, 0, 0], ch: [-12, 0, 0], nk: [-14, 0, 0] });

/** flat hands for floor support: fingers open, wrists ready */
export const PALMS: Pose = sym({ hd: 0, pr: 0 });

/** closed grip (bar, rings, handles) */
export const GRIP: Pose = sym({ hd: 1 });

/** pointed toes, straight legs together */
export const LEGS_TIGHT: Pose = sym({ hp: [0, 0, 0], kn: 0, an: -40 });

/** pelvis heights (metres) for common positions, measured on the rig */
export const PELVIS = {
  stand: 0.98,
  /** feet flat, half squat */
  halfSquat: 0.74,
  /** feet flat, deep squat, hips just above heels */
  deepSquat: 0.42,
  /** lying on the back or the belly (measured on the rig: the back's underside sits 0.116 below the hips) */
  lying: 0.115,
  /** sitting upright on the floor (the seat's underside sits about 0.14 below the hips when upright, less leaning back) */
  sitting: 0.13,
};

/**
 * heights of each pinned point resting on the floor (what contacts with y: 'floor' use; y: 'surface' adds the
 * prop's top): wrist and ankle, knee and elbow joints, the ball of the foot (on: 'toes'), the heel point
 * (on: 'heel'), the fingertips (on: 'fingers'), the crown of the head and the trunk's underside
 */
export const FLOOR = { hand: 0.03, foot: 0.08, knee: 0.055, elbow: 0.04, toes: 0.022, heel: 0.004, fingers: 0.006, head: 0.003, trunk: 0.003 };

// ---------------------------------------------------------------- variants of a finished motion

type Extra = Partial<Omit<Motion, 'id' | 'name' | 'keys' | 'contacts'>>;

/**
 * The same skill landing on something higher (a mattress, crash mat or mat stack): every key from `land` on, and
 * every pin that starts from then on, moves up by h. Add the surface itself with `props`.
 *
 *   raised(BACKFLIP, { id: 'backflip-crash-mat', name: 'Backflip onto a crash mat', land: 1.45, h: 0.3,
 *     props: [{ kind: 'mat', z: -0.6, w: 1.6, d: 2.2, h: 0.3 }] })
 */
export function raised(m: Motion, o: Extra & { id: string; name: string; land: number; h: number }): Motion {
  const { land, h, ...rest } = o;
  const up = (p: V3): V3 => [p[0], p[1] + h, p[2]];
  let pos: V3 = REST.pos as V3;
  const keys = m.keys.map((k): Key => {
    pos = k.pos ?? pos;
    return k.t >= land - 1e-6 ? { ...k, pos: up(pos) } : k;
  });
  const contacts = (m.contacts ?? []).map((c): Contact => {
    if (c.from < land - 0.15) return c;
    return {
      ...c,
      ...(c.at ? { at: up(c.at) } : {}),
      ...(c.moves ? { moves: c.moves.map(([t, p]): [number, V3] => [t, up(p)]) } : {}),
      ...(c.y === 'floor' ? { y: 'surface' as const } : typeof c.y === 'number' ? { y: c.y + h } : {}),
    };
  });
  return { ...m, ...rest, keys, contacts };
}

/** the same motion for the other side: left and right swapped, x mirrored (props must be symmetric or given anew) */
export function mirrored(m: Motion, o: Extra & { id: string; name: string }): Motion {
  return { ...m, ...o, keys: mirrorKeys(m.keys), contacts: mirrorContacts(m.contacts ?? []) };
}
export const mirrorKeys = (keys: Key[], dt = 0): Key[] =>
  keys.map((k) => {
    const { t, hold, air, land, breathe, ...p } = k;
    const o: Key = { ...mirror(p), t: t + dt };
    if (hold !== undefined) o.hold = hold;
    if (air !== undefined) o.air = air;
    if (land !== undefined) o.land = land;
    if (breathe !== undefined) o.breathe = breathe;
    return o;
  });
export const mirrorContacts = (contacts: Contact[], dt = 0): Contact[] => {
  const flip = (p: V3): V3 => [-p[0], p[1], p[2]];
  const swap = (l: Limb): Limb => (l === 'head' || l === 'trunk' ? l : ((l[0] + (l[1] === 'L' ? 'R' : 'L')) as Limb));
  return contacts.map((c) => ({
    ...c,
    from: c.from + dt,
    to: c.to + dt,
    limb: Array.isArray(c.limb) ? c.limb.map(swap) : swap(c.limb),
    ...(c.at ? { at: flip(c.at) } : {}),
    ...(c.moves ? { moves: c.moves.map(([t, p]): [number, V3] => [t + dt, flip(p)]) } : {}),
    ...(c.yaw !== undefined ? { yaw: -c.yaw } : {}),
    ...(c.face ? { face: flip(c.face) } : {}),
  }));
};
