import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Mannequin } from './Mannequin';
import { BodyMap } from './BodyMap';
import type { MuscleId } from '../data/types';
import './RoutinePlayer.css';

/** One thing on the routine timer: a timed move, a set counted in reps, or a rest. */
export interface RoutineItem {
  /** unique within the routine */
  key: string;
  name: string;
  /** seconds on the timer; leave out for a set counted in reps (you tap Done when the set is finished) */
  secs?: number;
  /** rough length of an untimed set, for the time-left estimate */
  est?: number;
  /** big number in the ring for untimed sets, e.g. { n: 8, unit: 'reps' } */
  count?: { n: number | string; unit: string };
  /** short line under the name, e.g. "Set 2 of 3 · 8 reps" */
  target?: string;
  how?: string;
  why?: string;
  /** motion id */
  pose: string;
  muscles: MuscleId[];
  /** switch sides or direction at this many seconds */
  switchAt?: number;
  /** a rest between sets: the figure previews the next move */
  rest?: boolean;
  /** block this item belongs to (Warm-up, Skill, Strength, Cool-down) */
  block?: string;
}

export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const itemSecs = (i: RoutineItem) => i.secs ?? i.est ?? 30;
export const routineSecs = (items: RoutineItem[]) => items.reduce((s, i) => s + itemSecs(i), 0);

function useBeep() {
  const ctx = useRef<AudioContext | null>(null);
  return useCallback((freq = 880, ms = 140) => {
    try {
      ctx.current ??= new AudioContext();
      const c = ctx.current;
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.18, c.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + ms / 1000);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + ms / 1000 + 0.02);
    } catch {
      /* no audio available */
    }
  }, []);
}

interface Props {
  items: RoutineItem[];
  /** called once when the last item is finished */
  onFinish?: () => void;
  /** shown under the player once the routine is finished */
  finished?: ReactNode;
  /** heading of the list of moves */
  listTitle: string;
  /** colour of the timer ring and the current item (any CSS colour); amber by default */
  accent?: string;
}

/**
 * The routine timer: a ring with the 3D figure, the current move's instructions, controls,
 * and the full list of moves. Timed items count down; sets counted in reps wait for "Done".
 */
