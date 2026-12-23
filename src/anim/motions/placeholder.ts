import { key, STAND } from '../kit.ts';
import type { Motion } from '../types';

/** a still standing figure under a motion id that is still to be written; the motion check lists these */
export const placeholder = (id: string): Motion => ({
  id,
  name: id,
  placeholder: true,
  loop: 'cycle',
  keys: [key(0, STAND, { hold: 2 }), key(2.4, STAND)],
  contacts: [{ limb: ['fL', 'fR'], from: 0, to: 2.4, y: 'floor', flat: true }],
});
