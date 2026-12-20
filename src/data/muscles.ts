import type { MuscleId } from './types';

export interface MuscleInfo {
  id: MuscleId;
  name: string;
  /** what this muscle does for bodyweight skills, plain words */
  role: string;
  /** body-map shapes that light up for it */
  regions: string[];
}

export const MUSCLES: Record<MuscleId, MuscleInfo> = {
  'wrist-flexors': { id: 'wrist-flexors', name: 'Wrists', role: 'Take your bodyweight in every handstand, planche and handspring.', regions: ['forearm-f-l', 'forearm-f-r'] },
  forearms: { id: 'forearms', name: 'Forearms & grip', role: 'Grip the bar and lock the wrist.', regions: ['forearm-f-l', 'forearm-f-r', 'forearm-b-l', 'forearm-b-r'] },
  biceps: { id: 'biceps', name: 'Biceps', role: 'Bend the elbow under load; protect straight-arm holds.', regions: ['biceps-l', 'biceps-r'] },
  triceps: { id: 'triceps', name: 'Triceps', role: 'Lock out every push and hold the elbow straight.', regions: ['triceps-l', 'triceps-r'] },
  'front-delts': { id: 'front-delts', name: 'Front shoulders', role: 'Lean you over your hands: planche, handstand, push-ups.', regions: ['fdelt-l', 'fdelt-r'] },
  'side-delts': { id: 'side-delts', name: 'Side shoulders', role: 'Stabilise the shoulder overhead.', regions: ['sdelt-l', 'sdelt-r'] },
  'rear-delts': { id: 'rear-delts', name: 'Rear shoulders', role: 'Pull the arm back: levers, rows.', regions: ['rdelt-l', 'rdelt-r'] },
  'rotator-cuff': { id: 'rotator-cuff', name: 'Rotator cuff', role: 'Keeps the shoulder joint centred under load.', regions: ['cuff-l', 'cuff-r'] },
  'upper-traps': { id: 'upper-traps', name: 'Upper traps', role: 'Shrug and elevate: the key to a stacked handstand.', regions: ['utrap-f-l', 'utrap-f-r', 'utrap-b'] },
  'lower-traps': { id: 'lower-traps', name: 'Lower traps', role: 'Pull the shoulder blades down: front lever, pull-ups.', regions: ['ltrap'] },
  serratus: { id: 'serratus', name: 'Serratus', role: 'Push the shoulder blades apart: planche protraction.', regions: ['serratus-l', 'serratus-r'] },
  rhomboids: { id: 'rhomboids', name: 'Rhomboids', role: 'Squeeze the shoulder blades together.', regions: ['rhomb-l', 'rhomb-r'] },
  lats: { id: 'lats', name: 'Lats', role: 'The engine of pulling and every lever.', regions: ['lat-l', 'lat-r'] },
  pecs: { id: 'pecs', name: 'Chest', role: 'Push and hug: push-ups, dips, planche.', regions: ['pec-l', 'pec-r'] },
  abs: { id: 'abs', name: 'Abs', role: 'Hollow position, compression and tuck speed in flips.', regions: ['abs'] },
  obliques: { id: 'obliques', name: 'Obliques', role: 'Rotate and resist rotation: twists, flags.', regions: ['obl-l', 'obl-r'] },
  'deep-core': { id: 'deep-core', name: 'Deep core', role: 'Keeps the body one rigid piece.', regions: ['abs', 'lowback'] },
  'hip-flexors': { id: 'hip-flexors', name: 'Hip flexors', role: 'Lift the legs: L-sit, V-sit, tuck.', regions: ['hipflex-l', 'hipflex-r'] },
  'lower-back': { id: 'lower-back', name: 'Lower back', role: 'Arch and extend: back lever, bridges, landings.', regions: ['lowback'] },
  glutes: { id: 'glutes', name: 'Glutes', role: 'Jump power and a straight line in levers.', regions: ['glute-l', 'glute-r'] },
  quads: { id: 'quads', name: 'Quads', role: 'Jump, land and squat.', regions: ['quad-l', 'quad-r'] },
  hamstrings: { id: 'hamstrings', name: 'Hamstrings', role: 'Pike flexibility and hip extension.', regions: ['ham-l', 'ham-r'] },
  adductors: { id: 'adductors', name: 'Inner thighs', role: 'Straddle shapes and middle splits.', regions: ['add-l', 'add-r'] },
  calves: { id: 'calves', name: 'Calves', role: 'The last push off the floor in every jump.', regions: ['calf-l', 'calf-r'] },
  tibialis: { id: 'tibialis', name: 'Shins', role: 'Absorb landings and protect the knee.', regions: ['tib-l', 'tib-r'] },
  neck: { id: 'neck', name: 'Neck', role: 'Holds the head safe in rolls and headstands.', regions: ['neck-f', 'neck-b'] },
};

export const MUSCLE_IDS = Object.keys(MUSCLES) as MuscleId[];

/** loose names from research notes → canonical ids */
export const MUSCLE_ALIASES: Record<string, MuscleId> = {
  'wrist flexors': 'wrist-flexors',
  wrists: 'wrist-flexors',
  forearms: 'forearms',
  grip: 'forearms',
  biceps: 'biceps',
  triceps: 'triceps',
  'front deltoids': 'front-delts',
  'side deltoids': 'side-delts',
  'rear deltoids': 'rear-delts',
  'rotator cuff': 'rotator-cuff',
  'upper traps': 'upper-traps',
  'lower traps': 'lower-traps',
  'serratus anterior': 'serratus',
  rhomboids: 'rhomboids',
  lats: 'lats',
  pecs: 'pecs',
  'upper chest': 'pecs',
  'rectus abdominis': 'abs',
  core: 'deep-core',
  obliques: 'obliques',
  'transverse abdominis': 'deep-core',
  'hip flexors': 'hip-flexors',
  'lower back': 'lower-back',
  glutes: 'glutes',
  quads: 'quads',
  hamstrings: 'hamstrings',
  adductors: 'adductors',
  calves: 'calves',
  tibialis: 'tibialis',
  neck: 'neck',
};
