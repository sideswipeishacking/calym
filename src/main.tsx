import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, createMemoryRouter, Link, RouterProvider, useRouteError, type RouteObject } from 'react-router-dom';
import './styles/base.css';
import { Shell, Wordmark } from './components/Shell';
import { Home } from './pages/Home';
import { PathPage } from './pages/PathPage';
import { Warmup } from './pages/Warmup';
import { Stretch } from './pages/Stretch';
import { Workouts } from './pages/Workouts';
import { LevelTest } from './pages/LevelTest';
import { Profile } from './pages/Profile';
import { Sources } from './pages/Sources';
import { Legal } from './pages/Legal';
import { CloudProvider } from './lib/cloud';
import { prepareApp, startAppNav } from './lib/appNav';
import { HERE, isApp, toApp } from './lib/native';

function NotFound() {
  return (
    <div className="page">
      <h1>Off the map</h1>
      <p style={{ marginTop: 16, color: 'var(--ink-2)' }}>This page doesn't exist. Head back to the skill trees.</p>
      <p style={{ marginTop: 24 }}>
        <Link className="btn btn--solid" to="/">
          Go to the start
        </Link>
      </p>
    </div>
  );
}

/** shown instead of the page if something throws; progress in local storage is untouched */
function ErrorPage() {
  const err = useRouteError();
  const detail = err instanceof Error ? err.message : '';
  return (
    <div className="page" style={{ display: 'grid', gap: 20, justifyItems: 'start', paddingTop: 64 }}>
      <Link to="/" aria-label="Calym home">
        <Wordmark />
      </Link>
      <h1>This page failed to load</h1>
      <p style={{ color: 'var(--ink-2)', maxWidth: '56ch' }}>
        Something went wrong while showing it. Your progress is stored {HERE} and is not affected. {isApp ? 'Reload the app' : 'Reload the page'}, or go
        back to the start.
      </p>
      {import.meta.env.DEV && detail && <p className="mono" style={{ color: 'var(--warn)', fontSize: 13 }}>{detail}</p>}
      <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn--solid" onClick={() => (isApp ? toApp({ type: 'reload' }) : window.location.reload())}>
          {isApp ? 'Reload the app' : 'Reload the page'}
        </button>
        {isApp ? (
          <Link className="btn btn--ghost" to="/">
            Go to the start
          </Link>
        ) : (
          <a className="btn btn--ghost" href="/">
            Go to the start
          </a>
        )}
      </p>
    </div>
  );
}

const routes: RouteObject[] = [
  {
    element: <Shell />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/cali', element: <PathPage path="cali" /> },
      { path: '/cali/:skillId', element: <PathPage path="cali" /> },
      { path: '/cali/:skillId/watch', element: <PathPage path="cali" /> },
      { path: '/gym', element: <PathPage path="gym" /> },
      { path: '/gym/:skillId', element: <PathPage path="gym" /> },
      { path: '/gym/:skillId/watch', element: <PathPage path="gym" /> },
      // the player fills the screen on an address of its own, over the same page
      { path: '/train', element: <Workouts /> },
      { path: '/train/go', element: <Workouts /> },
      { path: '/warmup', element: <Warmup /> },
      { path: '/warmup/go', element: <Warmup /> },
      { path: '/stretch', element: <Stretch /> },
      { path: '/stretch/go', element: <Stretch /> },
      { path: '/test', element: <LevelTest /> },
      { path: '/profile', element: <Profile /> },
      { path: '/sources', element: <Sources /> },
      { path: '/legal', element: <Legal /> },
      // motion lab for checking animations, left out of production builds
      ...(import.meta.env.DEV ? [{ path: '/lab', lazy: async () => ({ Component: (await import('./pages/Lab')).default }) }] : []),
      { path: '*', element: <NotFound /> },
    ],
  },
];

// the app has no address bar: it keeps the route in memory and its native bars drive it
const router = isApp ? createMemoryRouter(routes, { initialEntries: [prepareApp()] }) : createBrowserRouter(routes);
if (isApp) startAppNav(router);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CloudProvider>
      <RouterProvider router={router} />
    </CloudProvider>
  </StrictMode>,
);

// the app lifts its splash screen once the first page is drawn in its own fonts
if (isApp) {
  const drawn = () => requestAnimationFrame(() => requestAnimationFrame(() => toApp({ type: 'ready' })));
  void Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]).then(drawn);
}
