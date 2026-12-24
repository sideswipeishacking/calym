/**
 * The solid things a body can rest on or bump into, as plain math (no three.js), shared by the performer
 * (pins with y: 'surface') and the motion checker (nothing may sink into the floor or a prop).
 * Shapes match props.ts.
 */
import type { PropSpec } from './types';

/** default sizes in metres (props.ts draws the same shapes) */
export const MAT = { w: 1.3, d: 2, h: 0.2 };
export const BOX = { w: 0.5, d: 0.45, h: 0.45 };
export const WEDGE = { w: 1.0, d: 1.6, h: 0.35 };
export const BENCH = { h: 0.45, w: 0.3, d: 1.2, pad: 0.07 };
export const ROLL = { r: 0.2, len: 1.2 };
/** trampoline bed radius, and how far it may stretch down */
export const BED = { r: 1.35, give: 0.32 };
export const BOSU = { r: 0.32, base: 0.025, dome: 0.22 };

/** height of a wedge's sloping top at (x, z), or −Infinity beside it (h at the high edge, 0 at the opposite one) */
function wedgeTop(s: Extract<PropSpec, { kind: 'wedge' }>, x: number, z: number) {
  const d = s.d ?? WEDGE.d;
  const w = s.w ?? WEDGE.w;
  const h = s.h ?? WEDGE.h;
  const high = s.high ?? '-z';
  const dx = x - (s.x ?? 0);
  const dz = z - (s.z ?? 0);
  // distance from the middle toward the low edge, and across the slope
  const along = (high[1] === 'z' ? dz : dx) * (high[0] === '-' ? 1 : -1);
  const across = high[1] === 'z' ? dx : dz;
  if (Math.abs(along) > d / 2 || Math.abs(across) > w / 2) return -Infinity;
  return h * (0.5 - along / d);
}

/** height of the top of a roll lying on the floor at (x, z), or −Infinity beside it */
function rollTop(s: Extract<PropSpec, { kind: 'roll' }>, x: number, z: number) {
  const r = s.r ?? ROLL.r;
  const dx = x - (s.x ?? 0);
  const dz = z - (s.z ?? 0);
  const across = s.along === 'z' ? dx : dz;
  const along = s.along === 'z' ? dz : dx;
  if (Math.abs(across) > r || Math.abs(along) > (s.len ?? ROLL.len) / 2) return -Infinity;
  return r + Math.sqrt(r * r - across * across);
}

const onBed = (s: Extract<PropSpec, { kind: 'trampoline' }>, x: number, z: number) => Math.hypot(x - (s.x ?? 0), z - (s.z ?? 0)) < BED.r;

function bosuTop(s: Extract<PropSpec, { kind: 'bosu' }>, x: number, z: number) {
  const r = Math.hypot(x - (s.x ?? 0), z - (s.z ?? 0));
  if (r > BOSU.r) return -Infinity;
  if (s.flip) return BOSU.base + BOSU.dome;
  return BOSU.base + BOSU.dome * Math.sqrt(1 - (r / BOSU.r) ** 2);
}

export function benchBox(s: Extract<PropSpec, { kind: 'bench' }>) {
  const along = s.along ?? 'z';
  const w = s.w ?? BENCH.w;
  const d = s.d ?? BENCH.d;
  return { cx: s.x ?? 0, cz: s.z ?? 0, hx: (along === 'z' ? w : d) / 2, hz: (along === 'z' ? d : w) / 2, h: s.h ?? BENCH.h };
}

const inside = (x: number, z: number, cx: number, cz: number, hx: number, hz: number) => Math.abs(x - cx) <= hx && Math.abs(z - cz) <= hz;

