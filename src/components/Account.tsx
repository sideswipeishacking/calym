import { useEffect, useState, type FormEvent } from 'react';
import { useConvexAuth, useConvexConnectionState, useMutation } from 'convex/react';
import { useAuthActions } from '@convex-dev/auth/react';
import { useSignInWithUsernamePassword, useSignUpWithUsernamePassword } from '@convex-dev/auth/methods/username-password/react';
import { authApi, forgetSync, profileApi, useCloudStatus } from '../lib/cloud';
import { useProgress } from '../store/progress';
import { useWorkouts } from '../store/workouts';
import { HERE } from '../lib/native';
import './Account.css';

type Err = { error: string; minimumLength?: number; maximumLength?: number; retryAfterMs?: number };

function wait(ms?: number) {
  const s = Math.max(1, Math.ceil((ms ?? 30000) / 1000));
  return s > 90 ? `${Math.ceil(s / 60)} minutes` : `${s} seconds`;
}

/** user-facing text for every error Convex Auth can return */
function message(e: Err, signingIn = false): string {
  switch (e.error) {
    case 'USERNAME_TAKEN':
      return 'That username is taken. Pick another one.';
    case 'USERNAME_TOO_SHORT':
      return 'Enter a username.';
    case 'USERNAME_TOO_LONG':
      return `Usernames can be at most ${e.maximumLength} characters.`;
    case 'USERNAME_HAS_SURROUNDING_WHITESPACE':
      return 'Remove the spaces at the start or end of the username.';
    case 'USERNAME_HAS_INVALID_CHARACTERS':
      return 'The username has a character that cannot be used. Try plain letters and numbers.';
    case 'USER_NOT_FOUND':
    case 'INVALID_CREDENTIALS':
      return signingIn ? 'That username and password do not match an account.' : 'The current password is wrong.';
    case 'RATE_LIMITED':
      return `Too many tries. Wait ${wait(e.retryAfterMs)} and try again.`;
    case 'PASSWORD_TOO_SHORT':
      return signingIn ? 'That username and password do not match an account.' : `Use at least ${e.minimumLength} characters for the password.`;
    case 'PASSWORD_TOO_LONG':
      return `Passwords can be at most ${e.maximumLength} characters.`;
    case 'PASSWORD_HAS_SURROUNDING_WHITESPACE':
      return 'Remove the spaces at the start or end of the password.';
    case 'PASSWORD_TOO_COMMON':
      return 'That password is one of the most common ones. Choose a different one.';
    case 'NOT_LOGGED_IN':
      return 'You were signed out. Sign in again.';
    default:
      return 'Calym could not reach the server. Check your connection and try again.';
  }
}

/** true once the account service has been out of reach for a few seconds; requests wait and go out once it is back */
function useOffline() {
  const { isWebSocketConnected: connected } = useConvexConnectionState();
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (connected) return;
    const t = setTimeout(() => setLate(true), 4000);
    return () => {
      clearTimeout(t);
      setLate(false);
    };
  }, [connected]);
  return !connected && late;
}

