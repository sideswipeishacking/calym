import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { FIRST_LEG } from '../data/exercises';
import { beatsOf, beatSecs, doseOf, fmtTime, groupsOf, type Beat, type RoutineItem } from '../lib/beats';
import { useCues } from '../lib/cues';
import { useAppBack, useKeepAwake } from '../lib/native';
import { BREAKS, usePlayer } from '../store/player';
import { Icon, IconButton, Stage } from './Stage';
import type { FigureHandle } from './StageFigure';
import './Player.css';

interface Props {
  /** e.g. "Warm-up" */
  title: string;
  items: RoutineItem[];
  /** item to begin with */
  startAt?: number;
  /** start the clock right away; otherwise it waits for a press */
  autoStart?: boolean;
  /** colour of the timer (any CSS colour); amber by default */
  accent?: string;
  onClose: () => void;
  /** called once when the last move is finished */
  onFinish?: () => void;
  /** shown at the end */
  finished: ReactNode;
}

/** seconds added by the "more time" button */
const MORE = 15;
/** a phone that was locked or in another app during a break comes back with at least this much time left */
const BACK_MS = 4000;

/** what the clock starts from; a set counted in reps has none */
const clockOf = (b: Beat) => (b.kind === 'work' ? (b.secs ?? 0) : b.secs);
const firstBeat = (beats: Beat[], item: number) => Math.max(0, beats.findIndex((b) => b.item === item));

/**
 * The routine player: one move at a time on the full screen. Before every new move there is a break that shows
 * it and how it is done; two-sided moves stop for a switch that cannot be missed.
 */
