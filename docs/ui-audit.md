# The Slow League — UI audit

Measured on the live alias `https://the-slow-league.vercel.app`, 12 December 2026,
Chromium, viewports 390 × 844 and 1440 × 900. Heights are
`document.documentElement.scrollHeight`. Contrast is the WCAG 2.1 ratio.

The design is good: the paper, the ink, the red, the serif headline, the printed
rules. The problem is the arrangement. The page is built as a stack of
full-width bands, so every screen holds one idea, and the product — the race —
starts 436 px down the phone.

---

## Home, 390 × 844

| Measure | Now | Note |
| --- | --- | --- |
| Page height | **3,202 px** | 3.8 phone screens (the owner measured 3,673 px; the standing-by panel adds height) |
| Masthead | 78 px | brand row 44 + tab row 34 |
| Ticker | 34 px | full-bleed black band |
| Chrome before content | **112 px** | 13% of the screen |
| Hero | **211 px** | 43 px headline + a four-line deck |
| First lane starts at | **436 px** | half the screen before the first snail |
| Lane row | 52 px | 12 rows = 624 px |
| Lanes on one screen | **8 of 12** | the field cannot be read at a glance |
| Four-stat band | 122 px | race clock, to the leaf, next heat, crowd |
| Lower column | ~1,400 px | feed, ticket, crowd, next heat, field list — stacked |

Problems and fixes:

1. **The race is below the fold.** Hero 211 px, first lane at 436 px.
   *Fix:* compact hero (kicker, one-line headline, one short standfirst at
   desktop only) and a 42 px lane. The field starts at 223 px and all twelve
   rows fit above 844 px.
2. **Chrome is too tall.** 112 px of masthead and ticker on every screen.
   *Fix:* 40 px brand row, 27 px tab row, 26 px ticker = 94 px.
3. **The four-stat band repeats the header clock and the track caption.**
   122 px of numbers that are already on screen.
   *Fix:* delete the band; the clock stays in the masthead, next heat and the
   record move to the side rail (desktop) / the notebook strip (phone).
