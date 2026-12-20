import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Mannequin } from '../components/Mannequin';
import { BodyMap } from '../components/BodyMap';
import { WARMUP, WARMUP_SOURCES, WARMUP_TOTAL } from '../data/warmup';
import { CREATORS, sourceUrl } from '../data/creators';
import { useProgress } from '../store/progress';
import './Warmup.css';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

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

export function Warmup() {
  const reduce = useReducedMotion();
  const logWarmup = useProgress((s) => s.logWarmup);
  const warmups = useProgress((s) => s.warmups);
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(WARMUP[0].secs * 1000);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [sound, setSound] = useState(true);
  const beep = useBeep();
  const last = useRef<number | null>(null);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);

  const move = WARMUP[idx];
  const elapsedBefore = WARMUP.slice(0, idx).reduce((s, m) => s + m.secs, 0);
  const totalLeft = WARMUP_TOTAL - elapsedBefore - (move.secs - left / 1000);
  const secsIn = move.secs - left / 1000;
  const switched = move.switchAt !== undefined && secsIn >= move.switchAt;

  useEffect(() => {
    document.title = 'Warm-up · Calym';
  }, []);

  // keep the screen awake while the timer runs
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
    (kind: 'next' | 'switch' | 'done') => {
      if (sound) {
        if (kind === 'done') {
          beep(660, 160);
          setTimeout(() => beep(990, 260), 180);
        } else beep(kind === 'switch' ? 620 : 880);
      }
      navigator.vibrate?.(kind === 'done' ? [80, 60, 160] : 60);
    },
    [beep, sound],
  );

  useEffect(() => {
    if (!running) {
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
  }, [running]);

  // one "switch sides" cue per move
  const cuedSwitch = useRef(-1);
  // move to the next exercise / finish
  useEffect(() => {
    if (left > 0) {
      if (running && move.switchAt !== undefined && secsIn >= move.switchAt && cuedSwitch.current !== idx) {
        cuedSwitch.current = idx;
        cue('switch');
      }
      return;
    }
    if (idx < WARMUP.length - 1) {
      setIdx(idx + 1);
      setLeft(WARMUP[idx + 1].secs * 1000);
      cue('next');
    } else {
      setRunning(false);
      setLeft(0);
      setDone(true);
      logWarmup();
      cue('done');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const jump = (i: number) => {
    cuedSwitch.current = -1;
    setIdx(i);
    setLeft(WARMUP[i].secs * 1000);
    setDone(false);
  };
  const restart = () => {
    jump(0);
    setRunning(false);
  };

  const frac = 1 - left / (move.secs * 1000);
  const R = 120;
  const C = 2 * Math.PI * R;
  const today = new Date().toDateString();
  const doneToday = warmups.some((w) => new Date(w).toDateString() === today);

  return (
    <div className="warmup page">
      <header className="warmup__head">
        <h1>The 5-minute warm-up</h1>
        <p>
          Ten moves, thirty seconds each, the same before every calisthenics or gymnastics session. It raises your temperature,
          takes every joint you are about to load through its range, and switches on the shoulders and core.
        </p>
      </header>

      <div className="warmup__player hud">
        <div className="warmup__ring">
          <svg viewBox="-150 -150 300 300" className="warmup__svg" aria-hidden="true">
            <circle r={R} className="warmup__track" />
            <circle
              r={R}
              className="warmup__prog"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - frac)}
              transform="rotate(-90)"
            />
            {move.switchAt !== undefined && (
              <line
                x1="0"
                y1={-R - 10}
                x2="0"
                y2={-R + 10}
                className="warmup__mark"
                transform={`rotate(${(move.switchAt / move.secs) * 360})`}
              />
            )}
          </svg>
          <div className="warmup__fig">
            <Mannequin pose={move.pose} size={180} paused={!running} />
          </div>
          <div className="warmup__time" aria-live="off">
            <span className="num warmup__secs">{Math.ceil(Math.max(0, left) / 1000)}</span>
          </div>
        </div>

        <div className="warmup__info">
          <p className="warmup__count mono">
            {idx + 1} / {WARMUP.length} · {fmt(Math.max(0, totalLeft))} left
          </p>
          <AnimatePresence mode="wait">
            <motion.div
              key={move.id}
              initial={reduce ? false : { opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: -12 }}
              transition={{ duration: 0.25 }}
              className="warmup__move"
            >
              <h2 aria-live="polite">{move.name}</h2>
              <p className="warmup__how">{move.how}</p>
              <p className="warmup__why">{move.why}</p>
              {move.switchAt !== undefined && (
                <p className={`warmup__switch${switched ? ' is-on' : ''}`}>
                  {switched ? 'Other side / other direction now' : `Switch at ${move.switchAt} s`}
                </p>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="warmup__controls">
            <button type="button" className="btn btn--ghost" onClick={() => jump(Math.max(0, idx - 1))} disabled={idx === 0} aria-label="Previous move">
              ‹
            </button>
            <button type="button" className="btn btn--solid warmup__play" onClick={() => (done ? restart() : setRunning((r) => !r))}>
              {done ? 'Start again' : running ? 'Pause' : left < move.secs * 1000 || idx > 0 ? 'Resume' : 'Start'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => jump(Math.min(WARMUP.length - 1, idx + 1))}
              disabled={idx === WARMUP.length - 1}
              aria-label="Next move"
            >
              ›
            </button>
            <label className="warmup__sound">
              <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Sound
            </label>
          </div>
          <div className="warmup__muscles">
            <BodyMap primary={move.muscles} compact />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {done && (
          <motion.div className="warmup__done hud" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status">
            <h2>Warm. Go train.</h2>
            <p>
              {warmups.length} warm-up{warmups.length === 1 ? '' : 's'} logged on this device.
            </p>
            <div className="warmup__go">
              <Link to="/cali" className="btn btn--solid" data-path="cali">
                Calisthenics tree
              </Link>
              <Link to="/gym" className="btn btn--solid warmup__gym">
                Gymnastics tree
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <section className="warmup__list" aria-labelledby="wl-title">
        <h2 id="wl-title">The ten moves</h2>
        <ol>
          {WARMUP.map((m, i) => (
            <li key={m.id} className={i === idx ? 'is-current' : i < idx || done ? 'is-past' : ''}>
              <button type="button" onClick={() => jump(i)}>
                <span className="num">{i + 1}</span>
                <span>{m.name}</span>
                <span className="mono">{m.secs} s</span>
              </button>
            </li>
          ))}
        </ol>
        {doneToday && !done && <p className="warmup__today">You already warmed up today on this device.</p>}
      </section>

      <section className="warmup__src" aria-labelledby="ws-title">
        <h2 id="ws-title">Where it comes from</h2>
        <p>The moves are the ones the creators use before their own sessions, put into one fixed order.</p>
        <ul>
          {WARMUP_SOURCES.map((s) => (
            <li key={s.id}>
              <a href={sourceUrl(s)} target="_blank" rel="noopener noreferrer">
                {CREATORS[s.creator].name}: {s.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
