import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { BreakPicker, Player } from '../components/Player';
import { Icon } from '../components/Stage';
import { TrainTabs } from '../components/TrainTabs';
import { SKILLS, skillById } from '../data/skills';
import { PATHS, TIERS } from '../data/paths';
import { levelTier } from '../data/levelTest';
import type { PathId } from '../data/types';
import { fmtTime, planSecs } from '../lib/beats';
import { useFullView } from '../lib/full';
import { warmupItems } from '../lib/routines';
import {
  GROUPS,
  MINUTES,
  buildWorkout,
  exerciseTime,
  openLevel,
  refreshWorkout,
  workoutExercises,
  workoutItems,
  type GroupId,
  type Goal,
  type Workout,
  type WorkoutExercise,
} from '../lib/workout';
import { isMastered, skillState, type ProgressView } from '../lib/progression';
import { usePlayer } from '../store/player';
import { useProgress } from '../store/progress';
import { useWorkouts } from '../store/workouts';
import './Train.css';
import './Workouts.css';

const amountLabel = (e: WorkoutExercise) => {
  const a = e.amount === 'max' ? (e.unit === 's' ? 'max hold' : 'max') : e.unit === 's' ? `${e.amount} s` : `${e.amount}`;
  const unit = e.amount !== 'max' && e.unit === 'reps' ? (e.amount === 1 ? ' rep' : ' reps') : '';
  return `${e.sets} × ${a}${unit}${e.perSide ? ' each side' : ''}`;
};

/** the skill you were last working on, or the first one open to you */
function suggestSkill(p: ProgressView, attempts: { skillId: string }[]): string {
  for (let i = attempts.length - 1; i >= 0; i--) {
    const s = skillById(attempts[i].skillId);
    if (s && skillState(s, p) !== 'mastered' && skillState(s, p) !== 'locked') return s.id;
  }
  return (SKILLS.find((s) => s.path === 'cali' && skillState(s, p) !== 'locked' && skillState(s, p) !== 'mastered') ?? SKILLS[0]).id;
}

/** tier from the level test, or one above the hardest skill you have */
function suggestLevel(path: PathId, p: ProgressView, test: { levels: { cali: number; gym: number } } | null): { level: number; from: string } {
  if (test) return { level: levelTier(test.levels[path]), from: 'your level test' };
  const top = SKILLS.filter((s) => s.path === path && isMastered(s, p)).reduce((t, s) => Math.max(t, s.tier + 1), 0);
  return { level: Math.min(6, top), from: top ? 'the skills you have' : 'a fresh start' };
}

