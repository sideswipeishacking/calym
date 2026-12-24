import { useEffect, useMemo, useRef, useState, useId, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { branchById, TIERS } from '../data/paths';
import { MUSCLES } from '../data/muscles';
import { CREATORS, sourceUrl } from '../data/creators';
import { skillById, SKILLS } from '../data/skills';
import type { MuscleId, Skill, Step } from '../data/types';
import { benchmarkLabel, currentStep, isMastered, skillState, stepsDone, stepXp, masteryXp, unlocksOf } from '../lib/progression';
import { clipOf, type ClipPick } from '../lib/clips';
import { useFullView } from '../lib/full';
import { useProgress } from '../store/progress';
import { haptic, useAppBack } from '../lib/native';
import { PlayClip, SkillClip } from './SkillClip';
import { SkillWatch } from './SkillWatch';
import './SkillPanel.css';

interface Props {
  skill: Skill;
  onClose: () => void;
  onSelect: (id: string) => void;
}

const STATE_LABEL = { locked: 'Locked', available: 'Ready to start', active: 'In progress', mastered: 'Mastered' } as const;

function unitFor(step: Step) {
  const b = step.benchmark;
  if (b.kind === 'hold') return { label: 'Best hold', unit: 'seconds' };
  if (b.kind === 'clean') return { label: 'Clean reps', unit: 'reps' };
  return { label: 'Reps in your best set', unit: 'reps' };
}

export function SkillPanel({ skill, onClose, onSelect }: Props) {
  const passed = useProgress((s) => s.passed);
  const credited = useProgress((s) => s.credited);
  const attempts = useProgress((s) => s.attempts);
  const logAttempt = useProgress((s) => s.logAttempt);
  const credit = useProgress((s) => s.credit);
  const uncredit = useProgress((s) => s.uncredit);
  const progress = useMemo(() => ({ passed, credited }), [passed, credited]);

  const state = skillState(skill, progress);
  const done = stepsDone(skill, progress);
  const cur = currentStep(skill, progress);
  const [focus, setFocus] = useState<MuscleId | null>(null);
  const [result, setResult] = useState<null | { ok: boolean; text: string }>(null);
  const [celebrate, setCelebrate] = useState<null | { unlocked: Skill[] }>(null);
  useAppBack(celebrate ? () => setCelebrate(null) : null);
  const formId = useId();

  // what the 3D figure shows: the step you are on until you choose something else
  const [pick, setPick] = useState<ClipPick | null>(null);
  const showing: ClipPick = pick ?? (cur ? { kind: 'step', index: skill.steps.indexOf(cur) } : { kind: 'full' });
  const view = useFullView('watch');
  const watch = (p: ClipPick) => {
    setPick(p);
    view.open();
  };
  // "Log attempt" in the full-screen view: close it, then go to the form
  const toForm = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (view.isOpen || !toForm.current) return;
    toForm.current = false;
    field.current?.scrollIntoView({ block: 'center' });
    field.current?.focus({ preventScroll: true });
  }, [view.isOpen]);

  const branch = branchById(skill.branch);
  const missing = skill.prereqs.map((id) => skillById(id)).filter((s): s is Skill => !!s && !isMastered(s, progress));
  const unlocks = unlocksOf(skill.id);
  const history = attempts.filter((a) => a.skillId === skill.id).slice(-6).reverse();

  const submit = (e: FormEvent<HTMLFormElement>, step: Step) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const value = Number(fd.get('value'));
    const sets = Number(fd.get('sets') || 1);
    if (!Number.isFinite(value) || value < 0) return;
    const before = SKILLS.filter((s) => skillState(s, progress) === 'locked').map((s) => s.id);
    const ok = logAttempt({ skillId: skill.id, stepId: step.id, value, sets }, step.benchmark);
    haptic(ok ? 'success' : 'tick');
    if (!ok) {
      const b = step.benchmark;
      const gap = Math.max(0, b.target - value);
      setResult({
        ok: false,
        text:
          gap > 0
            ? `Logged. ${gap} ${b.kind === 'hold' ? 's' : 'reps'} to go on your best set.`
            : `Logged. Now get it for ${b.sets} sets.`,
      });
      return;
    }
    setResult({ ok: true, text: `Step passed · +${stepXp(skill)} XP` });
    setPick(null);
    // did that finish the skill?
    const st = useProgress.getState();
    const after = { passed: st.passed, credited: st.credited };
    if (isMastered(skill, after)) {
      const unlocked = before.map((id) => skillById(id)!).filter((s) => skillState(s, after) !== 'locked');
      setCelebrate({ unlocked });
      st.setLastUnlock(skill.id);
    }
    e.currentTarget.reset();
  };

  const titleId = `${formId}-title`;

  return (
    <div className="panel" role="region" aria-labelledby={titleId}>
      <header className="panel__head">
        <div className="panel__chips">
          <span className="chip chip--path">{TIERS[skill.tier]}</span>
          {branch && <span className="chip">{branch.name}</span>}
          {skill.risk === 'high' && <span className="chip chip--warn">Spotter or soft surface</span>}
          <span className={`chip chip--state is-${state}`}>{STATE_LABEL[state]}</span>
        </div>
        <h2 id={titleId} className="panel__title">
          {skill.name}
        </h2>
        {skill.aka?.length ? <p className="panel__aka">Also called {skill.aka.join(', ')}</p> : null}
        <button type="button" className="panel__close" onClick={onClose} aria-label="Close skill">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 3l10 10M13 3 3 13" />
          </svg>
        </button>
      </header>

      <SkillClip
        skill={skill}
        current={cur ? skill.steps.indexOf(cur) : -1}
        pick={showing}
        focus={focus}
        onPick={setPick}
        onWatch={view.open}
      />

      {skill.summary && <p className="panel__summary">{skill.summary}</p>}

      <div className="panel__meter" aria-label={`${done} of ${skill.steps.length} steps passed`}>
        <div className="panel__meter-bar">
          <span style={{ width: `${(done / skill.steps.length) * 100}%` }} />
        </div>
        <span className="mono">
          {done}/{skill.steps.length} steps · mastery +{masteryXp(skill)} XP
        </span>
      </div>

      {state === 'locked' && missing.length > 0 && (
        <div className="panel__locked">
          <p>Master these first to unlock it:</p>
          <div className="panel__links">
            {missing.map((m) => (
              <button key={m.id} type="button" className="chip chip--link" onClick={() => onSelect(m.id)}>
                {m.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <section className="panel__sec" aria-labelledby={`${formId}-steps`}>
        <h3 id={`${formId}-steps`}>Progression</h3>
        <ol className="ladder">
          {skill.steps.map((st, i) => {
            const isDone = !!passed[st.id] || credited.includes(skill.id);
            const isCur = cur?.id === st.id;
            const u = unitFor(st);
            const clip: ClipPick = { kind: 'step', index: i };
            return (
              <li key={st.id} className={`ladder__step${isDone ? ' is-done' : ''}${isCur ? ' is-current' : ''}`}>
                <span className="ladder__dot mono" aria-hidden="true">
                  {isDone ? '✓' : i + 1}
                </span>
                <div className="ladder__main">
                  <div className="ladder__row">
                    <h4>{st.name}</h4>
                    <span className="ladder__goal mono" title={st.benchmark.from === 'creator' ? "The creator's number" : 'Calym standard'}>
                      {benchmarkLabel(st.benchmark)}
                    </span>
                    <PlayClip label={clipOf(skill, clip).label} onClick={() => watch(clip)} />
                  </div>
                  <p className="ladder__how">{st.how}</p>
                  {st.benchmark.note && <p className="ladder__note">{st.benchmark.note}</p>}
                  {isCur && state !== 'locked' && (
                    <form className="log" onSubmit={(e) => submit(e, st)}>
                      <div className="field">
                        <label htmlFor={`${formId}-v`}>{u.label}</label>
                        <input
                          ref={field}
                          id={`${formId}-v`}
                          name="value"
                          className="input"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={9999}
                          required
                          placeholder={String(st.benchmark.target)}
                        />
                      </div>
                      {st.benchmark.sets > 1 && (
                        <div className="field">
                          <label htmlFor={`${formId}-s`}>Sets at that level</label>
                          <input
                            id={`${formId}-s`}
                            name="sets"
                            className="input"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={20}
                            defaultValue={1}
                          />
                        </div>
                      )}
                      <button type="submit" className="btn btn--solid">
                        Log attempt
                      </button>
                      <AnimatePresence>
                        {result && (
                          <motion.p
                            key={result.text}
                            className={`log__result${result.ok ? ' is-ok' : ''}`}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            role="status"
                          >
                            {result.text}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {skill.faults.length > 0 && (
        <section className="panel__sec" aria-labelledby={`${formId}-stuck`}>
          <h3 id={`${formId}-stuck`}>Stuck? Find your problem</h3>
          <div className="faults">
            {skill.faults.map((f, i) => (
              <details key={i} className="fault">
                <summary>
                  <span>{f.problem}</span>
                  {f.step && <span className="fault__step mono">{skill.steps.find((s) => s.id === f.step)?.name ?? ''}</span>}
                </summary>
                <p className="fault__cause">
                  <strong>Why it happens:</strong> {f.cause}
                </p>
                <ul className="fault__fixes">
                  {f.fixes.map((x, j) => (
                    <li key={j}>
                      <span className="fault__fix">{x.name}</span>
                      {x.dose && <span className="mono fault__dose">{x.dose}</span>}
                      {x.why && <span className="fault__why">{x.why}</span>}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>
      )}

      {skill.conditioning.length > 0 && (
        <section className="panel__sec" aria-labelledby={`${formId}-cond`}>
          <h3 id={`${formId}-cond`}>Build the strength</h3>
          <ul className="drills">
            {skill.conditioning.map((d, i) => {
              const clip: ClipPick = { kind: 'drill', index: i };
              return (
                <li
                  key={i}
                  className="drill"
                  onMouseEnter={() => setFocus(d.muscles[0] ?? null)}
                  onMouseLeave={() => setFocus(null)}
                  onFocus={() => setFocus(d.muscles[0] ?? null)}
                  onBlur={() => setFocus(null)}
                >
                  <div className="drill__row">
                    <span className="drill__name">{d.name}</span>
                    <span className="mono drill__dose">{d.dose}</span>
                    {d.pose && <PlayClip label={clipOf(skill, clip).label} onClick={() => watch(clip)} />}
                  </div>
                  {d.why && <p className="drill__why">{d.why}</p>}
                  {d.muscles.length > 0 && (
                    <p className="drill__muscles">{d.muscles.map((m) => MUSCLES[m]?.name ?? m).join(', ')}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {skill.cues.length > 0 && (
        <section className="panel__sec" aria-labelledby={`${formId}-cues`}>
          <h3 id={`${formId}-cues`}>Cues</h3>
          <ul className="cues">
            {skill.cues.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </section>
      )}

      {skill.safety.length > 0 && (
        <section className="panel__sec panel__sec--safety" aria-labelledby={`${formId}-safe`}>
          <h3 id={`${formId}-safe`}>Stay safe</h3>
          <ul className="cues">
            {skill.safety.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel__sec" aria-labelledby={`${formId}-tree`}>
        <h3 id={`${formId}-tree`}>In the tree</h3>
        <div className="panel__tree">
          <div>
            <p className="panel__tree-label">Needs</p>
            <div className="panel__links">
              {skill.prereqs.length === 0 && <span className="panel__none">Nothing. Start here.</span>}
              {skill.prereqs.map((id) => {
                const p = skillById(id);
                return p ? (
                  <button key={id} type="button" className={`chip chip--link${isMastered(p, progress) ? ' is-done' : ''}`} onClick={() => onSelect(id)}>
                    {p.name}
                  </button>
                ) : null;
              })}
            </div>
          </div>
          <div>
            <p className="panel__tree-label">Unlocks</p>
            <div className="panel__links">
              {unlocks.length === 0 && <span className="panel__none">This is the end of the branch.</span>}
              {unlocks.map((u) => (
                <button key={u.id} type="button" className="chip chip--link" onClick={() => onSelect(u.id)}>
                  {u.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {history.length > 0 && (
        <section className="panel__sec" aria-labelledby={`${formId}-log`}>
          <h3 id={`${formId}-log`}>Your recent attempts</h3>
          <ul className="history mono">
            {history.map((a, i) => (
              <li key={i} className={a.passed ? 'is-ok' : ''}>
                <span>{new Date(a.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                <span>{skill.steps.find((s) => s.id === a.stepId)?.name ?? 'Step'}</span>
                <span>
                  {a.value}
                  {skill.steps.find((s) => s.id === a.stepId)?.benchmark.kind === 'hold' ? 's' : ''} × {a.sets}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel__sec" aria-labelledby={`${formId}-src`}>
        <h3 id={`${formId}-src`}>Learned from</h3>
        {skill.sources.length === 0 ? (
          <p className="panel__none">
            None of the three creators teaches this one directly. Calym added it because other skills build on it.
          </p>
        ) : (
          <ul className="sources">
            {skill.sources.map((s, i) => (
              <li key={i}>
                <a href={sourceUrl(s)} target="_blank" rel="noopener noreferrer">
                  <span className="sources__who">{CREATORS[s.creator]?.name ?? s.creator}</span>
                  <span className="sources__title">{s.title}</span>
                  <span className="sources__where mono">
                    {s.platform === 'ig' ? 'Instagram' : 'YouTube'}
                    {s.t ? ` · ${s.t}` : ''}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="panel__foot">
        {credited.includes(skill.id) ? (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              uncredit(skill.id);
              setPick(null);
            }}
          >
            Undo "I can already do this"
          </button>
        ) : state !== 'mastered' ? (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              credit([skill.id]);
              setPick(null);
            }}
          >
            I can already do this
          </button>
        ) : null}
        <Link to="/warmup" className="btn btn--ghost">
          Warm up first
        </Link>
      </footer>

      {view.isOpen && (
        <SkillWatch
          skill={skill}
          progress={progress}
          pick={showing}
          onPick={setPick}
          onClose={view.close}
          onLog={() => {
            toForm.current = true;
            view.close();
          }}
        />
      )}

      <AnimatePresence>
        {celebrate && (
          <motion.div
            className="unlock"
            role="alertdialog"
            aria-label={`${skill.name} mastered`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="unlock__card hud"
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            >
              <svg className="unlock__burst" viewBox="-60 -60 120 120" aria-hidden="true">
                {Array.from({ length: 12 }, (_, i) => (
                  <line key={i} x1="0" y1="-30" x2="0" y2="-52" transform={`rotate(${i * 30})`} style={{ animationDelay: `${i * 20}ms` }} />
                ))}
                <circle r="22" />
                <path d="M-9 1l6 6 12-13" />
              </svg>
              <p className="unlock__kicker mono">+{masteryXp(skill)} XP</p>
              <h3 className="unlock__title">{skill.name} mastered</h3>
              {celebrate.unlocked.length > 0 ? (
                <>
                  <p>New skills open:</p>
                  <div className="panel__links unlock__links">
                    {celebrate.unlocked.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        className="chip chip--link chip--ready"
                        onClick={() => {
                          setCelebrate(null);
                          onSelect(u.id);
                        }}
                      >
                        {u.name}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p>Keep the skill sharp and pick your next one on the map.</p>
              )}
              <button type="button" className="btn btn--solid" onClick={() => setCelebrate(null)} autoFocus>
                Back to the map
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
