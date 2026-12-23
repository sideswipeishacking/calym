import type { RoutineItem } from '../components/RoutinePlayer';
import { WARMUP } from '../data/warmup';
import { STRETCHES, STRETCH_ROUTINES, type StretchRoutine } from '../data/stretches';

/** the warm-up as routine items; `scale` shortens every move (0.5 = the 2.5-minute version) */
export const warmupItems = (block?: string, scale = 1): RoutineItem[] =>
  WARMUP.map((m) => ({
    key: `warmup-${m.id}`,
    name: m.name,
    secs: Math.round(m.secs * scale),
    switchAt: m.switchAt !== undefined ? Math.round(m.switchAt * scale) : undefined,
    how: m.how,
    why: m.why,
    pose: m.pose,
    muscles: m.muscles,
    block,
  }));

const STRETCH_BY_ID = new Map(STRETCHES.map((s) => [s.id, s]));
export const stretchById = (id: string) => STRETCH_BY_ID.get(id);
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
      switchAt: s.perSide ? Math.round(s.secs / 2) : undefined,
      target: s.perSide ? `${Math.round(s.secs / 2)} s each side` : `${s.secs} s`,
      how: s.how,
      why: `Feel it: ${s.feel}`,
      pose: s.pose,
      muscles: s.muscles,
      block,
    }));
}

export const routineMinutes = (id: StretchRoutine['id']) =>
  Math.round((routineById(id)?.moves.reduce((t, sid) => t + (STRETCH_BY_ID.get(sid)?.secs ?? 0), 0) ?? 0) / 60);
