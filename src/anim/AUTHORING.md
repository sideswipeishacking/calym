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
| `timeline.ts`, `rig.ts`, `performer.ts`, `viewer.ts`, `props.ts` | the engine (don't edit while writing motions) |

Reference motions to learn from: `push.ts` (push-up), `pull.ts` (pull-up), `legs.ts` (squat),
`core.ts` (handstand), `flips.ts` (backflip), `ground.ts` (cartwheel, still rough).

## Coordinates and channels

Metres and degrees. **x = the figure's left, y = up, z = forward** (the way it faces at heading 0).
Standing, the pelvis is at `[0, 0.98, 0]`, feet flat at y = 0.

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
| `hpL`, `hpR` | thigh `[elevation, plane, rotation]`, same scheme as the arm: `[90, 0, 0]` thigh forward horizontal (L-sit), `[45, 90, 0]` out to the side, `[25, 180, 0]` leg behind (lunge back leg, arabesque). rotation + = internal, **− = external: use it to point knees and toes out** (squats, straddles, the lead leg of a cartwheel) |
| `knL`, `knR` | knee bend, 0 straight |
| `anL`, `anR` | ankle, + toes up, − pointed (gymnastics lines: about −35 to −45) |
| `toL`, `toR` | toes, + bent up (standing on the balls of the feet) |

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

## Contacts: planted hands and feet

```ts
contacts: [
  { limb: 'hL', from: 0, to: 2.55, at: [0.215, 0.03, 0.02], flat: true },   // left hand flat on the floor
  { limb: ['fL', 'fR'], from: 0, to: 2.55, y: 'floor', on: 'toes' },        // feet on the balls, heels free
  { limb: 'fR', from: 1.62, to: 2.7, y: 'floor', flat: true },              // right foot lands and stays
]
```

- While pinned, two-bone IK bends the arm or leg so the wrist/ankle stays exactly put while the body
  moves. The bend direction comes from your posed elbow/knee, so pose the limb roughly right (a
  cartwheel's lead knee points along the travel only if you rotate that hip externally).
- `at` sets the wrist/ankle position; leave it out to pin the limb where the pose puts it at `from`.
- `y: 'floor'` snaps it to the floor: flat hand (wrist 0.03), flat foot (ankle 0.08) or, with
  `on: 'toes'`, the ball of the foot (0.022).
- `flat: true` keeps the palm or sole flat. Fingers point toward the head when the body is near
  horizontal and toward the chest side when inverted; toes point where the knee points. `turn` adds
  degrees outward on top of that.
- `on: 'toes'` (feet only) pins the ball of the foot and lets the heel rise: push-up feet, calf
  raises, the back foot of a lunge, the push-off before a jump.
- Bars and rings: when hanging, the wrist sits about 0.055 m below the bar (`at: [±0.25, h − 0.055, z]`).
  When supporting on top of dip bars or parallettes, about 0.05 m above the grip.
- Pins blend in over 0.1 s before `from` and out over 0.1 s after `to`. Two pins on the same limb
  that overlap crossfade (for example flat foot → toes).
- **Release before full extension.** A pinned limb pulled out to straight while the body keeps moving
  (hips rising at take-off speed with the feet still pinned) snaps. In a push-off, end the toe pin
  while the knee still bends, and carry the rest with posed keys whose feet sit where the floor is
  (see the backflip).
- Pin every hand or foot that bears weight, or it will slide or float as the body moves. Release a
  hand or foot before the body moves out of its reach (the check reports misses).

## Props

`bar {h, z?, w?}`, `rings {h, z?, gap?}`, `parallettes {z?, gap?, h?}`, `dipbars {h, gap?, z?}`,
`wall {z}` (negative z = behind the figure), `mat {x?, z?, w?, d?, h?}`, `trampoline`,
`box {x?, z?, w?, d?, h?}`, `pole`, `band {from, to}`. Common heights: pull-up bar 2.3, rings 2.4
(hanging) or 0.9 (support), dip bars 1.2, parallettes 0.13, box 0.45. Pin hands to the prop where
they hold it.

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
   - a body point more than 2 cm into the floor;
   - a pinned hand/foot missing its pin by more than 3 cm (the limb can't reach: move the body or the pin);
   - snaps: any body point accelerating faster than 450 m/s² (900 for flips) between frames
     (usually a pin starting or ending far from the posed limb, or a pin pulled to full extension);
   - loop seams (the last key of a cycle differs from the first);
   - keys out of order, a bad `still` index, remaining placeholders.
   `--json` prints the detail (lowest point, misses, snap time and body part).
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
