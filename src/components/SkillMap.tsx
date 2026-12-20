import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { branchesOf, TIERS } from '../data/paths';
import { skillsOf } from '../data/skills';
import type { PathId, Skill } from '../data/types';
import { skillState, stepsDone, type SkillState } from '../lib/progression';
import { useProgress } from '../store/progress';
import './SkillMap.css';

const R0 = 186; // radius of the foundation ring
const RS = 96; // distance between tier rings
const RMAX = R0 + 6 * RS;
const MIN_GAP = 74; // px between neighbouring nodes on a ring

interface Placed {
  skill: Skill;
  x: number;
  y: number;
  r: number;
  a: number; // degrees
}

const rad = (d: number) => (d * Math.PI) / 180;
const polar = (r: number, a: number) => ({ x: r * Math.sin(rad(a)), y: -r * Math.cos(rad(a)) });

function layout(path: PathId) {
  const branches = branchesOf(path);
  const sector = 360 / branches.length;
  const skills = skillsOf(path);
  const placed = new Map<string, Placed>();

  for (let tier = 0; tier <= 6; tier++) {
    const r = R0 + tier * RS;
    for (const b of branches) {
      const group = skills.filter((s) => s.branch === b.id && s.tier === tier);
      if (!group.length) continue;
      // keep children near their parents to limit crossings
      const pull = (s: Skill) => {
        const ps = s.prereqs.map((p) => placed.get(p)).filter((p): p is Placed => !!p && p.skill.branch === b.id);
        if (!ps.length) return b.angle;
        return ps.reduce((acc, p) => acc + p.a, 0) / ps.length;
      };
      group.sort((s1, s2) => pull(s1) - pull(s2));
      const gapDeg = (MIN_GAP / r) * (180 / Math.PI);
      // stay a full gap away from the neighbouring branch as well as from siblings
      const width = Math.max(0, Math.min(sector - gapDeg, sector * 0.78, (group.length - 1) * gapDeg));
      // when a ring is too crowded to keep the full gap, stagger every other star outwards
      const crowded = group.length > 1 && width / (group.length - 1) < gapDeg * 0.98;
      group.forEach((s, i) => {
        const a = b.angle + (group.length === 1 ? 0 : -width / 2 + (width * i) / (group.length - 1));
        const ri = crowded && i % 2 === 1 ? r + RS * 0.42 : r;
        const p = polar(ri, a);
        placed.set(s.id, { skill: s, x: p.x, y: p.y, r: ri, a });
      });
    }
  }

  // edges follow the orbit: interpolate in polar space so cross-branch links curve around the core
  const edges = [] as { id: string; from: string; to: string; d: string; cross: boolean }[];
  for (const p of placed.values()) {
    for (const pre of p.skill.prereqs) {
      const q = placed.get(pre);
      if (!q) continue;
      let da = p.a - q.a;
      while (da > 180) da -= 360;
      while (da < -180) da += 360;
      const n = Math.max(2, Math.ceil(Math.abs(da) / 6));
      let d = '';
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const e = t * t * (3 - 2 * t);
        const pt = polar(q.r + (p.r - q.r) * t, q.a + da * e);
        d += `${i ? 'L' : 'M'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      }
      edges.push({ id: `${pre}>${p.skill.id}`, from: pre, to: p.skill.id, d, cross: q.skill.branch !== p.skill.branch });
    }
  }
  return { branches, sector, placed: [...placed.values()], edges };
}

/** split long names over two lines at the space closest to the middle */
function wrap(name: string): string[] {
  if (name.length <= 15) return [name];
  const mid = name.length / 2;
  let best = -1;
  for (let i = 0; i < name.length; i++) if (name[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? [name] : [name.slice(0, best), name.slice(best + 1)];
}

interface View {
  k: number;
  x: number;
  y: number;
}

interface Props {
  path: PathId;
  selected?: string;
  onSelect: (id: string) => void;
  /** shown in the core of the map */
  core: { title: string; line: string };
}

export function SkillMap({ path, selected, onSelect, core }: Props) {
  const passed = useProgress((s) => s.passed);
  const credited = useProgress((s) => s.credited);
  const progress = useMemo(() => ({ passed, credited }), [passed, credited]);
  const { branches, sector, placed, edges } = useMemo(() => layout(path), [path]);

  const states = useMemo(() => {
    const m = new Map<string, SkillState>();
    for (const p of placed) m.set(p.skill.id, skillState(p.skill, progress));
    return m;
  }, [placed, progress]);

  // ---------- viewport: pan / zoom / pinch ----------
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [view, setView] = useState<View>({ k: 1, x: 0, y: 0 });
  const fitK = useMemo(() => Math.min(size.w, size.h) / (2 * (RMAX + 120)), [size]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const clampK = (k: number) => Math.min(Math.max(k, fitK * 0.8), fitK * 5);

  // open on the part of the tree you can act on: everything up to one ring past your frontier,
  // never so far out that the star names become unreadable
  const startK = useMemo(() => {
    let front = R0;
    for (const p of placed) {
      const st = states.get(p.skill.id);
      if (st === 'available' || st === 'active') front = Math.max(front, p.r);
    }
    const k = Math.min(size.w, size.h) / (2 * (Math.min(front + RS, RMAX) + 70));
    return clampK(Math.max(k, 0.8));
    // states change while you train; only re-frame on path / size changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitK, path]);

  // reset the view when the path changes or the frame resizes a lot
  useEffect(() => setView({ k: startK, x: 0, y: 0 }), [startK]);

  const zoomAt = (factor: number, cx = 0, cy = 0) =>
    setView((v) => {
      const k = clampK(v.k * factor);
      const f = k / v.k;
      return { k, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f };
    });

  // wheel needs a non-passive listener to stop page scroll
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitK]);

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, dist: 0 });

  const onPointerDown = (e: RPointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current.moved = 0;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current.dist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onPointerMove = (e: RPointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    if (pointers.current.size === 1) {
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      gesture.current.moved += Math.abs(dx) + Math.abs(dy);
      if (gesture.current.moved > 4) {
        (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
        setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
      }
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const rect = wrapRef.current!.getBoundingClientRect();
      if (gesture.current.dist > 0) {
        zoomAt(dist / gesture.current.dist, (a.x + b.x) / 2 - rect.left - rect.width / 2, (a.y + b.y) / 2 - rect.top - rect.height / 2);
      }
      gesture.current.dist = dist;
      gesture.current.moved += 10;
    }
  };
  const onPointerUp = (e: RPointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) gesture.current.dist = 0;
  };

  const choose = (id: string) => {
    if (gesture.current.moved > 6) return; // that was a drag, not a tap
    onSelect(id);
  };

  // centre the selected node when it changes from outside (e.g. list view, deep link)
  const lastSel = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!selected || selected === lastSel.current) return;
    lastSel.current = selected;
    const p = placed.find((q) => q.skill.id === selected);
    if (!p) return;
    setView((v) => {
      const k = Math.max(v.k, fitK * 1.6);
      // leave room for the drawer on wide screens
      const shift = size.w > 900 ? -Math.min(240, size.w * 0.2) : 0;
      return { k, x: -p.x * k + shift, y: -p.y * k + (size.w > 900 ? 0 : -size.h * 0.22) };
    });
  }, [selected, placed, fitK, size]);

  const tierLabelAngle = -sector / 2;

  return (
    <div className="map" ref={wrapRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      <svg
        className="map__svg"
        viewBox={`${-size.w / 2} ${-size.h / 2} ${size.w} ${size.h}`}
        role="group"
        aria-label={`${path === 'cali' ? 'Calisthenics' : 'Gymnastics'} skill map`}
      >
        <defs>
          <radialGradient id={`core-${path}`}>
            <stop offset="0" stopColor="var(--path)" stopOpacity="0.35" />
            <stop offset="0.6" stopColor="var(--path)" stopOpacity="0.06" />
            <stop offset="1" stopColor="var(--path)" stopOpacity="0" />
          </radialGradient>
          <filter id="node-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g
          transform={`translate(${view.x} ${view.y}) scale(${view.k})`}
          className={`map__world${view.k < 0.72 ? ' is-far' : ''}`}
        >
          {/* rings and sectors */}
          <g className="map__grid">
            {TIERS.map((t, i) => (
              <circle key={t} r={R0 + i * RS} className="map__ring" style={{ ['--i' as string]: i }} />
            ))}
            {branches.map((b) => {
              const p1 = polar(R0 - 40, b.angle - sector / 2);
              const p2 = polar(RMAX + 40, b.angle - sector / 2);
              return <line key={b.id} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className="map__spoke" />;
            })}
            {TIERS.map((t, i) => {
              const p = polar(R0 + i * RS + 4, tierLabelAngle);
              return (
                <text key={t} x={p.x} y={p.y} className="map__tier" transform={`rotate(${tierLabelAngle} ${p.x} ${p.y})`} textAnchor="middle">
                  {t}
                </text>
              );
            })}
          </g>

          <circle r={R0 - 22} fill={`url(#core-${path})`} />
          <g className="map__core">
            <circle r="58" className="map__core-ring" />
            <circle r="70" className="map__core-orbit" />
            <text y="-6" textAnchor="middle" className="map__core-title">
              {core.title}
            </text>
            <text y="16" textAnchor="middle" className="map__core-line">
              {core.line}
            </text>
          </g>

          {/* branch names on the rim */}
          {branches.map((b) => {
            const p = polar(RMAX + 74, b.angle);
            const all = placed.filter((q) => q.skill.branch === b.id);
            const done = all.filter((q) => states.get(q.skill.id) === 'mastered').length;
            return (
              <g key={b.id} transform={`translate(${p.x} ${p.y})`} className="map__branch">
                <text textAnchor="middle" className="map__branch-name">
                  {b.name}
                </text>
                <text y="18" textAnchor="middle" className="map__branch-count">
                  {done}/{all.length}
                </text>
              </g>
            );
          })}

          {/* prerequisite links */}
          <g className="map__edges">
            {edges.map((e) => {
              const from = states.get(e.from);
              const to = states.get(e.to);
              const lit = from === 'mastered';
              const cls = ['map__edge', lit && 'is-lit', lit && to === 'mastered' && 'is-done', e.cross && 'is-cross'].filter(Boolean).join(' ');
              return <path key={e.id} d={e.d} className={cls} pathLength={1} />;
            })}
          </g>

          {/* nodes */}
          <g className="map__nodes">
            {placed.map((p) => {
              const st = states.get(p.skill.id)!;
              const done = stepsDone(p.skill, progress);
              const frac = p.skill.steps.length ? done / p.skill.steps.length : 0;
              const nr = 13 + p.skill.tier * 0.9;
              const lines = wrap(p.skill.name);
              const isSel = selected === p.skill.id;
              return (
                <g
                  key={p.skill.id}
                  transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
                  className={`node is-${st}${isSel ? ' is-selected' : ''}`}
                  style={{ ['--i' as string]: p.skill.tier }}
                  role="link"
                  tabIndex={0}
                  aria-label={`${p.skill.name}, ${TIERS[p.skill.tier]}, ${st}${st === 'active' ? `, ${done} of ${p.skill.steps.length} steps` : ''}`}
                  onClick={() => choose(p.skill.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect(p.skill.id);
                    }
                  }}
                >
                  <circle r={nr + 18} className="node__hit" />
                  {st === 'available' && <circle r={nr + 6} className="node__pulse" />}
                  {isSel && <circle r={nr + 9} className="node__sel" />}
                  <circle r={nr} className="node__body" filter={st === 'mastered' ? 'url(#node-glow)' : undefined} />
                  {st === 'active' && (
                    <circle
                      r={nr + 4}
                      className="node__arc"
                      pathLength={1}
                      strokeDasharray={`${frac} 1`}
                      transform="rotate(-90)"
                    />
                  )}
                  {st === 'locked' ? (
                    <path d="M-3.5 -1h7v5.5h-7zM-2.2 -1v-2a2.2 2.2 0 0 1 4.4 0v2" className="node__glyph" />
                  ) : st === 'mastered' ? (
                    <path d="M-4.5 0.5l3 3 6-6.5" className="node__glyph" />
                  ) : (
                    <text y="4" textAnchor="middle" className="node__tier">
                      {p.skill.tier}
                    </text>
                  )}
                  <text y={nr + 15} textAnchor="middle" className="node__label">
                    {lines.map((l, i) => (
                      <tspan key={i} x="0" dy={i ? 13 : 0}>
                        {l}
                      </tspan>
                    ))}
                  </text>
                </g>
              );
            })}
          </g>
        </g>
      </svg>

      <div className="map__zoom" onPointerDown={(e) => e.stopPropagation()}>
        <button type="button" className="map__zbtn" onClick={() => zoomAt(1.3)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className="map__zbtn" onClick={() => zoomAt(1 / 1.3)} aria-label="Zoom out">
          −
        </button>
        <button type="button" className="map__zbtn" onClick={() => setView({ k: fitK, x: 0, y: 0 })} aria-label="Fit the whole map">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
          </svg>
        </button>
      </div>
    </div>
  );
}
