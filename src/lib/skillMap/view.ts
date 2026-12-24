import { fullOpen, onFull } from '../full';
import { drawLive, drawMap, easeOut, loadFonts, OPENING, readPalette, type Frame, type Palette, type Scene, type View } from './draw';
import { R0, RMAX, RS } from './layout';

const GLIDE = 280; // ms for the zoom buttons and for moving to a skill
const LIVE = 32; // ms between two pictures of the moving parts while nobody touches the map
const TAP = 6; // px a finger may wander and still mean a tap

interface Glide {
  from: View;
  to: View;
  start: number;
}

/**
 * Moves and draws the skill map. It lives outside React on purpose: a pinch changes the view up to 120 times
 * a second, and nothing but the two canvases and the position of the (invisible) buttons has to follow.
 */
export class MapView {
  private wrap: HTMLElement;
  private links: HTMLElement;
  private map: CanvasRenderingContext2D;
  private live: CanvasRenderingContext2D;
  private scene: Scene;
  private palette: Palette;
  private view: View = { k: 1, x: 0, y: 0 };
  private w = 0;
  private h = 0;
  private dpr = 1;
  private fitK = 1;
  /** you moved the map yourself, so a new frame size must not put it back to the start */
  private touched = false;
  private glide: Glide | null = null;
  private opened = 0;
  private raf = 0;
  private rest = 0;
  private dirty = true;
  private lastLive = 0;
  /** something that moves by itself is in sight */
  private alive = true;
  private marked: { hover?: string; focus?: string } = {};
  private waiting?: string;
  private pointers = new Map<number, { x: number; y: number }>();
  private pinch: { dist: number; x: number; y: number } | null = null;
  private moved = 0;
  private calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  private off = new AbortController();
  private sizes: ResizeObserver;

  constructor(el: { wrap: HTMLElement; map: HTMLCanvasElement; live: HTMLCanvasElement; links: HTMLElement }, scene: Scene) {
    this.wrap = el.wrap;
    this.links = el.links;
    this.map = el.map.getContext('2d')!;
    this.live = el.live.getContext('2d')!;
    this.scene = scene;
    this.palette = readPalette(el.wrap);
    this.opened = performance.now();

    const { signal } = this.off;
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, options: AddEventListenerOptions = {}) =>
      this.wrap.addEventListener(type, fn, { ...options, signal });
    on('pointerdown', this.down);
    on('pointermove', this.move);
    on('pointerup', this.up);
    on('pointercancel', this.up);
    on('wheel', this.wheel, { passive: false });
    on('pointerover', (e) => this.mark('hover', e.pointerType === 'mouse' ? skillAt(e.target) : undefined));
    on('pointerleave', () => this.mark('hover', undefined));
    on('focusin', this.focused);
    on('focusout', () => this.mark('focus', undefined));
    document.addEventListener('visibilitychange', this.redraw, { signal });
    signal.addEventListener('abort', onFull(this.redraw));
    this.calm.addEventListener('change', this.redraw, { signal });
    // the system may drop the pictures while the app is in the background
    for (const c of [el.map, el.live]) c.addEventListener('contextrestored', this.redraw, { signal });
    loadFonts(this.palette).then(this.redraw, () => {});

