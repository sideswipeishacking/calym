import { useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toApp } from './native';

/**
 * Full-screen views (the routine player, a skill's motions). While one is open the page underneath rests: the map
 * and the small 3D figures stop drawing, and the phone and tablet app puts its own bars away.
 */
let open = 0;
const waiting = new Set<() => void>();

export const fullOpen = () => open > 0;

export function onFull(f: () => void) {
  waiting.add(f);
  return () => void waiting.delete(f);
}

function set(n: number) {
  const was = fullOpen();
  open = n;
  if (was === fullOpen()) return;
  document.documentElement.toggleAttribute('data-full', fullOpen());
  toApp({ type: 'full', on: fullOpen() });
  waiting.forEach((f) => f());
}

/** covers the page until the returned function is called */
export function coverPage() {
  set(open + 1);
  return () => set(open - 1);
}

export const useFullOpen = () => useSyncExternalStore(onFull, fullOpen);

/**
 * A full-screen view has its own address below the page (/warmup/go, /cali/pullup/watch), so the back button
 * closes it and the page underneath stays as it was.
 */
export function useFullView(segment: 'go' | 'watch') {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const isOpen = pathname.endsWith(`/${segment}`);
  const page = isOpen ? pathname.slice(0, -segment.length - 1) : pathname;
  /** opened with a press on the page, so sound and motion may start right away */
  const pressed = isOpen && (state as { pressed?: boolean } | null)?.pressed === true;
  // after a reload the address still says it was pressed, but this page has not been touched yet
  const touched = navigator.userActivation?.hasBeenActive !== false;
  return {
    isOpen,
    pressed: pressed && touched,
    page,
    open: () => void navigate(`${page}/${segment}`, { state: { pressed: true } }),
    close: () => void (pressed ? navigate(-1) : navigate(page, { replace: true })),
  };
}
