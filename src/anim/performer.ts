/**
 * Plays a motion on the rig without drawing anything: keyframes, pins (IK) and checks.
 * The Viewer draws a Performer; the motion checker runs one in Node.
 */
import * as THREE from 'three';
import {
  aimEnd,
  aimJoint,
  ankleForBall,
  applyPose,
  bendToes,
  createRig,
  crownPoint,
  effector,
  effectorFor,
  flatten,
  headFloor,
  heelPoint,
  indexPoint,
  holdWorld,
  levelToes,
  untwistWrist,
  markers,
  reach,
  tipPoint,
  toePoint,
  trunkFloor,
  trunkPoints,
  type Rig,
} from './rig.ts';
import { sink, supportTop } from './surface.ts';
import { compile, keyTime, NCH, NPOSE, sample, type Timeline } from './timeline.ts';
import type { Contact, Limb, Motion, V3 } from './types';

/** seconds a pin takes to blend in before `from` and out after `to` */
export const RAMP = 0.1;
type HandFoot = 'hL' | 'hR' | 'fL' | 'fR';
const SIDE: Record<HandFoot, 1 | -1> = { hL: 1, hR: -1, fL: 1, fR: -1 };

/** height above the supporting surface of each pinned point when it rests there (y: 'floor' / 'surface') */
function restHeight(limb: Limb, on: Contact['on'] | null): number {
  if (limb === 'head' || limb === 'trunk') return 0.003;
  if (limb[0] === 'k') return 0.055;
  if (limb[0] === 'e') return 0.04;
  if (on === 'toes') return 0.022;
  if (on === 'heel') return 0.004;
  if (on === 'fingers' || on === 'finger') return 0.006;
  if (limb[0] === 'h') return 0.03;
  return 0.08;
}

interface Path {
  T: number[];
  P: THREE.Vector3[];
  S: THREE.Vector3[];
}

interface Pin {
  limb: Limb;
  from: number;
  to: number;
  target: THREE.Vector3;
  path: Path | null;
  flat: boolean;
  turn: number;
  /** fixed direction from the motion (`yaw`), else the direction frozen at plant time (null until recorded) */
  yaw: number | null;
  frozen: number | null;
  pivot: boolean;
  face: THREE.Vector3 | null;
  on: Contact['on'] | null;
  /** toes pins: rest on the tops of curled toes instead of toes bent up under the foot (chosen at plant time) */
  curl: boolean;
}

export interface Diagnostics {
  duration: number;
  /** lowest body point and when (metres; below −0.015 means the body sinks into the floor) */
  lowest: { y: number; t: number; part: string };
  /** deepest the body goes into the floor or a prop (metres; mats allow a little give) */
  sink: { d: number; t: number; part: string; into: string };
  /** largest IK miss: a pinned hand/foot/knee/elbow that cannot reach its target (metres) */
  miss: { d: number; t: number; limb: string };
  /** peak acceleration of any body point (m/s², sampled at 240 Hz); a spike means a visible snap */
  pop: { a: number; t: number; part: string };
  /** a cycle's end pose differs from its start (degrees or metres, largest channel); should be ~0 */
  seam: number;
  /** largest twist left at a wrist (degrees) after the forearm turned as far as it can: the hand points a way the arm cannot */
  wrist: { d: number; t: number; limb: string };
  bounds: { min: number[]; max: number[] };
}

export const MARKER_NAMES = ['head top', 'face', 'pelvis', 'left shoulder', 'right shoulder', 'left fingertips', 'right fingertips', 'left elbow', 'right elbow', 'left knee', 'right knee', 'left heel', 'right heel', 'left toes', 'right toes', 'left palm', 'right palm'];

/** a monotone path through [time, position] waypoints (each axis on its own, resting at both ends) */
export function makePath(points: [number, V3][], t0 = 0): Path {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  const T = sorted.map((p) => p[0] - t0);
  const P = sorted.map((p) => new THREE.Vector3(...p[1]));
  const n = T.length;
  const S = P.map(() => new THREE.Vector3());
  for (let i = 1; i < n - 1; i++) {
    for (const ax of ['x', 'y', 'z'] as const) {
      const h0 = T[i] - T[i - 1];
      const h1 = T[i + 1] - T[i];
      const d0 = (P[i][ax] - P[i - 1][ax]) / (h0 || 1e-6);
      const d1 = (P[i + 1][ax] - P[i][ax]) / (h1 || 1e-6);
      S[i][ax] = d0 * d1 <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
    }
  }
  return { T, P, S };
}

