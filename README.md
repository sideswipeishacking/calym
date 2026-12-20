# Calym

A free, gamified skill-tree course for calisthenics and gymnastics. Two paths branch from foundations to expert skills; each skill has a step-by-step progression with loggable benchmarks, the muscles it uses, fixes for specific sticking points, conditioning drills and links to the creator videos it is based on. Includes a level test and a universal 5-minute warm-up.

Built from the tutorials of gravitydefiancex (Instagram, YouTube), FocusedLucas and yellowdude_co (YouTube). All teaching text is rewritten in our own words and credited per skill.

## Run

```
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run lint
```

Stack: Vite, React, TypeScript, react-router, motion, zustand (progress in localStorage under `calym:v1`). Fonts are self-hosted via @fontsource. No backend, no cookies, no tracking.

## Where things live

- `src/data/tree.ts`: both skill trees (ids, branches, tiers, prerequisites, figure pose, risk).
- `src/data/content/*.json`: teaching content per path and branch, keyed by skill id (steps, faults, drills, cues, safety, sources).
- `src/data/warmup.ts`, `src/data/levelTest.ts`: warm-up routine and level test with scoring.
- `src/data/poses.ts`: keyframes for the animated stick figure.
- `src/data/site.ts`: publisher details for the Impressum. **Fill these in before going public.**

## Research pipeline (local only)

`research/raw/` holds transcripts, OCR and frames of the source videos. It is git-ignored and must never be published.

- `research/tools/pipeline.py`: `reels` (Instagram), `vtt` (YouTube captions to text), `yt` (download, Whisper, OCR, contact sheet, delete the video).
- `research/extract/SCHEMA.md`: format for per-video extraction records (`research/extract/*.json`).
- `research/tools/packs.py`: groups extraction records by tree node into `research/extract/packs/`.
- `research/extract/MERGE.md`: rules for turning a pack into `src/data/content/*.json`.
- `node research/tools/validate.ts src/data/content/*.json`: checks content against the tree, muscles, poses and schema.

## Deploy (Cloudflare)

`wrangler.jsonc` serves `dist/` as static assets with single-page-app routing; `public/_headers` sets security and cache headers.

```
npm run build
npx wrangler login
npx wrangler deploy
```
