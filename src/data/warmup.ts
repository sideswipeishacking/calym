import type { Turn } from '../lib/beats';
import type { MuscleId, SourceRef } from './types';

export interface WarmupMove {
  id: string;
  name: string;
  secs: number;
  how: string;
  why: string;
  pose: string;
  muscles: MuscleId[];
  /** what changes halfway */
  turn?: Turn;
}

/**
 * The universal warm-up, five minutes of movement: pulse up, then joints top to bottom, then spine and hips,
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
    turn: { say: 'Other direction', names: ['Backward circles', 'Forward circles'], play: 'reverse' },
    how: 'Start with small circles and let them grow until your arms brush your ears.',
    why: 'Takes the shoulder through its whole range before you hang, push or land on your hands.',
    pose: 'arm-circles-grow',
    muscles: ['front-delts', 'side-delts', 'rear-delts', 'rotator-cuff'],
  },
  {
    id: 'neck',
    name: 'Slow neck rolls',
    secs: 30,
    turn: { say: 'Other direction', names: ['One way round', 'The other way'], play: 'reverse' },
    how: 'Tuck the chin, roll the ear toward the shoulder and around, slowly. Never force the back of the neck.',
    why: 'Headstands, rolls and flips all load the neck; it should never be the cold part.',
    pose: 'neck-rolls',
    muscles: ['neck', 'upper-traps'],
  },
  {
    id: 'wrist-circles',
    name: 'Wrist circles',
    secs: 30,
    turn: { say: 'Other direction', names: ['One way round', 'The other way'], play: 'reverse' },
    how: 'Hold your hands out and circle the wrists, first with fingers spread, then with closed fists.',
    why: 'Every handstand, planche and handspring puts your full weight through the wrists.',
    pose: 'wrist-circles',
    muscles: ['wrist-flexors', 'forearms'],
  },
  {
    id: 'wrist-rocks',
    name: 'Wrist rocks on all fours',
    secs: 30,
    turn: {
      say: 'Turn your hands',
      names: ['Fingers forward', 'Fingers to your knees'],
      pose: 'wrist-rocks-fingers-back',
      how: 'Hands flat, fingers pointing at your knees: ease your weight back a little and return. Gently, this one is felt quickly.',
    },
    how: 'Hands flat under the shoulders, fingers forward: rock your shoulders past your wrists and back.',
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
    id: 'scap',
    name: 'Scap push-ups',
    secs: 20,
    how: 'In a plank with straight arms, let the chest sink between your shoulders, then push the floor away until your upper back rounds. The elbows never bend.',
    why: 'Switches on the shoulder blades, which carry every push, hang and handstand.',
    pose: 'scapula-pushup',
    muscles: ['serratus', 'front-delts', 'abs'],
  },
  {
    id: 'hollow',
    name: 'Hollow hold',
    secs: 20,
    how: 'Lie on your back, press the lower back into the floor and lift the legs and shoulders, arms overhead. Bend the knees if your back comes up.',
    why: 'Teaches the tight body line you need for handstands, levers and flips.',
    pose: 'hollow',
    muscles: ['abs', 'deep-core', 'hip-flexors'],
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

/** the moves that matter most when there is little time */
const SHORT = ['jog', 'arms', 'wrist-rocks', 'squat-calf'];
const MIDDLE = ['jog', 'arms', 'wrist-rocks', 'cat-cow', 'kicks', 'squat-calf', 'scap'];
/** the warm-up inside a workout of this length: fewer moves, never shorter ones */
export const warmupFor = (minutes: number) =>
  minutes >= 45 ? WARMUP : WARMUP.filter((m) => (minutes >= 30 ? MIDDLE : SHORT).includes(m.id));
