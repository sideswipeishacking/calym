import { branchesOf } from '../../data/paths';
import { skillsOf } from '../../data/skills';
import type { PathId, Skill } from '../../data/types';

export const R0 = 186; // radius of the foundation ring
export const RS = 96; // distance between tier rings
export const RMAX = R0 + 6 * RS;
const MIN_GAP = 74; // px between neighbouring nodes on a ring

export interface Placed {
  skill: Skill;
  x: number;
  y: number;
  r: number;
  a: number; // degrees
}

export interface Edge {
  id: string;
  from: string;
  to: string;
  line: Path2D;
  length: number;
  /** joins two branches */
  cross: boolean;
}

export type Layout = ReturnType<typeof layout>;

export const rad = (d: number) => (d * Math.PI) / 180;
export const polar = (r: number, a: number) => ({ x: r * Math.sin(rad(a)), y: -r * Math.cos(rad(a)) });

/** where every star and link sits, in map units around the core */
export function layout(path: PathId) {
  const branches = branchesOf(path);
  const sector = 360 / branches.length;
  const skills = skillsOf(path);
  const placed = new Map<string, Placed>();

  for (let tier = 0; tier <= 6; tier++) {
    const r = R0 + tier * RS;
    for (const b of branches) {
      const group = skills.filter((s) => s.branch === b.id && s.tier === tier);
      if (!group.length) continue;
      // keep children near their parents to limit crossings
      const pull = (s: Skill) => {
        const ps = s.prereqs.map((p) => placed.get(p)).filter((p): p is Placed => !!p && p.skill.branch === b.id);
        if (!ps.length) return b.angle;
        return ps.reduce((acc, p) => acc + p.a, 0) / ps.length;
      };
      group.sort((s1, s2) => pull(s1) - pull(s2));
      const gapDeg = (MIN_GAP / r) * (180 / Math.PI);
      // stay a full gap away from the neighbouring branch as well as from siblings
      const width = Math.max(0, Math.min(sector - gapDeg, sector * 0.78, (group.length - 1) * gapDeg));
      // when a ring is too crowded to keep the full gap, stagger every other star outwards
      const crowded = group.length > 1 && width / (group.length - 1) < gapDeg * 0.98;
      group.forEach((s, i) => {
        const a = b.angle + (group.length === 1 ? 0 : -width / 2 + (width * i) / (group.length - 1));
        const ri = crowded && i % 2 === 1 ? r + RS * 0.42 : r;
        const p = polar(ri, a);
        placed.set(s.id, { skill: s, x: p.x, y: p.y, r: ri, a });
      });
    }
  }

  // edges follow the orbit: interpolate in polar space so cross-branch links curve around the core
  const edges: Edge[] = [];
  for (const p of placed.values()) {
    for (const pre of p.skill.prereqs) {
      const q = placed.get(pre);
      if (!q) continue;
      let da = p.a - q.a;
      while (da > 180) da -= 360;
      while (da < -180) da += 360;
      const n = Math.max(2, Math.ceil(Math.abs(da) / 6));
      const line = new Path2D();
      line.moveTo(q.x, q.y);
      let length = 0;
      let last = { x: q.x, y: q.y };
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const e = t * t * (3 - 2 * t);
        const pt = polar(q.r + (p.r - q.r) * t, q.a + da * e);
        line.lineTo(pt.x, pt.y);
        length += Math.hypot(pt.x - last.x, pt.y - last.y);
        last = pt;
      }
      edges.push({ id: `${pre}>${p.skill.id}`, from: pre, to: p.skill.id, line, length, cross: q.skill.branch !== p.skill.branch });
    }
  }
  return { path, branches, sector, placed: [...placed.values()], edges };
}

/** split long names over two lines at the space closest to the middle */
export function wrap(name: string): string[] {
  if (name.length <= 15) return [name];
  const mid = name.length / 2;
  let best = -1;
  for (let i = 0; i < name.length; i++) if (name[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? [name] : [name.slice(0, best), name.slice(best + 1)];
}
