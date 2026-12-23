import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RoutinePlayer } from '../components/RoutinePlayer';
import { TrainTabs } from '../components/TrainTabs';
import { STRETCH_ROUTINES, STRETCH_SOURCES, type StretchRoutine } from '../data/stretches';
import { CREATORS, sourceUrl } from '../data/creators';
import { routineMinutes, stretchItems } from '../lib/routines';
import { useProgress } from '../store/progress';
import './Train.css';
import './Stretch.css';

const RULES = [
  'Stretch warm muscles: after training, or after a few minutes of moving.',
  'Ease in until you feel a clear pull, about 6 out of 10. Never bounce.',
  'Breathe slowly and let each breath out take you a little deeper.',
  'Sharp, pinching or joint pain means stop and back off.',
];

export function Stretch() {
  const [id, setId] = useState<StretchRoutine['id']>(() => (new Date().getHours() >= 17 ? 'after' : 'daily'));
  const logStretch = useProgress((s) => s.logStretch);
  const stretches = useProgress((s) => s.stretches);
  const items = useMemo(() => stretchItems(id), [id]);
  const routine = STRETCH_ROUTINES.find((r) => r.id === id);

  useEffect(() => {
    document.title = 'Stretching · Calym';
  }, []);

  return (
    <div className="train page">
      <TrainTabs />
      <header className="train__head">
        <h1>Stretching</h1>
        <p>
          Two short follow-along routines. The daily one keeps your whole body moving well; the one after training brings down
          the muscles that bodyweight skills load most: wrists, shoulders, chest, lats, hips and legs.
        </p>
      </header>

      <div className="stretch__pick" role="group" aria-label="Choose a routine">
        {STRETCH_ROUTINES.map((r) => (
          <button key={r.id} type="button" className={`stretch__opt${r.id === id ? ' is-on' : ''}`} aria-pressed={r.id === id} onClick={() => setId(r.id)}>
            <span className="stretch__name">{r.name}</span>
            <span className="stretch__mins mono">{routineMinutes(r.id)} min</span>
            <span className="stretch__sum">{r.summary}</span>
          </button>
        ))}
      </div>

      {items.length > 0 ? (
        <RoutinePlayer
          key={id}
          items={items}
          accent="var(--pass)"
          listTitle={routine ? `${routine.name}: the stretches` : 'The stretches'}
          onFinish={logStretch}
          finished={
            <>
              <h2>Done. Nicely loose.</h2>
              <p>
                {stretches.length} stretching session{stretches.length === 1 ? '' : 's'} logged on this device.
              </p>
              <div className="train__go">
                <Link to="/train" className="btn btn--solid">
                  Build a workout
                </Link>
                <Link to="/warmup" className="btn btn--ghost">
                  Warm-up
                </Link>
              </div>
            </>
          }
        />
      ) : (
        <p className="stretch__empty">This routine has no stretches yet.</p>
      )}

      <section className="stretch__rules" aria-labelledby="sr-title">
        <h2 id="sr-title">How to stretch</h2>
        <ul>
          {RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      {STRETCH_SOURCES.length > 0 && (
        <section className="train__src" aria-labelledby="ss-title">
          <h2 id="ss-title">Where it comes from</h2>
          <p>The stretches follow what the creators show for flexibility and recovery, put into two fixed routines.</p>
          <ul>
            {STRETCH_SOURCES.map((s) => (
              <li key={s.id}>
                <a href={sourceUrl(s)} target="_blank" rel="noopener noreferrer">
                  {CREATORS[s.creator].name}: {s.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
