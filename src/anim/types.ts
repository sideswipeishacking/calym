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
  /** index finger: 0 = curls with the others (default), 1 = stays straight while the others curl (a one-finger touch: hd 0.9, ix 1) */
  ixL?: number;
  ixR?: number;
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
  /** foot roll: + = inversion (the sole turns in, weight on the outer edge), − = eversion (onto the inner edge) */
  evL?: number;
  evR?: number;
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

/**
 * What a contact holds in place:
 * - hands and feet (hL, hR, fL, fR): two-bone IK through the arm or leg;
 * - knees (kL, kR) and elbows (eL, eR): the thigh or upper arm turns so the joint stays put (kneeling,
 *   forearm stands); a hand or foot pinned at the same time then turns the shin or forearm onto its own pin;
 * - head: the crown of the head stays put and the whole body moves with it (headstands, headsprings);
 * - trunk: the back, belly, side or seat rests on the floor; only the height is held (rolls, lying, sitting).
 */
export type Limb = 'hL' | 'hR' | 'fL' | 'fR' | 'kL' | 'kR' | 'eL' | 'eR' | 'head' | 'trunk';

/** A body point that a prop can hang from or follow: hands (palm centre), feet (mid-sole), knees, hips, chest, upper back, head, or the midpoint of both hands/feet. */
export type Attach = 'hL' | 'hR' | 'fL' | 'fR' | 'kL' | 'kR' | 'hips' | 'chest' | 'back' | 'head' | 'hands' | 'feet';

/** A body part pinned in place while the rest of the body moves (see Limb for what each kind does). */
export interface Contact {
  limb: Limb | Limb[];
  /** seconds; the pin blends in over a short moment before `from` and out after `to` */
  from: number;
  to: number;
  /**
   * pin position: the wrist, ankle, knee joint or elbow joint (or the ball of the foot, fingertips or heel with
   * `on`). For the head: the crown's place on the floor in x and z, and the height of the head's underside in y.
   * For the trunk only the height counts: the lowest point of the back, belly, side or seat. Leave out to pin the
   * part where the pose puts it at `from`.
   */
  at?: V3;
  /**
   * a moving pin: [time, position] waypoints (sliding hands and feet, an ab wheel rolling out, split slides).
   * The pin follows a smooth path through them, resting at each end; before the first waypoint it sits at the
   * first, after the last at the last. Overrides `at`.
   */
  moves?: [number, V3][];
  /**
   * snap the pin height: 'floor' = resting on the floor (hand, foot, knee, elbow, head or trunk), 'surface' = on
   * whatever prop is under it (mat, box, bench, wedge, bosu) or else the floor, or a height in metres
   */
  y?: 'floor' | 'surface' | number;
  /** keep the palm or sole flat on the surface (default on for hands and feet with y: 'floor' or 'surface') */
  flat?: boolean;
  /**
   * for flat hands/feet: extra turn of the fingers/toes in degrees, + = outward (left limb turns left).
   * By default the direction is set when the hand or foot is planted and then stays put: fingers toward the head
   * in a push-up, toward the feet lying face up (bridge, crab), forward sitting upright, toward the back side
   * upside down (handstand); toes the way the knee points.
   */
  turn?: number;
  /** for flat hands/feet: the fingers'/toes' direction in degrees, 0 = +z, 90 = +x (overrides the default and `turn`) */
  yaw?: number;
  /** for flat hands/feet: keep turning with the body while planted (pivoting on a foot) instead of staying put */
  pivot?: boolean;
  /**
   * the surface's normal, pointing out of it toward the body: [0, 1, 0] floor (default), [0, 0, -1] a wall in
   * front of the figure, [0, 0, 1] a wall behind it, [-1, 0, 0] a wall on its left. With `flat`, the palm or sole
   * lies on that surface, fingers or toes pointing up the wall (rotate them with `turn`).
   */
  face?: V3;
  /**
   * 'toes' (feet): pin the ball of the foot instead of the ankle, so the heel can rise (push-off, calf raise,
   * back foot of a lunge); the toes bend flat onto the floor by themselves.
   * 'heel' (feet): pin the heel, toes free (heel taps, heels on the floor with the toes pulled up).
   * 'fingers' (hands): pin the fingertips with the palm lifted (fingertip push-ups and handstands).
   * 'finger' (hands): pin the tip of the index finger alone (pose it with hd 0.9 and ix 1).
   * With y: 'floor' the point sits on the floor.
   */
  on?: 'toes' | 'heel' | 'fingers' | 'finger';
}

/** a fixed point, or a body point the prop end follows */
export type Anchor = V3 | Attach;

