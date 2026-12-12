# The Slow League

A live snail racing broadcast. Twelve snails, one hundred centimetres, ninety
seconds. A heat every two minutes, derived from the clock, so every visitor sees
the same race at the same moment.

Static site. No backend, no API keys, no tracking, no accounts.

- Live: `/`
- Archive and record book: `/archive`
- Form book: `/snail/nora-petty` (any of the twelve ids)
- About and credits: `/about`

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # regenerates icons, typechecks, builds to dist/
npm run preview    # serve dist/
npm test           # 63 unit tests: the race engine, the ticker, the stage rules
npm run icons      # redraw the PWA icons from scratch
```

Deployed as a static Vite app on Vercel with an SPA rewrite, so `/archive` and
`/snail/foo` work on a direct load.

## The race engine

Everything is a pure function of the unix clock.

`bucket = floor(now / 120000)`. A heat is 90 seconds of racing, 26 of results and
a 4-second gate. `heatNumber = bucket mod 720 + 1`, so there are 720 heats a day
and the page can say "Heat 471 of 720" without a database.

`mulberry32(bucket * 2246822519 ^ 0x9e3779b9)` draws the field: one meeting-wide
time shift, twelve ranks, and a finishing time per snail between roughly 73 and
91 seconds. Each snail then gets its own 64-segment pace profile, seeded from
the bucket and its id, with pauses, lurches and a monotone cumulative progress.
Finishing is rare on purpose: one to three snails reach the lettuce.

One snapshot per frame — order, ranks, leader, gaps — feeds the headline, the
ticker, the track, the tower, the results and the trackside camera, so the words
and the numbers cannot disagree. The archive rebuilds past heats from their own
buckets, so refreshing never changes history.

## The 3D stage

The race is drawn in WebGL by default: twelve shells, twelve bodies, twelve sets
of eye stalks, built in code from `src/stage/params.ts`. Nothing is downloaded
and nothing is random at runtime — the same clock, the same heat, the same race.

- **Positions** come from the race engine: `progress × 100` centimetres. The
  frame builder also takes a 60 ms speed sample, which drives the animation and
  never the race.
- **Personality** is arithmetic in `src/stage/logic.ts`: a leader lifts and
  quickens, a snail at the back puts its head down and slows, a stopped snail
  thinks with its head up, and shy snails pull their stalks in. Each snail has
  its own shell, band colours, size, gait, wobble, accessory and phase.
- **Tap to back it.** The runtime projects each snail to CSS pixels and
  `pickTap` chooses the nearest one within 28 px. A drag is not a tap. The
  standings tower gives the same action to a keyboard.
- **Cameras.** Broadcast shows the whole course on a desk screen; on a phone it
  follows the pack with `followWindow`, which always keeps the leader and every
  snail in frame. Trackside follows one runner. The choice is remembered.
- **Standings stay readable.** The tower — rank, name, distance and gap for all
  twelve — sits over the empty wall band, not over the track. Two rows of six on
  a desk screen, three columns of four on a phone.

**Loading and fallback.** three.js is a dynamic import, so the first load carries
none of it. The flat lanes paint the race immediately and stay on screen until
the stage is ready. The stage then ignores its first half second (shaders
compiling, the page still painting) and times the next two seconds of real
drawing; an average under 40 fps switches to the flat lanes by itself and
remembers that choice in `localStorage`. `prefers-reduced-motion: reduce` and a
browser without WebGL go straight to the flat lanes. The camera tabs and a
**Flat lanes** toggle let a visitor change their mind at any time.

## Layout

```
src/
  App.tsx  router.tsx  hooks.tsx  main.tsx
  engine/    race.ts  clock.ts  archive.ts  race.test.ts
  data/      snails.ts
  stage/     params.ts  logic.ts  runtime.ts  stage.test.ts
  components/ Track.tsx  Trackside.tsx  RaceStage.tsx  StandingsTower.tsx
              SnailMark.tsx  StartGate.tsx  LeadFlash.tsx  PhotoFinish.tsx
              Ticket.tsx  Feed.tsx  Header.tsx
              LiveHero.tsx  LiveChrome.tsx  LiveResults.tsx  LiveRail.tsx
  pages/     Live.tsx  Archive.tsx  SnailPage.tsx  About.tsx
  lib/       liveStore.ts  storage.ts  prefs.ts  sound.ts  shareCard.ts  ticker.ts
  styles/    tokens.css  chrome.css  live.css  trackside.css  stage.css
             pages.css  overlays.css
scripts/     make-icons.mjs
public/      manifest.webmanifest  sw.js  favicon.svg  icons/
docs/        ui-audit.md  screenshots
```

On a phone the live page reads: hero, track, results when the flag falls,
notebook, feed. From 1080 px it is a grid — the track takes the width and a
300 px rail carries the leader, the ticket and the next heat.

One spacing scale, one rule-weight set, one button, one tab treatment. Paper
`#F2EDE3`, ink `#17140F`, vermilion `#B03A22`, hairline `#D3CAB8`.

## Performance

Production build:

- first load: **69.4 kB of JavaScript gzipped**, 9.7 kB of CSS, no animation,
  router or canvas library
- the stage, on demand: **130.8 kB gzipped** (three.js and the twelve snails)
- 11 676 triangles for the full field, one canvas, no shadows and no MSAA

The frame builder allocates nothing per frame, writes straight to the DOM for
the tower, and uses Lambert shading rather than a full physical material. In this
machine's software renderer the stage measures 44.6 fps at 390 px, so the phone
layout holds; at 1440 px the same renderer manages about 20 fps and the gate
hands that window back to the flat lanes. A GPU holds the display's rate.

## Tests

`npm test` runs 63 Vitest cases: determinism, profile monotonicity, split
inversion, twelve distinct lanes, a winner always inside the flag, finishers in
time order, commentary order, standings that only move forward, the rarity
ratio, heat numbering, stable archive rows, the 75% live share, the countdown
boundaries, the 0.1 cm gap floor, final standings ranked by the clock, the ticker
line, the view rules, the frame-rate gate including its warm-up, `pickTap`, the
follow window, and the personality of the field.

## Deployed

Live at **https://the-slow-league.vercel.app** — Vercel, static, no server code.
`/`, `/archive`, `/snail/:id` and `/about` all load directly; the rewrite in
`vercel.json` sends unknown paths to `index.html`.

## Screenshots

- `docs/stage-390.png` — the 3D stage on a phone
- `docs/stage-1440.png` — the whole course and the standings tower on a desk screen
- `docs/home-390.png`, `docs/home-1440.png` — the page around the track
- `docs/archive-390.png`, `docs/about-390.png`, `docs/snail-390.png`

## Known rough edges

- The crowd is fictional and takes no input from the visitor beyond existing.
- Snail career tables are written by hand; only heat results are derived.
- The record book covers a 24-hour window, not all time.
- A software renderer may fail the 40 fps gate and show the flat lanes. That is
  the rule working, not a fault.
- The install command is `npm install`, not `npm ci`: the lockfile predates
  three.js and is larger than this repository's upload limit allows to replace.
