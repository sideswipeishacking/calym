/** Training equipment for the 3D scenes: bars, rings, parallettes, dip bars, walls, mats, boxes, a trampoline. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { PropSpec } from './types';

export interface PropSet {
  group: THREE.Group;
  /** points the camera should keep in frame */
  frame: THREE.Vector3[];
  dispose: () => void;
}

export function buildProps(specs: PropSpec[], accent: THREE.Color): PropSet {
  const group = new THREE.Group();
  const frame: THREE.Vector3[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const steel = new THREE.MeshStandardMaterial({ color: 0x56606f, metalness: 0.75, roughness: 0.3 });
  const grip = new THREE.MeshStandardMaterial({ color: 0x8a6a48, metalness: 0.05, roughness: 0.7 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x2a3449, roughness: 0.88, metalness: 0 });
  const padTop = new THREE.MeshStandardMaterial({ color: 0x334061, roughness: 0.8, metalness: 0 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x182031, roughness: 0.92, metalness: 0, transparent: true, opacity: 0.9 });
  const glow = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.55 });
  const strap = new THREE.MeshStandardMaterial({ color: 0x1f2633, roughness: 0.9 });
  const band = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.6, emissive: accent, emissiveIntensity: 0.25 });
  const mats: THREE.Material[] = [steel, grip, pad, padTop, wallMat, glow, strap, band];

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, cast = true) => {
    geos.push(g);
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = cast;
    o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const cyl = (r: number, len: number, m: THREE.Material, x: number, y: number, z: number, axis: 'x' | 'y' | 'z') => {
    const o = mesh(new THREE.CylinderGeometry(r, r, len, 20), m, x, y, z);
    if (axis === 'x') o.rotation.z = Math.PI / 2;
    if (axis === 'z') o.rotation.x = Math.PI / 2;
    return o;
  };
  const pt = (x: number, y: number, z: number) => frame.push(new THREE.Vector3(x, y, z));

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
        const w = mesh(new THREE.BoxGeometry(3.2, 2.9, 0.1), wallMat, 0, 1.45, s.z + (s.z < 0 ? -0.05 : 0.05), false);
        w.receiveShadow = true;
        const edge = mesh(new THREE.BoxGeometry(3.2, 0.006, 0.004), glow, 0, 0.005, s.z + (s.z < 0 ? 0.002 : -0.002), false);
        edge.receiveShadow = false;
        pt(0, 0.4, s.z);
        break;
      }
      case 'mat': {
        const w = s.w ?? 1.3;
        const d = s.d ?? 2;
        const h = s.h ?? 0.2;
        mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(0.05, h / 2.2)), pad, s.x ?? 0, h / 2, s.z ?? 0);
        mesh(new THREE.BoxGeometry(w - 0.06, 0.004, d - 0.06), padTop, s.x ?? 0, h + 0.001, s.z ?? 0, false);
        pt((s.x ?? 0) - w / 2, h, (s.z ?? 0) - d / 2);
        pt((s.x ?? 0) + w / 2, h, (s.z ?? 0) + d / 2);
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
        const w = s.w ?? 0.5;
        const d = s.d ?? 0.45;
        const h = s.h ?? 0.45;
        mesh(new RoundedBoxGeometry(w, h, d, 3, 0.02), pad, s.x ?? 0, h / 2, s.z ?? 0);
        pt((s.x ?? 0) - w / 2, h, (s.z ?? 0) - d / 2);
        pt((s.x ?? 0) + w / 2, h, (s.z ?? 0) + d / 2);
        break;
      }
      case 'pole': {
        cyl(0.025, 3.2, steel, s.x ?? 0, 1.6, s.z ?? 0, 'y');
        pt(s.x ?? 0, 2.2, s.z ?? 0);
        break;
      }
      case 'band': {
        const a = new THREE.Vector3(...s.from);
        const b = new THREE.Vector3(...s.to);
        const len = a.distanceTo(b);
        const o = mesh(new THREE.CylinderGeometry(0.008, 0.008, len, 8), band, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        break;
      }
    }
  }
  return {
    group,
    frame,
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
