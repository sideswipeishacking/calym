import { pathToFileURL } from 'node:url'
import type { Plugin } from 'vite'
import type { Motion } from './src/anim/types.ts'

type Value = number | number[] | boolean | undefined
type Keyframe = Record<string, Value>

const round = (v: Value, digits: number): Value =>
  typeof v === 'number' ? Number(v.toFixed(digits)) : Array.isArray(v) ? v.map((n) => Number(n.toFixed(digits))) : v

/**
 * The same motion in fewer characters: a channel that does not change is left out, because the timeline
 * carries it over from the previous key anyway. Rounded to 0.01 mm and 0.001 degrees.
 */
function compact(m: Motion, rest: Record<string, Value>): Motion {
  const carried: Record<string, string> = {}
  for (const c in rest) carried[c] = JSON.stringify(rest[c])
  const keys = [...m.keys]
    .sort((a, b) => a.t - b.t)
    .map((key) => {
      const out: Keyframe = {}
      for (const [c, raw] of Object.entries(key as unknown as Keyframe)) {
        const v = round(raw, c in rest && c !== 'pos' ? 3 : 5)
        const s = JSON.stringify(v)
        if (v === undefined || carried[c] === s) continue
        if (c in rest) carried[c] = s
        out[c] = v
      }
      return out
    })
  // `still` counts keys in the order they were written, and that order must not change
  if (m.keys.some((k, i) => i > 0 && k.t < m.keys[i - 1].t)) throw new Error(`${m.id}: keys are not in time order`)
  return { ...m, keys: keys as unknown as Motion['keys'] }
}

/**
 * Most motions work out their hand and foot contacts in code, which takes seconds for the whole library.
 * A build does that once and ships the results; each motion is unpacked when a figure first shows it.
 * The dev server keeps using the source files directly.
 */
export const bakedMotions = (): Plugin => ({
  name: 'calym-baked-motions',
  apply: 'build',
  enforce: 'pre',
  async load(id) {
    if (!/\/src\/anim\/motions\/index\.ts$/.test(id.replace(/\\/g, '/'))) return null
    const { MOTIONS } = (await import(pathToFileURL(id).href)) as { MOTIONS: Record<string, Motion> }
    const { REST } = (await import(new URL('../timeline.ts', pathToFileURL(id)).href)) as { REST: Record<string, Value> }
    const packed = Object.fromEntries(
      Object.values(MOTIONS).map((m) => [
        m.id,
        JSON.stringify(compact(m, REST), (_, v: unknown) => (typeof v === 'number' ? Number(v.toFixed(5)) : v)),
      ]),
    )
    return {
      code: `const PACKED = ${JSON.stringify(packed)};
const made = new Map();
export const MOTION_IDS = Object.keys(PACKED);
export const hasMotion = (id) => !!id && Object.hasOwn(PACKED, id);
export const getMotion = (id) => {
  const key = hasMotion(id) ? id : 'stand';
  if (!made.has(key)) made.set(key, JSON.parse(PACKED[key]));
  return made.get(key);
};`,
      map: null,
      moduleSideEffects: false,
    }
  },
})
