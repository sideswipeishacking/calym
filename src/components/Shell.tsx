import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { useEffect, type ReactNode } from 'react';
import { isApp } from '../lib/native';
import { scrollFor } from '../lib/appNav';
import './Shell.css';

/** the training section covers the workout builder, the warm-up and the stretching guide */
const TRAIN = ['/train', '/warmup', '/stretch'];

const NAV: { to: string; label: string; short: string; icon: ReactNode }[] = [
  {
    to: '/cali',
    label: 'Calisthenics',
    short: 'Cali',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="4.5" r="2" />
        <path d="M12 7v7m0 0-4 6m4-6 4 6M5 9.5h14" />
      </svg>
    ),
  },
  {
    to: '/gym',
    label: 'Gymnastics',
    short: 'Gym',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="16.5" cy="5.5" r="2" />
        <path d="M5 19c2-6 6-10 12-10M9 13l-3-3m7 9 2-6" />
      </svg>
    ),
  },
  {
    to: '/train',
    label: 'Train',
    short: 'Train',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="13" r="7.5" />
        <path d="M12 9v4l2.5 2.5M10 2.5h4" />
      </svg>
    ),
  },
  {
    to: '/test',
    label: 'Level test',
    short: 'Test',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 20V10m5.3 10V4m5.4 16v-7M20 20V7" />
      </svg>
    ),
  },
  {
    to: '/profile',
    label: 'Profile',
    short: 'Profile',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="8" r="3.5" />
        <path d="M4.5 20c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5" />
      </svg>
    ),
  },
];

export function Wordmark({ size = 'md' }: { size?: 'md' | 'xl' }) {
  return (
    <span className={`wordmark wordmark--${size}`}>
      <svg className="wordmark__mark" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="12.5" className="wordmark__orbit" />
        <circle cx="16" cy="16" r="4" className="wordmark__core" />
        <circle cx="25.2" cy="7.6" r="2.6" className="wordmark__sat" />
      </svg>
      <span className="wordmark__text">Calym</span>
    </span>
  );
}

export function Shell() {
  const { pathname } = useLocation();
  const section = pathname.split('/')[1] ?? '';
  const path = pathname.startsWith('/gym') ? 'gym' : 'cali';

  useEffect(() => {
    document.documentElement.dataset.path = path;
  }, [path]);

  // new page → top (but keep scroll when only the skill drawer or a full-screen view changes)
  useEffect(() => {
    window.scrollTo({ top: isApp ? scrollFor(pathname) : 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  // the app has its own tab bar, and keeps the credits and legal links on the profile page
  if (isApp) {
    return (
      <div className="shell" data-path={path}>
        <header className="topbar">
          <Link to="/" className="topbar__home" aria-label="Calym home">
            <Wordmark />
          </Link>
        </header>
        <main id="main" className="shell__main">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="shell" data-path={path}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <Link to="/" className="topbar__home" aria-label="Calym home">
          <Wordmark />
        </Link>
        <nav className="topnav" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `topnav__link${isActive || (n.to === '/train' && TRAIN.includes(`/${section}`)) ? ' active' : ''}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main id="main" className="shell__main">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer__inner">
          <Wordmark />
          <p className="footer__note">
            A free skill-tree course built from the tutorials of gravitydefiancex, FocusedLucas and yellowdude. Progress is
            stored only in this browser.
          </p>
          <nav className="footer__links" aria-label="Site">
            <Link to="/sources">Sources & credits</Link>
            <Link to="/legal">Legal & privacy</Link>
          </nav>
        </div>
      </footer>

      <nav className="tabbar" aria-label="Main">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) => `tabbar__link${isActive || (n.to === '/train' && TRAIN.includes(`/${section}`)) ? ' active' : ''}`}
            data-p={n.to === '/gym' ? 'gym' : n.to === '/cali' ? 'cali' : undefined}
          >
            {n.icon}
            <span>{n.short}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