function SignedOut({ offline }: { offline: boolean }) {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { signIn, pending: pIn } = useSignInWithUsernamePassword(authApi);
  const { signUp, pending: pUp } = useSignUpWithUsernamePassword(authApi);
  const pending = pIn || pUp;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const r = mode === 'in' ? await signIn({ username, password }) : await signUp({ username, password });
    if (r.status !== 'complete') {
      if (r.userError.error === 'OTHER_ERROR') console.error(r.userError);
      setError(message(r.userError as Err, mode === 'in'));
    }
  };

  return (
    <div className="acct__box hud">
      <div className="acct__tabs" role="group" aria-label="Account">
        {(
          [
            ['in', 'Sign in'],
            ['up', 'Create account'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={mode === id ? 'is-on' : ''}
            aria-pressed={mode === id}
            onClick={() => {
              setMode(id);
              setError(null);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <form className="acct__form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="acct-user">Username</label>
          <input
            id="acct-user"
            name="username"
            className="input"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={100}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="acct-pass">Password</label>
          <input
            id="acct-pass"
            name="password"
            type="password"
            className="input"
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
            required
            minLength={mode === 'up' ? 10 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby={mode === 'up' ? 'acct-pass-hint' : undefined}
          />
          {mode === 'up' && (
            <p id="acct-pass-hint" className="acct__hint">
              At least 10 characters. Accounts have no email, so a forgotten password cannot be reset: keep it in a password manager.
            </p>
          )}
        </div>
        {error && (
          <p className="acct__error" role="alert">
            {error}
          </p>
        )}
        {pending && offline && (
          <p className="acct__error" role="status">
            No connection. This continues on its own once you are online.
          </p>
        )}
        <div className="acct__row">
          <button type="submit" className="btn btn--solid" disabled={pending}>
            {pending ? (mode === 'in' ? 'Signing in…' : 'Creating account…') : mode === 'in' ? 'Sign in' : 'Create account'}
          </button>
          <span className="acct__hint">The progress on this device is added to the account.</span>
        </div>
      </form>
    </div>
  );
}

function SignedIn({ offline }: { offline: boolean }) {
  const user = useCloudStatus((s) => s.user);
  const status = useCloudStatus((s) => s.status);
  const { signOut } = useAuthActions();
  const changePassword = useMutation(authApi.changePassword);
  const deleteAccount = useMutation(profileApi.deleteAccount);
  const [mode, setMode] = useState<'none' | 'out' | 'pass' | 'delete'>('none');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const open = (m: typeof mode) => {
    setMode(mode === m ? 'none' : m);
    setError(null);
    setNote(null);
    setCurrent('');
    setNext('');
  };

  const out = async (clear: boolean) => {
    setBusy(true);
    try {
      await signOut();
    } finally {
      setBusy(false);
    }
    if (clear) {
      useProgress.getState().reset();
      useWorkouts.getState().replace({ saved: [], log: [] });
      forgetSync();
    }
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const r = await changePassword({ currentPassword: current, newPassword: next });
      if (r.success) {
        setMode('none');
        setNote('Password changed.');
      } else setError(message(r.userError as Err));
    } catch {
      setError(message({ error: 'OTHER_ERROR' }));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const r = await deleteAccount({ password: current });
      if (r.ok) {
        forgetSync();
        await signOut().catch(() => {});
        return;
      }
      setError(r.error === 'RATE_LIMITED' ? message({ error: 'RATE_LIMITED', retryAfterMs: r.retryAfterMs }) : 'That password is wrong.');
    } catch {
      setError(message({ error: 'OTHER_ERROR' }));
    } finally {
      setBusy(false);
    }
  };

  const line = offline
    ? `No connection. Your changes are saved ${HERE} and go to your account once you are online.`
    : status === 'saving'
      ? 'Saving to your account…'
      : status === 'error'
        ? 'Could not save just now. Your changes stay on this device and are sent with the next change.'
        : 'Progress and workouts are saved to your account and follow you to every device you sign in on.';

  return (
    <div className="acct__box hud">
      <div className="acct__who">
        <span className={`acct__dot is-${offline ? 'error' : status}`} aria-hidden="true" />
        <div>
          <p className="acct__name">
            Signed in as <strong>{user}</strong>
          </p>
          <p className="acct__hint" role="status">
            {line}
          </p>
        </div>
      </div>
      <div className="acct__row">
        <button type="button" className="btn btn--ghost" aria-expanded={mode === 'out'} onClick={() => open('out')}>
          Sign out
        </button>
        <button type="button" className="btn btn--ghost" aria-expanded={mode === 'pass'} onClick={() => open('pass')}>
          Change password
        </button>
        <button type="button" className="btn btn--ghost profile__danger" aria-expanded={mode === 'delete'} onClick={() => open('delete')}>
          Delete account
        </button>
      </div>

      {mode === 'out' && (
        <div className="acct__panel">
          <p>Keep a copy of your progress on this device, or remove it (for a shared computer)? Your account keeps everything either way.</p>
          <div className="acct__row">
            <button type="button" className="btn btn--solid" disabled={busy} onClick={() => void out(false)}>
              Sign out and keep it here
            </button>
            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void out(true)}>
              Sign out and clear this device
            </button>
          </div>
        </div>
      )}

      {mode === 'pass' && (
        <form className="acct__panel acct__form" onSubmit={savePassword}>
          <input type="text" name="username" autoComplete="username" value={user ?? ''} readOnly hidden />
          <div className="field">
            <label htmlFor="acct-cur">Current password</label>
            <input id="acct-cur" type="password" className="input" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="acct-new">New password</label>
            <input id="acct-new" type="password" className="input" autoComplete="new-password" required minLength={10} value={next} onChange={(e) => setNext(e.target.value)} />
          </div>
          {error && (
            <p className="acct__error" role="alert">
              {error}
            </p>
          )}
          <div className="acct__row">
            <button type="submit" className="btn btn--solid" disabled={busy}>
              Change password
            </button>
          </div>
        </form>
      )}

      {mode === 'delete' && (
        <form className="acct__panel acct__form" onSubmit={remove}>
          <p className="acct__warn">
            This deletes your account and everything saved in it, for good. The copy on this device stays until you erase it below.
          </p>
          <input type="text" name="username" autoComplete="username" value={user ?? ''} readOnly hidden />
          <div className="field">
            <label htmlFor="acct-del">Password</label>
            <input id="acct-del" type="password" className="input" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
          </div>
          {error && (
            <p className="acct__error" role="alert">
              {error}
            </p>
          )}
          <div className="acct__row">
            <button type="submit" className="btn btn--solid profile__danger-solid" disabled={busy}>
              Delete my account
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => open('delete')}>
              Keep it
            </button>
          </div>
        </form>
      )}

      {note && (
        <p className="profile__msg" role="status">
          {note}
        </p>
      )}
    </div>
  );
}

/** the account panel on the profile page; only rendered when the site is built with a Convex URL */
export function Account() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const user = useCloudStatus((s) => s.user);
  const offline = useOffline();
  return (
    <section className="acct" aria-labelledby="acct-title">
      <h2 id="acct-title">Account</h2>
      {isLoading || (isAuthenticated && !user) ? (
        <p className="acct__hint">
          {offline ? `No connection. Your progress is saved ${HERE} and joins your account once you are online.` : 'Checking your sign-in…'}
        </p>
      ) : isAuthenticated ? (
        <SignedIn offline={offline} />
      ) : (
        <>
          <p className="acct__intro">
            Sign in to keep your progress and workouts on every device. Without an account, everything stays only {HERE}.
          </p>
          <SignedOut offline={offline} />
        </>
      )}
    </section>
  );
}