4. **The intro paragraph is 4 lines / 74 px of copy that repeats the ticker.**
   *Fix:* one short standfirst at desktop ("Twelve snails. One hundred
   centimetres. Ninety seconds."), nothing on the phone.
5. **Rows are 52 px** and the snail art is 59 px wide, so the name column is
   tight and the field spills.
   *Fix:* 41 px rows (+1 px rule = 42), 38 px snail, distance at 11 px.

## Home, 1440 × 900

| Measure | Now | Note |
| --- | --- | --- |
| Page height | **2,329 px** | |
| Chrome | 103 px | header 65 + ticker 38 |
| Hero | 183 px | 66 px headline + 2-line deck |
| First lane at | 392 px | |
| Lane row | 64 px | 12 rows = 768 px |
| Track width | 882 px | inside a 1,360 px page: the right third is empty until the lower grid |
| Field list in the side rail | duplicates the track | |

Problems and fixes:

1. **One centred column.** The track is 882 px in a 1,360 px page and the
   lower grid starts 1,000 px down. The width is not used.
   *Fix:* a two-column live page — track at 948 px, a 300 px rail from the
   first row with the leader, the ticket record and the next heat.
2. **12 rows at 64 px do not fit** under a 900 px screen with the hero.
   *Fix:* 43 px rows; the whole field ends at 798 px.

## Archive, 390 × 844

| Measure | Now | Note |
| --- | --- | --- |
| Page height | **2,210 px** | 2.6 screens |
| Page head | 290 px | 71 px title, 6-line lede, 5 gaps |
| Record cards | 4 stacked, **160 px each = 640 px** | one stat per screen |
| Heat table | 18 rows × 41 px = 738 px | starts at ~1,000 px |

Problems and fixes:

1. **One record per band, with a full-width rule between each.** 640 px for
   four numbers.
   *Fix:* a 2 × 2 grid on the phone, 4 across on desktop; value 24 px, note
   clamped to two lines. Four records in ~208 px.
2. **The lede is a 6-line paragraph.** *Fix:* one sentence, 13 px.
3. **18 rows at 41 px** — fine, but they never share a screen with the records.
   *Fix:* 30 px rows, so the table starts at ~600 px.

## Archive, 1440 × 900

Page height **1,930 px**; head 141 px title alone; records 4 across but 4 full
lines of air each. Same fixes as phone, with a 4-column grid and 36 px rows.

## About, 390 × 844

| Measure | Now | Note |
| --- | --- | --- |
| Page height | **2,646 px** | 3.1 screens |
| Page head | 290 px | |
| Rules | 4 rows of ~100 px = 400 px | each rule is a tall block |
| Clock | 3 paragraphs, ~340 px | |
| Field | 12 single-column rows at 60 px = 720 px | starts at ~1,900 px |

Problems and fixes:

1. **Rules are tall blocks.** *Fix:* compact numbered rows, 12.5 px text, 8 px
   padding; 208 px for all four, 2 × 2 on desktop.
2. **The field is a single column.** *Fix:* 2 columns on the phone, 3 on
   desktop, 30 px marks.
3. **The page head takes a third of the screen.** *Fix:* smaller title, one
   short line.

## Contrast

| Pair | Ratio | Verdict |
| --- | --- | --- |
| `#C8452B` red on paper `#F2EDE3` | **4.15:1** | fails 4.5 for small text (`.tag`, `.lanechip`, red rules) |
| `#C8452B` red on surface `#EDE6D8` | **3.89:1** | fails |
| paper text on `#C8452B` (lead-change bar, 20 px) | **4.15:1** | fails normal text |
| `#A2321D` red on paper (headline stop, leaf marks) | 5.98:1 | passes |
| `#6B6357` muted on ink `#17140F` | **3.10:1** | fails; the muted token is not used on ink today, but the faint ticker meta (`paper` at 50%) is only 4.97:1 |
| `#6B6357` muted on paper | 5.07:1 | passes, no margin |
| `#6B6357` muted on surface | 4.77:1 | passes by 0.27 |

Fixes:

- `--vermilion: #B03A22` — 5.18:1 on paper, 5.18:1 for paper text on it.
- `--muted: #5C5447` — 6.40:1 on paper, 6.01:1 on surface.
- New on-ink tokens: `--on-ink: #EEE8DD` (13:1) and `--on-ink-dim: #C3BBAE`
  (9.4:1) for the ticker and the dimmed live pill.
- The red used for small text stays `--vermilion-ink` at 5.98:1.

## What is fine

- The identity: paper, ink, vermilion, Fraunces display, Inter text.
- The 12 names, the snail art, the track geometry, the finish line and leaf.
- The clock-driven race, the routes, the PWA, the sound toggle, the share card,
  the trackside camera, the photo finish, the ticket.
- The masthead line (brand, clock, sound) and the ticker idea.
- Tap targets: lanes are 41 px tall and full width; the camera toggle was 26 px
  tall and is now 30 px on a phone, 32 px on a desk screen.

## After the overhaul, measured the same way

Measured on `https://the-slow-league.vercel.app` after the deploy, Chromium, at
about halfway through a heat (the leader near 45 cm), with the mobile
scrollbar not counted.

| Page | 390 before | 390 after | 1440 before | 1440 after |
| --- | --- | --- | --- | --- |
| Home, live heat | 3,202 | **1,672** | 2,329 | **1,377** |
| Home, with results | — | 2,985 | — | — |
| Archive | 2,210 | **1,658** | 1,930 | **1,445** |
| About | 2,646 | **1,790** | 1,986 | **974** |
| Snail page | — | 1,879 | — | — |

The feed starts at 1,057 px on the phone and 827 px on the desk screen and
grows one 21 px line per split as the heat runs, so a whole heat reads
1,363–2,082 px at 390 and 1,130–2,034 px at 1440. Everything above the feed
is fixed: nothing in it moves except the numbers.

Home, 390 × 844:

- Chrome 94 px (masthead 68 + ticker 26), down from 112.
- Hero 68 px, down from 211.
- First lane at **223 px** (was 436).
- All twelve lanes end at **715 px**, inside the first screen (was 8 of 12).
- Lane row 41 px (was 52).

Home, 1440 × 900:

- First lane at **282 px**, last lane ends at **798 px**: the whole field fits.
- Track **948 px** wide with a **300 px** rail at x = 1,064.
- Lane row 43 px (was 64).

Contrast, sampled from computed styles at both widths: 13 selectors on home,
7 on archive, 3 on about. **No failures.** The smallest ratios are the muted
notes at 6.0:1 on the tinted surface.

Tests: 34 pass (29 engine, 5 ticker). Build: 67.32 kB gzip JS, 8.99 kB gzip CSS.

## The system after the overhaul

- One spacing scale: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 (`--s1`…`--s8`).
- One rule weight set: hairline `--hair`, ink `--strong`, 2 px `--heavy`.
- One button (`--btn`), one text button, one segmented treatment shared by the
  tabs and the camera toggle.
- Motion: every animation and transition is off under
  `prefers-reduced-motion: reduce`; no animated property changes the height of
  a block, so a leader change never moves the page.
