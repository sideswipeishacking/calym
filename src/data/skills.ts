import { TREE, type TreeNode } from './tree';
import type { PathId, Skill } from './types';

/** Teaching content per skill id, merged from the creator videos (see research/extract). */
export type SkillContent = Partial<Omit<Skill, 'id' | 'path' | 'branch' | 'tier' | 'name' | 'prereqs'>>;

const files = import.meta.glob<Record<string, SkillContent>>('./content/*.json', { eager: true, import: 'default' });
const CONTENT: Record<string, SkillContent> = Object.assign({}, ...Object.values(files));

function build(node: TreeNode): Skill {
  const c = CONTENT[node.id] ?? {};
  const steps =
    c.steps && c.steps.length > 0
      ? c.steps.map((s, i) => ({ ...s, id: s.id || `${node.id}/${i + 1}` }))
      : [
          {
            id: `${node.id}/1`,
            name: node.name,
            how: 'Perform the full skill with clean form.',
            benchmark: { kind: 'clean' as const, target: 3, sets: 1, from: 'calym' as const },
          },
        ];
  return {
    id: node.id,
    path: node.path,
    branch: node.branch,
    tier: node.tier,
    name: node.name,
    aka: c.aka ?? node.aka,
    summary: c.summary ?? '',
    prereqs: node.prereqs,
    equipment: c.equipment ?? [],
    muscles: c.muscles ?? { primary: [], secondary: [] },
    steps,
    faults: c.faults ?? [],
    cues: c.cues ?? [],
    safety: c.safety ?? [],
    conditioning: c.conditioning ?? [],
    sources: c.sources ?? [],
    // the content file's full-skill motion wins over the tree's
    pose: c.pose ?? node.pose,
    risk: c.risk ?? node.risk ?? 'low',
  };
}

export const SKILLS: Skill[] = TREE.map(build);

const BY_ID = new Map(SKILLS.map((s) => [s.id, s]));
export const skillById = (id: string) => BY_ID.get(id);
export const skillsOf = (path: PathId) => SKILLS.filter((s) => s.path === path);

/** dev-time sanity: every prereq must exist */
if (import.meta.env.DEV) {
  for (const s of SKILLS) for (const p of s.prereqs) if (!BY_ID.has(p)) console.warn(`[calym] ${s.id} needs unknown prereq ${p}`);
}
