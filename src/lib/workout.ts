import type { RoutineItem } from '../components/RoutinePlayer';
import { SKILLS, skillById } from '../data/skills';
import type { Drill, MuscleId, PathId, Skill, Step } from '../data/types';
import { currentStep, isMastered, skillState, type ProgressView } from './progression';
import { stretchItems, warmupItems } from './routines';

/**
 * The workout builder: a warm-up, a skill block (the steps you are working on), a strength
 * block (conditioning drills for the same muscles) and a cool-down, sized to the time you have.
 */

export type GroupId = 'chest' | 'back' | 'shoulders' | 'arms' | 'core' | 'legs' | 'mobility';

export const GROUPS: { id: GroupId; name: string; muscles: MuscleId[] }[] = [
  { id: 'chest', name: 'Chest', muscles: ['pecs'] },
  { id: 'back', name: 'Back', muscles: ['lats', 'rhomboids', 'lower-traps', 'rear-delts'] },
  { id: 'shoulders', name: 'Shoulders', muscles: ['front-delts', 'side-delts', 'rear-delts', 'rotator-cuff', 'upper-traps', 'serratus'] },
  { id: 'arms', name: 'Arms', muscles: ['biceps', 'triceps', 'forearms', 'wrist-flexors'] },
  { id: 'core', name: 'Core', muscles: ['abs', 'obliques', 'deep-core', 'hip-flexors', 'lower-back'] },
  { id: 'legs', name: 'Legs', muscles: ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'tibialis'] },
  // mobility picks from the mobility and flexibility branches instead of by muscle
  { id: 'mobility', name: 'Mobility', muscles: [] },
];
const MOBILITY_BRANCHES = ['mobility', 'flex'];

export type Goal = { kind: 'skill'; skillId: string } | { kind: 'muscles'; groups: GroupId[] };

export interface WorkoutExercise {
  key: string;
  kind: 'step' | 'drill';
  name: string;
  skillId: string;
  skillName: string;
  stepId?: string;
  sets: number;
  /** per set: seconds for holds, reps otherwise; 'max' = as many as you can with good form */
  amount: number | 'max';
  unit: 's' | 'reps';
  perSide: boolean;
  restSecs: number;
  pose: string;
  muscles: MuscleId[];
  how?: string;
  /** the dose as the course writes it */
  dose?: string;
}

export interface Workout {
  id: string;
  createdAt: string;
  name: string;
  minutes: number;
  goal: Goal;
  /** tier 0–6 */
  level: number;
  warmup: 'full' | 'short';
  /** number of after-training stretches */
  cooldown: number;
  blocks: { title: 'Skill' | 'Strength'; exercises: WorkoutExercise[] }[];
  /** why the plan looks the way it does (locked skill, nothing found, …) */
  notes: string[];
}

export const MINUTES = [10, 15, 20, 30, 45, 60];

// ------------------------------------------------------------------ doses

interface Dose {
  sets: number;
  amount: number | 'max';
  unit: 's' | 'reps';
  perSide: boolean;
}

const pickRange = (lo: number, hi: number | undefined, high: boolean) => (hi === undefined ? lo : high ? Math.round((lo + hi) / 2) : lo);

/** read "3 x 20-30 s", "3x12 per side", "1-2 min before…", "30 taps", "3 max hangs" into sets and amounts */
export function parseDose(dose: string, high = false, name = ''): Dose {
  const d = dose.toLowerCase();
  const perSide = /\b(per|each) (side|leg|arm|way|direction)\b|\beach\b(?! session)/.test(d);
  const sxa = d.match(/(\d+)(?:\s*-\s*(\d+))?\s*[x×]\s*(\d+)(?:\s*-\s*(\d+))?\s*(s|sec|secs|seconds|min|minutes?)?\b/);
  if (sxa) {
    const sets = Math.min(5, pickRange(+sxa[1], sxa[2] ? +sxa[2] : undefined, high));
    let amount = pickRange(+sxa[3], sxa[4] ? +sxa[4] : undefined, high);
    const unit = sxa[5] ? 's' : 'reps';
    if (sxa[5]?.startsWith('min')) amount *= 60;
    return { sets, amount, unit, perSide };
  }
  const maxSets = d.match(/^(\d+)\s+(?:max|sets? to failure)/);
  if (maxSets || /\bmax\b|failure/.test(d)) {
    const hold = /\b(hang|hangs|hold|holds|plank|sit)\b/.test(`${name.toLowerCase()} ${d}`);
    return { sets: Math.min(3, maxSets ? +maxSets[1] : 2), amount: 'max', unit: hold ? 's' : 'reps', perSide };
  }
  const rounds = d.match(/(\d+)(?:\s*-\s*(\d+))?\s*rounds?/);
  const timed = d.match(/(?:about\s+)?(\d+)(?:\s*-\s*(\d+))?\s*(s|sec|secs|seconds|min|minutes?|minute)\b/);
  if (timed) {
    let amount = pickRange(+timed[1], timed[2] ? +timed[2] : undefined, high);
    if (timed[3].startsWith('min')) amount *= 60;
    return { sets: rounds ? Math.min(4, +rounds[1]) : 1, amount: Math.min(amount, 120), unit: 's', perSide };
  }
  const reps = d.match(/^(?:about\s+)?(\d+)/);
  if (reps) return { sets: rounds ? Math.min(4, +rounds[1]) : 1, amount: Math.min(+reps[1], 30), unit: 'reps', perSide };
  return { sets: 3, amount: 8, unit: 'reps', perSide };
}

