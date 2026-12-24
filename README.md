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
- `src/components/Stage.tsx`: the full-screen view (figure, small controls, side menu). `Player.tsx` runs a warm-up, stretch or workout on it, `SkillWatch.tsx` shows a skill's steps and drills.
- `src/lib/beats.ts`: turns a routine into breaks, work and side switches, and counts its time.
- `src/lib/workout.ts`: builds workouts from exercises the visitor has unlocked. `src/data/exercises.ts` lists drills that need another skill first.
- `src/data/poses.ts`: keyframes for the animated stick figure.
- `src/data/site.ts`: publisher details for the Impressum. **Fill these in before going public.**

## Phone and tablet app (Android and iOS)

`mobile/` is an Expo app. It shows the same screens as the website, packed into one file that ships inside the app, so everything except accounts works without internet. Around them it adds a native tab bar (a side rail on wide screens), the back button and swipe, haptics, a screen that stays on during routines, sharing and loading progress files, and storage on the device.

```
npm install --prefix mobile
npm run preview:app android       # packs the current screens, then builds an APK at Expo
npm run preview:app ios           # the same for iPhones and iPads registered with `eas device:create`
npm run update:app "What changed" # sends the current screens to every installed preview app, no new install
```

**Update or new build?** `update:app` replaces the screens and everything in `mobile/src`. Anything native needs a new build: a package with native code, a new Expo version, or a change in `app.json` such as icons or permissions. Raise `version` in `mobile/app.json` for that build, because updates only go to apps with the same version number. An installed app looks for updates when it starts and when you come back to it after half an hour; it then offers a restart, or uses the update the next time it starts.

- `npm run build:app` packs `src/` into `mobile/assets/web/calym.html`. Expo only gets that finished file, so a plain `eas build` would ship the screens from the last time it ran.
- `src/lib/nativeMessages.ts`: every message between the screens and the native app, used by both sides.
- `src/lib/native.ts`, `src/lib/appNav.ts`, `src/lib/backSwipe.ts`: the screens' side of the app (left out of the website build).
- `mobile/src/updates.tsx`: looks for updates and offers the restart.
- `mobile/src/App.tsx`: the native side. `mobile/src/storage.ts`: progress in SQLite, the sign-in in the keychain.
- `.easignore`: only `mobile/` and the message types are uploaded to Expo. Check it with `eas build:inspect -p android -s archive -o <folder>`.
- `src/lib/skillMap/`: draws the skill maps on a canvas, for the website and the app. As SVG with animated parts they used up a tablet's graphics memory, and pieces went missing while zooming.
- `vite.motions.ts`: both builds compute the 3D motions once and ship the results, because working them out on a phone takes seconds.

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
