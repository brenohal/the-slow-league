# The Slow League

A live snail racing broadcast. Twelve snails. One hundred centimetres of garden
wall. Ninety seconds of considered movement. A heat every three minutes, derived
from the clock, so every visitor sees the same race at the same moment.

Static site. No backend, no API keys, no tracking, no accounts.

- Live: `/`
- Archive and record book: `/archive`
- Form book, one snail: `/snail/pemberton` (any of the twelve ids)
- About and credits: `/about`

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # regenerates icons, typechecks, builds to dist/
npm run preview    # serve dist/
npm test           # 29 unit tests over the race engine
npm run icons      # redraw the PWA icons from scratch
```

Deployed as a static Vite app on Vercel with an SPA rewrite, so `/archive` and
`/snail/foo` work on a direct load.

## The design, and where each pattern came from

Studied before writing any UI: 21st.dev, refero.design, mobbin.com, awwwards.com,
the shipped sites of Linear, Vercel, Stripe Press, The Athletic and Apple
Newsroom, and the live-score pages of BBC Sport, FotMob and Sofascore. Five
patterns were taken, then reimplemented in this project's own type, colour and
rhythm. No code was copied.

| Pattern | Where it came from | How it is used here |
| --- | --- | --- |
| **Type treatment** — two cuts of one serif, not one serif scaled | The Athletic (Tiempos Headline for display, Tiempos Text for reading) and Stripe Press (Ivar Display at 56px/1.0, body at 16–18px/1.45, measure 60–65 characters). Apple Newsroom supplied the serif-display / sans-body split. | Fraunces variable for display and for static big numerals; Inter for all text and for every live number. Display runs at `clamp(2.7rem, 11.5vw, 5.9rem)` with `opsz 144`, `SOFT 0`, `WONK 0`, tracking `-0.032em`, line-height `0.95`. Body is 16–18px at 1.5–1.6, measure 56–64 characters. Fraunces is pinned to `SOFT 0, WONK 0` deliberately: the soft, wonky setting is the friendly-bakery register, not the almanac. |
| **Rule system** — hairlines as structure, not decoration | Stripe Press (1px rules at low opacity, a 40px rule before a section label, 4/8/16/24/32/48/64/96 spacing scale), Linear's 2026 refresh ("structure should be felt, not seen") and Vercel Geist's "draw each border once". | `--hairline: #D8D0C0` for every internal rule, full ink at 1px for section rules, 2px ink for page furniture, 2px vermilion only for a rarity moment. Section headers are a label sitting on a rule (`.rule-label`: label left, note right, 7px below a 1px ink rule). No boxes with four borders; every block opens at the bottom. |
| **Numeric display** — tabular figures, fixed width, no layout shift | Tissot Timing result tables (rank / bib / name / time to three decimals, gaps as signed deltas), BBC Sport and FotMob score lines, Vercel Geist's "Label 13 uses tabular numerals when conveying numbers". | Every live figure uses `font-variant-numeric: tabular-nums lining-nums` plus `font-feature-settings: "tnum" 1, "lnum" 1`. Times are always formatted to a fixed number of places (`1:27.28`, `0:32.2`), distances to one decimal (`38.6`). Rank, distance and gap columns are right-aligned or centred on fixed `ch` widths. Static record values switch to Fraunces, because they never change under the reader. |
| **Track visualisation** — horizontal lanes with a measured scale | World Athletics lane geometry (1.22m lanes, 50mm lines, 50mm finish line) as a proportion, Tissot's per-lane information order (rank, number, name, time), and FotMob's habit of encoding magnitude with position rather than labels. | Twelve 52px lanes on mobile, 64px on desktop, edge to edge. A printed ruler (0–100 cm) sits above them on the same grid as the lanes, so a mark means something. The name and gap share a column, the lane number has its own, and the distance is right-aligned. The finish is a dashed vermilion stripe at 100 cm with a lettuce above it. Position leads the row and the rows are sorted by it. |
| **Ceremony, not cards** — the race treated as an event, not a widget | BBC Sport and FotMob lower thirds (a single bar that carries the leader and the clock), Tissot Timing's photo-finish strips, and printed gate passes for the ticket. | The track band is the widest thing on the page and the only full-bleed element. A lead change is a full-width vermilion bar, rate-limited. The gate uses a rubber stamp (double rule, rotated, 120 ms settle) in the same ink-on-paper language as the rest of the page, not a spinner or a modal. The photo finish is five printed frames on a contact strip. |
| **Paper ephemera** — the interface made of printed objects | Matchday and rail tickets (perforated edge, serial, "admit one"), and the receipt-stub pattern in Apple Wallet passes. | The ticket tears up from the bottom edge, types its own name, and leaves a small rotated stub in the corner. The photo finish and the ticket both sit on paper with a dashed rule, never on a rounded card with a shadow gradient. |
| **Caption system** — wide-tracked uppercase micro-labels | BBC GEL's "Minion" small header capitals (12/16px) and "Brevier" timestamps; Linear's micro/label tier; editorial eyebrows at 0.08–0.18em tracking. | One `.kicker`: 10px, weight 600, tracking `0.14em`, uppercase, `--muted`. It attaches above a headline, to the left of a section rule, in a panel header, and in the track column header. Feed timestamps are a separate, untracked 10.5px tabular role, so labels and data never compete. |