/** seconds one exercise takes: work, rests between sets, and the change to the next exercise */
export function exerciseSecs(e: Pick<WorkoutExercise, 'sets' | 'amount' | 'unit' | 'perSide' | 'restSecs'> & { tempo?: number }): number {
  const n = e.amount === 'max' ? (e.unit === 's' ? 30 : 10) : e.amount;
  const work = (e.unit === 's' ? n : n * (e.tempo ?? 3) + 5) * (e.perSide ? 2 : 1);
  // the rest after the last set doubles as the change to the next exercise, at most a minute
  return e.sets * work + (e.sets - 1) * e.restSecs + Math.min(60, e.restSecs);
}

// ------------------------------------------------------------------ building

/** a stable random number per seed and key, for "regenerate" */
function jitter(seed: number, key: string) {
  let h = seed ^ 0x9e3779b9;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x85ebca6b);
  h ^= h >>> 13;
  return ((h >>> 0) % 1000) / 1000;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
// motion ids are checked by research/tools/validate.ts; the player falls back to a standing figure
const fallbackPose = (s: Skill) => s.pose ?? 'stand';

function stepExercise(s: Skill, st: Step): WorkoutExercise {
  const b = st.benchmark;
  const unit = b.kind === 'hold' ? 's' : 'reps';
  return {
    key: `step:${st.id}`,
    kind: 'step',
    name: st.name,
    skillId: s.id,
    skillName: s.name,
    stepId: st.id,
    sets: Math.max(1, Math.min(5, b.sets)),
    amount: b.target,
    unit,
    perSide: !!b.perSide,
    // technique attempts need less rest than strength sets, strength more than holds
    restSecs: b.kind === 'clean' ? 60 : b.kind === 'hold' ? 90 : 120,
    pose: st.pose ?? fallbackPose(s),
    muscles: s.muscles.primary,
    how: st.how,
  };
}

function drillExercise(s: Skill, d: Drill, i: number, high: boolean): WorkoutExercise {
  const dose = parseDose(d.dose, high, d.name);
  return {
    key: `drill:${s.id}:${i}`,
    kind: 'drill',
    name: d.name,
    skillId: s.id,
    skillName: s.name,
    sets: dose.sets,
    amount: dose.amount,
    unit: dose.unit,
    perSide: dose.perSide,
    restSecs: dose.unit === 's' ? 60 : 75,
    pose: d.pose ?? fallbackPose(s),
    muscles: d.muscles,
    how: d.why,
    dose: d.dose,
  };
}

/** seconds an exercise takes in the workout (technique reps are slower: walk back, reset) */
export const exerciseTime = (e: WorkoutExercise) => exerciseSecs({ ...e, tempo: e.unit === 'reps' && e.restSecs === 60 ? 10 : 3 });
const secsOf = exerciseTime;

export interface BuildInput {
  minutes: number;
  goal: Goal;
  level: number;
  progress: ProgressView;
  /** change it to get a different mix of exercises */
  seed?: number;
}

