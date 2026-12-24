import type { MuscleId, Skill } from '../data/types';
import { benchmarkLabel } from './progression';

/** Something on a skill page with its own 3D clip. */
export type ClipPick = { kind: 'step'; index: number } | { kind: 'drill'; index: number } | { kind: 'full' };

export interface Clip {
  /** motion id */
  motion: string;
  name: string;
  /** where it belongs and its goal, e.g. "Step 3 of 7 · 3 × 5 reps" */
  meta: string;
  /** accessible description of the animation */
  label: string;
  muscles: { primary: MuscleId[]; secondary: MuscleId[] };
}

export function samePick(a: ClipPick | null, b: ClipPick | null): boolean {
  if (!a || !b) return a === b;
  if (a.kind === 'full' || b.kind === 'full') return a.kind === b.kind;
  return a.kind === b.kind && a.index === b.index;
}

/** everything on a skill page you can watch, in order: the steps, the finished skill, the strength drills */
export const picksOf = (skill: Skill): ClipPick[] => [
  ...skill.steps.map((_, index): ClipPick => ({ kind: 'step', index })),
  { kind: 'full' },
  ...skill.conditioning.flatMap((d, index): ClipPick[] => (d.pose ? [{ kind: 'drill', index }] : [])),
];

/** The clip to show for a pick, and how to describe it. */
export function clipOf(skill: Skill, pick: ClipPick): Clip {
  const full: Clip = {
    motion: skill.pose ?? 'stand',
    name: skill.name,
    meta: 'Full skill',
    label: `${skill.name}, full skill`,
    muscles: skill.muscles,
  };
  if (pick.kind === 'step') {
    const st = skill.steps[pick.index];
    if (!st) return full;
    return {
      ...full,
      motion: st.pose ?? full.motion,
      name: st.name,
      meta: `Step ${pick.index + 1} of ${skill.steps.length} · ${benchmarkLabel(st.benchmark)}`,
      label: `Step ${pick.index + 1}: ${st.name}`,
    };
  }
  if (pick.kind === 'drill') {
    const d = skill.conditioning[pick.index];
    if (!d) return full;
    return {
      motion: d.pose ?? full.motion,
      name: d.name,
      meta: `Strength drill · ${d.dose}`,
      label: `Strength drill: ${d.name}`,
      muscles: d.muscles.length > 0 ? { primary: d.muscles, secondary: [] } : skill.muscles,
    };
  }
  return full;
}
