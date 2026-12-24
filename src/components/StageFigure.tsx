import { useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type Ref } from 'react';
import type { MuscleId } from '../data/types';
import type { Insets, Viewer } from '../anim/viewer';
import { isApp } from '../lib/native';
import { loadRuntime } from './Mannequin';

type Runtime = Awaited<ReturnType<typeof loadRuntime>>;

export interface FigureHandle {
  /** the ring of light on the floor: how much is lit (0–1), null hides it; `split` marks two sides */
  ring: (fill: number | null, split?: boolean, color?: string) => void;
}

interface Props {
  ref?: Ref<FigureHandle>;
  /** motion id */
  motion: string;
  muscles?: { primary?: MuscleId[]; secondary?: MuscleId[] };
  /** the other side of a one-sided move */
  mirror?: boolean;
  /** repeat only this part of the motion, in its own seconds */
  span?: readonly [number, number];
  /** the other direction of a circling move */
  reverse?: boolean;
  paused?: boolean;
  /**
   * `slow` is the motion's own slow motion, `slower` half of that, `real` full speed. `fit` is `slow`, but a long
   * motion speeds up so that you see all of it several times during a set.
   */
  pace?: 'slow' | 'slower' | 'real' | 'fit';
  /** room to keep clear for text and controls */
  insets: Insets;
  label: string;
}

/** longest loop, in seconds, for `fit` */
const LOOP = 9;

/** The 3D figure of a full-screen view: it fills the screen, stays clear of the text and can be turned by dragging. */
export function StageFigure({ ref, motion, muscles, mirror = false, span, reverse = false, paused = false, pace = 'slow', insets, label }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const rt = useRef<Runtime | null>(null);
  const placed = useRef(false);
  const ring = useRef<Parameters<FigureHandle['ring']>>([null]);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  useImperativeHandle(ref, () => ({
    ring: (...a) => {
      ring.current = a;
      viewer.current?.setRing(...a);
    },
  }));

  useEffect(() => {
    let gone = false;
    let v: Viewer | null = null;
    let ro: ResizeObserver | null = null;
    loadRuntime()
      .then((r) => {
        const el = wrap.current;
        if (gone || !canvas.current || !el) return;
        try {
          const accent = getComputedStyle(el).getPropertyValue('--path').trim();
          v = new r.Viewer(canvas.current, { accent: accent || '#26e3ff' });
        } catch {
          setState('failed');
          return;
        }
        rt.current = r;
        viewer.current = v;
        v.resize(el.clientWidth, el.clientHeight);
        v.setRing(...ring.current);
        ro = new ResizeObserver(([e]) => v?.resize(e.contentRect.width, e.contentRect.height));
        ro.observe(el);
        setState('ready');
      })
      .catch(() => !gone && setState('failed'));
    return () => {
      gone = true;
      ro?.disconnect();
      v?.dispose();
      viewer.current = null;
      placed.current = false;
    };
  }, []);

  const primary = muscles?.primary?.join(',') ?? '';
  const secondary = muscles?.secondary?.join(',') ?? '';
  const { top, right, bottom, left } = insets;
  const [from, to] = span ?? [];

  useEffect(() => {
    const v = viewer.current;
    if (state !== 'ready' || !v) return;
    v.setInsets({ top, right, bottom, left }, !placed.current);
    placed.current = true;
  }, [state, top, right, bottom, left]);

  useEffect(() => {
    const v = viewer.current;
    if (state !== 'ready' || !v || !rt.current) return;
    v.load(rt.current.getMotion(motion), true);
  }, [state, motion]);

  // after the motion: loading one sets its own speed
  useEffect(() => {
    const v = viewer.current;
    if (state !== 'ready' || !v) return;
    v.setMuscles((primary ? primary.split(',') : []) as MuscleId[], (secondary ? secondary.split(',') : []) as MuscleId[]);
    v.setMirror(mirror);
    v.reverse = reverse;
    v.span = from === undefined || to === undefined ? null : [from, to];
    const own = rt.current?.getMotion(motion).speed ?? 0.5;
    v.setRate(pace === 'real' ? 1 : pace === 'slower' ? own / 2 : pace === 'fit' ? Math.min(1, Math.max(own, v.loopSecs / LOOP)) : own);
    if (paused) v.pause();
    else v.play();
  }, [state, motion, primary, secondary, mirror, from, to, reverse, pace, paused]);

  // drag anywhere on the picture to look at the figure from another side
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || drag.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    viewer.current?.orbit((d.x - e.clientX) * 0.45, (e.clientY - d.y) * 0.25);
    d.x = e.clientX;
    d.y = e.clientY;
  };
  const up = (e: PointerEvent) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  return (
    <div className="stage__fig" ref={wrap} data-state={state} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <canvas ref={canvas} role="img" aria-label={`3D animation: ${label}`} />
      {state === 'loading' && <span className="clip__loading" aria-hidden="true" />}
      {state === 'failed' && <p className="stage__nogl">The 3D figure needs WebGL, which this {isApp ? 'device' : 'browser'} has turned off.</p>}
    </div>
  );
}
