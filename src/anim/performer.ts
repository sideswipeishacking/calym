/**
 * Plays a motion on the rig without drawing anything: keyframes, hand/foot pins (IK) and checks.
 * The Viewer draws a Performer; the motion checker runs one in Node.
 */
import * as THREE from 'three';
import { ankleForBall, applyPose, createRig, effector, flatten, holdWorld, markers, reach, toePoint, type Rig } from './rig.ts';
import { compile, keyTime, NCH, sample, type Timeline } from './timeline.ts';
import type { Contact, Limb, Motion } from './types';

/** seconds a pin takes to blend in before `from` and out after `to` */
export const RAMP = 0.1;
const SIDE: Record<Limb, 1 | -1> = { hL: 1, hR: -1, fL: 1, fR: -1 };

interface Pin {
  limb: Limb;
  from: number;
  to: number;
  target: THREE.Vector3;
  flat: boolean;
  turn: number;
  toes: boolean;
}

export interface Diagnostics {
  duration: number;
  /** lowest body point and when (metres; below −0.015 means the body sinks into the floor) */
  lowest: { y: number; t: number; part: string };
  /** largest IK miss: a pinned hand/foot that cannot reach its target (metres) */
  miss: { d: number; t: number; limb: string };
  /** peak acceleration of any body point (m/s², sampled at 240 Hz); a spike means a visible snap */
  pop: { a: number; t: number; part: string };
  /** a cycle's end pose differs from its start (degrees or metres, largest channel); should be ~0 */
  seam: number;
  bounds: { min: number[]; max: number[] };
}

export const MARKER_NAMES = ['head top', 'face', 'pelvis', 'left shoulder', 'right shoulder', 'left fingertips', 'right fingertips', 'left elbow', 'right elbow', 'left knee', 'right knee', 'left heel', 'right heel', 'left toes', 'right toes', 'left palm', 'right palm'];

export class Performer {
  readonly rig: Rig;
  motion: Motion | null = null;
  tl: Timeline | null = null;
  /** pelvis heading of the current frame (degrees) */
  heading = 0;
  readonly bounds = new THREE.Box3();
  private pins: Pin[] = [];
  private vec = new Float64Array(NCH);
  private target = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private keep = new THREE.Quaternion();

  constructor(rig: Rig = createRig()) {
    this.rig = rig;
  }

  get duration() {
    return this.tl?.D ?? 0;
  }

  /** natural time of the motion's still frame */
  stillTime() {
    if (!this.motion) return 0;
    return this.motion.still !== undefined ? keyTime(this.motion, this.motion.still) - this.motion.keys[0].t : this.duration * 0.5;
  }

  load(m: Motion, extraFrame: THREE.Vector3[] = []) {
    this.motion = m;
    this.tl = compile(m);
    this.resolvePins(m.contacts ?? []);
    this.measure(extraFrame);
  }

  /** pose the rig at natural time t (seconds from the first key); returns IK misses per fully pinned limb */
  pose(t: number): [Limb, number][] {
    const out: [Limb, number][] = [];
    if (!this.tl) return out;
    const breath = sample(this.tl, t, this.vec);
    applyPose(this.rig, this.vec, breath, t);
    const heading = (this.heading = this.vec[3]);
    // legs first so the hips settle, then arms; overlapping pins on one limb crossfade
    for (const limb of ['fL', 'fR', 'hL', 'hR'] as Limb[]) {
      let sum = 0;
      let top = 0;
      let flatW = 0;
      let toeW = 0;
      let turn = 0;
      this.target.set(0, 0, 0);
      for (const p of this.pins) {
        if (p.limb !== limb) continue;
        const w = this.pinWeight(p, t);
        if (w <= 0) continue;
        const at = p.toes ? ankleForBall(this.rig, limb as 'fL' | 'fR', p.target, this.tmp) : p.target;
        this.target.addScaledVector(at, w);
        sum += w;
        top = Math.max(top, w);
        if (p.flat) {
          flatW += w;
          turn += p.turn * w;
        }
        if (p.toes) toeW += w;
      }
      if (sum <= 0) continue;
      this.target.multiplyScalar(1 / sum);
      const foot = limb[0] === 'f' ? this.rig.bones[limb === 'fL' ? 'footL' : 'footR'] : null;
      if (foot && toeW > 0) foot.getWorldQuaternion(this.keep);
      const missed = reach(this.rig, limb, this.target, top);
      if (top > 0.99) out.push([limb, missed]);
      if (foot && toeW > 0) holdWorld(foot, this.keep, (top * toeW) / sum);
      if (flatW > 0) flatten(this.rig, limb, this.naturalYaw(limb, heading) + (turn / flatW) * SIDE[limb], (top * flatW) / sum);
    }
    return out;
  }

