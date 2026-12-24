import { useMemo, useState, type ReactNode } from 'react';
import { doseOf, fmtTime, groupsOf, planSecs, type RoutineItem } from '../lib/beats';
import { usePlayer } from '../store/player';
import { Mannequin } from './Mannequin';
import { BreakPicker } from './Player';
import { Icon } from './Stage';
import './RoutineIntro.css';

interface Props {
  items: RoutineItem[];
  /** words on the start button, e.g. "Start the warm-up" */
  start: string;
  listTitle: string;
  /** colour of the start button (any CSS colour) */
  accent?: string;
  /** open the player, at a certain item if one is given */
  onStart: (item?: number) => void;
  /** something to show under the time */
  children?: ReactNode;
}

/** A routine before you start it: how long it takes, the start button, and every move in order. */
export function RoutineIntro({ items, start, listTitle, accent, onStart, children }: Props) {
  const { breakSecs, setBreak } = usePlayer();
  const groups = useMemo(() => groupsOf(items), [items]);
  const [shown, setShown] = useState(0);
  const at = items[Math.min(shown, items.length - 1)];
  const secs = planSecs(items, breakSecs);

  return (
    <div className="intro" style={accent ? ({ '--stage-c': accent } as React.CSSProperties) : undefined}>
      <div className="intro__card hud">
        <button type="button" className="intro__figure" onClick={() => onStart()} aria-label={start} tabIndex={-1}>
          <Mannequin motion={at.pose} muscles={{ primary: at.muscles }} size={300} controls={false} label={at.name} />
        </button>
        <div className="intro__go">
          <p className="intro__time">
            <span className="num">{Math.round(secs / 60)}</span> min
            <span className="intro__of">with breaks, {groups.length} moves</span>
          </p>
          <button type="button" className="btn btn--solid intro__start" onClick={() => onStart()}>
            <Icon name="play" />
            {start}
          </button>
          <BreakPicker value={breakSecs} onPick={setBreak} />
          <p className="intro__note">Each break shows the next move and how to do it before the clock starts.</p>
          {children}
        </div>
      </div>

      <section className="intro__moves" aria-label={listTitle}>
        <h2>{listTitle}</h2>
        <ol>
          {groups.map((g, i) => {
            const it = items[g.first];
            return (
              <li key={g.first}>
                <button type="button" onClick={() => onStart(g.first)} onMouseEnter={() => setShown(g.first)} onFocus={() => setShown(g.first)} aria-label={`Start at ${g.name}`}>
                  <span className="num">{i + 1}</span>
                  <span className="intro__name">{g.name}</span>
                  <span className="mono">{doseOf(it)}</span>
                  {it.how && <span className="intro__how">{it.how}</span>}
                </button>
              </li>
            );
          })}
        </ol>
        <p className="intro__note">Pick a move to start there. The whole routine takes {fmtTime(secs)}.</p>
      </section>
    </div>
  );
}
