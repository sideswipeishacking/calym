import type { CreatorId, SourceRef } from './types';

export interface Creator {
  id: CreatorId;
  name: string;
  handle: string;
  focus: string;
  links: { label: string; url: string }[];
}

export const CREATORS: Record<CreatorId, Creator> = {
  gravitydefiancex: {
    id: 'gravitydefiancex',
    name: 'GravityDefiance',
    handle: '@gravitydefiancex',
    focus: 'Hand balancing and calisthenics ladders: handstands, elbow levers, planche, one-arm work.',
    links: [
      { label: 'Instagram', url: 'https://www.instagram.com/gravitydefiancex/' },
      { label: 'YouTube', url: 'https://www.youtube.com/@GravityDefianceX' },
    ],
  },
  focusedlucas: {
    id: 'focusedlucas',
    name: 'FocusedLucas',
    handle: '@FocusedLucas',
    focus: 'Flips and tricks learned at home: rolls turned into flips, twists, kip-ups, handsprings.',
    links: [{ label: 'YouTube', url: 'https://www.youtube.com/@FocusedLucas/videos' }],
  },
  yellowdude: {
    id: 'yellowdude',
    name: 'Yellow Dude',
    handle: '@yellowdude_co',
    focus: 'Calisthenics strength progressions: push, pull, levers, planche and leg work.',
    links: [{ label: 'YouTube', url: 'https://www.youtube.com/@yellowdude_co/videos' }],
  },
};

function seconds(t?: string) {
  if (!t) return 0;
  const [m, s] = t.split(':').map(Number);
  return (m || 0) * 60 + (s || 0);
}

export function sourceUrl(s: SourceRef): string {
  if (s.platform === 'ig') return `https://www.instagram.com/p/${s.id}/`;
  const t = seconds(s.t);
  return `https://www.youtube.com/watch?v=${s.id}${t ? `&t=${t}s` : ''}`;
}
