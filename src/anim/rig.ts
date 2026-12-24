/**
 * The Calym figure: a sculpted, skinned human mesh on a 25-bone skeleton, built in code (no model files).
 * Each body part is lofted from anatomical cross-sections and skinned with smooth weights across the joints.
 * Every vertex also carries a muscle region so the working muscles can glow.
 *
 * Rest pose: standing, arms hanging with palms toward the thighs, facing +z, feet flat at y = 0.
 */
import * as THREE from 'three';
import type { MuscleId } from '../data/types';
import { LAYOUT } from './timeline.ts';

export const BONES = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'scapL',
  'armL',
  'foreL',
  'handL',
  'fingL',
  'scapR',
  'armR',
  'foreR',
  'handR',
  'fingR',
  'thighL',
  'shinL',
  'footL',
  'toesL',
  'thighR',
  'shinR',
  'footR',
  'toesR',
  'indexL',
  'indexR',
] as const;
export type BoneName = (typeof BONES)[number];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<BoneName, number>;

const PARENT: Record<BoneName, BoneName | null> = {
  hips: null,
  spine: 'hips',
  chest: 'spine',
  neck: 'chest',
  head: 'neck',
  scapL: 'chest',
  armL: 'scapL',
  foreL: 'armL',
  handL: 'foreL',
  fingL: 'handL',
  scapR: 'chest',
  armR: 'scapR',
  foreR: 'armR',
  handR: 'foreR',
  fingR: 'handR',
  thighL: 'hips',
  shinL: 'thighL',
  footL: 'shinL',
  toesL: 'footL',
  thighR: 'hips',
  shinR: 'thighR',
  footR: 'shinR',
  toesR: 'footR',
  indexL: 'handL',
  indexR: 'handR',
};

type V3 = [number, number, number];
/** rest-pose joint positions in metres (left side; the right side mirrors x) */
const JOINT: Record<string, V3> = {
  hips: [0, 0.98, 0],
  spine: [0, 1.1, 0],
  chest: [0, 1.28, 0],
  neck: [0, 1.485, -0.005],
  head: [0, 1.585, 0.005],
  scap: [0.035, 1.43, -0.01],
  arm: [0.185, 1.44, -0.005],
  fore: [0.185, 1.15, -0.005],
  hand: [0.185, 0.895, -0.005],
  fing: [0.185, 0.8, -0.005],
  index: [0.185, 0.8, -0.005],
  thigh: [0.092, 0.925, 0],
  shin: [0.092, 0.495, 0],
  foot: [0.092, 0.08, 0],
  toes: [0.092, 0.022, 0.148],
};
function restOf(b: BoneName): V3 {
  if (b in JOINT) return JOINT[b];
  const side = b.endsWith('R') ? -1 : 1;
  const j = JOINT[b.slice(0, -1)];
  return [j[0] * side, j[1], j[2]];
}
export const LEN = { upperArm: 0.29, foreArm: 0.255, thigh: 0.43, shin: 0.415 };

// ---------------------------------------------------------------- muscle regions

export const REGION = {
  none: 0,
  pec: 1,
  abs: 2,
  obl: 3,
  serr: 4,
  hipflex: 5,
  glute: 6,
  lowback: 7,
  lat: 8,
  lowtrap: 9,
  rhomb: 10,
  cuff: 11,
  utrap: 12,
  neck: 13,
  fdelt: 14,
  sdelt: 15,
  rdelt: 16,
  bicep: 17,
  tricep: 18,
  foreF: 19,
  foreB: 20,
  quad: 21,
  ham: 22,
  add: 23,
  calf: 24,
  tib: 25,
} as const;
export const NREG = 26;
const R = REGION;

export const MUSCLE_REGIONS: Record<MuscleId, number[]> = {
  'wrist-flexors': [R.foreF],
  forearms: [R.foreF, R.foreB],
  biceps: [R.bicep],
  triceps: [R.tricep],
  'front-delts': [R.fdelt],
  'side-delts': [R.sdelt],
  'rear-delts': [R.rdelt],
  'rotator-cuff': [R.cuff],
  'upper-traps': [R.utrap],
  'lower-traps': [R.lowtrap],
  serratus: [R.serr],
  rhomboids: [R.rhomb],
  lats: [R.lat],
  pecs: [R.pec],
  abs: [R.abs],
  obliques: [R.obl],
  'deep-core': [R.abs, R.lowback],
  'hip-flexors': [R.hipflex],
  'lower-back': [R.lowback],
  glutes: [R.glute],
  quads: [R.quad],
  hamstrings: [R.ham],
  adductors: [R.add],
  calves: [R.calf],
  tibialis: [R.tib],
  neck: [R.neck],
};

// ---------------------------------------------------------------- lofting

interface Ring {
  s: number;
  rx: number;
  rf: number;
  rb?: number;
  cx?: number;
  cz?: number;
  n?: number;
}
type Infl = [number, number][];
interface Part {
  rings: Ring[];
  seg: number;
  o: THREE.Vector3;
  ax: THREE.Vector3;
  u: THREE.Vector3;
  v: THREE.Vector3;
  weight: (s: number, lx: number, lz: number) => Infl;
  region?: (s: number, phi: number, lx: number, lz: number) => number;
  /** radial multiplier for small surface detail (grooves, separations) */
  detail?: (s: number, lx: number, lz: number, phi: number) => number;
  n?: number;
}

const ss = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
const spow = (c: number, e: number) => Math.sign(c) * Math.pow(Math.abs(c), e);
const gauss = (x: number, w: number) => Math.exp(-(x * x) / (w * w));

/** smooth in-between cross-sections (Catmull-Rom through every ring parameter) */
function densify(rings: Ring[], k: number): Ring[] {
  if (k <= 1 || rings.length < 3) return rings;
  const keys = ['s', 'rx', 'rf', 'rb', 'cx', 'cz', 'n'] as const;
  const val = (r: Ring, key: (typeof keys)[number]) => (key === 'rb' ? (r.rb ?? r.rf) : key === 'cx' || key === 'cz' ? (r[key] ?? 0) : key === 'n' ? (r.n ?? NaN) : r[key]);
  const out: Ring[] = [];
  const last = rings.length - 1;
  for (let i = 0; i < last; i++) {
    const p0 = rings[Math.max(i - 1, 0)];
    const p1 = rings[i];
    const p2 = rings[i + 1];
    const p3 = rings[Math.min(i + 2, last)];
    // the end caps stay sharp: no in-betweens next to the tiny closing rings
    const steps = i === 0 || i === last - 1 ? 1 : k;
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const r = {} as Ring;
      for (const key of keys) {
        const a = val(p0, key);
        const b = val(p1, key);
        const c = val(p2, key);
        const d = val(p3, key);
        if (key === 'n') {
          if (!isNaN(b) || !isNaN(c)) r.n = isNaN(b) ? c : isNaN(c) ? b : b + (c - b) * t;
          continue;
        }
        const t2 = t * t;
        const t3 = t2 * t;
        let x = 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        // keep radii from overshooting below the smaller neighbour
        if (key !== 's' && key !== 'cx' && key !== 'cz') x = Math.max(x, Math.min(b, c) * 0.98);
        (r as unknown as Record<string, number>)[key] = x;
      }
      out.push(r);
    }
  }
  out.push(rings[last]);
  return out;
}

class Builder {
  pos: number[] = [];
  idx: number[] = [];
  si: number[] = [];
  sw: number[] = [];
  reg: number[] = [];

  private vert(p: THREE.Vector3, infl: Infl, region: number) {
    this.pos.push(p.x, p.y, p.z);
    const top = infl
      .filter((x) => x[1] > 1e-4)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const sum = top.reduce((s, x) => s + x[1], 0) || 1;
    for (let k = 0; k < 4; k++) {
      this.si.push(top[k] ? top[k][0] : 0);
      this.sw.push(top[k] ? top[k][1] / sum : 0);
    }
    this.reg.push(region);
    return this.pos.length / 3 - 1;
  }