    this.resize();
    this.sizes = new ResizeObserver(this.resize);
    this.sizes.observe(this.wrap);
    this.watchSharpness();
  }

  /** another screen can have more or fewer pixels for the same size */
  private watchSharpness() {
    const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    const changed = () => {
      this.resize();
      this.watchSharpness();
    };
    mq.addEventListener('change', changed, { signal: this.off.signal, once: true });
  }

  destroy() {
    this.off.abort();
    this.sizes.disconnect();
    cancelAnimationFrame(this.raf);
    clearTimeout(this.rest);
    this.raf = -1;
    // give the picture memory back right away
    for (const c of [this.map.canvas, this.live.canvas]) c.width = c.height = 0;
  }

  setScene(scene: Scene) {
    if (scene === this.scene) return;
    const other = scene.layout !== this.scene.layout;
    this.scene = scene;
    if (other) {
      this.palette = readPalette(this.wrap);
      this.opened = performance.now();
      this.touched = false;
      this.glide = null;
      this.marked = {};
      this.view = this.start();
    }
    this.redraw();
  }

  /** the last press on the map moved it, so it was not a tap */
  wasDrag() {
    return this.moved > TAP;
  }

  zoom(factor: number) {
    const v = this.glide?.to ?? this.view;
    const k = this.clampK(v.k * factor);
    this.glideTo({ k, x: (v.x * k) / v.k, y: (v.y * k) / v.k });
  }

  showAll() {
    this.glideTo({ k: this.fitK, x: 0, y: 0 });
  }

  /** brings a skill to the middle of the part that stays visible beside or above its panel */
  showSkill(id: string, how: 'glide' | 'jump') {
    if (!this.w) {
      this.waiting = id;
      return;
    }
    const p = this.scene.layout.placed.find((q) => q.skill.id === id);
    if (!p) return;
    const wide = this.w > 900;
    const k = Math.max((this.glide?.to ?? this.view).k, this.fitK * 1.6);
    const to = { k, x: -p.x * k - (wide ? Math.min(240, this.w * 0.2) : 0), y: -p.y * k - (wide ? 0 : this.h * 0.22) };
    if (how === 'glide') this.glideTo(to);
    else this.go(to);
  }

  // ---------- where you are ----------

  private clampK(k: number) {
    return Math.min(Math.max(k, this.fitK * 0.8), this.fitK * 5);
  }

  /** the map can be pushed aside, but never out of sight */
  private inReach({ k, x, y }: View): View {
    const X = RMAX * k + this.w / 2 - 80;
    const Y = RMAX * k + this.h / 2 - 80;
    return { k, x: Math.min(X, Math.max(-X, x)), y: Math.min(Y, Math.max(-Y, y)) };
  }

  /**
   * Opens on the part of the tree you can act on: everything up to one ring past your frontier,
   * never so far out that the names become unreadable.
   */
  private start(): View {
    let front = R0;
    for (const p of this.scene.layout.placed) {
      const st = this.scene.states.get(p.skill.id);
      if (st === 'available' || st === 'active') front = Math.max(front, p.r);
    }
    const k = Math.min(this.w, this.h) / (2 * (Math.min(front + RS, RMAX) + 70));
    return { k: this.clampK(Math.max(k, 0.8)), x: 0, y: 0 };
  }

  private go(v: View) {
    this.touched = true;
    this.glide = null;
    this.view = this.inReach(v);
    this.redraw();
  }

  private glideTo(v: View) {
    if (this.calm.matches) return this.go(v);
    this.touched = true;
    this.glide = { from: this.view, to: this.inReach(v), start: performance.now() };
    this.redraw();
  }

  /** zoom by this much around a point, given in px from the middle of the frame */
  private zoomAt(factor: number, cx: number, cy: number, dx = 0, dy = 0) {
    const v = this.view;
    const k = this.clampK(v.k * factor);
    const f = k / v.k;
    this.go({ k, x: cx - (cx - dx - v.x) * f, y: cy - (cy - dy - v.y) * f });
  }

  // ---------- fingers, mouse, keyboard ----------

  /** px from the middle of the frame */
  private at(x: number, y: number) {
    const r = this.wrap.getBoundingClientRect();
    return { x: x - r.left - r.width / 2, y: y - r.top - r.height / 2 };
  }

  private fingers() {
    const [a, b] = [...this.pointers.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), ...this.at((a.x + b.x) / 2, (a.y + b.y) / 2) };
  }

  private down = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest('.map__zoom')) return;
    if (!this.pointers.size) this.moved = 0;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.pinch = this.pointers.size === 2 ? this.fingers() : null;
  };

  private move = (e: PointerEvent) => {
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    // the button was let go outside the map, where nobody told us
    if (e.pointerType === 'mouse' && !e.buttons) return this.up(e);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      this.moved += Math.abs(dx) + Math.abs(dy);
      if (this.moved <= TAP) return;
      if (!this.wrap.hasPointerCapture(e.pointerId)) this.wrap.setPointerCapture(e.pointerId);
      this.go({ k: this.view.k, x: this.view.x + dx, y: this.view.y + dy });
    } else if (this.pinch) {
      const now = this.fingers();
      this.moved += TAP + 1;
      // the map stays under both fingers: it follows their middle and grows with their distance
      if (this.pinch.dist > 0 && now.dist > 0) this.zoomAt(now.dist / this.pinch.dist, now.x, now.y, now.x - this.pinch.x, now.y - this.pinch.y);
      this.pinch = now;
    }
  };

  private up = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    this.pinch = this.pointers.size === 2 ? this.fingers() : null;
  };

  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    const { x, y } = this.at(e.clientX, e.clientY);
    // a pinch on a trackpad arrives as a wheel with ctrl and much smaller steps than a real wheel makes
    this.zoomAt(Math.exp(e.ctrlKey ? -Math.min(25, Math.max(-25, px)) * 0.01 : -px * 0.0015), x, y);
  };

  private focused = (e: FocusEvent) => {
    const id = skillAt(e.target);
    if (!id || !(e.target as Element).matches(':focus-visible')) return;
    this.mark('focus', id);
    const p = this.scene.layout.placed.find((q) => q.skill.id === id);
    if (!p) return;
    const { k, x, y } = this.glide?.to ?? this.view;
    if (Math.abs(p.x * k + x) > this.w / 2 - 60 || Math.abs(p.y * k + y) > this.h / 2 - 60) this.glideTo({ k, x: -p.x * k, y: -p.y * k });
  };

  private mark(what: 'hover' | 'focus', id: string | undefined) {
    if (this.marked[what] === id) return;
    this.marked[what] = id;
    this.redraw();
  }

  // ---------- drawing ----------

  private resize = () => {
    const w = this.wrap.clientWidth;
    const h = this.wrap.clientHeight;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (!w || !h || (w === this.w && h === this.h && dpr === this.dpr)) return;
    const before = this.fitK;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.fitK = Math.min(w, h) / (2 * (RMAX + 120));
    const f = this.fitK / before;
    this.glide = null;
    this.view = this.touched ? this.inReach({ k: this.clampK(this.view.k * f), x: this.view.x * f, y: this.view.y * f }) : this.start();
    for (const c of [this.map.canvas, this.live.canvas]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    if (this.waiting) this.showSkill(this.waiting, 'jump');
    this.waiting = undefined;
    // a new size empties the canvas, so fill it before the screen shows it
    this.dirty = true;
    this.draw(performance.now());
  };

  private redraw = () => {
    this.dirty = true;
    this.schedule();
  };

  private schedule() {
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (this.glide) {
      const { from, to, start } = this.glide;
      const t = easeOut((now - start) / GLIDE);
      const k = from.k * (to.k / from.k) ** t;
      // move the spot in the middle of the frame, so zooming and moving end together
      const x = (from.x / from.k + (to.x / to.k - from.x / from.k) * t) * k;
      const y = (from.y / from.k + (to.y / to.k - from.y / from.k) * t) * k;
      this.view = t >= 1 ? to : { k, x, y };
      if (t >= 1) this.glide = null;
      this.dirty = true;
    }
    this.draw(now);
  };

  private draw(now: number) {
    if (!this.w) return;
    const calm = this.calm.matches;
    const age = calm ? Infinity : now - this.opened;
    const frame: Frame = { view: this.view, w: this.w, h: this.h, dpr: this.dpr };
    const opening = age < OPENING;
    const full = this.dirty || opening;
    if (full) {
      this.dirty = false;
      drawMap(this.map, this.scene, frame, this.palette, age, this.marked);
      const { k, x, y } = this.view;
      this.links.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    }
    if (full || now - this.lastLive >= LIVE) {
      this.lastLive = now;
      this.alive = drawLive(this.live, this.scene, frame, this.palette, age, calm ? null : now);
    }
    // hidden pages stop here; coming back asks for a new picture
    if (calm || document.hidden || fullOpen()) return;
    clearTimeout(this.rest);
    if (this.glide || opening) this.schedule();
    else if (this.alive) this.rest = window.setTimeout(() => this.schedule(), LIVE - 8);
  }
}

function skillAt(target: EventTarget | null) {
  return target instanceof Element ? (target.closest<HTMLElement>('[data-skill]')?.dataset.skill ?? undefined) : undefined;
}
