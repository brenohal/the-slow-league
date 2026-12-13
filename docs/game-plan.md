# The Slow League — the plan to a million

Written 13 December 2026, from the live app and the code in this repository.

The material named in the brief — `characters/bible.md`, `art/`, `copy-pack.md`,
`design-references.md`, `qa-checklist.md`, `paper/` — was written in cloud chats
that had no repository attached, and was never saved. Nothing in this plan comes
from it. Everything below is drawn from the app, the engine and the pages.

---

## 1. What exists

Four routes: `/`, `/archive`, `/snail/:id`, `/about`. No accounts, no server, no
database, no email, no tracking. The whole league is a pure function of the unix
clock: `bucket = floor(now / 120000)`, 90 s of racing, 26 s of results, 4 s of
gate, 720 heats a day, `heatNumber = bucket mod 720 + 1`.

What a visitor can do: watch, tap a snail to back it, print a ticket, read the
commentary, share a result card. The pick is stored in `localStorage`, one per
heat, last 24 kept. It changes no outcome and is lost with the cache.

The design is the asset. Paper, ink, vermilion, Fraunces, hairline rules, the
twelve named snails, the 3D wall. That is not a toy aesthetic; it is a brand
that can carry a price.

## 2. Where it stalls

1. **Nothing accumulates.** There is no object to own, so tomorrow is identical
   to today. Nothing in `prefs.ts` or `storage.ts` is a reason to return.
2. **Backing is a dead end.** The ticket says the snail will not remember. The
   site does not either.
3. **The share cannot spread.** `shareCard.ts` draws a card with no URL.
   `index.html` has no `og:image` and no `og:url`. A shared link is a bare line
   of text.
4. **No heat has an address.** Archive rows are not links. A result cannot be
   revisited, quoted, or sent to a friend.
5. **A quarter of the product is dead air.** 26 s of results and a 4 s gate in
   every 120 s. Arrive mid-heat and you miss the start.
6. **The day boundary is UTC.** Heat 1 of 720 starts at 19:00 in New York. The
   league's "day" ends in the middle of a US evening.
7. **The record book is 24 hours** and calls itself a course record. Margery
   Pell held both records in the same window. "Est. 1907" and no history.
8. **The copy oversells the rarity.** 2,166 of 8,640 entries reached the leaf in
   720 heats. One in four is not rare.

## 3. The turn

A ninety-second race cannot be a game. A stable can.

The clock stays the referee. Players supply decisions, never physics. That is
the whole architecture: the race remains a pure function, so it needs no game
server, cannot be faked, and costs nothing per heat. The only new state is a
small ledger of who owns what and what they chose.

**The line that sells it:** the wall never sleeps. Your snail runs every heat,
watched or not. You come back to read what happened.

## 4. The loop

- **Adopt** in twenty seconds, free, no card. Name it, choose a shell. It joins
  a division of twelve.
- **It runs every heat.** Your division's race is `mulberry32(bucket, divisionId)`.
  The house heat of the twelve legends stays exactly as it is — one race,
  identical for everyone. An optional `field` parameter on `drawPace` and
  `buildHeat`, defaulted to `SNAILS`, is the only engine change.
- **Six decisions a day**, identical for every player: rest, train, feed, send
  out. Each is a bounded, published nudge to the next profile. No purchase ever
  buys a decision.
- **Every morning, a report.** "Your snail ran 17 times. It won twice. It
  stopped to think about the lettuce in heat 604."
- **Every Monday, the division result.** Top three up, bottom three down.

Why a second heat: it is two minutes away and your snail is in it. Why tomorrow:
the report, the table, the rival.

## 5. Status, season, social

Divisions of twelve, named like the houses ("Division 4 · The Cold Frame").
Eight-week seasons. Promotion and relegation. A plate on the wall for a
champion. No global leaderboard of raw wins: the same five names would own it
forever.

