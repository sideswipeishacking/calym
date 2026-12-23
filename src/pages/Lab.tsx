/**
 * Dev-only motion lab (/lab, not in production builds).
 *   /lab?m=backflip            one motion, playing
 *   /lab?m=backflip&sheet=8    contact sheet: 8 frames across the motion
 *   /lab?m=backflip&t=1.2      frozen at natural time 1.2 s
 * window.__lab exposes the viewer and diagnostics for scripted checks.
 */
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { loadRuntime } from '../components/Mannequin';
import type { Viewer, Diagnostics } from '../anim/viewer';

type Runtime = Awaited<ReturnType<typeof loadRuntime>>;

export default function Lab() {
  const [params, setParams] = useSearchParams();
  const id = params.get('m') ?? 'stand';
  const sheet = Number(params.get('sheet') ?? 0);
  const frozen = params.get('t');
  const view = params.get('view');
  const [rt, setRt] = useState<Runtime | null>(null);
  const [diag, setDiag] = useState<Diagnostics | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);

  useEffect(() => {
    loadRuntime().then(setRt);
  }, []);

  useEffect(() => {
    if (!rt || !canvas.current) return;
    const v = new rt.Viewer(canvas.current, { accent: '#26e3ff', drift: !frozen && !sheet });
    viewer.current = v;
    const m = rt.getMotion(id);
    const motion = view ? { ...m, view: (isNaN(Number(view)) ? view : Number(view)) as typeof m.view } : m;
    v.resize(canvas.current.clientWidth, canvas.current.clientHeight);
    v.load(motion);
    v.setMuscles(['pecs', 'triceps', 'front-delts'], ['abs', 'serratus']);
    const d = v.diagnostics();
    setDiag(d);
    (window as unknown as { __lab: unknown }).__lab = { viewer: v, diagnostics: d, motion };
    if (sheet > 0 && sheetRef.current) {
      sheetRef.current.replaceChildren();
      v.pause();
      for (let i = 0; i < sheet; i++) {
        const t = (i / (sheet - 1)) * v.duration;
        v.renderAt(t);
        const img = document.createElement('canvas');
        img.width = canvas.current.width;
        img.height = canvas.current.height;
        img.getContext('2d')!.drawImage(canvas.current, 0, 0);
        const cell = document.createElement('figure');
        const cap = document.createElement('figcaption');
        cap.textContent = `${t.toFixed(2)} s`;
        cell.append(img, cap);
        sheetRef.current.append(cell);
      }
    } else if (frozen) {
      v.pause();
      v.renderAt(Number(frozen));
    } else v.play();
    return () => {
      v.dispose();
      viewer.current = null;
    };
  }, [rt, id, sheet, frozen, view]);

  return (
    <main className="lab" style={{ padding: 16, display: 'grid', gridTemplateColumns: '200px 1fr', gap: 16, minHeight: '100vh' }}>
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, fontFamily: 'var(--font-mono)', fontSize: 12, overflow: 'auto', maxHeight: 'calc(100vh - 32px)' }}>
        {rt?.MOTION_IDS.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setParams(sheet ? { m, sheet: String(sheet) } : { m })}
            style={{ textAlign: 'left', background: m === id ? 'var(--space-3)' : 'none', color: 'var(--ink-2)', border: 0, padding: '2px 6px' }}
          >
            {m}
          </button>
        ))}
      </nav>
      <section style={{ minWidth: 0 }}>
        <canvas ref={canvas} style={{ width: sheet ? 300 : 720, height: sheet ? 250 : 540, display: 'block', ...(sheet ? { position: 'absolute' as const, left: -9999 } : {}), background: 'var(--space-1)' }} />
        <div ref={sheetRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8, marginTop: 8 }} />
        <pre id="lab-diag" style={{ fontSize: 12, color: 'var(--ink-3)', whiteSpace: 'pre-wrap' }}>
          {diag && JSON.stringify(diag)}
        </pre>
      </section>
      <style>{`.lab figure{margin:0}.lab figure canvas{width:100%;height:auto;background:var(--space-1)}.lab figcaption{font:12px var(--font-mono);color:var(--ink-3)}`}</style>
    </main>
  );
}
