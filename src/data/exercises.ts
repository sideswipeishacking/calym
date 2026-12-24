/**
 * What the workout builder has to know about single exercises, by motion id.
 */

/**
 * Drills that ask for a skill you may not have yet: the skill, or one of its steps as "skill#step number", that has
 * to be yours first. A drill with the same clip as a step of the tree needs that step, unless it is listed here.
 */
export const DRILL_NEEDS: Record<string, string> = {
  // pulling
  'dead-hang': 'dead-hang#2',
  'grip-change-hang': 'dead-hang#2',
  'towel-hang': 'dead-hang#3',
  'tucked-hang': 'dead-hang',
  'false-grip-hang': 'dead-hang',
  'hanging-knee-raise': 'dead-hang#2',
  'hanging-leg-raise': 'dead-hang',
  'negative-chinup': 'dead-hang',
  'paused-australian-row': 'australian-row',
  chinup: 'negative-pullup',
  'weighted-pullup': 'pullup',
  'side-to-side-pullup': 'pullup',
  'one-arm-hang': 'one-arm-pullup#1',
  // pushing
  'pushup-plus': 'incline-pushup',
  'negative-pushup': 'incline-pushup',
  'dolphin-pushup': 'incline-pushup',
  'explosive-incline-pushup': 'incline-pushup',
  'pushup-plus-negative': 'pushup#3',
  'fingertip-pushup': 'pushup',
  'decline-pushup': 'pushup',
  'deep-pushup': 'pushup',
  'slide-pushup': 'pushup',
  'diamond-wide-superset': 'diamond-pushup#3',
  'archer-pushup-superset': 'archer-pushup#4',
  'weighted-bench-dip': 'bench-dip',
  'support-shrug': 'dip#1',
  'straight-bar-dip': 'dip',
  'weighted-dip': 'dip',
  // planche and balance
  'crow-finger-press': 'frog-stand',
  'crow-parallettes': 'frog-stand',
  'deep-planche-lean': 'planche-lean',
  'lean-pushup-ladder': 'planche-lean',
  'tuck-lean-pushup': 'planche-lean',
  'band-tuck-planche': 'planche-lean',
  'vest-pseudo-planche-pushup': 'pseudo-planche-pushup',
  'tilted-elbow-lever': 'elbow-lever',
  'airchair-pushup': 'one-arm-elbow-lever',
  'tuck-planche-negative': 'tuck-planche',
  'band-adv-tuck-planche': 'tuck-planche',
  'band-straddle-planche': 'adv-tuck-planche',
  'band-planche': 'straddle-planche',
  'wall-shrugs': 'wall-handstand',
  'wall-shoulder-taps': 'wall-handstand',
  // levers
  'straddle-front-lever-raise': 'adv-tuck-front-lever',
  'front-lever-raise': 'straddle-front-lever',
  // core, legs and floor
  'ab-wheel': 'plank#3',
  'hollow-rocks': 'hollow-body#6',
  'plank-shoulder-taps': 'plank#2',
  'one-arm-plank': 'plank',
  'straight-arm-side-plank': 'plank#4',
  'side-plank-leg-lift': 'plank#4',
  'side-plank-rotation': 'plank#4',
  'copenhagen-plank': 'plank#4',
  'jump-squat': 'squat#2',
  'jump-switch-lunge': 'squat#2',
  'backpack-bulgarian-split-squat': 'split-squat#2',
  bridge: 'bridge#5',
  'bridge-to-stand': 'bridge',
};

/**
 * Clips that show one leg and then the other in a single round. With a stop to switch sides only one leg is wanted
 * at a time, so this names the part (in the motion's own seconds) that shows the first leg.
 */
export const FIRST_LEG: Record<string, readonly [number, number]> = {
  'one-foot-balance': [0, 3.6],
  'one-foot-tuck': [0, 2.8],
  'one-leg-adv-tuck-planche': [0, 3.5],
  'one-leg-bridge': [0, 3.4],
  'one-leg-lsit': [0, 4],
  'seated-leg-lift': [0, 2.8],
  'supported-vsit': [0, 3.6],
  'tuck-lean-single-leg': [1.26, 3.86],
};

/** two-sided exercises whose clip goes left, right, left: the reps alternate, so there is no stop to switch sides */
export const ALTERNATING = new Set([
  'archer-pushup',
  'archer-pushup-superset',
  'archer-row',
  'cartwheel-both-sides',
  'cossack-squat',
  'dead-bug',
  'front-lever-leg-extension',
  'hack-flip-both-sides',
  'half-archer-pushup',
  'hip-switch',
  'jump-180-and-back',
  'jump-360-both-ways',
  'jump-switch-lunge',
  'kick',
  'lying-windshield-wipers',
  'neck-isometrics',
  'neck-rolls',
  'neck-turns-nods',
  'plank-reach',
  'plank-shoulder-taps',
  'side-to-side-pullup',
  'typewriter-pullup',
  'wall-shoulder-taps',
]);