  add(part: Part, density = 3) {
    const { seg, o, ax, u, v } = part;
    const rings = densify(part.rings, density);
    const hand = Math.sign(new THREE.Vector3().crossVectors(u, v).dot(ax));
    const first = this.pos.length / 3;
    const p = new THREE.Vector3();
    for (const r of rings) {
      const n = r.n ?? part.n ?? 2;
      const rb = r.rb ?? r.rf;
      for (let k = 0; k < seg; k++) {
        const phi = (k / seg) * Math.PI * 2;
        let lx = r.rx * spow(Math.cos(phi), 2 / n);
        let lz = (Math.sin(phi) >= 0 ? r.rf : rb) * spow(Math.sin(phi), 2 / n);
        const phiDeg = (Math.atan2(lz, lx) * 180) / Math.PI;
        if (part.detail) {
          const m = part.detail(r.s, lx, lz, phiDeg);
          lx *= m;
          lz *= m;
        }
        lx += r.cx ?? 0;
        lz += r.cz ?? 0;
        p.copy(o).addScaledVector(ax, r.s).addScaledVector(u, lx).addScaledVector(v, lz);
        this.vert(p, part.weight(r.s, lx, lz), part.region ? part.region(r.s, phiDeg, lx, lz) : 0);
      }
    }
    const nr = rings.length;
    for (let i = 0; i < nr - 1; i++) {
      for (let k = 0; k < seg; k++) {
        const a = first + i * seg + k;
        const b = first + i * seg + ((k + 1) % seg);
        const c = a + seg;
        const d = b + seg;
        if (hand < 0) this.idx.push(a, c, b, b, c, d);
        else this.idx.push(a, b, c, b, d, c);
      }
    }
    // close both ends with a pole
    const cap = (ring: number, end: boolean) => {
      const r = rings[ring];
      p.copy(o)
        .addScaledVector(ax, r.s + (end ? 0.002 : -0.002))
        .addScaledVector(u, r.cx ?? 0)
        .addScaledVector(v, r.cz ?? 0);
      const pole = this.vert(p, part.weight(r.s, 0, 0), 0);
      const base = first + ring * seg;
      for (let k = 0; k < seg; k++) {
        const a = base + k;
        const b = base + ((k + 1) % seg);
        const flip = (hand < 0) !== end;
        if (flip) this.idx.push(pole, a, b);
        else this.idx.push(pole, b, a);
      }
    };
    cap(0, false);
    cap(nr - 1, true);
  }

  ellipsoid(c: V3, r: V3, bone: number, seg = 16, rings = 10, region = 0) {
    const rs: Ring[] = [];
    for (let i = 0; i <= rings; i++) {
      const th = -Math.PI / 2 + (i / rings) * Math.PI;
      const k = Math.max(Math.cos(th), 0.02);
      rs.push({ s: r[1] * Math.sin(th), rx: r[0] * k, rf: r[2] * k });
    }
    this.add({
      rings: rs,
      seg,
      o: new THREE.Vector3(...c),
      ax: new THREE.Vector3(0, 1, 0),
      u: new THREE.Vector3(1, 0, 0),
      v: new THREE.Vector3(0, 0, 1),
      weight: () => [[bone, 1]],
      region: () => region,
    }, 1);
  }

