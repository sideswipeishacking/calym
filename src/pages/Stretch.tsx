import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Player } from '../components/Player';
import { RoutineIntro } from '../components/RoutineIntro';
import { TrainTabs } from '../components/TrainTabs';
import { STRETCH_ROUTINES, STRETCH_SOURCES, type StretchRoutine } from '../data/stretches';
import { CREATORS, sourceUrl } from '../data/creators';
import { planSecs } from '../lib/beats';
import { useFullView } from '../lib/full';
import { stretchItems } from '../lib/routines';
import { usePlayer } from '../store/player';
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
  const breakSecs = usePlayer((s) => s.breakSecs);
  const view = useFullView('go');
  const [from, setFrom] = useState(0);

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
            <span className="stretch__mins mono">{Math.round(planSecs(stretchItems(r.id), breakSecs) / 60)} min</span>
            <span className="stretch__sum">{r.summary}</span>
          </button>
        ))}
      </div>

      <RoutineIntro
        key={id}
        items={items}
        accent="var(--pass)"
        start="Start stretching"
        listTitle={routine ? `${routine.name}: the stretches` : 'The stretches'}
        onStart={(at = 0) => {
          setFrom(at);
          view.open();
        }}
      />
      {view.isOpen && (
        <Player
          title="Stretching"
          items={items}
          startAt={from}
          autoStart={view.pressed}
          accent="var(--pass)"
          onClose={view.close}
          onFinish={logStretch}
          finished={
            <>
              <h2>Done. Nicely loose.</h2>
              <p>
                {stretches.length} stretching session{stretches.length === 1 ? '' : 's'} logged on this device.
              </p>
              <div className="train__go">
                <Link to="/train" replace className="btn btn--solid">
                  Build a workout
                </Link>
                <button type="button" className="btn btn--ghost" onClick={view.close}>
                  Back to stretching
                </button>
              </div>
            </>
          }
        />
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
