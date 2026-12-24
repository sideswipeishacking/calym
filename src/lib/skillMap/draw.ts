import { TIERS } from '../../data/paths';
import type { SkillState } from '../progression';
import { polar, R0, rad, RMAX, RS, wrap, type Layout, type Placed } from './layout';

/** everything the map shows; a new one is made only when your progress or the path changes */
export interface Scene {
  layout: Layout;
  states: Map<string, SkillState>;
  /** share of steps done, for the arc around a skill in progress */
  share: Map<string, number>;
  /** mastered / all, per branch */
  counts: Map<string, string>;
  selected?: string;
  core: { title: string; line: string };
}

/** k is the zoom; x and y move the core away from the middle of the frame, in px */
export interface View {
  k: number;
  x: number;
  y: number;
}

export interface Frame {
  view: View;
  w: number;
  h: number;
  dpr: number;
}

export interface Palette {
  space0: string;
  space1: string;
  ink: string;
  ink2: string;
  ink3: string;
  ink4: string;
  line: string;
  path: string;
  ready: string;
  display: string;
  body: string;
  mono: string;
}

export function readPalette(el: Element): Palette {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    space0: v('--space-0'),
    space1: v('--space-1'),
    ink: v('--ink'),
    ink2: v('--ink-2'),
    ink3: v('--ink-3'),
    ink4: v('--ink-4'),
    line: v('--line'),
    path: v('--path'),
    ready: v('--ready'),
    display: v('--font-display'),
    body: v('--font-body'),
    mono: v('--font-mono'),
  };
}

const fonts = (p: Palette) => ({
  core: `600 semi-expanded 15px ${p.display}`,
  branch: `600 semi-expanded 17px ${p.display}`,
  label: `500 11.5px ${p.body}`,
  tier: `400 10px ${p.mono}`,
  line: `400 10.5px ${p.mono}`,
  count: `400 11px ${p.mono}`,
});

/** a canvas does not wait for fonts by itself: load the ones the map uses */
export const loadFonts = (p: Palette) => Promise.all(Object.values(fonts(p)).map((f) => document.fonts.load(f)));

const TAU = Math.PI * 2;
const LOCK = new Path2D('M-3.5 -1h7v5.5h-7zM-2.2 -1v-2a2.2 2.2 0 0 1 4.4 0v2');
const CHECK = new Path2D('M-4.5 0.5l3 3 6-6.5');

export const nodeRadius = (p: Placed) => 13 + p.skill.tier * 0.9;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 4;
/** progress of one part of the opening: `age` is the time since the map opened */
const opening = (age: number, delay: number, duration: number) => easeOut((age - delay) / duration);
/** after this the opening is over and the map stands still */
export const OPENING = 1050;

/** below this zoom only the names you can act on stay, so the overview reads as a map, not noise */
const FAR = 0.72;
const names = (k: number) => clamp01((k - (FAR - 0.05)) / 0.1);

/** the same colour, see-through (canvas gradients need the alpha in the colour itself) */
function fade(ctx: CanvasRenderingContext2D, color: string, alpha: number) {
  ctx.fillStyle = color;
  const hex = String(ctx.fillStyle);
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, from: number, to: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, from, x, y, to);
  g.addColorStop(0, fade(ctx, color, alpha));
  g.addColorStop(0.45, fade(ctx, color, alpha * 0.35));
  g.addColorStop(1, fade(ctx, color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, to, 0, TAU);
  ctx.fill();
}

function begin(ctx: CanvasRenderingContext2D, { view, w, h, dpr }: Frame) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * (w / 2 + view.x), dpr * (h / 2 + view.y));
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  ctx.setLineDash([]);
}

/** is something at this place, with this much room around it, inside the frame? */
function onScreen({ view, w, h }: Frame, x: number, y: number, room: number) {
  const sx = x * view.k + view.x;
  const sy = y * view.k + view.y;
  const r = room * view.k;
  return sx > -w / 2 - r && sx < w / 2 + r && sy > -h / 2 - r && sy < h / 2 + r;
}