Structural ideas reused from live-score apps: the sticky score strip (competition,
clock, leader, LIVE state — built as the header with a clock chip that follows you
across all four routes), the single-line live ticker in ink under the header, and
the reverse-chronological minute-by-minute feed with a time column, a 1px rail and
a 7px dot. As on BBC Sport, the feed gives way to results the moment the flag
falls.

## Art direction

```
paper      #F2EDE3     ink        #17140F
surface    #EDE6D8     vermilion  #C8452B
hairline   #D8D0C0     muted      #6B6357
vermilion ink #A2321D  (text-safe variant: #C8452B is 4.1:1 on paper, fine for
                        rules and fills, not for small text)
```

Fraunces and Inter are self-hosted through `@fontsource-variable` and imported from
`node_modules`, so there is no Google request at runtime and no flash of unstyled
display. A fixed SVG grain overlay at 3.8% opacity gives the paper its tooth.

The snail is drawn, not typed: an inline SVG with a foot, a neck, two eye stalks
and a shell whose spiral is computed from a parametric curve. Shell size, stalk
angle and trail opacity vary per snail id.

## The race engine

All of it is pure functions of the unix clock. Same second, same race.

**The bucket.** `bucket = floor(now / 120000)`. A heat is two minutes: 90 seconds of
racing, 26 seconds of results, and a 4-second gate. A race is on screen 75% of the
time, and the countdown on the page is the real one, down to the tenth.
`heatNumber = bucket mod 720 + 1`, so there are 720 heats a day and the page can
say "Heat 471 of 720" without a database.

**The draw.** `mulberry32(bucket * 2246822519 ^ 0x9e3779b9)` returns a small
deterministic PRNG. One draw sets a meeting-wide time shift (±4.5s, everyone a
little quicker or slower today). Twelve draws are sorted to give each snail a
rank; finishing time is

```
finish = 78.5 + 44 * (rank / 11) ^ 0.9 + jitter(±1.5) + meetingShift
```

so the field spans roughly 73–91 seconds. The fastest snail is always inside the
90-second flag — there is always a winner — and only the first two or three ranks
finish at all. **Finishing is rare on purpose**: of 12 snails, one to three reach
the lettuce, and that is what the photo finish is for.

**The pace profile.** Each snail gets its own 64-segment profile, seeded from
`bucket` and its id, so the shape of the race is not shared. Each segment has a
duration and a progress increment. Roughly one segment in nine is a pause
(increment ~0, duration 1.1–3.5 units) and one in eight is a lurch (increment
1.55–2.6). Durations are normalised to the snail's finishing time and increments to
exactly 1.0.

```
progress(t) = p[i] + (p[i+1] - p[i]) * smoothstep((t - t[i]) / (t[i+1] - t[i]))
```

Progress is a cumulative sum, so it is monotone by construction: a snail can pause,
lurch and reconsider, but never slide backwards. `smoothstep` is where the easing
comes from. Splits are found by inverting the profile with 26 bisections.