export function Player({ title, items, startAt = 0, autoStart = false, accent = 'var(--ready)', onClose, onFinish, finished }: Props) {
  const { breakSecs, setBreak, sound, setSound } = usePlayer();
  const beats = useMemo(() => beatsOf(items, breakSecs), [items, breakSecs]);
  const groups = useMemo(() => groupsOf(items), [items]);
  const [idx, setIdx] = useState(() => firstBeat(beats, startAt));
  const [running, setRunning] = useState(autoStart);
  const [done, setDone] = useState(false);
  const [list, setList] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { cue, wake } = useCues(sound);

  const beat = beats[idx];
  const item = items[beat.item];
  const timed = beat.kind !== 'work' || beat.secs !== undefined;
  const group = groups.findIndex((g) => beat.item <= g.last);
  const half = beat.kind === 'work' ? beat.half : beat.kind === 'switch' ? 1 : item.turn ? 0 : undefined;
  const second = half === 1;

  // the clock lives outside React: only the whole seconds on screen are state
  const [secs, setSecs] = useState(() => clockOf(beat));
  const left = useRef(secs * 1000);
  const full = useRef(secs * 1000);
  const figure = useRef<FigureHandle>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useKeepAwake(running && !done);

  /** draws the timer: the ring on the floor and the line at the top */
  const paint = useCallback(() => {
    const u = full.current > 0 ? Math.min(1, Math.max(0, 1 - left.current / full.current)) : beat.kind === 'work' && beat.secs === undefined ? 1 : 0;
    const split = item.turn !== undefined && beat.kind !== 'break';
    const fill = beat.kind === 'break' ? 1 - u : beat.kind === 'switch' ? 0.5 : split ? (second ? 0.5 : 0) + u * 0.5 : u;
    const style = getComputedStyle(document.documentElement);
    const c = beat.kind === 'break' ? style.getPropertyValue('--ink-2') : undefined;
    const host = figureHost();
    const main = host ? getComputedStyle(host).getPropertyValue('--stage-c') : '';
    figure.current?.ring(done ? 1 : fill, split, (c || main || '#ffb648').trim());
    const g = groups[group];
    const sets = g.last - g.first + 1;
    const at = beat.item - g.first + (beat.kind === 'work' ? (half === undefined ? u : (second ? 0.5 : 0) + u / 2) : beat.kind === 'switch' ? 0.5 : 0);
    if (bar.current) bar.current.style.transform = `scaleX(${done ? 1 : at / sets})`;
  }, [beat, item, second, half, group, groups, done]);

  const goTo = useCallback(
    (i: number, say = true) => {
      const b = beats[i];
      left.current = full.current = clockOf(b) * 1000;
      setSecs(Math.ceil(clockOf(b)));
      setIdx(i);
      setDone(false);
      if (say) cue(b.kind === 'break' ? 'rest' : b.kind === 'switch' ? 'switch' : 'go');
    },
    [beats, cue],
  );

  const advance = useCallback(() => {
    if (idx < beats.length - 1) return goTo(idx + 1);
    setRunning(false);
    setDone(true);
    cue('done');
    onFinish?.();
  }, [idx, beats.length, goTo, cue, onFinish]);

  useEffect(paint, [paint]);

  useEffect(() => {
    if (!running || !timed || done) return;
    let raf = 0;
    let last: number | null = null;
    let shown = Math.ceil(left.current / 1000);
    const tick = (now: number) => {
      const dt = last === null ? 0 : now - last;
      last = now;
      // breaks go on while you change the music in another app; the work itself waits for you
      left.current -= dt < 400 ? dt : beat.kind === 'break' ? Math.min(dt, Math.max(0, left.current - BACK_MS)) : 0;
      if (left.current <= 0) {
        advance();
        return;
      }
      const s = Math.ceil(left.current / 1000);
      if (s !== shown) {
        shown = s;
        setSecs(s);
        if (s <= 3 && full.current >= 4000) cue('tick');
      }
      paint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, timed, done, beat, advance, paint, cue]);

  // ---------------------------------------------------------------- controls

  const primary = () => {
    wake();
    if (done) return;
    if (beat.kind === 'break' && running) return advance();
    if (!running) return setRunning(true);
    if (!timed) return advance();
    setRunning(false);
  };
  const jump = (it: number) => {
    wake();
    setLeaving(false);
    goTo(firstBeat(beats, it), false);
  };
  const back = () => jump(beat.kind === 'break' ? Math.max(0, beat.item - 1) : beat.item);
  const ask = () => {
    setRunning(false);
    setLeaving(true);
  };
  const skip = () => (beat.item < items.length - 1 ? jump(beat.item + 1) : ask());
  const more = () => {
    left.current += MORE * 1000;
    full.current += MORE * 1000;
    setSecs(Math.ceil(left.current / 1000));
  };
  const leave = () => {
    if (done || beat.item === startAt) onClose();
    else ask();
  };
  const goOn = () => {
    wake();
    setLeaving(false);
    setRunning(true);
  };
  const escape = () => {
    if (list) setList(false);
    else if (leaving) setLeaving(false);
    else leave();
  };
  // the phone's back button does the same, so a slip does not throw away a workout
  useAppBack(done ? null : escape);
  const keys = (e: KeyboardEvent) => {
    if (list || leaving || done) return;
    // on a button, the space bar presses that button
    if (e.key === ' ' && !(e.target as Element).closest?.('button, a')) primary();
    else if (e.key === 'ArrowRight') skip();
    else if (e.key === 'ArrowLeft') back();
    else return;
    e.preventDefault();
  };

  // ---------------------------------------------------------------- what is on screen

  const minutes = fmtTime(done ? 0 : beats.slice(idx).reduce((t, b, i) => t + (i === 0 && timed ? secs : beatSecs(b)), 0));
  const names = item.turn?.names ?? ['First side', 'Other side'];
  const soon = beat.kind === 'work' && beat.half === 0 && beat.secs !== undefined && secs <= 5;
  const howNow = second && item.turn?.how ? item.turn.how : item.how;
  const paused = !running && !done && idx > 0;

  const label = !running ? (idx === firstBeat(beats, startAt) && secs >= beatSecs(beat) ? 'Start' : 'Resume') : beat.kind === 'break' ? 'Start now' : timed ? 'Pause' : 'Done';
  const controls = (
    <div className="stage__controls">
      <IconButton label="Back" icon="prev" onClick={back} disabled={beat.item === 0 && beat.kind === 'break'} />
      <button type="button" className={`btn btn--solid stage__main${label === 'Pause' ? ' is-quiet' : ''}`} onClick={primary} data-autofocus>
        {(label === 'Pause' || label === 'Resume' || label === 'Start') && <Icon name={label === 'Pause' ? 'pause' : 'play'} />}
        {label}
      </button>
      {beat.kind === 'break' && (
        <button type="button" className="btn btn--ghost stage__more" onClick={more}>
          +{MORE} s
        </button>
      )}
      <IconButton label={beat.item < items.length - 1 ? `Skip ${item.name}` : 'Finish'} icon="next" onClick={skip} />
    </div>
  );

  const sides = item.turn && (
    <ol className="play__sides">
      {names.map((n, i) => (
        <li key={i} className={`${(half ?? 0) === i && beat.kind !== 'break' ? 'is-on' : ''}${second && i === 0 ? ' is-done' : ''}${soon && i === 1 ? ' is-soon' : ''}`}>
          <span className="num">{i + 1}</span>
          {n}
        </li>
      ))}
    </ol>
  );

  let body: ReactNode;
  if (done) {
    body = <div className="play__done">{finished}</div>;
  } else if (leaving) {
    body = (
      <div className="play__leave">
        <h2>Stop here?</h2>
        <p>
          {groups.length - group} of {groups.length} moves are still to come. What you have done so far is not saved as finished.
        </p>
        <div className="stage__controls">
          <button type="button" className="btn btn--solid stage__main" onClick={goOn} data-autofocus>
            Keep going
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Stop
          </button>
        </div>
      </div>
    );
  } else if (beat.kind === 'switch') {
    body = (
      <div className="play__switch" key={idx}>
        <Turning />
        <h2>{item.turn!.say}</h2>
        <p className="play__switchto">{names[1]}</p>
        <div className="play__switchrow">
          <span className="num play__switchsecs">{secs}</span>
          <button type="button" className="btn play__switchgo" onClick={() => (running ? advance() : setRunning(true))} data-autofocus>
            {running ? "I'm ready" : 'Resume'}
          </button>
        </div>
      </div>
    );
  } else if (beat.kind === 'break') {
    const total = groups[group].last - groups[group].first + 1;
    body = (
      <div className="play__break" key={idx}>
        <div className="stage__row">
          <span className="num play__secs is-break">{secs}</span>
          <div className="stage__names">
            <p className="stage__kind">{beat.fresh ? (beat.item === 0 ? 'First up' : beat.secs > 30 ? 'Rest. Next up' : 'Next up') : 'Rest'}</p>
            <h2>{item.name}</h2>
            <p className="stage__dose">
              {item.target ? `${beat.fresh ? '' : 'Next: '}${item.target}` : doseOf(item)}
              {beat.fresh && total > 1 && !item.target ? ` × ${total}` : ''}
            </p>
          </div>
        </div>
        {sides}
        {item.how && <p className="stage__how">{item.how}</p>}
        {beat.fresh && item.why && <p className="stage__why">{item.why}</p>}
        {controls}
      </div>
    );
  } else {
    body = (
      <div className="play__work" key={idx}>
        <div className="stage__row">
          {timed ? (
            <span className={`num play__secs${secs <= 3 ? ' is-last' : ''}`}>{secs}</span>
          ) : (
            <span className="play__count">
              <span className="num play__secs">{item.count?.n ?? '·'}</span>
              <span>{item.count?.unit}</span>
            </span>
          )}
          <div className="stage__names">
            <h2>{item.name}</h2>
            {item.target && <p className="stage__dose">{item.target}</p>}
          </div>
        </div>
        {sides}
        {howNow && <p className="stage__how">{howNow}</p>}
        {controls}
      </div>
    );
  }

  return (
    <Stage
      label={title}
      accent={accent}
      className={`play is-${done ? 'done' : beat.kind}${paused ? ' is-paused' : ''}`}
      onEscape={escape}
      onKeyDown={keys}
      figure={{
        ref: figure,
        motion: second && item.turn?.pose ? item.turn.pose : item.pose,
        muscles: { primary: item.muscles },
        mirror: second && item.turn?.play === 'mirror',
        span: item.turn?.play === 'mirror' ? FIRST_LEG[item.pose] : undefined,
        reverse: second && item.turn?.play === 'reverse',
        pace: 'fit',
        label: item.name,
      }}
      top={
        <>
          <div className="play__line" aria-hidden="true">
            {groups.map((g, i) => (
              <span key={g.first} className={`${i < group || done ? 'is-past' : ''}${i > 0 && g.block !== groups[i - 1].block ? ' is-block' : ''}`}>
                {i === group && !done && <span ref={bar} />}
              </span>
            ))}
          </div>
          <div className="stage__bar">
            <IconButton label={`Close ${title.toLowerCase()}`} icon="close" onClick={leave} />
            <p className="stage__where">
              <span>{item.block ?? title}</span>
              {!done && (
                <span className="mono">
                  {group + 1}/{groups.length}, {minutes} left
                </span>
              )}
            </p>
            <IconButton
              label={sound ? 'Turn sound off' : 'Turn sound on'}
              icon={sound ? 'sound' : 'mute'}
              aria-pressed={sound}
              onClick={() => {
                if (!sound) wake();
                setSound(!sound);
              }}
            />
            <IconButton label="All moves" icon="list" aria-expanded={list} onClick={() => setList((l) => !l)} />
          </div>
        </>
      }
      menu={{
        title: 'All moves',
        open: list,
        onClose: () => setList(false),
        content: (
          <>
            <BreakPicker value={breakSecs} onPick={setBreak} />
            <ol className="stage__list">
              {groups.map((g, i) => (
                <li key={g.first} className={done || i < group ? 'is-past' : i === group ? 'is-current' : ''}>
                  {g.block && g.block !== groups[i - 1]?.block && <span className="stage__block">{g.block}</span>}
                  <button
                    type="button"
                    aria-current={i === group && !done ? 'step' : undefined}
                    onClick={() => {
                      jump(g.first);
                      setList(false);
                    }}
                  >
                    <span className="num">{i + 1}</span>
                    <span>{g.name}</span>
                    <span className="mono">
                      {g.last > g.first ? `${g.last - g.first + 1} × ` : ''}
                      {doseOf(items[g.first])}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </>
        ),
      }}
    >
      <p className="visually-hidden" aria-live="assertive">
        {done ? 'Finished' : beat.kind === 'switch' ? `${item.turn!.say}: ${names[1]}` : beat.kind === 'break' ? `Next: ${item.name}` : item.name}
      </p>
      {body}
    </Stage>
  );
}

const figureHost = () => document.querySelector<HTMLElement>('dialog.play');

/** two arrows chasing each other */
const Turning = () => (
  <svg className="play__turn" viewBox="0 0 64 40" aria-hidden="true">
    <path d="M6 14h44M40 4l10 10-10 10" />
    <path d="M58 27H14M24 17 14 27l10 10" />
  </svg>
);

export function BreakPicker({ value, onPick }: { value: number; onPick: (secs: number) => void }) {
  return (
    <div className="breaks" role="radiogroup" aria-label="Break before each move" style={{ '--n': BREAKS.length } as CSSProperties}>
      <span className="breaks__label">Break before each move</span>
      {BREAKS.map((b) => (
        <button key={b} type="button" role="radio" aria-checked={b === value} onClick={() => onPick(b)}>
          {b} s
        </button>
      ))}
    </div>
  );
}
