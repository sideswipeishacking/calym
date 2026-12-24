import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { QUESTIONS, SECTIONS, levelTier, scoreTest, type Answers, type Question } from '../data/levelTest';
import { SKILLS, skillById } from '../data/skills';
import { TIERS } from '../data/paths';
import { skillState } from '../lib/progression';
import { useProgress } from '../store/progress';
import { HERE, useAppBack } from '../lib/native';
import './LevelTest.css';

const levelName = (l: number) => TIERS[levelTier(l)];

function Field({ q, value, onChange }: { q: Question; value: Answers[string] | undefined; onChange: (v: Answers[string]) => void }) {
  const name = `q-${q.id}`;
  if (q.kind === 'number') {
    const v = typeof value === 'number' ? value : '';
    return (
      <div className="tq">
        <label className="tq__label" htmlFor={name}>
          {q.label}
        </label>
        {q.help && <p className="tq__help">{q.help}</p>}
        <div className="tq__num">
          <input
            id={name}
            className="input"
            type="number"
            inputMode="numeric"
            min={0}
            max={q.max}
            value={v}
            onChange={(e) => onChange(e.target.value === '' ? 0 : Math.max(0, Math.min(q.max ?? 999, Number(e.target.value))))}
          />
          <span className="mono">{q.unit}</span>
        </div>
      </div>
    );
  }
  const multi = q.kind === 'multi';
  const sel = multi ? (Array.isArray(value) ? value : []) : typeof value === 'string' ? value : '';
  return (
    <fieldset className="tq">
      <legend className="tq__label">{q.label}</legend>
      {q.help && <p className="tq__help">{q.help}</p>}
      <div className={`tq__opts${multi ? ' is-multi' : ''}`}>
        {q.options!.map((o) => {
          const on = multi ? (sel as string[]).includes(o.value) : sel === o.value;
          return (
            <label key={o.value} className={`tq__opt${on ? ' is-on' : ''}`}>
              <input
                type={multi ? 'checkbox' : 'radio'}
                name={name}
                value={o.value}
                checked={on}
                onChange={() => {
                  if (!multi) onChange(o.value);
                  else {
                    const cur = sel as string[];
                    onChange(on ? cur.filter((x) => x !== o.value) : [...cur, o.value]);
                  }
                }}
              />
              <span>{o.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function LevelTest() {
  const reduce = useReducedMotion();
  const test = useProgress((s) => s.test);
  const setTest = useProgress((s) => s.setTest);
  const passed = useProgress((s) => s.passed);
  const credited = useProgress((s) => s.credited);
  const [answers, setAnswers] = useState<Answers>(() => (test?.answers as Answers) ?? {});
  const [step, setStep] = useState<number>(test ? 3 : -1); // -1 intro, 0..2 sections, 3 result
  const [chosen, setChosen] = useState<Set<string> | null>(null);
  const [applied, setApplied] = useState(false);
  // the phone's back button goes back one section, like the Back button on the page
  useAppBack(step > 0 && step < 3 ? () => setStep(step - 1) : null);

  useEffect(() => {
    document.title = 'Level test · Calym';
  }, []);
  // braces matter: newer browsers return a Promise from scrollTo, which React would treat as a cleanup
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }, [step, reduce]);

  const outcome = useMemo(() => scoreTest(answers), [answers]);
  const proven = outcome.credited.filter((id) => skillById(id) && !credited.includes(id));
  const picked = chosen ?? new Set(proven);

  const section = step >= 0 && step < 3 ? SECTIONS[step] : null;
  const qs = section ? QUESTIONS.filter((q) => q.section === section.id) : [];

  const apply = () => {
    setTest({
      takenAt: new Date().toISOString(),
      answers,
      scores: Object.fromEntries(outcome.attrs.map((a) => [a.id, a.score])),
      levels: outcome.levels,
      credited: [...picked],
    });
    setApplied(true);
  };

  const progressAfter = { passed, credited: applied ? credited : [...credited, ...picked] };
  const next = (path: 'cali' | 'gym') =>
    SKILLS.filter((s) => s.path === path && skillState(s, progressAfter) === 'available')
      .sort((a, b) => a.tier - b.tier)
      .slice(0, 4);

  return (
    <div className="ltest page">
      {step === -1 && (
        <section className="ltest__intro">
          <h1>Find your level</h1>
          <p>
            A short questionnaire and a few physical tests for strength, balance, power and flexibility. You get a level for each
            path, a profile of your strengths, and the skills you already have are marked done so the tree opens at the right
            place.
          </p>
          <ol className="ltest__plan">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <strong>{s.name}</strong>
                <span>{s.blurb}</span>
              </li>
            ))}
          </ol>
          <p className="ltest__note">
            Do the <Link to="/warmup">5-minute warm-up</Link> before the strength tests. Rest a couple of minutes between
            max-effort sets. Everything stays {HERE}.
          </p>
          <button type="button" className="btn btn--solid" onClick={() => setStep(0)}>
            Start the test
          </button>
        </section>
      )}

      {section && (
        <motion.section
          key={section.id}
          className="ltest__sec"
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          aria-labelledby="sec-title"
        >
          <div className="ltest__bar" aria-label={`Part ${step + 1} of 3`}>
            {SECTIONS.map((s, i) => (
              <span key={s.id} className={i <= step ? 'is-on' : ''} />
            ))}
          </div>
          <p className="ltest__part mono">Part {step + 1} of 3</p>
          <h1 id="sec-title">{section.name}</h1>
          <p className="ltest__blurb">{section.blurb}</p>
          <div className="ltest__qs">
            {qs.map((q) => (
              <Field key={q.id} q={q} value={answers[q.id]} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />
            ))}
          </div>
          <div className="ltest__nav">
            <button type="button" className="btn btn--ghost" onClick={() => setStep(step - 1)}>
              Back
            </button>
            <button type="button" className="btn btn--solid" onClick={() => setStep(step + 1)}>
              {step === 2 ? 'See my results' : 'Next part'}
            </button>
          </div>
        </motion.section>
      )}

      {step === 3 && (
        <section className="ltest__res" aria-labelledby="res-title">
          <h1 id="res-title">Your levels</h1>
          {test && !applied && chosen === null && (
            <p className="ltest__when mono">Last taken {new Date(test.takenAt).toLocaleDateString()}</p>
          )}
          <div className="ltest__levels">
            {(['cali', 'gym'] as const).map((p) => (
              <div key={p} className="lvlcard hud" data-path={p}>
                <span className="lvlcard__path">{p === 'cali' ? 'Calisthenics' : 'Gymnastics'}</span>
                <span className="lvlcard__n num">{outcome.levels[p]}</span>
                <span className="lvlcard__name">{levelName(outcome.levels[p])}</span>
                <ul className="attrs">
                  {outcome.attrs
                    .filter((a) => a.path === p)
                    .map((a) => (
                      <li key={a.id}>
                        <span>{a.name}</span>
                        <span className="attrs__bar">
                          <motion.span
                            initial={reduce ? false : { width: 0 }}
                            animate={{ width: `${Math.max(3, a.score)}%` }}
                            transition={{ duration: 0.8, delay: 0.1 }}
                          />
                        </span>
                        <span className="mono">{a.score}</span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>

          {outcome.notes.length > 0 && (
            <div className="ltest__notes">
              <h2>For you specifically</h2>
              <ul>
                {outcome.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="ltest__credit">
            <h2>Skills you already have</h2>
            {proven.length === 0 && !applied ? (
              <p className="ltest__muted">Nothing to mark yet. You start at the foundation stars, which are all open.</p>
            ) : applied ? (
              <p className="ltest__ok">Marked as done. Your trees are up to date.</p>
            ) : (
              <>
                <p className="ltest__muted">Untick anything you are not sure about. You can undo any of them from the skill itself.</p>
                <ul className="ltest__skills">
                  {proven.map((id) => {
                    const s = skillById(id)!;
                    const on = picked.has(id);
                    return (
                      <li key={id}>
                        <label className={`tq__opt${on ? ' is-on' : ''}`} data-path={s.path}>
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => {
                              const n = new Set(picked);
                              if (on) n.delete(id);
                              else n.add(id);
                              setChosen(n);
                            }}
                          />
                          <span>{s.name}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            {!applied && (
              <button type="button" className="btn btn--solid" onClick={apply}>
                {picked.size ? `Save results and mark ${picked.size} skill${picked.size === 1 ? '' : 's'} done` : 'Save results'}
              </button>
            )}
          </div>

          <div className="ltest__next">
            {(['cali', 'gym'] as const).map((p) => (
              <div key={p} data-path={p}>
                <h2>Start {p === 'cali' ? 'calisthenics' : 'gymnastics'} here</h2>
                <ul>
                  {next(p).map((s) => (
                    <li key={s.id}>
                      <Link to={`/${p}/${s.id}`}>{s.name}</Link>
                      <span className="mono">{TIERS[s.tier]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="ltest__nav">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setApplied(false);
                setChosen(null);
                setStep(0);
              }}
            >
              Retake the test
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
