/**
 * Checks exercise animations numerically, no browser needed.
 *   node research/tools/motion-check.ts              every motion
 *   node research/tools/motion-check.ts pushup dip   only these ids (or a prefix ending in *)
 *   node research/tools/motion-check.ts --json ...   machine-readable
 *   node research/tools/motion-check.ts --file=steps-flip   every motion of one library file, loading only that file
 *   node research/tools/motion-check.ts --part=2/6   the second sixth of the library (run the parts side by side)
 * Flags: sinking into the floor or a prop (mats give a little), pinned parts that cannot reach their pins,
 * snaps, loop seams, hands turned a way the forearm cannot follow (twist left at the wrist).
 * Exit code 1 if any motion fails.
 */
import type { Motion } from '../../src/anim/types.ts';
import { Performer } from '../../src/anim/performer.ts';

const args = process.argv.slice(2);
const json = args.includes('--json');
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const file = opt('file');
// one file at a time stays usable while another one is being edited
const MOTIONS: Record<string, Motion> = file
  ? Object.fromEntries(
      Object.values((await import(`../../src/anim/motions/${file}.ts`)) as Record<string, unknown>)
        .filter((v): v is Motion[] => Array.isArray(v) && Array.isArray(v[0]?.keys))
        .flat()
        .map((m) => [m.id, m]),
    )
  : (await import('../../src/anim/motions/index.ts')).MOTIONS;
const [part, parts] = (opt('part') ?? '1/1').split('/').map(Number);
const wanted = args.filter((a) => !a.startsWith('--'));
const ids = Object.keys(MOTIONS).filter((id) => !wanted.length || wanted.some((w) => (w.endsWith('*') ? id.startsWith(w.slice(0, -1)) : id === w))).filter((_, i) => i % parts === part - 1);
if (!ids.length) {
  console.log(`no motion matches ${wanted.join(' ')}`);
  process.exit(1);
}

// limits: sinking into the floor or a prop, IK miss, snap (fast flips are allowed more), loop seam, wrist twist (degrees)
const LIMIT = { sink: 0.02, miss: 0.03, pop: 450, popFast: 900, seam: 0.5, wrist: 30 };
const perf = new Performer();
const rows: Record<string, unknown>[] = [];
let failed = 0;
for (const id of ids) {
  const m = MOTIONS[id];
  perf.load(m);
  const d = perf.diagnostics();
  const fast = (m.keys.some((k) => k.air) ?? false) || Math.max(...m.keys.map((k) => Math.abs(k.rot?.[1] ?? 0) + Math.abs(k.rot?.[2] ?? 0) + Math.abs(k.rot?.[3] ?? 0))) >= 300;
  const problems: string[] = [];
  if (d.sink.d > LIMIT.sink) problems.push(`${d.sink.part} ${Math.round(d.sink.d * 100)} cm into ${d.sink.into} at ${d.sink.t}s`);
  if (d.miss.d > LIMIT.miss) problems.push(`${d.miss.limb} misses its pin by ${Math.round(d.miss.d * 100)} cm at ${d.miss.t}s`);
  if (d.pop.a > (fast ? LIMIT.popFast : LIMIT.pop)) problems.push(`snap: ${d.pop.part} ${d.pop.a} m/s² at ${d.pop.t}s`);
  if (d.seam > LIMIT.seam) problems.push(`loop seam ${d.seam} (last key should equal the first)`);
  if (d.wrist.d > LIMIT.wrist) problems.push(`${d.wrist.limb} wrist twisted ${d.wrist.d}° at ${d.wrist.t}s (the hand points a way the forearm cannot turn: change the arm's sh rotation, pr or the pin's turn)`);
  const keysSorted = m.keys.every((k, i) => i === 0 || k.t > m.keys[i - 1].t + (m.keys[i - 1].hold ?? 0) - 1e-9);
  if (!keysSorted) problems.push('keys must be in time order and the next key must come after t + hold');
  if (m.still !== undefined && !m.keys[m.still]) problems.push(`still ${m.still} is not a key index`);
  if (m.placeholder) problems.push('placeholder: still to be written');
  if (problems.length) failed++;
  rows.push({ id, ok: !problems.length, duration: d.duration, lowest: d.lowest, sink: d.sink, miss: d.miss, pop: d.pop, seam: d.seam, wrist: d.wrist, problems });
}

if (json) console.log(JSON.stringify(rows, null, 1));
else {
  for (const r of rows) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${String(r.id).padEnd(26)} ${(r.problems as string[]).join('; ')}`);
  console.log(`\n${ids.length - failed}/${ids.length} motions pass`);
}
process.exit(failed ? 1 : 0);
