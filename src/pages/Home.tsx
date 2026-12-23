import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Mannequin } from '../components/Mannequin';
import { BodyMap } from '../components/BodyMap';
import { Wordmark } from '../components/Shell';
import { branchesOf, PATHS } from '../data/paths';
import { skillById, skillsOf } from '../data/skills';
import { CREATORS } from '../data/creators';
import type { PathId } from '../data/types';
import { levelFromXp, pathXp, rankFor, skillState } from '../lib/progression';
import { useProgress } from '../store/progress';
import './Home.css';

const STEPS = [
  { title: 'Take the level test', text: 'Ten minutes of questions and simple tests. Skills you already have are marked done.', to: '/test' },
  { title: 'Warm up for five minutes', text: 'The same routine before every session, or build a whole workout for your time and goal.', to: '/train' },
  { title: 'Pick a skill that glows amber', text: 'Amber stars are open to you. Each one has a step-by-step progression.', to: '/cali' },
  { title: 'Log your benchmark', text: 'Every step has a clear target. Hit it and the step is passed.', to: '/cali' },
  { title: 'Unlock the next star', text: 'Master a skill and the skills that build on it open up.', to: '/gym' },
];

function Portal({ path, pose, delay }: { path: PathId; pose: string; delay: number }) {
  const passed = useProgress((s) => s.passed);
  const credited = useProgress((s) => s.credited);
  const reduce = useReducedMotion();
  const info = PATHS[path];
  const skills = skillsOf(path);
  const progress = { passed, credited };
  const lvl = levelFromXp(pathXp(path, progress)).level;
  const mastered = skills.filter((s) => skillState(s, progress) === 'mastered').length;
  const started = mastered > 0 || skills.some((s) => skillState(s, progress) === 'active');

  return (
    <motion.article
      className="portal hud"
      data-path={path}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="portal__stage" aria-hidden="true">
        <div className="portal__orbit" />
        <Mannequin motion={pose} size={300} controls={false} />
      </div>
      <div className="portal__text">
        <h2 className="portal__name">{info.name}</h2>
        <p className="portal__tag">{info.tagline}</p>
        <dl className="portal__stats">
          <div>
            <dt>Skills</dt>
            <dd className="num">{skills.length}</dd>
          </div>
          <div>
            <dt>Branches</dt>
            <dd className="num">{branchesOf(path).length}</dd>
          </div>
          <div>
            <dt>{started ? 'Your rank' : 'First rank'}</dt>
            <dd className="portal__rank">{started ? `${rankFor(path, lvl)} · ${mastered} done` : info.ranks[0]}</dd>
          </div>
        </dl>
        <Link to={`/${path}`} className="btn btn--solid portal__cta">
          Open the {info.name.toLowerCase()} tree
        </Link>
      </div>
    </motion.article>
  );
}

export function Home() {
  const reduce = useReducedMotion();
  const sample = skillById('tuck-planche');
  const total = useMemo(() => skillsOf('cali').length + skillsOf('gym').length, []);

  useEffect(() => {
    document.title = 'Calym · calisthenics and gymnastics skill trees';
  }, []);

  return (
    <div className="home">
      <section className="hero">
        <motion.div
          className="hero__inner"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className="visually-hidden">Calym</h1>
          <Wordmark size="xl" />
          <p className="hero__lede">
            A skill tree for your body. Two paths and {total} skills, from your first push-up to a straddle planche, and from a
            forward roll to a full twist.
          </p>
          <div className="hero__ctas">
            <Link to="/test" className="btn btn--solid">
              Take the level test
            </Link>
            <Link to="/train" className="btn btn--ghost">
              Build a workout
            </Link>
          </div>
        </motion.div>
      </section>

      <section className="portals" aria-label="The two paths">
        <Portal path="cali" pose="straddle-planche" delay={0.15} />
        <Portal path="gym" pose="backflip" delay={0.3} />
      </section>

      <section className="how page" aria-labelledby="how-title">
        <h2 id="how-title">How the course works</h2>
        <ol className="how__track">
          {STEPS.map((s, i) => (
            <li key={s.title} className="how__step">
              <span className="how__n num" aria-hidden="true">
                {i + 1}
              </span>
              <h3>
                <Link to={s.to}>{s.title}</Link>
              </h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {sample && (
        <section className="inside page" aria-labelledby="inside-title">
          <div className="inside__copy">
            <h2 id="inside-title">Every star is a full lesson</h2>
            <p>
              Open any skill and you get the moving figure, the muscles it works, a progression with a target for every
              step, and a list of the exact ways people get stuck, each with the drills that fix it.
            </p>
            <Link to={`/cali/${sample.id}`} className="btn btn--ghost">
              See it on the {sample.name.toLowerCase()}
            </Link>
          </div>
          <div className="inside__demo hud" data-path="cali">
            <div className="inside__fig">
              <Mannequin motion="tuck-planche" muscles={sample.muscles} size={240} />
            </div>
            <div className="inside__body">
              <BodyMap primary={sample.muscles.primary.length ? sample.muscles.primary : ['front-delts', 'serratus']} secondary={sample.muscles.secondary} compact />
            </div>
            <ul className="inside__faults">
              {(sample.faults.length ? sample.faults.slice(0, 3).map((f) => f.problem) : ['My hips sit too low', 'My arms bend', 'My wrists hurt in the lean']).map(
                (p) => (
                  <li key={p}>
                    <span className="inside__q mono">Stuck?</span> {p}
                  </li>
                ),
              )}
            </ul>
          </div>
        </section>
      )}

      <section className="credits page" aria-labelledby="credits-title">
        <h2 id="credits-title">Learned from three creators</h2>
        <p className="credits__lede">
          The progressions, ladders and fixes come from their tutorials, rewritten into one course. Every skill links back to the
          videos it is based on.
        </p>
        <ul className="credits__list">
          {Object.values(CREATORS).map((c) => (
            <li key={c.id}>
              <span className="credits__name">{c.name}</span>
              <span className="credits__handle mono">{c.handle}</span>
              <span className="credits__focus">{c.focus}</span>
            </li>
          ))}
        </ul>
        <Link to="/sources" className="btn btn--ghost">
          Sources and credits
        </Link>
      </section>
    </div>
  );
}
