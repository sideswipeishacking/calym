import type { MuscleId } from '../data/types';

/** What happens halfway through a move that has two sides, two directions or two parts. */
export interface Turn {
  /** the big words on the switch screen, e.g. "Switch sides" */
  say: string;
  /** the two halves, e.g. ["Right arm", "Left arm"] */
  names?: [string, string];
  /** how the clip shows the second half: the picture flipped, or the motion backwards */
  play?: 'mirror' | 'reverse';
  /** another clip for the second half */
  pose?: string;
  /** instructions for the second half, where they differ */
  how?: string;
  /** seconds to change over */
  secs?: number;
}

/** One entry of a routine: a timed move, or one set counted in reps. */
export interface RoutineItem {
  /** unique within the routine */
  key: string;
  name: string;
  /** sets of the same exercise share this; a change of it means something new is coming */
  move?: string;
  /** seconds on the timer, both sides together; leave out for a set counted in reps (you tap Done) */
  secs?: number;
  /** rough length of an untimed set, both sides together, for the time-left estimate */
  est?: number;
  /** what an untimed set asks for, per side, e.g. { n: 8, unit: 'reps' } */
  count?: { n: number | string; unit: string };
  /** short line under the name, e.g. "Set 2 of 3" */
  target?: string;
  how?: string;
  why?: string;
  /** motion id */
  pose: string;
  muscles: MuscleId[];
  turn?: Turn;
  /** seconds of rest before it; something new always gets at least the break you chose */
  rest?: number;
  /** block it belongs to (Warm-up, Skill, Strength, Cool-down) */
  block?: string;
}

/**
 * The player works through beats: a break that shows what comes next, the work, and for two-sided moves a
 * switch and the second half.
 */
export type Beat =
  | { kind: 'break'; item: number; secs: number; fresh: boolean }
  | { kind: 'work'; item: number; secs?: number; est: number; half?: 0 | 1 }
  | { kind: 'switch'; item: number; secs: number };

export const SWITCH_SECS = 5;
export const moveOf = (i: RoutineItem) => i.move ?? i.key;

/** the list of beats keeps its length whatever the break setting is, so it can change while you train */
export function beatsOf(items: RoutineItem[], breakSecs: number): Beat[] {
  const beats: Beat[] = [];
  items.forEach((it, item) => {
    const fresh = item === 0 || moveOf(items[item - 1]) !== moveOf(it);
    const secs = fresh ? Math.max(it.rest ?? 0, breakSecs) : (it.rest ?? 0);
    if (secs > 0) beats.push({ kind: 'break', item, secs, fresh });
    const est = it.secs ?? it.est ?? 30;
    if (!it.turn) {
      beats.push({ kind: 'work', item, secs: it.secs, est });
      return;
    }
    const half = it.secs === undefined ? undefined : it.secs / 2;
    beats.push(
      { kind: 'work', item, secs: half, est: est / 2, half: 0 },
      { kind: 'switch', item, secs: it.turn.secs ?? SWITCH_SECS },
      { kind: 'work', item, secs: half, est: est / 2, half: 1 },
    );
  });
  return beats;
}

export const beatSecs = (b: Beat) => (b.kind === 'work' ? (b.secs ?? b.est) : b.secs);
/** the whole routine in seconds, breaks and switches included */
export const planSecs = (items: RoutineItem[], breakSecs: number) => beatsOf(items, breakSecs).reduce((t, b) => t + beatSecs(b), 0);

export interface Group {
  name: string;
  block?: string;
  /** first and last item of this exercise */
  first: number;
  last: number;
}
/** the items as a list of exercises: all sets of one exercise are one entry */
export function groupsOf(items: RoutineItem[]): Group[] {
  const groups: Group[] = [];
  items.forEach((it, i) => {
    if (i > 0 && moveOf(items[i - 1]) === moveOf(it)) groups[groups.length - 1].last = i;
    else groups.push({ name: it.name, block: it.block, first: i, last: i });
  });
  return groups;
}

export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** what one entry asks for, e.g. "30 s", "2 × 15 s", "8 reps each side" */
export function doseOf(i: RoutineItem): string {
  if (i.secs !== undefined) return i.turn ? `2 × ${Math.round(i.secs / 2)} s` : `${i.secs} s`;
  if (!i.count) return '';
  return `${i.count.n} ${i.count.unit}${i.turn ? ' each side' : ''}`;
}
