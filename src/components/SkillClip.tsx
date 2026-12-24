import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { MUSCLES } from '../data/muscles';
import type { MuscleId, Skill } from '../data/types';
import { clipOf, samePick, type ClipPick } from '../lib/clips';
import { BodyMap } from './BodyMap';
import { Mannequin } from './Mannequin';

/** height of the docked figure: a bit over a third of the panel, within limits */
const dockHeight = (panelHeight: number) => Math.min(272, Math.max(168, Math.round(panelHeight * 0.37)));
/** everything in the dock that is not the figure: the title line, gaps and padding */
const DOCK_CHROME = 68;

interface Props {
  skill: Skill;
  /** index of the visitor's current step, -1 once the skill is mastered */
  current: number;
  /** what the visitor chose to watch; null shows the current step */
  pick: ClipPick | null;
  /** keep the figure in view while the page scrolls (the clip was chosen further down) */
  held: boolean;
  /** goes up each time the visitor chooses a clip, so it plays from the start */
  replay: number;
  focus: MuscleId | null;
  onPick: (pick: ClipPick | null) => void;
  /** let go of a held clip */
  onStop: () => void;
}

/**
 * The top of a skill page: the 3D figure, the muscles it uses, and a bar to choose which step it shows.
 * While a clip is held, the figure docks at the top of the scrolling panel in a smaller size.
 * The space it leaves behind stays the same height, so nothing below it moves.
 */
export function SkillClip({ skill, current, pick, held, replay, focus, onPick, onStop }: Props) {
  const viz = useRef<HTMLDivElement>(null);
  const [dock, setDock] = useState<{ height: number; rest: number } | null>(null);

  useLayoutEffect(() => {
    const el = viz.current;
    const panel = el?.parentElement;
    const root = panel?.parentElement;
    const next = el?.nextElementSibling;
    if (!held || !el || !panel || !root || !next) return;
    let docked = false;
    let live = true;
    const undock = () => {
      docked = false;
      panel.style.removeProperty('--dock');
      setDock(null);
    };
    const update = () => {
      if (!live) return;
      const height = dockHeight(root.clientHeight);
      // where the figure's full-size box ends, measured from what follows it: that never moves
      const end = next.getBoundingClientRect().top - root.getBoundingClientRect().top - (parseFloat(getComputedStyle(panel).rowGap) || 0);
      if (end > height) {
        if (docked) undock();
      } else if (!docked) {
        docked = true;
        // keeps focused and scrolled-to controls below the dock (see SkillPanel.css)
        panel.style.setProperty('--dock', `${height + 12}px`);
        setDock({ height, rest: el.getBoundingClientRect().height - height });
      }
    };
    let width = panel.clientWidth;
    let height = root.clientHeight;
    const ro = new ResizeObserver(() => {
      if (panel.clientWidth === width && root.clientHeight === height) return;
      width = panel.clientWidth;
      height = root.clientHeight;
      // the full size may have changed too, so measure it again
      undock();
      requestAnimationFrame(update);
    });
    ro.observe(panel);
    ro.observe(root);
    root.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      live = false;
      ro.disconnect();
      root.removeEventListener('scroll', update);
      undock();
    };
  }, [held]);

  const base: ClipPick = current >= 0 ? { kind: 'step', index: current } : { kind: 'full' };
  const showing = pick ?? base;
  const clip = clipOf(skill, showing);
  // choosing what is shown by default anyway goes back to following your progress
  const choose = (p: ClipPick) => onPick(samePick(p, base) ? null : p);

  return (
    <div
      ref={viz}
      className={`panel__viz${held ? ' is-held' : ''}${dock ? ' is-docked' : ''}`}
      style={dock ? ({ height: dock.height, marginBottom: dock.rest } as CSSProperties) : undefined}
    >
      <div className="panel__now">
        <p aria-live="polite">
          <span className="panel__now-name" title={clip.name}>
            {clip.name}
          </span>
          <span className="panel__now-meta mono">{clip.meta}</span>
        </p>
        {held && (
          <button type="button" className="panel__stop" onClick={onStop} aria-label="Close preview">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 3l10 10M13 3 3 13" />
            </svg>
          </button>
        )}
      </div>

      <div className="panel__figure">
        <Mannequin motion={clip.motion} muscles={clip.muscles} size={dock ? dock.height - DOCK_CHROME : 270} label={clip.label} replay={replay} />
      </div>
      <div className="panel__body">
        <BodyMap primary={skill.muscles.primary} secondary={skill.muscles.secondary} focus={focus} compact />
        <ul className="panel__muscles" aria-label="Muscles used">
          {skill.muscles.primary.map((m) => (
            <li key={m} className="is-primary">
              {MUSCLES[m]?.name ?? m}
            </li>
          ))}
          {skill.muscles.secondary.map((m) => (
            <li key={m}>{MUSCLES[m]?.name ?? m}</li>
          ))}
        </ul>
      </div>

      <div className="panel__pick" role="group" aria-label="Choose a step to watch">
        {skill.steps.map((st, i) => (
          <button
            key={st.id}
            type="button"
            className={i === current ? 'is-current' : undefined}
            aria-pressed={showing.kind === 'step' && showing.index === i}
            aria-label={`Step ${i + 1}: ${st.name}${i === current ? ', your current step' : ''}`}
            title={st.name}
            onClick={() => choose({ kind: 'step', index: i })}
          >
            {i + 1}
          </button>
        ))}
        <button type="button" className="panel__pick-full" aria-pressed={showing.kind === 'full'} onClick={() => choose({ kind: 'full' })}>
          Full skill
        </button>
      </div>
    </div>
  );
}

interface PlayProps {
  /** what the clip shows, e.g. "Step 3: Tuck hold" */
  label: string;
  playing: boolean;
  onToggle: (e: MouseEvent<HTMLButtonElement>) => void;
}

/** The play button on a step or drill: shows its clip in the figure, press again to stop. */
export function PlayClip({ label, playing, onToggle }: PlayProps) {
  return (
    <button type="button" className="playclip" aria-pressed={playing} aria-label={`Watch ${label}`} title="Watch" onClick={onToggle}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {playing ? (
          <rect x="4" y="4" width="8" height="8" rx="1" />
        ) : (
          <path d="M4.5 2.6v10.8a.6.6 0 0 0 .9.5l8.6-5.4a.6.6 0 0 0 0-1L5.4 2.1a.6.6 0 0 0-.9.5Z" />
        )}
      </svg>
    </button>
  );
}