export function Workouts() {
  const passed = useProgress((s) => s.passed);
  const credited = useProgress((s) => s.credited);
  const attempts = useProgress((s) => s.attempts);
  const test = useProgress((s) => s.test);
  const progress = useMemo(() => ({ passed, credited }), [passed, credited]);
  const { saved, save, remove, logDone, log } = useWorkouts();

  const [minutes, setMinutes] = useState(30);
  const [kind, setKind] = useState<Goal['kind']>('skill');
  const [skillId, setSkillId] = useState(() => suggestSkill(progress, attempts));
  const [groups, setGroups] = useState<GroupId[]>([]);
  const path: PathId = kind === 'skill' ? (skillById(skillId)?.path ?? 'cali') : 'cali';
  const suggested = suggestLevel(path, progress, test);
  const [levelPick, setLevelPick] = useState<number | null>(null);
  /** the hardest level you have open skills in */
  const top = useMemo(() => openLevel(path, progress), [path, progress]);
  const level = Math.min(levelPick ?? suggested.level, top);
  const [seed, setSeed] = useState(1);
  const [active, setActive] = useState<Workout | null>(null);
  const view = useFullView('go');
  const { breakSecs, setBreak } = usePlayer();

  useEffect(() => {
    document.title = 'Workouts · Calym';
  }, []);

  const goal: Goal = kind === 'skill' ? { kind, skillId } : { kind, groups };
  const plan = useMemo(() => buildWorkout({ minutes, goal, level, progress, seed, breakSecs }), [minutes, kind, skillId, groups, level, progress, seed, breakSecs]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = useMemo(() => planSecs(workoutItems(plan), breakSecs), [plan, breakSecs]);
  const warmup = useMemo(() => warmupItems(undefined, minutes), [minutes]);
  const items = useMemo(() => (active ? workoutItems(active) : []), [active]);
  const isSaved = saved.some((w) => w.id === plan.id);
  /** saved plans as they would run today, without exercises you have not learned */
  const savedNow = useMemo(() => saved.map((w) => refreshWorkout(w, progress)), [saved, progress]);
  const exercises = workoutExercises(plan);

  const toggleGroup = (g: GroupId) => setGroups((gs) => (gs.includes(g) ? gs.filter((x) => x !== g) : [...gs, g]));

  const start = (w: Workout) => {
    setActive(w);
    view.open();
  };

  // opened from a bookmark or after a reload: the plan is gone, so show the builder
  if (view.isOpen && !active) return <Navigate to={view.page} replace />;

  return (
    <div className="train page">
      <TrainTabs />
      <header className="train__head">
        <h1>Build a workout</h1>
        <p>
          Tell it how long you have, what you are working toward and your level. You get a warm-up, the steps you are on, strength
          work and a cool-down, timed to fit. It only uses exercises you have already unlocked.
        </p>
      </header>

      <div className="wk">
        <form className="wk__form hud" onSubmit={(e) => e.preventDefault()} aria-label="Workout settings">
          <fieldset className="wk__field">
            <legend>Time</legend>
            <div className="wk__seg" role="radiogroup" aria-label="Workout length">
              {MINUTES.map((m) => (
                <button key={m} type="button" role="radio" aria-checked={m === minutes} className={m === minutes ? 'is-on' : ''} onClick={() => setMinutes(m)}>
                  <span className="num">{m}</span> min
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="wk__field">
            <legend>Goal</legend>
            <div className="wk__seg wk__seg--2" role="radiogroup" aria-label="Goal type">
              <button type="button" role="radio" aria-checked={kind === 'skill'} className={kind === 'skill' ? 'is-on' : ''} onClick={() => setKind('skill')}>
                A skill
              </button>
              <button type="button" role="radio" aria-checked={kind === 'muscles'} className={kind === 'muscles' ? 'is-on' : ''} onClick={() => setKind('muscles')}>
                Muscle groups
              </button>
            </div>
            {kind === 'skill' ? (
              <label className="wk__select">
                <span className="visually-hidden">Skill</span>
                <select className="input" value={skillId} onChange={(e) => setSkillId(e.target.value)}>
                  {(['cali', 'gym'] as PathId[]).map((p) => (
                    <optgroup key={p} label={PATHS[p].name}>
                      {SKILLS.filter((s) => s.path === p).map((s) => {
                        const st = skillState(s, progress);
                        return (
                          <option key={s.id} value={s.id}>
                            {s.name}
                            {st === 'locked' ? ' (locked)' : st === 'mastered' ? ' (done)' : st === 'active' ? ' (in progress)' : ''}
                          </option>
                        );
                      })}
                    </optgroup>
                  ))}
                </select>
              </label>
            ) : (
              <div className="wk__chips" role="group" aria-label="Muscle groups">
                {GROUPS.map((g) => (
                  <button key={g.id} type="button" aria-pressed={groups.includes(g.id)} className={groups.includes(g.id) ? 'is-on' : ''} onClick={() => toggleGroup(g.id)}>
                    {g.name}
                  </button>
                ))}
                <span className="wk__hint">{groups.length ? `${groups.length} picked` : 'None picked: full body'}</span>
              </div>
            )}
          </fieldset>

          <fieldset className="wk__field">
            <legend>Level</legend>
            <div className="wk__tiers" role="radiogroup" aria-label="Level">
              {TIERS.map((t, i) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={i === level}
                  aria-label={`${i} ${t}${i > top ? ', not unlocked yet' : ''}`}
                  className={i === level ? 'is-on' : ''}
                  disabled={i > top}
                  onClick={() => setLevelPick(i)}
                  title={i > top ? `${t}: unlock more skills first` : t}
                >
                  <span className="num">{i}</span>
                </button>
              ))}
            </div>
            <p className="wk__tiername">{TIERS[level]}</p>
            <p className="wk__hint">
              {levelPick === null ? `Suggested from ${suggested.from}.` : 'Picked by you.'}{' '}
              {levelPick !== null && (
                <button type="button" className="wk__link" onClick={() => setLevelPick(null)}>
                  Use the suggestion
                </button>
              )}
              {top < TIERS.length - 1 && (
                <>
                  {' '}
                  Higher levels open as you unlock skills. Already stronger than this?{' '}
                  <Link to="/test">{test ? 'Take the level test again' : 'Take the level test'}</Link>.
                </>
              )}
            </p>
          </fieldset>

          <BreakPicker value={breakSecs} onPick={setBreak} />
        </form>

        <section className="wk__plan" aria-labelledby="wk-title" aria-live="polite">
          <div className="wk__planhead">
            <h2 id="wk-title">{plan.name}</h2>
            <p className="mono wk__meta">
              about {Math.round(total / 60)} min with breaks, {exercises.length} exercise{exercises.length === 1 ? '' : 's'}, {TIERS[level]}
            </p>
          </div>
          {plan.notes.map((n) => (
            <p key={n} className="wk__note">
              {n}
            </p>
          ))}

          <ol className="wk__timeline">
            <li className="wk__block">
              <h3>
                Warm-up <span className="mono">{fmtTime(planSecs(warmup, breakSecs))}</span>
              </h3>
              <p className="wk__sub">{warmup.map((m) => m.name).join(', ')}</p>
            </li>
            {plan.blocks.map((b) => (
              <li key={b.title} className={`wk__block wk__block--${b.title.toLowerCase()}`}>
                <h3>
                  {b.title === 'Skill' ? 'Skill work' : 'Strength'}{' '}
                  <span className="mono">{fmtTime(b.exercises.reduce((t, e) => t + exerciseTime(e), 0))}</span>
                </h3>
                <ul>
                  {b.exercises.map((e) => {
                    const s = skillById(e.skillId);
                    return (
                      <li key={e.key} className="wk__ex">
                        <span className="wk__exname">{e.name}</span>
                        <span className="wk__exdose mono">{amountLabel(e)}</span>
                        <span className="wk__exfrom">
                          {e.kind === 'drill' ? 'Drill for ' : e.known ? 'You have this step of ' : 'Your current step in '}
                          {s ? <Link to={`/${s.path}/${s.id}`}>{s.name}</Link> : e.skillName}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
            <li className="wk__block">
              <h3>
                Cool-down <span className="mono">{plan.cooldown} stretches</span>
              </h3>
              <p className="wk__sub">
                From the <Link to="/stretch">after-training stretches</Link>.
              </p>
            </li>
          </ol>

          <div className="wk__actions">
            <button type="button" className="btn btn--solid wk__start" onClick={() => start(plan)} disabled={exercises.length === 0}>
              <Icon name="play" />
              Start workout
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setSeed((s) => s + 1)}>
              Shuffle exercises
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => save(plan)} disabled={isSaved || exercises.length === 0}>
              {isSaved ? 'Saved' : 'Save'}
            </button>
          </div>
        </section>
      </div>

      {saved.length > 0 && (
        <section className="wk__saved" aria-labelledby="wk-saved">
          <h2 id="wk-saved">Saved workouts</h2>
          <ul>
            {saved.map((w, i) => {
              const { workout, removed } = savedNow[i];
              const left = workoutExercises(workout).length;
              return (
                <li key={w.id}>
                  <span className="wk__savedname">{w.name}</span>
                  <span className="wk__savedmeta">
                    {left} exercise{left === 1 ? '' : 's'}, {TIERS[w.level]}, saved {new Date(w.createdAt).toLocaleDateString()}
                    {removed.length > 0 && (
                      <span className="wk__savedout">
                        Left out until you unlock {removed.length === 1 ? 'it' : 'them'}: {removed.join(', ')}
                      </span>
                    )}
                  </span>
                  <span className="wk__savedact">
                    <button type="button" className="btn btn--ghost" onClick={() => start(workout)} disabled={left === 0}>
                      Start
                    </button>
                    <button type="button" className="btn btn--ghost wk__del" onClick={() => remove(w.id)} aria-label={`Delete ${w.name}`}>
                      Delete
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {view.isOpen && active && (
        <Player
          title="Workout"
          items={items}
          autoStart={view.pressed}
          onClose={view.close}
          onFinish={() => logDone(active)}
          finished={
            <>
              <h2>Workout done.</h2>
              <p>
                {log.length} workout{log.length === 1 ? '' : 's'} finished on this device. Log your best sets on the skill pages to unlock
                the next steps.
              </p>
              <div className="train__go">
                {workoutExercises(active)
                  .filter((e) => e.kind === 'step' && !e.known)
                  .slice(0, 2)
                  .map((e) => {
                    const s = skillById(e.skillId);
                    return s ? (
                      <Link key={e.key} to={`/${s.path}/${s.id}`} replace className="btn btn--solid">
                        Log {s.name}
                      </Link>
                    ) : null;
                  })}
                <button type="button" className="btn btn--ghost" onClick={view.close}>
                  Back to the plan
                </button>
              </div>
            </>
          }
        />
      )}
    </div>
  );
}