export function buildWorkout({ minutes, goal, level, progress, seed = 1 }: BuildInput): Workout {
  const notes: string[] = [];
  const warm = minutes >= 20 ? 'full' : 'short';
  const warmSecs = warm === 'full' ? 300 : 150;
  const cooldown = minutes >= 30 ? 5 : minutes >= 20 ? 3 : 2;
  const coolSecs = stretchItems('after', undefined, cooldown).reduce((t, i) => t + (i.secs ?? 0), 0) || cooldown * 45;
  let budget = minutes * 60 - warmSecs - coolSecs;

  const used = new Set<string>();
  const skillBlock: WorkoutExercise[] = [];
  const strength: WorkoutExercise[] = [];
  const take = (e: WorkoutExercise, into: WorkoutExercise[], force = false) => {
    const id = norm(e.name);
    if (used.has(id)) return false;
    const t = secsOf(e);
    if (!force && t > budget + 45) return false;
    used.add(id);
    into.push(e);
    budget -= t;
    return true;
  };

  let targets: Set<MuscleId>;
  let mobility = false;
  let focus: Skill | undefined;

  if (goal.kind === 'skill') {
    focus = skillById(goal.skillId);
    if (!focus) return { ...emptyWorkout(minutes, goal, level), notes: ['That skill does not exist any more. Pick another one.'] };
    targets = new Set(focus.muscles.primary);
    const state = skillState(focus, progress);
    const order: Skill[] = [];
    if (state === 'locked') {
      const missing = focus.prereqs.map((id) => skillById(id)).filter((s): s is Skill => !!s && !isMastered(s, progress));
      notes.push(`${focus.name} is still locked. This workout trains what unlocks it: ${missing.map((s) => s.name).join(', ')}.`);
      order.push(...missing);
    } else order.push(focus);
    if (state === 'mastered') notes.push(`You have ${focus.name} already. This workout keeps it sharp with its last step.`);
    for (const s of order.slice(0, 2)) {
      const st = currentStep(s, progress) ?? s.steps[s.steps.length - 1];
      if (st) take(stepExercise(s, st), skillBlock, skillBlock.length === 0);
    }
    // the focus skill's own drills first, in the order the course lists them
    for (const s of order) s.conditioning.forEach((d, i) => take(drillExercise(s, d, i, level >= s.tier), strength));
  } else {
    const groups = goal.groups.length ? goal.groups : (['chest', 'back', 'core', 'legs'] as GroupId[]);
    mobility = groups.includes('mobility');
    targets = new Set(GROUPS.filter((g) => groups.includes(g.id)).flatMap((g) => g.muscles));
  }

  // everything else: steps and drills that hit the target muscles at your level
  type Cand = { e: WorkoutExercise; score: number; groups: GroupId[] };
  const cands: Cand[] = [];
  const groupsOf = (ms: MuscleId[], s: Skill) => {
    const g = GROUPS.filter((gr) => gr.muscles.some((m) => ms.includes(m))).map((gr) => gr.id);
    if (MOBILITY_BRANCHES.includes(s.branch)) g.push('mobility');
    return g;
  };
  const path: PathId | null = focus ? focus.path : null;
  for (const s of SKILLS) {
    if (s === focus) continue;
    const mobBranch = MOBILITY_BRANCHES.includes(s.branch);
    // muscle goals train strength; the gymnastics tree only adds its flexibility work, and only when asked
    if (goal.kind === 'muscles' && s.path === 'gym' && !mobBranch) continue;
    if (goal.kind === 'muscles' && mobBranch && !mobility) continue;
    if (path && s.path !== path && !MOBILITY_BRANCHES.includes(s.branch)) continue;
    const state = skillState(s, progress);
    if (s.tier > level + 1) continue;
    const mob = mobility && MOBILITY_BRANCHES.includes(s.branch);
    const prim = s.muscles.primary.filter((m) => targets.has(m)).length;
    const sec = s.muscles.secondary.filter((m) => targets.has(m)).length;
    const fit = prim * 2 + sec + (mob ? 4 : 0);
    if (fit === 0) continue;
    const near = -Math.abs(s.tier - level) * 1.5;
    if (state !== 'locked' && state !== 'mastered' && goal.kind === 'muscles') {
      const st = currentStep(s, progress);
      if (st && (s.risk ?? 'low') !== 'high') {
        cands.push({ e: stepExercise(s, st), score: fit * 1.5 + near + (state === 'active' ? 3 : 1) + jitter(seed, st.id) * 3, groups: groupsOf(s.muscles.primary, s) });
      }
    }
    s.conditioning.forEach((d, i) => {
      const hit = d.muscles.filter((m) => targets.has(m)).length + (mob ? 2 : 0);
      if (hit === 0) return;
      // added load is for people past the basics
      if (level < 3 && /weighted|weight plate|loaded|backpack|\bkg\b/i.test(`${d.name} ${d.dose}`)) return;
      cands.push({ e: drillExercise(s, d, i, level >= s.tier), score: hit * 2 + near + jitter(seed, `${s.id}:${i}`) * 3, groups: groupsOf(d.muscles, s) });
    });
  }
  cands.sort((a, b) => b.score - a.score);

  // muscle goals: up to two skill steps first, from different branches
  if (goal.kind === 'muscles') {
    const branches = new Set<string>();
    for (const c of cands) {
      if (skillBlock.length >= (minutes >= 30 ? 2 : 1)) break;
      if (c.e.kind !== 'step') continue;
      const br = skillById(c.e.skillId)?.branch ?? '';
      if (branches.has(br)) continue;
      if (take(c.e, skillBlock)) branches.add(br);
    }
  }

  // then drills, taking turns between the target groups so every group gets work
  const wanted: GroupId[] = goal.kind === 'muscles' ? (goal.groups.length ? goal.groups : ['chest', 'back', 'core', 'legs']) : [];
  let turn = 0;
  for (let guard = 0; budget > 60 && guard < 400; guard++) {
    const g = wanted.length ? wanted[turn++ % wanted.length] : null;
    const pick = cands.find((c) => c.e.kind === 'drill' && !used.has(norm(c.e.name)) && (!g || c.groups.includes(g)) && secsOf(c.e) <= budget + 45);
    const any = pick ?? cands.find((c) => c.e.kind === 'drill' && !used.has(norm(c.e.name)) && secsOf(c.e) <= budget + 45);
    if (!any) break;
    take(any.e, strength);
  }

  if (skillBlock.length + strength.length === 0) notes.push('Nothing at this level matches. Try a higher level or other muscle groups.');

  const goalName =
    goal.kind === 'skill'
      ? (focus?.name ?? 'Skill')
      : goal.groups.length
        ? GROUPS.filter((g) => goal.groups.includes(g.id)).map((g) => g.name).join(' + ')
        : 'Full body';
  return {
    id: `w${Date.now().toString(36)}${Math.floor(jitter(seed, 'id') * 1e4).toString(36)}`,
    createdAt: new Date().toISOString(),
    name: `${goalName} · ${minutes} min`,
    minutes,
    goal,
    level,
    warmup: warm,
    cooldown,
    blocks: [
      ...(skillBlock.length ? [{ title: 'Skill' as const, exercises: skillBlock }] : []),
      ...(strength.length ? [{ title: 'Strength' as const, exercises: strength }] : []),
    ],
    notes,
  };
}