**What the page reads from it.** One function builds one snapshot per frame: order,
ranks, leader, gaps. The headline, the sticky ticker, the track, the results table
and the trackside camera all read that same object, so the words cannot disagree
with the numbers. The list is sorted by distance and tied by lane, which never
flickers; once the flag falls it is sorted by the clock instead, because twelve
snails at the leaf cannot be ranked by distance. Gaps are clamped to 0.1 cm and a
snail at the leaf reads "at the leaf", never "−0.0 cm". Distance is
`progress * 100` cm, capped at 99.9 for anyone who has not arrived. The
commentary is generated once per heat: lead changes sampled four times a second
with a 2.5s cooldown, halfway splits, the pauses of anyone in the top six, finishes
and personal bests. The crowd is `peak * (0.42 + 0.58 * (1 - (1 - u) ^ 2.4))` plus
a small sine, so it fills and settles without contradicting itself.

**The archive** is the same draw over past buckets. Mean finishing times only are
computed for the table and the record book (480 heats costs a few hundred
microseconds), so a page of results does not need to build 5,760 pace profiles.
Because each row depends only on its own bucket, refreshing never changes history.

**Rarity.** When the first snail reaches the leaf, the page opens the photo finish:
five frames from the closing seconds printed as a contact strip, the winning time
in tabular numerals, the name, and a haptic tick on phones that have one. It shows
once per heat and is dismissible with Escape or a click. A visitor who arrives
while the results are up still gets it, once. The engine guarantees a winner every
heat, and a finisher in nearly every heat, but never for the whole field — which is
the joke and the point.

**Lead changes** are read from the same snapshot. The first change after four
seconds flashes a full-width vermilion bar for 320 ms, and the bar is rate-limited
to one every eight seconds, so it means something when it lands.

## Interaction

**The track is the page.** It runs edge to edge under a faint garden wall, with a
printed ruler above the lanes, a dashed finish stripe, a lettuce at 100 cm and a
vermilion trail behind every snail. At 390 px the snails are 59 × 34 px and lean
into their crawl; the lean is computed from a one-second sample of the pace
profile, so it eases rather than jitters.

**Two cameras.** BROADCAST shows all twelve lanes. TRACKSIDE shows one runner at
the size of a portrait, its name in the largest serif on the page, the 10, 25, 50,
75 and 100 cm marks ticking past with their split times, its gap to the leader, and
a strip of the other eleven. Arrow keys and a horizontal swipe move between
runners. The choice is remembered in `localStorage`.

**The gate.** For the last four seconds of the cycle the track is covered with
paper and a printed count: three, two, one. At the gun a GO mark appears, then a
double-ruled rubber stamp reading OFF lands with a 120 ms scale settle.

**Your ticket.** Tap a lane and a paper stub tears up from the bottom edge with a
320 ms ease-out and a short filtered-noise tear. The snail's name types itself out,
the heat and lane are printed, and the serial reads `SL-0412-07` — the heat, then
the lane. The sheet folds away to a small stub in the corner; the record panel
reads from it. Picks live in `localStorage` under `slow-league.picks.v1`, and the
record resolves wins by re-deriving each past heat from its bucket, so it cannot
drift. Nothing leaves the device.

**Share.** The result draws a 1200 × 630 PNG on a canvas — paper, ink, the snail,
the time, the heat number, the serial — and hands it to the Web Share API where the
browser has one, or downloads it where it does not.

**Sound, off by default.** A speaker in the masthead. WebAudio only, no files: a
triangle tick at each snail's halfway split, a low stamp thud at GO, and a filtered
brown-noise crowd that rises over the last three seconds. Nothing is created until
the visitor asks for it, and the choice is remembered.

"Go to the gate" arms a standby panel with the next field and a live countdown,
scrolls the track into view, and lets the clock turn the page: the new heat
replaces the old one in place, with no reload and no navigation.

## Motion and accessibility

Motion is 200–400ms, ease-out, no bounce. The track is moved from a single
`requestAnimationFrame` loop that writes CSS custom properties and text nodes
directly, so 60fps does not re-render React. React renders once per heat.

