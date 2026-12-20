import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CREATORS, sourceUrl } from '../data/creators';
import { SKILLS } from '../data/skills';
import type { CreatorId, SourceRef } from '../data/types';
import './Sources.css';

interface Used {
  src: SourceRef;
  skills: { id: string; name: string; path: string }[];
}

/** videos shown per creator before "Show all" */
const PREVIEW = 12;

export function Sources() {
  const [expanded, setExpanded] = useState<Partial<Record<CreatorId, boolean>>>({});
  useEffect(() => {
    document.title = 'Sources and credits · Calym';
  }, []);

  const byCreator = useMemo(() => {
    const map = new Map<string, Used>();
    for (const s of SKILLS)
      for (const src of s.sources) {
        const key = `${src.creator}:${src.id}`;
        const u = map.get(key) ?? { src, skills: [] };
        if (!u.skills.some((k) => k.id === s.id)) u.skills.push({ id: s.id, name: s.name, path: s.path });
        map.set(key, u);
      }
    const out = {} as Record<CreatorId, Used[]>;
    for (const id of Object.keys(CREATORS) as CreatorId[])
      out[id] = [...map.values()].filter((u) => u.src.creator === id).sort((a, b) => b.skills.length - a.skills.length);
    return out;
  }, []);

  return (
    <div className="credits page">
      <header className="credits__head">
        <h1>Sources and credits</h1>
        <p>
          Calym is built from the free tutorials of three creators. We watched their videos, wrote down the progressions,
          targets and fixes they teach, and rewrote them in our own words as one course. Where they gave no number, we set a
          standard and mark it as ours on the skill. All credit for the methods goes to them. Watch the originals: they show
          far more than text can.
        </p>
      </header>

      <ul className="credits__creators">
        {Object.values(CREATORS).map((c) => (
          <li key={c.id} className="hud">
            <h2>{c.name}</h2>
            <p className="credits__handle mono">{c.handle}</p>
            <p>{c.focus}</p>
            <p className="credits__links">
              {c.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">
                  {l.label}
                </a>
              ))}
            </p>
            <p className="credits__count mono">{byCreator[c.id].length} videos used in skills</p>
          </li>
        ))}
      </ul>

      {(Object.keys(CREATORS) as CreatorId[]).map((id) =>
        byCreator[id].length ? (
          <section key={id} className="credits__list" aria-labelledby={`src-${id}`}>
            <h2 id={`src-${id}`}>Videos by {CREATORS[id].name}</h2>
            <p className="credits__sub">Sorted by how many skills use them.</p>
            <ul id={`src-list-${id}`}>
              {(expanded[id] ? byCreator[id] : byCreator[id].slice(0, PREVIEW)).map((u) => (
                <li key={u.src.id}>
                  <a href={sourceUrl({ ...u.src, t: undefined })} target="_blank" rel="noopener noreferrer">
                    {u.src.title}
                  </a>
                  <span className="credits__in">
                    {u.skills.map((k, i) => (
                      <span key={k.id}>
                        {i > 0 && ', '}
                        <Link to={`/${k.path}/${k.id}`}>{k.name}</Link>
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            {byCreator[id].length > PREVIEW && (
              <button
                type="button"
                className="btn btn--ghost credits__more"
                aria-expanded={!!expanded[id]}
                aria-controls={`src-list-${id}`}
                onClick={() => setExpanded((e) => ({ ...e, [id]: !e[id] }))}
              >
                {expanded[id] ? 'Show fewer' : `Show all ${byCreator[id].length} videos`}
              </button>
            )}
          </section>
        ) : null,
      )}

      <section className="credits__note">
        <h2>For the creators</h2>
        <p>
          If you are one of the creators and want something changed, credited differently or taken down, see the contact on
          the <Link to="/legal">legal page</Link>. We link to your videos and never re-host them.
        </p>
      </section>
    </div>
  );
}
