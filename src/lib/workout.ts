import { ALTERNATING, DRILL_NEEDS } from '../data/exercises';
import { SKILLS, skillById } from '../data/skills';
import type { Drill, MuscleId, PathId, Skill, Step } from '../data/types';
import { planSecs, SWITCH_SECS, type RoutineItem, type Turn } from './beats';
import { currentStep, isMastered, skillState, type ProgressView } from './progression';
import { stretchItems, warmupItems } from './routines';

/**
 * The workout builder: a warm-up, a skill block (the steps you are working on), a strength
 * block (drills and steps you have for the same muscles) and a cool-down, sized to the time you have.
 * It only uses exercises you have learned: steps you passed, the step you are on, and drills of open skills.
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
  /** a step you have already passed, used as strength work */
  known?: boolean;
}

export interface Workout {
  id: string;
  createdAt: string;
  name: string;
  minutes: number;
  goal: Goal;
  /** tier 0–6 */
  level: number;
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
  const perSide = /\b(per|each) (side|leg|arm|way|direction)\b/.test(d);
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

/** the set stops in the middle to change sides (in alternating exercises every rep changes them) */
const splits = (e: Pick<WorkoutExercise, 'perSide' | 'pose'>) => e.perSide && !ALTERNATING.has(e.pose);

/** seconds of one set, both sides and the switch included */
function setSecs(e: WorkoutExercise): number {
  const n = e.amount === 'max' ? (e.unit === 's' ? 30 : 10) : e.amount;
  // technique reps are slower: walk back, reset
  const tempo = e.unit === 'reps' && e.restSecs === 60 ? 10 : 3;
  return (e.unit === 's' ? n : n * tempo + 5) * (e.perSide ? 2 : 1);
}

/** the rest after the last set doubles as the change to the next exercise, at most a minute */
const changeSecs = (e: WorkoutExercise) => Math.min(60, e.restSecs);

/** seconds an exercise takes in the workout: work, switches, rests between sets and the change to the next one */
export const exerciseTime = (e: WorkoutExercise) =>
  e.sets * (setSecs(e) + (splits(e) ? SWITCH_SECS : 0)) + (e.sets - 1) * e.restSecs + changeSecs(e);

// ------------------------------------------------------------------ what you have learned

/** this step is yours, or the one you are learning right now */
function hasStep(s: Skill, index: number, p: ProgressView): boolean {
  const st = s.steps[index];
  if (!st) return false;
  if (isMastered(s, p) || p.passed[st.id]) return true;
  return skillState(s, p) !== 'locked' && currentStep(s, p) === st;
}

/** motion id → the steps of the tree that use it */
const STEPS_OF_CLIP = new Map<string, { skill: Skill; index: number }[]>();
for (const skill of SKILLS)
  skill.steps.forEach((st, index) => {
    if (st.pose) STEPS_OF_CLIP.set(st.pose, [...(STEPS_OF_CLIP.get(st.pose) ?? []), { skill, index }]);
  });

/** a drill is open when its skill is, and when it does not ask for another skill you do not have yet */
function hasDrill(s: Skill, d: Drill, p: ProgressView): boolean {
  if (skillState(s, p) === 'locked') return false;
  if (!d.pose) return true;
  const [id, step] = (DRILL_NEEDS[d.pose] ?? '').split('#');
  const need = skillById(id);
  if (!need) {
    const steps = STEPS_OF_CLIP.get(d.pose);
    return !steps || steps.some((x) => hasStep(x.skill, x.index, p));
  }
  return step ? hasStep(need, Number(step) - 1, p) : isMastered(need, p);
}

/** the hardest level with open skills; higher ones open as you go */
export const openLevel = (path: PathId, p: ProgressView) =>
  SKILLS.reduce((t, s) => (s.path === path && skillState(s, p) !== 'locked' ? Math.max(t, s.tier) : t), 0);

/** what to train for a locked skill: the open skills that lead to it, the closest first */
function wayTo(s: Skill, p: ProgressView): Skill[] {
  const found: Skill[] = [];
  let row = [s];
  const seen = new Set([s.id]);
  while (row.length) {
    const next: Skill[] = [];
    for (const id of row.flatMap((x) => x.prereqs)) {
      const pre = skillById(id);
      if (!pre || seen.has(id) || isMastered(pre, p)) continue;
      seen.add(id);
      if (skillState(pre, p) === 'locked') next.push(pre);
      else found.push(pre);
    }
    row = next;
  }
  return found;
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

function stepExercise(s: Skill, st: Step, known = false): WorkoutExercise {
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
    known,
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

export interface BuildInput {
  minutes: number;
  goal: Goal;
  level: number;
  progress: ProgressView;
  /** change it to get a different mix of exercises */
  seed?: number;
  /** the break before each new move, as set in the player */
  breakSecs?: number;
}

const cooldownFor = (minutes: number) => (minutes >= 45 ? 5 : minutes >= 30 ? 4 : minutes >= 20 ? 3 : 2);
const listNames = (skills: Skill[]) => skills.map((s) => s.name).join(', ');

export function buildWorkout({ minutes, goal, level, progress, seed = 1, breakSecs = 15 }: BuildInput): Workout {
  const notes: string[] = [];
  const cooldown = cooldownFor(minutes);
  // the first exercise needs its own break; the later ones are counted with the exercise before
  let budget = minutes * 60 - planSecs(warmupItems(undefined, minutes), breakSecs) - planSecs(stretchItems('after', undefined, cooldown), breakSecs);

  const used = new Set<string>();
  const seen = (e: WorkoutExercise) => used.has(norm(e.name)) || used.has(e.pose);
  const skillBlock: WorkoutExercise[] = [];
  const strength: WorkoutExercise[] = [];
  const take = (e: WorkoutExercise, into: WorkoutExercise[], force = false) => {
    if (seen(e)) return false;
    const t = exerciseTime(e);
    if (!force && t > budget + 45) return false;
    used.add(norm(e.name)).add(e.pose);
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
      const way = wayTo(focus, progress);
      notes.push(`${focus.name} is still locked, so this workout trains what leads to it: ${listNames(way.slice(0, 3))}.`);
      order.push(...way);
    } else order.push(focus);
    if (state === 'mastered') notes.push(`You have ${focus.name} already. This workout keeps it sharp with its last step.`);
    for (const s of order.slice(0, 2)) {
      const st = currentStep(s, progress) ?? s.steps[s.steps.length - 1];
      if (st) take(stepExercise(s, st), skillBlock, skillBlock.length === 0);
    }
    // the focus skill's own drills first, in the order the course lists them
    for (const s of order.slice(0, 3))
      s.conditioning.forEach((d, i) => {
        if (hasDrill(s, d, progress)) take(drillExercise(s, d, i, level >= s.tier), strength);
      });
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
    if (state === 'locked' || s.tier > level + 1) continue;
    const mob = mobility && MOBILITY_BRANCHES.includes(s.branch);
    const prim = s.muscles.primary.filter((m) => targets.has(m)).length;
    const sec = s.muscles.secondary.filter((m) => targets.has(m)).length;
    const fit = prim * 2 + sec + (mob ? 4 : 0);
    if (fit === 0) continue;
    const near = -Math.abs(s.tier - level) * 1.5;
    if ((s.risk ?? 'low') !== 'high') {
      const st = currentStep(s, progress);
      if (st && goal.kind === 'muscles') {
        cands.push({ e: stepExercise(s, st), score: fit * 1.5 + near + (state === 'active' ? 3 : 1) + jitter(seed, st.id) * 3, groups: groupsOf(s.muscles.primary, s) });
      }
      // the last step you passed is good strength work
      const known = s.steps.filter((x) => progress.passed[x.id] || state === 'mastered').at(-1);
      if (known) cands.push({ e: stepExercise(s, known, true), score: fit * 1.2 + near + 1 + jitter(seed, `known:${known.id}`) * 3, groups: groupsOf(s.muscles.primary, s) });
    }
    s.conditioning.forEach((d, i) => {
      if (!hasDrill(s, d, progress)) return;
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
      if (c.e.kind !== 'step' || c.e.known) continue;
      const br = skillById(c.e.skillId)?.branch ?? '';
      if (branches.has(br)) continue;
      if (take(c.e, skillBlock)) branches.add(br);
    }
  }

  // then drills and steps you have, taking turns between the target groups so every group gets work
  const wanted: GroupId[] = goal.kind === 'muscles' ? (goal.groups.length ? goal.groups : ['chest', 'back', 'core', 'legs']) : [];
  let turn = 0;
  for (let guard = 0; budget > 60 && guard < 400; guard++) {
    const g = wanted.length ? wanted[turn++ % wanted.length] : null;
    const fits = (c: Cand) => (c.e.kind === 'drill' || c.e.known) && !seen(c.e) && exerciseTime(c.e) <= budget + 45;
    const pick = cands.find((c) => fits(c) && (!g || c.groups.includes(g))) ?? cands.find(fits);
    if (!pick) break;
    take(pick.e, strength);
  }
  // early on there are few exercises to choose from: more sets of the same ones fill the time
  const all = [...skillBlock, ...strength];
  for (let guard = 0; budget > 60 && guard < 40; guard++) {
    const e = all.filter((x) => x.sets < 5 && setSecs(x) + x.restSecs <= budget + 30).sort((a, b) => a.sets - b.sets)[0];
    if (!e) break;
    e.sets += 1;
    budget -= setSecs(e) + e.restSecs;
  }

  if (all.length === 0) notes.push('You have not unlocked an exercise for this yet. Pick other muscle groups or a skill.');
  else if (budget > 300) notes.push('This is everything you have unlocked for this goal, so it is shorter than you asked for. Passing steps adds more exercises.');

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
    cooldown,
    blocks: [
      ...(skillBlock.length ? [{ title: 'Skill' as const, exercises: skillBlock }] : []),
      ...(strength.length ? [{ title: 'Strength' as const, exercises: strength }] : []),
    ],
    notes,
  };
}

function emptyWorkout(minutes: number, goal: Goal, level: number): Workout {
  return { id: 'empty', createdAt: new Date().toISOString(), name: 'Workout', minutes, goal, level, cooldown: 3, blocks: [], notes: [] };
}

const DIRECTION = /\b(direction|way)\b/;
function turnOf(e: WorkoutExercise): Turn | undefined {
  if (!splits(e)) return undefined;
  const way = DIRECTION.test(e.dose?.toLowerCase() ?? '');
  return { say: way ? 'Other direction' : 'Switch sides', names: way ? ['One way', 'The other way'] : ['First side', 'Other side'], play: 'mirror' };
}

/** the workout as one list for the player: warm-up, every set with its rest, cool-down */
export function workoutItems(w: Workout): RoutineItem[] {
  const items = warmupItems('Warm-up', w.minutes);
  // the rest before the next set; the first exercise follows the warm-up after a normal break
  let rest: number | undefined;
  for (const b of w.blocks)
    for (const e of b.exercises) {
      const turn = turnOf(e);
      for (let s = 1; s <= e.sets; s++) {
        const from = e.kind === 'drill' ? `Drill for ${e.skillName}` : e.known ? `You have this step of ${e.skillName}` : `The step you are on in ${e.skillName}`;
        const base = { key: `${e.key}#${s}`, move: e.key, name: e.name, how: e.how, why: `${from}.`, pose: e.pose, muscles: e.muscles, block: b.title, turn, rest };
        const alternate = e.perSide && !turn;
        const secs = e.unit === 's' && e.amount !== 'max' ? e.amount * (e.perSide ? 2 : 1) : undefined;
        const each = turn ? ' each side' : '';
        const amount =
          e.amount === 'max' ? (e.unit === 's' ? 'as long as your form holds' : 'as many good reps as you can') : `${e.amount} ${e.unit === 's' ? 's' : e.amount === 1 ? 'rep' : 'reps'}${each}`;
        const target = `Set ${s} of ${e.sets}, ${alternate && e.unit === 'reps' ? `${e.amount === 'max' ? 'max' : e.amount} each side, alternating` : amount}`;
        items.push(
          secs !== undefined
            ? { ...base, target, secs }
            : {
                ...base,
                target,
                est: setSecs(e),
                count:
                  e.amount === 'max'
                    ? { n: 'Max', unit: e.unit === 's' ? 'hold' : 'reps' }
                    : { n: alternate ? e.amount * 2 : e.amount, unit: alternate ? 'in turn' : e.amount === 1 ? 'rep' : 'reps' },
              },
        );
        rest = s === e.sets ? changeSecs(e) : e.restSecs;
      }
    }
  const cool = stretchItems('after', 'Cool-down', w.cooldown);
  return [...items, ...cool.map((c, i) => (i === 0 ? { ...c, rest } : c))];
}

/**
 * A saved workout brought up to date: exercises you have not learned (or that left the course) are taken out,
 * and clips and instructions are the current ones.
 */
export function refreshWorkout(w: Workout, progress: ProgressView): { workout: Workout; removed: string[] } {
  const removed: string[] = [];
  const blocks = w.blocks
    .map((b) => ({
      ...b,
      exercises: b.exercises.flatMap((e): WorkoutExercise[] => {
        const s = skillById(e.skillId);
        if (e.kind === 'step') {
          const index = s?.steps.findIndex((x) => x.id === e.stepId) ?? -1;
          if (s && index >= 0 && hasStep(s, index, progress)) {
            const st = s.steps[index];
            return [{ ...e, name: st.name, how: st.how, pose: st.pose ?? e.pose, muscles: s.muscles.primary }];
          }
        } else {
          const d = s?.conditioning.find((x) => x.name === e.name);
          if (s && d && hasDrill(s, d, progress)) return [{ ...e, how: d.why, pose: d.pose ?? e.pose, muscles: d.muscles }];
        }
        removed.push(e.name);
        return [];
      }),
    }))
    .filter((b) => b.exercises.length > 0);
  return { workout: { ...w, blocks }, removed };
}

export const workoutExercises = (w: Workout) => w.blocks.flatMap((b) => b.exercises);
