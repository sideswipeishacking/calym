import { useEffect, useRef, useState } from 'react';
import type { MuscleId } from '../data/types';
import type { Viewer } from '../anim/viewer';
import './Mannequin.css';

type Runtime = typeof import('../anim/runtime');
let runtime: Promise<Runtime> | null = null;
/** three.js and the motion library load on first use, in their own chunk */
export const loadRuntime = () => (runtime ??= import('../anim/runtime'));

const SPEEDS = [0.25, 0.5, 1];

interface Props {
  /** motion id from the library (unknown ids show standing) */
  motion: string;
  /** muscles to light up on the figure */
  muscles?: { primary?: MuscleId[]; secondary?: MuscleId[] };
  /** height in CSS pixels; the width fills the container */
  size?: number;
  /** accessible description of what the clip shows */
  label?: string;
  /** pause from outside (e.g. a stopped timer) */
  paused?: boolean;
  /** show the play/speed/scrub bar (default true) */
  controls?: boolean;
  /** raise it when someone picks a clip to watch: it starts from the beginning, even if the last one was paused */
  replay?: number;
  className?: string;
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * A looping slow-motion 3D clip of one exercise: a sculpted figure on a holo floor,
 * with the working muscles glowing in the path colour.
 */
export function Mannequin({ motion, muscles, size = 260, label, paused = false, controls = true, replay = 0, className = '' }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const scrub = useRef<HTMLInputElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const rt = useRef<Runtime | null>(null);
  const replayed = useRef(replay);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [userPaused, setUserPaused] = useState(reducedMotion);
  const [speed, setSpeed] = useState(0.5);
  const [name, setName] = useState('');
  const playing = !paused && !userPaused;

  // create the viewer once
  useEffect(() => {
    let cancelled = false;
    let v: Viewer | null = null;
    let ro: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    loadRuntime()
      .then((r) => {
        if (cancelled || !canvas.current || !wrap.current) return;
        try {
          v = new r.Viewer(canvas.current, { accent: accentOf(wrap.current) });
        } catch {
          setState('failed');
          return;
        }
        rt.current = r;
        viewer.current = v;
        v.onTime = (u) => {
          if (bar.current) bar.current.style.transform = `scaleX(${u})`;
          if (scrub.current && document.activeElement !== scrub.current) scrub.current.value = String(Math.round(u * 1000));
        };
        const el = wrap.current;
        ro = new ResizeObserver(([e]) => v?.resize(e.contentRect.width, e.contentRect.height));
        ro.observe(el);
        // several reports can arrive together (scrolled away and docked again): only the latest counts
        io = new IntersectionObserver((es) => v?.setVisible(es[es.length - 1].isIntersecting), { rootMargin: '120px' });
        io.observe(el);
        setState('ready');
      })
      .catch(() => !cancelled && setState('failed'));
    return () => {
      cancelled = true;
      ro?.disconnect();
      io?.disconnect();
      v?.dispose();
      viewer.current = null;
    };
  }, []);

  // load the motion and the muscles
  const primary = muscles?.primary?.join(',') ?? '';
  const secondary = muscles?.secondary?.join(',') ?? '';
  useEffect(() => {
    const v = viewer.current;
    const r = rt.current;
    if (state !== 'ready' || !v || !r || !wrap.current) return;
    const m = r.getMotion(motion);
    setName(m.name);
    v.setAccent(accentOf(wrap.current));
    v.load(m);
    setSpeed(v.rate);
    v.setMuscles((primary ? primary.split(',') : []) as MuscleId[], (secondary ? secondary.split(',') : []) as MuscleId[]);
    // with reduced motion a picked clip still waits for the play button
    const start = replay !== replayed.current && !reducedMotion();
    replayed.current = replay;
    if (start) setUserPaused(false);
    else if (!playing) v.seek(m.still !== undefined ? v.stillTime() / Math.max(v.duration, 1e-6) : 0.5);
    // playing is handled below; reloading only follows the motion, the muscles and new picks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, motion, primary, secondary, replay]);

  useEffect(() => {
    const v = viewer.current;
    if (state !== 'ready' || !v) return;
    if (playing) v.play();
    else v.pause();
  }, [state, playing, motion]);

  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 0.5;
    setSpeed(next);
    viewer.current?.setRate(next);
  };

  const description = label ?? name;
  return (
    <figure className={`clip ${className}`} style={{ height: size }} data-state={state}>
      <div className="clip__stage" ref={wrap}>
        <canvas ref={canvas} className="clip__canvas" role="img" aria-label={description ? `3D animation: ${description}` : '3D exercise animation'} />
        {state === 'loading' && <span className="clip__loading" aria-hidden="true" />}
        {state === 'failed' && (
          <p className="clip__fallback">
            {name || 'This animation'} needs WebGL, which this browser has turned off.
          </p>
        )}
      </div>
      {controls && state === 'ready' && (
        <div className="clip__bar">
          <button type="button" className="clip__btn" onClick={() => setUserPaused((p) => !p)} aria-label={playing ? 'Pause animation' : 'Play animation'} disabled={paused}>
            {playing ? (
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <rect x="3.5" y="2.5" width="3" height="11" rx="0.8" />
                <rect x="9.5" y="2.5" width="3" height="11" rx="0.8" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4.5 2.6v10.8a.6.6 0 0 0 .9.5l8.6-5.4a.6.6 0 0 0 0-1L5.4 2.1a.6.6 0 0 0-.9.5Z" />
              </svg>
            )}
          </button>
          <label className="clip__track">
            <span className="visually-hidden">Position in the clip</span>
            <span className="clip__fill" ref={bar} />
            <input
              ref={scrub}
              type="range"
              min={0}
              max={1000}
              defaultValue={0}
              onChange={(e) => {
                setUserPaused(true);
                viewer.current?.seek(Number(e.target.value) / 1000);
              }}
            />
          </label>
          <button type="button" className="clip__speed" onClick={cycleSpeed} aria-label={`Playback speed ${speed} times, change speed`}>
            {speed}×
          </button>
        </div>
      )}
    </figure>
  );
}

function accentOf(el: HTMLElement) {
  const v = getComputedStyle(el).getPropertyValue('--path').trim();
  return /^#[0-9a-f]{3,8}$/i.test(v) ? v : '#26e3ff';
}
