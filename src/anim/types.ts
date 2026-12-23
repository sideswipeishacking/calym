/**
 * Authoring types for Calym's 3D exercise animations. Plain data, no three.js, so the content
 * validator can import the motion library in Node.
 *
 * World axes (metres): x = the figure's left, y = up, z = forward (the way the figure faces at heading 0).
 * Angles are degrees. See src/anim/AUTHORING.md for how to write a motion.
 */
export type V2 = [number, number];
export type V3 = [number, number, number];

/** One body pose. Channels left out carry over from the previous key (the first key starts from REST). */
export interface Pose {
  /** pelvis position */
  pos?: V3;
  /**
   * whole-body orientation [heading, salto, roll, twist]:
   * heading + turns left about the vertical; salto + = forward somersault (front flip), − = backward (backflip);
   * roll + = cartwheel with the head going to the figure's left; twist + = turn left about the body's long axis.
   */
  rot?: [number, number, number, number];
  /** lower spine, pelvis to waist [flex, side, twist]: flex + curls forward, side + leans left, twist + turns left */
  sp?: V3;
  /** upper spine, waist to chest [flex, side, twist] */
  ch?: V3;
  /** neck and head [flex, side, twist]: flex + = chin down, − = look up */
  nk?: V3;
  /** shoulder blades [elevate, protract]: elevate + = shrug up, − = pull down; protract + = push forward/apart, − = squeeze */
  scL?: V2;
  scR?: V2;
  /**
   * upper arm [elevation, plane, rotation]: elevation 0 = hanging, 90 = horizontal, 180 = straight overhead;
   * plane 0 = forward, 90 = out to the side, 180 = behind; rotation + = internal (turn the front of the arm inward).
   */
  shL?: V3;
  shR?: V3;
  /** elbow bend, 0 = straight */
  elL?: number;
  elR?: number;
  /** forearm turn: 0 = palm toward the thigh, + = pronate (palm faces back when hanging), − = supinate */
  prL?: number;
  prR?: number;
  /** wrist [extension, radial deviation]: extension + bends the back of the hand toward the forearm */
  wrL?: V2;
  wrR?: V2;
  /** finger curl: 0 = flat hand, 1 = closed grip around a bar */
  hdL?: number;
  hdR?: number;
  /** thigh [elevation, plane, rotation], same scheme as the arm: [90, 0, 0] = thigh forward horizontal */
  hpL?: V3;
  hpR?: V3;
  /** knee bend, 0 = straight */
  knL?: number;
  knR?: number;
  /** ankle: + = toes up (flexed foot), − = pointed */
  anL?: number;
  anR?: number;
  /** toes: + = bent up, as when standing on the balls of the feet */
  toL?: number;
  toR?: number;
}

export interface Key extends Pose {
  /** seconds from the start of the motion at natural speed */
  t: number;
  /** stay in this pose for this many seconds (the next key must come after t + hold) */
  hold?: number;
  /**
   * take-off: from this key the pelvis flies on one ballistic arc until the next key marked `land`
   * (or simply the next key), rising this many metres above the higher end. Keys in between shape the body
   * and the spin; their pelvis position is ignored.
   */
  air?: number;
  /** the landing key that ends a flight started with `air` */
  land?: boolean;
  /** subtle breathing while holding (default on for holds) */
  breathe?: boolean;
}

export type Limb = 'hL' | 'hR' | 'fL' | 'fR';

/** A hand or foot pinned in place (two-bone IK) while the rest of the body moves. */
export interface Contact {
  limb: Limb | Limb[];
  /** seconds; the pin blends in over a short moment before `from` and out after `to` */
  from: number;
  to: number;
  /** wrist or ankle position; leave out to pin the limb where it is at `from` */
  at?: V3;
  /** snap the pin height: 'floor' = hand flat / foot flat on the floor, or a wrist/ankle height in metres */
  y?: 'floor' | number;
  /** keep the palm or sole flat on the floor */
  flat?: boolean;
  /**
   * for flat hands/feet: extra turn of the fingers/toes in degrees, + = outward (left limb turns left).
   * By default fingers point toward the head (push-up) or the chest side (handstand), toes the way the knee points.
   */
  turn?: number;
  /**
   * feet only: 'toes' pins the ball of the foot instead of the ankle, so the heel can rise
   * (push-off before a jump, calf raise, back foot of a lunge). With y: 'floor' the ball sits on the floor.
   */
  on?: 'toes';
}

export type PropSpec =
  /** horizontal bar along x at height h */
  | { kind: 'bar'; h: number; z?: number; w?: number }
  | { kind: 'rings'; h: number; z?: number; gap?: number }
  /** two short handles on the floor, along z, at ±gap/2 */
  | { kind: 'parallettes'; z?: number; gap?: number; h?: number }
  /** two parallel bars along z at ±gap/2, height h */
  | { kind: 'dipbars'; h: number; gap?: number; z?: number }
  /** wall facing the figure, at z (negative = behind the figure) */
  | { kind: 'wall'; z: number }
  | { kind: 'mat'; x?: number; z?: number; w?: number; d?: number; h?: number }
  | { kind: 'trampoline'; z?: number; x?: number }
  | { kind: 'box'; x?: number; z?: number; w?: number; d?: number; h?: number }
  | { kind: 'pole'; x?: number; z?: number }
  | { kind: 'band'; from: V3; to: V3 };

export interface Motion {
  id: string;
  name: string;
  /** camera: 'side' = three-quarter from the figure's left (default), 'front', 'back', or an azimuth in degrees (0 = front, 90 = left side) */
  view?: 'side' | 'front' | 'back' | number;
  /** camera height tilt in degrees (default 8) */
  tilt?: number;
  props?: PropSpec[];
  /** default playback rate, 0.5 = half speed slow motion */
  speed?: number;
  /** 'cycle': seamless, the last key repeats the first; 'fade' (default): fade out and back in at the end */
  loop?: 'cycle' | 'fade';
  /** key index shown as the still frame (reduced motion, paused thumbnails) */
  still?: number;
  keys: Key[];
  contacts?: Contact[];
  /** a stand-in still to be replaced by the real motion */
  placeholder?: boolean;
}