  /** region membership blurred over the surface, so glowing muscles fade out instead of ending in hard steps */
  private softRegions(iterations = 4) {
    const n = this.reg.length;
    const nb: number[][] = Array.from({ length: n }, () => []);
    for (let i = 0; i < this.idx.length; i += 3) {
      const [a, b, c] = [this.idx[i], this.idx[i + 1], this.idx[i + 2]];
      nb[a].push(b, c);
      nb[b].push(a, c);
      nb[c].push(a, b);
    }
    let w = new Float32Array(n * NREG);
    for (let i = 0; i < n; i++) w[i * NREG + this.reg[i]] = 1;
    for (let it = 0; it < iterations; it++) {
      const next = new Float32Array(n * NREG);
      for (let i = 0; i < n; i++) {
        const list = nb[i];
        const self = 0.4;
        const share = list.length ? (1 - self) / list.length : 0;
        for (let r = 0; r < NREG; r++) next[i * NREG + r] = w[i * NREG + r] * (list.length ? self : 1);
        for (const j of list) for (let r = 0; r < NREG; r++) next[i * NREG + r] += w[j * NREG + r] * share;
      }
      w = next;
    }
    const idx = new Float32Array(n * 2);
    const wt = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      let a = 0;
      let b = 0;
      let wa = 0;
      let wb = 0;
      for (let r = 1; r < NREG; r++) {
        const x = w[i * NREG + r];
        if (x > wa) {
          b = a;
          wb = wa;
          a = r;
          wa = x;
        } else if (x > wb) {
          b = r;
          wb = x;
        }
      }
      idx[i * 2] = a;
      idx[i * 2 + 1] = b;
      wt[i * 2] = wa;
      wt[i * 2 + 1] = wb;
    }
    return { idx, wt };
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    const soft = this.softRegions();
    g.setAttribute('regionIdx', new THREE.Float32BufferAttribute(soft.idx, 2));
    g.setAttribute('regionWt', new THREE.Float32BufferAttribute(soft.wt, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

const Y = new THREE.Vector3(0, 1, 0);
const NY = new THREE.Vector3(0, -1, 0);
const Z = new THREE.Vector3(0, 0, 1);

function ring(s: number, rx: number, rf: number, rb?: number, cx?: number, cz?: number, n?: number): Ring {
  return { s, rx, rf, rb, cx, cz, n };
}

function torso(b: Builder) {
  const rings: Ring[] = [
    ring(0.835, 0.03, 0.03, 0.03, 0, -0.005),
    ring(0.845, 0.075, 0.055, 0.06, 0, -0.01),
    ring(0.865, 0.125, 0.07, 0.09, 0, -0.015, 2.2),
    ring(0.895, 0.158, 0.08, 0.108, 0, -0.015, 2.3),
    ring(0.93, 0.171, 0.088, 0.115, 0, -0.012, 2.3),
    ring(0.97, 0.171, 0.092, 0.105, 0, -0.008, 2.3),
    ring(1.01, 0.162, 0.094, 0.09, 0, -0.005, 2.2),
    ring(1.05, 0.151, 0.095, 0.08, 0, 0, 2.1),
    ring(1.09, 0.145, 0.096, 0.077, 0, 0, 2.05),
    ring(1.13, 0.147, 0.099, 0.08, 0, 0, 2.1),
    ring(1.18, 0.155, 0.106, 0.088, 0, 0, 2.2),
    ring(1.23, 0.165, 0.114, 0.096, 0, 0, 2.3),
    ring(1.28, 0.175, 0.12, 0.102, 0, 0, 2.4),
    ring(1.33, 0.183, 0.123, 0.106, 0, -0.002, 2.5),
    ring(1.375, 0.189, 0.118, 0.106, 0, -0.004, 2.6),
    ring(1.41, 0.19, 0.105, 0.102, 0, -0.006, 2.6),
    ring(1.44, 0.178, 0.085, 0.09, 0, -0.008, 2.5),
    ring(1.46, 0.145, 0.068, 0.078, 0, -0.01, 2.3),
    ring(1.478, 0.095, 0.056, 0.064, 0, -0.01, 2.1),
    ring(1.495, 0.064, 0.05, 0.056, 0, -0.008),
    ring(1.53, 0.054, 0.047, 0.05, 0, -0.004),
    ring(1.57, 0.051, 0.045, 0.047),
    ring(1.6, 0.048, 0.042, 0.044, 0, 0.002),
    ring(1.615, 0.03, 0.03, 0.03, 0, 0.002),
  ];
  b.add({
    rings,
    seg: 64,
    o: new THREE.Vector3(0, 0, 0),
    ax: Y,
    u: new THREE.Vector3(1, 0, 0),
    v: Z,
    weight: (y, x) => {
      const hips = 1 - ss(1.02, 1.13, y);
      const spine = ss(1.02, 1.13, y) * (1 - ss(1.19, 1.3, y));
      let chest = ss(1.19, 1.3, y) * (1 - ss(1.47, 1.52, y));
      const neck = ss(1.47, 1.52, y) * (1 - ss(1.585, 1.61, y));
      const head = ss(1.585, 1.61, y);
      const sc = ss(0.1, 0.17, Math.abs(x)) * ss(1.33, 1.39, y) * (1 - ss(1.47, 1.5, y));
      const scap = chest * sc;
      chest -= scap;
      return [
        [BI.hips, hips],
        [BI.spine, spine],
        [BI.chest, chest],
        [x > 0 ? BI.scapL : BI.scapR, scap],
        [BI.neck, neck],
        [BI.head, head],
      ];
    },
    detail: (y, x, z) => {
      let m = 1;
      const ax = Math.abs(x);
      if (z < 0) {
        // spine groove and the cleft between the glutes
        m -= 0.05 * gauss(x, 0.022) * ss(0.98, 1.02, y) * (1 - ss(1.42, 1.46, y));
        m -= 0.07 * gauss(x, 0.014) * (1 - ss(0.95, 0.99, y));
        // shoulder blades
        m += 0.025 * gauss(ax - 0.09, 0.035) * gauss(y - 1.37, 0.05);
      } else {
        // centre line of the abs and between the pecs
        m -= 0.03 * gauss(x, 0.012) * ss(1.0, 1.03, y) * (1 - ss(1.4, 1.43, y));
        // ab segments
        for (const yy of [1.075, 1.145, 1.215]) m -= 0.014 * gauss(y - yy, 0.008) * gauss(x, 0.06);
        // lower edge of the pecs
        m += 0.03 * gauss(y - 1.335, 0.035) * gauss(ax - 0.085, 0.06);
        m -= 0.02 * gauss(y - 1.285, 0.01) * gauss(ax - 0.09, 0.05);
      }
      return m;
    },
    region: (y, phi, x) => {
      const ax = Math.abs(x);
      const a = phi > 90 ? 180 - phi : phi < -90 ? -180 - phi : phi; // fold to the right half: 90 front, -90 back, 0 side
      if (y > 1.488) return R.neck;
      if (y > 1.435 && ax < 0.16) return R.utrap;
      if (a > 25) {
        if (y >= 1.27 && y <= 1.435 && ax < 0.175) return R.pec;
        if (y >= 0.985 && y < 1.27 && ax < 0.075) return R.abs;
        if (y >= 1.0 && y < 1.25) return R.obl;
        if (y >= 0.86 && y < 0.985 && ax >= 0.035 && ax < 0.14) return R.hipflex;
        return R.none;
      }
      if (a < -25) {
        if (y < 1.0) return ax > 0.012 ? R.glute : R.none;
        if (y < 1.19 && ax < 0.085) return R.lowback;
        if (y >= 1.25 && y < 1.355 && ax < 0.075) return R.lowtrap;
        if (y >= 1.355 && y < 1.435 && ax < 0.095) return R.rhomb;
        if (y >= 1.33 && y < 1.435) return R.cuff;
        if (y >= 1.12 && y < 1.36) return R.lat;
        return R.none;
      }
      if (y >= 1.2 && y < 1.34) return a >= 0 ? R.serr : R.lat;
      if (y >= 1.0 && y < 1.2) return R.obl;
      if (y < 1.0) return R.glute;
      return R.none;
    },
  });
}

function head(b: Builder) {
  const rings: Ring[] = [
    ring(1.553, 0.02, 0.02, 0.02, 0, 0.035),
    ring(1.56, 0.036, 0.045, 0.02, 0, 0.035),
    ring(1.575, 0.052, 0.068, 0.035, 0, 0.025),
    ring(1.6, 0.063, 0.084, 0.06, 0, 0.015),
    ring(1.63, 0.07, 0.093, 0.08, 0, 0.008),
    ring(1.66, 0.075, 0.098, 0.092, 0, 0.004),
    ring(1.695, 0.078, 0.1, 0.099, 0, 0),
    ring(1.73, 0.077, 0.095, 0.1, 0, -0.004),
    ring(1.76, 0.07, 0.081, 0.093, 0, -0.007),
    ring(1.783, 0.056, 0.06, 0.074, 0, -0.009),
    ring(1.798, 0.034, 0.034, 0.045, 0, -0.01),
    ring(1.805, 0.01, 0.01, 0.012, 0, -0.01),
  ];
  b.add({
    rings,
    seg: 44,
    o: new THREE.Vector3(0, 0, 0),
    ax: Y,
    u: new THREE.Vector3(1, 0, 0),
    v: Z,
    weight: () => [[BI.head, 1]],
    detail: (y, x, z) => {
      // brow and eye sockets give the face a direction
      if (z <= 0) return 1;
      let m = 1 + 0.02 * gauss(y - 1.712, 0.012) * gauss(x, 0.06);
      m -= 0.035 * gauss(y - 1.69, 0.012) * gauss(Math.abs(x) - 0.033, 0.016);
      return m;
    },
  });
  b.ellipsoid([0, 1.66, 0.1], [0.011, 0.024, 0.017], BI.head, 12, 8);
  for (const s of [1, -1]) b.ellipsoid([0.077 * s, 1.672, -0.004], [0.012, 0.03, 0.02], BI.head, 12, 8);
}

/** fingers from index to little finger: offset across the palm (+z = thumb side), length, thickness */
const FINGERS: [number, number, number][] = [
  [0.0285, 0.089, 1],
  [0.0095, 0.097, 1.02],
  [-0.0095, 0.091, 0.99],
  [-0.0275, 0.074, 0.88],
];

function arm(b: Builder, side: 1 | -1) {
  const L = side > 0;
  const [ARM, FORE, HAND, FING, INDEX] = L ? [BI.armL, BI.foreL, BI.handL, BI.fingL, BI.indexL] : [BI.armR, BI.foreR, BI.handR, BI.fingR, BI.indexR];
  const u = new THREE.Vector3(side, 0, 0);
  const base = restOf(L ? 'armL' : 'armR');
  const rings: Ring[] = [
    ring(-0.062, 0.012, 0.012, 0.012),
    ring(-0.055, 0.03, 0.032, 0.03, 0.005),
    ring(-0.04, 0.046, 0.046, 0.044, 0.006),
    ring(-0.02, 0.056, 0.054, 0.052, 0.006),
    ring(0.005, 0.06, 0.058, 0.056, 0.005),
    ring(0.04, 0.058, 0.055, 0.054, 0.004),
    ring(0.075, 0.052, 0.05, 0.05, 0.002),
    ring(0.105, 0.046, 0.047, 0.047),
    ring(0.14, 0.043, 0.049, 0.047),
    ring(0.18, 0.042, 0.05, 0.045),
    ring(0.22, 0.04, 0.045, 0.042),
    ring(0.255, 0.039, 0.038, 0.039),
    ring(0.29, 0.038, 0.036, 0.038),
    ring(0.32, 0.041, 0.04, 0.038, 0.004),
    ring(0.355, 0.042, 0.041, 0.036, 0.004),
    ring(0.4, 0.038, 0.036, 0.032, 0.002),
    ring(0.45, 0.031, 0.031, 0.028),
    ring(0.5, 0.024, 0.029, 0.027),
    ring(0.53, 0.02, 0.028, 0.026),
    ring(0.548, 0.012, 0.016, 0.016),
  ];
  b.add({
    rings,
    seg: 36,
    o: new THREE.Vector3(...base),
    ax: NY,
    u,
    v: Z,
    weight: (s) => {
      const e = ss(0.255, 0.322, s);
      const w = ss(0.5, 0.54, s);
      return [
        [ARM, 1 - e],
        [FORE, e * (1 - w)],
        [HAND, w],
      ];
    },
    region: (s, phi) => {
      if (s < 0.105) {
        if (phi > 35 && phi <= 145) return R.fdelt;
        if (phi > -35 && phi <= 35) return R.sdelt;
        if (phi > -145 && phi <= -35) return R.rdelt;
        return R.none;
      }
      if (s < 0.262) {
        if (phi > 20 && phi < 160) return R.bicep;
        if (phi > -160 && phi <= 20) return R.tricep;
        return R.none;
      }
      if (s > 0.3 && s < 0.52) return phi > 60 || phi < -150 ? R.foreF : R.foreB;
      return R.none;
    },
  });
  b.ellipsoid(restOf(L ? 'foreL' : 'foreR'), [0.034, 0.034, 0.034], FORE, 16, 10);

  // palm, fingers, thumb
  const wrist = restOf(L ? 'handL' : 'handR');
  b.add({
    rings: [
      ring(-0.012, 0.016, 0.022, 0.02),
      ring(0.0, 0.019, 0.03, 0.028),
      ring(0.025, 0.02, 0.04, 0.036),
      ring(0.055, 0.019, 0.044, 0.04),
      ring(0.08, 0.017, 0.045, 0.041),
      ring(0.095, 0.015, 0.043, 0.04),
      ring(0.103, 0.01, 0.03, 0.03),
    ],
    seg: 24,
    o: new THREE.Vector3(...wrist),
    ax: NY,
    u,
    v: Z,
    weight: () => [[HAND, 1]],
  });
  // four fingers side by side, index next to the thumb (+z): [offset across the palm, length, thickness]
  const knuckle = restOf(L ? 'fingL' : 'fingR');
  for (const [i, [z, len, k]] of FINGERS.entries()) {
    const bone = i === 0 ? INDEX : FING;
    b.add({
      rings: [
        ring(-0.022, 0.0105 * k, 0.0085 * k, 0.0085 * k),
        ring(-0.006, 0.0128 * k, 0.0108 * k, 0.0108 * k),
        ring(len * 0.22, 0.0118 * k, 0.0102 * k, 0.0102 * k),
        ring(len * 0.44, 0.0115 * k, 0.0103 * k, 0.0103 * k),
        ring(len * 0.7, 0.0102 * k, 0.0094 * k, 0.0094 * k),
        ring(len * 0.88, 0.0086 * k, 0.0082 * k, 0.0082 * k),
        ring(len * 0.97, 0.005 * k, 0.005 * k, 0.005 * k),
        ring(len, 0.0018, 0.0018, 0.0018),
      ],
      seg: 14,
      o: new THREE.Vector3(knuckle[0], knuckle[1], knuckle[2] + z),
      ax: NY,
      u,
      v: Z,
      weight: (s) => {
        const f = ss(-0.012, 0.008, s);
        return [
          [HAND, 1 - f],
          [bone, f],
        ];
      },
    }, 2);
  }
  const tAx = new THREE.Vector3(-0.32 * side, -0.74, 0.58).normalize();
  const tU = new THREE.Vector3().crossVectors(tAx, Z).normalize();
  const tV = new THREE.Vector3().crossVectors(tU, tAx).normalize();
  if (side < 0) tU.negate();
  b.add({
    rings: [ring(0, 0.0145, 0.0145), ring(0.02, 0.0135, 0.0135), ring(0.04, 0.0122, 0.012), ring(0.055, 0.0105, 0.0105), ring(0.064, 0.007, 0.007), ring(0.069, 0.002, 0.002)],
    seg: 14,
    o: new THREE.Vector3(wrist[0] - 0.006 * side, wrist[1] - 0.026, wrist[2] + 0.028),
    ax: tAx,
    u: tU,
    v: tV,
    weight: () => [[HAND, 1]],
  });
}

function leg(b: Builder, side: 1 | -1) {
  const L = side > 0;
  const [THIGH, SHIN, FOOT, TOES] = L ? [BI.thighL, BI.shinL, BI.footL, BI.toesL] : [BI.thighR, BI.shinR, BI.footR, BI.toesR];
  const u = new THREE.Vector3(side, 0, 0);
  const hip = restOf(L ? 'thighL' : 'thighR');
  const rings: Ring[] = [
    ring(-0.075, 0.03, 0.03, 0.03),
    ring(-0.06, 0.058, 0.055, 0.058),
    ring(-0.035, 0.077, 0.072, 0.078),
    ring(0.0, 0.085, 0.08, 0.083, 0.004),
    ring(0.05, 0.085, 0.085, 0.08, 0.003, 0.004),
    ring(0.11, 0.081, 0.086, 0.075, 0, 0.006),
    ring(0.18, 0.075, 0.08, 0.068, -0.002, 0.005),
    ring(0.25, 0.066, 0.072, 0.06, -0.004, 0.004),
    ring(0.31, 0.058, 0.062, 0.053, -0.006, 0.003),
    ring(0.36, 0.052, 0.054, 0.048, -0.006, 0.002),
    ring(0.4, 0.048, 0.05, 0.045, -0.003, 0.002),
    ring(0.43, 0.047, 0.054, 0.044, 0, 0.004),
    ring(0.46, 0.046, 0.046, 0.046),
    ring(0.5, 0.046, 0.04, 0.056, -0.002, -0.004),
    ring(0.56, 0.049, 0.04, 0.066, -0.005, -0.008),
    ring(0.62, 0.046, 0.038, 0.06, -0.004, -0.007),
    ring(0.68, 0.04, 0.035, 0.048, -0.002, -0.005),
    ring(0.74, 0.033, 0.031, 0.036, 0, -0.003),
    ring(0.8, 0.03, 0.029, 0.031),
    ring(0.835, 0.031, 0.03, 0.033),
    ring(0.86, 0.022, 0.022, 0.024),
    ring(0.872, 0.008, 0.008, 0.008),
  ];
  b.add({
    rings,
    seg: 40,
    o: new THREE.Vector3(...hip),
    ax: NY,
    u,
    v: Z,
    weight: (s) => {
      const k = ss(0.395, 0.468, s);
      const a = ss(0.82, 0.862, s);
      return [
        [THIGH, 1 - k],
        [SHIN, k * (1 - a)],
        [FOOT, a],
      ];
    },
    region: (s, phi) => {
      if (s < 0.42) {
        if (s < 0.03 && phi < -20 && phi > -160) return R.glute;
        if (phi >= -10 && phi < 150) return R.quad;
        if ((phi >= 150 || phi < -160) && s < 0.33) return R.add;
        if (phi < -10 && phi >= -160) return R.ham;
        return R.quad;
      }
      if (s > 0.47) {
        if (phi < -10 && phi > -170) return R.calf;
        if (phi > 20 && phi < 120) return R.tib;
      }
      return R.none;
    },
  });
  b.ellipsoid(restOf(L ? 'shinL' : 'shinR'), [0.045, 0.045, 0.045], SHIN, 16, 10);
  b.ellipsoid(restOf(L ? 'footL' : 'footR'), [0.03, 0.03, 0.03], FOOT, 12, 8);

  b.add({
    rings: [
      ring(-0.062, 0.012, 0.012, 0.012, 0, 0.045),
      ring(-0.055, 0.026, 0.03, 0.035, 0, 0.045),
      ring(-0.04, 0.031, 0.04, 0.043, 0, 0.045),
      ring(-0.015, 0.034, 0.06, 0.044, 0, 0.046),
      ring(0.02, 0.037, 0.052, 0.042, 0.002, 0.043),
      ring(0.06, 0.041, 0.038, 0.036, 0.004, 0.037),
      ring(0.1, 0.044, 0.028, 0.029, 0.006, 0.03),
      ring(0.13, 0.046, 0.022, 0.025, 0.006, 0.026),
      ring(0.16, 0.044, 0.018, 0.021, 0.006, 0.022),
      ring(0.185, 0.038, 0.015, 0.018, 0.005, 0.019),
      ring(0.2, 0.026, 0.011, 0.014, 0.004, 0.016),
      ring(0.207, 0.01, 0.006, 0.006, 0.003, 0.015),
    ],
    seg: 26,
    n: 2.7,
    o: new THREE.Vector3(hip[0], 0, 0),
    ax: Z,
    u,
    v: Y,
    weight: (s) => {
      const t = ss(0.115, 0.15, s);
      return [
        [FOOT, 1 - t],
        [TOES, t],
      ];
    },
  });
}

// ---------------------------------------------------------------- material

export interface FigureUniforms {
  uRegion: { value: Float32Array };
  uAccent: { value: THREE.Color };
  uPulse: { value: number };
  uRim: { value: number };
}

function figureMaterial(u: FigureUniforms) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xb9c3d2, roughness: 0.52, metalness: 0.06, transparent: true });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec2 regionIdx;
attribute vec2 regionWt;
uniform float uRegion[${NREG}];
varying float vHL;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vHL = uRegion[int(regionIdx.x + 0.5)] * regionWt.x + uRegion[int(regionIdx.y + 0.5)] * regionWt.y;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uAccent;
uniform float uPulse;
uniform float uRim;
varying float vHL;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, uAccent * 0.85 + 0.12, smoothstep(0.0, 1.0, vHL) * 0.5);`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
float fres = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6);
totalEmissiveRadiance += uAccent * (fres * uRim + smoothstep(0.0, 1.0, vHL) * (0.22 + 0.22 * uPulse));`,
      );
  };
  mat.customProgramCacheKey = () => 'calym-figure-v2';
  return mat;
}

