/** Motions of single spring and wheel steps: kip-ups, kickovers, headsprings, walkovers, handsprings, cartwheels, round-offs, aerial. */
import { key, mirror, mirrorContacts, mirrorKeys, PALMS, pose, raised, STAND, sym } from '../kit.ts';
import type { Contact, Key, Motion, Pose } from '../types';
import { CORE } from './core.ts';
import { GROUND } from './ground.ts';
import { TWISTS } from './twists.ts';

const byId = (id: string) => [...GROUND, ...CORE, ...TWISTS].find((m) => m.id === id)!;
/** a motion's keys as poses with every inherited channel written out, so each can be used on its own */
function poses(m: Motion): Pose[] {
  let acc: Pose = {};
  return m.keys.map(({ t: _t, hold: _h, air: _a, land: _l, breathe: _b, ...p }) => (acc = { ...acc, ...p }));
}
/** a pose moved by (dx, dy, dz) */
const by = (p: Pose, dx: number, dy: number, dz: number): Pose => ({ ...p, pos: [p.pos![0] + dx, p.pos![1] + dy, p.pos![2] + dz] });

/**
 * Limb angles solved from the pins, by motion and key time: hands and feet are posed exactly where they are planted, so
 * nothing jumps when a pin takes hold or lets go.
 */
const FIT: Record<string, Record<string, Pose>> = {
  'roll-back-to-wide-squat': {
    '0': { hpL: [130.1, 39.7, -29.1], knL: 144.3, anL: 25.2, hpR: [130.1, 39.7, -29.1], knR: 144.3, anR: 25.2 },
    '0.55': { hpL: [134.4, 26.4, -17.9], knL: 133.6, anL: -18, hpR: [134.4, 26.4, -17.9], knR: 133.6, anR: -18 },
    '1.24': { shL: [153.2, -0.8, -4.1], elL: 157.9, prL: 78.3, wrL: [68, 16], shR: [153.2, -0.8, -4.1], elR: 157.9, prR: 78.3, wrR: [68, 16] },
    '1.96': { hpL: [139.3, 31.7, -25.6], knL: 137.8, anL: -13.8, hpR: [139.3, 31.7, -25.6], knR: 137.8, anR: -13.8 },
    '2.26': { hpL: [130.1, 39.7, -29.1], knL: 144.3, anL: 25.2, hpR: [130.1, 39.7, -29.1], knR: 144.3, anR: 25.2 },
    '3.2': { hpL: [17.5, 67.4, -25.2], knL: 18.1, anL: 5, hpR: [17.5, 67.4, -25.2], knR: 18.1, anR: 5 },
  },
  'kip-up-cushion-stack': {
    '0': { hpL: [100.3, 7.9, -7.3], knL: 84.9, anL: -11.5, hpR: [100.3, 7.9, -7.3], knR: 84.9, anR: -11.5 },
    '1': { shL: [128.7, -1.4, -5.2], elL: 151.9, prL: 76.4, wrL: [67.8, 16.1], shR: [128.7, -1.4, -5.2], elR: 151.9, prR: 76.4, wrR: [67.8, 16.1] },
    '1.22': { shL: [150.6, 0.7, -10.7], elL: 110, prL: 78.2, wrL: [64.8, 17.8], shR: [150.6, 0.7, -10.7], elR: 110, prR: 78.2, wrR: [64.8, 17.8] },
    '1.52': { hpL: [64.4, 40.9, -22.1], knL: 105.7, anL: 32.2, hpR: [64.4, 40.9, -22.1], knR: 105.7, anR: 32.2 },
    '1.74': { hpL: [127.9, 39.9, -31.7], knL: 142.3, anL: 27.5, hpR: [127.9, 39.9, -31.7], knR: 142.3, anR: 27.5 },
    '2.7': { hpL: [17.5, 67.4, -25.2], knL: 18.1, anL: 5, hpR: [17.5, 67.4, -25.2], knR: 18.1, anR: 5 },
  },
  'no-hands-rock-to-sit': {
    '0': { hpL: [128, 5.7, -8.1], knL: 96.3, anL: -39.7, hpR: [128, 5.7, -8.1], knR: 96.3, anR: -39.7 },
    '1.95': { hpL: [128, 5.7, -8.1], knL: 96.3, anL: -39.7, hpR: [128, 5.7, -8.1], knR: 96.3, anR: -39.7 },
  },
  'no-hands-rock-to-squat': {
    '0': { hpL: [130.1, 39.7, -29.1], knL: 144.3, anL: 25.2, hpR: [130.1, 39.7, -29.1], knR: 144.3, anR: 25.2 },
    '0.55': { hpL: [134.4, 26.4, -17.9], knL: 133.6, anL: -18, hpR: [134.4, 26.4, -17.9], knR: 133.6, anR: -18 },
    '1.96': { hpL: [139.3, 31.7, -25.6], knL: 137.8, anL: -13.8, hpR: [139.3, 31.7, -25.6], knR: 137.8, anR: -13.8 },
    '2.26': { hpL: [130.1, 39.7, -29.1], knL: 144.3, anL: 25.2, hpR: [130.1, 39.7, -29.1], knR: 144.3, anR: 25.2 },
  },
  'headspring-stack': {
    '0': { hpL: [114.1, -1, -2.7], knL: 61.2, anL: 0.4, hpR: [114.1, -1, -2.7], knR: 61.2, anR: 0.4, shL: [39, 45.7, 31.7], elL: 89.9, prL: -24.2, wrL: [110, 30], shR: [39, 45.7, 31.7], elR: 89.9, prR: -24.2, wrR: [110, 30] },
    '0.72': { hpL: [103.1, -2.7, -1.5], knL: 11.5, anL: -16.2, hpR: [103.1, -2.7, -1.5], knR: 11.5, anR: -16.2, shL: [41.4, 40.1, 26.8], elL: 88.5, prL: -22.5, wrL: [110, 30], shR: [41.4, 40.1, 26.8], elR: 88.5, prR: -22.5, wrR: [110, 30] },
    '0.9': { shL: [75.9, 21, 9.4], elL: 66.2, prL: 10.8, wrL: [110, 30], shR: [75.9, 21, 9.4], elR: 66.2, prR: 10.8, wrR: [110, 30] },
    '1.12': { shL: [117.3, 17.2, 7.1], elL: 25.4, prL: 43.2, wrL: [110, 12.1], shR: [117.3, 17.2, 7.1], elR: 25.4, prR: 43.2, wrR: [110, 12.1] },
    '1.28': { shL: [151.9, 105.3, -150.1], elL: 22.6, prL: 6.7, wrL: [110, 28.8], shR: [151.9, 105.3, -150.1], elR: 22.6, prR: 6.7, wrR: [110, 28.8] },
    '1.708': { hpL: [59.3, 33.3, -22], knL: 89.7, anL: 21.9, hpR: [59.3, 33.3, -22], knR: 89.7, anR: 21.9 },
    '1.928': { hpL: [132.7, 38.8, -32.7], knL: 145.8, anL: 28.2, hpR: [132.7, 38.8, -32.7], knR: 145.8, anR: 28.2 },
    '2.918': { hpL: [17.5, 62.3, -25.2], knL: 21.3, anL: 7.2, hpR: [17.5, 62.3, -25.2], knR: 21.3, anR: 7.2 },
  },
  'headspring-low-stack': {
    '0': { hpL: [124.9, -1.1, -3.4], knL: 56.1, anL: 4.1, hpR: [124.9, -1.1, -3.4], knR: 56.1, anR: 4.1, shL: [54.2, 27.8, 16.1], elL: 82, prL: -13.6, wrL: [110, 30], shR: [54.2, 27.8, 16.1], elR: 82, prR: -13.6, wrR: [110, 30] },
    '0.72': { hpL: [113.5, -3.1, -1.2], knL: 9.8, anL: -12.6, hpR: [113.5, -3.1, -1.2], knR: 9.8, anR: -12.6, shL: [58.6, 26.1, 13.5], elL: 80.9, prL: -12, wrL: [110, 30], shR: [58.6, 26.1, 13.5], elR: 80.9, prR: -12, wrR: [110, 30] },
    '0.9': { shL: [89.6, 19.1, 7.6], elL: 53.5, prL: 25.8, wrL: [110, 30], shR: [89.6, 19.1, 7.6], elR: 53.5, prR: 25.8, wrR: [110, 30] },
    '1.08': { shL: [117.3, 17.2, 7.1], elL: 25.4, prL: 43.2, wrL: [110, 12.1], shR: [117.3, 17.2, 7.1], elR: 25.4, prR: 43.2, wrR: [110, 12.1] },
    '1.24': { shL: [145.9, 79.2, -99.4], elL: 36.8, prL: 3.1, wrL: [110, 30], shR: [145.9, 79.2, -99.4], elR: 36.8, prR: 3.1, wrR: [110, 30] },
    '1.653': { hpL: [59.3, 33.3, -22], knL: 89.7, anL: 21.9, hpR: [59.3, 33.3, -22], knR: 89.7, anR: 21.9 },
    '1.873': { hpL: [132.7, 38.8, -32.7], knL: 145.8, anL: 28.2, hpR: [132.7, 38.8, -32.7], knR: 145.8, anR: 28.2 },
    '2.863': { hpL: [17.5, 62.3, -25.2], knL: 21.3, anL: 7.2, hpR: [17.5, 62.3, -25.2], knR: 21.3, anR: 7.2 },
  },
  'drop-back-raised-stack': {
    '0': { hpL: [24.4, 0, 0], knL: 7.2, anL: -37.2, hpR: [-8.7, 165.5, -0.2], knR: 17.1, anR: 8.7 },
    '0.8': { hpL: [19, 0, 0], knL: 30.8, anL: -8.1, hpR: [-3.1, 9.1, -7.7], knR: 27.2, anR: 20.3 },
    '1.25': { hpL: [8.7, -4.9, -0.1], knL: 45, anL: -5.6, hpR: [-18.8, -1, -6.7], knR: 32.9, anR: 25.7 },
    '1.55': { hpL: [-7.4, 6.1, 0], knL: 38.1, anL: 3.4, hpR: [-28.6, -0.6, -6.2], knR: 35.5, anR: 26.9, shL: [121, 122.5, -150.2], elL: 44.5, prL: -48.8, wrL: [110, 30], shR: [124.1, 125, -154.2], elR: 46.3, prR: -56.5, wrR: [110, 30] },
    '2.8': { hpL: [-4, 11.7, 0], knL: 44.2, anL: 6, hpR: [-28.5, -0.7, -6.2], knR: 35.6, anR: 29.1, shL: [126.8, 125.6, -154.8], elL: 31.6, prL: -32.2, wrL: [110, 28.4], shR: [129.4, 128.1, -159], elR: 34, prR: -43.2, wrR: [110, 30] },
    '3.15': { hpL: [19.3, 0, 0], knL: 50.3, anL: -9, hpR: [-11.6, 1.2, -7.3], knR: 33.1, anR: 26.8 },
    '3.75': { hpL: [24.4, 0, 0], knL: 7.2, anL: -37.2, hpR: [-8.7, 165.5, -0.2], knR: 17.1, anR: 8.7 },
  },
  'handstand-hop-in': {
    '0': { hpL: [26.1, -7.2, 0], knL: 21.9, anL: 2, hpR: [24.6, -167.1, 0], knR: 2.5, anR: -28.7 },
    '0.75': { hpL: [108.9, -2.3, -0.6], knL: 52.2, anL: 17.4 },
    '0.98': { hpL: [134.9, -2, -3.6], knL: 34.7, anL: -84.3 },
    '1.16': { shL: [136.3, 62.7, 20.2], elL: 23.8, prL: -9, wrL: [84.8, -30], shR: [136.3, 62.7, 20.2], elR: 23.8, prR: -9, wrR: [84.8, -30] },
    '1.4': { shL: [128, 123, -86], elL: 58.1, prL: -118.9, wrL: [103.7, 30], shR: [128, 123, -86], elR: 58.1, prR: -118.9, wrR: [103.7, 30] },
    '1.66': { shL: [131.6, 125.6, -92.8], elL: 38.6, prL: -119.1, wrL: [98.1, 30], shR: [131.6, 125.6, -92.8], elR: 38.6, prR: -119.1, wrR: [98.1, 30] },
    '2': { shL: [145.8, 107.4, -60], elL: 0.7, prL: -132.6, wrL: [86.9, 30], shR: [145.8, 107.4, -60], elR: 0.7, prR: -132.6, wrR: [86.9, 30] },
    '3.85': { shL: [145.8, 107.4, -60], elL: 0.7, prL: -96.3, wrL: [84.9, 30], shR: [145.8, 107.4, -60], elR: 0.7, prR: -96.3, wrR: [84.9, 30] },
    '4.12': { shL: [145.8, 107.3, -60], elL: 0.7, prL: -71.9, wrL: [75.3, 7.8], shR: [145.8, 107.3, -60], elR: 0.7, prR: -71.9, wrR: [75.3, 7.8] },
    '4.4': { shL: [145.8, 107.2, -60], elL: 0.7, prL: -66.7, wrL: [65, 3], shR: [145.8, 107.2, -60], elR: 0.7, prR: -66.7, wrR: [65, 3] },
    '4.68': { shL: [145.8, 107.1, -60], elL: 0.7, prL: -63.3, wrL: [47.1, 0.4], shR: [145.8, 107.1, -60], elR: 0.7, prR: -63.3, wrR: [47.1, 0.4] },
    '4.95': { hpL: [172.4, -1.9, -2.9], knL: 68, anL: 29.2, shL: [145.8, 107, -60], elL: 0.7, prL: -62.2, wrL: [37.5, -0.2], shR: [145.8, 107, -60], elR: 0.7, prR: -62.2, wrR: [37.5, -0.2] },
    '5.65': { hpL: [108.9, -2.3, -0.6], knL: 52.2, anL: 17.4 },
    '6.55': { hpL: [26.1, -7.2, 0], knL: 21.9, anL: 2, hpR: [24.6, -167.1, 0], knR: 2.5, anR: -28.7 },
  },
  'sideways-hand-throw': {
    '0': { hpL: [100.2, 7.8, -3.9], knL: 132.3, anL: 54, hpR: [100.2, 7.8, -3.9], knR: 132.3, anR: 54 },
    '0.5': { hpL: [48.3, -25.7, -18.1], knL: 125.2, anL: 52.1, hpR: [89.3, 39.9, 20], knR: 144.5, anR: 58.9, shR: [63.3, 139.2, 13.1], elR: 26.7, prR: 114.6, wrR: [66.4, -16.1] },
    '0.78': { hpR: [-58.1, -82.5, 75.9], knR: 85.3, anR: -0.5, shR: [117.9, 112.6, 80.2], elR: 41.7, prR: 104.6, wrR: [57, 10.4] },
    '1': { shR: [129, 110.7, -134.9], elR: 45.3, prR: -4.6, wrR: [96.8, 30] },
    '1.2': { shR: [124.1, -72.8, 67.2], elR: 19.4, prR: 86.2, wrR: [80.9, 30] },
    '1.32': { hpL: [143.7, 26.3, 12.2], knL: 118, anL: 44.3, hpR: [113.7, -35.3, 14.8], knR: 96.9, anR: 53.1 },
    '1.42': { hpL: [111.3, 20.5, 16.8], knL: 129, anL: 55.3, hpR: [91, -17.2, -7.5], knR: 115, anR: 57.5 },
    '1.8': { hpL: [92.4, 16.8, 8.8], knL: 136.9, anL: 62, hpR: [80, -2.2, -10.6], knR: 129.6, anR: 62.3 },
  },
  'front-handspring-run-up': {
    '0': { hpL: [-9.3, 170.8, -0.2], knL: 17.2, anL: 10, hpR: [-9.3, 170.8, -0.2], knR: 17.2, anR: 10 },
    '0.52': { hpR: [2, -42.5, -0.5], knR: 26.5, anR: 4.8 },
    '0.74': { hpL: [30.2, -3.2, 0.3], knL: 33.9, anL: 13.6 },
    '0.9': { hpL: [16.7, -4.1, -0.6], knL: 49.2, anL: -13.5 },
    '1.06': { hpR: [29, -3.2, 0], knR: 43, anR: 19.7 },
    '1.22': { hpR: [16.2, -4.3, -0.6], knR: 49.8, anR: -18.7 },
    '1.48': { hpR: [27.1, -2.9, -0.7], knR: 32.1, anR: 9 },
    '1.72': { hpL: [47.8, -0.3, 0.3], knL: 24.7, anL: -11.1, hpR: [19.1, -3.6, -0.8], knR: 54.6, anR: 13.2 },
    '1.92': { hpL: [98.4, -0.1, -0.1], knL: 57.1, anL: 20.7 },
    '2.2': { hpL: [147.3, 0.4, -0.9], knL: 43.3, anL: -11.8, shL: [136.2, 47.7, -24.1], elL: 27.1, prL: 44.3, wrL: [64.6, -30], shR: [136.2, 47.7, -24.1], elR: 27.1, prR: 44.3, wrR: [64.6, -30] },
    '2.27': { shL: [138.3, 49, -42.6], elL: 27.3, prL: 60.2, wrL: [66.9, -30], shR: [138.3, 49, -42.6], elR: 27.3, prR: 60.2, wrR: [66.9, -30] },
    '2.42': { shL: [143.3, 51.6, -71.3], elL: 26.6, prL: 84.3, wrL: [76.2, -30], shR: [143.3, 51.6, -71.3], elR: 26.6, prR: 84.3, wrR: [76.2, -30] },
    '2.84': { hpL: [7.2, 3.7, -1.1], knL: 57.3, anL: 16, hpR: [7.2, 3.7, -1.1], knR: 57.3, anR: 16 },
    '2.98': { hpL: [24.2, 2.9, -2.3], knL: 68.4, anL: 30.2, hpR: [24.2, 2.9, -2.3], knR: 68.4, anR: 30.2 },
    '3.32': { hpL: [9.9, 1.9, -3.1], knL: 17.5, anL: 7.5, hpR: [9.9, 1.9, -3.1], knR: 17.5, anR: 7.5 },
  },
  'side-kicks-over-line': {
    '0': { hpL: [131.5, 7, -9.1], knL: 131.5, anL: 56.7, hpR: [131.5, 7, -9.1], knR: 131.5, anR: 56.7, shL: [91.7, 22.2, -12], elL: 41.9, prL: 52.4, wrL: [58.4, 3.7], shR: [100, -23.3, 30.7], elR: 24.1, prR: 137.6, wrR: [57.5, -30] },
    '0.37': { shL: [109.6, 15.3, -4.7], elL: 26.2, prL: 39, wrL: [79.8, 13.6], shR: [120.7, -18.5, 28.9], elR: 6.7, prR: -6.2, wrR: [107.5, 30] },
    '0.565': { shL: [120.9, 1.9, 10.1], elL: 30.2, prL: 108.2, wrL: [75.5, -30], shR: [120.9, 1.9, 10.1], elR: 30.2, prR: 108.2, wrR: [75.5, -30] },
    '0.75': { shL: [121.7, -18.7, 29.5], elL: 5.9, prL: -4.6, wrL: [107.4, 30], shR: [110.2, 15.5, -5], elR: 26.2, prR: 38.5, wrR: [80, 13.7] },
    '0.9': { shL: [104.1, -20.2, 28.2], elL: 26.6, prL: 147.9, wrL: [65.1, -30], shR: [96.9, 19.1, -8.8], elR: 40.1, prR: 50.6, wrR: [70.6, 3.2] },
    '1.02': { hpL: [127.4, 7.1, -7.9], knL: 127.1, anL: 59.5, hpR: [127.3, 6.4, -9.8], knR: 127.4, anR: 59.8, shL: [98.7, -21.9, 29.5], elL: 25.7, prL: 140.1, wrL: [60.2, -30], shR: [90.9, 20.8, -10.6], elR: 42.1, prR: 52.9, wrR: [62.2, 3.9] },
    '1.2': { hpL: [131.5, 7, -9.1], knL: 131.5, anL: 56.7, hpR: [131.5, 7, -9.1], knR: 131.5, anR: 56.7, shL: [100, -23.3, 30.7], elL: 24.1, prL: 137.6, wrL: [57.5, -30], shR: [91.7, 22.2, -12], elR: 41.9, prR: 52.4, wrR: [58.4, 3.7] },
    '1.57': { shL: [119, -17.7, 32.2], elL: 13.6, prL: -16.8, wrL: [108.6, 30], shR: [107.2, 17.6, -8.9], elR: 32.4, prR: 46.9, wrR: [79.2, 4.7] },
    '1.765': { shL: [123.3, 4.9, 7.3], elL: 33.2, prL: 107.2, wrL: [74, -30], shR: [123.3, 4.9, 7.3], elR: 33.2, prR: 107.2, wrR: [74, -30] },
    '1.95': { shL: [107.9, 17.9, -9.4], elL: 32.5, prL: 46.8, wrL: [79.3, 4.5], shR: [120.1, -17.8, 32.9], elR: 12.9, prR: -15.7, wrR: [108.5, 30] },
    '2.1': { shL: [96.9, 19.1, -8.8], elL: 40.1, prL: 50.6, wrL: [70.6, 3.2], shR: [104.1, -20.2, 28.2], elR: 26.6, prR: 147.9, wrR: [65.1, -30] },
    '2.22': { hpL: [127.3, 6.4, -9.8], knL: 127.4, anL: 59.8, hpR: [127.4, 7.1, -7.9], knR: 127.1, anR: 59.5, shL: [90.9, 20.8, -10.6], elL: 42.1, prL: 52.9, wrL: [62.2, 3.9], shR: [98.7, -21.9, 29.5], elR: 25.7, prR: 140.1, wrR: [60.2, -30] },
    '2.4': { hpL: [131.5, 7, -9.1], knL: 131.5, anL: 56.7, hpR: [131.5, 7, -9.1], knR: 131.5, anR: 56.7, shL: [91.7, 22.2, -12], elL: 41.9, prL: 52.4, wrL: [58.4, 3.7], shR: [100, -23.3, 30.7], elR: 24.1, prR: 137.6, wrR: [57.5, -30] },
    '2.77': { shL: [103.3, 20.3, -14.3], elL: 43.4, prL: 59.1, wrL: [76.6, -8.6], shR: [115.1, -14.9, 33.6], elR: 28.3, prR: 146, wrR: [67.4, -30] },
    '2.965': { shL: [125.1, 9.5, 0.8], elL: 41.2, prL: 104.3, wrL: [69.9, -30], shR: [125.1, 9.5, 0.8], elR: 41.2, prR: 104.3, wrR: [69.9, -30] },
    '3.15': { shL: [116.3, -15, 34.1], elL: 27.9, prL: 146.2, wrL: [67.4, -30], shR: [104.1, 20.8, -15.1], elR: 43.5, prR: 59.3, wrR: [76.6, -9] },
    '3.3': { shL: [104.1, -20.2, 28.2], elL: 26.6, prL: 147.9, wrL: [65.1, -30], shR: [96.9, 19.1, -8.8], elR: 40.1, prR: 50.6, wrR: [70.6, 3.2] },
    '3.42': { hpL: [127.4, 7.1, -7.9], knL: 127.1, anL: 59.5, hpR: [127.3, 6.4, -9.8], knR: 127.4, anR: 59.8, shL: [98.7, -21.9, 29.5], elL: 25.7, prL: 140.1, wrL: [60.2, -30], shR: [90.9, 20.8, -10.6], elR: 42.1, prR: 52.9, wrR: [62.2, 3.9] },
    '3.6': { hpL: [131.5, 7, -9.1], knL: 131.5, anL: 56.7, hpR: [131.5, 7, -9.1], knR: 131.5, anR: 56.7, shL: [100, -23.3, 30.7], elL: 24.1, prL: 137.6, wrL: [57.5, -30], shR: [91.7, 22.2, -12], elR: 41.9, prR: 52.4, wrR: [58.4, 3.7] },
    '3.97': { shL: [115.5, -11.8, 34.3], elL: 40.1, prL: 137.8, wrL: [62.7, -30], shR: [101.7, 23.5, -21.5], elR: 54.2, prR: 66.8, wrR: [73.8, -17.1] },
    '4.165': { shL: [133.4, 16.3, -11.5], elL: 44.6, prL: 102, wrL: [67.5, -30], shR: [133.4, 16.3, -11.5], elR: 44.6, prR: 102, wrR: [67.5, -30] },
    '4.35': { shL: [102.8, 24, -22.8], elL: 54.2, prL: 66.7, wrL: [73.6, -17.1], shR: [117.1, -11.8, 34.7], elR: 39.7, prR: 137.7, wrR: [62.7, -30] },
    '4.5': { shL: [96.9, 19.1, -8.8], elL: 40.1, prL: 50.6, wrL: [70.6, 3.2], shR: [104.1, -20.2, 28.2], elR: 26.6, prR: 147.9, wrR: [65.1, -30] },
    '4.62': { hpL: [127.3, 6.4, -9.8], knL: 127.4, anL: 59.8, hpR: [127.4, 7.1, -7.9], knR: 127.1, anR: 59.5, shL: [90.9, 20.8, -10.6], elL: 42.1, prL: 52.9, wrL: [62.2, 3.9], shR: [98.7, -21.9, 29.5], elR: 25.7, prR: 140.1, wrR: [60.2, -30] },
    '4.8': { hpL: [131.5, 7, -9.1], knL: 131.5, anL: 56.7, hpR: [131.5, 7, -9.1], knR: 131.5, anR: 56.7, shL: [91.7, 22.2, -12], elL: 41.9, prL: 52.4, wrL: [58.4, 3.7], shR: [100, -23.3, 30.7], elR: 24.1, prR: 137.6, wrR: [57.5, -30] },
  },
  'round-off-hop': {
    '0': { hpL: [-9.3, 170.8, -0.2], knL: 17.2, anL: 10, hpR: [-9.3, 170.8, -0.2], knR: 17.2, anR: 10 },
    '0.52': { hpR: [2, -42.5, -0.5], knR: 26.5, anR: 4.8 },
    '0.74': { hpL: [30.2, -3.2, 0.3], knL: 33.9, anL: 13.6 },
    '0.9': { hpL: [16.7, -4.1, -0.6], knL: 49.2, anL: -13.5 },
    '1.06': { hpR: [29, -3.2, 0], knR: 43, anR: 19.7 },
    '1.22': { hpR: [16.2, -4.3, -0.6], knR: 49.8, anR: -18.7 },
    '1.48': { hpR: [27.1, -2.9, -0.7], knR: 32.1, anR: 9 },
    '1.72': { hpL: [49.4, -2.1, 0.6], knL: 38.7, anL: 1.3, hpR: [19.1, -3.6, -0.8], knR: 54.6, anR: 13.2 },
    '1.88': { hpL: [82.2, 3.4, 0.5], knL: 60.5, anL: 22.1 },
    '2.14': { hpL: [129.7, 28.6, -26.6], knL: 76.3, anL: 16.4, shL: [137.3, 37.8, 41.1], elL: 20.1, prL: 60.5, wrL: [60.9, -30] },
    '2.26': { shL: [132.9, 50.1, 7.8], elL: 19, prL: 98.9, wrL: [65.3, -30] },
    '2.38': { shL: [163.3, 88.4, -42.8], elL: 16.5, prL: 91, wrL: [72.9, -30], shR: [125.8, 105, -103.3], elR: 17.5, prR: 117.3, wrR: [102.5, -30] },
    '2.52': { shR: [138, 69.8, -66.5], elR: 47.3, prR: 109.1, wrR: [58.3, -30] },
    '2.8': { hpL: [35, 2.1, -3], knL: 56.1, anL: 41, hpR: [35, 2.1, -3], knR: 56.1, anR: 41 },
    '3.14': { hpL: [-3.8, 1.8, -3.1], knL: 0.6, anL: 4.4, hpR: [-3.8, 1.8, -3.1], knR: 0.6, anR: 4.4 },
  },
  'straight-arm-side-plank': {
    '0': { hpL: [-14.9, 144.8, -0.9], knL: 24.6, anL: -10, shL: [2.4, 85.3, 0], elL: 0.7, prL: 96.6, wrL: [89.1, -6.6] },
    '1.2': { hpL: [4.4, -86.4, 0], knL: 0.6, anL: -10, shL: [68.7, 107.4, -10.9], elL: 25.5, prL: 79.2, wrL: [76.8, 9.1] },
    '5': { hpL: [-14.9, 144.8, -0.9], knL: 24.6, anL: -10, shL: [2.4, 85.3, 0], elL: 0.7, prL: 96.6, wrL: [89.1, -6.6] },
  },
  'aerial-lean-kick': {
    '0': { hpL: [9.7, -0.8, 0], knL: 17.6, anL: 8.9, hpR: [9.7, -0.8, 0], knR: 17.6, anR: 8.9 },
    '0.62': { hpR: [4.9, -1.6, 0], knR: 16.6, anR: 17.7 },
    '0.92': { hpL: [35.7, -0.2, 0], knL: 29.5, anL: -2.2, hpR: [10.4, 180.7, 0], knR: 20.1, anR: 23.1 },
    '1.24': { hpL: [72, -0.2, 0], knL: 59.7, anL: 21.8 },
    '1.5': { hpL: [111.5, -0.1, 0.2], knL: 36.9, anL: 13.4 },
    '1.94': { hpL: [66.9, -0.2, 0], knL: 52.5, anL: 25.6 },
    '2.16': { hpL: [24, -0.4, 0], knL: 36, anL: 25.9 },
    '2.36': { hpL: [10.7, -0.7, 0.1], knL: 49.5, anL: 11.7, hpR: [36.3, -0.3, 0.1], knR: 26.3, anR: -4 },
    '2.62': { hpR: [22.7, -0.3, 0], knR: 28.3, anR: 8.6 },
    '2.94': { hpL: [8.7, -0.9, 0], knL: 17.6, anL: 9, hpR: [8.7, -0.9, 0], knR: 17.6, anR: 9 },
  },
  'aerial-half-turn-jump': {
    '0': { hpL: [36.1, 0.9, 0], knL: 30.3, anL: -1.9, hpR: [17.9, 178.2, 0], knR: 1.5, anR: 23.3 },
    '0.42': { hpL: [45.8, 0.8, 0], knL: 47.1, anL: 11.3 },
    '0.53': { hpL: [53, 0.7, 0], knL: 60, anL: 21.9 },
    '1.16': { hpR: [-12.6, 43, -0.4], knR: 25.2, anR: 2.9 },
    '1.4': { hpR: [37.2, -1.8, -0.2], knR: 61, anR: 25.8 },
    '1.95': { hpL: [19.3, 180.4, 0], knL: 0.6, anL: 19.9, hpR: [21.4, -4.1, 0], knR: 19.5, anR: -1.9 },
  },
};
const fitted = (m: Motion): Motion => ({ ...m, keys: m.keys.map((k): Key => ({ ...k, ...FIT[m.id]?.[String(+k.t.toFixed(3))] })) });

