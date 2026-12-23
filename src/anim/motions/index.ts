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
import { TWISTS } from './twists.ts';

const ALL: Motion[] = [...BASIC, ...PUSH, ...PULL, ...LEGS, ...CORE, ...FLIPS, ...TWISTS, ...GROUND, ...MOBILITY];

export const MOTIONS: Record<string, Motion> = {};
for (const m of ALL) {
  if (MOTIONS[m.id]) throw new Error(`duplicate motion id ${m.id}`);
  MOTIONS[m.id] = m;
}

export const MOTION_IDS = Object.keys(MOTIONS);

export const hasMotion = (id: string | undefined): id is string => !!id && id in MOTIONS;

/** the motion for an id, falling back to standing */
export const getMotion = (id: string | undefined): Motion => (id && MOTIONS[id]) || MOTIONS.stand;