export function pathAt(p: Path, t: number, out: THREE.Vector3) {
  const { T, P, S } = p;
  const n = T.length;
  if (n === 1 || t <= T[0]) return out.copy(P[0]);
  if (t >= T[n - 1]) return out.copy(P[n - 1]);
  let i = 0;
  while (i < n - 2 && T[i + 1] <= t) i++;
  const h = T[i + 1] - T[i];
  const u = h > 0 ? (t - T[i]) / h : 0;
  const u2 = u * u;
  const u3 = u2 * u;
  const a = 2 * u3 - 3 * u2 + 1;
  const b = u3 - 2 * u2 + u;
  const c = -2 * u3 + 3 * u2;
  const d = u3 - u2;
  for (const ax of ['x', 'y', 'z'] as const) out[ax] = a * P[i][ax] + b * h * S[i][ax] + c * P[i + 1][ax] + d * h * S[i + 1][ax];
  return out;
}

export class Performer {
  readonly rig: Rig;
  motion: Motion | null = null;
  tl: Timeline | null = null;
  /** pelvis heading of the current frame (degrees) */
  heading = 0;
  readonly bounds = new THREE.Box3();
  private pins: Pin[] = [];
  /** the trampoline bed's depth over time, and its depth in the current frame */
  private bedPath: Path | null = null;
  private bed = 0;
  private vec = new Float64Array(NCH);
  private target = new THREE.Vector3();
  private jt = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();
  private shift = new THREE.Vector3();
  private keep = new THREE.Quaternion();
  /** while recording plant directions: the pin whose live direction to keep */
  private capture: Pin | null = null;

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
    this.bedPath = m.bed?.length ? makePath(m.bed.map(([t, d]) => [t, [0, d, 0]]), m.keys.reduce((a, k) => Math.min(a, k.t), Infinity)) : null;
    this.resolvePins(m.contacts ?? []);
    this.measure(extraFrame);
  }

  /** where a pin's target is at time t; pins on a trampoline sink with its bed (a wall's do not) */
  private pinTarget(p: Pin, t: number, out: THREE.Vector3) {
    this.pathTarget(p, t, out);
    if (!p.face) out.y -= this.bed;
    return out;
  }

  private pathTarget(p: Pin, t: number, out: THREE.Vector3) {
    if (!p.path) return out.copy(p.target);
    // cycles: a moving pin carried across the loop point reads its path a loop earlier or later (pinWeight); its
    // own fade at the far end still reads the path as it is
    if (this.tl?.cycle) {
      const D = this.duration;
      if (p.to >= D && t < p.from && t - (p.to - D) < p.from - t) t += D;
      else if (p.from <= 0 && t > p.to && p.from + D - t < t - p.to) t -= D;
    }
    return pathAt(p.path, t, out);
  }

  /** pose the rig at natural time t (seconds from the first key); returns IK misses per fully pinned part */
  pose(t: number): [Limb, number][] {
    const out: [Limb, number][] = [];
    if (!this.tl) return out;
    const breath = sample(this.tl, t, this.vec);
    this.bed = this.bedPath ? pathAt(this.bedPath, t, this.tmp).y : 0;
    this.vec[1] -= this.bed;
    applyPose(this.rig, this.vec, breath, t);
    const heading = (this.heading = this.vec[3]);
    const B = this.rig.bones;

    // 1. whole-body contacts: the crown of the head stays put (headstand); the trunk rests on the floor (rolls, lying)
    let headW = 0;
    this.shift.set(0, 0, 0);
    let crown: THREE.Vector3 | null = null;
    for (const p of this.pins) {
      if (p.limb !== 'head') continue;
      const w = this.pinWeight(p, t);
      if (w <= 0) continue;
      // the crown holds its place on the floor; the head's underside sits at the pin's height
      crown ??= this.headPoint(this.tmp2);
      this.shift.addScaledVector(this.pinTarget(p, t, this.tmp).sub(crown), w);
      headW += w;
    }
    if (headW > 0) {
      this.shift.multiplyScalar(Math.min(headW, 1) / headW);
      B.hips.position.add(this.shift);
      this.rig.mesh.updateMatrixWorld(true);
    }
    let trunkW = 0;
    let trunkY = 0;
    for (const p of this.pins) {
      if (p.limb !== 'trunk') continue;
      const w = this.pinWeight(p, t);
      if (w <= 0) continue;
      trunkY += this.pinTarget(p, t, this.tmp).y * w;
      trunkW += w;
    }
    if (trunkW > 0) {
      B.hips.position.y += (trunkY / trunkW - trunkFloor(this.rig)) * Math.min(trunkW, 1);
      this.rig.mesh.updateMatrixWorld(true);
    }

    // 2. legs first so the hips settle, then arms; overlapping pins on one part crossfade
    for (const [joint, limb] of [
      ['kL', 'fL'],
      ['kR', 'fR'],
      ['eL', 'hL'],
      ['eR', 'hR'],
    ] as ['kL' | 'kR' | 'eL' | 'eR', HandFoot][]) {
      const leg = limb[0] === 'f';
      const endBone = B[leg ? (limb === 'fL' ? 'footL' : 'footR') : limb === 'hL' ? 'handL' : 'handR'];
      const endPins: [Pin, number][] = [];
      for (const p of this.pins) {
        if (p.limb !== limb) continue;
        const w = this.pinWeight(p, t);
        if (w > 0) endPins.push([p, w]);
      }
      let jSum = 0;
      let jTop = 0;
      this.jt.set(0, 0, 0);
      for (const p of this.pins) {
        if (p.limb !== joint) continue;
        const w = this.pinWeight(p, t);
        if (w <= 0) continue;
        this.jt.addScaledVector(this.pinTarget(p, t, this.tmp), w);
        jSum += w;
        jTop = Math.max(jTop, w);
      }
      if (!endPins.length && jSum <= 0) continue;

      // the end pin (hand/foot): blended wrist/ankle target; `on` pins keep the posed hand/foot angle to the world
      let sum = 0;
      let top = 0;
      let keepW = 0;
      let toeW = 0;
      let toePin: Pin | null = null;
      let toeTop = 0;
      this.target.set(0, 0, 0);
      if (endPins.some(([p]) => p.on)) endBone.getWorldQuaternion(this.keep);
      for (const [p, w] of endPins) {
        const at = this.pinTarget(p, t, this.tmp);
        if (p.on === 'toes') ankleForBall(this.rig, limb as 'fL' | 'fR', at, at);
        else if (p.on === 'heel') effectorFor(this.rig, limb, heelPoint(this.rig, limb as 'fL' | 'fR', this.tmp2), at, at);
        else if (p.on === 'fingers') effectorFor(this.rig, limb, tipPoint(this.rig, limb as 'hL' | 'hR', this.tmp2), at, at);
        else if (p.on === 'finger') effectorFor(this.rig, limb, indexPoint(this.rig, limb as 'hL' | 'hR', this.tmp2), at, at);
        this.target.addScaledVector(at, w);
        sum += w;
        top = Math.max(top, w);
        if (p.on) keepW += w;
        if (p.on === 'toes') {
          toeW += w;
          if (w > toeTop) {
            toeTop = w;
            toePin = p;
          }
        }
      }
      if (sum > 0) this.target.multiplyScalar(1 / sum);

      let missed = 0;
      if (sum > 0) missed = reach(this.rig, limb, this.target, top);
      if (jSum > 0) {
        // knee/elbow pin: turn the thigh/upper arm onto it, then the shin/forearm back onto the end pin
        this.jt.multiplyScalar(1 / jSum);
        const jm = aimJoint(this.rig, joint, this.jt, jTop);
        if (jTop > 0.99) out.push([joint, jm]);
        if (sum > 0) missed = aimEnd(this.rig, limb, this.target, top);
      }
      if (sum > 0 && top > 0.99) out.push([limb, missed]);
      if (keepW > 0) holdWorld(endBone, this.keep, (top * keepW) / sum);
      if (toePin) this.levelTheToes(limb as 'fL' | 'fR', endPins, toePin, (top * toeW) / sum);
      if (sum > 0) this.flattenEnd(limb, endPins, top, sum, heading);
    }
    // a wrist cannot twist: the forearm takes any turn of the hand about the arm (a hand put on a surface, or the
    // wrist bend's own small turn), every frame, so nothing jumps when a pin lets go
    this.wristLeft.hL = untwistWrist(this.rig, 'hL');
    this.wristLeft.hR = untwistWrist(this.rig, 'hR');
    return out;
  }

  /**
   * toes pinned on the floor lie level: bent up under the foot (0 to about 110 degrees) or curled onto their tops
   * (up to about 50). Each pin takes the one the toes can do at its plant time (the nearer one if neither) and
   * keeps it, so the toes follow the foot smoothly while it is down
   */
  private levelTheToes(limb: 'fL' | 'fR', pins: [Pin, number][], main: Pin, w: number) {
    const level = levelToes(this.rig, limb, main.face);
    if (!level) return;
    const short = (x: number) => Math.max(x - 110, -50 - x, 0);
    for (const [p] of pins) if (p === this.capture && p.on === 'toes') p.curl = short(level[1]) < short(level[0]);
    bendToes(this.rig, limb, main.curl ? level[1] : level[0], w);
  }

  /** lay flat hands/feet on their surface, fingers/toes in the planted direction */
  private flattenEnd(limb: HandFoot, pins: [Pin, number][], top: number, sum: number, heading: number) {
    let flatW = 0;
    let cx = 0;
    let cz = 0;
    let face: THREE.Vector3 | null = null;
    let faceW = 0;
    let live: number | null = null;
    for (const [p, w] of pins) {
      if (!p.flat) continue;
      let ang: number;
      if (p.yaw !== null) ang = p.yaw;
      else if (p.face) ang = p.turn;
      else {
        if (p.frozen === null || p.pivot) {
          live ??= this.naturalYaw(limb, heading);
          if (this.capture === p) p.frozen = live;
        }
        ang = (p.pivot || p.frozen === null ? live! : p.frozen) + p.turn * SIDE[limb];
      }
      cx += Math.sin((ang * Math.PI) / 180) * w;
      cz += Math.cos((ang * Math.PI) / 180) * w;
      flatW += w;
      if (w > faceW) {
        faceW = w;
        face = p.face;
      }
    }
    if (flatW <= 0) return;
    flatten(this.rig, limb, (Math.atan2(cx, cz) * 180) / Math.PI, (top * flatW) / sum, face);
  }

  diagnostics(): Diagnostics {
    const D = this.duration;
    const lowest = { y: Infinity, t: 0, part: '' };
    const deep = { d: -Infinity, t: 0, part: '', into: '' };
    const miss = { d: 0, t: 0, limb: '' };
    const pop = { a: 0, t: 0, part: '' };
    const wrist = { d: 0, t: 0, limb: '' };
    const dt = 1 / 240;
    const n = Math.max(2, Math.ceil(D / dt));
    const props = this.motion?.props ?? [];
    let p0: THREE.Vector3[] | null = null;
    let p1: THREE.Vector3[] | null = null;
    const trunk: THREE.Vector3[] = [];
    const check = (p: THREE.Vector3, part: string, t: number) => {
      const s = sink(props, p.x, p.y, p.z);
      if (s.d > deep.d) Object.assign(deep, { d: s.d, t, part, into: s.into });
    };
    for (let i = 0; i <= n; i++) {
      const t = Math.min(i * dt, D);
      const misses = this.pose(t);
      const pts = markers(this.rig).map((p) => p.clone());
      pts.forEach((p, k) => p.y < lowest.y && Object.assign(lowest, { y: p.y, t, part: MARKER_NAMES[k] }));
      pts.forEach((p, k) => check(p, MARKER_NAMES[k], t));
      if (i % 4 === 0) trunkPoints(this.rig, trunk).forEach((p) => check(p, 'back/trunk', t));
      for (const [limb, d] of misses) if (d > miss.d) Object.assign(miss, { d, t, limb });
      for (const limb of ['hL', 'hR'] as const) if (Math.abs(this.wristLeft[limb]) > wrist.d) Object.assign(wrist, { d: Math.abs(this.wristLeft[limb]), t, limb });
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
      for (let j = 0; j < NPOSE; j++) {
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
      sink: { d: r3(Math.max(deep.d, 0)), t: +deep.t.toFixed(2), part: deep.part, into: deep.into },
      miss: { d: r3(miss.d), t: +miss.t.toFixed(2), limb: miss.limb },
      pop: { a: Math.round(pop.a), t: +pop.t.toFixed(2), part: pop.part },
      seam: r3(seam),
      wrist: { d: Math.round(wrist.d), t: +wrist.t.toFixed(2), limb: wrist.limb },
      bounds: { min: this.bounds.min.toArray().map((x) => +x.toFixed(2)), max: this.bounds.max.toArray().map((x) => +x.toFixed(2)) },
    };
  }

  // ------------------------------------------------------------ internals

  /** twist left at each wrist by the last pose (degrees) */
  private wristLeft = { hL: 0, hR: 0 };
  private yU = new THREE.Vector3();
  private yF = new THREE.Vector3();
  private yQ = new THREE.Quaternion();
  private yQ2 = new THREE.Quaternion();
  private yDown = new THREE.Vector3(0, -1, 0);
  private yK = new THREE.Vector3();
  private yA = new THREE.Vector3();
  /**
   * Which way a flat hand's fingers or a flat foot's toes point (degrees, 0 = +z), from the body itself.
   * Hands, from the chest's up (u) and forward (f) directions, −f.y·u + u.y·f laid flat: toward the head lying
   * face down (push-up), toward the feet lying face up (bridge, crab), forward sitting or standing upright,
   * toward the back side upside down (handstand). It stays well defined through every somersault angle.
   * Feet: the way the knee points (knees track over the toes).
   */
  private naturalYaw(limb: HandFoot, heading: number) {
    const B = this.rig.bones;
    if (limb[0] === 'h') {
      B.chest.getWorldQuaternion(this.yQ);
      this.yU.set(0, 1, 0).applyQuaternion(this.yQ);
      this.yF.set(0, 0, 1).applyQuaternion(this.yQ);
      const fy = this.yF.y;
      const uy = this.yU.y;
      this.yU.y = 0;
      this.yF.y = 0;
      this.yK.copy(this.yU).multiplyScalar(-fy).addScaledVector(this.yF, uy);
      if (this.yK.lengthSq() < 1e-4) this.yK.copy(this.yU);
      this.yU.copy(this.yK);
    } else {
      // a foot goes down the way it is posed: turn it the least way that puts the sole on the floor and take where
      // the toes then point (a pointed foot landing from a handstand still lands toes forward)
      B[limb === 'fL' ? 'footL' : 'footR'].getWorldQuaternion(this.yQ);
      this.yK.set(0, -1, 0).applyQuaternion(this.yQ);
      if (this.yK.y < 0.6) {
        this.yQ2.setFromUnitVectors(this.yK, this.yDown);
        this.yU.set(0, 0, 1).applyQuaternion(this.yQ).applyQuaternion(this.yQ2);
        this.yU.y = 0;
      } else {
        // sole up (a foot that is upside down): fall back on the hips and the knee
        B.hips.getWorldQuaternion(this.yQ);
        this.yU.set(0, 0, 1).applyQuaternion(this.yQ);
        this.yU.y = 0;
        B[limb === 'fL' ? 'shinL' : 'shinR'].getWorldPosition(this.yK);
        B[limb === 'fL' ? 'footL' : 'footR'].getWorldPosition(this.yA);
        this.yK.sub(this.yA);
        this.yK.y = 0;
        this.yU.addScaledVector(this.yK, 2);
      }
    }
    if (this.yU.lengthSq() < 1e-6) return heading;
    return (Math.atan2(this.yU.x, this.yU.z) * 180) / Math.PI;
  }

  /** the crown of the head across the floor (x, z) and the head's underside (y) */
  private headPoint(out: THREE.Vector3) {
    crownPoint(this.rig, out);
    out.y = headFloor(this.rig);
    return out;
  }

  /** where the posed body puts the part a pin holds */
  private posedPoint(limb: Limb, on: Contact['on'] | null, out: THREE.Vector3) {
    const B = this.rig.bones;
    if (limb === 'head') return this.headPoint(out);
    if (limb === 'trunk') return out.set(B.hips.position.x, trunkFloor(this.rig), B.hips.position.z);
    if (limb[0] === 'k') return B[limb === 'kL' ? 'shinL' : 'shinR'].getWorldPosition(out);
    if (limb[0] === 'e') return B[limb === 'eL' ? 'foreL' : 'foreR'].getWorldPosition(out);
    if (on === 'toes') return toePoint(this.rig, limb as 'fL' | 'fR', out);
    if (on === 'heel') return heelPoint(this.rig, limb as 'fL' | 'fR', out);
    if (on === 'fingers') return tipPoint(this.rig, limb as 'hL' | 'hR', out);
    if (on === 'finger') return indexPoint(this.rig, limb as 'hL' | 'hR', out);
    return effector(this.rig, limb as HandFoot, out);
  }

  private resolvePins(contacts: Contact[]) {
    this.pins = [];
    const tl = this.tl;
    if (!tl || !this.motion) return;
    const props = this.motion.props ?? [];
    const t0 = this.motion.keys.reduce((m, k) => Math.min(m, k.t), Infinity);
    for (const c of contacts) {
      for (const limb of Array.isArray(c.limb) ? c.limb : [c.limb]) {
        const from = c.from - t0;
        const handFoot = limb[0] === 'h' || limb[0] === 'f';
        const on = (c.on === 'toes' || c.on === 'heel') && limb[0] === 'f' ? c.on : (c.on === 'fingers' || c.on === 'finger') && limb[0] === 'h' ? c.on : null;
        const resting = c.y === 'floor' || c.y === 'surface';
        const flat = handFoot && !on && (c.flat ?? resting);
        const snap = (v: THREE.Vector3) => {
          if (c.y === 'floor') v.y = restHeight(limb, on);
          else if (c.y === 'surface') v.y = supportTop(props, v.x, v.z) + restHeight(limb, on);
          else if (typeof c.y === 'number') v.y = c.y;
          return v;
        };
        const target = new THREE.Vector3();
        let path: Path | null = null;
        if (c.moves?.length) {
          path = makePath(c.moves, t0);
          for (const p of path.P) snap(p);
          target.copy(path.P[0]);
        } else {
          if (c.at) target.set(...c.at);
          else {
            const breath = sample(tl, from, this.vec);
            applyPose(this.rig, this.vec, breath, from);
            this.posedPoint(limb, on, target);
          }
          snap(target);
        }
        this.pins.push({
          limb,
          from,
          to: c.to - t0,
          target,
          path,
          flat,
          turn: c.turn ?? 0,
          yaw: c.yaw ?? null,
          frozen: null,
          pivot: c.pivot ?? false,
          face: c.face ? new THREE.Vector3(...c.face).normalize() : null,
          on,
          curl: false,
        });
      }
    }
    // a planted hand or foot keeps the direction it was put down in, and toes keep their bend: record each one at
    // its plant time
    const D = this.duration;
    for (const p of [...this.pins].sort((a, b) => a.from - b.from)) {
      if (p.on !== 'toes' && (!p.flat || p.yaw !== null || p.pivot || p.face)) continue;
      this.capture = p;
      this.pose(Math.min(Math.max(p.from, 0), D));
      this.capture = null;
    }
    // in a cycle, a pin that runs into the loop point and one that starts at it are the same plant: the one at
    // the start takes over how the other was put down
    if (tl.cycle) {
      for (const a of this.pins) {
        if (a.from > 0 || a.to >= D) continue;
        const b = this.pins.find((x) => x !== a && x.limb === a.limb && x.to >= D && x.from > 0);
        if (!b) continue;
        a.frozen = b.frozen;
        a.curl = b.curl;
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