/** the whole map as one picture, so no frame can ever show only parts of it */
export function drawMap(ctx: CanvasRenderingContext2D, scene: Scene, frame: Frame, c: Palette, age: number, marked: { hover?: string; focus?: string }) {
  const { layout, states, share, counts, selected, core } = scene;
  const near = names(frame.view.k);
  const font = fonts(c);
  begin(ctx, frame);

  // rings, spokes and the names of the tiers
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 6]);
  TIERS.forEach((_, i) => {
    const t = opening(age, i * 60, 620);
    ctx.globalAlpha = t;
    ctx.beginPath();
    ctx.arc(0, 0, (R0 + i * RS) * (0.85 + 0.15 * t), 0, TAU);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
  ctx.beginPath();
  for (const b of layout.branches) {
    const p1 = polar(R0 - 40, b.angle - layout.sector / 2);
    const p2 = polar(RMAX + 40, b.angle - layout.sector / 2);
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
  }
  ctx.stroke();
  if (near > 0) {
    const angle = -layout.sector / 2;
    ctx.globalAlpha = near;
    ctx.font = font.tier;
    ctx.fillStyle = c.ink4;
    TIERS.forEach((name, i) => {
      const p = polar(R0 + i * RS + 4, angle);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(rad(angle));
      ctx.fillText(name, 0, 0);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  // the core
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, R0 - 22);
  halo.addColorStop(0, fade(ctx, c.path, 0.35));
  halo.addColorStop(0.6, fade(ctx, c.path, 0.06));
  halo.addColorStop(1, fade(ctx, c.path, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, R0 - 22, 0, TAU);
  ctx.fill();
  glow(ctx, 0, 0, 52, 92, c.path, 0.17);
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, TAU);
  ctx.fillStyle = c.space1;
  ctx.fill();
  ctx.strokeStyle = c.path;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.font = font.core;
  ctx.fillStyle = c.ink;
  ctx.fillText(core.title, 0, -6);
  ctx.font = font.line;
  ctx.fillStyle = c.path;
  ctx.fillText(core.line, 0, 16);

  // branch names on the rim
  for (const b of layout.branches) {
    const p = polar(RMAX + 74, b.angle);
    if (!onScreen(frame, p.x, p.y, 90)) continue;
    ctx.font = font.branch;
    ctx.fillStyle = c.ink2;
    ctx.fillText(b.name, p.x, p.y);
    ctx.font = font.count;
    ctx.fillStyle = c.ink3;
    ctx.fillText(counts.get(b.id) ?? '', p.x, p.y + 18);
  }

  // links between a skill and what it needs
  const drawn = opening(age, 120, 700);
  for (const e of layout.edges) {
    const lit = states.get(e.from) === 'mastered';
    const done = lit && states.get(e.to) === 'mastered';
    ctx.strokeStyle = lit ? c.path : c.ink4;
    if (e.cross) ctx.setLineDash([e.length * 0.012, e.length * 0.012]);
    else if (drawn < 1) ctx.setLineDash([e.length * drawn, e.length]);
    else ctx.setLineDash([]);
    if (done) {
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 6;
      ctx.stroke(e.line);
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 3.4;
      ctx.stroke(e.line);
    }
    ctx.globalAlpha = done ? 0.95 : lit ? 0.55 : e.cross ? 0.45 : 0.7;
    ctx.lineWidth = done ? 1.6 : 1;
    ctx.stroke(e.line);
  }
  ctx.setLineDash([]);

  // the skills
  for (const p of layout.placed) {
    if (!onScreen(frame, p.x, p.y, 80)) continue;
    const id = p.skill.id;
    const state = states.get(id) ?? 'locked';
    const r = nodeRadius(p);
    const shown = opening(age, 60 + p.skill.tier * 45, 420);
    const color = state === 'available' ? c.ready : state === 'locked' ? c.ink4 : c.path;
    ctx.globalAlpha = shown;
    if (state === 'mastered') glow(ctx, p.x, p.y, r - 2, r + 13, c.path, 0.5);

    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, TAU);
    ctx.fillStyle = state === 'mastered' ? c.path : c.space1;
    ctx.fill();
    if (state === 'active') {
      ctx.globalAlpha = shown * 0.12;
      ctx.fillStyle = c.path;
      ctx.fill();
      ctx.globalAlpha = shown;
    }
    ctx.strokeStyle = marked.hover === id || marked.focus === id ? c.ink : color;
    ctx.lineWidth = 1.4;
    if (state === 'locked') ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (marked.focus === id) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 18, 0, TAU);
      ctx.strokeStyle = c.ready;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const part = share.get(id) ?? 0;
    if (state === 'active' && part > 0) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 4, -Math.PI / 2, -Math.PI / 2 + TAU * part);
      ctx.strokeStyle = c.path;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.lineCap = 'butt';
    }

    if (state === 'locked' || state === 'mastered') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.lineCap = 'round';
      ctx.strokeStyle = state === 'locked' ? c.ink3 : c.space0;
      ctx.lineWidth = state === 'locked' ? 1.4 : 2;
      ctx.stroke(state === 'locked' ? LOCK : CHECK);
      ctx.restore();
    } else if (near > 0) {
      ctx.globalAlpha = shown * near;
      ctx.font = font.tier;
      ctx.fillStyle = state === 'available' ? c.ready : c.ink;
      ctx.fillText(String(p.skill.tier), p.x, p.y + 4);
    }

    const label = state === 'locked' ? near : 1;
    if (label > 0) {
      ctx.globalAlpha = shown * label;
      ctx.font = font.label;
      ctx.strokeStyle = c.space0;
      ctx.lineWidth = 4;
      ctx.fillStyle = selected === id ? c.ink : state === 'locked' ? c.ink4 : state === 'mastered' ? c.path : c.ink;
      wrap(p.skill.name).forEach((line, i) => {
        const y = p.y + r + 15 + i * 13;
        ctx.strokeText(line, p.x, y);
        ctx.fillText(line, p.x, y);
      });
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * The few parts that keep moving while the map stands still; `time` is null for people who want no motion.
 * Returns false when none of them is in sight, so nothing has to be drawn until the map moves again.
 */
export function drawLive(ctx: CanvasRenderingContext2D, scene: Scene, frame: Frame, c: Palette, age: number, time: number | null) {
  begin(ctx, frame);
  let any = false;
  if (onScreen(frame, 0, 0, 72)) {
    any = true;
    ctx.strokeStyle = c.path;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.setLineDash([1, 7]);
    const turn = time === null ? 0 : ((time % 60_000) / 60_000) * TAU;
    ctx.beginPath();
    ctx.arc(0, 0, 70, turn, turn + TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const beat = time === null ? 0 : (time % 2400) / 2400 / 0.7;
  const wave = easeOut(beat);
  for (const p of scene.layout.placed) {
    const id = p.skill.id;
    const ready = scene.states.get(id) === 'available';
    if ((!ready && scene.selected !== id) || !onScreen(frame, p.x, p.y, 44)) continue;
    any = true;
    const r = nodeRadius(p);
    if (ready && beat < 1) {
      ctx.globalAlpha = 0.8 * (1 - wave) * opening(age, 60 + p.skill.tier * 45, 420);
      ctx.strokeStyle = c.ready;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (r + 6) * (time === null ? 1 : 0.85 + 0.5 * wave), 0, TAU);
      ctx.stroke();
    }
    if (scene.selected === id) {
      const turn = time === null ? 0 : ((time % 12_000) / 12_000) * TAU;
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 9, turn, turn + TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.globalAlpha = 1;
  return any;
}
