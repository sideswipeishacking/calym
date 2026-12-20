import { useEffect, useMemo, useRef, useState } from 'react';
import { POSES, type Frame, type PoseDef } from '../data/poses';
import './Mannequin.css';

const LEN = { torso: 44, neck: 13, head: 8, ua: 24, fa: 22, th: 36, sh: 35 };
const W = 220;
const FLOOR = 204;
const BAR = 26;
const CX = 110;

type Pt = [number, number];
interface Body {
  hip: Pt;
  sh: Pt;
  head: Pt;
  e1: Pt;
  h1: Pt;
  e2: Pt;
  h2: Pt;
  k1: Pt;
  f1: Pt;
  k2: Pt;
  f2: Pt;
}

const rad = (d: number) => (d * Math.PI) / 180;
const dir = (a: number, len: number): Pt => [Math.sin(rad(a)) * len, -Math.cos(rad(a)) * len];
const add = (p: Pt, q: Pt): Pt => [p[0] + q[0], p[1] + q[1]];

function solve(fr: Frame): Body {
  const r = fr.rot ?? 0;
  const hip: Pt = [0, 0];
  const sh = add(hip, dir(fr.t + r, LEN.torso));
  const head = add(sh, dir(fr.t + r, LEN.neck));
  const e1 = add(sh, dir(fr.a1[0] + r, LEN.ua));
  const h1 = add(e1, dir(fr.a1[1] + r, LEN.fa));
  const e2 = add(sh, dir(fr.a2[0] + r, LEN.ua));
  const h2 = add(e2, dir(fr.a2[1] + r, LEN.fa));
  const k1 = add(hip, dir(fr.l1[0] + r, LEN.th));
  const f1 = add(k1, dir(fr.l1[1] + r, LEN.sh));
  const k2 = add(hip, dir(fr.l2[0] + r, LEN.th));
  const f2 = add(k2, dir(fr.l2[1] + r, LEN.sh));
  return { hip, sh, head, e1, h1, e2, h2, k1, f1, k2, f2 };
}

function place(b: Body, def: PoseDef, fr: Frame): Body {
  const pts = Object.values(b) as Pt[];
  let dx: number;
  let dy: number;
  if (def.anchor === 'bar') {
    // average of both hands sits on the bar
    const hx = (b.h1[0] + b.h2[0]) / 2;
    const hy = (b.h1[1] + b.h2[1]) / 2;
    dx = CX - hx;
    dy = (def.prop === 'dipbars' ? 96 : BAR) - hy;
  } else {
    const maxY = Math.max(...pts.map((p) => p[1]), b.head[1] + LEN.head);
    const minX = Math.min(...pts.map((p) => p[0]));
    const maxX = Math.max(...pts.map((p) => p[0]));
    dx = CX - (minX + maxX) / 2;
    const lift = def.prop === 'parallettes' ? 10 : 0;
    dy = FLOOR - lift - (fr.air ?? 0) - maxY;
  }
  const out = {} as Body;
  for (const k of Object.keys(b) as (keyof Body)[]) out[k] = [b[k][0] + dx, b[k][1] + dy];
  return out;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;

function mix(a: Frame, b: Frame, t: number): Frame {
  const m = (x: number, y: number) => lerp(x, y, t);
  return {
    t: m(a.t, b.t),
    a1: [m(a.a1[0], b.a1[0]), m(a.a1[1], b.a1[1])],
    a2: [m(a.a2[0], b.a2[0]), m(a.a2[1], b.a2[1])],
    l1: [m(a.l1[0], b.l1[0]), m(a.l1[1], b.l1[1])],
    l2: [m(a.l2[0], b.l2[0]), m(a.l2[1], b.l2[1])],
    rot: m(a.rot ?? 0, b.rot ?? 0),
    air: m(a.air ?? 0, b.air ?? 0),
  };
}

function Figure({ b, view, className }: { b: Body; view: 'side' | 'front'; className?: string }) {
  const seg = (p: Pt, q: Pt, cls = '') => <line className={cls} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} />;
  const far = view === 'side' ? 'far' : '';
  return (
    <g className={className}>
      <g className={far}>
        {seg(b.sh, b.e2)}
        {seg(b.e2, b.h2)}
        {seg(b.hip, b.k2)}
        {seg(b.k2, b.f2)}
      </g>
      {seg(b.hip, b.sh, 'torso')}
      {seg(b.sh, b.head)}
      <circle className="head" cx={b.head[0]} cy={b.head[1]} r={LEN.head} />
      {seg(b.sh, b.e1)}
      {seg(b.e1, b.h1)}
      {seg(b.hip, b.k1)}
      {seg(b.k1, b.f1)}
      {[b.sh, b.hip, b.e1, b.k1].map((p, i) => (
        <circle key={i} className="joint" cx={p[0]} cy={p[1]} r={2.2} />
      ))}
    </g>
  );
}

