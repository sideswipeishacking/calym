import type { MuscleId, SourceRef } from './types';

export interface WarmupMove {
  id: string;
  name: string;
  secs: number;
  how: string;
  why: string;
  pose: string;
  muscles: MuscleId[];
  /** switch sides / directions halfway */
  switchAt?: number;
}

/**
 * The universal 5-minute warm-up: pulse up, then joints top to bottom, then spine and hips,
 * then switch on the shoulders and core. Built from what the creators do before training
 * (light cardio, arm and wrist circles, neck rolls, crunch-and-arch, leg kicks, calf prep).
 */
export const WARMUP: WarmupMove[] = [
  {
    id: 'jog',
    name: 'Jog in place',
    secs: 30,
    how: 'Light jog on the spot, shaking the arms loose. Finish with a few quick bounces on the balls of your feet.',
    why: 'Raises your heart rate and body temperature so muscles and tendons stretch instead of snag.',
    pose: 'jog',
    muscles: ['calves', 'quads', 'hip-flexors'],
  },
  {
    id: 'arms',
    name: 'Arm circles, small to big',
    secs: 30,
    switchAt: 15,
    how: 'Start with small circles and let them grow until your arms brush your ears. Switch direction halfway.',
    why: 'Takes the shoulder through its whole range before you hang, push or land on your hands.',
    pose: 'arm-circles',
    muscles: ['front-delts', 'side-delts', 'rear-delts', 'rotator-cuff'],
  },
  {
    id: 'neck',
    name: 'Slow neck rolls',
    secs: 30,
    switchAt: 15,
    how: 'Tuck the chin, roll the ear toward the shoulder and around, slowly. Never force the back of the neck. Switch direction halfway.',
    why: 'Headstands, rolls and flips all load the neck; it should never be the cold part.',
    pose: 'neck-rolls',
    muscles: ['neck', 'upper-traps'],
  },
  {
    id: 'wrist-circles',
    name: 'Wrist circles',
    secs: 30,
    switchAt: 15,
    how: 'Interlace or hold your hands out and circle the wrists, first with fingers spread, then with closed fists. Both directions.',
    why: 'Every handstand, planche and handspring puts your full weight through the wrists.',
    pose: 'wrist-circles',
    muscles: ['wrist-flexors', 'forearms'],
  },
  {
    id: 'wrist-rocks',
    name: 'Wrist rocks on all fours',
    secs: 30,
    switchAt: 15,
    how: 'Hands flat under the shoulders, fingers forward: rock your shoulders past your wrists and back. Halfway, turn the fingers to face your knees and rock gently.',
    why: 'Loads the wrist in the bent position it meets in handstands and lean work, gradually.',
    pose: 'wrist-rocks',
    muscles: ['wrist-flexors', 'forearms', 'front-delts'],
  },
  {
    id: 'wall-slides',
    name: 'Overhead reach and shoulder opener',
    secs: 30,
    how: 'Back against a wall (or lying down), elbows bent, slide the arms up overhead while keeping them in contact, then back down. Slow.',
    why: 'Opens the overhead position you need for a straight handstand and for reaching back in flips.',
    pose: 'wall-slides',
    muscles: ['lower-traps', 'serratus', 'lats'],
  },
  {
    id: 'cat-cow',
    name: 'Crunch and arch',
    secs: 30,
    how: 'On all fours, round your back up like a cat while pushing the floor away, then let the chest sink and look forward. Move with your breath.',
    why: 'Wakes up the spine in both directions: rounding for rolls and hollow shapes, arching for bridges and back flips.',
    pose: 'quadruped',
    muscles: ['lower-back', 'abs', 'serratus'],
  },
  {
    id: 'kicks',
    name: 'Opposite hand-to-foot kicks',
    secs: 30,
    how: 'Walk or stand tall and swing one straight leg up toward the opposite hand, alternating sides. Start low and raise the kick as you loosen up.',
    why: 'Dynamic hamstring and hip stretch: the range for pike, L-sit and tucking in the air.',
    pose: 'kick',
    muscles: ['hamstrings', 'hip-flexors', 'glutes'],
  },
  {
    id: 'squat-calf',
    name: 'Deep squat to calf raise',
    secs: 30,
    how: 'Sink into a deep squat with heels down, pause, stand up and rise onto your toes. Smooth and controlled.',
    why: 'Prepares knees, ankles and Achilles for jumping and landing.',
    pose: 'squat-calf-raise',
    muscles: ['quads', 'glutes', 'calves', 'adductors'],
  },
  {
    id: 'scap-hollow',
    name: 'Scap push-ups into a hollow hold',
    secs: 30,
    switchAt: 15,
    how: 'In a plank, keep the arms straight and let the chest sink between the shoulders, then push the floor away; 15 seconds. Roll onto your back and hold a hollow body for the rest.',
    why: 'Switches on the shoulder blades and the core so the first real set feels solid, and teaches the tight body you need before any flip.',
    pose: 'scap-hollow',
    muscles: ['serratus', 'abs', 'deep-core', 'front-delts'],
  },
];

export const WARMUP_SOURCES: SourceRef[] = [
  { creator: 'focusedlucas', platform: 'yt', id: '8Qt9XY2K_yY', title: 'Warm-up before flips: cardio, arm circles, neck and wrists' },
  { creator: 'focusedlucas', platform: 'yt', id: 'rsRaPGZ275k', title: 'Wrist routine: open-hand and fist circles, gentle stretches' },
  { creator: 'focusedlucas', platform: 'yt', id: 'Uall-ZtRr7w', title: 'Shoulder range of motion against the wall' },
  { creator: 'focusedlucas', platform: 'yt', id: 'c7e_8m5J3ks', title: 'Opposite-leg-to-arm kicks' },
  { creator: 'focusedlucas', platform: 'yt', id: 'YZWBPTaahHU', title: 'Calf and Achilles prep before ground work' },
  { creator: 'gravitydefiancex', platform: 'ig', id: 'DfbyfA3OHmI', title: 'Beginner routine that opens with a 5-minute dynamic warm-up' },
];

export const WARMUP_TOTAL = WARMUP.reduce((s, m) => s + m.secs, 0);