  diagnostics(): Diagnostics {
    const D = this.duration;
    const lowest = { y: Infinity, t: 0, part: '' };
    const miss = { d: 0, t: 0, limb: '' };
    const pop = { a: 0, t: 0, part: '' };
    const dt = 1 / 240;
    const n = Math.max(2, Math.ceil(D / dt));
    let p0: THREE.Vector3[] | null = null;
    let p1: THREE.Vector3[] | null = null;
    for (let i = 0; i <= n; i++) {
      const t = Math.min(i * dt, D);
      const misses = this.pose(t);
      const pts = markers(this.rig).map((p) => p.clone());
      pts.forEach((p, k) => p.y < lowest.y && Object.assign(lowest, { y: p.y, t, part: MARKER_NAMES[k] }));
      for (const [limb, d] of misses) if (d > miss.d) Object.assign(miss, { d, t, limb });
      if (p0 && p1) {
        for (let k = 0; k < pts.length; k++) {
          const a = Math.hypot(pts[k].x - 2 * p1[k].x + p0[k].x, pts[k].y - 2 * p1[k].y + p0[k].y, pts[k].z - 2 * p1[k].z + p0[k].z) / (dt * dt);
          if (a > pop.a) Object.assign(pop, { a, t: t - dt, part: MARKER_NAMES[k] });
        }
      }
      p0 = p1;
      p1 = pts;
    }
    let seam = 0;
    if (this.tl?.cycle) {
      const first = this.tl.V[0];
      const last = this.tl.V[this.tl.V.length - 1];
      for (let j = 0; j < NCH; j++) {
        let d = Math.abs(last[j] - first[j]);
        // angles a whole turn apart are the same pose
        if (j >= 3) d = Math.min(d % 360, 360 - (d % 360));
        seam = Math.max(seam, d);
      }
    }
    const r3 = (x: number) => +x.toFixed(3);
    return {
      duration: r3(D),
      lowest: { y: r3(lowest.y), t: +lowest.t.toFixed(2), part: lowest.part },
      miss: { d: r3(miss.d), t: +miss.t.toFixed(2), limb: miss.limb },
      pop: { a: Math.round(pop.a), t: +pop.t.toFixed(2), part: pop.part },
      seam: r3(seam),
      bounds: { min: this.bounds.min.toArray().map((x) => +x.toFixed(2)), max: this.bounds.max.toArray().map((x) => +x.toFixed(2)) },
    };
  }

  // ------------------------------------------------------------ internals

  private yUp = new THREE.Vector3();
  private yFwd = new THREE.Vector3();
  private yQ = new THREE.Quaternion();
  private yK = new THREE.Vector3();
  private yA = new THREE.Vector3();
  /**
   * Which way a flat hand's fingers or a flat foot's toes point (degrees, 0 = +z), from the body itself:
   * fingers toward the head when the body is near horizontal (push-up), toward the chest side when
   * upside down (handstand); toes the way the knee points (knees track over the toes).
   */
  private naturalYaw(limb: Limb, heading: number) {
    const B = this.rig.bones;
    if (limb[0] === 'h') {
      B.chest.getWorldQuaternion(this.yQ);
      this.yUp.set(0, 1, 0).applyQuaternion(this.yQ);
      this.yFwd.set(0, 0, 1).applyQuaternion(this.yQ);
      this.yUp.y = 0;
      this.yFwd.y = 0;
      this.yUp.addScaledVector(this.yFwd, 0.5);
    } else {
      B.hips.getWorldQuaternion(this.yQ);
      this.yUp.set(0, 0, 1).applyQuaternion(this.yQ);
      this.yUp.y = 0;
      B[limb === 'fL' ? 'shinL' : 'shinR'].getWorldPosition(this.yK);
      B[limb === 'fL' ? 'footL' : 'footR'].getWorldPosition(this.yA);
      this.yK.sub(this.yA);
      this.yK.y = 0;
      this.yUp.addScaledVector(this.yK, 2);
    }
    if (this.yUp.lengthSq() < 1e-6) return heading;
    return (Math.atan2(this.yUp.x, this.yUp.z) * 180) / Math.PI;
  }

  private resolvePins(contacts: Contact[]) {
    this.pins = [];
    const tl = this.tl;
    if (!tl || !this.motion) return;
    const t0 = this.motion.keys.reduce((m, k) => Math.min(m, k.t), Infinity);
    for (const c of contacts) {
      for (const limb of Array.isArray(c.limb) ? c.limb : [c.limb]) {
        const from = c.from - t0;
        const toes = c.on === 'toes' && limb[0] === 'f';
        const target = new THREE.Vector3();
        if (c.at) target.set(...c.at);
        else {
          const breath = sample(tl, from, this.vec);
          applyPose(this.rig, this.vec, breath, from);
          if (toes) toePoint(this.rig, limb as 'fL' | 'fR', target);
          else effector(this.rig, limb, target);
        }
        if (c.y === 'floor') target.y = toes ? 0.022 : limb[0] === 'h' ? 0.03 : 0.08;
        else if (typeof c.y === 'number') target.y = c.y;
        this.pins.push({ limb, from, to: c.to - t0, target, flat: !toes && (c.flat ?? c.y === 'floor'), turn: c.turn ?? 0, toes });
      }
    }
  }

  private pinWeight(p: Pin, t: number) {
    const D = this.duration;
    if (p.from <= 0 && p.to >= D) return 1;
    if (t >= p.from && t <= p.to) return 1;
    const s = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
    // cycles: a pin touching the loop point carries across it
    if (this.tl?.cycle) {
      if (p.to >= D && t < p.from) return Math.max(s(1 - (p.from - t) / RAMP), t <= p.to - D ? 1 : s(1 - (t - (p.to - D)) / RAMP));
      if (p.from <= 0 && t > p.to) return Math.max(s(1 - (t - p.to) / RAMP), t >= p.from + D ? 1 : s(1 - (p.from + D - t) / RAMP));
    }
    if (t < p.from) return s(1 - (p.from - t) / RAMP);
    return s(1 - (t - p.to) / RAMP);
  }

  private measure(extra: THREE.Vector3[]) {
    const box = this.bounds.makeEmpty();
    const D = this.duration;
    const n = Math.max(24, Math.min(120, Math.round(D * 20)));
    for (let i = 0; i <= n; i++) {
      this.pose((i / n) * D);
      for (const p of markers(this.rig)) box.expandByPoint(p);
    }
    for (const p of extra) box.expandByPoint(p);
    box.min.y = Math.min(box.min.y, 0);
    box.expandByScalar(0.06);
  }
}
