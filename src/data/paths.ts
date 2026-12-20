import type { Branch, PathId, PathInfo } from './types';

export const PATHS: Record<PathId, PathInfo> = {
  cali: {
    id: 'cali',
    name: 'Calisthenics',
    tagline: 'Strength you can see: pulls, pushes, levers, planche and handstands.',
    ranks: ['Initiate', 'Grounded', 'Anchored', 'Leveraged', 'Elevated', 'Weightless', 'Gravity defier'],
  },
  gym: {
    id: 'gym',
    name: 'Gymnastics',
    tagline: 'Floor acrobatics: rolls, wheels, springs, flips and twists.',
    ranks: ['Initiate', 'Roller', 'Wheeler', 'Springer', 'Flyer', 'Twister', 'Aerialist'],
  },
};

export const TIERS = ['Foundation', 'Novice', 'Intermediate', 'Advanced', 'Expert', 'Master', 'Elite'];

export const BRANCHES: Branch[] = [
  // calisthenics: pushing family on the right, pulling family on the left
  { id: 'invert', path: 'cali', name: 'Handstands', blurb: 'Balance upside down, then press, walk and push in it.', angle: 0 },
  { id: 'planche', path: 'cali', name: 'Planche', blurb: 'Straight-arm pushing: lean, tuck, straddle, full.', angle: 45 },
  { id: 'push', path: 'cali', name: 'Push', blurb: 'Push-ups and dips up to the one-arm push-up.', angle: 90 },
  { id: 'legs', path: 'cali', name: 'Legs', blurb: 'Squats to pistols and shrimps.', angle: 135 },
  { id: 'mobility', path: 'cali', name: 'Mobility', blurb: 'Wrists, shoulders, bridge and pike: the range skills need.', angle: 180 },
  { id: 'core', path: 'cali', name: 'Core', blurb: 'Hollow body, L-sit, V-sit, dragon flag.', angle: 225 },
  { id: 'lever', path: 'cali', name: 'Levers', blurb: 'Front lever, back lever and the human flag.', angle: 270 },
  { id: 'pull', path: 'cali', name: 'Pull', blurb: 'Hangs and rows to muscle-ups and one-arm pulls.', angle: 315 },

  // gymnastics
  { id: 'ground', path: 'gym', name: 'Ground', blurb: 'Rolls, bridges and the shapes everything else is built from.', angle: 0 },
  { id: 'wheel', path: 'gym', name: 'Wheels', blurb: 'Cartwheel, round-off, aerial.', angle: 51 },
  { id: 'spring', path: 'gym', name: 'Springs', blurb: 'Kip-ups, walkovers and handsprings.', angle: 103 },
  { id: 'flip', path: 'gym', name: 'Flips', blurb: 'Side, back and front flips, then combinations.', angle: 154 },
  { id: 'twist', path: 'gym', name: 'Twists', blurb: 'Webster, arabian, B-twist, cork and fulls.', angle: 206 },
  { id: 'wall', path: 'gym', name: 'Walls', blurb: 'Wall flips and other flips off an object.', angle: 257 },
  { id: 'flex', path: 'gym', name: 'Flexibility', blurb: 'Splits, pike and pancake for cleaner shapes.', angle: 309 },
];

export const branchesOf = (path: PathId) => BRANCHES.filter((b) => b.path === path);
export const branchById = (id: string) => BRANCHES.find((b) => b.id === id);
