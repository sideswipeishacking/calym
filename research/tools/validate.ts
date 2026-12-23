/**
 * Checks merged skill content against the tree and the site's vocabularies.
 *   node research/tools/validate.ts src/data/content/cali-push.json [more files…]
 * Exit code 1 and a list of problems if anything is off.
 */
import { readFileSync } from 'node:fs';
import { TREE } from '../../src/data/tree.ts';
import { MOTIONS } from '../../src/anim/motions/index.ts';
import { MUSCLES } from '../../src/data/muscles.ts';

const EQUIP = new Set(['none', 'floor-mat', 'wall', 'bar', 'low-bar', 'rings', 'parallettes', 'dip-bars', 'chair', 'box', 'band', 'trampoline', 'crash-mat', 'air-track', 'partner']);
const CREATORS = new Set(['gravitydefiancex', 'focusedlucas', 'yellowdude']);
const nodes = new Map(TREE.map((n) => [n.id, n]));
const problems: string[] = [];
const bad = (file: string, id: string, msg: string) => problems.push(`${file} · ${id}: ${msg}`);
const isStr = (v: unknown) => typeof v === 'string' && v.trim().length > 0;

for (const file of process.argv.slice(2)) {
  let data: Record<string, any>;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    problems.push(`${file}: not valid JSON (${(e as Error).message})`);
    continue;
  }
  for (const [id, c] of Object.entries(data)) {
    const node = nodes.get(id);
    if (!node) {
      bad(file, id, 'not a skill id in src/data/tree.ts');
      continue;
    }
    if (!isStr(c.summary)) bad(file, id, 'summary missing');
    for (const e of c.equipment ?? []) if (!EQUIP.has(e)) bad(file, id, `unknown equipment "${e}"`);
    for (const k of ['primary', 'secondary']) {
      if (!Array.isArray(c.muscles?.[k])) bad(file, id, `muscles.${k} must be an array`);
      for (const m of c.muscles?.[k] ?? []) if (!(m in MUSCLES)) bad(file, id, `unknown muscle "${m}"`);
    }
    if (!Array.isArray(c.steps) || c.steps.length < 2) bad(file, id, 'needs at least 2 steps');
    const stepIds = new Set<string>();
    (c.steps ?? []).forEach((s: any, i: number) => {
      const want = `${id}/${i + 1}`;
      if (s.id !== want) bad(file, id, `step ${i + 1} id should be "${want}" (got "${s.id}")`);
      stepIds.add(s.id);
      if (!isStr(s.name) || !isStr(s.how)) bad(file, id, `step ${i + 1} needs name and how`);
      const b = s.benchmark;
      if (!b || !['hold', 'reps', 'clean'].includes(b.kind)) bad(file, id, `step ${i + 1} benchmark.kind must be hold|reps|clean`);
      else {
        if (!(Number.isInteger(b.target) && b.target > 0)) bad(file, id, `step ${i + 1} benchmark.target must be a positive integer`);
        if (!(Number.isInteger(b.sets) && b.sets >= 1)) bad(file, id, `step ${i + 1} benchmark.sets must be an integer ≥ 1`);
        if (!['creator', 'calym'].includes(b.from)) bad(file, id, `step ${i + 1} benchmark.from must be creator|calym`);
      }
      if (s.pose !== undefined && !(s.pose in MOTIONS)) bad(file, id, `step ${i + 1} unknown motion "${s.pose}" (see src/anim/motions)`);
    });
    for (const f of c.faults ?? []) {
      if (!isStr(f.problem) || !isStr(f.cause) || !Array.isArray(f.fixes) || !f.fixes.length) bad(file, id, `fault "${f.problem}" needs problem, cause and fixes`);
      for (const x of f.fixes ?? []) if (!isStr(x.name)) bad(file, id, `fault "${f.problem}" has a fix without a name`);
      if (f.step !== undefined && !stepIds.has(f.step)) bad(file, id, `fault "${f.problem}" points to unknown step "${f.step}"`);
    }
    for (const d of c.conditioning ?? []) {
      if (!isStr(d.name) || !isStr(d.dose)) bad(file, id, `drill "${d.name}" needs name and dose`);
      for (const m of d.muscles ?? []) if (!(m in MUSCLES)) bad(file, id, `drill "${d.name}" unknown muscle "${m}"`);
      if (d.pose !== undefined && !(d.pose in MOTIONS)) bad(file, id, `drill "${d.name}" unknown motion "${d.pose}"`);
    }
    for (const s of c.sources ?? []) {
      if (!CREATORS.has(s.creator)) bad(file, id, `source creator "${s.creator}"`);
      if (!['yt', 'ig'].includes(s.platform)) bad(file, id, `source platform "${s.platform}"`);
      if (!isStr(s.id) || !isStr(s.title)) bad(file, id, 'source needs id and title');
      if (s.t !== undefined && s.t !== null && !/^\d{1,3}:\d\d$/.test(s.t)) bad(file, id, `source time "${s.t}" must be mm:ss`);
    }
    if (c.pose !== undefined && !(c.pose in MOTIONS)) bad(file, id, `full-skill motion "${c.pose}" unknown`);
    if (c.risk !== undefined && !['low', 'medium', 'high'].includes(c.risk)) bad(file, id, `risk "${c.risk}"`);
    for (const k of ['cues', 'safety']) if (c[k] !== undefined && !Array.isArray(c[k])) bad(file, id, `${k} must be an array`);
  }
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log('ok');
