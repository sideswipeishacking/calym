import type { MuscleId, SourceRef } from './types';

/** One stretch in the stretching guide. Holds are gentle: about 6/10 effort, breathing slowly. */
export interface Stretch {
  id: string;
  name: string;
  /** total seconds on the timer (both sides together when perSide is true) */
  secs: number;
  /** switch sides halfway */
  perSide?: boolean;
  /** the side the clip shows first, then the other one, e.g. ["Right arm", "Left arm"] */
  sides?: [string, string];
  /** what to do, in one or two short sentences */
  how: string;
  /** where you should feel it */
  feel: string;
  muscles: MuscleId[];
  /** motion id (src/anim/motions) */
  pose: string;
}

export interface StretchRoutine {
  id: 'daily' | 'after';
  name: string;
  /** one line on when and why */
  summary: string;
  /** stretch ids in order */
  moves: string[];
}

export const STRETCHES: Stretch[] = [
  {
    id: 'neck-side',
    name: 'Neck side stretch',
    secs: 40,
    perSide: true,
    sides: ['Left ear down', 'Right ear down'],
    how: 'Tilt one ear toward the shoulder and let the hand rest on your head without pulling. Keep the other shoulder heavy and breathe slowly.',
    feel: 'Along the side of the neck and the top of the shoulder.',
    muscles: ['neck', 'upper-traps'],
    pose: 'neck-side-stretch',
  },
  {
    id: 'cat-cow',
    name: 'Cat and cow',
    secs: 40,
    how: 'On all fours, round your back up as you breathe out, then let the chest sink and look forward as you breathe in. Move slowly with the breath.',
    feel: 'Through the whole spine, from the lower back up to the neck.',
    muscles: ['lower-back', 'abs', 'upper-traps'],
    pose: 'quadruped',
  },
  {
    id: 'thread-needle',
    name: 'Thread the needle',
    secs: 60,
    perSide: true,
    sides: ['Right arm under', 'Left arm under'],
    how: 'From all fours, slide one arm under the other along the floor until that shoulder and the side of your head rest down. Stay long and breathe into the upper back.',
    feel: 'Between the shoulder blades and in the back of the shoulder.',
    muscles: ['rhomboids', 'rear-delts', 'upper-traps'],
    pose: 'thread-needle',
  },
  {
    id: 'cross-body',
    name: 'Cross-body shoulder stretch',
    secs: 40,
    perSide: true,
    sides: ['Right arm across', 'Left arm across'],
    how: 'Bring one straight arm across your chest and hold it just above the elbow with the other hand. Keep the shoulder down, away from the ear.',
    feel: 'In the back of the shoulder.',
    muscles: ['rear-delts', 'rotator-cuff'],
    pose: 'cross-body-stretch',
  },
  {
    id: 'child-pose',
    name: "Child's pose",
    secs: 40,
    how: 'Kneel, sit the hips back toward the heels and walk the hands forward until the forehead rests down. Let each breath out sink you a little lower.',
    feel: 'Along the sides of the back, the lower back and the hips.',
    muscles: ['lats', 'lower-back', 'glutes'],
    pose: 'child-pose',
  },
  {
    id: 'hip-flexor',
    name: 'Kneeling hip flexor stretch',
    secs: 60,
    perSide: true,
    sides: ['Right knee down', 'Left knee down'],
    how: 'Kneel on one knee with the other foot forward, tuck the pelvis under and shift gently forward. Keep the chest tall and stop at a mild stretch.',
    feel: 'In the front of the hip of the back leg.',
    muscles: ['hip-flexors', 'quads'],
    pose: 'kneeling-hip-shift',
  },
  {
    id: 'hamstring-fold',
    name: 'Forward fold',
    secs: 40,
    how: 'Stand with the feet together, soften the knees and fold from the hips, letting the head and arms hang. Breathe out and let gravity do the work.',
    feel: 'Along the back of the thighs and the calves.',
    muscles: ['hamstrings', 'calves', 'lower-back'],
    pose: 'pike-fold',
  },
  {
    id: 'pigeon',
    name: 'Pigeon stretch',
    secs: 60,
    perSide: true,
    sides: ['Left leg in front', 'Right leg in front'],
    how: 'Bring one shin across in front of you with the other leg long behind, hips square. Stay upright or lower the chest toward the floor, breathing slowly.',
    feel: 'Deep in the hip and buttock of the front leg.',
    muscles: ['glutes', 'hip-flexors'],
    pose: 'pigeon-stretch',
  },
  {
    id: 'deep-squat',
    name: 'Deep squat hold',
    secs: 40,
    how: 'Sink into a deep squat with the heels down and the knees over the toes. Use the elbows to ease the knees out and keep the chest lifted.',
    feel: 'In the inner thighs, the ankles and the hips.',
    muscles: ['adductors', 'calves', 'glutes'],
    pose: 'deep-squat-pry',
  },
  {
    id: 'butterfly',
    name: 'Butterfly',
    secs: 40,
    how: 'Sit tall with the soles of the feet together and hold the feet. Let the knees fall out slowly, without pushing them down.',
    feel: 'Along the inner thighs.',
    muscles: ['adductors'],
    pose: 'butterfly-tall',
  },
  {
    id: 'wrist-flexor',
    name: 'Wrist stretch, fingers back',
    secs: 30,
    how: 'On all fours, turn the hands so the fingers point back toward the knees, palms flat. Ease the shoulders back a little until you feel a mild pull.',
    feel: 'On the inside of the forearms.',
    muscles: ['wrist-flexors', 'forearms'],
    pose: 'wrist-flexor-stretch',
  },
  {
    id: 'wrist-extensor',
    name: 'Wrist stretch, backs of the hands',
    secs: 30,
    how: 'Kneeling, place the backs of the hands on the floor with the fingers toward the knees. Lean back only slightly; this one is felt quickly.',
    feel: 'On the top of the forearms and the backs of the wrists.',
    muscles: ['forearms'],
    pose: 'wrist-extensor-stretch',
  },
  {
    id: 'wall-chest',
    name: 'Wall chest stretch',
    secs: 60,
    perSide: true,
    sides: ['Right arm', 'Left arm'],
    how: 'Stand side-on to a wall, put the palm on it just behind you at shoulder height and slowly turn the chest away. Keep the shoulder down and relaxed.',
    feel: 'Across the chest and the front of the shoulder.',
    muscles: ['pecs', 'front-delts', 'biceps'],
    pose: 'chest-wall-stretch',
  },
  {
    id: 'wall-calf',
    name: 'Wall calf stretch',
    secs: 40,
    perSide: true,
    sides: ['Left leg back', 'Right leg back'],
    how: 'Hands on the wall, step one foot back and press that heel down with the knee straight. Lean in slowly until the calf stretches.',
    feel: 'In the calf of the back leg.',
    muscles: ['calves'],
    pose: 'wall-calf-stretch',
  },
  {
    id: 'overhead-triceps',
    name: 'Overhead triceps stretch',
    secs: 40,
    perSide: true,
    sides: ['Right arm', 'Left arm'],
    how: 'Raise one arm, bend the elbow so the hand drops behind your head, and let the other hand ease the elbow back. Keep the ribs down.',
    feel: 'In the back of the upper arm and along the side of the back.',
    muscles: ['triceps', 'lats'],
    pose: 'triceps-stretch',
  },
];

