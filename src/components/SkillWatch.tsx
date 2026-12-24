import { useEffect, useRef, useState } from 'react';
import { ALTERNATING, FIRST_LEG } from '../data/exercises';
import { MUSCLES } from '../data/muscles';
import type { Skill } from '../data/types';
import { clipOf, picksOf, samePick, type ClipPick } from '../lib/clips';
import { benchmarkLabel, currentStep, isMastered, skillState, type ProgressView } from '../lib/progression';
import { parseDose } from '../lib/workout';
import { Icon, IconButton, Stage } from './Stage';
import './SkillWatch.css';

interface Props {
  skill: Skill;
  progress: ProgressView;
  pick: ClipPick;
  onPick: (pick: ClipPick) => void;
  onClose: () => void;
  /** leave the full screen and go to the form for the current step */
  onLog: () => void;
}

const PACES = ['slow', 'slower', 'real'] as const;
const PACE_NAME = { slow: 'Slow', slower: 'Slower', real: 'Real speed' };
/** the menu fits beside the figure and the text */
/** the menu lies beside the figure; anywhere smaller it covers it, so it closes once you have picked something */
const beside = () => window.matchMedia('(min-width: 1100px) and (min-aspect-ratio: 11/10)').matches;
/** wide enough that the figure stays the main thing with the menu open */
const roomy = () => window.matchMedia('(min-width: 1400px) and (min-aspect-ratio: 11/10)').matches;