/** thickness of the gym mat under rolls and kip-ups */
const MAT = 0.05;

// ---------------------------------------------------------------- kip-ups

const KIP = poses(byId('kip-up'));
const NO_HANDS = poses(byId('no-hands-kip-up'));
const ROCK = poses(byId('rock-to-stand'));

/** wide low squat: feet wider than the shoulders, toes out, the seat a hand's width off the floor, chest up */
const WIDE_LOW: Pose = pose(STAND, sym({ hp: [112, 44, -34], kn: 140, an: 26, sh: [80, 14, 0], el: 10, hd: 0.2 }), {
  pos: [0, 0.29, -0.09],
  rot: [0, 16, 0, 0],
  sp: [8, 0, 0],
  ch: [4, 0, 0],
  nk: [-14, 0, 0],
});
const WIDE_STAND: Pose = pose(STAND, sym({ hp: [12, 90, -26], kn: 6, sh: [6, 40, 0] }), { pos: [0, 0.95, 0.02] });
/** both feet flat in the wide stance, toes turned out */
const wideFeet = (from: number, to: number, y = 0, z = 0, x = 0.27): Contact[] => [
  { limb: 'fL', from, to, at: [x, y + 0.08, z], flat: true, yaw: 32 },
  { limb: 'fR', from, to, at: [-x, y + 0.08, z], flat: true, yaw: -32 },
];
/** palms (or, with fingers, only the fingertips) beside the ears */
const earHands = (from: number, to: number, y: number, z: number, x = 0.18): Contact[] => [
  { limb: 'hL', from, to, at: [x, y + 0.03, z], flat: false },
  { limb: 'hR', from, to, at: [-x, y + 0.03, z], flat: false },
];
const KNEES_WIDE: Pose = sym({ hp: [130, 26, -16], kn: 146, an: 0 });
const KIP_MAT = { kind: 'mat' as const, z: -0.5, w: 1.3, d: 2.4, h: MAT };

/** half-way through the rock, the middle of the back on the mat */
const ROCK_HALF: Pose = { ...ROCK[3], pos: [0, 0.185, -0.563], rot: [0, -112, 0, 0], sp: [26, 0, 0], ch: [22, 0, 0], nk: [34, 0, 0] };

/** from the wide squat: sit, roll back onto the upper shoulder blades and rock forward into the wide squat again */
function rockWide(hands: boolean): Key[] {
  const arms = (far: Pose): Pose => (hands ? far : {});
  return [
    key(0, by(WIDE_LOW, 0, MAT, 0), { hold: 0.3 }),
    key(0.55, ROCK[1], sym({ hp: [112, 34, -20], kn: 140, an: 20, sh: [78, 12, 0], el: 14 }), { pos: [0, 0.202, -0.3] }),
    key(0.82, ROCK[2], KNEES_WIDE, sym({ sh: [82, 14, 0], el: 14 }), arms(sym({ sh: [100, 20, -20], el: 100, pr: 40, wr: [40, 0], hd: 0 }))),
    key(1.02, ROCK_HALF, KNEES_WIDE, sym({ sh: [74, 14, 0], el: 14 }), arms(sym({ sh: [120, 8, -10], el: 135, pr: 70, wr: [80, 10], hd: 0 }))),
    // the far end of the rock: weight on the upper shoulder blades, knees to the face
    key(1.24, KIP[2], KNEES_WIDE, sym({ sh: [62, 14, 0], el: 14, pr: 0, wr: [0, 0], hd: 0.2 }), arms({ shL: KIP[2].shL, shR: KIP[2].shR, elL: 150, elR: 150, prL: 76, prR: 76, wrL: [68, 16], wrR: [68, 16], hdL: 0, hdR: 0 }), { pos: [0, 0.38, -0.66], rot: [0, -138, 0, 0], hold: 0.06 }),
    key(1.5, ROCK_HALF, KNEES_WIDE, sym({ sh: [84, 14, 0], el: 14 }), arms(sym({ sh: [112, 14, -10], el: 110, pr: 40, wr: [40, 0], hd: 0.1 }))),
    key(1.74, ROCK[4], sym({ hp: [128, 34, -20], kn: 146, an: 10, sh: [92, 12, 0], el: 10 })),
    key(1.96, ROCK[5], sym({ hp: [122, 38, -26], kn: 146, an: 28, sh: [100, 10, 0], el: 6 }), { pos: [0, 0.23, -0.26] }),
    key(2.26, by(WIDE_LOW, 0, MAT, 0), { hold: 0.25 }),
  ];
}

