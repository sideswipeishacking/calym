import type { RoutineItem } from './beats';
import { WARMUP, warmupFor } from '../data/warmup';
import { STRETCHES, STRETCH_ROUTINES, type StretchRoutine } from '../data/stretches';

/** the warm-up as routine items; `minutes` picks the version that fits a workout of that length */
export const warmupItems = (block?: string, minutes?: number): RoutineItem[] =>
  (minutes === undefined ? WARMUP : warmupFor(minutes)).map((m) => ({
    key: `warmup-${m.id}`,
    name: m.name,
    secs: m.secs,
    turn: m.turn,
    how: m.how,
    why: m.why,
    pose: m.pose,
    muscles: m.muscles,
    block,
  }));

const STRETCH_BY_ID = new Map(STRETCHES.map((s) => [s.id, s]));
export const routineById = (id: StretchRoutine['id']) => STRETCH_ROUTINES.find((r) => r.id === id);

/** a stretch routine as routine items; `only` keeps the first n stretches (short cool-downs) */
export function stretchItems(id: StretchRoutine['id'], block?: string, only?: number): RoutineItem[] {
  const r = routineById(id);
  if (!r) return [];
  return r.moves
    .slice(0, only)
    .map((sid) => STRETCH_BY_ID.get(sid))
    .filter((s) => s !== undefined)
    .map((s) => ({
      key: `stretch-${id}-${s.id}`,
      name: s.name,
      secs: s.secs,
      turn: s.perSide ? { say: 'Switch sides', names: s.sides, play: 'mirror' as const } : undefined,
      how: s.how,
      why: `Feel it: ${s.feel.charAt(0).toLowerCase()}${s.feel.slice(1)}`,
      pose: s.pose,
      muscles: s.muscles,
      block,
    }));
}
