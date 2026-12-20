# Calym merge step: from extracted records to site content

You turn an **evidence pack** (`research/extract/packs/<path>-<branch>.json`) into the teaching content of the
public Calym website for one or more branches of the skill tree. The pack holds the branch's tree nodes and, for
each node, every record that the extraction step pulled out of the creators' videos (`evidence[nodeId]`), with
its source (`src`: creator, platform, id, title, kind).

Output file: `src/data/content/<path>-<branch>.json`, an object keyed by skill id with one entry per node in the pack.

## Rules

1. **Own words.** The site is public. Paraphrase everything. Never copy a sentence from the evidence (the evidence
   is already paraphrased, but rewrite it anyway into clean, consistent coaching language). No quotes.
2. **Merge, don't list.** Several creators teach the same skill. Combine them into ONE progression that goes
   easiest → hardest, keep the best ideas from each, drop duplicates. 3–7 steps per skill. The last step is the
   skill itself (or its benchmark hold/reps).
3. **Numbers.** If a creator gives a number (hold seconds, reps, sets, "until you can do X"), use it and set
   `benchmark.from: "creator"`. If none does, choose a sensible conventional standard and set `from: "calym"`.
   Never present our number as a creator's. Every step needs a loggable benchmark:
   - `hold` → `target` = seconds per set; `reps` → reps per set; `clean` → clean repetitions of a move/landing.
   - `sets` ≥ 1, `perSide: true` when each side counts separately, optional short `note` (e.g. "on a soft mat").
4. **Faults are the heart of it.** For each skill give 3–8 faults: the specific way people get stuck or do it wrong
   (`problem`, from the learner's point of view, e.g. "My hips sag in the tuck"), the `cause`, and 1–4 `fixes`
   (drill name + `dose` + short `why`). Set `step` to the step id where it usually shows up when that is clear.
   Use the creators' faults and fixes first; add standard coaching faults only where the skill clearly needs them.
5. **Conditioning:** 3–6 drills that build the muscles the skill needs (`name`, `dose`, `muscles` as muscle ids,
   short `why`).
6. **Sources:** every video/reel you actually used for the skill, de-duplicated by (creator, id):
   `{ "creator": "yellowdude|focusedlucas|gravitydefiancex", "platform": "yt|ig", "id": "...", "title": "...", "t": "mm:ss" }`.
   `title` = the record's title as given in the pack. `t` = the most useful timestamp if known, else omit.
   Order by usefulness. Nodes with no evidence get `"sources": []` and content written from standard coaching
   knowledge; they exist because other skills build on them.
7. **Safety:** 1–4 short, concrete points (spotter, soft surface, wrist prep, stop on pain). Flips, handsprings and
   anything landing on the head/neck need a soft surface/spotter progression and must not skip steps.
   Never give medical advice beyond "stop and get it checked".
8. Keep it tight: `summary` 1–2 sentences (what it is + what it builds), `how` 1–3 sentences, cues 3–6 short lines.
9. Write in plain English, second person, no hype, no emojis, no ALL CAPS.

## Entry format (TypeScript `SkillContent`)

```json
{
  "pullup": {
    "summary": "…",
    "aka": ["optional other names"],
    "equipment": ["bar"],
    "muscles": { "primary": ["lats", "biceps"], "secondary": ["rear-delts", "forearms", "abs"] },
    "risk": "low",
    "steps": [
      { "id": "pullup/1", "name": "…", "how": "…", "benchmark": { "kind": "hold", "target": 30, "sets": 3, "from": "creator" }, "pose": "dead-hang" }
    ],
    "faults": [
      { "problem": "…", "cause": "…", "step": "pullup/2", "fixes": [{ "name": "Scapular pull-up", "dose": "3x10", "why": "…" }] }
    ],
    "conditioning": [{ "name": "…", "dose": "3x8", "muscles": ["lats"], "why": "…" }],
    "cues": ["…"],
    "safety": ["…"],
    "sources": [{ "creator": "yellowdude", "platform": "yt", "id": "…", "title": "…", "t": "02:15" }]
  }
}
```

Step ids are exactly `<skillId>/<n>` counting from 1. `risk` is low | medium | high (keep the node's risk if it has one).

**Muscle ids:** wrist-flexors, forearms, biceps, triceps, front-delts, side-delts, rear-delts, rotator-cuff,
upper-traps, lower-traps, serratus, rhomboids, lats, pecs, abs, obliques, deep-core, hip-flexors, lower-back,
glutes, quads, hamstrings, adductors, calves, tibialis, neck.
(Evidence uses words: "front deltoids" → front-delts, "serratus anterior" → serratus, "upper chest"/"pecs" → pecs,
"rectus abdominis"/"core" → abs, "transverse abdominis" → deep-core, "wrist extensors" → forearms.)

**Equipment:** none, floor-mat, wall, bar, low-bar, rings, parallettes, dip-bars, chair, box, band, trampoline,
crash-mat, air-track, partner.

**Pose keys** (optional per step, for the animated figure; pick the closest or omit): stand, pushup, pike-pushup,
dip, planche-lean, tuck-planche, adv-tuck-planche, straddle-planche, planche, elbow-lever, plank, hollow, l-sit,
v-sit, headstand, crow, handstand, wall-handstand, hspu, press-handstand, one-arm-handstand, dead-hang,
australian-row, pullup, muscle-up, tuck-front-lever, adv-tuck-front-lever, front-lever, back-lever, skin-the-cat,
squat, pistol, bridge, pike-fold, split, forward-roll, backward-roll, cartwheel, round-off, aerial, side-flip,
backflip, front-flip, double-backflip, back-handspring, front-handspring, back-walkover, kip-up, tuck-jump, wall-flip.

## Check your work

Run `node research/tools/validate.ts src/data/content/<file>.json` from the project root and fix every problem
until it prints `ok`.
