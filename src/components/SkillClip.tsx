import { MUSCLES } from '../data/muscles';
import type { MuscleId, Skill } from '../data/types';
import { clipOf, samePick, type ClipPick } from '../lib/clips';
import { BodyMap } from './BodyMap';
import { Mannequin } from './Mannequin';
import { Icon } from './Stage';

interface Props {
  skill: Skill;
  /** index of the visitor's current step, -1 once the skill is mastered */
  current: number;
  pick: ClipPick;
  focus: MuscleId | null;
  onPick: (pick: ClipPick) => void;
  /** open the full-screen view at the clip shown here */
  onWatch: () => void;
}

/** The top of a skill page: the 3D figure, the muscles it uses, and a bar to choose which step it shows. */
export function SkillClip({ skill, current, pick, focus, onPick, onWatch }: Props) {
  const clip = clipOf(skill, pick);
  return (
    <div className="panel__viz">
      <p className="panel__now" aria-live="polite">
        <span className="panel__now-name" title={clip.name}>
          {clip.name}
        </span>
        <span className="panel__now-meta mono">{clip.meta}</span>
      </p>

      <div className="panel__figure">
        <Mannequin motion={clip.motion} muscles={clip.muscles} size={270} controls={false} label={clip.label} />
        {/* the whole picture opens it for a finger or mouse; the button below does the same with words */}
        <button type="button" className="panel__tap" onClick={onWatch} tabIndex={-1} aria-hidden="true" />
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
            aria-pressed={pick.kind === 'step' && pick.index === i}
            aria-label={`Step ${i + 1}: ${st.name}${i === current ? ', your current step' : ''}`}
            title={st.name}
            onClick={() => onPick({ kind: 'step', index: i })}
          >
            {i + 1}
          </button>
        ))}
        <button type="button" className="panel__pick-full" aria-pressed={samePick(pick, { kind: 'full' })} onClick={() => onPick({ kind: 'full' })}>
          Full skill
        </button>
      </div>

      <button type="button" className="btn btn--solid panel__watch" onClick={onWatch}>
        <Icon name="full" />
        Watch full screen
      </button>
    </div>
  );
}

/** The play button on a step or drill: opens its clip on the full screen. `label` is e.g. "Step 3: Tuck hold". */
export function PlayClip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="playclip" aria-label={`Watch ${label}`} title="Watch full screen" onClick={onClick}>
      <Icon name="play" />
    </button>
  );
}