export type PropSpec =
  /** horizontal bar along x at height h */
  | { kind: 'bar'; h: number; z?: number; w?: number }
  | { kind: 'rings'; h: number; z?: number; gap?: number }
  /** two short handles on the floor, along z, at ±gap/2 */
  | { kind: 'parallettes'; z?: number; gap?: number; h?: number }
  /** two parallel bars along z at ±gap/2, height h */
  | { kind: 'dipbars'; h: number; gap?: number; z?: number }
  /** a wall: give z for one across the figure's path (negative = behind it), or x for one beside it (positive = on its left) */
  | { kind: 'wall'; z?: number; x?: number }
  | { kind: 'mat'; x?: number; z?: number; w?: number; d?: number; h?: number }
  /**
   * incline (wedge) mat: h high at one edge (`high`, default '-z' = the back), sloping down to the floor at the
   * opposite edge; d is its length along the slope, w its width across it
   */
  | { kind: 'wedge'; x?: number; z?: number; w?: number; d?: number; h?: number; high?: '-z' | '+z' | '-x' | '+x' }
  /** soft round barrel or rolled-up mat lying on the floor: r radius, len length, along x (default) or z */
  | { kind: 'roll'; x?: number; z?: number; r?: number; len?: number; along?: 'x' | 'z' }
  /** trampoline, bed level with the floor; the bed stretches down under whatever presses into it (see Motion.bed) */
  | { kind: 'trampoline'; z?: number; x?: number }
  /** plyo box, step or low table; `soft` = padded barrier or stack of cushions that gives a little when rolled over */
  | { kind: 'box'; x?: number; z?: number; w?: number; d?: number; h?: number; soft?: boolean }
  /** padded bench on legs, long along z (or x with along: 'x'); default h 0.45, w 0.3, d 1.2 */
  | { kind: 'bench'; x?: number; z?: number; w?: number; d?: number; h?: number; along?: 'x' | 'z' }
  /** half ball trainer: dome up (default) or flat side up with `flip` */
  | { kind: 'bosu'; x?: number; z?: number; flip?: boolean }
  /** rice bucket for grip work */
  | { kind: 'bucket'; x?: number; z?: number }
  | { kind: 'pole'; x?: number; z?: number }
  /** a glowing line on the floor, along x (default) or z */
  | { kind: 'line'; x?: number; z?: number; along?: 'x' | 'z'; len?: number }
  /** resistance band between two anchors; it stretches when an end follows the body. `loop` draws a doubled loop */
  | { kind: 'band'; from: Anchor; to: Anchor; loop?: boolean }
  /** towel or sheet between two anchors (towel hangs, door rows) */
  | { kind: 'towel'; from: Anchor; to: Anchor }
  /**
   * weight that moves with the body: a dipping-belt plate hanging from the hips, a backpack worn on the back, a
   * dumbbell in a hand, an ankle weight, a plate lying on the lap, a weight vest, a loaded backpack held by its
   * handle in one hand ('bag')
   */
  | { kind: 'weight'; type: 'belt' | 'backpack' | 'dumbbell' | 'ankle' | 'lap' | 'vest' | 'bag'; on?: Attach }
  /** stick or pipe held in both hands (wrist roller, dowel); `rope` hangs a cord with a small weight from its middle */
  | { kind: 'stick'; w?: number; rope?: number }
  /** ab wheel rolling under both hands */
  | { kind: 'wheel' }
  /**
   * medicine ball: sits at `at`, or follows `on` (held), or flies through `moves` [time, position] waypoints (a
   * throw). With both `on` and `moves` it stays with `on` until the first waypoint's time, then flies.
   */
  | { kind: 'ball'; at?: V3; on?: Attach; moves?: [number, V3][]; r?: number };

export interface Motion {
  id: string;
  name: string;
  /** camera: 'side' = three-quarter from the figure's left (default), 'front', 'back', or an azimuth in degrees (0 = front, 90 = left side) */
  view?: 'side' | 'front' | 'back' | number;
  /** camera height tilt in degrees (default 8) */
  tilt?: number;
  /**
   * close-up: the camera frames this box (world metres) instead of the whole motion. For small movements that are hard
   * to see on the full figure (wrists, neck, shoulder blades). The rest of the body may run out of the picture.
   */
  frame?: { min: V3; max: V3 };
  props?: PropSpec[];
  /** default playback rate, 0.5 = half speed slow motion */
  speed?: number;
  /** 'cycle': seamless, the last key repeats the first; 'fade' (default): fade out and back in at the end */
  loop?: 'cycle' | 'fade';
  /** key index shown as the still frame (reduced motion, paused thumbnails) */
  still?: number;
  keys: Key[];
  contacts?: Contact[];
  /**
   * trampoline: how far the bed is pressed down over time, as [time, metres] waypoints on a smooth path (0 while in
   * the air). It lowers the body and every pin on the bed together, so write the motion as if the bed were a floor
   * at y = 0 and add the bounce here: e.g. [[0, 0.05], [0.4, 0.22], [0.6, 0], [1.5, 0], [1.65, 0.2], [2, 0.05]]
   */
  bed?: [number, number][];
  /** a stand-in still to be replaced by the real motion */
  placeholder?: boolean;
}