const KIPS: Motion[] = [
  {
    // feet wider than the shoulders, toes out: sink until the seat is a hand's width off the floor, sit there, stand up
    id: 'wide-low-squat',
    name: 'Wide low squat',
    view: 34,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, WIDE_STAND, { hold: 0.3 }),
      key(1.7, WIDE_LOW, { hold: 2.4 }),
      key(5.4, WIDE_STAND),
    ],
    contacts: wideFeet(0, 5.4),
  },
  {
    // from the wide squat roll back onto the shoulder blades, palms flat beside the ears, and rock forward into the wide
    // squat again without a kick, then stand
    id: 'roll-back-to-wide-squat',
    name: 'Roll back, roll to the wide squat',
    view: 74,
    tilt: 8,
    speed: 0.5,
    still: 4,
    props: [KIP_MAT],
    keys: [...rockWide(true), key(3.2, by(WIDE_STAND, 0, MAT, 0), { hold: 0.35 })],
    contacts: [
      ...wideFeet(0, 0.55, MAT),
      { limb: 'trunk', from: 0.55, to: 1.92, y: 'surface' },
      ...earHands(1.14, 1.36, MAT, -1.17),
      ...wideFeet(1.96, 3.55, MAT),
    ],
  },
  {
    // on the shoulders with the knees pulled in: snap the legs out at about 45 degrees so the back lifts off the mat, draw
    // them straight back in and roll down; no landing
    id: 'shoulder-leg-snap',
    name: 'Leg snap from the shoulders',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.5,
    still: 3,
    props: [KIP_MAT],
    keys: [
      key(0, KIP[0], sym({ hp: [112, 8, -4], kn: 126, an: -20 }), { pos: [0, 0.16, -0.14], rot: [0, -100, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [20, 0, 0], hold: 0.15 }),
      key(0.62, KIP[2], sym({ hp: [134, 8, -4], kn: 136, an: -20 }), { pos: [0, 0.4, -0.42], rot: [0, -146, 0, 0], sp: [22, 0, 0], ch: [16, 0, 0], hold: 0.05 }),
      // snap: the hips open, the legs shoot out and up, the hands press, the back leaves the mat
      key(0.86, KIP[3], sym({ hp: [42, 6, 0], kn: 20, an: -34 }), { pos: [0, 0.57, -0.37], rot: [0, -126, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], nk: [18, 0, 0] }),
      key(0.96, KIP[3], sym({ hp: [16, 6, 0], kn: 2, an: -38 }), { pos: [0, 0.59, -0.33], rot: [0, -120, 0, 0], sp: [-4, 0, 0], ch: [-4, 0, 0], nk: [16, 0, 0] }),
      // drawn straight back in
      key(1.18, KIP[3], sym({ hp: [96, 8, -4], kn: 104, an: -28 }), { pos: [0, 0.46, -0.4], rot: [0, -134, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], nk: [28, 0, 0] }),
      key(1.36, KIP[2], sym({ hp: [134, 8, -4], kn: 136, an: -20 }), { pos: [0, 0.36, -0.4], rot: [0, -138, 0, 0], sp: [22, 0, 0], ch: [16, 0, 0] }),
      key(1.9, KIP[0], sym({ hp: [112, 8, -4], kn: 126, an: -20 }), { pos: [0, 0.16, -0.14], rot: [0, -100, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [20, 0, 0] }),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 0.72, y: 'surface' },
      { limb: 'trunk', from: 1.32, to: 1.9, y: 'surface' },
      ...earHands(0, 1.9, MAT, -0.93),
    ],
  },
  {
    // sitting on the edge of a firm cushion stack: roll back onto it, kick up and forward, push with the hands and drop
    // into the wide squat on the floor
    id: 'kip-up-cushion-stack',
    name: 'Kip-up off a cushion stack',
    view: 78,
    tilt: 8,
    speed: 0.5,
    still: 4,
    props: [{ kind: 'box', z: -1.02, w: 1.0, d: 1.4, h: 0.35, soft: true }],
    keys: [
      key(0, STAND, sym({ hp: [88, 14, -8], kn: 84, an: 6, sh: [44, 12, 0], el: 40, hd: 0.2 }), { pos: [0, 0.48, -0.5], rot: [0, 4, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-4, 0, 0], hold: 0.3 }),
      key(0.55, ROCK[2], sym({ hp: [112, 10, -6], kn: 110, an: -10, sh: [90, 16, -10], el: 100, pr: 40, wr: [40, 0], hd: 0 }), { pos: [0, 0.5, -0.58], rot: [0, -62, 0, 0], sp: [18, 0, 0], ch: [14, 0, 0], nk: [30, 0, 0] }),
      key(0.8, KIP[1], sym({ hp: [118, 6, 0], kn: 70, an: -30 }), { pos: [0, 0.56, -0.7], rot: [0, -116, 0, 0] }),
      key(1.0, KIP[2], sym({ hp: [120, 6, 0], kn: 34 }), { pos: [0, 0.71, -0.8], rot: [0, -148, 0, 0] }),
      // the legs whip up and forward, the hands push the stack away
      key(1.22, KIP[3], { pos: [0, 0.88, -0.72], rot: [0, -112, 0, 0], air: 0.07 }),
      key(1.36, KIP[4], sym({ hp: [16, 14, -6], kn: 56, an: -10 }), { rot: [0, -66, 0, 0], sp: [-18, 0, 0], ch: [-16, 0, 0] }),
      key(1.52, KIP[5], sym({ hp: [70, 34, -22], kn: 92, an: 12, sh: [150, 20, 0], el: 10 }), { pos: [0, 0.6, 0.04], rot: [0, -12, 0, 0], sp: [2, 0, 0], ch: [0, 0, 0], land: true }),
      key(1.74, by(WIDE_LOW, 0, 0.02, 0.16), sym({ sh: [104, 12, 0] }), { rot: [0, 18, 0, 0], hold: 0.3 }),
      key(2.7, by(WIDE_STAND, 0, 0, 0.16), { hold: 0.35 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.24, at: [0.17, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 0.24, at: [-0.17, 0.08, 0], flat: true },
      { limb: 'trunk', from: 0, to: 1.06, y: 'surface' },
      ...earHands(0.96, 1.22, 0.35, -1.31),
      ...wideFeet(1.52, 3.05, 0, 0.16),
    ],
  },
  {
    // a kip-up on a flat mat that lands very low and wide, the chest coming up after the legs; then stand
    id: 'low-kip-up',
    name: 'Low kip-up',
    view: 78,
    tilt: 8,
    speed: 0.5,
    still: 4,
    props: [KIP_MAT],
    keys: [
      ...KIP.slice(0, 4).map((p, i) => key([0, 0.56, 0.72, 0.94][i], by(p, 0, MAT, 0), i ? {} : { hold: 0.3 })),
      key(1.1, by(KIP[4], 0, 0, 0), sym({ hp: [40, 24, -14], kn: 100, an: 0 }), { pos: [0, 0.6, -0.22], rot: [0, -58, 0, 0] }),
      key(1.24, by(KIP[5], 0, 0, 0), sym({ hp: [92, 36, -24], kn: 128, an: 18, sh: [140, 20, 0] }), { pos: [0, 0.46, -0.16], rot: [0, -10, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [2, 0, 0] }),
      key(1.46, by(WIDE_LOW, 0, MAT, 0), sym({ sh: [100, 12, 0] }), { rot: [0, 22, 0, 0], hold: 0.35 }),
      key(2.5, by(WIDE_STAND, 0, MAT, 0), { hold: 0.35 }),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 0.9, y: 'surface' },
      ...earHands(0.62, 0.94, MAT, -0.93),
      ...wideFeet(1.18, 2.85, MAT),
    ],
  },
  {
    // a harder push and a bigger arch, as if sliding under a low bar: the feet land closer together with the hips high, and
    // the body rises straight to a tall stand
    id: 'kip-up-to-standing',
    name: 'Kip-up to standing',
    view: 82,
    tilt: 8,
    speed: 0.5,
    still: 4,
    keys: [
      ...KIP.slice(0, 3).map((p, i) => key([0, 0.52, 0.68][i], p, i ? {} : { hold: 0.3 })),
      key(0.88, KIP[3], sym({ hp: [36, 6, 0], kn: 2 }), { pos: [0, 0.56, -0.34], rot: [0, -114, 0, 0], sp: [-10, 0, 0], ch: [-10, 0, 0] }),
      key(1.08, KIP[4], sym({ hp: [-2, 6, 0], kn: 66, an: 0, sh: [160, 24, -10], el: 46, pr: 40, wr: [30, 0] }), { pos: [0, 0.84, -0.12], rot: [0, -52, 0, 0], sp: [-24, 0, 0], ch: [-20, 0, 0], nk: [-10, 0, 0] }),
      // the feet land under high hips, the chest still arched back
      key(1.22, KIP[5], sym({ hp: [16, 6, -2], kn: 58, an: 14, sh: [164, 24, 0], el: 8 }), { pos: [0, 0.84, 0.04], rot: [0, -24, 0, 0], sp: [-14, 0, 0], ch: [-12, 0, 0], nk: [-4, 0, 0] }),
      key(1.38, KIP[6], sym({ hp: [36, 5, -2], kn: 58, an: 18, sh: [124, 16, 0], el: 10 }), { pos: [0, 0.83, 0.03], rot: [0, 0, 0, 0], sp: [-2, 0, 0], ch: [-2, 0, 0], nk: [-4, 0, 0] }),
      key(1.78, STAND, PALMS, sym({ sh: [10, 30, 0] }), { pos: [0, 0.97, 0.05], hold: 0.45 }),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 0.84, y: 'floor' },
      ...earHands(0.58, 0.9, 0, -0.93),
      { limb: 'fL', from: 1.12, to: 2.23, at: [0.12, 0.08, 0.06], flat: true },
      { limb: 'fR', from: 1.12, to: 2.23, at: [-0.12, 0.08, 0.06], flat: true },
    ],
  },
];

// ---------------------------------------------------------------- no-hands kip-ups

/** sitting with bent knees, feet on the mat, arms reaching forward */
const SIT: Pose = pose(STAND, sym({ hp: [92, 10, -6], kn: 96, an: 4, sh: [86, 8, 0], el: 4, hd: 0.15 }), {
  pos: [0, 0.185, -0.25],
  rot: [0, -8, 0, 0],
  sp: [14, 0, 0],
  ch: [10, 0, 0],
  nk: [-4, 0, 0],
});
const MATTRESS = { kind: 'mat' as const, z: -0.4, w: 1.5, d: 2.8, h: 0.25 };

const HANDLESS: Motion[] = [
  {
    // sit, roll back with the hips lifting, throw the legs forward and fold up to sitting; the hands never touch the floor
    id: 'no-hands-rock-to-sit',
    name: 'Roll back and sit up',
    view: 74,
    tilt: 8,
    loop: 'cycle',
    speed: 0.55,
    still: 3,
    props: [KIP_MAT],
    keys: [
      key(0, SIT, { hold: 0.3 }),
      key(0.62, SIT, sym({ hp: [122, 8, -4], kn: 116, an: -20, sh: [80, 12, 0] }), { rot: [0, -58, 0, 0], pos: [0, 0.2, -0.36], sp: [24, 0, 0], ch: [20, 0, 0], nk: [30, 0, 0] }),
      key(0.86, SIT, sym({ hp: [122, 6, 0], kn: 80, an: -30, sh: [66, 14, 0] }), { rot: [0, -108, 0, 0], pos: [0, 0.2, -0.5], sp: [24, 0, 0], ch: [20, 0, 0], nk: [34, 0, 0] }),
      // the hips lift, the legs over the face
      key(1.08, SIT, sym({ hp: [116, 6, 0], kn: 30, an: -34, sh: [54, 16, 0] }), { rot: [0, -140, 0, 0], pos: [0, 0.36, -0.62], sp: [22, 0, 0], ch: [18, 0, 0], nk: [34, 0, 0], hold: 0.06 }),
      // the legs are thrown forward, the arms reach after them
      key(1.4, SIT, sym({ hp: [72, 6, 0], kn: 14, an: -30, sh: [84, 10, 0] }), { rot: [0, -92, 0, 0], pos: [0, 0.2, -0.46], sp: [20, 0, 0], ch: [18, 0, 0], nk: [28, 0, 0] }),
      key(1.62, SIT, sym({ hp: [78, 8, -2], kn: 40, an: -10, sh: [96, 8, 0] }), { rot: [0, -46, 0, 0], pos: [0, 0.2, -0.32], sp: [22, 0, 0], ch: [18, 0, 0], nk: [12, 0, 0] }),
      key(1.95, SIT),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 1.95, y: 'surface' },
      { limb: 'fL', from: 0, to: 0.36, at: [0.13, 0.13, 0.32], flat: true },
      { limb: 'fR', from: 0, to: 0.36, at: [-0.13, 0.13, 0.32], flat: true },
      { limb: 'fL', from: 1.88, to: 1.95, at: [0.13, 0.13, 0.32], flat: true },
      { limb: 'fR', from: 1.88, to: 1.95, at: [-0.13, 0.13, 0.32], flat: true },
    ],
  },
  {
    // the same roll with the knees spread wide: the chest comes between the knees and the arms reach forward to rock all
    // the way up into the deep squat, no hands
    id: 'no-hands-rock-to-squat',
    name: 'Roll back to the squat, knees wide',
    view: 60,
    tilt: 8,
    loop: 'cycle',
    speed: 0.5,
    still: 6,
    props: [KIP_MAT],
    keys: rockWide(false).map((k, i, a) => (i === a.length - 1 ? { ...k, hold: undefined } : k)),
    contacts: [...wideFeet(0, 0.55, MAT), { limb: 'trunk', from: 0.55, to: 1.92, y: 'surface' }, ...wideFeet(1.96, 2.26, MAT)],
  },
  {
    // on a mattress with the arms by the sides: roll onto the upper back and kick the feet up so the pelvis and back leave
    // the surface, the whole body tight for a moment, then come down on the back
    id: 'back-hip-pop',
    name: 'Hip pop off the back',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.5,
    still: 4,
    props: [MATTRESS],
    keys: [
      key(0, by(NO_HANDS[0], 0, 0.25, 0), { hold: 0.35 }),
      key(0.62, by(NO_HANDS[1], 0, 0.25, 0)),
      key(0.8, by(NO_HANDS[2], 0, 0.25, 0), sym({ hp: [116, 6, 0], kn: 24 })),
      key(0.98, NO_HANDS[3], sym({ hp: [40, 4, 0], kn: 4, an: -38, sh: [-24, 12, 0], el: 6, pr: 85 }), { pos: [0, 0.78, -0.42], rot: [0, -136, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [22, 0, 0] }),
      // the feet drive up, the body goes tight and straight off the surface
      key(1.1, NO_HANDS[3], sym({ hp: [4, 4, 0], kn: 0, an: -40, sh: [-30, 12, 0], el: 6, pr: 85 }), { pos: [0, 0.83, -0.38], rot: [0, -134, 0, 0], sp: [2, 0, 0], ch: [2, 0, 0], nk: [20, 0, 0] }),
      key(1.3, NO_HANDS[1], sym({ hp: [54, 4, 0], kn: 16, an: -34, sh: [-14, 12, 0], el: 6, pr: 85 }), { pos: [0, 0.6, -0.3], rot: [0, -124, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [22, 0, 0] }),
      key(1.62, NO_HANDS[0], sym({ hp: [44, 6, 0], kn: 30 }), { pos: [0, 0.4, -0.1], rot: [0, -100, 0, 0], sp: [6, 0, 0], ch: [4, 0, 0], nk: [14, 0, 0] }),
      key(2.1, by(NO_HANDS[0], 0, 0.25, 0)),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 0.88, y: 'surface' },
      { limb: 'trunk', from: 1.26, to: 2.1, y: 'surface' },
    ],
  },
  {
    // a kip-up with only the fingertips brushing the floor beside the ears; a sharper leg whip replaces the push
    id: 'light-hands-kip-up',
    name: 'Kip-up with lighter hands',
    view: 80,
    tilt: 8,
    speed: 0.5,
    still: 3,
    keys: [
      key(0, KIP[0], { hold: 0.3 }),
      key(0.54, KIP[1], sym({ sh: [105, 2, -12], el: 139, pr: 70, wr: [70, 16], hd: 0.05 })),
      key(0.7, KIP[2], sym({ sh: [102, -6, -6], el: 139, pr: 77, wr: [80, 16], hd: 0.05 })),
      key(0.9, KIP[3], sym({ hp: [36, 8, 0], sh: [119, -3, -10], el: 122, pr: 78, wr: [64, 16] }), { pos: [0, 0.54, -0.36] }),
      key(1.08, KIP[4], sym({ hp: [42, 18, -8], kn: 108, sh: [128, 4, -8], el: 118, pr: 50, wr: [10, 0] })),
      key(1.25, KIP[5], sym({ hp: [90, 20, -10], kn: 122, sh: [110, 16, 0], el: 40 }), { pos: [0, 0.48, -0.12] }),
      key(1.42, KIP[6], sym({ hp: [104, 20, -10], kn: 126, sh: [92, 12, 0], el: 10 }), { pos: [0, 0.45, -0.12], hold: 0.15 }),
      key(2.0, STAND, PALMS, sym({ hp: [5, 90, -10] }), { pos: [0, 0.97, 0], rot: [0, 0, 0, 0], hold: 0.4 }),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 0.86, y: 'floor' },
      { limb: 'fL', from: 1.14, to: 2.4, at: [0.15, 0.08, 0.04], flat: true, yaw: 14 },
      { limb: 'fR', from: 1.14, to: 2.4, at: [-0.15, 0.08, 0.04], flat: true, yaw: -14 },
    ],
  },
  // the whole no-hands kip-up on a mattress
  raised(byId('no-hands-kip-up'), { id: 'no-hands-kip-up-mattress', name: 'No-hands kip-up on a mattress', land: -1, h: 0.25, props: [MATTRESS] }),
];

