# Calym extraction format

You are turning creator tutorial videos into structured training data for **Calym**, a public course website with two paths, **calisthenics** and **gymnastics** (floor acrobatics/tumbling: rolls, cartwheels, round-offs, handsprings, walkovers, kip-ups, flips, twists, wall flips). Breakdance power moves, dance and parkour vaults are out of scope. Mark them `relevant: false` unless a calisthenics/gymnastics skill is also taught.

## Rules

1. **Own words only.** Paraphrase. Never copy sentences from a transcript or caption, and keep any quote under 10 words. The site is public, so this is a copyright requirement.
2. **Be specific and practical.** "Lean until shoulders pass the wrists, hold 3×10 s" beats "lean forward". Keep the creator's actual numbers (sets, reps, seconds, angles) when they give them. Don't invent numbers. If a dose wasn't given, leave `dose`/`target` as `null`.
3. **Failure points matter most.** Whenever the creator names a mistake, a sticking point, a fear, or a "if you can't do X, do Y", record it in `faults` with the fix drills.
4. **Canonical skill names.** Use the names in the vocabulary below when they fit, so records from different creators merge. Add a new name only when nothing fits.
5. **Timestamps.** `t` is `"mm:ss"` from the transcript's `[mm:ss]` markers or the reel's `t` seconds. Use `null` if unknown.
6. **Compact.** Skip greetings, sponsors and filler. For irrelevant videos write only `source, id, url, title, kind, relevant:false, notes`.
7. Output one JSON array (valid JSON, UTF-8) to the file you were told, with one object per video in the order given.

## Record

```json
{
  "source": "yellowdude | focusedlucas | gravitydefiancex-ig | gravitydefiancex-yt",
  "id": "video id or Instagram code",
  "url": "https://...",
  "title": "video title, or a short description for reels without a title",
  "kind": "tutorial | progression | follow-along | tips | test-standards | transformation | motivation | other",
  "relevant": true,
  "skills": [
    {
      "skill": "Tuck Front Lever",
      "path": "calisthenics",
      "steps": [{ "name": "Tuck hold on bar", "how": "own words, 1-2 sentences", "target": "3x10s", "t": "02:15" }],
      "cues": ["short cue in own words"],
      "faults": [{ "fault": "hips drop below the bar", "why": "weak lats / no posterior tilt", "fix": ["band-assisted tuck holds 3x15s", "hollow body hold 3x30s"] }],
      "muscles": ["lats", "rear deltoids", "core"],
      "exercises": [{ "name": "Scapular pull-up", "dose": "3x10", "purpose": "scapular depression strength" }],
      "prerequisites": ["10 strict pull-ups"],
      "safety": ["warm up wrists before loading"],
      "equipment": ["bar"]
    }
  ],
  "warmup": ["wrist circles 30s"],
  "level_benchmarks": ["e.g. '20 push-ups = intermediate' or a test the creator uses"],
  "notes": "1-3 sentences of anything else useful"
}
```

`equipment` values: `none, floor-mat, wall, bar, low-bar, rings, parallettes, dip-bars, chair, box, band, trampoline, crash-mat, air-track, pool, partner, weights`.

`muscles` vocabulary: `wrist flexors, forearms, biceps, triceps, front deltoids, side deltoids, rear deltoids, rotator cuff, upper traps, lower traps, serratus anterior, rhomboids, lats, pecs, upper chest, rectus abdominis, obliques, transverse abdominis, hip flexors, lower back, glutes, quads, hamstrings, adductors, calves, tibialis, neck`.

## Skill vocabulary

**Calisthenics:** Dead Hang, Active Hang, Scapular Pull-up, Australian Row, Negative Pull-up, Band-assisted Pull-up, Pull-up, Chin-up, Chest-to-bar Pull-up, Explosive Pull-up, Archer Pull-up, Typewriter Pull-up, One-arm Pull-up, Muscle-up, Ring Muscle-up, Knee Push-up, Incline Push-up, Push-up, Wide Push-up, Diamond Push-up, Archer Push-up, Pseudo Planche Push-up, Clapping Push-up, One-arm Push-up, Pike Push-up, Elevated Pike Push-up, Wall Handstand Push-up, Freestanding Handstand Push-up, Clapping Handstand Push-up, Bench Dip, Dip, Ring Dip, Korean Dip, Plank, Hollow Body Hold, Arch Hold, Tuck L-sit, L-sit, V-sit, Manna, Dragon Flag, Crow Pose, Frog Stand, Headstand, Elbow Stand, Elbow Lever, One-arm Elbow Lever, Planche Lean, Tuck Planche, Advanced Tuck Planche, Straddle Planche, Full Planche, Bent-arm Planche, Planche Push-up, 90-degree Push-up, Wall Handstand, Chest-to-wall Handstand, Freestanding Handstand, Handstand Walk, Handstand Hops, Elbow Lever to Handstand, Tuck Press to Handstand, Press to Handstand, L-sit to Handstand, One-arm Handstand, Skin the Cat, German Hang, Tuck Back Lever, Back Lever, Tuck Front Lever, Advanced Tuck Front Lever, Straddle Front Lever, Front Lever, Human Flag, Squat, Bulgarian Split Squat, Shrimp Squat, Pistol Squat, Nordic Curl, Airchair.

**Gymnastics:** Forward Roll, Backward Roll, Backward Roll to Handstand, Dive Roll, Bridge, Bridge Kickover, Cartwheel, One-handed Cartwheel, Round-off, Front Walkover, Back Walkover, Front Handspring, Back Handspring, Kip-up, No-hands Kip-up, Macaco, Side Flip, Backflip, Front Flip, Aerial, Webster, Arabian, Round-off Backflip, Cheat Gainer, Back Full, Standing Full, Front Full, B-Twist, Corkscrew, Cart Full, Cody, Wall Flip, Palm Flip, Double Backflip, Handstand Walk (shared with calisthenics), Front Split, Middle Split, Pike Flexibility, Pancake.