Social is small and cheap: a permalink for every heat with a replay and a
preview card; one rival a week inside your division; an invite that pays both
sides in cosmetics. No chat, no direct messages, no moderation bill.

## 6. Money

| Product | Price | To whom | Why it is fair |
| --- | --- | --- | --- |
| **The Club** | $45/yr | players who stay | the archive beyond 24 hours, a nameplate in the almanac, the printed book. No extra decisions. No edge. |
| **Cosmetics** | $2–6 | everyone | shell glazes, silks, ticket stock. Visible on the stage and in the share card. |
| **The Almanac** | $38/yr | the committed | a printed book of 720 heats with your stable's page. |
| **Private leagues** | $490/season | offices, clubs, families | twelve seats, your own wall name, your own record book. |

Never: wagering, tokens, advertisements, energy timers, loot boxes, or a paywall
on the race.

## 7. The arithmetic

`Revenue = paying players × price + league seats × price`

To reach **$1,000,000 a year**:

- 8,000 Club × $45 = **$360,000** — needs about 200,000 monthly players at 4%
  conversion, or 80,000 at 10%.
- 12,000 cosmetic buyers × $12 = **$144,000**
- 3,000 almanacs × $38 = **$114,000**
- 780 private leagues × $490 = **$382,000** — fifteen a week.

Consumer subscriptions alone need an audience this product does not have yet.
Private leagues need 780 customers. That is the faster path, and it is a sales
problem, not a game problem.

The build-up, honestly: year 1 about $56k, year 2 about $296k, year 3 about
$832k, a million in year 4.

What must be true: **D30 retention at or above 8%**, **share k-factor at or
above 0.3**, **4% of monthly players pay**. Gross margin is above 90%: the race
is computed in the browser, so a thousand extra heats cost nothing.

## 8. What we will not build

Real-money wagering. Tokens, NFTs or crypto. Advertisements. A native app: the
PWA installs and works offline. Chat and direct messages. Real-time
multiplayer rooms: the shared clock already does it, for free, better. Breeding
and genetics: deep, unreadable, and it buries the ninety seconds. A second
course or distance: the hundred-centimetre wall is the identity. A global
leaderboard. A subscription that gates the race. More snails before a player
owns one. More 3D polish: the stage is already the best thing here; what
surrounds it is the problem.

## 9. The order

1. **`/heat/:n` — permalink, replay, share, preview card.** The only growth
   device available today, and it costs two days because the engine already
   rebuilds any heat. It makes every result permanent and gives the archive a
   purpose. *Built in this pass.*
2. **The daily report**, local-first from existing picks. Three days. The reason
   to return.
3. **Adoption**: account plus one owned snail, in a division seeded by the
   clock. One week. This is the product.
4. **The decision layer**: six cards a day, published rules. Four days.
5. **Divisions, promotion, relegation, an eight-week season.** One week.
6. **Rival of the week and a Monday digest.** Two days.
7. **Shop, Club, almanac, private leagues.** Last, never first.

## 10. Traps

Building the shop first monetises a loop that does not exist. A native app costs
30% and a release cycle for nothing. A "hurry" button breaks the premise and the
honesty. More than twelve house snails turns a cast into noise. Rewriting the
engine would destroy the one thing that is already finished.

## 11. What needs money or a partner

- A real domain. `the-slow-league.vercel.app` cannot carry a paid product.
- Stripe, an email provider, Postgres and auth. Cheap and standard.
- A print-on-demand partner for the almanac.
- The owner's taste on three names: the Club, the season, the almanac.

## 12. What we leave alone

The race engine, the twelve snails, the hundred-centimetre course, the clock,
the heat arithmetic, the 3D stage, the palette and the type, and the
`slow-league.view.v2` rule. Two comments in `prefs.ts` and `stage/logic.ts`
still claim a failed stage is remembered; the code is right and the comments
are wrong. Fix the comments when those files are next opened.