// ---------------------------------------------------------------- bridge and headspring

/** straight-arm bridge with the shoulders behind the hands, feet flat; rocked past the hands with the knees opening */
const BRIDGE = poses(byId('bridge'))[3];
const ROCK_IN: Pose = { ...BRIDGE, ...sym({ hp: [-13.5, 8, -6], kn: 56 }), pos: [0, 0.685, -0.055], rot: [0, -77.9, 0, 0], sp: [-23.6, 0, 0], ch: [-24.1, 0, 0] };
const ROCK_OUT: Pose = { ...BRIDGE, ...sym({ hp: [-6, 8, -6], kn: 36 }), pos: [0, 0.596, -0.232], rot: [0, -76, 0, 0], sp: [-15, 0, 0], ch: [-14, 0, 0] };

const HS = poses(byId('headspring'));
/** head and hands on the floor, toes down, by how far back the feet are; hips over the shoulders only in the last one */
const headPike = (pos: number[], rot: number, back: number, nk: number, hp: number, an: number, kn = 4): Pose => ({
  ...HS[0],
  ...sym({ hp: [hp, -4, 0], kn, an }),
  pos: [0, pos[0], pos[1]],
  rot: [0, rot, 0, 0],
  sp: [back, 0, 0],
  ch: [back, 0, 0],
  nk: [nk, 0, 0],
});
const PIKE_100 = headPike([0.574, -0.313], 132.9, -9.2, 70, 76.9, 16.9);
const PIKE_95 = { ...headPike([0.606, -0.289], 135.8, -8.2, 65, 82, 15), anL: -6 };
const PIKE_90 = headPike([0.633, -0.267], 138.4, -7.2, 60.5, 87.7, 13.5);
const PIKE_77 = { ...headPike([0.7, -0.195], 144.8, -4.3, 48.5, 100.3, 8), anR: -8 };
const PIKE_54 = headPike([0.769, -0.083], 154.5, -0.5, 31.3, 116.2, 1.7);
const PIKE_60 = headPike([0.76, -0.102], 152.7, -1, 33.8, 114.5, 0);
/** the same with the knees bent: almost kneeling, and half way up */
const CROUCH_LOW = headPike([0.518, -0.345], 110.7, 3.4, 67, 124.7, 22, 112);
const CROUCH_MID = headPike([0.721, -0.164], 138.7, 4.1, 37.5, 130.7, 6, 59);
/** head and hands on a stack, feet on the floor in front of it (heights measured from the top of the stack) */
const STACK_42 = headPike([0.431, -0.382], 103.1, 1.1, 79.3, 113.5, -1, 59);
const STACK_42_UP = headPike([0.51, -0.351], 117.6, -3.2, 73, 99.5, -20);
const STACK_20 = headPike([0.615, -0.279], 123.4, 3.1, 55.3, 124.2, 3, 54);
const STACK_20_UP = headPike([0.673, -0.228], 136.8, -1.1, 49.8, 110.8, -15.6);

/** all but the first of a list of keys, dt later: room for a hold on the first */
const after = (dt: number, first: Key, rest: Key[]): Key[] => [first, ...rest.map((k) => ({ ...k, t: k.t + dt }))];
const later = (dt: number, cs: Contact[]): Contact[] => cs.map((c) => ({ ...c, from: c.from > 0 ? c.from + dt : 0, to: c.to + dt }));

const headHands = (h: number, headFrom: number, handFrom: number, off: number): Contact[] => [
  { limb: 'head', from: headFrom, to: off - 0.08, at: [0, h, 0.1], y: h || 'floor' },
  { limb: 'hL', from: handFrom, to: off, at: [0.177, h + 0.03, -0.19], flat: true },
  { limb: 'hR', from: handFrom, to: off, at: [-0.177, h + 0.03, -0.19], flat: true },
];
const headToes = (from: number, toL: number, toR: number, z: number, y = 0): Contact[] => [
  { limb: 'fL', from, to: toL, at: [0.048, y + 0.022, z], y: y || 'floor', on: 'toes' },
  { limb: 'fR', from, to: toR, at: [-0.048, y + 0.022, z], y: y || 'floor', on: 'toes' },
];

/**
 * The whip of a headspring from the hips passing over the head (time t) to a deep, wide squat, off a surface `h` high onto
 * one `land` high, then up to standing.
 */
function headWhip(t: number, h: number, land: number): Key[] {
  const d = h - land;
  const e = d * 0.22;
  return [
    key(t, by(HS[2], 0, h, 0)),
    key(t + 0.16, by(HS[3], 0, h, 0)),
    key(t + 0.3 + e / 2, by(HS[4], 0, h - d * 0.2, d * 0.1), sym({ hp: [-10, 12, -4] })),
    key(t + 0.41 + e, by(HS[5], 0, land, d * 0.25), sym({ hp: [2, 24, -12], kn: 40 })),
    key(t + 0.54 + e, by(HS[6], 0, land - 0.06, d * 0.25), sym({ hp: [58, 34, -22], kn: 92, an: 18 }), { rot: [0, 350, 0, 0] }),
    key(t + 0.76 + e, by(WIDE_LOW, 0, land, 1.22 + d * 0.25), sym({ sh: [104, 12, 0] }), { rot: [0, 380, 0, 0], hold: 0.35 }),
    key(t + 1.75 + e, by(WIDE_STAND, 0, land, 1.22 + d * 0.25), { rot: [0, 360, 0, 0], hold: 0.35 }),
  ];
}
const whipLanding = (t: number, h: number, land: number): Contact[] => wideFeet(t + 0.42 + (h - land) * 0.22, t + 2.1 + (h - land) * 0.22, land, 1.22 + (h - land) * 0.25, 0.25);

const DIVE = poses(byId('dive-roll'));

const HEADSPRINGS: Motion[] = [
  {
    // from the straight-arm bridge the shoulders rock forward over and past the wrists and back again, elbows locked
    id: 'bridge-shoulder-rocks',
    name: 'Bridge shoulder rocks',
    view: 84,
    tilt: 8,
    loop: 'cycle',
    speed: 0.7,
    still: 1,
    keys: [key(0, ROCK_IN, { hold: 0.15 }), key(1.25, ROCK_OUT, { hold: 0.3 }), key(2.7, ROCK_IN)],
    contacts: [
      { limb: 'hL', from: 0, to: 2.7, at: [0.21, 0.03, -0.62], flat: true },
      { limb: 'hR', from: 0, to: 2.7, at: [-0.21, 0.03, -0.62], flat: true },
      { limb: 'fL', from: 0, to: 2.7, at: [0.12, 0.08, 0.45], flat: true },
      { limb: 'fR', from: 0, to: 2.7, at: [-0.12, 0.08, 0.45], flat: true },
    ],
  },
  {
    // hands and hairline make a triangle; the feet walk in on the toes until the hips stand above the shoulders, then hold
    id: 'headspring-pike-walk-in',
    name: 'Head-and-hands pike',
    view: 84,
    tilt: 8,
    speed: 0.7,
    still: 9,
    keys: after(0.4, key(0, PIKE_100, { hold: 0.4 }), [
      key(0.28, PIKE_100, { hpR: [92, -4, 0], knR: 38, anR: -6 }),
      key(0.56, PIKE_95),
      key(0.66, PIKE_95),
      key(0.94, PIKE_90, { pos: [0, 0.675, -0.222], rot: [0, 142.4, 0, 0], hpL: [112, -4, 0], knL: 42, anL: -10, nk: [53, 0, 0] }),
      key(1.22, PIKE_77),
      key(1.32, PIKE_77),
      key(1.58, PIKE_60, { pos: [0, 0.738, -0.14], rot: [0, 149.6, 0, 0], hpR: [122, -4, 0], knR: 34, anR: -14, nk: [39.6, 0, 0] }),
      key(1.84, PIKE_60),
      key(1.94, PIKE_60),
      key(2.16, PIKE_54, { pos: [0, 0.765, -0.092], rot: [0, 153.6, 0, 0], hpL: [126, -4, 0], knL: 26, anL: -18, nk: [32.5, 0, 0] }),
      key(2.4, PIKE_54, { hold: 2.4 }),
    ]),
    contacts: later(0.4, [
      ...headHands(0, 0, 0, 9).map((c) => ({ ...c, to: 4.8 })),
      ...([
        ['fR', 0, 0.1, -1.0],
        ['fR', 0.54, 1.4, -0.8],
        ['fR', 1.82, 4.8, -0.545],
        ['fL', 0, 0.74, -1.0],
        ['fL', 1.2, 2.0, -0.62],
        ['fL', 2.38, 4.8, -0.545],
      ] as const).map(([limb, from, to, z]): Contact => ({ limb, from, to, at: [limb === 'fL' ? 0.048 : -0.048, 0.022, z], y: 'floor', on: 'toes' })),
    ]),
  },
  {
    // on a mattress: a forward roll that starts in front of a rolled mat and swoops over it, ending in the deep squat with
    // the feet wide and turned out
    id: 'barrier-forward-roll',
    name: 'Roll over a barrier into a squat',
    view: 80,
    tilt: 8,
    speed: 0.5,
    still: 3,
    props: [
      { kind: 'mat', z: 0.02, w: 1.5, d: 0.8, h: 0.2 },
      { kind: 'mat', z: 1.83, w: 1.5, d: 1.94, h: 0.2 },
      { kind: 'roll', z: 0.64, r: 0.2, len: 1.2 },
    ],
    keys: [
      key(0, by(DIVE[1], 0, 0.15, 0.27), sym({ sh: [60, 14, 0], el: 14 }), { pos: [0, 0.98, 0.08], rot: [0, 20, 0, 0], hold: 0.3 }),
      key(0.42, by(DIVE[1], 0, 0.15, 0.27), sym({ sh: [96, 14, 0], el: 8 }), { pos: [0, 0.9, 0.12], rot: [0, 40, 0, 0] }),
      key(0.68, by(DIVE[2], 0, 0.13, 0.22), { rot: [0, 54, 0, 0], pos: [0, 1.12, 0.34] }),
      key(0.86, by(DIVE[3], 0, 0.08, 0.1), { pos: [0, 1.18, 0.62], rot: [0, 82, 0, 0] }),
      key(1.02, by(DIVE[4], 0, 0.15, 0), sym({ kn: 84 })),
      ...[5, 6, 7, 8, 9, 10].map((n) => key([1.18, 1.3, 1.42, 1.53, 1.64, 1.82][n - 5], by(DIVE[n], 0, 0.15, 0), n > 8 ? sym({ hp: [128, 30, -18], kn: 144, an: -4 }) : n === 5 ? sym({ kn: 128 }) : {})),
      key(2.04, by(DIVE[11], 0, 0.15, 0), sym({ hp: [122, 38, -26], kn: 146, an: 28, sh: [100, 10, 0], el: 6 }), { pos: [0, 0.38, 1.93], rot: [0, 350, 0, 0] }),
      key(2.34, by(WIDE_LOW, 0, 0.2, 2.17), { rot: [0, 376, 0, 0], hold: 0.8 }),
    ],
    contacts: [
      { limb: ['fL', 'fR'], from: 0, to: 0.5, y: 0.28, flat: true },
      { limb: ['fL', 'fR'], from: 0.5, to: 0.72, y: 0.222, on: 'toes' },
      { limb: 'hL', from: 1.02, to: 1.34, at: [0.19, 0.23, 1.05], flat: false },
      { limb: 'hR', from: 1.02, to: 1.34, at: [-0.19, 0.23, 1.05], flat: false },
      { limb: 'trunk', from: 1.44, to: 1.94, y: 'surface' },
      ...wideFeet(2.04, 3.14, 0.2, 2.17, 0.25),
    ],
  },
  {
    // head and hands on a knee-high stack: the toes push, the hips tip past the head, the legs whip over and the hands
    // push, and the feet drop into a deep, wide squat on the mattress behind it
    id: 'headspring-stack',
    name: 'Headspring off a knee-high stack',
    view: 80,
    tilt: 8,
    speed: 0.5,
    still: 5,
    props: [
      { kind: 'box', z: -0.08, w: 1.1, d: 0.78, h: 0.42, soft: true },
      { kind: 'mat', z: 1.32, w: 1.5, d: 2.0, h: 0.2 },
    ],
    keys: [
      key(0, by(STACK_42, 0, 0.42, 0), { hold: 0.35 }),
      key(0.72, by(STACK_42_UP, 0, 0.42, 0)),
      key(0.9, by(HS[2], 0, 0.42, 0), sym({ hp: [92, -4, 0], kn: 4 }), { pos: [0, 1.09, -0.17], rot: [0, 150, 0, 0], nk: [40, 0, 0] }),
      ...headWhip(1.12, 0.42, 0.2),
    ],
    contacts: [...headHands(0.42, 0, 0, 1.28), ...headToes(0, 0.73, 0.73, -0.62), ...whipLanding(1.12, 0.42, 0.2)],
  },
  {
    // the same with layers taken away: the stack is only shin high and lands on a thin mat
    id: 'headspring-low-stack',
    name: 'Headspring off a low stack',
    view: 80,
    tilt: 8,
    speed: 0.5,
    still: 5,
    props: [
      { kind: 'box', z: -0.08, w: 1.1, d: 0.78, h: 0.2, soft: true },
      { kind: 'mat', z: 1.32, w: 1.5, d: 2.0, h: MAT },
    ],
    keys: [
      key(0, by(STACK_20, 0, 0.2, 0), { hold: 0.35 }),
      key(0.72, by(STACK_20_UP, 0, 0.2, 0)),
      key(0.9, by(HS[2], 0, 0.2, 0), sym({ hp: [100, -4, 0], kn: 4 }), { pos: [0, 0.96, -0.08], rot: [0, 162, 0, 0], nk: [34, 0, 0] }),
      ...headWhip(1.08, 0.2, MAT),
    ],
    contacts: [...headHands(0.2, 0, 0, 1.26), ...headToes(0, 0.73, 0.73, -0.6), ...whipLanding(1.08, 0.2, MAT)],
  },
  raised(
    {
      // from very low, almost kneeling: one leg swings up as the other foot springs off, the hips pass over the head, then
      // the snap and push arch the body over into the squat
      id: 'headspring-crouch',
      name: 'Headspring from a crouch',
      view: 80,
      tilt: 8,
      speed: 0.5,
      still: 5,
      keys: [
        key(0, CROUCH_LOW, { hold: 0.35 }),
        key(0.66, CROUCH_MID, { pos: [0, 0.62, -0.26], rot: [0, 126, 0, 0], sp: [2, 0, 0], ch: [2, 0, 0], nk: [54, 0, 0], hpL: [70, -4, 0], knL: 60, anL: -20 }),
        key(0.88, CROUCH_MID, { hpL: [26, -4, 0], knL: 16, anL: -34, hpR: [118, -4, 0], knR: 34, pos: [0, 0.75, -0.12], rot: [0, 148, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], nk: [37, 0, 0] }),
        ...headWhip(1.12, 0, 0),
      ],
      contacts: [...headHands(0, 0, 0, 1.28), ...headToes(0, 0.4, 0.86, -0.72), ...whipLanding(1.12, 0, 0)],
    },
    { id: 'headspring-crouch', name: 'Headspring from a crouch', land: -1, h: MAT, props: [{ kind: 'mat', z: 0.4, w: 1.4, d: 3, h: MAT }] },
  ),
  {
    // step in from standing, hands and head down, and a sharper snap: the chest is already rising as the feet land, and the
    // figure stands straight up
    id: 'headspring-standing',
    name: 'Headspring to standing',
    view: 80,
    tilt: 8,
    speed: 0.5,
    still: 8,
    keys: after(0.3, key(0, STAND, sym({ sh: [150, 60, 0], sc: [10, 0] }), { pos: [0, 0.97, -1.3], hold: 0.3 }), [
      key(0.3, STAND, sym({ sh: [150, 60, 0], sc: [10, 0] }), { pos: [0, 0.95, -1.12], rot: [0, 4, 0, 0], hpR: [44, 0, 0], knR: 40, anR: -4, hpL: [-8, 0, 0], knL: 4, anL: 12 }),
      key(0.54, STAND, sym({ sh: [158, 70, 0], sc: [10, 0] }), { pos: [0, 0.86, -0.92], rot: [0, 24, 0, 0], hpR: [62, 0, 0], knR: 52, anR: 20, hpL: [-14, 0, 0], knL: 22, anL: -30 }),
      key(0.8, HS[0], sym({ sh: [150, 60, -20], el: 24, pr: 40, wr: [60, 0] }), { pos: [0, 0.8, -0.62], rot: [0, 84, 0, 0], sp: [6, 0, 0], ch: [6, 0, 0], nk: [-10, 0, 0], hpR: [104, -2, 0], knR: 40, anR: 18, toR: 0, hpL: [0, -2, 0], knL: 10, anL: -36, toL: 0 }),
      key(1.0, HS[0], { pos: [0, 0.76, -0.32], rot: [0, 128, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0], nk: [34, 0, 0], hpR: [122, -4, 0], knR: 46, anR: 4, toR: 0, hpL: [14, -4, 0], knL: 4, anL: -36, toL: 0 }),
      key(1.16, HS[1], { pos: [0, 0.8, -0.1], rot: [0, 156, 0, 0], hpL: [30, -4, 0], hpR: [112, -4, 0], knR: 18, anR: -16, toR: 0, nk: [30, 0, 0] }),
      key(1.34, HS[2], sym({ hp: [86, -4, 0] })),
      key(1.5, HS[3], sym({ hp: [-10, 4, 0] })),
      key(1.63, HS[4], { pos: [0, 1.04, 0.7], rot: [0, 288, 0, 0] }),
      key(1.75, HS[5], sym({ hp: [-4, 8, 0], kn: 34, an: 0 }), { pos: [0, 0.94, 0.94], rot: [0, 326, 0, 0] }),
      key(1.9, HS[6], sym({ hp: [16, 6, 0], kn: 46, an: 14, sh: [150, 50, 0] }), { pos: [0, 0.85, 1.05], rot: [0, 348, 0, 0], sp: [-4, 0, 0], ch: [-4, 0, 0] }),
      key(2.3, HS[8], { pos: [0, 0.97, 1.14], hold: 0.45 }),
    ]),
    contacts: later(0.3, [
      { limb: 'fL', from: 0, to: 0.4, at: [0.1, 0.08, -1.314], flat: true },
      { limb: 'fR', from: 0, to: 0.12, at: [-0.1, 0.08, -1.314], flat: true },
      { limb: 'fL', from: 0.4, to: 0.62, at: [0.1, 0.022, -1.166], y: 'floor', on: 'toes' },
      { limb: 'fR', from: 0.54, to: 0.98, at: [-0.06, 0.08, -0.7], flat: true },
      { limb: 'fR', from: 0.98, to: 1.18, at: [-0.06, 0.022, -0.552], y: 'floor', on: 'toes' },
      ...headHands(0, 1.06, 0.98, 1.5),
      { limb: 'fL', from: 1.74, to: 2.75, at: [0.12, 0.08, 1.15], flat: true },
      { limb: 'fR', from: 1.74, to: 2.75, at: [-0.12, 0.08, 1.15], flat: true },
    ]),
  },
];

