import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { TIERS } from '../data/paths';
import type { PathId } from '../data/types';
import { skillState, stepsDone, type SkillState } from '../lib/progression';
import { nodeRadius, type Scene } from '../lib/skillMap/draw';
import { layout } from '../lib/skillMap/layout';
import { MapView } from '../lib/skillMap/view';
import { useProgress } from '../store/progress';
import './SkillMap.css';

interface Props {
  path: PathId;
  selected?: string;
  onSelect: (id: string) => void;
  /** shown in the core of the map */
  core: { title: string; line: string };
}

/**
 * The skill tree. What you see is drawn on two canvases (see lib/skillMap), what you press or reach with the
 * keyboard are real buttons lying on top of the stars.
 */
export function SkillMap({ path, selected, onSelect, core }: Props) {
  const passed = useProgress((s) => s.passed);
  const credited = useProgress((s) => s.credited);
  const tree = useMemo(() => layout(path), [path]);
  const branchName = useMemo(() => new Map(tree.branches.map((b) => [b.id, b.name])), [tree]);
  const { title, line } = core;

  const scene = useMemo<Scene>(() => {
    const progress = { passed, credited };
    const states = new Map<string, SkillState>();
    const share = new Map<string, number>();
    for (const { skill } of tree.placed) {
      states.set(skill.id, skillState(skill, progress));
      share.set(skill.id, skill.steps.length ? stepsDone(skill, progress) / skill.steps.length : 0);
    }
    const counts = new Map(
      tree.branches.map((b) => {
        const all = tree.placed.filter((p) => p.skill.branch === b.id);
        return [b.id, `${all.filter((p) => states.get(p.skill.id) === 'mastered').length}/${all.length}`];
      }),
    );
    return { layout: tree, states, share, counts, selected, core: { title, line } };
  }, [tree, passed, credited, selected, title, line]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef<HTMLCanvasElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const view = useRef<MapView | null>(null);
  const shown = useRef<string | undefined>(undefined);
  const opened = useRef(false);

  useLayoutEffect(() => {
    const v = new MapView({ wrap: wrapRef.current!, map: mapRef.current!, live: liveRef.current!, links: linksRef.current! }, scene);
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
      shown.current = undefined;
      opened.current = false;
    };
    // made once; every later scene goes in through setScene
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => view.current?.setScene(scene), [scene]);

  // bring the selected skill into view; on the first screen (a link to a skill) without the ride there
  useEffect(() => {
    if (selected && selected !== shown.current) view.current?.showSkill(selected, opened.current ? 'glide' : 'jump');
    shown.current = selected;
    opened.current = true;
  }, [selected]);

  return (
    <div className="map" ref={wrapRef} role="group" aria-label={`${path === 'cali' ? 'Calisthenics' : 'Gymnastics'} skill map`}>
      <canvas className="map__canvas" ref={mapRef} aria-hidden="true" />
      <canvas className="map__canvas" ref={liveRef} aria-hidden="true" />
      <ul className="visually-hidden" aria-label="Branches">
        {tree.branches.map((b) => (
          <li key={b.id}>
            {b.name}: {scene.counts.get(b.id)} mastered
          </li>
        ))}
      </ul>
      <div className="map__links" ref={linksRef}>
        {tree.placed.map((p) => {
          const { id, name, branch, tier, steps } = p.skill;
          const st = scene.states.get(id)!;
          const r = nodeRadius(p) + 18;
          const done = Math.round(scene.share.get(id)! * steps.length);
          return (
            <button
              key={id}
              type="button"
              role="link"
              className={`node is-${st}`}
              data-skill={id}
              style={{ left: p.x - r, top: p.y - r, width: 2 * r, height: 2 * r }}
              aria-label={`${name}, ${branchName.get(branch)}, ${TIERS[tier]}, ${st}${st === 'active' ? `, ${done} of ${steps.length} steps` : ''}`}
              aria-current={selected === id || undefined}
              onClick={(e) => {
                // a click made by the keyboard or a screen reader has no presses to count
                if (e.detail && view.current?.wasDrag()) return;
                onSelect(id);
              }}
            />
          );
        })}
      </div>

      <div className="map__zoom">
        <button type="button" className="map__zbtn" onClick={() => view.current?.zoom(1.3)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className="map__zbtn" onClick={() => view.current?.zoom(1 / 1.3)} aria-label="Zoom out">
          −
        </button>
        <button type="button" className="map__zbtn" onClick={() => view.current?.showAll()} aria-label="Fit the whole map">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
          </svg>
        </button>
      </div>
    </div>
  );
}