function emptyWorkout(minutes: number, goal: Goal, level: number): Workout {
  return { id: 'empty', createdAt: new Date().toISOString(), name: 'Workout', minutes, goal, level, warmup: 'full', cooldown: 3, blocks: [], notes: [] };
}

/** the workout as one list for the routine player: warm-up, every set and rest, cool-down */
export function workoutItems(w: Workout): RoutineItem[] {
  const items: RoutineItem[] = [...warmupItems('Warm-up', w.warmup === 'full' ? 1 : 0.5)];
  const all = w.blocks.flatMap((b) => b.exercises.map((e) => ({ e, block: b.title })));
  all.forEach(({ e, block }, ei) => {
    for (let s = 1; s <= e.sets; s++) {
      const side = e.perSide ? ' each side' : '';
      const amount = e.amount === 'max' ? (e.unit === 's' ? 'max hold' : 'max reps') : e.unit === 's' ? `${e.amount} s` : `${e.amount} reps`;
      const target = `Set ${s} of ${e.sets} · ${amount}${side}`;
      const base = { name: e.name, target, how: e.how, why: e.kind === 'step' ? `Step of ${e.skillName}` : `Drill for ${e.skillName}`, pose: e.pose, muscles: e.muscles, block };
      if (e.unit === 's' && e.amount !== 'max') {
        const secs = e.amount * (e.perSide ? 2 : 1);
        items.push({ ...base, key: `${e.key}#${s}`, secs, switchAt: e.perSide ? e.amount : undefined });
      } else {
        const n = e.amount === 'max' ? 'max' : e.amount;
        items.push({ ...base, key: `${e.key}#${s}`, count: { n, unit: e.unit === 's' ? 'hold' : e.perSide ? 'each side' : 'reps' }, est: exerciseTime({ ...e, sets: 1, restSecs: 0 }) });
      }
      const lastOfAll = ei === all.length - 1 && s === e.sets;
      if (!lastOfAll) items.push({ key: `${e.key}#${s}-rest`, name: 'Rest', secs: s === e.sets ? Math.min(60, e.restSecs) : e.restSecs, rest: true, pose: 'stand', muscles: [], block });
    }
  });
  items.push(...stretchItems('after', 'Cool-down', w.cooldown));
  return items;
}

export const workoutExercises = (w: Workout) => w.blocks.flatMap((b) => b.exercises);
