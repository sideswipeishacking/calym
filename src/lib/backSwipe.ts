/**
 * The iPhone and iPad app has no back button: a swipe from the left edge goes back, with an arrow that follows
 * the finger. It only listens, so taps, scrolling and the map keep working right up to the edge.
 */
const EDGE = 20;
const FAR = 72;

export function startBackSwipe(canGoBack: () => boolean, back: () => void) {
  const arrow = document.createElement('div');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.style.cssText =
    'position:fixed;left:0;top:50%;z-index:999;width:40px;height:40px;margin-top:-20px;border-radius:50%;display:grid;place-items:center;' +
    'pointer-events:none;opacity:0;transform:translateX(-44px);color:var(--cali);background:var(--glass-strong);border:1px solid var(--line-2)';
  arrow.innerHTML =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  document.body.append(arrow);

  let start: { id: number; x: number; y: number; at: number } | null = null;
  let swiping = false;
  let dx = 0;

  const show = (d: number) => {
    const t = Math.max(0, Math.min(d / FAR, 1));
    arrow.style.transition = swiping ? 'none' : 'transform 160ms ease-out, opacity 160ms ease-out';
    arrow.style.opacity = String(t);
    arrow.style.transform = `translateX(${-44 + 54 * t}px)`;
  };
  const stop = () => {
    start = null;
    swiping = false;
    show(0);
  };

  const opts = { passive: true, capture: true };
  window.addEventListener(
    'touchstart',
    (e) => {
      if (start) return stop(); // a second finger
      const t = e.changedTouches[0];
      if (e.touches.length !== 1 || t.clientX > EDGE || !canGoBack()) return;
      start = { id: t.identifier, x: t.clientX, y: t.clientY, at: e.timeStamp };
      dx = 0;
    },
    opts,
  );
  window.addEventListener(
    'touchmove',
    (e) => {
      const t = start && [...e.changedTouches].find((c) => c.identifier === start?.id);
      if (!start || !t) return;
      dx = t.clientX - start.x;
      const dy = Math.abs(t.clientY - start.y);
      if (!swiping) {
        if (Math.max(Math.abs(dx), dy) < 8) return;
        if (dx < dy * 1.5) {
          start = null;
          return;
        }
        swiping = true;
        // a full-screen view lies above everything else in the page, so the arrow goes inside it
        (document.querySelector('dialog[open]') ?? document.body).append(arrow);
      }
      show(dx);
    },
    opts,
  );
  window.addEventListener(
    'touchend',
    (e) => {
      if (!start || !swiping) return void (start = null);
      const speed = dx / Math.max(1, e.timeStamp - start.at);
      const go = dx > FAR || (dx > 30 && speed > 0.4);
      stop();
      if (go) back();
    },
    opts,
  );
  window.addEventListener('touchcancel', stop, opts);
  // the map must not move along with the swipe
  window.addEventListener('pointermove', (e) => swiping && e.stopPropagation(), true);
}