// ---------------------------------------------------------------- back walkover steps

const BW = poses(byId('back-walkover'));
const BRIDGE_UP = poses(byId('drop-back'));
/** arched back over a stack: the hands on it at arm's length, the kicking leg still pointed in front */
const BACK_ON_STACK: Pose = {
  ...BW[1],
  ...sym({ sh: [140, 60, -30], el: 14, pr: -10, wr: [104, 10] }),
  pos: [-0.02, 0.919, 0.088],
  rot: [0, -37.3, 0, 0],
  sp: [-49.4, 0, 0],
  ch: [-49.4, 0, 0],
  nk: [-24, 0, 0],
  hpL: [6, 0, 0],
  knL: 14,
  anL: -34,
  hpR: [-29.2, 4.3, -7.5],
  knR: 34.6,
};
const STACK_BACK = 0.35;

const WALKOVERS: Motion[] = [
  {
    // the kicking leg pointed in front, the hips push forward and the body arches back until the hands land on a soft stack
    // that shortens the arc; then back up to standing
    id: 'drop-back-raised-stack',
    name: 'Drop back onto a raised stack',
    view: 84,
    tilt: 8,
    speed: 0.7,
    still: 3,
    props: [{ kind: 'box', z: -0.6, w: 1.1, d: 0.64, h: STACK_BACK, soft: true }],
    keys: [
      key(0, BW[0], { hpL: [20, 0, 0], knL: 0, hold: 0.4 }),
      key(0.8, BW[1], { hpL: [24, 0, 0], knL: 4, anL: -40, rot: [0, -10, 0, 0], sp: [-20, 0, 0], ch: [-22, 0, 0] }),
      key(1.25, BACK_ON_STACK, sym({ sh: [148, 90, -20], el: 8, pr: -6, wr: [70, 6] }), { rot: [0, -26, 0, 0], sp: [-40, 0, 0], ch: [-40, 0, 0], pos: [-0.02, 0.93, 0.1], knR: 28 }),
      key(1.55, BACK_ON_STACK, { hold: 0.9 }),
      key(2.8, BACK_ON_STACK, { pos: [-0.02, 0.915, 0.12], rot: [0, -35, 0, 0] }),
      key(3.15, BW[1], sym({ sh: [152, 100, -10], pr: -4, wr: [50, 4] }), { hpL: [10, 0, 0], knL: 10, rot: [0, -18, 0, 0], sp: [-32, 0, 0], ch: [-32, 0, 0], pos: [-0.03, 0.93, 0.12] }),
      key(3.75, BW[0], { hpL: [20, 0, 0], knL: 0, hold: 0.4 }),
    ],
    contacts: [
      { limb: 'fR', from: 0, to: 4.15, at: [-0.09, 0.08, 0], flat: true },
      { limb: 'fL', from: 0, to: 4.15, at: [0.062, 0.03, 0.42], on: 'toes', y: 'floor' },
      { limb: 'hL', from: 1.52, to: 2.82, at: [0.21, STACK_BACK + 0.03, -0.44], flat: true },
      { limb: 'hR', from: 1.52, to: 2.82, at: [-0.21, STACK_BACK + 0.03, -0.44], flat: true },
    ],
  },
  {
    // the drop back runs straight into the kickover: the front leg kicks up and over as the hands land wide, the standing
    // leg pushes off, and there is no stop in the bridge
    ...byId('back-walkover'),
    id: 'back-walkover-wide-hands',
    name: 'Drop back and kick over, wide hands',
    view: 66,
    contacts: byId('back-walkover').contacts!.map((c) => (c.limb === 'hL' || c.limb === 'hR' ? { ...c, at: [Math.sign(c.at![0]) * 0.28, c.at![1], c.at![2]] } : c)),
  },
];

// ---------------------------------------------------------------- back handspring steps

const BHS = poses(byId('back-handspring'));
const BHS_T = byId('back-handspring').keys.map((k) => k.t);
const MACACO = poses(byId('macaco'));
/** a kick-up's two halves; hands planted at z 0, the support foot at z -0.78 */
const KICKUP_KEYS = byId('handstand-kickup').keys;
const KICKUP = poses(byId('handstand-kickup'));

/** over one hand toward the back right: the somersault axis turned 55 degrees, the figure still facing front at both ends */
const overRight = (salto: number, turn = 55): [number, number, number, number] => [turn, salto, 0, -turn];