/** "daily": about 7 minutes, any time; "after": about 5 minutes, right after training */
export const STRETCH_ROUTINES: StretchRoutine[] = [
  {
    id: 'daily',
    name: 'Daily stretch',
    summary: 'About 7 calm minutes for the whole body, any time of day; slow breathing, nothing forced.',
    moves: ['neck-side', 'cat-cow', 'thread-needle', 'cross-body', 'child-pose', 'hip-flexor', 'pigeon', 'hamstring-fold', 'deep-squat'],
  },
  {
    id: 'after',
    name: 'After training',
    summary: 'About 5 minutes right after a session, for the wrists, chest, back, hips and calves you just worked.',
    moves: ['wrist-flexor', 'wrist-extensor', 'wall-chest', 'child-pose', 'hip-flexor', 'hamstring-fold', 'wall-calf'],
  },
];

export const STRETCH_SOURCES: SourceRef[] = [
  { creator: 'focusedlucas', platform: 'yt', id: '9X-4dGjcIcQ', title: 'A long list of full-body stretches' },
  { creator: 'focusedlucas', platform: 'yt', id: '8Qt9XY2K_yY', title: 'Full-body stretch routine, warm first and never into pain' },
  { creator: 'focusedlucas', platform: 'yt', id: 'Uall-ZtRr7w', title: 'Hip flexor, pigeon, calf and child pose stretches made easier' },
  { creator: 'focusedlucas', platform: 'yt', id: 'pTPKYNII6WE', title: 'Static stretching after training, dynamic before' },
  { creator: 'focusedlucas', platform: 'yt', id: 'lTgiXnf9x-c', title: 'A short stretch to finish a workout' },
  { creator: 'focusedlucas', platform: 'yt', id: '-XJ56ksjduQ', title: 'Wrist mobility and stretches for recovery' },
  { creator: 'focusedlucas', platform: 'yt', id: 'ATvxqkpfX4Q', title: 'Front-shoulder stretch: hold a wall and turn away' },
  { creator: 'focusedlucas', platform: 'yt', id: 'J8ahVPxZf1E', title: 'Bridge prep with child pose and wall wrist stretches' },
  { creator: 'focusedlucas', platform: 'yt', id: 'pgOI9w_n05M', title: 'Gentle neck range of motion' },
  { creator: 'yellowdude', platform: 'yt', id: 'SpcsDT9lwxo', title: 'Chest stretch to balance lots of push-ups' },
  { creator: 'yellowdude', platform: 'yt', id: 'euMOF0Vwliw', title: 'Cool-down with short static holds' },
  { creator: 'yellowdude', platform: 'yt', id: 'lg6sbVg159k', title: 'Hip flexor stretch between plank sets' },
  { creator: 'yellowdude', platform: 'yt', id: 'DYIc5Duld38', title: 'Short daily mobility: shoulders, deep squat, wrists' },
  { creator: 'gravitydefiancex', platform: 'ig', id: 'DeEsEP0O_FO', title: 'Forward bend drill for touching the toes' },
];
