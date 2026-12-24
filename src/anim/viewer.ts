/**
 * Renders one motion like a looping slow-motion clip: a framed, softly lit 3D figure on a holo floor.
 * One Viewer owns one WebGL canvas. Call dispose() when the canvas goes away.
 */
import * as THREE from 'three';
import type { MuscleId } from '../data/types';
import { Performer, type Diagnostics } from './performer.ts';
import { buildProps, type PropSet } from './props.ts';
import { setMuscles, type Rig } from './rig.ts';
import type { Motion } from './types';

const FADE = 0.38;
const END_HOLD = 0.35;

export type { Diagnostics };

const GRID_VERT = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const GRID_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uOpacity;
varying vec3 vWorld;
float gridLine(float c, float w) {
  float d = abs(fract(c - 0.5) - 0.5) / max(fwidth(c), 1e-4);
  return 1.0 - min(d / w, 1.0);
}
void main() {
  vec2 p = vWorld.xz;
  float minor = max(gridLine(p.x * 4.0, 1.0), gridLine(p.y * 4.0, 1.0));
  float major = max(gridLine(p.x, 1.3), gridLine(p.y, 1.3));
  float r = distance(p, uCenter);
  float fade = 1.0 - smoothstep(uRadius * 0.3, uRadius, r);
  float halo = smoothstep(uRadius * 0.75, 0.0, r) * 0.05;
  float a = (minor * 0.16 + major * 0.38) * fade + halo;
  gl_FragColor = vec4(uColor, a * uOpacity);
}`;

export class Viewer {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  readonly perf = new Performer();
  private rig: Rig = this.perf.rig;
  private props: PropSet | null = null;
  private key = new THREE.DirectionalLight(0xffffff, 2.2);
  private rim = new THREE.DirectionalLight(0x38e1ff, 1.5);
  private fill = new THREE.DirectionalLight(0xa9bcff, 0.5);
  private grid: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  private accent = new THREE.Color('#38e1ff');

  private center = new THREE.Vector3(0, 1, 0);
  private bounds = this.perf.bounds;
  private az = 62;
  private tilt = 8;
  private dist = 4;
  private aspect = 1;

  /** natural time in seconds */
  t = 0;
  rate = 0.5;
  playing = true;
  private phase: 'play' | 'end' | 'out' | 'in' = 'play';
  private phaseT = 0;
  private opacity = 1;
  private visible = true;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private drift = true;
  onTime?: (u: number, playing: boolean) => void;

  constructor(canvas: HTMLCanvasElement, opts: { accent?: string; drift?: boolean } = {}) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.drift = opts.drift ?? true;

    this.scene.add(this.rig.mesh);

    this.scene.add(new THREE.HemisphereLight(0xdde8ff, 0x161b26, 1.2));
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.radius = 4;
    this.scene.add(this.key, this.key.target, this.rim, this.rim.target, this.fill, this.fill.target);

    this.grid = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.ShaderMaterial({
        vertexShader: GRID_VERT,
        fragmentShader: GRID_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uColor: { value: this.accent.clone() },
          uCenter: { value: new THREE.Vector2() },
          uRadius: { value: 3 },
          uOpacity: { value: 1 },
        },
      }),
    );
    this.grid.rotation.x = -Math.PI / 2;
    this.grid.position.y = 0.001;
    this.grid.renderOrder = -1;
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.42 }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.receiveShadow = true;
    this.scene.add(this.grid, this.shadow);

    if (opts.accent) this.setAccent(opts.accent);
  }

  setAccent(hex: string) {
    this.accent.set(hex);
    this.rig.uniforms.uAccent.value.set(hex);
    this.rim.color.set(hex);
    this.grid.material.uniforms.uColor.value.set(hex);
    this.requestRender();
  }

  setMuscles(primary: MuscleId[] = [], secondary: MuscleId[] = []) {
    setMuscles(this.rig, primary, secondary);
    this.requestRender();
  }

  load(m: Motion) {
    this.az = m.view === 'front' ? 20 : m.view === 'back' ? 205 : typeof m.view === 'number' ? m.view : 62;
    this.tilt = m.tilt ?? 8;
    this.rate = m.speed ?? 0.5;
    this.props?.dispose();
    if (this.props) this.scene.remove(this.props.group);
    this.props = buildProps(m.props ?? [], this.accent, m.keys.reduce((a, k) => Math.min(a, k.t), Infinity));
    this.scene.add(this.props.group);
    this.perf.load(m, this.props.frame);
    this.layout();
    this.t = 0;
    this.phase = 'play';
    this.opacity = 1;
    this.frameCamera();
    this.requestRender();
  }

  get duration() {
    return this.perf.duration;
  }

  /** natural time of the motion's still frame */
  stillTime() {
    return this.perf.stillTime();
  }

  play() {
    this.playing = true;
    this.last = performance.now();
    this.loop();
  }

  pause() {
    this.playing = false;
    this.onTime?.(this.progress(), false);
  }

  setRate(r: number) {
    this.rate = r;
  }

  seek(u: number) {
    this.t = Math.min(Math.max(u, 0), 1) * this.duration;
    this.phase = 'play';
    this.opacity = 1;
    this.requestRender();
  }

  setVisible(v: boolean) {
    this.visible = v;
    if (v) {
      this.last = performance.now();
      this.loop();
    }
  }

  resize(w: number, h: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.aspect = w / Math.max(h, 1);
    this.camera.aspect = this.aspect;
    this.frameCamera();
    // a new size clears the canvas, so draw now rather than leave it blank for a frame
    if (this.perf.tl) this.renderAt(this.t);
    this.requestRender();
  }

  progress() {
    return this.duration ? this.t / this.duration : 0;
  }

  /** pose the figure at natural time t and draw one frame */
  renderAt(t: number) {
    this.t = t;
    this.perf.pose(t);
    // bands, weights, a held stick or ball follow the posed body
    this.props?.update(this.rig, t);
    this.placeCamera();
    this.renderer.render(this.scene, this.camera);
  }

  diagnostics(): Diagnostics {
    return this.perf.diagnostics();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.props?.dispose();
    this.rig.dispose();
    this.grid.geometry.dispose();
    this.grid.material.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // ------------------------------------------------------------ internals

  /** floor glow and shadow camera follow the action */
  private layout() {
    const box = this.bounds;
    box.getCenter(this.center);
    const size = box.getSize(new THREE.Vector3());
    const g = this.grid.material.uniforms;
    g.uCenter.value.set(this.center.x, this.center.z);
    g.uRadius.value = Math.max(2.4, Math.hypot(size.x, size.z) * 0.9 + 1.2);
    const sc = this.key.shadow.camera;
    const r = Math.max(size.x, size.y, size.z) * 0.75 + 0.6;
    sc.left = -r;
    sc.right = r;
    sc.top = r;
    sc.bottom = -r;
    sc.near = 0.1;
    sc.far = 20;
    sc.updateProjectionMatrix();
  }

  /** fit the camera distance so the whole motion stays in frame from this angle */
  private frameCamera() {
    const box = this.bounds;
    if (box.isEmpty()) return;
    const az = (this.az * Math.PI) / 180;
    const el = (this.tilt * Math.PI) / 180;
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const fwd = dir.clone().negate();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd);
    const tanV = Math.tan(((this.camera.fov / 2) * Math.PI) / 180);
    const tanH = tanV * this.aspect;
    const corners: THREE.Vector3[] = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
    // centre the projected box, then fit
    const c = box.getCenter(new THREE.Vector3());
    for (let pass = 0; pass < 2; pass++) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of corners) {
        const d = p.clone().sub(c);
        const x = d.dot(right);
        const y = d.dot(up);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
      c.addScaledVector(right, (minX + maxX) / 2).addScaledVector(up, (minY + maxY) / 2);
    }
    let dist = 0;
    const margin = 0.88;
    for (const p of corners) {
      const d = p.clone().sub(c);
      const depth = d.dot(fwd);
      dist = Math.max(dist, Math.abs(d.dot(right)) / (tanH * margin) - depth, Math.abs(d.dot(up)) / (tanV * margin) - depth);
    }
    this.center.copy(c);
    this.dist = Math.max(dist, 1.6);
    this.camera.far = this.dist + 30;
    this.camera.updateProjectionMatrix();
    this.placeCamera();
  }

  private placeCamera() {
    const wobble = this.drift ? 4 * Math.sin((this.clock * Math.PI * 2) / 18) : 0;
    const az = ((this.az + wobble) * Math.PI) / 180;
    const el = (this.tilt * Math.PI) / 180;
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    this.camera.position.copy(this.center).addScaledVector(dir, this.dist);
    this.camera.lookAt(this.center);
    // key light from above the camera's left shoulder, rim from behind the figure
    const side = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
    this.key.position.copy(this.center).addScaledVector(dir, 3).addScaledVector(side, -2.2).add(new THREE.Vector3(0, 4.5, 0));
    this.key.target.position.copy(this.center);
    this.rim.position.copy(this.center).addScaledVector(dir, -3.5).addScaledVector(side, 1.5).add(new THREE.Vector3(0, 2.2, 0));
    this.rim.target.position.copy(this.center);
    this.fill.position.copy(this.center).addScaledVector(side, 3).add(new THREE.Vector3(0, 1, 0));
    this.fill.target.position.copy(this.center);
  }

  private needsFrame = false;
  private requestRender() {
    this.needsFrame = true;
    this.loop();
  }

  private loop = () => {
    if (this.raf) return;
    this.raf = requestAnimationFrame(this.tick);
  };

  private tick = (now: number) => {
    this.raf = 0;
    if (!this.visible || !this.perf.tl) return;
    // never backwards: a frame can carry a timestamp from before play() was called
    const dt = Math.min(Math.max((now - (this.last || now)) / 1000, 0), 0.1);
    this.last = now;
    const moving = this.playing;
    if (moving) {
      this.clock += dt;
      this.advance(dt);
    }
    if (moving || this.needsFrame) {
      this.needsFrame = false;
      this.rig.uniforms.uPulse.value = 0.5 + 0.5 * Math.sin(this.clock * 2.4);
      this.rig.material.opacity = this.opacity;
      this.shadow.material.opacity = 0.42 * this.opacity;
      this.renderAt(this.t);
      this.onTime?.(this.progress(), this.playing);
    }
    if (moving) this.raf = requestAnimationFrame(this.tick);
  };

  private advance(dt: number) {
    const D = this.duration;
    const cycle = this.perf.tl?.cycle;
    switch (this.phase) {
      case 'play':
        this.t += dt * this.rate;
        if (this.t >= D) {
          if (cycle) this.t -= D;
          else {
            this.t = D;
            this.phase = 'end';
            this.phaseT = 0;
          }
        }
        break;
      case 'end':
        this.phaseT += dt;
        if (this.phaseT >= END_HOLD) {
          this.phase = 'out';
          this.phaseT = 0;
        }
        break;
      case 'out':
        this.phaseT += dt;
        this.opacity = Math.max(0, 1 - this.phaseT / FADE);
        if (this.phaseT >= FADE) {
          this.phase = 'in';
          this.phaseT = 0;
          this.t = 0;
        }
        break;
      case 'in':
        this.phaseT += dt;
        this.opacity = Math.min(1, this.phaseT / FADE);
        this.t += dt * this.rate * 0.5;
        if (this.phaseT >= FADE) this.phase = 'play';
        break;
    }
  }
}