// ---------------------------------------------------------------- the rig

export interface Rig {
  mesh: THREE.SkinnedMesh;
  bones: Record<BoneName, THREE.Bone>;
  uniforms: FigureUniforms;
  material: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/** the body's shape, built once: every figure has the same one and nothing changes it */
let body: THREE.BufferGeometry | null = null;

function bodyGeometry() {
  if (!body) {
    const b = new Builder();
    torso(b);
    head(b);
    arm(b, 1);
    arm(b, -1);
    leg(b, 1);
    leg(b, -1);
    body = b.geometry();
  }
  // each figure gets its own handle on the shared data, so it can be released on its own
  const g = new THREE.BufferGeometry();
  for (const name in body.attributes) g.setAttribute(name, body.attributes[name]);
  g.setIndex(body.index);
  g.boundingBox = body.boundingBox;
  g.boundingSphere = body.boundingSphere;
  return g;
}

export function createRig(): Rig {
  const geometry = bodyGeometry();

  const bones = {} as Record<BoneName, THREE.Bone>;
  for (const name of BONES) {
    const bone = new THREE.Bone();
    bone.name = name;
    bones[name] = bone;
  }
  for (const name of BONES) {
    const parent = PARENT[name];
    const p = restOf(name);
    if (parent) {
      const q = restOf(parent);
      bones[name].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      bones[parent].add(bones[name]);
    } else bones[name].position.set(...p);
  }
  const uniforms: FigureUniforms = {
    uRegion: { value: new Float32Array(NREG) },
    uAccent: { value: new THREE.Color('#38e1ff') },
    uPulse: { value: 0 },
    uRim: { value: 0.55 },
  };
  const material = figureMaterial(uniforms);
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.add(bones.hips);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(BONES.map((n) => bones[n])));
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return {
    mesh,
    bones,
    uniforms,
    material,
    dispose: () => {
      geometry.dispose();
      material.dispose();
      mesh.skeleton.dispose();
    },
  };
}

