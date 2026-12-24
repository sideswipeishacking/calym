/**
 * The motion library: every exercise animation by id. Plain data (no three.js), so the content
 * validator can check step and drill motion ids in Node.
 */
import type { Motion } from '../types';
import { BASIC } from './basic.ts';
import { CORE } from './core.ts';
import { FLIPS } from './flips.ts';
import { GROUND } from './ground.ts';
import { LEGS } from './legs.ts';
import { MOBILITY } from './mobility.ts';
import { PULL } from './pull.ts';
import { PUSH } from './push.ts';
import { STEPS_BALANCE } from './steps-balance.ts';
import { STEPS_FLIP } from './steps-flip.ts';
import { STEPS_FULL } from './steps-full.ts';
import { STEPS_GROUND } from './steps-ground.ts';
import { STEPS_KICK } from './steps-kick.ts';
import { STEPS_SPRING } from './steps-spring.ts';
import { STEPS_STRENGTH } from './steps-strength.ts';
import { STEPS_TWIST } from './steps-twist.ts';
import { TWISTS } from './twists.ts';

const ALL: Motion[] = [
  ...BASIC, ...PUSH, ...PULL, ...LEGS, ...CORE, ...FLIPS, ...TWISTS, ...GROUND, ...MOBILITY,
  ...STEPS_FLIP, ...STEPS_KICK, ...STEPS_TWIST, ...STEPS_FULL, ...STEPS_GROUND, ...STEPS_SPRING, ...STEPS_BALANCE, ...STEPS_STRENGTH,
];

export const MOTIONS: Record<string, Motion> = {};
for (const m of ALL) {
  if (MOTIONS[m.id]) throw new Error(`duplicate motion id ${m.id}`);
  MOTIONS[m.id] = m;
}

export const MOTION_IDS = Object.keys(MOTIONS);

export const hasMotion = (id: string | undefined): id is string => !!id && id in MOTIONS;

/** the motion for an id, falling back to standing */
export const getMotion = (id: string | undefined): Motion => (id && MOTIONS[id]) || MOTIONS.stand;
