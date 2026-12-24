import type { createMemoryRouter } from 'react-router-dom';
import { startBackSwipe } from './backSwipe';
import { boot, settle, toApp, topOverlay } from './native';
import type { AppLayout, AppTab, FromApp } from './nativeMessages';

/**
 * Navigation inside the phone and tablet app: the native tab bar, the back button and the back swipe drive
 * the router here. Going back retraces the pages you came through, each tab remembers where you left it,
 * and pages come back at the scroll position you left them at.
 */
const TABS: readonly string[] = ['cali', 'gym', 'train', 'test', 'profile'] satisfies AppTab[];

function tabOf(path: string): AppTab | null {
  const s = path.split('/')[1];
  if (s === 'warmup' || s === 'stretch') return 'train';
  return TABS.includes(s) ? (s as AppTab) : null;
}

let pending = { path: '', y: 0 };
/** scroll position a page should open at: 0 unless you are coming back to it */
export function scrollFor(path: string) {
  const y = pending.path === path ? pending.y : 0;
  pending = { path: '', y: 0 };
  return y;
}

export function applyLayout({ top, rail, bottom = 0 }: AppLayout) {
  const el = document.documentElement;
  el.style.setProperty('--safe-top', `${top}px`);
  el.style.setProperty('--safe-bottom', `${bottom}px`);
  el.toggleAttribute('data-rail', rail);
}

export function startAppNav(router: ReturnType<typeof createMemoryRouter>) {
  let path = router.state.location.pathname;
  let trail = path === '/' ? ['/'] : ['/', path];
  const lastOf: Partial<Record<AppTab, string>> = {};
  const scrollOf = new Map<string, number>();

  const arrived = () => {
    const tab = tabOf(path);
    if (tab) lastOf[tab] = path;
    toApp({ type: 'route', path, tab });
  };

  router.subscribe(({ location }) => {
    if (location.pathname === path) return;
    scrollOf.set(path, window.scrollY);
    path = location.pathname;
    if (trail.at(-1) !== path) {
      // closing a skill leaves its pages behind instead of stacking the tree on top of them
      while (trail.at(-1)?.startsWith(`${path}/`) && path !== '/') trail.pop();
      if (trail.at(-2) === path) trail.pop();
      else if (trail.at(-1) !== path) trail = [...trail, path].slice(-40);
    }
    arrived();
  });

  const go = (to: string) => {
    pending = { path: to, y: scrollOf.get(to) ?? 0 };
    void router.navigate(to);
  };

  const back = () => {
    const close = topOverlay();
    if (close) return close();
    if (trail.length > 1) trail.pop();
    else if (path !== '/') trail = ['/'];
    else return toApp({ type: 'exit' });
    go(trail.at(-1)!);
  };

  const openTab = (tab: AppTab) => {
    topOverlay()?.();
    const root = `/${tab}`;
    if (tabOf(path) === tab) {
      if (path === root) window.scrollTo({ top: 0, behavior: 'smooth' });
      else go(root);
      return;
    }
    const to = lastOf[tab] ?? root;
    trail = to === root ? ['/', root] : ['/', root, to];
    go(to);
  };

  window.calymReceive = (m: FromApp) => {
    if (m.type === 'layout') applyLayout(m.layout);
    else if (m.type === 'tab') openTab(m.tab);
    else if (m.type === 'back') back();
    else if (m.type === 'home') {
      topOverlay()?.();
      trail = ['/'];
      if (path === '/') window.scrollTo({ top: 0, behavior: 'smooth' });
      else go('/');
    } else settle(m);
  };

  if (boot()?.os === 'ios') startBackSwipe(() => path !== '/' || topOverlay() !== undefined, back);

  // videos, creator pages and the contact address open in their own apps, never inside this page
  document.addEventListener(
    'click',
    (e) => {
      const a = (e.target as Element | null)?.closest?.('a[href]');
      const href = a?.getAttribute('href') ?? '';
      if (!/^(https?:|mailto:)/i.test(href)) return;
      e.preventDefault();
      toApp({ type: 'open', url: href });
    },
    true,
  );

  arrived();
}

/** called before the first render: marks the page as running in the app and clears the status bar */
export function prepareApp() {
  const b = boot();
  document.documentElement.dataset.app = b?.os ?? 'android';
  applyLayout(b?.layout ?? { top: 0, rail: false });
  return b?.start || '/';
}
