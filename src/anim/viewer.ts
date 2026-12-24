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
/** most pixels one picture may have: a full-screen clip on a tablet stays smooth, small clips never reach it */
const MAX_PIXELS = 1_700_000;
/** slower than this many seconds per picture, the clip lowers its resolution */
const SLOW = 1 / 38;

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
uniform vec3 uRingColor;
uniform float uRing;
uniform float uFill;
uniform float uSplit;
uniform float uRingOn;
uniform float uAz;
uniform float uFlip;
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
  vec4 col = vec4(uColor, a);
  if (uRingOn > 0.0) {
    // the timer: a ring of light around the figure that fills up, starting at the point nearest the camera
    vec2 q = p - uCenter;
    float turn = fract(1.0 - (atan(q.x, q.y) - uAz) / 6.28318531);
    if (uFlip > 0.5) turn = fract(1.0 - turn);
    float d = abs(r - uRing);
    float aa = max(fwidth(r), 1e-4);
    float line = 1.0 - smoothstep(0.014, 0.014 + aa * 1.5, d);
    float glow = exp(-d * 16.0);
    float lit = 1.0 - smoothstep(uFill - 0.002, uFill + 0.002, turn);
    // two sides: a gap at the start and at the half
    float gap = uSplit > 0.5 ? smoothstep(0.008, 0.012, min(min(turn, 1.0 - turn), abs(turn - 0.5))) : 1.0;
    float ring = (line * mix(0.28, 1.0, lit) + glow * lit * 0.5) * gap * uRingOn;
    col = mix(col, vec4(uRingColor, 1.0), clamp(ring, 0.0, 1.0));
  }
  gl_FragColor = vec4(col.rgb, col.a * uOpacity);
}`;

/** room kept clear around the figure, in CSS pixels */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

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
  private w = 1;
  private h = 1;
  private inset: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  private insetTo: Insets | null = null;
  private closeUp: THREE.Box3 | null = null;
  private mirrored = false;
  /** what the visitor turned the figure by */
  private userAz = 0;
  private userTilt = 0;
  private quality = 1;
  private slow = { sum: 0, n: -20 };

  /** natural time in seconds */
  t = 0;
  rate = 0.5;
  /** play a repeating motion backwards: circles in the other direction */
  reverse = false;
  /** repeat only this part of a repeating motion, in natural seconds: one leg of a clip that shows both */
  span: readonly [number, number] | null = null;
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
    // phones take the graphics away from apps in the background; draw again as soon as they are back
    canvas.addEventListener('webglcontextrestored', this.restored);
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
          uRingColor: { value: new THREE.Color('#ffb648') },
          uRing: { value: 1 },
          uFill: { value: 0 },
          uSplit: { value: 0 },
          uRingOn: { value: 0 },
          uAz: { value: 0 },
          uFlip: { value: 0 },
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

  /** the ring of light on the floor: how much of it is lit (0–1), null hides it; `split` marks two sides */
  setRing(fill: number | null, split = false, color?: string) {
    const u = this.grid.material.uniforms;
    u.uRingOn.value = fill === null ? 0 : 1;
    u.uFill.value = fill ?? 0;
    u.uSplit.value = split ? 1 : 0;
    if (color) u.uRingColor.value.set(color);
    this.requestRender();
  }

  /** `fade` lets the figure appear softly, for a change of exercise on a full screen */
  load(m: Motion, fade = false) {
    this.az = m.view === 'front' ? 20 : m.view === 'back' ? 205 : typeof m.view === 'number' ? m.view : 62;
    this.tilt = m.tilt ?? 8;
    this.rate = m.speed ?? 0.5;
    this.span = null;
    this.props?.dispose();
    if (this.props) this.scene.remove(this.props.group);
    this.props = buildProps(m.props ?? [], this.accent, m.keys.reduce((a, k) => Math.min(a, k.t), Infinity));
    this.scene.add(this.props.group);
    this.perf.load(m, this.props.frame);
    this.closeUp = m.frame ? new THREE.Box3(new THREE.Vector3(...m.frame.min), new THREE.Vector3(...m.frame.max)) : null;
    this.userAz = this.userTilt = 0;
    this.layout();
    this.t = 0;
    this.phase = fade && this.playing ? 'in' : 'play';
    this.phaseT = 0;
    this.opacity = this.phase === 'in' ? 0 : 1;
    this.slow = { sum: 0, n: -20 };
    this.frameCamera();
    this.requestRender();
  }

  get duration() {
    return this.perf.duration;
  }

  /** natural seconds until the motion starts over */
  get loopSecs() {
    return this.span ? this.span[1] - this.span[0] : this.duration;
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

  /** keep the figure clear of whatever lies over the picture; it glides there unless `now` */
  setInsets(i: Insets, now = false) {
    this.insetTo = i;
    if (now || !this.playing) {
      this.inset = { ...i };
      this.insetTo = null;
      this.frameCamera();
    }
    this.requestRender();
  }

  /** show the other side of a one-sided exercise: the picture is flipped, the timer ring still runs clockwise */
  setMirror(on: boolean) {
    if (on === this.mirrored) return;
    this.mirrored = on;
    this.grid.material.uniforms.uFlip.value = on ? 1 : 0;
    this.renderer.domElement.style.transform = on ? 'scaleX(-1)' : '';
    this.frameCamera();
    this.requestRender();
  }

  /** turn the figure by hand, in degrees */
  orbit(az: number, tilt: number) {
    this.userAz = (this.userAz + (this.mirrored ? -az : az)) % 360;
    this.userTilt = Math.min(Math.max(this.userTilt + tilt, -4 - this.tilt), 60 - this.tilt);
    this.frameCamera();
    this.requestRender();
  }

  resize(w: number, h: number) {
    this.w = Math.max(w, 1);
    this.h = Math.max(h, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(MAX_PIXELS / (this.w * this.h))) * this.quality;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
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
    this.canvas.removeEventListener('webglcontextrestored', this.restored);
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
    const { top, bottom } = this.inset;
    const [left, rightGap] = this.mirrored ? [this.inset.right, this.inset.left] : [this.inset.left, this.inset.right];
    // the figure is fitted into the free part of the picture, the floor runs on under everything else
    const iw = Math.max(this.w - left - rightGap, this.w * 0.25);
    const ih = Math.max(this.h - top - bottom, this.h * 0.25);
    this.aspect = iw / ih;
    this.camera.aspect = this.aspect;
    if (iw === this.w && ih === this.h) this.camera.clearViewOffset();
    else this.camera.setViewOffset(iw, ih, -left, -top, this.w, this.h);
    const box = this.closeUp ?? this.bounds;
    if (box.isEmpty()) return;
    const az = ((this.az + this.userAz) * Math.PI) / 180;
    const el = ((this.tilt + this.userTilt) * Math.PI) / 180;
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
    this.dist = Math.max(dist, this.closeUp ? 0.9 : 1.6);
    // the ring goes around the whole motion where it fits, and never past the sides of the picture
    const size = this.bounds.getSize(new THREE.Vector3());
    const wide = Math.max(size.x, size.z) / 2 + 0.3;
    this.grid.material.uniforms.uRing.value = Math.min(Math.max(wide, 0.75), Math.max(0.5, this.dist * tanH * 0.94));
    this.camera.far = this.dist + 30;
    this.camera.updateProjectionMatrix();
    this.placeCamera();
  }

  private placeCamera() {
    const wobble = this.drift ? 4 * Math.sin((this.clock * Math.PI * 2) / 18) : 0;
    const az = ((this.az + this.userAz + wobble) * Math.PI) / 180;
    const el = ((this.tilt + this.userTilt) * Math.PI) / 180;
    this.grid.material.uniforms.uAz.value = az;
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

  private restored = () => this.requestRender();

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
    if (!this.visible || !this.perf.tl || this.renderer.getContext().isContextLost()) return;
    // never backwards: a frame can carry a timestamp from before play() was called
    const dt = Math.min(Math.max((now - (this.last || now)) / 1000, 0), 0.1);
    this.last = now;
    const moving = this.playing;
    if (moving) {
      this.clock += dt;
      this.advance(dt * (this.reverse && this.perf.tl.cycle ? -1 : 1), dt);
      this.watchSpeed(dt);
    }
    if (this.insetTo) this.glide(dt);
    if (moving || this.needsFrame) {
      this.needsFrame = false;
      this.rig.uniforms.uPulse.value = 0.5 + 0.5 * Math.sin(this.clock * 2.4);
      this.rig.material.opacity = this.opacity;
      this.shadow.material.opacity = 0.42 * this.opacity;
      this.renderAt(this.t);
      this.onTime?.(this.progress(), this.playing);
    }
    if (moving || this.insetTo) this.raf = requestAnimationFrame(this.tick);
  };

  /** ease the free area toward its new place */
  private glide(dt: number) {
    const to = this.insetTo!;
    const k = 1 - Math.exp(-dt * 9);
    let left = 0;
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      this.inset[side] += (to[side] - this.inset[side]) * k;
      left = Math.max(left, Math.abs(to[side] - this.inset[side]));
    }
    if (left < 0.5) {
      this.inset = { ...to };
      this.insetTo = null;
    }
    this.needsFrame = true;
    this.frameCamera();
  }

  /** a device that cannot keep up gets fewer pixels instead of a stuttering figure */
  private watchSpeed(dt: number) {
    const s = this.slow;
    if (++s.n <= 0) return;
    s.sum += dt;
    if (s.n < 40) return;
    const slow = s.sum / s.n > SLOW;
    this.slow = { sum: 0, n: 0 };
    if (!slow || this.quality < 0.5) return;
    this.quality *= 0.8;
    this.resize(this.w, this.h);
  }

  /** `dt` is the time the motion moves by (negative when it runs backwards), `real` the time that passed */
  private advance(dt: number, real: number) {
    const D = this.duration;
    const cycle = this.perf.tl?.cycle;
    switch (this.phase) {
      case 'play':
        this.t += dt * this.rate;
        if (cycle && this.span && this.t >= this.span[1]) this.t -= this.span[1] - this.span[0];
        else if (this.t < 0) this.t += D;
        else if (this.t >= D) {
          if (cycle) this.t -= D;
          else {
            this.t = D;
            this.phase = 'end';
            this.phaseT = 0;
          }
        }
        break;
      case 'end':
        this.phaseT += real;
        if (this.phaseT >= END_HOLD) {
          this.phase = 'out';
          this.phaseT = 0;
        }
        break;
      case 'out':
        this.phaseT += real;
        this.opacity = Math.max(0, 1 - this.phaseT / FADE);
        if (this.phaseT >= FADE) {
          this.phase = 'in';
          this.phaseT = 0;
          this.t = 0;
        }
        break;
      case 'in':
        this.phaseT += real;
        this.opacity = Math.min(1, this.phaseT / FADE);
        this.t = Math.max(0, this.t + dt * this.rate * 0.5);
        if (this.phaseT >= FADE) this.phase = 'play';
        break;
    }
  }
}
