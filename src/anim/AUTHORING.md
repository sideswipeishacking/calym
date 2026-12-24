# Writing Calym's 3D exercise animations

Every exercise on the site plays as a looping slow-motion clip of a sculpted 3D figure. A clip is a
**motion**: plain data (keyframes plus hand/foot contacts), no three.js. The engine turns the keys
into smooth curves, keeps planted hands and feet planted, frames the camera, and plays the result at
half speed by default.

The goal for every motion: it should look like a slowed-down video of a good athlete doing the
exercise with clean form. Smooth, physically plausible, nothing snapping or sliding.

## Files

| File | What it is |
| --- | --- |
| `types.ts` | the data format, with every channel documented |
| `kit.ts` | `key()`, `sym()`, `pose()`, `mirror()` and base poses (`STAND`, `REACH`, `TUCK`, `HOLLOW`, `ARCH`, `PALMS`, `GRIP`, …) |
| `motions/*.ts` | the library, one file per family; `motions/index.ts` registers them |
| `motions/placeholder.ts` | stand-ins for ids still to be written |
| `timeline.ts`, `rig.ts`, `performer.ts`, `viewer.ts`, `props.ts`, `surface.ts` | the engine (don't edit while writing motions); `surface.ts` holds prop sizes and the surfaces the body may rest on |

Reference motions to learn from: `push.ts` (push-up), `pull.ts` (pull-up), `legs.ts` (squat),
`core.ts` (handstand), `flips.ts` (backflip), `ground.ts` (cartwheel, still rough).

## Coordinates and channels

Metres and degrees. **x = the figure's left, y = up, z = forward** (the way it faces at heading 0).
Standing, the pelvis is at `[0, 0.98, 0]`, feet flat at y = 0. Measured on the rig (`PELVIS` in
`kit.ts`): sitting upright the pelvis is about 0.13 above the seat (floor, mat top or box top),
lying on the back or belly about 0.115. Leaning back while sitting lowers it a little. A `trunk`
contact sets this height for you (see Contacts).

Every key is a partial pose: channels left out carry over from the previous key (the first key starts
from the relaxed standing `REST`). The signs below were measured on the rig.

| Channel | Meaning |
| --- | --- |
| `pos` | pelvis position `[x, y, z]` |
| `rot` | whole body `[heading, salto, roll, twist]`. heading + turns left (to face +x). **salto + = forward somersault** (head goes forward and down: front flip; a push-up plank is about +72…+86, a handstand 180); salto − = backward (backflip; lying on the back is −90). roll + = head goes to the figure's left (cartwheel to the left). twist + = turn left about the body's long axis |
| `sp`, `ch` | lower and upper spine `[flex, side, twist]`. flex + curls forward (hollow), − arches; side + leans left; twist + turns the chest left. Split a bend between both (e.g. sp 12 + ch 10) |
| `nk` | neck and head `[flex, side, twist]`; flex + = chin down, − = look up |
| `scL`, `scR` | shoulder blades `[elevate, protract]`. elevate + shrugs up, − pulls down (depression); protract + pushes the shoulders forward (planche, push-up plus), − squeezes (rows, levers) |
| `shL`, `shR` | upper arm `[elevation, plane, rotation]`. elevation 0 hanging, 90 horizontal, 180 straight overhead. plane 0 forward, 90 out to the side, 180 behind. rotation + = internal (in the 90/90 position the hand goes down) |
| `elL`, `elR` | elbow bend, 0 straight (lock it for straight-arm skills) |
| `prL`, `prR` | forearm turn. 0 = palm faces the thigh. + pronates (hanging: palm faces back; arms overhead: palm faces forward = overhand pull-up grip, about 85). − supinates (arms overhead −85 = chin-up grip) |
| `wrL`, `wrR` | wrist `[extension, radial deviation]` |
| `hdL`, `hdR` | fingers, 0 flat hand, 1 closed grip (bars, rings) |
| `ixL`, `ixR` | index finger: 0 = curls with the others, 1 = stays straight while they curl (one-finger touch: `hd: 0.9, ix: 1`) |
| `hpL`, `hpR` | thigh `[elevation, plane, rotation]`, same scheme as the arm: `[90, 0, 0]` thigh forward horizontal (L-sit), `[45, 90, 0]` out to the side, `[25, 180, 0]` leg behind (lunge back leg, arabesque). rotation + = internal, **− = external: use it to point knees and toes out** (squats, straddles, the lead leg of a cartwheel) |
| `knL`, `knR` | knee bend, 0 straight |
| `anL`, `anR` | ankle, + toes up, − pointed (gymnastics lines: about −35 to −45) |
| `toL`, `toR` | toes, + bent up (standing on the balls of the feet), − curled (resting on the tops of the toes). Toes pinned with `on: 'toes'` lie flat on the floor by themselves; the posed value only says which way they bend |
| `evL`, `evR` | foot roll: + inversion (sole turns in, weight on the outer edge: cossack squat, 90/90 back foot), − eversion |

`sym({ ... })` sets left and right together. `mirror(pose)` swaps sides for the other side of a
one-sided move.

Base poses in `kit.ts` are partial; combine them: `key(1.2, STAND, PALMS, sym({ sh: [90, 0, 0] }), { pos: [...] })`.
Later parts win. Define your own named poses at the top of your file (`const PLANK_TOP = pose(...)`).

## Keys and timing

```ts
{
  id: 'pushup',
  name: 'Push-up',
  view: 66,            // camera azimuth: 0 front, 90 the figure's left side; or 'side' | 'front' | 'back'
  tilt: 8,             // camera height in degrees
  loop: 'cycle',       // seamless loop: the last key must equal the first
  speed: 0.6,          // playback rate, 0.5 = default slow motion
  still: 1,            // key index used as the still frame (reduced motion)
  props: [{ kind: 'bar', h: 2.3 }],
  keys: [key(0, TOP, { hold: 0.35 }), key(1.45, BOTTOM, { hold: 0.15 }), key(2.55, TOP)],
  contacts: [...],
}
```

- `t` is seconds at natural speed. Keys must be in time order, and each key must come after the
  previous key's `t + hold`.
- Curves are monotone splines: no overshoot between keys. Holds are perfectly still apart from a slow
  breathing sway. Add keys where the real movement has a distinct phase (anticipation, drive,
  catch, settle), not every few frames.
- **Natural timing.** A strength rep takes about 2–3 s (lowering slower than pressing). A static hold
  sits 2.5–4 s. Flips are fast (flight about 0.6–0.8 s); `speed: 0.4–0.5` makes them readable.
  Keep a clip between about 2 and 7 s of natural time.
- `loop: 'cycle'` for repeated movements (reps, holds with entry and exit, drills). The last key must
  repeat the first exactly (angles a whole turn apart count as equal, so a backflip can end at
  salto −360). A cycle must not travel: return to the start position.
- `loop: 'fade'` (default) for one-off skills that travel or don't return (flips, walkovers,
  cartwheels, rolls). The clip holds the last pose, fades out and fades back in at the start.