export function setMuscles(rig: Rig, primary: MuscleId[], secondary: MuscleId[]) {
  const a = rig.uniforms.uRegion.value;
  a.fill(0);
  for (const m of secondary) for (const r of MUSCLE_REGIONS[m] ?? []) a[r] = Math.max(a[r], 0.45);
  for (const m of primary) for (const r of MUSCLE_REGIONS[m] ?? []) a[r] = 1;
  a[0] = 0;
}

// ---------------------------------------------------------------- posing

const D2R = Math.PI / 180;
const _q2 = new THREE.Quaternion();
const _axis = new THREE.Vector3();
const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

function q(axis: keyof typeof AX, deg: number, out = new THREE.Quaternion()) {
  return out.setFromAxisAngle(AX[axis], deg * D2R);
}
function mulInto(target: THREE.Quaternion, ...qs: THREE.Quaternion[]) {
  target.identity();
  for (const x of qs) target.multiply(x);
  return target;
}

/** [elevation, plane, rotation] → local quaternion for an upper arm or thigh hanging along −y */
function swing(target: THREE.Quaternion, elev: number, plane: number, rot: number, side: 1 | -1) {
  const p = plane * D2R;
  _axis.set(-Math.cos(p), 0, Math.sin(p) * side).normalize();
  target.setFromAxisAngle(_axis, elev * D2R);
  target.multiply(q('y', -rot * side, _q2));
  return target;
}

const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const qc = new THREE.Quaternion();
const qd = new THREE.Quaternion();

