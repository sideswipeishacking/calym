import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'motion/react';
import { SkillMap } from '../components/SkillMap';
import { SkillPanel } from '../components/SkillPanel';
import { branchesOf, PATHS, TIERS } from '../data/paths';
import { skillById, skillsOf } from '../data/skills';
import type { PathId } from '../data/types';
import { fullOpen } from '../lib/full';
import { levelFromXp, pathXp, rankFor, skillState, stepsDone } from '../lib/progression';
import { useProgress } from '../store/progress';
import './PathPage.css';

/** map or list: kept while you look at other pages */
let lastView: 'map' | 'list' = 'map';

export function PathPage({ path }: { path: PathId }) {
  const { skillId } = useParams();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const passed = useProgress((s) => s.passed);
  const credited = useProgress((s) => s.credited);
  const progress = useMemo(() => ({ passed, credited }), [passed, credited]);
  const [view, setView] = useState(lastView);
  // switching views starts at the top instead of wherever the toggle button ended up
  useEffect(() => {
    if (view === lastView) return;
    lastView = view;
    window.scrollTo(0, 0);
  }, [view]);
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 900px)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const info = PATHS[path];
  const skills = skillsOf(path);
  const skill = skillId ? skillById(skillId) : undefined;
  const open = skill && skill.path === path ? skill : undefined;

  const xp = pathXp(path, progress);
  const lvl = levelFromXp(xp);
  const rank = rankFor(path, lvl.level);
  const mastered = skills.filter((s) => skillState(s, progress) === 'mastered').length;
  const ready = skills.filter((s) => skillState(s, progress) === 'available').length;

  useEffect(() => {
    document.title = open ? `${open.name} · ${info.name} · Calym` : `${info.name} · Calym`;
  }, [open, info.name]);

  const select = (id: string) => navigate(`/${path}/${id}`);
  const close = () => navigate(`/${path}`);

  useEffect(() => {
    if (!open) return;
    // the full-screen view handles its own Escape
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !fullOpen() && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // the sheet follows a drag on its handle and closes when pulled or flicked down
  const grip = useDragControls();
  const sheet = wide
    ? {}
    : {
        drag: 'y' as const,
        dragControls: grip,
        dragListener: false,
        dragConstraints: { top: 0, bottom: 0 },
        dragElastic: { top: 0, bottom: 1 },
        onDragEnd: (_: unknown, info: { offset: { y: number }; velocity: { y: number } }) => {
          if (info.offset.y > 140 || info.velocity.y > 500) close();
        },
      };

  const drawer = wide
    ? { initial: { x: reduce ? 0 : 40, opacity: 0 }, animate: { x: 0, opacity: 1 }, exit: { x: reduce ? 0 : 40, opacity: 0 } }
    : { initial: { y: reduce ? 0 : '100%' }, animate: { y: 0 }, exit: { y: reduce ? 0 : '100%' } };

  return (
    <div className="pathpage" data-path={path}>
      <h1 className="visually-hidden">{info.name} skill tree</h1>

      <div className="pathpage__hud hud">
        <div className="pathpage__rank">
          <span className="pathpage__name">{info.name}</span>
          <span className="pathpage__title">{rank}</span>
        </div>
        <div className="pathpage__lvl">
          <span className="num pathpage__lvl-n">{lvl.level}</span>
          <span className="pathpage__lvl-l">Level</span>
        </div>
        <div className="pathpage__xp" aria-label={`${lvl.into} of ${lvl.need} XP to the next level`}>
          <div className="pathpage__xpbar">
            <span style={{ width: `${(lvl.into / lvl.need) * 100}%` }} />
          </div>
          <span className="mono">
            {lvl.into}/{lvl.need} XP · {mastered}/{skills.length} mastered · {ready} ready
          </span>
        </div>
      </div>

      <div className={`pathpage__tools${view === 'list' ? ' is-list' : ''}`}>
        <div className="seg" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
            Map
          </button>
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
            List
          </button>
        </div>
        <ul className="legend" aria-label="Legend">
          <li className="is-locked">Locked</li>
          <li className="is-available">Ready</li>
          <li className="is-active">In progress</li>
          <li className="is-mastered">Mastered</li>
        </ul>
      </div>

      {view === 'map' ? (
        <div className="pathpage__map">
          <SkillMap path={path} selected={open?.id} onSelect={select} core={{ title: rank, line: `LV ${lvl.level} · ${xp} XP` }} />
          <p className="pathpage__hint">Drag to move · scroll or pinch to zoom · tap a star to open it</p>
        </div>
      ) : (
        <div className="pathlist page">
          {branchesOf(path).map((b) => {
            const list = skills.filter((s) => s.branch === b.id).sort((a, c) => a.tier - c.tier);
            return (
              <section key={b.id} className="pathlist__branch" aria-labelledby={`b-${b.id}`}>
                <div className="pathlist__head">
                  <h2 id={`b-${b.id}`}>{b.name}</h2>
                  <p>{b.blurb}</p>
                </div>
                <ol className="pathlist__skills">
                  {list.map((s) => {
                    const st = skillState(s, progress);
                    return (
                      <li key={s.id}>
                        <button type="button" className={`pathlist__skill is-${st}`} onClick={() => select(s.id)}>
                          <span className="pathlist__dot" aria-hidden="true" />
                          <span className="pathlist__nm">{s.name}</span>
                          <span className="pathlist__meta mono">
                            {TIERS[s.tier]} · {stepsDone(s, progress)}/{s.steps.length}
                          </span>
                          <span className="visually-hidden">, {st}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {open && (
          <>
            {!wide && (
              <motion.div
                key="scrim"
                className="drawer__scrim"
                onClick={close}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            )}
            <motion.aside
              key="drawer"
              className="drawer"
              aria-label={`${open.name} details`}
              {...drawer}
              {...sheet}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            >
              {!wide && <div className="drawer__grip" aria-hidden="true" onPointerDown={(e) => grip.start(e)} />}
              <SkillPanel key={open.id} skill={open} onClose={close} onSelect={select} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
