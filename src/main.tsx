import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Link, RouterProvider, useRouteError } from 'react-router-dom';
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
        Something went wrong while showing it. Your progress is stored in this browser and is not affected. Reload the page, or
        go back to the start.
      </p>
      {import.meta.env.DEV && detail && <p className="mono" style={{ color: 'var(--warn)', fontSize: 13 }}>{detail}</p>}
      <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn--solid" onClick={() => window.location.reload()}>
          Reload the page
        </button>
        <a className="btn btn--ghost" href="/">
          Go to the start
        </a>
      </p>
    </div>
  );
}

const router = createBrowserRouter([
  {
    element: <Shell />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/cali', element: <PathPage path="cali" /> },
      { path: '/cali/:skillId', element: <PathPage path="cali" /> },
      { path: '/gym', element: <PathPage path="gym" /> },
      { path: '/gym/:skillId', element: <PathPage path="gym" /> },
      { path: '/train', element: <Workouts /> },
      { path: '/warmup', element: <Warmup /> },
      { path: '/stretch', element: <Stretch /> },
      { path: '/test', element: <LevelTest /> },
      { path: '/profile', element: <Profile /> },
      { path: '/sources', element: <Sources /> },
      { path: '/legal', element: <Legal /> },
      // motion lab for checking animations, left out of production builds
      ...(import.meta.env.DEV ? [{ path: '/lab', lazy: async () => ({ Component: (await import('./pages/Lab')).default }) }] : []),
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CloudProvider>
      <RouterProvider router={router} />
    </CloudProvider>
  </StrictMode>,
);
