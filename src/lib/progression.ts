import { PATHS } from '../data/paths';
import { SKILLS, skillById } from '../data/skills';
import type { Benchmark, PathId, Skill } from '../data/types';

export type SkillState = 'locked' | 'available' | 'active' | 'mastered';

export interface ProgressView {
  passed: Record<string, string>;
  credited: string[];
}

export function isMastered(s: Skill, p: ProgressView): boolean {
  if (p.credited.includes(s.id)) return true;
  return s.steps.length > 0 && s.steps.every((st) => p.passed[st.id]);
}

export function stepsDone(s: Skill, p: ProgressView): number {
  if (p.credited.includes(s.id)) return s.steps.length;
  return s.steps.filter((st) => p.passed[st.id]).length;
}

export function skillState(s: Skill, p: ProgressView): SkillState {
  if (isMastered(s, p)) return 'mastered';
  const open = s.prereqs.every((id) => {
    const pre = skillById(id);
    return !pre || isMastered(pre, p);
  });
  if (!open) return 'locked';
  return stepsDone(s, p) > 0 ? 'active' : 'available';
}

/** first step not yet passed */
export function currentStep(s: Skill, p: ProgressView) {
  if (p.credited.includes(s.id)) return null;
  return s.steps.find((st) => !p.passed[st.id]) ?? null;
}

export const stepXp = (s: Skill) => 10 * (s.tier + 1);
export const masteryXp = (s: Skill) => 40 * (s.tier + 1);

export function pathXp(path: PathId, p: ProgressView): number {
  let xp = 0;
  for (const s of SKILLS) {
    if (s.path !== path) continue;
    // skills you marked as "already done" count half: you get placed, not paid
    if (p.credited.includes(s.id) && !s.steps.every((st) => p.passed[st.id])) {
      xp += Math.round((s.steps.length * stepXp(s) + masteryXp(s)) / 2);
      continue;
    }
    xp += stepsDone(s, p) * stepXp(s);
    if (isMastered(s, p)) xp += masteryXp(s);
  }
  return xp;
}

/** level curve: each level costs a little more than the last */
export function levelFromXp(xp: number) {
  let level = 1;
  let need = 150;
  let floor = 0;
  while (xp >= floor + need) {
    floor += need;
    level += 1;
    need = Math.round(need * 1.2);
  }
  return { level, into: xp - floor, need };
}

export function rankFor(path: PathId, level: number) {
  const ranks = PATHS[path].ranks;
  return ranks[Math.min(ranks.length - 1, Math.floor((level - 1) / 4))];
}

export function benchmarkLabel(b: Benchmark): string {
  const unit = b.kind === 'hold' ? 's' : b.kind === 'clean' ? (b.target === 1 ? ' clean rep' : ' clean reps') : b.target === 1 ? ' rep' : ' reps';
  const side = b.perSide ? ' each side' : '';
  const sets = b.sets > 1 ? `${b.sets} × ` : '';
  return `${sets}${b.target}${unit}${side}`;
}

/** skills that list this one as a prerequisite */
export function unlocksOf(id: string): Skill[] {
  return SKILLS.filter((s) => s.prereqs.includes(id));
}