- For a static skill (planche, lever, L-sit), show a short entry, a 2.5–4 s hold, and the exit back
  to the start position as a cycle. It reads like a video of the skill, not a statue.
- Start and end holds of 0.2–0.4 s give the eye a beat at the loop point.

### Flights

`air: 0.45` on a take-off key starts a ballistic flight. The pelvis flies on one parabola until the
next key marked `land: true` (or simply the next key), rising 0.45 m above the higher end. Keys in
between shape the body and the spin; their pelvis position is ignored. Take-off and landing
velocities carry into the neighbouring keys, so jumps accelerate and land with momentum. Check the
flight time is plausible: rising h metres takes √(2h/9.81) s (0.5 m ≈ 0.32 s).

Rotation is not automatic. Write the salto/twist values at each in-air key so the spin speeds up in
the tuck and slows when the body opens, as real flips do.

## Contacts: what stays planted

```ts
contacts: [
  { limb: 'hL', from: 0, to: 2.55, at: [0.215, 0.03, 0.02], flat: true },   // left hand flat on the floor
  { limb: ['fL', 'fR'], from: 0, to: 2.55, y: 'floor', on: 'toes' },        // feet on the balls, heels free
  { limb: 'fR', from: 1.62, to: 2.7, y: 'floor', flat: true },              // right foot lands and stays
  { limb: ['kL', 'kR'], from: 0, to: 3, y: 'floor' },                       // kneeling: both knees stay put
  { limb: 'head', from: 0.8, to: 3.4, at: [0, 0.003, 0.3] },                // headstand: the crown stays put
  { limb: 'trunk', from: 0, to: 4, y: 'surface' },                          // seated on the mat
]
```