/** top of whatever supports a point at (x, z): the floor (0) or a mat, box, bench, wedge, roll or bosu */
export function supportTop(props: PropSpec[], x: number, z: number): number {
  let top = 0;
  for (const s of props) {
    switch (s.kind) {
      case 'mat':
        if (inside(x, z, s.x ?? 0, s.z ?? 0, (s.w ?? MAT.w) / 2, (s.d ?? MAT.d) / 2)) top = Math.max(top, s.h ?? MAT.h);
        break;
      case 'box':
        if (inside(x, z, s.x ?? 0, s.z ?? 0, (s.w ?? BOX.w) / 2, (s.d ?? BOX.d) / 2)) top = Math.max(top, s.h ?? BOX.h);
        break;
      case 'bench': {
        const b = benchBox(s);
        if (inside(x, z, b.cx, b.cz, b.hx, b.hz)) top = Math.max(top, b.h);
        break;
      }
      case 'wedge':
        top = Math.max(top, wedgeTop(s, x, z));
        break;
      case 'roll':
        top = Math.max(top, rollTop(s, x, z));
        break;
      case 'bosu':
        top = Math.max(top, bosuTop(s, x, z));
        break;
    }
  }
  return top;
}

/**
 * How deep a body point is inside the floor or a prop (metres, ≤ 0 = clear), and what it is in.
 * Mats are soft: the first part of their thickness (up to 4 cm) gives without counting; soft boxes and rolls give
 * 6 cm, and a trampoline's bed stretches.
 */
export function sink(props: PropSpec[], x: number, y: number, z: number): { d: number; into: string } {
  const bed = props.some((s) => s.kind === 'trampoline' && onBed(s, x, z));
  let d = bed ? -y - BED.give : -y;
  let into = 'the floor';
  const take = (depth: number, what: string) => {
    if (depth > d) {
      d = depth;
      into = what;
    }
  };
  for (const s of props) {
    switch (s.kind) {
      case 'mat': {
        const h = s.h ?? MAT.h;
        if (inside(x, z, s.x ?? 0, s.z ?? 0, (s.w ?? MAT.w) / 2, (s.d ?? MAT.d) / 2) && y < h) take(h - y - Math.min(0.6 * h, 0.04), 'the mat');
        break;
      }
      case 'box': {
        const hx = (s.w ?? BOX.w) / 2;
        const hz = (s.d ?? BOX.d) / 2;
        const h = s.h ?? BOX.h;
        const dx = hx - Math.abs(x - (s.x ?? 0));
        const dz = hz - Math.abs(z - (s.z ?? 0));
        if (dx > 0 && dz > 0 && y < h && y > 0) take(Math.min(dx, dz, h - y) - (s.soft ? 0.06 : 0), 'the box');
        break;
      }
      case 'bench': {
        // the padded top only; the legs are thin
        const b = benchBox(s);
        const dx = b.hx - Math.abs(x - b.cx);
        const dz = b.hz - Math.abs(z - b.cz);
        if (dx > 0 && dz > 0 && y < b.h && y > b.h - BENCH.pad) take(Math.min(dx, dz, b.h - y, y - (b.h - BENCH.pad)), 'the bench');
        break;
      }
      case 'wedge': {
        const top = wedgeTop(s, x, z);
        if (y < top) take(top - y - Math.min(0.15 * top, 0.03), 'the wedge');
        break;
      }
      case 'roll': {
        const r = s.r ?? ROLL.r;
        if (rollTop(s, x, z) === -Infinity) break;
        const across = s.along === 'z' ? x - (s.x ?? 0) : z - (s.z ?? 0);
        take(r - Math.hypot(across, y - r) - 0.06, 'the roll');
        break;
      }
      case 'bosu': {
        const top = bosuTop(s, x, z);
        if (y < top) take(top - y - 0.01, 'the bosu');
        break;
      }
      case 'wall': {
        if (s.x !== undefined) take(s.x > 0 ? x - s.x : s.x - x, 'the wall');
        else if (s.z !== undefined) take(s.z > 0 ? z - s.z : s.z - z, 'the wall');
        break;
      }
    }
  }
  return { d, into };
}