export function RoutinePlayer({ items, onFinish, finished, listTitle, accent }: Props) {
  const reduce = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState((items[0]?.secs ?? 0) * 1000);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [sound, setSound] = useState(true);
  const beep = useBeep();
  const last = useRef<number | null>(null);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);

  const item = items[Math.min(idx, items.length - 1)];
  const timed = item.secs !== undefined;
  const next = items[idx + 1];
  const shown = item.rest && next ? next : item;
  const total = useMemo(() => routineSecs(items), [items]);
  const before = items.slice(0, idx).reduce((s, m) => s + itemSecs(m), 0);
  const secsIn = timed ? item.secs! - left / 1000 : 0;
  const totalLeft = done ? 0 : total - before - secsIn;
  const switched = item.switchAt !== undefined && secsIn >= item.switchAt;

  // keep the screen awake while the routine runs
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (running && nav.wakeLock) {
      nav.wakeLock.request('screen').then((w) => (wake.current = w)).catch(() => {});
    }
    return () => {
      wake.current?.release().catch(() => {});
      wake.current = null;
    };
  }, [running]);

  const cue = useCallback(
    (kind: 'next' | 'switch' | 'rest' | 'done') => {
      if (sound) {
        if (kind === 'done') {
          beep(660, 160);
          setTimeout(() => beep(990, 260), 180);
        } else beep(kind === 'switch' ? 620 : kind === 'rest' ? 520 : 880);
      }
      navigator.vibrate?.(kind === 'done' ? [80, 60, 160] : 60);
    },
    [beep, sound],
  );

  // the clock only runs on timed items
  useEffect(() => {
    if (!running || !timed || done) {
      last.current = null;
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      if (last.current === null) last.current = now;
      const dt = now - last.current;
      last.current = now;
      setLeft((l) => l - dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, timed, done, idx]);

  const go = useCallback(
    (i: number, withCue = true) => {
      if (i >= items.length) {
        setRunning(false);
        setLeft(0);
        setDone(true);
        onFinish?.();
        if (withCue) cue('done');
        return;
      }
      setIdx(i);
      setLeft((items[i].secs ?? 0) * 1000);
      if (withCue) cue(items[i].rest ? 'rest' : 'next');
    },
    [items, onFinish, cue],
  );

  // one "switch sides" cue per item; move on when the clock runs out
  const cuedSwitch = useRef(-1);
  useEffect(() => {
    if (!timed || !running) return;
    if (left > 0) {
      if (item.switchAt !== undefined && secsIn >= item.switchAt && cuedSwitch.current !== idx) {
        cuedSwitch.current = idx;
        cue('switch');
      }
      return;
    }
    go(idx + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const jump = (i: number) => {
    cuedSwitch.current = -1;
    setDone(false);
    setIdx(i);
    setLeft((items[i].secs ?? 0) * 1000);
  };
  const restart = () => {
    jump(0);
    setRunning(false);
  };

  const primary = () => {
    if (done) return restart();
    if (!timed) {
      // finishing an untimed set starts the clock for what follows (usually a rest)
      setRunning(true);
      return go(idx + 1);
    }
    setRunning((r) => !r);
  };
  const started = idx > 0 || (timed && left < (item.secs ?? 0) * 1000);
  const label = done ? 'Start again' : !timed ? 'Done, next' : running ? 'Pause' : started ? 'Resume' : 'Start';

  const frac = timed ? 1 - left / (item.secs! * 1000) : 1;
  const R = 120;
  const C = 2 * Math.PI * R;
  const listed = items.map((m, i) => ({ m, i })).filter(({ m }) => !m.rest);
  // a rest highlights the move after it
  const curListed = item.rest ? idx + 1 : idx;
  const pos = Math.max(0, listed.findIndex((l) => l.i >= curListed));

  return (
    <div className="routine" style={accent ? ({ '--routine-c': accent } as CSSProperties) : undefined}>
      <div className="routine__player hud">
        <div className={`routine__ring${!timed ? ' is-untimed' : ''}`}>
          <svg viewBox="-150 -150 300 300" className="routine__svg" aria-hidden="true">
            <circle r={R} className="routine__track" />
            <circle r={R} className="routine__prog" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90)" />
            {item.switchAt !== undefined && timed && (
              <line x1="0" y1={-R - 10} x2="0" y2={-R + 10} className="routine__mark" transform={`rotate(${(item.switchAt / item.secs!) * 360})`} />
            )}
          </svg>
          <div className="routine__fig">
            <Mannequin motion={shown.pose} muscles={{ primary: shown.muscles }} size={200} paused={timed ? !running || done : false} controls={false} />
          </div>
          <div className="routine__time" aria-live="off">
            {timed ? (
              <span className="num routine__secs">{Math.ceil(Math.max(0, left) / 1000)}</span>
            ) : (
              <span className="routine__count">
                <span className="num routine__secs">{item.count?.n ?? '·'}</span>
                {item.count && <span className="routine__unit">{item.count.unit}</span>}
              </span>
            )}
          </div>
        </div>

        <div className="routine__info">
          <p className="routine__meta mono">
            {item.block ? `${item.block} · ` : ''}
            {pos + 1} / {listed.length} · {fmtTime(Math.max(0, totalLeft))} left
          </p>
          <AnimatePresence mode="wait">
            <motion.div
              key={item.key}
              initial={reduce ? false : { opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: -12 }}
              transition={{ duration: 0.25 }}
              className="routine__move"
            >
              {item.rest ? (
                <>
                  <h2 aria-live="polite">Rest</h2>
                  {next && (
                    <p className="routine__how">
                      Next: <strong>{next.name}</strong>
                      {next.target ? ` · ${next.target}` : ''}
                    </p>
                  )}
                  <p className="routine__why">Shake out, breathe slowly, stay warm. Skip the rest with › when you are ready.</p>
                </>
              ) : (
                <>
                  <h2 aria-live="polite">{item.name}</h2>
                  {item.target && <p className="routine__target mono">{item.target}</p>}
                  {item.how && <p className="routine__how">{item.how}</p>}
                  {item.why && <p className="routine__why">{item.why}</p>}
                  {item.switchAt !== undefined && timed && (
                    <p className={`routine__switch${switched ? ' is-on' : ''}`}>
                      {switched ? 'Other side / other direction now' : `Switch at ${item.switchAt} s`}
                    </p>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="routine__controls">
            <button type="button" className="btn btn--ghost" onClick={() => jump(Math.max(0, idx - 1))} disabled={idx === 0} aria-label="Previous">
              ‹
            </button>
            <button type="button" className="btn btn--solid routine__play" onClick={primary}>
              {label}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => (idx < items.length - 1 ? jump(idx + 1) : go(items.length, false))}
              disabled={done}
              aria-label="Next"
            >
              ›
            </button>
            <label className="routine__sound">
              <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Sound
            </label>
          </div>
          <div className="routine__muscles">
            <BodyMap primary={shown.muscles} compact />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {done && finished && (
          <motion.div className="routine__done hud" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status">
            {finished}
          </motion.div>
        )}
      </AnimatePresence>

      <section className="routine__list" aria-label={listTitle}>
        <h2>{listTitle}</h2>
        <ol>
          {listed.map(({ m, i }, n) => {
            const head = m.block && m.block !== listed[n - 1]?.m.block ? m.block : null;
            const state = done || i < curListed ? 'is-past' : i === curListed ? 'is-current' : '';
            return (
              <li key={m.key} className={state}>
                {head && <span className="routine__block">{head}</span>}
                <button type="button" onClick={() => jump(i)} aria-current={state === 'is-current' ? 'step' : undefined}>
                  <span className="num">{n + 1}</span>
                  <span>
                    {m.name}
                    {m.target && <span className="routine__sub"> · {m.target}</span>}
                  </span>
                  <span className="mono">{m.secs !== undefined ? `${m.secs} s` : m.count ? `${m.count.n} ${m.count.unit}` : ''}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
