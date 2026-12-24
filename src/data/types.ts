export type PathId = 'cali' | 'gym';

export type MuscleId =
  | 'wrist-flexors'
  | 'forearms'
  | 'biceps'
  | 'triceps'
  | 'front-delts'
  | 'side-delts'
  | 'rear-delts'
  | 'rotator-cuff'
  | 'upper-traps'
  | 'lower-traps'
  | 'serratus'
  | 'rhomboids'
  | 'lats'
  | 'pecs'
  | 'abs'
  | 'obliques'
  | 'deep-core'
  | 'hip-flexors'
  | 'lower-back'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves'
  | 'tibialis'
  | 'neck';

export type Equipment =
  | 'none'
  | 'floor-mat'
  | 'wall'
  | 'bar'
  | 'low-bar'
  | 'rings'
  | 'parallettes'
  | 'dip-bars'
  | 'chair'
  | 'box'
  | 'band'
  | 'trampoline'
  | 'crash-mat'
  | 'air-track'
  | 'partner';

export type CreatorId = 'gravitydefiancex' | 'focusedlucas' | 'yellowdude';

/** What you have to log to pass a step. `clean` = clean repetitions of a move (landings, kicks). */
export interface Benchmark {
  kind: 'hold' | 'reps' | 'clean';
  /** seconds for holds, reps otherwise — per set */
  target: number;
  sets: number;
  perSide?: boolean;
  note?: string;
  /** 'creator' = a number a creator gave; 'calym' = our standard where they gave none */
  from?: 'creator' | 'calym';
}

export interface Step {
  id: string;
  name: string;
  /** how to do it, in our own words */
  how: string;
  benchmark: Benchmark;
  /** motion id (src/anim/motions) for the explainer animation */
  pose?: string;
}

export interface Fix {
  name: string;
  dose?: string;
  why?: string;
}

/** A specific way people get stuck, and what to do about it. */
export interface Fault {
  problem: string;
  cause: string;
  fixes: Fix[];
  /** the step where this usually shows up */
  step?: string;
}

export interface Drill {
  name: string;
  dose: string;
  muscles: MuscleId[];
  why?: string;
  /** motion id (src/anim/motions) for its clip on the skill page and in workouts */
  pose?: string;
}

export interface SourceRef {
  creator: CreatorId;
  platform: 'yt' | 'ig';
  /** YouTube video id or Instagram shortcode */
  id: string;
  title: string;
  /** "mm:ss" */
  t?: string;
}

export interface Skill {
  id: string;
  path: PathId;
  branch: string;
  /** 0 = foundation … 6 = elite */
  tier: number;
  name: string;
  aka?: string[];
  summary: string;
  prereqs: string[];
  equipment: Equipment[];
  muscles: { primary: MuscleId[]; secondary: MuscleId[] };
  steps: Step[];
  faults: Fault[];
  cues: string[];
  safety: string[];
  conditioning: Drill[];
  sources: SourceRef[];
  pose?: string;
  risk?: 'low' | 'medium' | 'high';
}

export interface Branch {
  id: string;
  path: PathId;
  name: string;
  blurb: string;
  /** centre angle of the branch's sector on the star map, degrees, 0 = up */
  angle: number;
}

export interface PathInfo {
  id: PathId;
  name: string;
  tagline: string;
  ranks: string[];
}