What each `limb` holds:

| Limb | What stays put |
| --- | --- |
| `hL hR fL fR` | the wrist or ankle (or, with `on`, the fingertips, heel or ball of the foot). Two-bone IK bends the arm or leg; the bend direction comes from your posed elbow or knee, so pose the limb roughly right (a cartwheel's lead knee points along the travel only if you rotate that hip externally) |
| `kL kR eL eR` | the knee or elbow joint: kneeling, knee push-ups, the tall-kneel of a Nordic curl, forearm planks and forearm stands, elbow levers. The thigh or upper arm turns so the joint stays on its pin; a hand or foot pinned at the same time then turns the forearm or shin onto its own pin |
| `head` | the crown: headstands, tripods, headsprings, head-supported bridges. The whole body moves with it, so the head neither sinks nor slides. `at` gives the crown's place in x and z; its y is the head's underside (use `y: 'floor'`) |
| `trunk` | only the height: the lowest point of the back, belly, side or seat rests on the floor or surface. Use it for rolls, lying, sitting and every seated stretch; the pelvis moves up or down so the body neither floats nor sinks into the mat |

Heights:

- `y: 'floor'` rests the point on the floor at its measured height (`FLOOR` in `kit.ts`): wrist of a flat
  hand 0.03, ankle of a flat foot 0.08, knee 0.055, elbow 0.04, ball of the foot 0.022, heel 0.004,
  fingertips 0.006, head and trunk 0.003.
- `y: 'surface'` rests it on whatever is under it (mat, box, bench, wedge, bosu), or the floor if nothing
  is. Use it on props instead of adding the prop height by hand.
- A number sets the height exactly; `at` sets everything; leave both out to pin the part where the pose
  puts it at `from`.

`on` picks the point a hand or foot pin holds:

- `on: 'toes'` (feet): the ball of the foot, heel free: push-up feet, calf raises, the back foot of a
  lunge, the push-off before a jump. The toes lie flat on the floor by themselves, bent up under the foot
  or curled onto their tops (planche lean with pointed feet), whichever the posed `to` asks for. With a
  `face` (balls of the feet on a wall, as in a chest-to-wall handstand) they lie flat against the wall instead.
- `on: 'heel'` (feet): the heel, toes free (heel taps, toes pulled up, heels on the floor in a pistol on the box).
- `on: 'fingers'` (hands): the fingertips with the palm lifted (fingertip push-ups and handstands, the helper hand of a one-arm handstand).
- `on: 'finger'` (hands): the tip of the index finger alone, the others curled (pose `hd: 0.9, ix: 1`).

Moving pins: `moves: [[t, [x, y, z]], …]` makes the pin glide through waypoints on a smooth path,
resting at each end (sliding hands on a floor, an ab wheel rolling out, split slides, frog slides, a
foot dragged in). Before the first waypoint it sits at the first, after the last at the last. `y`
still applies to every waypoint. In a cycle, a moving pin may run into the loop point: across it, the
pin keeps reading its path from the other side (its last waypoint just after the loop, its first just
before it), so it needs no plain pin to bridge the seam.

Direction of flat hands and feet (`flat: true`, the default for hands and feet with `y: 'floor'` or
`'surface'`):

- The direction is taken when the hand or foot is planted and then kept while it stays down, so a planted
  hand does not spin as the body turns over it (cartwheels, round-offs, walking on the hands).
  `pivot: true` lets it keep turning with the body instead (pivoting on a foot).
- Fingers by default: toward the head in a push-up, plank or crow; toward the back side when upside down
  (handstands: thumbs face each other, as when you walk up a wall from a push-up); toward the feet lying
  face up (bridge, crab, rear support); forward sitting upright.
- Toes by default: the way the posed foot points when it goes down (the least turn that puts the sole on
  the floor). Point the foot with the hip's rotation channel, not with `turn`.
- `turn` adds degrees outward (left limb turns left). `yaw` sets an absolute direction (0 = +z, 90 = +x)
  and overrides both. Don't use `turn: 180` to flip a hand: if the default points the wrong way, the pose
  is wrong.
- A wrist cannot twist, so the forearm rolls to follow the hand (as far as a forearm can pronate or
  supinate). If the hand points where the forearm cannot go, the check reports "wrist twisted": turn the
  upper arm with the third `sh` value. With the arms overhead on the floor (handstands, pike and
  elevated-pike push-ups, HSPU) that means an external rotation of about −60 (elbow pits forward), as
  coaches cue it; `pr` hardly matters there because the forearm finds its own roll.

Walls and other surfaces: `face` gives the surface's normal pointing out toward the body, and a flat
hand or foot lies on it, fingers or toes pointing up the surface (rotate them with `turn`):

```ts
props: [{ kind: 'wall', z: 0.6 }],
contacts: [{ limb: 'hL', from: 0, to: 3, at: [0.22, 1.35, 0.57], flat: true, face: [0, 0, -1] }],  // palm on the wall in front
```

`[0, 0, -1]` a wall in front of the figure, `[0, 0, 1]` behind it, `[-1, 0, 0]` on its left. A palm on a
wall has the wrist about 0.03 off the wall, a sole about 0.08, like on the floor. Never let a pinned
hand or foot sit inside the wall: the check reports it.

- Bars and rings: when hanging, the wrist sits about 0.055 m below the bar (`at: [±0.25, h − 0.055, z]`).
  When supporting on top of dip bars or parallettes, about 0.05 m above the grip.
- Pins blend in over 0.1 s before `from` and out over 0.1 s after `to`. Two pins on the same limb
  that overlap crossfade (for example flat foot → toes). In a cycle, a pin that runs into the loop point
  and one that starts at it are the same plant: keep them on the same spot.
- **Release before full extension.** A pinned limb pulled out to straight while the body keeps moving
  (hips rising at take-off speed with the feet still pinned) snaps. In a push-off, end the toe pin
  while the knee still bends, and carry the rest with posed keys whose feet sit where the floor is
  (see the backflip).
- Pin every hand or foot that bears weight, or it will slide or float as the body moves. Release a
  hand or foot before the body moves out of its reach (the check reports misses).

## Props

Fixed equipment: `bar {h, z?, w?}`, `rings {h, z?, gap?}`, `parallettes {z?, gap?, h?}`,
`dipbars {h, gap?, z?}`, `pole`, `trampoline`, `line {x?, z?, along?, len?}` (a glowing floor line:
cartwheel or hop-over drills), `bucket {x?, z?}` (rice bucket).

Surfaces the body can rest on (`y: 'surface'` finds their tops; sizes in `surface.ts`):

| Prop | Size and use |
| --- | --- |
| `mat {x?, z?, w?, d?, h?}` | 1.3 × 2 × 0.2 by default; gives a little (a body may press up to 4 cm in) |
| `box {x?, z?, w?, d?, h?}` | 0.5 × 0.45 × 0.45 plyo box: box jumps, step-ups, elevated feet, dragon flags (grip its edge) |
| `bench {x?, z?, w?, d?, h?, along?}` | padded bench 0.45 high, 0.3 wide, 1.2 long along z (or x): bench dips, Nordic anchors, dragon flags |
| `box {…, soft: true}` | padded barrier or stack of cushions: rounded, gives 6 cm when a body rolls over it |
| `roll {x?, z?, r?, len?, along?}` | soft barrel or rolled-up mat lying on the floor (radius 0.2, length 1.2, along x): things to roll or dive over, a barrel under the back |
| `wedge {x?, z?, w?, d?, h?, high?}` | incline mat 1.0 wide × 1.6 long, 0.35 high at the `high` edge (`'-z'` default, `'+z'`, `'-x'`, `'+x'`), sloping to the floor at the opposite edge: downhill rolls, ramps, a mattress leaning against a wall |
| `bosu {x?, z?, flip?}` | half ball, dome up (0.32 radius) or flat side up with `flip`: balance and handstand drills |
| `wall {z?}` or `wall {x?}` | across the path (z, negative = behind the figure) or beside it (x, positive = its left). Pin hands and feet on it with `face` |

Props that move with the body (an `Anchor` is a fixed `[x, y, z]` or a body point: `hL hR fL fR kL kR
hips chest back head`, or `hands` / `feet` for the midpoint of both):

| Prop | What it does |
| --- | --- |
| `band {from, to, loop?}` | resistance band; stretches as its ends move. Anchor one end to a bar or the floor and the other to the body: band-assisted pull-ups (`from: [0, 2.25, 0], to: 'kL'` or `'feet'`), band rows and pull-aparts (`'hL'` to `'hR'`), lateral raises (`'fL'` to `'hL'`), assisted Nordics (`'chest'`). `loop` draws a doubled loop |
| `towel {from, to}` | towel or sheet hanging between two anchors: towel hangs and pull-ups, door rows |
| `weight {type, on?}` | `belt` (plate on a chain from the hips: weighted dips and pull-ups), `backpack` (on the back), `dumbbell` (in a hand, `on: 'hL'`), `ankle` (cuff on a shin, `on: 'fL'`), `lap` (plate lying on the thighs), `vest` (weight vest), `bag` (loaded backpack held by its handle, `on: 'hL'` or `'hR'`) |
| `stick {w?, rope?}` | stick held between the palms (dowel, wrist roller); `rope` hangs a cord of that length with a small weight from its middle |
| `wheel` | ab wheel under both hands; it rolls as the hands move: give the hands a `moves` pin |
| `ball {at?, on?, moves?, r?}` | medicine ball: rests at `at`, is held with `on` (`'hands'`), or flies through `moves` waypoints. With `on` and `moves` it stays in the hands until the first waypoint's time, then flies (chest throws) |

Common heights: pull-up bar 2.3, rings 2.4 (hanging) or 0.9 (support), dip bars 1.2, parallettes
0.13, box 0.45. Pin hands to the prop where they hold it, and props never pass through the body.

### Trampoline

The bed is level with the floor and stretches down under the body. Write the motion as if the bed were a floor at
y = 0, then add the bounce with the motion's `bed`: `[time, depth]` waypoints on a smooth path, 0 while in the air.
It lowers the body and every pin on the bed together (wall pins stay).

```ts
props: [{ kind: 'trampoline' }],
bed: [[0, 0.03], [0.62, 0.16], [0.95, 0], [1.72, 0], [1.96, 0.18], [2.5, 0.03]],   // press down, fly, catch
```

Depths: 0.03 standing, 0.12–0.2 at the bottom of a take-off or landing (0.3 at most). The depth must be back to 0 at
the take-off key and only start again at the landing key. Trampoline flights are higher and slower than on the floor
(`air` 0.7–1.1). Use `tilt: 14–18` so the camera looks into the bed.

### Variants of a finished skill

A step often is a finished skill in another setting. Don't copy keys; derive them (`kit.ts`):

- `raised(MOTION, { id, name, land, h, props })` lands on something h high (mattress, crash mat, mat stack);
- `mirrored(MOTION, { id, name })`, `mirrorKeys(keys, dt)`, `mirrorContacts(contacts, dt)` for the other side.

## Camera

The camera frames the whole motion automatically from its bounds, with a slow ±4° drift. Pick the
angle that shows the movement best:

- `view: 90` (pure side) for flips, levers, planches, L-sits, handstands: anything in the sagittal plane;
- `view: 55–70` three-quarter for push-ups, pull-ups, squats, rows: depth plus readability;
- `view: 'front'` for cartwheels, side flips, aerials, side splits, lateral moves;
- `tilt: 4–14`; higher to see the floor pattern of the hands and feet.

## Realism checklist

- Ranges: knee 0–150, elbow 0–150, hip flexion up to ~130 (splits and pancakes go further, for
  flexible athletes only), spine flex/arch about ±30 per segment, neck ±40.
- Straight-arm skills (planche, levers, handstands): elbows exactly 0. Locked knees on lines, toes
  pointed (an −35…−45) in gymnastics.
- Shoulder blades sell the skill: protracted and depressed in planche and push-up top, depressed and
  retracted in front levers and rows, elevated (shrugged to the ears) in a handstand.
- The head follows the spine: neutral in planks, a slight look at the floor in handstands, chin
  tucked in hollow positions.
- Weight over the base: the centre of mass sits over the hands in planches and handstands and over
  the feet when standing. If it looks like it would fall over, it would.
- Anticipation and follow-through: a small dip before a jump, a settle after a landing. No bouncing
  reps unless the exercise is plyometric.
- Hands: `GRIP` (hd 1) on bars and rings, `PALMS` (hd 0) on the floor, a relaxed 0.3 otherwise.
- One-sided moves (pistols, archer push-ups, side planks): animate one side; a cycle may alternate
  sides (left rep, then the mirrored right rep) if that reads naturally.

## Checking your work

1. **Numbers, every time:** `node research/tools/motion-check.ts <id> [more ids or prefix*]`.
   It must print `ok` for every motion you wrote. It flags:
   - any body point, the whole surface of the back, belly and seat included, more than 2 cm into the
     floor, a wall or a prop (mats and wedges give a little first). A seated or lying body that sinks
     needs a `trunk` pin or a higher pelvis; a hand or foot inside a wall needs a `face` pin on its surface;
   - a pinned part missing its pin by more than 3 cm (the limb can't reach: move the body or the pin);
   - snaps: any body point accelerating faster than 450 m/s² (900 for flips) between frames
     (usually a pin starting or ending far from the posed limb, or a pin pulled to full extension);
   - loop seams (the last key of a cycle differs from the first);
   - a wrist twisted more than 30° (the hand points where the forearm cannot turn: see Contacts);
   - keys out of order, a bad `still` index, remaining placeholders.
   `--file=steps-flip` checks one library file without loading the others; `--part=1/6` one sixth of the library.
   `--json` prints the detail (lowest point, deepest sink and into what, misses, snap time and body part,
   wrist twist).
2. **Look at it:** the dev server runs at `http://localhost:5173` (don't start or stop it).
   - `http://localhost:5173/lab?m=<id>&sheet=8` shows a contact sheet of 8 frames across the motion;
   - `http://localhost:5173/lab?m=<id>` plays it; `&t=1.2` freezes at 1.2 s; `&view=90` overrides the camera.
   - With playwright-cli use your own session: `playwright-cli -s=<your-family> open "<url>"`, then
     `playwright-cli -s=<your-family> screenshot --filename=<scratch path>.png` and read the PNG.
     Load the page fresh for each check (`goto` the URL again) so you see the latest code.
   Look at every new motion at least once as a contact sheet. Check silhouettes against how the
   exercise really looks: body line, joint angles, where the weight is.
3. **Content:** `node research/tools/validate.ts src/data/content/<file>.json` must print `ok`.

## Mapping content to motions

Each skill file in `src/data/content/` has steps (`steps[].pose`), conditioning drills
(`conditioning[].pose`) and an optional full-skill motion (top-level `"pose"`). Set each to the motion
that shows exactly that exercise. A knee push-up, an archer push-up and a pseudo planche push-up are
different motions; don't reuse a generic one when the step is a different movement. Reuse a motion
when two entries really are the same exercise. Motion ids are kebab-case and unique across the whole
library; check `MOTIONS` (motions/index.ts) before adding one that might already exist in another
family's file. Never rename or delete an existing id; other files use them.
