import { key, STAND } from '../kit.ts';
import type { Motion } from '../types';

export const BASIC: Motion[] = [
  {
    id: 'stand',
    name: 'Standing',
    view: 'side',
    loop: 'cycle',
    speed: 1,
    keys: [key(0, STAND, { hold: 3.4 }), key(3.8, STAND)],
    contacts: [{ limb: ['fL', 'fR'], from: 0, to: 3.8, y: 'floor', flat: true }],
  },
];
