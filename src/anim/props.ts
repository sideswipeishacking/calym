/**
 * Training equipment for the 3D scenes: bars, rings, parallettes, dip bars, walls, mats, wedges, boxes, benches,
 * a bosu, a trampoline, a rice bucket, floor lines, and things that move with the body (bands, towels, weights,
 * a stick, an ab wheel, a medicine ball).
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makePath, pathAt } from './performer.ts';
import { attachPoint, type BoneName, type Rig } from './rig.ts';
import { BENCH, BOSU, BOX, MAT, WEDGE, benchBox } from './surface.ts';
import type { Anchor, PropSpec, V3 } from './types';

export interface PropSet {
  group: THREE.Group;
  /** points the camera should keep in frame */
  frame: THREE.Vector3[];
  /** move the props that follow the body to the current pose (t = natural time, seconds from the first key) */
  update: (rig: Rig, t: number) => void;
  dispose: () => void;
}

const Y = new THREE.Vector3(0, 1, 0);
const _pd = new THREE.Vector3();
/** stretch a unit-length, y-aligned mesh from a to b */
function place(o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  _pd.subVectors(b, a);
  const len = Math.max(_pd.length(), 1e-4);
  o.position.addVectors(a, b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(Y, _pd.multiplyScalar(1 / len));
  o.scale.set(1, len, 1);
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _e = new THREE.Vector3();
const _g = new THREE.Vector3();
const _ax = new THREE.Vector3();
const _q = new THREE.Quaternion();
const QX90 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

/** a fixed point, or the body point it names */
function anchorAt(a: Anchor, rig: Rig, out: THREE.Vector3) {
  return typeof a === 'string' ? attachPoint(rig, a, out) : out.set(a[0], a[1], a[2]);
}

export function buildProps(specs: PropSpec[], accent: THREE.Color, t0 = 0): PropSet {
  const group = new THREE.Group();
  const frame: THREE.Vector3[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const live: ((rig: Rig, t: number) => void)[] = [];
  const steel = new THREE.MeshStandardMaterial({ color: 0x56606f, metalness: 0.75, roughness: 0.3 });
  const grip = new THREE.MeshStandardMaterial({ color: 0x8a6a48, metalness: 0.05, roughness: 0.7 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x2a3449, roughness: 0.88, metalness: 0 });
  const padTop = new THREE.MeshStandardMaterial({ color: 0x334061, roughness: 0.8, metalness: 0 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x182031, roughness: 0.92, metalness: 0, transparent: true, opacity: 0.9 });
  const glow = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.55 });
  const strap = new THREE.MeshStandardMaterial({ color: 0x1f2633, roughness: 0.9 });
  const band = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.6, emissive: accent, emissiveIntensity: 0.25 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x3a3f48, metalness: 0.55, roughness: 0.45 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1c212b, roughness: 0.85, metalness: 0 });
  const dome = new THREE.MeshStandardMaterial({ color: 0x3b4c6b, roughness: 0.7, metalness: 0 });
  const plastic = new THREE.MeshStandardMaterial({ color: 0x2b3140, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
  const rice = new THREE.MeshStandardMaterial({ color: 0xd8cfae, roughness: 0.95, metalness: 0 });
  const towel = new THREE.MeshStandardMaterial({ color: 0x8794a8, roughness: 0.95, metalness: 0 });
  const fabric = new THREE.MeshStandardMaterial({ color: 0x262d3b, roughness: 0.9, metalness: 0 });
  const mats: THREE.Material[] = [steel, grip, pad, padTop, wallMat, glow, strap, band, iron, rubber, dome, plastic, rice, towel, fabric];

  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = group, cast = true) => {
    geos.push(g);
    const o = new THREE.Mesh(g, m);
    o.castShadow = cast;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, cast = true) => {
    const o = add(g, m, group, cast);
    o.position.set(x, y, z);
    return o;
  };
  const cyl = (r: number, len: number, m: THREE.Material, x: number, y: number, z: number, axis: 'x' | 'y' | 'z') => {
    const o = mesh(new THREE.CylinderGeometry(r, r, len, 20), m, x, y, z);
    if (axis === 'x') o.rotation.z = Math.PI / 2;
    if (axis === 'z') o.rotation.x = Math.PI / 2;
    return o;
  };
  /** a unit-length rod along y, for place() */
  const rod = (r: number, m: THREE.Material, parent: THREE.Object3D = group) => add(new THREE.CylinderGeometry(r, r, 1, 10), m, parent);
  const pt = (x: number, y: number, z: number) => frame.push(new THREE.Vector3(x, y, z));
  const fixed = (a: Anchor): a is V3 => typeof a !== 'string';

  for (const s of specs) {
    switch (s.kind) {
      case 'bar': {
        const w = s.w ?? 1.5;
        const z = s.z ?? 0;
        cyl(0.016, w, steel, 0, s.h, z, 'x');
        for (const x of [-w / 2, w / 2]) cyl(0.028, s.h + 0.05, steel, x, (s.h + 0.05) / 2, z, 'y');
        pt(-0.35, s.h + 0.05, z);
        pt(0.35, s.h + 0.05, z);
        break;
      }
      case 'rings': {
        const g = (s.gap ?? 0.5) / 2;
        const z = s.z ?? 0;
        for (const x of [-g, g]) {
          const ring = mesh(new THREE.TorusGeometry(0.09, 0.014, 12, 40), grip, x, s.h + 0.09, z);
          ring.rotation.y = Math.PI / 2;
          mesh(new THREE.BoxGeometry(0.008, 2.6, 0.035), strap, x, s.h + 0.18 + 1.3, z);
        }
        pt(-g, s.h + 0.35, z);
        pt(g, s.h + 0.35, z);
        break;
      }
      case 'parallettes': {
        const g = (s.gap ?? 0.5) / 2;
        const h = s.h ?? 0.13;
        const z = s.z ?? 0;
        for (const x of [-g, g]) {
          cyl(0.017, 0.42, grip, x, h, z, 'z');
          for (const dz of [-0.17, 0.17]) {
            mesh(new THREE.BoxGeometry(0.025, h, 0.025), steel, x, h / 2, z + dz);
            mesh(new THREE.BoxGeometry(0.16, 0.012, 0.035), steel, x, 0.006, z + dz);
          }
        }
        pt(-g, h, z - 0.22);
        pt(g, h, z + 0.22);
        break;
      }
      case 'dipbars': {
        const g = (s.gap ?? 0.52) / 2;
        const z = s.z ?? 0;
        for (const x of [-g, g]) {
          cyl(0.02, 1.3, steel, x, s.h, z, 'z');
          for (const dz of [-0.55, 0.55]) cyl(0.026, s.h, steel, x, s.h / 2, z + dz, 'y');
        }
        pt(-g, s.h, z - 0.45);
        pt(g, s.h, z + 0.45);
        break;
      }
      case 'wall': {
        if (s.x !== undefined) {
          // a side wall, its face at x
          const out = s.x < 0 ? -1 : 1;
          const w = mesh(new THREE.BoxGeometry(0.1, 2.9, 3.2), wallMat, s.x + out * 0.05, 1.45, 0, false);
          w.receiveShadow = true;
          const edge = mesh(new THREE.BoxGeometry(0.004, 0.006, 3.2), glow, s.x - out * 0.002, 0.005, 0, false);
          edge.receiveShadow = false;
          pt(s.x, 0.4, 0);
        } else {
          const z = s.z ?? 0.6;
          const w = mesh(new THREE.BoxGeometry(3.2, 2.9, 0.1), wallMat, 0, 1.45, z + (z < 0 ? -0.05 : 0.05), false);
          w.receiveShadow = true;
          const edge = mesh(new THREE.BoxGeometry(3.2, 0.006, 0.004), glow, 0, 0.005, z + (z < 0 ? 0.002 : -0.002), false);
          edge.receiveShadow = false;
          pt(0, 0.4, z);
        }
        break;
      }
      case 'mat': {
        const w = s.w ?? MAT.w;
        const d = s.d ?? MAT.d;
        const h = s.h ?? MAT.h;
        mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(0.05, h / 2.2)), pad, s.x ?? 0, h / 2, s.z ?? 0);
        mesh(new THREE.BoxGeometry(w - 0.06, 0.004, d - 0.06), padTop, s.x ?? 0, h + 0.001, s.z ?? 0, false);
        pt((s.x ?? 0) - w / 2, h, (s.z ?? 0) - d / 2);
        pt((s.x ?? 0) + w / 2, h, (s.z ?? 0) + d / 2);
        break;
      }
      case 'wedge': {
        // a triangular prism: shape in (z, y), extruded across x
        const w = s.w ?? WEDGE.w;
        const d = s.d ?? WEDGE.d;
        const h = s.h ?? WEDGE.h;
        const shape = new THREE.Shape();
        shape.moveTo(-d / 2, 0);
        shape.lineTo(d / 2, 0);
        shape.lineTo(-d / 2, h);
        shape.closePath();
        const g = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
        g.translate(0, 0, -w / 2);
        const o = mesh(g, pad, s.x ?? 0, 0, s.z ?? 0);
        o.rotation.y = -Math.PI / 2;
        pt((s.x ?? 0) - w / 2, h, (s.z ?? 0) - d / 2);
        pt((s.x ?? 0) + w / 2, 0, (s.z ?? 0) + d / 2);
        break;
      }
      case 'trampoline': {
        const x = s.x ?? 0;
        const z = s.z ?? 0;
        const bed = mesh(new THREE.CircleGeometry(1.35, 56), new THREE.MeshStandardMaterial({ color: 0x0d1118, roughness: 0.95 }), x, 0.004, z, false);
        mats.push(bed.material as THREE.Material);
        bed.rotation.x = -Math.PI / 2;
        const rim = mesh(new THREE.TorusGeometry(1.42, 0.07, 10, 64), pad, x, 0.03, z, false);
        rim.rotation.x = Math.PI / 2;
        pt(x - 1.4, 0, z - 1.4);
        pt(x + 1.4, 0, z + 1.4);
        break;
      }
      case 'box': {
        const w = s.w ?? BOX.w;
        const d = s.d ?? BOX.d;
        const h = s.h ?? BOX.h;
        mesh(new RoundedBoxGeometry(w, h, d, 3, 0.02), pad, s.x ?? 0, h / 2, s.z ?? 0);
        pt((s.x ?? 0) - w / 2, h, (s.z ?? 0) - d / 2);
        pt((s.x ?? 0) + w / 2, h, (s.z ?? 0) + d / 2);
        break;
      }
      case 'bench': {
        const b = benchBox(s);
        mesh(new RoundedBoxGeometry(b.hx * 2, BENCH.pad, b.hz * 2, 3, 0.025), pad, b.cx, b.h - BENCH.pad / 2, b.cz);
        mesh(new THREE.BoxGeometry(b.hx * 2 - 0.04, 0.004, b.hz * 2 - 0.04), padTop, b.cx, b.h + 0.001, b.cz, false);
        const legH = b.h - BENCH.pad;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.017, legH, steel, b.cx + sx * Math.max(b.hx - 0.05, 0.02), legH / 2, b.cz + sz * Math.max(b.hz - 0.1, 0.02), 'y');
        pt(b.cx - b.hx, b.h, b.cz - b.hz);
        pt(b.cx + b.hx, b.h, b.cz + b.hz);
        break;
      }
      case 'bosu': {
        const x = s.x ?? 0;
        const z = s.z ?? 0;
        const { r, base, dome: dh } = BOSU;
        if (!s.flip) {
          const d = mesh(new THREE.SphereGeometry(r, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), dome, x, base, z);
          d.scale.y = dh / r;
          mesh(new THREE.CylinderGeometry(r, r, base, 36), plastic, x, base / 2, z);
        } else {
          // dome on the floor, flat platform on top
          const d = mesh(new THREE.SphereGeometry(r, 36, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), dome, x, dh, z);
          d.scale.y = dh / r;
          mesh(new THREE.CylinderGeometry(r, r, base, 36), plastic, x, dh + base / 2, z);
        }
        pt(x - r, base + dh, z - r);
        pt(x + r, base + dh, z + r);
        break;
      }
      case 'bucket': {
        const x = s.x ?? 0;
        const z = s.z ?? 0.45;
        mesh(new THREE.CylinderGeometry(0.17, 0.145, 0.34, 32, 1, true), plastic, x, 0.17, z);
        const rim = mesh(new THREE.TorusGeometry(0.17, 0.008, 8, 40), plastic, x, 0.34, z);
        rim.rotation.x = Math.PI / 2;
        const top = mesh(new THREE.CircleGeometry(0.164, 32), rice, x, 0.3, z, false);
        top.rotation.x = -Math.PI / 2;
        pt(x - 0.2, 0.34, z - 0.2);
        pt(x + 0.2, 0.34, z + 0.2);
        break;
      }
      case 'pole': {
        cyl(0.025, 3.2, steel, s.x ?? 0, 1.6, s.z ?? 0, 'y');
        pt(s.x ?? 0, 2.2, s.z ?? 0);
        break;
      }
      case 'line': {
        const len = s.len ?? 3;
        const alongZ = s.along === 'z';
        const o = mesh(new THREE.BoxGeometry(alongZ ? 0.035 : len, 0.004, alongZ ? len : 0.035), glow, s.x ?? 0, 0.003, s.z ?? 0, false);
        o.receiveShadow = false;
        break;
      }
      case 'band': {
        const offsets = s.loop ? [-0.014, 0.014] : [0];
        const strands = offsets.map(() => rod(0.008, band));
        const draw = (a: THREE.Vector3, b: THREE.Vector3) => {
          if (offsets.length === 1) return place(strands[0], a, b);
          // a doubled loop: two strands side by side
          _ax.subVectors(b, a).cross(Y);
          if (_ax.lengthSq() < 1e-8) _ax.set(1, 0, 0);
          _ax.normalize();
          offsets.forEach((k, i) => place(strands[i], _e.copy(a).addScaledVector(_ax, k), _g.copy(b).addScaledVector(_ax, k)));
        };
        const { from, to } = s;
        if (fixed(from)) pt(...from);
        if (fixed(to)) pt(...to);
        if (fixed(from) && fixed(to)) draw(new THREE.Vector3(...from), new THREE.Vector3(...to));
        else live.push((rig) => draw(anchorAt(from, rig, _a), anchorAt(to, rig, _b)));
        break;
      }
      case 'towel': {
        const o = add(new THREE.BoxGeometry(0.2, 1, 0.014), towel);
        const { from, to } = s;
        if (fixed(from)) pt(...from);
        if (fixed(to)) pt(...to);
        if (fixed(from) && fixed(to)) place(o, new THREE.Vector3(...from), new THREE.Vector3(...to));
        else live.push((rig) => place(o, anchorAt(from, rig, _a), anchorAt(to, rig, _b)));
        break;
      }
      case 'weight': {
        if (s.type === 'belt') {
          // a plate hanging on a chain from the front of the hips
          const chain = rod(0.006, steel);
          const plate = add(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 28), iron);
          add(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12), steel, plate);
          live.push((rig) => {
            const H = rig.bones.hips;
            _a.set(0, -0.09, 0.1).applyMatrix4(H.matrixWorld);
            H.getWorldQuaternion(_q);
            _ax.set(0, 0, 1).applyQuaternion(_q);
            _ax.y = 0;
            if (_ax.lengthSq() < 1e-6) _ax.set(0, 0, 1);
            _ax.normalize();
            _b.copy(_a).addScaledVector(Y, -0.3).addScaledVector(_ax, 0.02);
            place(chain, _a, _b);
            plate.position.copy(_b).addScaledVector(Y, -0.13);
            plate.quaternion.setFromUnitVectors(Y, _ax);
          });
        } else if (s.type === 'backpack') {
          const pack = add(new RoundedBoxGeometry(0.3, 0.38, 0.13, 3, 0.04), fabric);
          live.push((rig) => {
            const C = rig.bones.chest;
            pack.position.set(0, 0.07, -0.178).applyMatrix4(C.matrixWorld);
            C.getWorldQuaternion(pack.quaternion);
          });
        } else if (s.type === 'dumbbell') {
          const hands = s.on === 'hL' ? (['L'] as const) : s.on === 'hands' ? (['L', 'R'] as const) : (['R'] as const);
          for (const h of hands) {
            const side = h === 'L' ? 1 : -1;
            const db = new THREE.Group();
            group.add(db);
            // the handle runs across the palm (the hand's z axis)
            const bar = add(new THREE.CylinderGeometry(0.016, 0.016, 0.15, 12), steel, db);
            bar.rotation.x = Math.PI / 2;
            for (const dz of [-0.1, 0.1]) {
              const plate = add(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 20), iron, db);
              plate.rotation.x = Math.PI / 2;
              plate.position.z = dz;
            }
            live.push((rig) => {
              const hb = rig.bones[`hand${h}` as BoneName];
              db.position.set(-0.02 * side, -0.075, 0.01).applyMatrix4(hb.matrixWorld);
              hb.getWorldQuaternion(db.quaternion);
            });
          }
        } else {
          // ankle weights: a cuff just above each ankle
          const legs = s.on === 'fL' ? (['L'] as const) : s.on === 'fR' ? (['R'] as const) : (['L', 'R'] as const);
          for (const l of legs) {
            const cuff = add(new THREE.TorusGeometry(0.058, 0.022, 10, 24), fabric);
            live.push((rig) => {
              const sb = rig.bones[`shin${l}` as BoneName];
              cuff.position.set(0, -0.34, 0).applyMatrix4(sb.matrixWorld);
              sb.getWorldQuaternion(cuff.quaternion).multiply(QX90);
            });
          }
        }
        break;
      }
      case 'stick': {
        const w = s.w ?? 0.9;
        const stick = rod(0.014, grip);
        const cord = s.rope ? rod(0.004, strap) : null;
        const plate = s.rope ? add(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20), iron) : null;
        const rope = s.rope ?? 0;
        live.push((rig) => {
          attachPoint(rig, 'hL', _a);
          attachPoint(rig, 'hR', _b);
          _c.addVectors(_a, _b).multiplyScalar(0.5);
          _ax.subVectors(_a, _b);
          if (_ax.lengthSq() < 1e-6) _ax.set(1, 0, 0);
          _ax.normalize();
          place(stick, _e.copy(_c).addScaledVector(_ax, -w / 2), _g.copy(_c).addScaledVector(_ax, w / 2));
          if (cord && plate) {
            _e.copy(_c).addScaledVector(Y, -0.014);
            _g.copy(_e).addScaledVector(Y, -rope);
            place(cord, _e, _g);
            plate.position.copy(_g).addScaledVector(Y, -0.015);
          }
        });
        break;
      }
      case 'wheel': {
        const r = 0.095;
        const outer = new THREE.Group();
        group.add(outer);
        const spin = new THREE.Group();
        outer.add(spin);
        add(new THREE.CylinderGeometry(r, r, 0.075, 36), rubber, spin);
        add(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.08, 24), steel, spin);
        // a mark on the wheel so its rolling shows
        add(new THREE.BoxGeometry(0.03, 0.082, 0.014), glow, spin).position.set(r * 0.72, 0, 0);
        const axle = rod(0.012, grip);
        live.push((rig) => {
          attachPoint(rig, 'hL', _a);
          attachPoint(rig, 'hR', _b);
          _c.addVectors(_a, _b).multiplyScalar(0.5);
          _c.y = r;
          _ax.subVectors(_a, _b);
          _ax.y = 0;
          if (_ax.lengthSq() < 1e-6) _ax.set(1, 0, 0);
          _ax.normalize();
          outer.position.copy(_c);
          outer.quaternion.setFromUnitVectors(Y, _ax);
          // rolling: the angle is the distance along the rolling direction over the radius
          _e.crossVectors(_ax, Y);
          spin.rotation.y = (_c.x * _e.x + _c.z * _e.z) / r;
          place(axle, _a, _b);
        });
        break;
      }
      case 'ball': {
        const r = s.r ?? 0.12;
        const ball = add(new THREE.SphereGeometry(r, 28, 18), rubber);
        add(new THREE.TorusGeometry(r * 1.002, 0.004, 6, 40), glow, ball);
        const path = s.moves?.length ? makePath(s.moves, t0) : null;
        if (path) for (const p of path.P) pt(p.x, p.y, p.z);
        const on = s.on;
        if (!path && !on) {
          const at = s.at ?? [0, r, 0.45];
          ball.position.set(...at);
          pt(...at);
        } else {
          // held: follows `on` until the first waypoint, then flies along the path
          live.push((rig, t) => {
            if (on && (!path || t < path.T[0])) attachPoint(rig, on, ball.position);
            else if (path) pathAt(path, t, ball.position);
          });
        }
        break;
      }
    }
  }
  return {
    group,
    frame,
    update: (rig, t) => {
      for (const f of live) f(rig, t);
    },
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
