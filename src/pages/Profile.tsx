import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PATHS, TIERS } from '../data/paths';
import { SKILLS, skillById } from '../data/skills';
import type { PathId } from '../data/types';
import { levelFromXp, pathXp, rankFor, skillState } from '../lib/progression';
import { exportProgress, useProgress } from '../store/progress';
import { cloudEnabled, useCloudStatus } from '../lib/cloud';
import { Account } from '../components/Account';
import { isApp, pickFile, shareFile } from '../lib/native';
import './Profile.css';

function streak(dates: string[]) {
  const days = new Set(dates.map((d) => new Date(d).toDateString()));
  let n = 0;
  const day = new Date();
  if (!days.has(day.toDateString())) day.setDate(day.getDate() - 1);
  while (days.has(day.toDateString())) {
    n++;
    day.setDate(day.getDate() - 1);
  }
  return n;
}

export function Profile() {
  const s = useProgress();
  const progress = useMemo(() => ({ passed: s.passed, credited: s.credited }), [s.passed, s.credited]);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const account = useCloudStatus((c) => c.user);

  useEffect(() => {
    document.title = 'Profile · Calym';
  }, []);

  const trainDays = [...s.attempts.map((a) => a.at), ...s.warmups];
  const days = streak(trainDays);

  const card = (path: PathId) => {
    const xp = pathXp(path, progress);
    const l = levelFromXp(xp);
    const skills = SKILLS.filter((k) => k.path === path);
    const mastered = skills.filter((k) => skillState(k, progress) === 'mastered');
    const active = skills.filter((k) => skillState(k, progress) === 'active');
    return (
      <section key={path} className="pcard hud" data-path={path} aria-labelledby={`p-${path}`}>
        <div className="pcard__top">
          <div>
            <h2 id={`p-${path}`} className="pcard__path">
              {PATHS[path].name}
            </h2>
            <p className="pcard__rank">{rankFor(path, l.level)}</p>
          </div>
          <div className="pcard__lvl">
            <span className="num">{l.level}</span>
            <span>Level</span>
          </div>
        </div>
        <div className="pcard__xp">
          <span style={{ width: `${(l.into / l.need) * 100}%` }} />
        </div>
        <p className="pcard__line mono">
          {xp} XP · {mastered.length}/{skills.length} mastered · {l.need - l.into} XP to level {l.level + 1}
        </p>
        <div className="pcard__lists">
          <div>
            <h3>In progress</h3>
            {active.length ? (
              <ul>
                {active.map((k) => (
                  <li key={k.id}>
                    <Link to={`/${path}/${k.id}`}>{k.name}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pcard__empty">Nothing started. Pick an amber star.</p>
            )}
          </div>
          <div>
            <h3>Mastered</h3>
            {mastered.length ? (
              <ul>
                {mastered
                  .sort((a, b) => b.tier - a.tier)
                  .map((k) => (
                    <li key={k.id}>
                      <Link to={`/${path}/${k.id}`}>{k.name}</Link> <span className="mono">{TIERS[k.tier]}</span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="pcard__empty">None yet.</p>
            )}
          </div>
        </div>
        <Link className="btn btn--ghost" to={`/${path}`}>
          Open the tree
        </Link>
      </section>
    );
  };

  const download = async () => {
    const name = `calym-progress-${new Date().toISOString().slice(0, 10)}.json`;
    if (isApp) {
      const ok = await shareFile(name, exportProgress());
      setMsg(ok ? null : 'The progress file could not be shared. Nothing was changed.');
      return;
    }
    const blob = new Blob([exportProgress()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Progress file saved. Open it on another device with "Load a progress file".');
  };

  const load = (text: string) => {
    const ok = s.importData(text);
    setMsg(ok ? 'Progress loaded from the file.' : 'That file is not a Calym progress file. Nothing was changed.');
  };

  const openFile = async () => {
    if (!isApp) return file.current?.click();
    const text = await pickFile();
    if (text !== null) load(text);
  };

  const recent = [...s.attempts].reverse().slice(0, 12);

  return (
    <div className="profile page">
      <header className="profile__head">
        <h1>Your profile</h1>
        <dl className="profile__stats">
          <div>
            <dt>Training streak</dt>
            <dd className="num">
              {days} <small>day{days === 1 ? '' : 's'}</small>
            </dd>
          </div>
          <div>
            <dt>Attempts logged</dt>
            <dd className="num">{s.attempts.length}</dd>
          </div>
          <div>
            <dt>Warm-ups</dt>
            <dd className="num">{s.warmups.length}</dd>
          </div>
          <div>
            <dt>Level test</dt>
            <dd className="profile__test">
              {s.test ? (
                <>
                  Cali {s.test.levels.cali} · Gym {s.test.levels.gym}
                  <Link to="/test">Retake</Link>
                </>
              ) : (
                <Link to="/test">Take it</Link>
              )}
            </dd>
          </div>
        </dl>
      </header>

      <div className="profile__cards">{(['cali', 'gym'] as const).map(card)}</div>

      {recent.length > 0 && (
        <section className="profile__log" aria-labelledby="log-title">
          <h2 id="log-title">Recent attempts</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Skill</th>
                <th scope="col">Step</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((a, i) => {
                const k = skillById(a.skillId);
                const st = k?.steps.find((x) => x.id === a.stepId);
                return (
                  <tr key={i} className={a.passed ? 'is-ok' : ''}>
                    <td className="mono">{new Date(a.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</td>
                    <td>{k ? <Link to={`/${k.path}/${k.id}`}>{k.name}</Link> : a.skillId}</td>
                    <td>{st?.name ?? ''}</td>
                    <td className="mono">
                      {a.value}
                      {st?.benchmark.kind === 'hold' ? 's' : ''} × {a.sets} {a.passed ? '· passed' : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {cloudEnabled && <Account />}

      <section className="profile__data" aria-labelledby="data-title">
        <h2 id="data-title">{cloudEnabled ? 'This device' : 'Your data'}</h2>
        <p>
          {cloudEnabled
            ? `${isApp ? 'The app' : 'This browser'} keeps its own copy of your progress, so ${isApp ? 'it' : 'the site'} works offline and without an account. Save it to a file to back it up or move it without signing in.`
            : `Calym has no accounts. Your progress lives only in ${isApp ? "the app's" : "this browser's"} storage on this device. Save it to a file to back it up or to move it to another phone or computer.`}
        </p>
        <div className="profile__actions">
          <button type="button" className="btn btn--solid" onClick={download}>
            Save a progress file
          </button>
          <button type="button" className="btn btn--ghost" onClick={openFile}>
            Load a progress file
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void f.text().then(load);
              e.target.value = '';
            }}
          />
          {!confirmReset ? (
            <button type="button" className="btn btn--ghost profile__danger" onClick={() => setConfirmReset(true)}>
              Erase all progress
            </button>
          ) : (
            <span className="profile__confirm">
              {account ? 'Erase your progress on this device and in your account?' : 'Erase everything on this device?'} This cannot be undone.
              <button
                type="button"
                className="btn btn--solid profile__danger-solid"
                onClick={() => {
                  s.reset();
                  setConfirmReset(false);
                  setMsg('All progress on this device was erased.');
                }}
              >
                Erase
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
                Keep it
              </button>
            </span>
          )}
        </div>
        {msg && (
          <p className="profile__msg" role="status">
            {msg}
          </p>
        )}
      </section>

      {isApp && (
        <nav className="profile__about" aria-label="About Calym">
          <Link to="/sources">Sources & credits</Link>
          <Link to="/legal">Legal & privacy</Link>
        </nav>
      )}
    </div>
  );
}