/** set every bone from a pose vector; `breath` (0–1) adds a slow breathing sway at natural time t */
export function applyPose(rig: Rig, v: Float64Array, breath = 0, t = 0) {
  const B = rig.bones;
  const at = (name: keyof typeof LAYOUT, i = 0) => v[LAYOUT[name][0] + i];
  const br = breath * Math.sin((t * Math.PI * 2) / 3.8);

  B.hips.position.set(at('pos'), at('pos', 1), at('pos', 2));
  mulInto(B.hips.quaternion, q('y', at('rot'), qa), q('x', at('rot', 1), qb), q('z', -at('rot', 2), qc), q('y', at('rot', 3), qd));

  const spine = (bone: THREE.Bone, flex: number, side: number, twist: number) =>
    mulInto(bone.quaternion, q('x', flex, qa), q('z', -side, qb), q('y', twist, qc));
  spine(B.spine, at('sp'), at('sp', 1), at('sp', 2));
  spine(B.chest, at('ch') - br * 1.4, at('ch', 1), at('ch', 2));
  const nk = [at('nk'), at('nk', 1), at('nk', 2)];
  spine(B.neck, nk[0] * 0.55 + br * 0.5, nk[1] * 0.55, nk[2] * 0.5);
  spine(B.head, nk[0] * 0.45, nk[1] * 0.45, nk[2] * 0.5);

  for (const side of [1, -1] as const) {
    const s = side > 0 ? 'L' : 'R';
    const ch = (c: string) => `${c}${s}` as keyof typeof LAYOUT;
    const elev = at(ch('sh'));
    // shoulder blades rotate up as the arm rises past shoulder height (natural shoulder rhythm); the
    // elevation folds into 0–180 first, so arms that circle past overhead (360, −20) still read right
    const fe = ((elev % 360) + 360) % 360;
    const rhythm = Math.max(0, (fe > 180 ? 360 - fe : fe) - 70) * 0.13;
    const scE = at(ch('sc')) + rhythm + br * 1.2;
    const scP = at(ch('sc'), 1);
    mulInto(B[`scap${s}` as BoneName].quaternion, q('z', scE * side, qa), q('y', -scP * side, qb));
    swing(B[`arm${s}` as BoneName].quaternion, elev, at(ch('sh'), 1), at(ch('sh'), 2), side);
    mulInto(B[`fore${s}` as BoneName].quaternion, q('x', -at(ch('el')), qa), q('y', -at(ch('pr')) * side, qb));
    mulInto(B[`hand${s}` as BoneName].quaternion, q('z', at(ch('wr')) * side, qa), q('x', -at(ch('wr'), 1), qb));
    const curl = at(ch('hd')) * 95;
    q('z', -curl * side, B[`fing${s}` as BoneName].quaternion);
    q('z', -curl * (1 - at(ch('ix'))) * side, B[`index${s}` as BoneName].quaternion);
    swing(B[`thigh${s}` as BoneName].quaternion, at(ch('hp')), at(ch('hp'), 1), at(ch('hp'), 2), side);
    q('x', at(ch('kn')), B[`shin${s}` as BoneName].quaternion);
    // ankle pitch, then the foot rolls about its own length (inversion turns the sole in)
    mulInto(B[`foot${s}` as BoneName].quaternion, q('x', -at(ch('an')), qa), q('z', -at(ch('ev')) * side, qb));
    q('x', -at(ch('to')), B[`toes${s}` as BoneName].quaternion);
  }
  rig.mesh.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- IK

const vS = new THREE.Vector3();
const vE = new THREE.Vector3();
const vW = new THREE.Vector3();
const vT = new THREE.Vector3();
const vD = new THREE.Vector3();
const vP = new THREE.Vector3();
const vE2 = new THREE.Vector3();
const vPole = new THREE.Vector3();
const qU0 = new THREE.Quaternion();
const qM0 = new THREE.Quaternion();
const vFk = new THREE.Vector3();
const vA = new THREE.Vector3();
const vB = new THREE.Vector3();
const qw = new THREE.Quaternion();
const qp = new THREE.Quaternion();
const qr = new THREE.Quaternion();

function aim(bone: THREE.Bone, from: THREE.Vector3, to: THREE.Vector3) {
  if (from.lengthSq() < 1e-10 || to.lengthSq() < 1e-10) return;
  qr.setFromUnitVectors(from.normalize(), to.normalize());
  bone.getWorldQuaternion(qw).premultiply(qr);
  (bone.parent as THREE.Object3D).getWorldQuaternion(qp);
  bone.quaternion.copy(qp.invert().multiply(qw));
  bone.updateMatrixWorld(true);
}

export const LIMB_BONES = {
  hL: ['armL', 'foreL', 'handL'],
  hR: ['armR', 'foreR', 'handR'],
  fL: ['thighL', 'shinL', 'footL'],
  fR: ['thighR', 'shinR', 'footR'],
} as const satisfies Record<string, readonly [BoneName, BoneName, BoneName]>;

/** wrist or ankle world position */
export function effector(rig: Rig, limb: keyof typeof LIMB_BONES, out = new THREE.Vector3()) {
  return rig.bones[LIMB_BONES[limb][2]].getWorldPosition(out);
}

/**
 * Two-bone IK: bend the limb so the wrist/ankle reaches `target` (blended by w).
 * The current elbow/knee direction is kept as the bend direction. Returns the miss distance in metres.
 */
export function reach(rig: Rig, limb: keyof typeof LIMB_BONES, target: THREE.Vector3, w: number): number {
  if (w <= 0) return 0;
  const [u, m, e] = LIMB_BONES[limb].map((n) => rig.bones[n]);
  const leg = limb[0] === 'f';
  const a = leg ? LEN.thigh : LEN.upperArm;
  const b = leg ? LEN.shin : LEN.foreArm;
  u.getWorldPosition(vS);
  m.getWorldPosition(vE);
  e.getWorldPosition(vW);
  // solve for the full pin, then blend joint rotations by w (smooth releases, no target sweeping through full reach)
  qU0.copy(u.quaternion);
  qM0.copy(m.quaternion);
  vT.copy(target);
  vD.subVectors(vT, vS);
  const dist = Math.max(vD.length(), 0.02);
  // soft IK: a pin pulling the limb out past the posed reach eases into full extension instead of snapping
  // straight; the posed reach itself (e.g. straight legs standing) stays exact
  const L = a + b - 1e-5;
  const soft = Math.min(Math.max(vW.distanceTo(vS), L * 0.94), L);
  const d = dist <= soft ? dist : L - soft < 1e-4 ? Math.min(dist, L) : soft + (L - soft) * (1 - Math.exp(-(dist - soft) / (L - soft)));
  vD.normalize();
  // bend direction: the posed limb's own bend plane (elbow/knee off the posed shoulder–wrist line), steadied
  // by the joint's flexion direction (knee forward, elbow back in the limb's frame) so a straight limb can't flip
  vFk.subVectors(vW, vS).normalize();
  vP.subVectors(vE, vS);
  vP.addScaledVector(vFk, -vP.dot(vFk));
  u.getWorldQuaternion(qw);
  vPole.set(0, 0, leg ? 1 : -1).applyQuaternion(qw);
  vPole.addScaledVector(vFk, -vPole.dot(vFk));
  vP.addScaledVector(vPole, 0.03);
  vP.addScaledVector(vD, -vP.dot(vD));
  if (vP.lengthSq() < 1e-10) vP.set(0, 0, 1).addScaledVector(vD, -vD.z);
  vP.normalize();
  const x = (a * a - b * b + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(a * a - x * x, 0));
  vE2.copy(vS).addScaledVector(vD, x).addScaledVector(vP, y);
  aim(u, vA.subVectors(vE, vS), vB.subVectors(vE2, vS));
  e.getWorldPosition(vW);
  m.getWorldPosition(vE);
  vT.copy(vS).addScaledVector(vD, d);
  aim(m, vA.subVectors(vW, vE), vB.subVectors(vT, vE));
  if (w < 1) {
    u.quaternion.copy(qU0.slerp(u.quaternion, w));
    m.quaternion.copy(qM0.slerp(m.quaternion, w));
    u.updateMatrixWorld(true);
  }
  return w < 1 ? 0 : Math.max(0, dist - d);
}

const mA = new THREE.Matrix4();
const mB = new THREE.Matrix4();
const f0 = new THREE.Vector3();
const p0 = new THREE.Vector3();
const t0 = new THREE.Vector3();
const f1 = new THREE.Vector3();
const p1 = new THREE.Vector3();
const t1 = new THREE.Vector3();
const qDes = new THREE.Quaternion();

const qKeep = new THREE.Quaternion();
const vA2 = new THREE.Vector3();
const vT2 = new THREE.Vector3();
const vTarget = new THREE.Vector3();
/** ball-of-foot world position */
export function toePoint(rig: Rig, limb: 'fL' | 'fR', out = new THREE.Vector3()) {
  return rig.bones[limb === 'fL' ? 'toesL' : 'toesR'].getWorldPosition(out);
}
/** where the ankle must go for the ball of the (posed) foot to sit at `ball` */
export function ankleForBall(rig: Rig, limb: 'fL' | 'fR', ball: THREE.Vector3, out: THREE.Vector3) {
  const foot = rig.bones[limb === 'fL' ? 'footL' : 'footR'];
  foot.getWorldPosition(vA2);
  toePoint(rig, limb, vT2);
  return out.copy(ball).sub(vT2).add(vA2);
}

/** keep a bone's world rotation (blended by w) after its parents moved */
export function holdWorld(bone: THREE.Bone, world: THREE.Quaternion, w: number) {
  if (w <= 0) return;
  (bone.parent as THREE.Object3D).getWorldQuaternion(qp);
  qw.copy(qp.invert().multiply(world));
  bone.quaternion.slerp(qw, Math.min(w, 1));
  bone.updateMatrixWorld(true);
}

/**
 * Pin the ball of the foot at `ball` while the heel stays free: the foot keeps its posed angle
 * to the world and the leg bends to bring the ankle where that angle needs it.
 */
export function reachToes(rig: Rig, limb: 'fL' | 'fR', ball: THREE.Vector3, w: number): number {
  if (w <= 0) return 0;
  const foot = rig.bones[limb === 'fL' ? 'footL' : 'footR'];
  foot.getWorldQuaternion(qKeep);
  foot.getWorldPosition(vA2);
  toePoint(rig, limb, vT2);
  vTarget.copy(ball).sub(vT2).add(vA2);
  const miss = reach(rig, limb, vTarget, w);
  (foot.parent as THREE.Object3D).getWorldQuaternion(qp);
  qw.copy(qp.invert().multiply(qKeep));
  foot.quaternion.slerp(qw, Math.min(w, 1));
  foot.updateMatrixWorld(true);
  return miss;
}

const vN = new THREE.Vector3();
const vU = new THREE.Vector3();
const vX = new THREE.Vector3();
/**
 * Turn a planted hand palm-down or a foot sole-down, blended by w.
 * On the floor (no `face`) the fingers/toes point along `angleDeg` (0 = +z, 90 = +x).
 * On another surface (`face` = its normal, pointing toward the body: a wall) the palm or sole lies on it and the
 * fingers/toes point up the surface, turned `angleDeg` about the normal (+ = outward for that side).
 */
export function flatten(rig: Rig, limb: keyof typeof LIMB_BONES, angleDeg: number, w: number, face?: THREE.Vector3 | null) {
  if (w <= 0) return;
  const bone = rig.bones[LIMB_BONES[limb][2]];
  const side = limb === 'hL' || limb === 'fL' ? 1 : -1;
  const a = angleDeg * D2R;
  if (!face || face.y > 0.999) {
    f1.set(Math.sin(a), 0, Math.cos(a));
    p1.set(0, -1, 0);
  } else {
    vN.copy(face).normalize();
    p1.copy(vN).negate();
    // straight up the surface, then turned about its normal
    vU.set(0, 1, 0).addScaledVector(vN, -vN.y);
    if (vU.lengthSq() < 1e-6) vU.set(0, 0, 1).addScaledVector(vN, -vN.z);
    vU.normalize();
    vX.crossVectors(vN, vU);
    // + turns toward the limb's own side (the figure's left for left limbs); on side walls, toward the front
    const out = Math.abs(vX.x) > 0.3 ? Math.sign(vX.x) * side : Math.sign(vX.z) || 1;
    f1.copy(vU).applyAxisAngle(vN, a * out);
  }
  if (limb[0] === 'f') {
    // rest: toes +z, sole −y
    f0.set(0, 0, 1);
    p0.set(0, -1, 0);
  } else {
    // rest: fingers −y, palm faces the body (−x on the left)
    f0.set(0, -1, 0);
    p0.set(-side, 0, 0);
  }
  t0.crossVectors(f0, p0);
  t1.crossVectors(f1, p1);
  mA.makeBasis(f1, p1, t1);
  mB.makeBasis(f0, p0, t0).transpose();
  qDes.setFromRotationMatrix(mA.multiply(mB));
  (bone.parent as THREE.Object3D).getWorldQuaternion(qp);
  qDes.premultiply(qp.invert());
  bone.quaternion.slerp(qDes, Math.min(w, 1));
  bone.updateMatrixWorld(true);
}

/** how far a forearm turns from its rest (palm facing the body), degrees: + pronation (palm down/back), − supination */
export const PRONATION = { min: -90, max: 95 };
const qT = new THREE.Quaternion();
const qTi = new THREE.Quaternion();
const yAxis = new THREE.Vector3(0, 1, 0);

/**
 * A wrist cannot twist: when a hand has been turned onto a surface, roll the forearm about its own long axis by the
 * hand's twist (pronation or supination, as far as a forearm goes) and keep only the bend at the wrist. The hand
 * and the elbow stay where they are. Returns the twist (degrees) left at the wrist past what the forearm can take.
 */
export function untwistWrist(rig: Rig, limb: 'hL' | 'hR'): number {
  const hand = rig.bones[limb === 'hL' ? 'handL' : 'handR'];
  const fore = rig.bones[limb === 'hL' ? 'foreL' : 'foreR'];
  const side = limb === 'hL' ? 1 : -1;
  const h = hand.quaternion;
  let w = h.w;
  let y = h.y;
  if (w < 0) {
    w = -w;
    y = -y;
  }
  if (w * w + y * y < 1e-8) return 0;
  const tau = (2 * Math.atan2(y, w)) / D2R;
  if (Math.abs(tau) < 0.01) return 0;
  // the forearm's present roll in pronation degrees: its local turn about y is −pr·side
  const f = fore.quaternion;
  let fw = f.w;
  let fy = f.y;
  if (fw < 0) {
    fw = -fw;
    fy = -fy;
  }
  const pr = (-(2 * Math.atan2(fy, fw)) / D2R) * side;
  // moving the turn τ into the forearm changes its pronation by −τ·side; a whole turn either way ends the same, so
  // take whichever way lands nearer what a forearm can do
  const lo = Math.min(pr, PRONATION.min);
  const hi = Math.max(pr, PRONATION.max);
  const short = (x: number) => Math.max(lo - x, x - hi, 0);
  let want = pr - tau * side;
  if (short(want - 360) < short(want)) want -= 360;
  else if (short(want + 360) < short(want)) want += 360;
  const got = Math.min(Math.max(want, lo), hi);
  const move = (pr - got) * side;
  qT.setFromAxisAngle(yAxis, move * D2R);
  fore.quaternion.multiply(qT);
  qTi.copy(qT).invert();
  hand.quaternion.premultiply(qTi);
  fore.updateMatrixWorld(true);
  return ((((tau - move + 180) % 360) + 360) % 360) - 180;
}

// ---------------------------------------------------------------- contact points and single-joint pins

/** local offsets of the contact points (metres, in the bone's frame) */
const PT = {
  /** fingertips of the middle finger (fingers straight) */
  tips: new THREE.Vector3(0, -0.095, 0),
  /** tip of the index finger */
  index: new THREE.Vector3(0, -0.087, 0.0285),
  /** underside of the heel */
  heel: new THREE.Vector3(0, -0.075, -0.05),
  /** the crown of the head, toward the hairline: where a headstand rests (its place on the floor; the height comes from the head's underside) */
  crown: new THREE.Vector3(0, 0.2, 0.035),
};
/** fingertip world position */
export function tipPoint(rig: Rig, limb: 'hL' | 'hR', out = new THREE.Vector3()) {
  return out.copy(PT.tips).applyMatrix4(rig.bones[limb === 'hL' ? 'fingL' : 'fingR'].matrixWorld);
}
/** tip of the index finger, world position */
export function indexPoint(rig: Rig, limb: 'hL' | 'hR', out = new THREE.Vector3()) {
  return out.copy(PT.index).applyMatrix4(rig.bones[limb === 'hL' ? 'indexL' : 'indexR'].matrixWorld);
}
/** heel world position */
export function heelPoint(rig: Rig, limb: 'fL' | 'fR', out = new THREE.Vector3()) {
  return out.copy(PT.heel).applyMatrix4(rig.bones[limb === 'fL' ? 'footL' : 'footR'].matrixWorld);
}
/** crown-of-the-head world position */
export function crownPoint(rig: Rig, out = new THREE.Vector3()) {
  return out.copy(PT.crown).applyMatrix4(rig.bones.head.matrixWorld);
}
/** where the wrist/ankle must go for `point` (a point of the posed hand/foot) to sit at `target` */
export function effectorFor(rig: Rig, limb: keyof typeof LIMB_BONES, point: THREE.Vector3, target: THREE.Vector3, out: THREE.Vector3) {
  effector(rig, limb, vA2);
  return out.copy(target).sub(point).add(vA2);
}

/**
 * Single-joint pin: turn the thigh (knee pin) or upper arm (elbow pin) so the knee or elbow joint points at
 * `target`, blended by w. The limb below follows. Returns the miss (target closer or farther than the bone).
 */
export function aimJoint(rig: Rig, limb: 'kL' | 'kR' | 'eL' | 'eR', target: THREE.Vector3, w: number): number {
  if (w <= 0) return 0;
  const [uName, mName] = limb[0] === 'k' ? (limb === 'kL' ? ['thighL', 'shinL'] : ['thighR', 'shinR']) : limb === 'eL' ? ['armL', 'foreL'] : ['armR', 'foreR'];
  const u = rig.bones[uName as BoneName];
  const m = rig.bones[mName as BoneName];
  u.getWorldPosition(vS);
  m.getWorldPosition(vE);
  const len = vE.distanceTo(vS);
  qU0.copy(u.quaternion);
  aim(u, vA.subVectors(vE, vS), vB.subVectors(target, vS));
  if (w < 1) {
    u.quaternion.copy(qU0.slerp(u.quaternion, w));
    u.updateMatrixWorld(true);
    return 0;
  }
  return Math.abs(vB.copy(target).sub(vS).length() - len);
}

/**
 * Turn the shin or forearm so the ankle or wrist points at `target` (used when the knee or elbow above it is
 * pinned), blended by w. Returns the miss.
 */
export function aimEnd(rig: Rig, limb: keyof typeof LIMB_BONES, target: THREE.Vector3, w: number): number {
  if (w <= 0) return 0;
  const [, mName, eName] = LIMB_BONES[limb];
  const m = rig.bones[mName];
  const e = rig.bones[eName];
  m.getWorldPosition(vE);
  e.getWorldPosition(vW);
  const len = vW.distanceTo(vE);
  qM0.copy(m.quaternion);
  aim(m, vA.subVectors(vW, vE), vB.subVectors(target, vE));
  if (w < 1) {
    m.quaternion.copy(qM0.slerp(m.quaternion, w));
    m.updateMatrixWorld(true);
    return 0;
  }
  return Math.abs(vB.copy(target).sub(vE).length() - len);
}

/**
 * The two toe bends (degrees) that lay the toes level for the foot as it is posed now: bent up under the foot
 * (standing on the balls of the feet, a push-up: 0 flat to about 90) and curled the other way, onto the tops of
 * the toes (a planche lean with pointed feet). Null when the foot lies on its side.
 */
export function levelToes(rig: Rig, limb: 'fL' | 'fR', face?: THREE.Vector3 | null): [number, number] | null {
  rig.bones[limb === 'fL' ? 'footL' : 'footR'].getWorldQuaternion(qw);
  // the foot's toe direction and top against the surface's normal (up, or a wall's `face`): the bend that lays
  // the toes on it is atan2(−toe·n, top·n)
  vX.set(0, 0, 1).applyQuaternion(qw);
  vU.set(0, 1, 0).applyQuaternion(qw);
  const tn = face ? vX.dot(face) : vX.y;
  const un = face ? vU.dot(face) : vU.y;
  if (Math.abs(tn) + Math.abs(un) < 1e-3) return null;
  let up = Math.atan2(-tn, un) / D2R;
  if (up <= -90) up += 360;
  return [up, up - 180];
}

/** bend the toes at the toe joint (degrees, + = up toward the top of the foot, within what toes can do), blended by w */
export function bendToes(rig: Rig, limb: 'fL' | 'fR', bend: number, w: number) {
  if (w <= 0) return;
  const toes = rig.bones[limb === 'fL' ? 'toesL' : 'toesR'];
  toes.quaternion.slerp(q('x', -Math.min(Math.max(bend, -50), 110), qDes), Math.min(w, 1));
  toes.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- trunk surface (rolls, lying, sitting)

/**
 * The torso and head surface as a thinned set of the mesh's own vertices (one per 3 cm cell), skinned exactly
 * like the drawn figure: what touches the floor when the body lies, sits, rolls or stands on its head.
 */
interface Skin {
  n: number;
  /** points from this index on belong to the head */
  head: number;
  p: Float32Array;
  i: Uint8Array;
  w: Float32Array;
  y: Float64Array;
  m: Float64Array;
}
const SKIN = new WeakMap<THREE.SkinnedMesh, Skin>();
const TRUNK_BONES = new Set(['hips', 'spine', 'chest', 'neck', 'head', 'scapL', 'scapR'].map((b) => BI[b as BoneName]));
function trunkSkin(rig: Rig): Skin {
  const have = SKIN.get(rig.mesh);
  if (have) return have;
  const g = rig.mesh.geometry;
  const pos = g.getAttribute('position');
  const si = g.getAttribute('skinIndex');
  const sw = g.getAttribute('skinWeight');
  const cells = new Set<string>();
  const body: number[] = [];
  const head: number[] = [];
  const C = 0.03;
  for (let v = 0; v < pos.count; v++) {
    let best = 0;
    for (let k = 1; k < 4; k++) if (sw.getComponent(v, k) > sw.getComponent(v, best)) best = k;
    const bone = si.getComponent(v, best);
    if (!TRUNK_BONES.has(bone)) continue;
    const isHead = bone === BI.head;
    const cell = `${isHead ? 'h' : 't'}${Math.round(pos.getX(v) / C)},${Math.round(pos.getY(v) / C)},${Math.round(pos.getZ(v) / C)}`;
    if (cells.has(cell)) continue;
    cells.add(cell);
    (isHead ? head : body).push(v);
  }
  const all = [...body, ...head];
  const n = all.length;
  const s: Skin = { n, head: body.length, p: new Float32Array(n * 3), i: new Uint8Array(n * 4), w: new Float32Array(n * 4), y: new Float64Array(n), m: new Float64Array(BONES.length * 16) };
  all.forEach((v, j) => {
    s.p.set([pos.getX(v), pos.getY(v), pos.getZ(v)], j * 3);
    for (let k = 0; k < 4; k++) {
      s.i[j * 4 + k] = si.getComponent(v, k);
      s.w[j * 4 + k] = sw.getComponent(v, k);
    }
  });
  SKIN.set(rig.mesh, s);
  return s;
}

const _sm = new THREE.Matrix4();
/** skin the trunk points; fills skin.y with heights and, when given, `out` with positions */
function skinTrunk(rig: Rig, out?: THREE.Vector3[]): Skin {
  const s = trunkSkin(rig);
  const inv = rig.mesh.skeleton.boneInverses;
  const bones = rig.mesh.skeleton.bones;
  for (let b = 0; b < bones.length; b++) s.m.set(_sm.multiplyMatrices(bones[b].matrixWorld, inv[b]).elements, b * 16);
  const { p, i, w, m } = s;
  for (let j = 0; j < s.n; j++) {
    const px = p[j * 3];
    const py = p[j * 3 + 1];
    const pz = p[j * 3 + 2];
    let x = 0;
    let y = 0;
    let z = 0;
    for (let k = 0; k < 4; k++) {
      const wt = w[j * 4 + k];
      if (wt === 0) continue;
      const o = i[j * 4 + k] * 16;
      x += wt * (m[o] * px + m[o + 4] * py + m[o + 8] * pz + m[o + 12]);
      y += wt * (m[o + 1] * px + m[o + 5] * py + m[o + 9] * pz + m[o + 13]);
      z += wt * (m[o + 2] * px + m[o + 6] * py + m[o + 10] * pz + m[o + 14]);
    }
    s.y[j] = y;
    if (out) (out[j] ??= new THREE.Vector3()).set(x, y, z);
  }
  if (out) out.length = s.n;
  return s;
}

/** world positions of the trunk and head surface points */
export function trunkPoints(rig: Rig, out: THREE.Vector3[] = []): THREE.Vector3[] {
  skinTrunk(rig, out);
  return out;
}

/** a soft minimum of heights a..b: the body rolls smoothly from one point to the next instead of rocking on corners */
function softLow(y: Float64Array, a: number, b: number) {
  let m = Infinity;
  for (let j = a; j < b; j++) m = Math.min(m, y[j]);
  const k = 0.006;
  let sw = 0;
  let sy = 0;
  for (let j = a; j < b; j++) {
    const e = Math.exp(-(y[j] - m) / k);
    sw += e;
    sy += e * y[j];
  }
  return sy / sw;
}

/** height of the underside of the trunk and head (within a few millimetres of the lowest point) */
export function trunkFloor(rig: Rig): number {
  const s = skinTrunk(rig);
  return softLow(s.y, 0, s.n);
}

/** height of the underside of the head */
export function headFloor(rig: Rig): number {
  const s = skinTrunk(rig);
  return softLow(s.y, s.head, s.n);
}

// ---------------------------------------------------------------- attach points for props

const ATTACH: Record<string, [BoneName, V3]> = {
  hL: ['handL', [0, -0.068, 0]],
  hR: ['handR', [0, -0.068, 0]],
  fL: ['footL', [0, -0.07, 0.06]],
  fR: ['footR', [0, -0.07, 0.06]],
  kL: ['shinL', [0, 0, 0]],
  kR: ['shinR', [0, 0, 0]],
  hips: ['hips', [0, -0.05, 0]],
  chest: ['chest', [0, 0.12, 0.11]],
  back: ['chest', [0, 0.1, -0.12]],
  head: ['head', [0, 0.11, 0]],
};
const _ap = new THREE.Vector3();
/** world position of an attach point (see Attach in types.ts) */
export function attachPoint(rig: Rig, name: string, out = new THREE.Vector3()): THREE.Vector3 {
  if (name === 'hands' || name === 'feet') {
    const [a, b] = name === 'hands' ? ['hL', 'hR'] : ['fL', 'fR'];
    attachPoint(rig, a, out);
    attachPoint(rig, b, _ap);
    return out.add(_ap).multiplyScalar(0.5);
  }
  const [bone, off] = ATTACH[name] ?? ATTACH.hips;
  return out.set(...off).applyMatrix4(rig.bones[bone].matrixWorld);
}

/** a few surface points (world) for framing, ground checks and diagnostics */
const MARKS: [BoneName, V3][] = [
  ['head', [0, 0.215, -0.01]],
  ['head', [0, 0.08, 0.11]],
  ['hips', [0, -0.1, 0]],
  ['chest', [0.17, 0.12, 0]],
  ['chest', [-0.17, 0.12, 0]],
  ['fingL', [0, -0.095, 0]],
  ['fingR', [0, -0.095, 0]],
  ['foreL', [0, 0, 0]],
  ['foreR', [0, 0, 0]],
  ['shinL', [0, 0, 0.04]],
  ['shinR', [0, 0, 0.04]],
  ['footL', [0, -0.08, -0.055]],
  ['footR', [0, -0.08, -0.055]],
  ['toesL', [0, -0.01, 0.06]],
  ['toesR', [0, -0.01, 0.06]],
  ['handL', [0, -0.05, 0]],
  ['handR', [0, -0.05, 0]],
];
const _m = new THREE.Vector3();
export function markers(rig: Rig, out: THREE.Vector3[] = []): THREE.Vector3[] {
  MARKS.forEach(([bone, off], i) => {
    _m.set(...off).applyMatrix4(rig.bones[bone].matrixWorld);
    (out[i] ??= new THREE.Vector3()).copy(_m);
  });
  out.length = MARKS.length;
  return out;
}