const BACK_HANDSPRINGS: Motion[] = [
  {
    // small hops into a handstand: the foot leaves the floor before the hands land, the arms give a little and catch the
    // weight, the legs follow up to the line; then step down
    id: 'handstand-hop-in',
    name: 'Handstand hop-ins',
    view: 80,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 6,
    keys: [
      key(0, KICKUP[0], { hold: 0.35 }),
      key(0.75, KICKUP[1]),
      key(0.98, KICKUP[1], sym({ sh: [160, 60, -20], el: 14, wr: [50, 0] }), { pos: [0, 0.94, -0.72], rot: [0, 104, 0, 0], hpL: [66, 0, 0], knL: 20, anL: -30, hpR: [-6, 0, 0], knR: 6 }),
      key(1.06, KICKUP[1], sym({ sh: [160, 60, -20], el: 14, wr: [60, 0] }), { pos: [0, 0.95, -0.61], rot: [0, 118, 0, 0], hpL: [112, 0, 0], knL: 44, anL: -28, toL: 0, hpR: [-10, 0, 0], knR: 6 }),
      key(1.16, KICKUP[3], sym({ el: 26 }), { pos: [0, 0.93, -0.5], rot: [0, 134, 0, 0], hpL: [112, 0, 0], knL: 72, anL: -4, toL: 0, hpR: [-18, 0, 0] }),
      key(1.4, KICKUP[4], sym({ el: 34 }), { pos: [0, 0.98, -0.34], rot: [0, 158, 0, 0], hpR: [-36, 0, 0], hpL: [88, 0, 0], knL: 36 }),
      key(1.66, KICKUP[5], sym({ el: 14 }), { pos: [0, 1.06, -0.17], rot: [0, 172, 0, 0], hpL: [40, 0, 0], knL: 10 }),
      key(2.0, KICKUP[7], { hold: 1.1 }),
      ...[10, 11, 12, 13, 14, 15, 16].map((n) => key(KICKUP_KEYS[n].t - 3.95, KICKUP[n])),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.84, at: [0.045, 0.08, -0.78], flat: true },
      { limb: 'fL', from: 0.84, to: 1.0, at: [0.045, 0.022, -0.632], on: 'toes', y: 'floor' },
      { limb: 'fL', from: 4.77, to: 6.55, at: [0.045, 0.08, -0.78], flat: true },
      { limb: 'fR', from: 0, to: 0.4, at: [-0.0005, 0.022, -1.329], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 6.3, to: 6.55, at: [-0.0005, 0.022, -1.329], on: 'toes', y: 'floor' },
      { limb: 'hL', from: 1.15, to: 4.95, at: [0.19, 0.03, 0], flat: true, turn: 4 },
      { limb: 'hR', from: 1.15, to: 4.95, at: [-0.19, 0.03, 0], flat: true, turn: 4 },
    ],
  },
  {
    // from a squat one hand goes down behind and to the side: push off and throw the hips up and over that hand, knees
    // bent, and land in the squat on the other side
    id: 'sideways-hand-throw',
    name: 'Sideways throw over one hand',
    view: 24,
    tilt: 12,
    speed: 0.5,
    still: 3,
    keys: [
      key(0, MACACO[0], { hold: 0.25 }),
      key(0.5, MACACO[1], { pos: [-0.05, 0.42, -0.03], rot: overRight(-55), sp: [0, 0, 0], ch: [0, 0, 0], nk: [-4, 0, 0] }),
      key(0.78, MACACO[2], { pos: [-0.06, 0.78, 0], rot: overRight(-92), sp: [-14, 0, 0], ch: [-14, 0, 0], nk: [-20, 0, 0] }),
      key(1.0, MACACO[3], { pos: [-0.356, 1.03, -0.33], rot: overRight(-160), hpL: [48, 16, 0], hpR: [40, 16, 0], knL: 62, knR: 86, sp: [4, 0, 0], ch: [2, 0, 0], nk: [-16, 0, 0] }),
      key(1.2, MACACO[4], { pos: [-0.7, 0.74, -0.62], rot: overRight(-236), sp: [12, 0, 0], ch: [8, 0, 0], hpL: [112, 6, 0], hpR: [104, 6, 0], knL: 90, knR: 112, shL: [36, 50, 0], elL: 100 }),
      key(1.32, MACACO[5], { pos: [-0.76, 0.58, -0.66], rot: overRight(-286), sp: [8, 0, 0], ch: [6, 0, 0] }),
      key(1.42, MACACO[6], { pos: [-0.77, 0.52, -0.67], rot: overRight(-316) }),
      key(1.8, MACACO[7], { pos: [-0.77, 0.46, -0.68], rot: overRight(-338), hold: 0.4 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.62, at: [0.14, 0.08, 0.06], flat: true },
      { limb: 'fR', from: 0, to: 0.62, at: [-0.14, 0.08, 0.06], flat: true },
      { limb: 'fL', from: 0.62, to: 0.76, at: [0.144, 0.022, 0.208], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 0.62, to: 0.79, at: [-0.144, 0.022, 0.208], on: 'toes', y: 'floor' },
      { limb: 'hR', from: 0.5, to: 1.2, at: [-0.44, 0.03, -0.24], flat: false },
      { limb: 'fL', from: 1.24, to: 2.2, at: [-0.63, 0.08, -0.66], flat: true },
      { limb: 'fR', from: 1.32, to: 2.2, at: [-0.91, 0.08, -0.66], flat: true },
    ],
  },
  {
    // the same throw with the second arm swung overhead too: from the squat, both hands land with the arms by the ears, the
    // feet come together and snap down
    id: 'two-hand-back-throw',
    name: 'Two-hand throw, arms overhead',
    view: 80,
    tilt: 8,
    speed: 0.45,
    still: 4,
    keys: [
      key(0, MACACO[0], sym({ sh: [60, 8, 0], el: 10 }), { hold: 0.3 }),
      key(0.62, BHS[1], sym({ hp: [104, 22, -8], kn: 108, an: 12 }), { pos: [0, 0.5, -0.18], rot: [0, 6, 0, 0] }),
      key(0.86, BHS[2], { pos: [0, 0.8, -0.36], rot: [0, -34, 0, 0] }),
      ...[3, 4, 5, 6, 7, 8, 9].map((n) => key(BHS_T[n] + 0.02, by(BHS[n], 0, n === 3 ? -0.06 : 0, n === 3 ? 0.12 : 0.18))),
      key(2.1, by(BHS[10], 0, 0, 0.18), { hold: 0.4 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.76, at: [0.09, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 0.76, at: [-0.09, 0.08, 0], flat: true },
      { limb: 'fL', from: 0.76, to: 0.88, at: [0.094, 0.022, 0.148], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 0.76, to: 0.88, at: [-0.094, 0.022, 0.148], on: 'toes', y: 'floor' },
      ...byId('back-handspring').contacts!.slice(4).map((c) => ({ ...c, from: c.from + 0.02, to: c.to + (c.to > 2 ? 0.06 : 0.02), at: c.at && ([c.at[0], c.at[1], c.at[2] + 0.18] as [number, number, number]) })),
    ],
  },
  {
    // back to a waist-high soft platform: arms up, sit back until the body tips, jump up and back with the arms by the ears
    // and land on the upper back
    id: 'back-jump-stack',
    name: 'Jump back onto a waist-high stack',
    view: 80,
    tilt: 8,
    speed: 0.5,
    still: 4,
    props: [{ kind: 'box', z: -1.66, w: 1.3, d: 1.9, h: 0.9, soft: true }],
    keys: [
      key(0, BHS[0], { hold: 0.3 }),
      key(0.66, BHS[1]),
      key(0.88, BHS[2], { rot: [0, -20, 0, 0], pos: [0, 0.93, -0.36], air: 0.24 }),
      key(1.06, BHS[3], sym({ hp: [2, 4, 0], kn: 20, an: -30 }), { rot: [0, -56, 0, 0], sp: [-10, 0, 0], ch: [-10, 0, 0] }),
      key(1.26, BHS[3], sym({ hp: [54, 6, 0], kn: 46, an: -30, sh: [172, 20, 0], el: 8 }), { pos: [0, 1.1, -1.24], rot: [0, -100, 0, 0], sp: [10, 0, 0], ch: [8, 0, 0], nk: [18, 0, 0], land: true }),
      key(1.46, BHS[3], sym({ hp: [84, 8, 0], kn: 58, an: -26, sh: [170, 20, 0], el: 10 }), { pos: [0, 1.04, -1.32], rot: [0, -106, 0, 0], sp: [14, 0, 0], ch: [10, 0, 0], nk: [22, 0, 0] }),
      key(1.95, BHS[3], sym({ hp: [66, 8, 0], kn: 74, an: -20, sh: [168, 20, 0], el: 12 }), { pos: [0, 1.03, -1.32], rot: [0, -92, 0, 0], sp: [4, 0, 0], ch: [4, 0, 0], nk: [12, 0, 0], hold: 0.5 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.8, at: [0.09, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 0.8, at: [-0.09, 0.08, 0], flat: true },
      { limb: 'fL', from: 0.8, to: 0.89, at: [0.094, 0.022, 0.148], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 0.8, to: 0.89, at: [-0.094, 0.022, 0.148], on: 'toes', y: 'floor' },
      { limb: 'trunk', from: 1.26, to: 2.45, y: 'surface' },
    ],
  },
  {
    // over a soft barrel that carries the lower back: sit against it, jump back and roll over it onto the hands, then push
    // off the shoulders and snap the feet down
    id: 'back-handspring-barrel',
    name: 'Back handspring over a barrel',
    view: 80,
    tilt: 8,
    speed: 0.5,
    still: 4,
    props: [{ kind: 'roll', z: -0.68, r: 0.32, len: 1.1 }],
    keys: [
      key(0, BHS[0], { hold: 0.3 }),
      key(0.66, BHS[1], { pos: [0, 0.72, -0.16] }),
      key(0.92, BHS[2], { pos: [0, 0.93, -0.4] }),
      key(1.1, BHS[3], { pos: [0, 0.97, -0.72], rot: [0, -72, 0, 0] }),
      ...[4, 5, 6, 7, 8, 9, 10].map((n) => key(BHS_T[n] + (n === 4 ? 0.21 : 0.23), by(BHS[n], 0, 0, -0.32), n === 10 ? { hold: 0.4 } : {})),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.82, at: [0.09, 0.08, 0], flat: true },
      { limb: 'fR', from: 0, to: 0.82, at: [-0.09, 0.08, 0], flat: true },
      { limb: 'fL', from: 0.82, to: 0.92, at: [0.094, 0.022, 0.148], on: 'toes', y: 'floor' },
      { limb: 'fR', from: 0.82, to: 0.92, at: [-0.094, 0.022, 0.148], on: 'toes', y: 'floor' },
      ...byId('back-handspring').contacts!.slice(4).map((c) => ({ ...c, from: c.from + 0.21, to: c.to + 0.23, at: c.at && ([c.at[0], c.at[1], c.at[2] - 0.32] as [number, number, number]) })),
    ],
  },
];

// ---------------------------------------------------------------- front handspring steps

const FHS = poses(byId('front-handspring'));
const FHS_T = byId('front-handspring').keys.map((k) => k.t);
const WALL_HS = poses(byId('wall-push-off'))[0];
/** the ends of a shoulder pop: grown tall through the shoulders, and sunk between them with straight arms */
const WALL_TALL: Pose = pose(WALL_HS, sym({ sc: [24, 2] }), { pos: [0, 1.118, 0.079] });
const WALL_SUNK: Pose = pose(WALL_HS, sym({ sc: [-12, 0] }), { pos: [0, 1.03, 0.084], nk: [-4, 0, 0] });
const lungeStart: Contact[] = byId('front-handspring').contacts!.slice(0, 6);
const landFeet = (from: number, to: number, y: number, z: number, x = 0.09): Contact[] => [
  { limb: 'fL', from, to: from + 0.1, at: [x + 0.004, y + 0.022, z + 0.148], on: 'toes', y: y || 'floor' },
  { limb: 'fR', from, to: from + 0.1, at: [-x - 0.004, y + 0.022, z + 0.148], on: 'toes', y: y || 'floor' },
  { limb: 'fL', from: from + 0.1, to, at: [x, y + 0.08, z], flat: true },
  { limb: 'fR', from: from + 0.1, to, at: [-x, y + 0.08, z], flat: true },
];
/** on the hands and the feet with the back arched over the padded block between them */
const OVER_BLOCK: Pose = { ...BRIDGE_UP[4], ...sym({ hp: [-16.6, 2, -2], kn: 52.4, an: 20 }), pos: [0, 0.882, 1.474], rot: [0, 279.2, 0, 0], sp: [-47.2, 0, 0], ch: [-45.7, 0, 0], nk: [-30, 0, 0] };
/** the arms reach down in front of the block instead of out over it */
const REACH_DOWN: Pose = sym({ sh: [146, 30, 0], el: 14 });
const BLOCK: NonNullable<Motion['props']> = [
  { kind: 'box', z: 1.65, w: 1.1, d: 0.36, h: 0.55, soft: true },
  { kind: 'mat', z: 2.5, w: 1.4, d: 1.4, h: 0.2 },
];

const LIE_BRIDGE = poses(byId('bridge'));

const FRONT_HANDSPRINGS: Motion[] = [
  {
    // back to the wall, heels on it, elbows locked the whole time: the body sinks down between the shoulders, then a sharp
    // shove of the floor grows it tall again; three pops, close on the arms and shoulders
    id: 'wall-shoulder-pops',
    name: 'Handstand shoulder pops',
    view: 140,
    tilt: 6,
    frame: { min: [-0.36, 0, -0.34], max: [0.36, 1.2, 0.36] },
    loop: 'cycle',
    speed: 0.7,
    still: 0,
    props: [{ kind: 'wall', z: 0.34 }],
    keys: [
      key(0, WALL_TALL, { hold: 0.3 }),
      ...[0, 0.9, 1.8].flatMap((t) => [key(t + 0.65, WALL_SUNK), key(t + 0.82, WALL_TALL, { hold: 0.2 })]),
      key(2.9, WALL_TALL),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 2.9, at: [0.19, 0.03, 0], flat: true, turn: 4 },
      { limb: 'hR', from: 0, to: 2.9, at: [-0.19, 0.03, 0], flat: true, turn: 4 },
    ],
  },
  {
    // a padded block below waist height with a mattress behind it: kick from the lunge up to the handstand in front of it,
    // keep going, arch over the block until the feet come down on the mattress, and roll up to standing
    id: 'front-handspring-obstacle',
    name: 'Kick over a padded obstacle',
    view: 84,
    tilt: 8,
    speed: 0.5,
    still: 7,
    props: BLOCK,
    keys: [
      ...[0, 1, 2, 3, 4, 5].map((n) => key(FHS_T[n], FHS[n], n === 2 ? REACH_DOWN : {}, n ? {} : { hold: 0.3 })),
      key(1.3, FHS[6], { pos: [0, 1.068, 1.234], sp: [-18, 0, 0], ch: [-18, 0, 0], nk: [-18, 0, 0], hpL: [4, 4, 0], hpR: [-16, 4, 0] }),
      key(1.5, FHS[6], sym({ hp: [-8, 4, 0], kn: 34, an: -10 }), { pos: [0, 0.988, 1.4], rot: [0, 246, 0, 0], sp: [-32, 0, 0], ch: [-32, 0, 0], nk: [-24, 0, 0] }),
      key(1.68, OVER_BLOCK),
      key(1.9, OVER_BLOCK, sym({ hp: [-30, 2, -2], kn: 66, an: 22, sh: [150, 100, -40], el: 10 }), { pos: [0, 0.98, 1.8], rot: [0, 290, 0, 0], sp: [-42, 0, 0], ch: [-42, 0, 0] }),
      key(2.16, BRIDGE_UP[7], sym({ hp: [-26, 2, -2], kn: 60, an: 16, sh: [158, 70, 0], pr: 0, wr: [10, 0] }), { pos: [0, 1.08, 2.13], rot: [0, 324, 0, 0], sp: [-28, 0, 0], ch: [-28, 0, 0], nk: [-20, 0, 0] }),
      key(2.44, BRIDGE_UP[8], sym({ wr: [0, 0] }), { pos: [0, 1.13, 2.1], rot: [0, 348, 0, 0] }),
      key(2.85, BRIDGE_UP[9], sym({ wr: [0, 0] }), { pos: [0, 1.17, 2.01], rot: [0, 360, 0, 0], hold: 0.4 }),
    ],
    contacts: [
      ...lungeStart.slice(0, 4),
      { limb: 'hL', from: 0.88, to: 1.7, at: [0.18, 0.03, 1.12], flat: false },
      { limb: 'hR', from: 0.88, to: 1.7, at: [-0.18, 0.03, 1.12], flat: false },
      { limb: 'fL', from: 1.66, to: 3.25, at: [0.09, 0.28, 2.0], flat: true },
      { limb: 'fR', from: 1.66, to: 3.25, at: [-0.09, 0.28, 2.0], flat: true },
    ],
  },
  {
    // the same block, but just past the handstand the arms bend a touch and push hard, so the body flies over the block
    // instead of rolling over it
    id: 'front-handspring-pop',
    name: 'Handspring over the obstacle with a pop',
    view: 84,
    tilt: 8,
    speed: 0.45,
    still: 7,
    props: BLOCK,
    keys: [
      ...[0, 1, 2, 3, 4].map((n) => key(FHS_T[n], FHS[n], n === 2 ? REACH_DOWN : {}, n ? {} : { hold: 0.3 })),
      key(1.09, FHS[5], { pos: [0, 0.99, 1.04], hpL: [50, 0, 0], hpR: [-14, 0, 0] }),
      key(1.24, FHS[6], sym({ hp: [2, 4, 0], kn: 2 }), { pos: [0, 1.14, 1.3] }),
      key(1.38, FHS[7], { pos: [0, 1.22, 1.6] }),
      key(1.51, FHS[8], sym({ hp: [-16, 6, 0] }), { pos: [0, 1.16, 1.86] }),
      key(1.6, FHS[9], { pos: [0, 1.07, 1.96] }),
      key(1.76, FHS[10], { pos: [0, 1.02, 2.03] }),
      key(2.1, FHS[11], { pos: [0, 1.17, 2.08], hold: 0.4 }),
    ],
    contacts: [
      ...lungeStart.slice(0, 4),
      { limb: 'hL', from: 0.88, to: 1.18, at: [0.18, 0.03, 1.12], flat: false },
      { limb: 'hR', from: 0.88, to: 1.18, at: [-0.18, 0.03, 1.12], flat: false },
      ...landFeet(1.52, 2.5, 0.2, 2.1),
    ],
  },
  {
    // handspring from the lunge onto a raised stack of mats: the feet meet it early, still arched, and the chest lifts over
    // them into a tall stand
    id: 'front-handspring-raised-mats',
    name: 'Handspring onto raised mats',
    view: 84,
    tilt: 8,
    speed: 0.45,
    still: 8,
    props: [{ kind: 'box', z: 2.5, w: 1.4, d: 1.4, h: 0.35, soft: true }],
    keys: [
      ...[0, 1, 2, 3, 4, 5].map((n) => key(FHS_T[n], FHS[n], n ? {} : { hold: 0.3 })),
      key(1.22, FHS[6], { pos: [0, 1.1, 1.3] }),
      key(1.33, FHS[7], { pos: [0, 1.16, 1.56], rot: [0, 256, 0, 0] }),
      key(1.42, FHS[8], sym({ hp: [-14, 6, 0], kn: 44, an: 6 }), { pos: [0, 1.19, 1.76], rot: [0, 292, 0, 0], sp: [-16, 0, 0], ch: [-14, 0, 0] }),
      key(1.55, FHS[9], sym({ hp: [2, 6, 0], kn: 52, an: 20 }), { pos: [0, 1.17, 1.96], rot: [0, 326, 0, 0], sp: [-14, 0, 0], ch: [-12, 0, 0] }),
      key(1.74, FHS[10], sym({ hp: [16, 4, 0], kn: 40, an: 18 }), { pos: [0, 1.23, 2.06], rot: [0, 348, 0, 0] }),
      key(2.1, FHS[11], { pos: [0, 1.32, 2.08], hold: 0.45 }),
    ],
    contacts: [
      ...lungeStart,
      ...landFeet(1.42, 2.55, 0.35, 2.1),
    ],
  },
  {
    // lying on the back, hands by the ears: push up into the bridge, bring the weight over the feet, push off the hands and
    // roll up to standing
    id: 'bridge-to-stand',
    name: 'Bridge push-up to standing',
    view: 84,
    tilt: 8,
    speed: 0.7,
    still: 3,
    keys: [
      key(0, LIE_BRIDGE[0], { hold: 0.4 }),
      key(1.0, LIE_BRIDGE[1]),
      key(1.6, LIE_BRIDGE[2]),
      key(2.2, LIE_BRIDGE[3], sym({ hp: [-15.6, 8, -6], kn: 55 }), { pos: [0, 0.737, -0.107], rot: [0, -73.3, 0, 0], sp: [-35, 0, 0], ch: [-35, 0, 0], hold: 0.5 }),
      key(3.4, LIE_BRIDGE[3], sym({ hp: [-34, 2, -2], kn: 66 }), { pos: [0, 0.756, 0.043], rot: [0, -85.2, 0, 0], sp: [-30, 0, 0], ch: [-30, 0, 0] }),
      key(3.7, BRIDGE_UP[6], sym({ sh: [160, 12, -6], el: 16, pr: 50, wr: [70, 8] }), { pos: [0, 0.83, 0.36], rot: [0, -66, 0, 0] }),
      key(3.96, BRIDGE_UP[7], sym({ sh: [166, 14, -4], el: 6, pr: 30, wr: [20, 0] }), { pos: [0, 0.87, 0.47] }),
      key(4.25, BRIDGE_UP[8], sym({ sh: [172, 14, 0], el: 2, pr: 10, wr: [0, 0] }), { pos: [0, 0.94, 0.41] }),
      key(4.7, BRIDGE_UP[9], sym({ sh: [174, 14, 0], el: 0, pr: 0, wr: [0, 0] }), { pos: [0, 0.97, 0.33], hold: 0.4 }),
    ],
    contacts: [
      { limb: 'trunk', from: 0, to: 1.0, y: 'floor' },
      { limb: 'hL', from: 0, to: 3.39, at: [0.21, 0.03, -0.62], flat: true, turn: -10 },
      { limb: 'hR', from: 0, to: 3.39, at: [-0.21, 0.03, -0.62], flat: true, turn: -10 },
      { limb: 'fL', from: 0, to: 5.1, at: [0.12, 0.08, 0.33], flat: true },
      { limb: 'fR', from: 0, to: 5.1, at: [-0.12, 0.08, 0.33], flat: true },
    ],
  },
];

// ---------------------------------------------------------------- run-up, step, low hop and lunge

/** where the run goes: along +z (figure facing front) or along +x (figure turned left, as the wheels are) */
type Way = 'z' | 'x';
const placed = (way: Way, fwd: number, y: number, lean: number): Pose => (way === 'z' ? { pos: [0, y, fwd], rot: [0, lean, 0, 0] } : { pos: [fwd, y, 0], rot: [0, 0, lean, 90] });
const spot = (way: Way, fwd: number, y: number, left: number): [number, number, number] => (way === 'z' ? [left, y, fwd] : [fwd, y, -left]);
const step = (way: Way, limb: 'fL' | 'fR', from: number, to: number, fwd: number): Contact[] => [
  { limb, from, to: to - 0.09, at: spot(way, fwd, 0.08, limb === 'fL' ? 0.07 : -0.07), flat: true },
  { limb, from: to - 0.09, to, at: spot(way, fwd + 0.148, 0.022, limb === 'fL' ? 0.072 : -0.072), on: 'toes', y: 'floor' },
];
const legs = (L: [number, number, number], R: [number, number, number]): Pose => ({ hpL: [L[0], 2, 0], knL: L[1], anL: L[2], toL: 0, hpR: [R[0], 2, 0], knR: R[1], anR: R[2], toR: 0 });
const ARMS_DOWN: Pose = sym({ sh: [-24, 10, 0], el: 30, pr: 0, wr: [0, 0] });
const ARMS_UP: Pose = sym({ sh: [168, 14, 0], el: 4, pr: 0, wr: [0, 0], sc: [12, 0] });

/**
 * Two running steps and a long, low hop into the lunge. `rear` is where the rear foot (right) lands, the front foot
 * (left) lands `lunge` further on at time `t`. The hop leaves the right foot, or the left one with `lead`.
 */
function runUp(way: Way, t: number, rear: number, lunge: number, lead = false, short = false): { keys: Key[]; contacts: Contact[] } {
  const off = lead ? 'fL' : 'fR';
  const run = lead ? 'fR' : 'fL';
  // legs named by their part in the step, whichever side takes off
  const two = (a: [number, number, number], b: [number, number, number]) => (lead ? legs(a, b) : legs(b, a));
  const at = (dt: number, fwd: number, y: number, lean: number, ...rest: Pose[]) => key(t + dt, STAND, placed(way, rear + fwd, y, lean), ...rest);
  const out: { keys: Key[]; contacts: Contact[] } = {
    keys: [
      { ...at(-1.72, -2.5, 0.97, 2, ARMS_DOWN, sym({ sh: [4, 10, 0], el: 12 })), hold: 0.3 },
      // first step
      at(-1.2, -2.14, 0.95, 10, sym({ sh: [20, 10, 0], el: 40 }), two([-16, 18, -20], [42, 68, 8])),
      at(-0.98, -1.76, 0.94, 10, ARMS_DOWN, two([-2, 84, -8], [30, 18, 6])),
      at(-0.82, -1.36, 0.95, 10, ARMS_DOWN, two([44, 60, -6], [-18, 14, -26])),
      // second step: the hop leaves this foot, the other knee swings up, the arms rise
      at(-0.66, -1.0, 0.92, 6, sym({ sh: [20, 10, 0], el: 30 }), two([26, 26, 10], [0, 74, -20])),
      at(-0.5, -0.66, 0.96, 6, sym({ sh: [110, 14, 0], el: 20 }), two([-20, 8, -36], [58, 74, -10])),
      at(-0.36, -0.36, 1.0, 4, ARMS_UP, lead ? legs([-12, 66, -20], [24, 26, -4]) : legs([56, 64, -14], [-16, 42, -10])),
      // the rear foot lands first, the front leg reaches forward
      at(-0.24, -0.1, 0.94, 4, ARMS_UP, legs([lead ? 40 : 54, lead ? 74 : 48, lead ? 6 : -14], [-4, 16, 12])),
      at(0, 0.34, 0.89, 12, ARMS_UP, legs([46, 26, 4], [-30, 6, -22])),
    ],
    contacts: [
      ...step(way, off, 0, t - 1.12, rear - 2.52),
      ...step(way, run, 0, t - 1.42, rear - 2.52),
      ...step(way, run, t - 1.04, t - 0.8, rear - 1.72),
      ...step(way, off, t - 0.72, t - 0.48, rear - 0.98),
      ...step(way, 'fR', t - 0.27, t + 0.1, rear),
      { limb: 'fL', from: t - 0.01, to: t + 0.2, at: spot(way, rear + lunge, 0.08, way === 'z' ? 0.09 : 0.07), flat: true },
    ],
  };
  if (!short) return out;
  // only the hop: start standing where the last running step would land
  return {
    keys: [{ ...at(-1.36, -1.0, 0.97, 1, ARMS_DOWN, sym({ sh: [6, 12, 0], el: 8 })), hold: 0.3 }, at(-0.74, -0.96, 0.9, 6, ARMS_DOWN, two([34, 40, 14], [30, 72, 6])), ...out.keys.slice(5)],
    contacts: [...step(way, run, 0, t - 0.86, rear - 1.02), ...step(way, off, 0, t - 0.48, rear - 0.98), ...out.contacts.slice(8)],
  };
}
/** a motion's own keys and contacts from key `n` on, moved by dt and dx or dz */
const tail = (m: Motion, n: number, dt: number, dx = 0, dz = 0) => ({
  keys: poses(m).slice(n).map((p, i): Key => ({ ...by(p, dx, 0, dz), t: m.keys[n + i].t + dt, ...(m.keys[n + i].hold ? { hold: m.keys[n + i].hold } : {}) })),
  contacts: (from: number): Contact[] =>
    m.contacts!.filter((c) => c.to > from).map((c) => ({ ...c, from: Math.max(c.from, from) + dt, to: c.to + dt, ...(c.at ? { at: [c.at[0] + dx, c.at[1], c.at[2] + dz] as [number, number, number] } : {}) })),
});

const RUN_T = 1.72;
const frontRun = runUp('z', RUN_T, -0.3, 0.66);
const RUN_FHS = tail(byId('front-handspring'), 2, RUN_T - 0.4);

const RUNS: Motion[] = [
  {
    // a short run, a low hop into the lunge, then the handspring: long reach, block through the shoulders, chest up
    id: 'front-handspring-run-up',
    name: 'Front handspring with a run-up',
    view: 84,
    tilt: 8,
    speed: 0.5,
    still: 13,
    keys: [...frontRun.keys, ...RUN_FHS.keys],
    contacts: [...frontRun.contacts, ...RUN_FHS.contacts(0.61)],
  },
];

// ---------------------------------------------------------------- cartwheels

const CW = byId('cartwheel');
const CWP = poses(CW);
const CWK = CW.keys;
const CW_MID = 1.38;
const CW_CX = 1.22;
const V = (x: number, y: number, z: number): [number, number, number] => [x, y, z];

/** a wheel's way out from its way in, as in the cartwheel: mirrored across x = cx and played backward around `mid` */
function wheel(entry: Key[], mid = CW_MID, cx = CW_CX): Key[] {
  const out = [...entry];
  for (let i = entry.length - 2; i >= 0; i--) {
    const { hold = 0, air, land, ...k } = entry[i];
    const m = mirror(k);
    const [x, y, z] = m.pos!;
    const [h, s, r, tw] = m.rot!;
    out.push({ ...m, pos: [x + 2 * cx, y, z], rot: [h, s, r + 360, tw], t: 2 * mid - k.t - hold, ...(hold ? { hold } : {}), ...(air ? { land: true } : {}), ...(land ? { air: 0 } : {}) });
  }
  return out;
}
const wheelPins = (entry: Contact[], mid = CW_MID, cx = CW_CX): Contact[] => [
  ...entry,
  ...mirrorContacts(entry, 0).map((c) => ({ ...c, from: 2 * mid - c.to, to: 2 * mid - c.from, ...(c.at ? { at: V(c.at[0] + 2 * cx, c.at[1], c.at[2]) } : {}) })),
];
/** a motion there and its mirror image back again: starts where the first one ends */
const andBack = (a: Motion, b: Motion, t: number, dx: number): Pick<Motion, 'keys' | 'contacts' | 'loop'> => ({
  loop: 'cycle',
  keys: [
    ...a.keys.map((k, i) => (i === a.keys.length - 1 ? { ...k, hold: 0.3 } : k)),
    ...mirrorKeys(
      b.keys.map((k, i) => ({ ...poses(b)[i], ...k })),
      t,
    )
      .slice(1)
      .map((k, i, all) => ({ ...k, pos: V((k.pos?.[0] ?? 0) + dx, k.pos?.[1] ?? 0.98, k.pos?.[2] ?? 0), rot: [k.rot![0], k.rot![1], k.rot![2] + 360, k.rot![3]] as [number, number, number, number], ...(i === all.length - 1 ? { hold: undefined } : {}) })),
  ],
  contacts: [
    ...a.contacts!.map((c) => ({ ...c, to: Math.min(c.to, t + 0.3) })),
    ...mirrorContacts(b.contacts!, t).map((c) => ({ ...c, to: Math.min(c.to, t + b.keys[b.keys.length - 1].t), ...(c.at ? { at: V(c.at[0] + dx, c.at[1], c.at[2]) } : {}) })),
  ],
});

const cwRun = runUp('x', RUN_T - 0.36, -0.28, 0.58, true, true);
const CW_AFTER = tail(CW, 2, RUN_T - 0.36 - 0.56);
const roRun = runUp('x', RUN_T, -0.28, 0.58);
const RO = byId('round-off');
const RO_AFTER = tail(RO, 2, RUN_T - 0.56);
/** the first five keys of the cartwheel and the pins that go with them */
const cwEntry = CWK.slice(0, 5);
const cwEntryPins = CW.contacts!.slice(0, 3);

/** side-on straddle stand, arms up and out */
const SIDE_STAND: Pose = pose(STAND, sym({ hp: [20, 90, 0], kn: 4, sh: [152, 90, 0], sc: [12, 0], el: 6, pr: 0 }), { pos: [0, 0.93, 0] });
const sideWheelIn: Key[] = [
  key(0, SIDE_STAND, { hold: 0.35 }),
  // the lead leg bends, the body leans over it toward the lead hand
  key(0.72, SIDE_STAND, { pos: [0.14, 0.84, 0], rot: [0, 0, 32, 0], sp: [0, 4, 0], ch: [0, 4, 0], hpL: [50, 80, -20], knL: 44, anL: 6, hpR: [14, 90, 0], knR: 6, shL: [156, 90, 0], shR: [150, 90, 0] }),
  key(0.94, SIDE_STAND, { pos: [0.31, 0.81, 0], rot: [0, 0, 66, 0], sp: [2, 7, 0], ch: [2, 7, 0], nk: [-10, 0, 0], hpL: [84, 78, -30], knL: 62, anL: 18, hpR: [24, 90, 0], knR: 16, anR: -20 }),
  // lead hand down on the line, the rear leg swings up bent
  key(1.12, SIDE_STAND, { pos: [0.52, 0.875, 0], rot: [0, 0, 96, 0], sp: [2, 10, 0], ch: [2, 10, 0], nk: [-12, 0, 0], hpL: [109, 80, -30], knL: 82, anL: -10, toL: 16, hpR: [40, 90, 0], knR: 34, anR: -30, shL: [150, 95, -70], elL: 14, prL: 100, wrL: [80, -10] }),
  key(1.26, CWP[4], { pos: [0.785, 1.03, 0], rot: [0, 0, 128, 0], sp: [2, 12, 0], ch: [2, 12, 0], hpL: [90, 84, -20], knL: 52, anL: -20, toL: 0, hpR: [50, 90, 0], knR: 34, anR: -30, shR: [150, 95, -80] }),
  // second hand down
  key(1.4, CWP[4], { pos: [1.05, 1.045, 0], rot: [0, 0, 155, 0], sp: [2, 8, 0], ch: [2, 8, 0], hpL: [72, 88, -10], knL: 34, hpR: [54, 90, 0], knR: 34 }),
  key(1.56, CWP[5], sym({ hp: [62, 90, -10], kn: 34 })),
];
const SIDE_MID = 1.56;
const sideWheelPins: Contact[] = [
  { limb: 'fR', from: 0, to: 0.72, at: V(-0.33, 0.08, 0), flat: true, yaw: -30 },
  { limb: 'fL', from: 0, to: 1.0, at: V(0.33, 0.08, 0), flat: true, yaw: 45 },
  { limb: 'fL', from: 1.0, to: 1.1, at: V(0.435, 0.022, 0.105), on: 'toes', y: 'floor' },
  { limb: 'hL', from: 1.12, to: 1.72, at: V(0.98, 0.03, 0), flat: true, yaw: 70 },
];

// kicking from side to side over the line with the hands planted: x of the line, and each pass's hip height
const LINE_X = 0.26;
const KICK_SQUAT = poses(byId('line-hop'))[0];
const KICK_HANDS: Pose = sym({ sh: [84, 10, 0], el: 8, pr: 88, wr: [80, 0] });
const KICK_MID = poses(byId('line-hop'))[1];
const passes: { s: number; y: number; z: number; f: number; sh: number; up: [number, number]; down: [number, number] }[] = [
  // salto, hips up, hips forward, spine rounding, arms; knees of the leading and the trailing leg going up and coming
  // down: a little higher each time
  { s: 98, y: 0.777, z: 0.097, f: 20, sh: 94, up: [122, 118], down: [102, 109] },
  { s: 114, y: 0.843, z: 0.132, f: 14, sh: 108, up: [109, 101], down: [89, 94] },
  { s: 130, y: 0.9, z: 0.187, f: 9, sh: 126, up: [92, 84], down: [74, 79] },
  { s: 148, y: 0.965, z: 0.27, f: 5, sh: 146, up: [75, 70], down: [53, 61] },
];
const PASS = 1.2;
const kickKeys: Key[] = passes.flatMap(({ s, y, z, f, sh, up, down }, i): Key[] => {
  const d = i % 2 ? -1 : 1; // first over to the left, then back
  const t = i * PASS;
  const flip = (p: Pose): Pose => (d > 0 ? p : mirror(p));
  const x = (v: number) => (d > 0 ? LINE_X + v : -LINE_X + v); // before mirroring
  const spine = (k: number): Pose => ({ sp: [f + (24 - f) * k, 0, 0], ch: [f + (22 - f) * k, 0, 0], nk: [-22, 0, 0], ...sym({ sh: [64 + (sh - 64) * (1 - k), 10, 0], el: 8, pr: 88, wr: [80, 0] }) });
  const h = (k: number) => 0.45 + (y - 0.45) * k;
  const fwd = (k: number) => -0.06 + (z + 0.06) * k;
  const sal = (k: number) => 52 + (s - 52) * k;
  const at = (dt: number, k: number, dx: number, roll: number, ...rest: Pose[]) => key(t + dt, flip(pose(KICK_MID, spine(1 - k), { pos: [x(dx), h(k), fwd(k)], rot: [0, sal(k), roll, 0] }, ...rest)));
  return [
    { ...key(t, flip(pose(KICK_SQUAT, KICK_HANDS, { pos: [x(-0.18), 0.45, -0.06], rot: [0, 57, 0, 0] }))), hold: 0.08 },
    at(0.37, 0.72, -0.1, -4, { hpL: [116, 24, -8], knL: up[0], anL: -4, hpR: [121, 6, 0], knR: up[1], anR: 6 }),
    at(0.565, 1, 0, 0, sym({ hp: [92, 34, -10], kn: 100 - s / 3, an: -30 })),
    at(0.75, 0.74, 0.1, 4, { hpR: [111, 24, -8], knR: down[1], anR: -20, hpL: [123, 10, 0], knL: down[0], anL: 22 }),
    // the leading foot touches first, on its ball
    key(t + 0.9, flip(pose(KICK_MID, KICK_HANDS, { pos: [x(0.14), 0.61, 0.02], rot: [0, 80, 2, 0], sp: [20, 0, 0], ch: [18, 0, 0], nk: [-22, 0, 0], hpL: [128, 8, -8], knL: 121, anL: 36, hpR: [124, 16, -8], knR: 130, anR: 24 }))),
    key(t + 1.02, flip(pose(KICK_SQUAT, KICK_HANDS, { pos: [x(0.17), 0.48, -0.03], rot: [0, 60, 0, 0] }))),
  ];
});
const kickPins: Contact[] = [
  { limb: 'hL', from: 0, to: 4 * PASS, at: V(0.41, 0.03, 0.46), flat: true, yaw: 12 },
  { limb: 'hR', from: 0, to: 4 * PASS, at: V(0.11, 0.03, 0.46), flat: true, yaw: -12 },
  ...[0, 1, 2, 3, 4].flatMap((i): Contact[] => {
    const right = i % 2 === 0;
    const x0 = right ? 0.08 : 0.44;
    // the trailing foot leaves last and the leading foot lands first
    const inLate = i ? 0.06 : 0;
    const a = i * PASS;
    const from = (lead: boolean) => Math.max(0, a - 0.24 + (lead ? 0 : inLate));
    const to = (lead: boolean) => Math.min(4 * PASS, a + (lead ? 0.23 : 0.31));
    return i === 4
      ? [
          { limb: 'fL', from: from(false), to: 4 * PASS, at: V(x0 + 0.12, 0.08, -0.04), flat: true },
          { limb: 'fR', from: from(true), to: 4 * PASS, at: V(x0 - 0.12, 0.08, -0.04), flat: true },
        ]
      : [
          { limb: 'fL', from: from(!right), to: to(right), at: V(x0 + 0.12, 0.08, -0.04), flat: true },
          { limb: 'fR', from: from(right), to: to(!right), at: V(x0 - 0.12, 0.08, -0.04), flat: true },
        ];
  }),
];

const CARTWHEELS: Motion[] = [
  {
    // hands planted astride the line, the legs kick over from one side to the other and back, the hips a little higher on
    // every pass until they are over the shoulders
    id: 'side-kicks-over-line',
    name: 'Side kicks, hips rising',
    view: 24,
    tilt: 14,
    loop: 'cycle',
    speed: 0.6,
    still: 14,
    props: [{ kind: 'line', x: LINE_X, z: 0.1, along: 'z', len: 1.4 }],
    keys: [...kickKeys, { ...kickKeys[0], t: 4 * PASS, hold: undefined }],
    contacts: kickPins,
  },
  {
    // from a side-on stand with the arms up: lean over the lead leg, hand, hand, the bent legs go over one after the other,
    // foot, foot, and the chest faces the same way all along
    id: 'sideways-cartwheel',
    name: 'Sideways cartwheel',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 6,
    props: [{ kind: 'line', x: CW_CX, z: 0, along: 'x', len: 3.4 }],
    keys: wheel(sideWheelIn, SIDE_MID),
    contacts: wheelPins(sideWheelPins, SIDE_MID),
  },
  {
    // a left cartwheel out and its mirror image, the right hand leading, back along the same line
    id: 'cartwheel-both-sides',
    name: 'Cartwheels on both sides',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 4,
    ...andBack(CW, CW, 2.46, 2 * CW_CX),
  },
  {
    // a small hop off the lead leg into the lunge, then a cartwheel with the legs straight and wide over the top, standing
    // tall on the line at the end
    id: 'cartwheel-hop-entry',
    name: 'Cartwheel with a hop',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 10,
    keys: [
      ...cwRun.keys,
      key(RUN_T - 0.36 + 0.16, CWP[1], { pos: [0.22, 0.85, 0], rot: [0, 0, 44, 82] }),
      ...CW_AFTER.keys.slice(0, -1),
      { ...CW_AFTER.keys[CW_AFTER.keys.length - 1], pos: V(2.42, 0.94, 0), rot: [0, 0, 358, -90], hold: 0.4 },
    ],
    contacts: [...cwRun.contacts, ...CW_AFTER.contacts(0.72).map((c) => ({ ...c, to: c.to + (c.to > 3 ? 0.1 : 0) }))],
  },
  {
    // a cartwheel whose legs close at the top: both feet come down together, side-on, and the body stands up over them
    id: 'cartwheel-two-feet',
    name: 'Cartwheel landing on two feet',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 6,
    keys: [
      ...cwEntry,
      key(1.37, CWP[5], sym({ hp: [36, 90, -10] })),
      key(1.5, CWP[6], sym({ hp: [8, 60, 0], kn: 0, an: -38 }), { pos: [1.43, 1.06, 0], rot: [0, 0, 206, -14], sp: [6, -8, 0], ch: [4, -8, 0] }),
      key(1.62, CWP[7], sym({ hp: [30, 30, 0], kn: 4, an: -30, to: 0 }), { pos: [1.69, 0.995, 0], rot: [0, 0, 236, -36], sp: [10, -6, 0], ch: [8, -6, 0], shL: [140, 50, 0], elL: 14, prL: 0, wrL: [0, 0] }),
      key(1.75, STAND, sym({ hp: [36, 20, 0], kn: 26, an: -10, sh: [134, 55, 0], el: 16, pr: 40, wr: [30, 0] }), { pos: [1.9, 0.98, 0], rot: [0, 0, 292, -56], sp: [10, -2, 0], ch: [6, -2, 0] }),
      key(1.86, STAND, sym({ hp: [44, 14, -4], kn: 58, an: 18, sh: [116, 60, 0], el: 14 }), { pos: [2.05, 0.84, 0], rot: [0, 0, 334, -70], sp: [8, 0, 0], ch: [4, 0, 0] }),
      key(2.3, STAND, sym({ hp: [3, 60, 0], kn: 4, sh: [150, 60, 0], sc: [12, 0], el: 4 }), { pos: [2.14, 0.97, 0], rot: [0, 0, 360, -74], hold: 0.4 }),
    ],
    contacts: [
      ...cwEntryPins,
      { limb: 'hL', from: 0.98, to: 1.45, at: V(0.98, 0.03, 0), flat: true, yaw: 110 },
      { limb: 'hR', from: 1.22, to: 1.63, at: V(1.46, 0.03, 0), flat: true, yaw: -110 },
      { limb: 'fL', from: 1.84, to: 2.7, at: V(2.16, 0.08, 0.1), flat: true },
      { limb: 'fR', from: 1.84, to: 2.7, at: V(2.12, 0.08, -0.1), flat: true },
    ],
  },
  {
    // two running steps, a long, low hop into the lunge, then the round-off
    id: 'round-off-hop',
    name: 'Round-off with a hop',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 14,
    keys: [...roRun.keys, key(RUN_T + 0.16, CWP[1], { pos: [0.22, 0.85, 0], rot: [0, 0, 44, 82] }), ...RO_AFTER.keys],
    contacts: [...roRun.contacts, ...RO_AFTER.contacts(0.72)],
  },
];

// ---------------------------------------------------------------- toward one hand and none

const FIRST = byId('one-hand-cartwheel');
const SECOND = byId('second-hand-cartwheel');
const FIRSTP = poses(FIRST);
const SECONDP = poses(SECOND);
/** the cartwheel's clock from the kick to the landing run faster: `f` of the time between 0.62 and 2.14 */
const quick = (t: number, f: number) => (t <= 0.62 ? t : t <= 2.14 ? 0.62 + (t - 0.62) * f : t - 1.52 * (1 - f));
const FAST = 0.85;
const SIDE_PLANK = poses(byId('side-plank'));

/** side plank on a straight arm with the hips sunk to the floor */
const PLANK_DOWN: Pose = pose(SIDE_PLANK[1], { pos: [-0.444, 0.26, 0], rot: [0, 0, 73.9, 0], sp: [0, -35.6, 0], ch: [0, -25.3, 0], nk: [0, 24, 0], scL: [4, 0], hpL: [-8.9, 90, 0], hpR: [-1.5, -90, 0], shL: [120, 90, 0], elL: 0, prL: 0, wrL: [80, 0], hdL: 0, shR: [-60, -56, 54], elR: 132 });

/** the second arm reaching down with a bent elbow, the hand hanging so that only its fingertips can touch */
const BRUSH: [number, [number, number, number], number][] = [
  [1.1, [118, 98, -90], 50],
  [1.22, [80, 98, -90], 82],
  [1.38, [140, 94, -76], 38],
  [1.54, [122, 86, -50], 62],
  [1.66, [108, 60, 0], 66],
  [1.78, [124, 40, 40], 60],
];
const brush = (t: number): Pose => {
  const b = BRUSH.find(([a]) => Math.abs(a - t) < 0.01);
  return b ? { shR: b[1], elR: b[2], wrR: [12, 0], hdR: 0.2 } : {};
};

const ONE_HANDS: Motion[] = [
  {
    // the cartwheel with a hard kick: the legs straight and in a full split over the top, everything quicker
    id: 'fast-cartwheel',
    name: 'Fast straight-leg cartwheel',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 5,
    keys: CWP.map((p, i): Key => {
      const k = CWK[i];
      const over = k.t >= 1.05 && k.t <= 1.7;
      return { ...p, ...(over ? { knL: 0, knR: 0, hpL: V(k.t === CW_MID ? 76 : p.hpL![0], p.hpL![1], p.hpL![2]), hpR: V(k.t === CW_MID ? 76 : p.hpR![0], p.hpR![1], p.hpR![2]) } : {}), t: quick(k.t, FAST), ...(k.hold ? { hold: k.hold } : {}) };
    }),
    contacts: CW.contacts!.map((c) => ({ ...c, from: quick(c.from, FAST), to: quick(c.to, FAST) })),
  },
  {
    // over the first arm, the second hand only brushing the floor with its fingertips as the hips pass
    id: 'fingertip-second-hand-cartwheel',
    name: 'Cartwheel, second hand on the fingertips',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 5,
    keys: FIRSTP.map((p, i): Key => {
      const { t, hold } = FIRST.keys[i];
      const { shR, elR, prR, wrR } = CWP[i];
      return { ...p, shR, elR, prR, wrR, ...brush(t), t, ...(hold ? { hold } : {}) };
    }),
    contacts: [...FIRST.contacts!, { limb: 'hR', from: 1.32, to: 1.47, at: V(1.5, 0.006, 0), on: 'fingers' }],
  },
  {
    // out over the first hand only, then back over the second hand only, along one line
    id: 'one-hand-cartwheel-both',
    name: 'One-handed cartwheels, both versions',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 4,
    ...andBack(FIRST, SECOND, 2.46, 2 * CW_CX),
  },
  {
    // up onto one straight arm: hand under the shoulder, body in one line, free hand on the hip
    id: 'straight-arm-side-plank',
    name: 'Straight-arm side plank',
    view: 12,
    tilt: 8,
    loop: 'cycle',
    speed: 0.6,
    still: 1,
    keys: [
      key(0, PLANK_DOWN, { hold: 0.4 }),
      key(1.2, SIDE_PLANK[1], { pos: [-0.506, 0.508, 0], rot: [0, 0, 61.4, 0], shL: [61, 90, 0], elL: 0, prL: 0, wrL: [82, 0], hdL: 0, scL: [-4, 4], hold: 2.8 }),
      key(5.0, PLANK_DOWN),
    ],
    contacts: [
      { limb: 'hL', from: 0, to: 5.0, at: V(0, 0.03, 0), flat: true },
      { limb: 'fL', from: 0, to: 5.0, at: V(-1.29, 0.05, 0) },
    ],
  },
];

const AER = byId('aerial');
const AERP = poses(AER);
const AERK = AER.keys;

const AER_T = 1; // just past the middle of the flight
const SLOPE_X = 0.1;
const SLOPE_D = 2.9;
const SLOPE_H = 0.42;
/** height of the slope's surface at x */
const slopeY = (x: number) => Math.max(0, Math.min(1, (SLOPE_X + SLOPE_D / 2 - x) / SLOPE_D)) * SLOPE_H;

const SKIP_T = 1.36;
/** the aerial starts from the lunge the skip lands in */
const SKIP_DT = SKIP_T - 0.18;
const skip = runUp('x', SKIP_T, -0.95, 0.57, true, true);
const pick = ({ hold, air, land }: Key): Partial<Key> => ({ ...(hold ? { hold } : {}), ...(air ? { air } : {}), ...(land ? { land } : {}) });
/** a whole motion on top of a thick mat: everything `h` higher */
const onMat = (keys: Key[], contacts: Contact[], h: number, mat: { x: number; w: number; d: number }): Pick<Motion, 'keys' | 'contacts' | 'props'> => ({
  props: [{ kind: 'mat', z: 0, h, ...mat }],
  keys: keys.map((k) => ({ ...by(k, 0, h, 0), t: k.t, ...pick(k) })),
  contacts: contacts.map((c) => ({ ...c, y: 'surface' as const })),
});

const AERIALS: Motion[] = [
  {
    // a step into the lunge, the chest drops over the lead foot while the rear leg swings high behind, arms sweeping down
    // and back; no flight, the leg comes down again and steps out
    id: 'aerial-lean-kick',
    name: 'Lean and kick',
    view: 'front',
    tilt: 8,
    speed: 0.6,
    still: 4,
    keys: [
      key(0, STAND, placed('x', -0.98, 0.97, 1), { hold: 0.3 }),
      key(0.62, STAND, placed('x', -0.84, 0.96, 6), sym({ sh: [130, 14, 0], el: 10 }), legs([40, 44, -4], [-8, 8, -8])),
      key(0.92, AERP[0], { hpL: [48, 0, 0], knL: 38, anL: 6 }),
      key(1.24, AERP[2], { pos: [-0.46, 0.85, 0], rot: [0, 0, 34, 90], sp: [12, 0, 0], ch: [8, 0, 0], shL: [10, 10, 0], shR: [10, 10, 0], hpL: [74, 0, 0], knL: 50, anL: 14, hpR: [-14, 0, 0], knR: 44, anR: -28, toR: 0 }),
      // chest on the thigh, back leg high
      key(1.5, AERP[2], { pos: [-0.4, 0.88, 0], rot: [0, 0, 88, 90], sp: [20, 0, 0], ch: [14, 0, 0], nk: [-20, 0, 0], shL: [-34, 10, 0], shR: [-34, 10, 0], hpL: [108, 0, 0], knL: 26, anL: 8, hpR: [-34, 0, 0], knR: 6, anR: -38, toR: 0, hold: 0.12 }),
      key(1.94, AERP[2], { pos: [-0.36, 0.88, 0], rot: [0, 0, 40, 90], sp: [10, 0, 0], ch: [6, 0, 0], shL: [30, 20, 0], shR: [30, 20, 0], hpL: [60, 0, 0], knL: 28, anL: 8, hpR: [-2, 0, 0], knR: 52, anR: -20, toR: 0 }),
      key(2.16, STAND, placed('x', -0.26, 0.93, 14), sym({ sh: [46, 24, 0], el: 14 }), legs([22, 16, 6], [40, 66, 14])),
      // the leg steps through and the body stands up over it
      key(2.36, STAND, placed('x', -0.06, 0.92, 6), sym({ sh: [60, 24, 0], el: 14 }), legs([-16, 12, -8], [34, 24, 8])),
      key(2.62, STAND, placed('x', 0.1, 0.95, 3), sym({ sh: [30, 18, 0], el: 12 }), legs([18, 62, 8], [14, 14, 4])),
      key(2.94, STAND, placed('x', 0.18, 0.97, 0), sym({ sh: [10, 12, 0], el: 8 }), { hold: 0.4 }),
    ],
    contacts: [
      { limb: 'fL', from: 0, to: 0.3, at: V(-0.98, 0.08, -0.09), flat: true },
      { limb: 'fR', from: 0, to: 0.84, at: V(-0.98, 0.08, 0.09), flat: true },
      { limb: 'fR', from: 0.84, to: 1.02, at: V(-0.832, 0.022, 0.09), on: 'toes', y: 'floor' },
      { limb: 'fL', from: 0.86, to: 2.3, at: V(-0.38, 0.08, -0.09), flat: true },
      { limb: 'fL', from: 2.3, to: 2.5, at: V(-0.232, 0.022, -0.09), on: 'toes', y: 'floor' },
      { limb: 'fR', from: 2.3, to: 3.34, at: V(0.18, 0.08, 0.09), flat: true },
      { limb: 'fL', from: 2.86, to: 3.34, at: V(0.18, 0.08, -0.09), flat: true },
    ],
  },
  {
    // arms whip down and back, the rear leg drives up and the lead leg springs: half a turn in the air with the chest
    // leaning, landing on the leg that kicked, then the other, facing back
    id: 'aerial-half-turn-jump',
    name: 'Arm-swing jump off the lead leg',
    view: 'front',
    tilt: 8,
    speed: 0.45,
    still: 5,
    keys: [
      { ...AERP[0], t: 0, hold: 0.3 },
      { ...AERP[1], t: 0.42 },
      { ...AERP[2], t: 0.53 },
      key(0.73, AERP[3], { pos: [-0.27, 1.0, 0], rot: [0, 0, 40, 70], sp: [10, 4, 0], ch: [6, 4, 0], nk: [-10, 0, 0], shL: [60, 60, 0], shR: [60, 60, 0], hpL: [46, 10, 0], knL: 12, anL: -34, toL: 30, hpR: [56, 150, 0], knR: 14, anR: -34, air: 0.26 }),
      key(0.91, AERP[5], { rot: [0, 0, 50, 10], sp: [6, 8, 0], ch: [4, 8, 0], nk: [-10, 0, 0], shL: [84, 80, 0], shR: [84, 80, 0], hpL: [26, 90, 0], knL: 8, anL: -34, hpR: [56, 92, 0], knR: 10, anR: -34 }),
      key(1.04, AERP[5], { rot: [0, 0, 36, -34], sp: [6, 4, 0], ch: [4, 4, 0], nk: [-8, 0, 0], shL: [90, 76, 0], shR: [90, 76, 0], hpL: [42, 140, 0], knL: 10, anL: -34, hpR: [22, 80, 0], knR: 10, anR: -30 }),
      key(1.16, AERP[7], { pos: [0.4, 0.97, 0], rot: [0, 0, 20, -66], sp: [6, 0, 0], ch: [4, 0, 0], nk: [-6, 0, 0], shL: [96, 70, 0], shR: [96, 70, 0], hpR: [6, 60, 0], knR: 14, anR: -20, toR: 0, hpL: [50, 164, 0], knL: 14, anL: -20, toL: 0, land: true }),
      key(1.4, STAND, { pos: [0.48, 0.86, 0], rot: [0, 0, -2, -86], sp: [8, 0, 0], hpR: [34, 0, 0], knR: 46, anR: 14, hpL: [30, 180, 0], knL: 30, anL: 6 }, sym({ sh: [110, 40, 0], el: 14 })),
      key(1.95, STAND, { pos: [0.58, 0.95, 0], rot: [0, 0, 0, -90], hpR: [16, 0, 0], knR: 12, anR: 2, hpL: [20, 180, 0], knL: 6, anL: 12 }, sym({ sh: [160, 20, 0], el: 6 }), { hold: 0.35 }),
    ],
    contacts: [
      ...AER.contacts!.slice(0, 4),
      { limb: 'fR', from: 1.16, to: 1.26, at: V(0.262, 0.022, -0.07), on: 'toes', y: 'floor' },
      { limb: 'fR', from: 1.26, to: 2.3, at: V(0.41, 0.08, -0.07), flat: true },
      { limb: 'fL', from: 1.44, to: 2.3, at: V(0.87, 0.08, 0.09), flat: true, turn: 30 },
    ],
  },
  {
    // the one-handed cartwheel almost without the hand: a harder kick, the legs straight and wide, and only the
    // fingertips of the second hand brushing the floor
    id: 'cartwheel-fingertip-brush',
    name: 'Cartwheel on a fingertip brush',
    view: 'front',
    tilt: 10,
    speed: 0.5,
    still: 5,
    keys: SECONDP.map((p, i): Key => {
      const k = SECOND.keys[i];
      return { ...p, ...(k.t > 1.05 && k.t < 1.75 ? { knL: 0, knR: 0 } : {}), ...brush(k.t), t: quick(k.t, 0.84), ...(k.hold ? { hold: k.hold } : {}) };
    }),
    contacts: [
      ...SECOND.contacts!.filter((c) => c.limb !== 'hR').map((c) => ({ ...c, from: quick(c.from, 0.84), to: quick(c.to, 0.84) })),
      { limb: 'hR', from: 1.21, to: 1.34, at: V(1.42, 0.006, 0), on: 'fingers' },
    ],
  },
  {
    // from the top of a soft slope: the usual entry, and the floor falling away under the legs gives them longer to come over
    id: 'aerial-slope',
    name: 'Aerial down a soft slope',
    view: 'front',
    tilt: 10,
    speed: 0.45,
    still: 5,
    props: [{ kind: 'wedge', x: SLOPE_X, z: 0, w: 1.3, d: SLOPE_D, h: SLOPE_H, high: '-x' }],
    keys: AERP.map((p, i): Key => {
      const { t, hold, air, land } = AERK[i];
      const late = t > AER_T ? 0.05 : 0; // a little more time in the air
      return { ...by(p, 0, slopeY(p.pos![0] + (late ? 0.12 : 0.02)) - (i > 7 ? 0.03 : 0), 0), t: t + late, ...(hold ? { hold } : {}), ...(air ? { air } : {}), ...(land ? { land } : {}) };
    }),
    contacts: AER.contacts!.map((c) => {
      const late = c.from > AER_T ? 0.05 : 0;
      return { ...c, from: c.from + late, to: c.to + late, y: 'surface' as const };
    }),
  },
  {
    // a step and a low skip along a thick mat, then the aerial, landing one foot at a time on it
    id: 'aerial-mat',
    name: 'Aerial on a thick mat',
    view: 'front',
    tilt: 8,
    speed: 0.45,
    still: 9,
    ...onMat(
      [...skip.keys, ...AERP.slice(1).map((p, i): Key => ({ ...p, t: AERK[i + 1].t + SKIP_DT, ...pick(AERK[i + 1]) }))],
      [...skip.contacts.slice(0, -2).map((c) => ({ ...c })), { limb: 'fR', from: SKIP_T - 0.27, to: SKIP_T + 0.16, at: V(-0.95, 0.08, 0.1), flat: true }, { limb: 'fR', from: SKIP_T + 0.16, to: SKIP_T + 0.23, at: V(-0.81, 0.022, 0.1), on: 'toes', y: 'floor' }, ...AER.contacts!.filter((c) => !(c.limb === 'fR' && c.to < 0.5)).map((c) => ({ ...c, from: Math.max(c.from, 0.17) + SKIP_DT, to: c.to + SKIP_DT }))],
      0.2,
      { x: -0.35, w: 3.9, d: 1.5 },
    ),
  },
];

export const STEPS_SPRING: Motion[] = [...KIPS, ...HANDLESS, ...HEADSPRINGS, ...WALKOVERS, ...BACK_HANDSPRINGS, ...FRONT_HANDSPRINGS, ...RUNS, ...CARTWHEELS, ...ONE_HANDS, ...AERIALS].map(fitted);