`prefers-reduced-motion: reduce` stops every transition and animation, drops the
LIVE dot to a static mark, and cuts the ticker to four updates a second so
positions snap rather than glide.

Landmarks are real (`header`, `nav`, `main`, `footer`, `section` with labels).
Lanes are buttons with `aria-pressed` and a lane-accurate label. An
`aria-live="polite"` region announces leader changes (throttled to one every four
seconds) and the result; the commentary list is `aria-live="polite"`. The ticket
and the photo finish are `role="dialog"` with `aria-modal`, a labelled heading,
Escape to close and focus moved into the sheet. The rails, stamps, bars and tears
are decoration and are `aria-hidden`. Focus
rings are 2px ink with a 2px offset everywhere. Body text is `#17140F` on paper
(16.8:1), secondary text `#6B6357` (4.9:1) and small vermilion text uses the
darker `#A2321D` (5.8:1).

## Performance

Production build: **67.3 kB of JavaScript gzipped** (React 18 + the app, no
animation library, no router library, no canvas dependency), 9.2 kB of CSS
gzipped. Fonts load from the same origin and are cached by the service worker.

## PWA

`public/manifest.webmanifest` with generated 192/512/maskable icons, theme colour
`#F2EDE3`, standalone display. `public/sw.js` precaches the shell, serves
navigations network-first with a cached `index.html` fallback, and serves hashed
assets cache-first, so the site works offline after the first load.

## Layout

```
src/
  App.tsx  router.tsx  hooks.tsx
  engine/   race.ts  clock.ts  archive.ts  race.test.ts
  data/     snails.ts
  components/  Track.tsx  Trackside.tsx  StartGate.tsx  LeadFlash.tsx
            PhotoFinish.tsx  Ticket.tsx  Feed.tsx  SnailMark.tsx  Header.tsx
  pages/    Live.tsx  Archive.tsx  SnailPage.tsx  About.tsx
  lib/      liveStore.ts  storage.ts  prefs.ts  sound.ts  shareCard.ts
  styles.css
scripts/    make-icons.mjs
public/     manifest.webmanifest  sw.js  favicon.svg  icons/
```

## Tests

`npm test` runs 29 Vitest cases over the engine: determinism for a seed, profile
monotonicity and non-linearity, split inversion, twelve distinct lanes, a winner
that is always the fastest and always inside the flag, finishers in time order,
commentary in time order, standings that only move forward, the rarity ratio, heat
numbering, stable archive rows, a stable record book, recent form, the 75% live
share, the four-second countdown and its boundaries, the two-minute gate, twelve
unique ranks with ties broken by lane, the 0.1 cm gap floor, the 99.9 cm ceiling
for a snail that has not arrived, and a finishing order ranked by the clock rather
than by distance at the flag.

## Deployed

Live at **https://the-slow-league.vercel.app** — Vercel, static, no server code.
`/`, `/archive`, `/snail/:id` and `/about` all load directly; the rewrite in
`vercel.json` sends unknown paths to `index.html`.

The repository is the app. `npm ci` installs from `package-lock.json` and
`npm run build` runs the icon script, `tsc -b` and Vite into `dist`. Nothing is
assembled from a payload and no patch script runs in the build.

Automatic deployments on push are switched off in this Vercel project
(`gitProviderOptions.createDeployments = disabled`), so a deploy is started with
a Vercel deployment pinned to the commit; the build is the normal one above.

## Screenshots

All of these were taken from the production URL.

- `docs/live-mobile.png` — live view at 390×844
- `docs/live-desktop.png` — live view at 1440×900
- `docs/archive.png` — archive and record book at 1440
- `docs/ticket.png` — the ticket sheet tearing out, 390×844
- `docs/gate-off.png` — the OFF stamp at the gate, 1440×900
- `docs/lead-change.png` — the lead-change bar, 1440×900
- `docs/photo-finish.png` — the photo finish, 1440×900

## Known rough edges

- The crowd is fictional and takes no input from the visitor beyond existing.
- Snail career tables are written by hand; only heat results are derived.
- The record book covers a 24-hour window, not all time, to keep the page cheap.
- `prefers-reduced-motion` snaps the track at 4Hz rather than 60Hz.