function PropLayer({ def, b }: { def: PoseDef; b: Body }) {
  switch (def.prop) {
    case 'bar':
      return <line className="prop" x1={20} y1={BAR} x2={200} y2={BAR} />;
    case 'rings':
      return (
        <g className="prop">
          <line x1={b.h1[0] - 4} y1={0} x2={b.h1[0] - 4} y2={BAR - 6} />
          <circle cx={b.h1[0]} cy={BAR} r={6} />
        </g>
      );
    case 'dipbars':
      return <line className="prop" x1={60} y1={96} x2={160} y2={96} />;
    case 'parallettes':
      return (
        <g className="prop">
          <path d={`M${b.h1[0] - 14} ${FLOOR} L${b.h1[0] - 9} ${FLOOR - 10} L${b.h1[0] + 9} ${FLOOR - 10} L${b.h1[0] + 14} ${FLOOR}`} />
        </g>
      );
    case 'wall':
      return <line className="prop" x1={186} y1={10} x2={186} y2={FLOOR} />;
    case 'pole':
      return <line className="prop" x1={CX - 4} y1={0} x2={CX - 4} y2={FLOOR} />;
    case 'trampoline':
      return <path className="prop" d={`M30 ${FLOOR} Q110 ${FLOOR + 10} 190 ${FLOOR}`} />;
    default:
      return null;
  }
}

interface Props {
  pose: string;
  /** size in px, square */
  size?: number;
  label?: string;
  paused?: boolean;
}

export function Mannequin({ pose, size = 220, label, paused = false }: Props) {
  const def = POSES[pose] ?? POSES.stand;
  const view = def.view ?? 'side';
  const ref = useRef<SVGSVGElement>(null);
  const [frame, setFrame] = useState<Frame>(def.frames[def.still ?? def.frames.length - 1]);
  const reduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  useEffect(() => {
    const frames = def.frames;
    setFrame(frames[def.still ?? frames.length - 1]);
    if (reduced || paused || frames.length < 2) return;
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (ref.current) io.observe(ref.current);
    const durations = frames.map((fr) => fr.d ?? 800);
    const total = durations.reduce((s, d) => s + d, 0);
    const start = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      let t = (now - start) % total;
      let i = 0;
      while (t > durations[i]) t -= durations[i++];
      // the last frame holds, then the loop restarts at frame 0 without travelling back
      if (i === frames.length - 1) return setFrame(frames[i]);
      setFrame(mix(frames[i], frames[i + 1], ease(t / durations[i])));
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [def, reduced, paused]);

  const body = place(solve(frame), def, frame);
  const ghosts = def.ghosts ? def.frames.map((fr) => place(solve(fr), def, fr)) : [];

  return (
    <svg
      ref={ref}
      className={`mannequin mannequin--${view}`}
      viewBox={`0 0 ${W} ${W}`}
      width={size}
      height={size}
      role="img"
      aria-label={label ?? `Animated figure showing ${pose.replace(/-/g, ' ')}`}
    >
      <defs>
        <filter id="mq-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {def.anchor === 'floor' && (
        <g className="floor">
          <line x1={10} y1={FLOOR} x2={210} y2={FLOOR} />
          {Array.from({ length: 11 }, (_, i) => (
            <line key={i} x1={10 + i * 20} y1={FLOOR} x2={10 + i * 20} y2={FLOOR + 4} />
          ))}
        </g>
      )}
      <PropLayer def={def} b={body} />
      {ghosts.map((g, i) => (
        <Figure key={i} b={g} view={view} className="ghost" />
      ))}
      <g filter="url(#mq-glow)">
        <Figure b={body} view={view} className="live" />
      </g>
    </svg>
  );
}
