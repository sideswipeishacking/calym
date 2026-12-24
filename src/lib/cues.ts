import { useCallback, useRef } from 'react';
import { haptic, isApp } from './native';

export type Cue = 'tick' | 'go' | 'rest' | 'switch' | 'done';

/** [start, pitch, length] in ms: each cue sounds different, so you can train without looking */
const SOUNDS: Record<Cue, { notes: [number, number, number][]; vol: number }> = {
  tick: { notes: [[0, 700, 80]], vol: 0.14 },
  go: { notes: [[0, 1050, 380]], vol: 0.2 },
  rest: { notes: [[0, 620, 140], [170, 440, 260]], vol: 0.18 },
  switch: { notes: [[0, 740, 130], [150, 1110, 130], [380, 740, 130], [530, 1110, 220]], vol: 0.26 },
  done: { notes: [[0, 660, 150], [170, 830, 150], [340, 990, 420]], vol: 0.2 },
};
const VIBRATE: Record<Cue, number | number[]> = { tick: 0, go: 90, rest: 60, switch: [140, 80, 140, 80, 220], done: [80, 60, 160] };

/** sounds and vibration of the routine player */
export function useCues(sound: boolean) {
  const ctx = useRef<AudioContext | null>(null);

  /** call it on a press: phones keep sound off until then, and stop it again when the page was in the background */
  const wake = useCallback(() => {
    try {
      ctx.current ??= new AudioContext();
      if (ctx.current.state !== 'running') void ctx.current.resume().catch(() => {});
    } catch {
      /* no audio available */
    }
    return ctx.current;
  }, []);

  const cue = useCallback(
    (kind: Cue) => {
      if (isApp) {
        if (kind !== 'tick') haptic(kind === 'done' ? 'success' : kind === 'switch' ? 'switch' : 'cue');
      } else if (VIBRATE[kind]) navigator.vibrate?.(VIBRATE[kind]);
      const c = sound ? wake() : null;
      if (!c) return;
      const { notes, vol } = SOUNDS[kind];
      try {
        for (const [at, freq, ms] of notes) {
          const t = c.currentTime + at / 1000;
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = 'triangle';
          o.frequency.value = freq;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
          o.connect(g).connect(c.destination);
          o.start(t);
          o.stop(t + ms / 1000 + 0.02);
        }
      } catch {
        /* no audio available */
      }
    },
    [sound, wake],
  );
  return { cue, wake };
}