/** A skill on the full screen: its motion, how each step is done, and a menu with every step and drill. */
export function SkillWatch({ skill, progress, pick, onPick, onClose, onLog }: Props) {
  const [menu, setMenu] = useState(roomy);
  const [playing, setPlaying] = useState(true);
  const [pace, setPace] = useState<(typeof PACES)[number]>('slow');
  const [other, setOther] = useState(false);
  const list = useRef<HTMLOListElement>(null);

  const picks = picksOf(skill);
  const at = Math.max(0, picks.findIndex((p) => samePick(p, pick)));
  const clip = clipOf(skill, pick);
  const state = skillState(skill, progress);
  const cur = currentStep(skill, progress);
  const curIndex = cur ? skill.steps.indexOf(cur) : -1;
  const step = pick.kind === 'step' ? skill.steps[pick.index] : undefined;
  const drill = pick.kind === 'drill' ? skill.conditioning[pick.index] : undefined;
  const isDone = (i: number) => isMastered(skill, progress) || !!progress.passed[skill.steps[i].id];
  const oneSided = (step?.benchmark.perSide || (drill && parseDose(drill.dose).perSide)) && !ALTERNATING.has(clip.motion) && !FIRST_LEG[clip.motion];

  const kind = step
    ? `Step ${pick.kind === 'step' ? pick.index + 1 : ''} of ${skill.steps.length}${step === cur && state !== 'locked' ? ', your current step' : isDone(skill.steps.indexOf(step)) ? ', passed' : ''}`
    : drill
      ? 'Strength drill'
      : 'The full skill';
  const goal = step ? `Goal: ${benchmarkLabel(step.benchmark)}` : drill ? drill.dose : undefined;
  const how = step ? step.how : drill ? drill.why : skill.summary;
  const faults = step ? skill.faults.filter((f) => f.step === step.id) : [];
  const cues = drill ? [] : skill.cues;

  const go = (p: ClipPick) => {
    setOther(false);
    setPlaying(true);
    onPick(p);
  };
  const turn = (by: number) => picks[at + by] && go(picks[at + by]);
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') turn(1);
    else if (e.key === 'ArrowLeft') turn(-1);
    else if (e.key === ' ' && !(e.target as Element).closest?.('button, a, summary')) setPlaying((p) => !p);
    else return;
    e.preventDefault();
  };

  // the menu follows along when you page through the steps
  useEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [at, menu]);

  return (
    <Stage
      label={`${skill.name}: watch every step`}
      path={skill.path}
      className="watch"
      onEscape={() => (menu && !beside() ? setMenu(false) : onClose())}
      onKeyDown={keys}
      figure={{
        motion: clip.motion,
        muscles: clip.muscles,
        mirror: other,
        paused: !playing,
        pace,
        label: clip.label,
      }}
      top={
        <div className="stage__bar">
          <IconButton label="Close full screen" icon="close" onClick={onClose} />
          <p className="stage__where">
            <span>{skill.name}</span>
            <span className="watch__steps" aria-label={`${skill.steps.filter((_, i) => isDone(i)).length} of ${skill.steps.length} steps passed`}>
              {skill.steps.map((s, i) => (
                <i key={s.id} className={`${isDone(i) ? 'is-done' : ''}${i === curIndex && state !== 'locked' ? ' is-current' : ''}${pick.kind === 'step' && pick.index === i ? ' is-shown' : ''}`} />
              ))}
            </span>
          </p>
          <button
            type="button"
            className="btn btn--ghost watch__speed"
            onClick={() => setPace(PACES[(PACES.indexOf(pace) + 1) % PACES.length])}
            aria-label={`Speed: ${PACE_NAME[pace].toLowerCase()}. Change speed`}
          >
            {PACE_NAME[pace]}
          </button>
          <button type="button" className="btn btn--ghost watch__menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <Icon name="list" />
            All steps
          </button>
        </div>
      }
      menu={{
        title: 'All steps',
        open: menu,
        onClose: () => setMenu(false),
        content: (
          <ol className="stage__list watch__list" ref={list}>
            {picks.map((p) => {
              const c = clipOf(skill, p);
              const on = samePick(p, pick);
              const done = p.kind === 'step' && isDone(p.index);
              const now = p.kind === 'step' && p.index === curIndex && state !== 'locked';
              return (
                <li key={`${p.kind}${p.kind === 'full' ? '' : p.index}`} className={`${on ? 'is-current' : ''}${done ? ' is-done' : ''}${now ? ' is-now' : ''}`}>
                  {p.kind === 'drill' && p === picks.find((x) => x.kind === 'drill') && <span className="stage__block">Strength drills</span>}
                  <button
                    type="button"
                    aria-current={on ? 'true' : undefined}
                    onClick={() => {
                      go(p);
                      if (!beside()) setMenu(false);
                    }}
                  >
                    <span className="num" aria-hidden="true">
                      {p.kind === 'step' ? (done ? '✓' : p.index + 1) : p.kind === 'full' ? '★' : '+'}
                    </span>
                    <span>
                      {p.kind === 'full' ? 'The full skill' : c.name}
                      {now && <span className="watch__now">Your current step</span>}
                      {p.kind === 'drill' && <span className="watch__dose">{skill.conditioning[p.index].dose}</span>}
                      {done && <span className="visually-hidden">, passed</span>}
                    </span>
                    <span className="mono">{p.kind === 'step' && benchmarkLabel(skill.steps[p.index].benchmark)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        ),
      }}
    >
      <div className="watch__info" key={at}>
        <div className="stage__names">
          <p className="stage__kind">{kind}</p>
          <h2 aria-live="polite">{clip.name}</h2>
          {goal && <p className="stage__dose">{goal}</p>}
        </div>
        {how && <p className="stage__how">{how}</p>}
        {step?.benchmark.note && <p className="stage__why">{step.benchmark.note}</p>}

        <div className="stage__controls">
          <IconButton label="Previous motion" icon="prev" onClick={() => turn(-1)} disabled={at === 0} />
          <IconButton label={playing ? 'Pause' : 'Play'} icon={playing ? 'pause' : 'play'} onClick={() => setPlaying((p) => !p)} data-autofocus />
          <IconButton label="Next motion" icon="next" onClick={() => turn(1)} disabled={at === picks.length - 1} />
          {oneSided && (
            <button type="button" className="btn btn--ghost stage__more" aria-pressed={other} onClick={() => setOther((o) => !o)}>
              Other side
            </button>
          )}
          {step && step === cur && state !== 'locked' && (
            <button type="button" className="btn btn--solid stage__main" onClick={onLog}>
              Log attempt
            </button>
          )}
        </div>

        {(faults.length > 0 || cues.length > 0 || clip.muscles.primary.length > 0) && (
          <details className="watch__more">
            <summary>{faults.length > 0 ? 'Mistakes, cues and muscles' : cues.length > 0 ? 'Cues and muscles' : 'Muscles'}</summary>
            {faults.map((f, i) => (
              <div key={i} className="watch__fault">
                <h3>{f.problem}</h3>
                <p>{f.cause}</p>
                <ul>
                  {f.fixes.map((x, j) => (
                    <li key={j}>
                      {x.name}
                      {x.dose && <span className="mono"> {x.dose}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {cues.length > 0 && (
              <ul className="cues">
                {cues.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            )}
            <p className="watch__muscles">Works {clip.muscles.primary.map((m) => (MUSCLES[m]?.name ?? m).toLowerCase()).join(', ')}.</p>
          </details>
        )}
      </div>
    </Stage>
  );
}
