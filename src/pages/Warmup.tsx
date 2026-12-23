import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { RoutinePlayer } from '../components/RoutinePlayer';
import { TrainTabs } from '../components/TrainTabs';
import { WARMUP_SOURCES } from '../data/warmup';
import { warmupItems } from '../lib/routines';
import { CREATORS, sourceUrl } from '../data/creators';
import { useProgress } from '../store/progress';
import './Train.css';

export function Warmup() {
  const logWarmup = useProgress((s) => s.logWarmup);
  const warmups = useProgress((s) => s.warmups);
  const items = useMemo(() => warmupItems(), []);

  useEffect(() => {
    document.title = 'Warm-up · Calym';
  }, []);

  const today = new Date().toDateString();
  const doneToday = warmups.some((w) => new Date(w).toDateString() === today);

  return (
    <div className="train page">
      <TrainTabs />
      <header className="train__head">
        <h1>The 5-minute warm-up</h1>
        <p>
          Ten moves, thirty seconds each, the same before every calisthenics or gymnastics session. It raises your temperature,
          takes every joint you are about to load through its range, and switches on the shoulders and core.
        </p>
        {doneToday && <p className="train__note">You already warmed up today on this device.</p>}
      </header>

      <RoutinePlayer
        items={items}
        listTitle="The ten moves"
        onFinish={logWarmup}
        finished={
          <>
            <h2>Warm. Go train.</h2>
            <p>
              {warmups.length} warm-up{warmups.length === 1 ? '' : 's'} logged on this device.
            </p>
            <div className="train__go">
              <Link to="/train" className="btn btn--solid">
                Build a workout
              </Link>
              <Link to="/cali" className="btn btn--ghost">
                Calisthenics tree
              </Link>
              <Link to="/gym" className="btn btn--ghost">
                Gymnastics tree
              </Link>
            </div>
          </>
        }
      />

      <section className="train__src" aria-labelledby="ws-title">
        <h2 id="ws-title">Where it comes from</h2>
        <p>The moves are the ones the creators use before their own sessions, put into one fixed order.</p>
        <ul>
          {WARMUP_SOURCES.map((s) => (
            <li key={s.id}>
              <a href={sourceUrl(s)} target="_blank" rel="noopener noreferrer">
                {CREATORS[s.creator].name}: {s.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
