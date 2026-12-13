import { describe, expect, it } from 'vitest'
import { RACE_MS, bucketAt, drawPace } from '../engine/race'
import {
  adopt,
  cardFor,
  dayKey,
  makeCard,
  midnightUtc,
  nextGate,
  nextMidnight,
  record,
  settle,
  streak,
  type Stable,
} from './stable'

const NOON = Date.UTC(2026, 11, 13, 12, 0)
const DAY = 86_400_000
const EMPTY: Stable = { snailId: null, cards: [] }

/** A stable with one card made at noon on each of the days given. */
function withCards(days: number[]): Stable {
  return days.reduce<Stable>(
    (stable, back) => makeCard(stable, NOON - back * DAY, 'nora-petty'),
    EMPTY,
  )
}

describe('the stable', () => {
  it('keeps one snail', () => {
    expect(adopt(EMPTY, 'margery-pell').snailId).toBe('margery-pell')
  })

  it('names the next heat of the day on the card, and makes one a day', () => {
    const gate = nextGate(NOON)
    const stable = makeCard(EMPTY, NOON, 'nora-petty')
    const card = cardFor(stable, NOON)!
    expect(card.bucket).toBe(bucketAt(NOON) + 1)
    expect(card.number).toBe(gate.number)
    expect(card.startsAt).toBe(gate.startsAt)
    expect(card.day).toBe(dayKey(NOON))
    // A second tear the same day changes nothing.
    expect(makeCard(stable, NOON + 60_000, 'pemberton').cards).toHaveLength(1)
  })

  it('settles only after the flag, and won means the card named the winner', () => {
    const card = cardFor(makeCard(EMPTY, NOON, 'nora-petty'), NOON)!
    expect(settle(card, card.startsAt + RACE_MS - 1)).toBeNull()
    const winner = drawPace(card.bucket).reduce((a, b) =>
      b.finishTime < a.finishTime ? b : a,
    )
    const after = card.startsAt + RACE_MS + 1
    expect(settle({ ...card, snailId: winner.snail.id }, after)?.result).toBe('won')
    expect(settle(card, after)?.result).toBe(
      winner.snail.id === 'nora-petty' ? 'won' : 'lost',
    )
  })

  it('counts days in a row, breaks on a missed day, and keeps an unbroken run', () => {
    expect(streak([], NOON)).toBe(0)
    expect(streak(withCards([0]).cards, NOON)).toBe(1)
    expect(streak(withCards([0, 1, 2]).cards, NOON)).toBe(3)
    // Yesterday and the day before, but nothing yet today: the run stands.
    expect(streak(withCards([1, 2]).cards, NOON)).toBe(2)
    // A missed yesterday breaks the run; today starts a new one.
    expect(streak(withCards([0, 2, 3]).cards, NOON)).toBe(1)
    expect(streak(withCards([2, 3]).cards, NOON)).toBe(0)
  })

  it('records the run, the wins and the last five results', () => {
    const stable = withCards([0, 1, 2])
    const tally = record(stable.cards, NOON)
    expect(tally.made).toBe(3)
    expect(tally.wins).toBeGreaterThanOrEqual(0)
    expect(tally.wins).toBeLessThanOrEqual(3)
    // Today's card names a heat that has not run yet, so it has no result.
    expect(tally.lastFive).toHaveLength(2)
  })

  it('opens the next card at midnight UTC', () => {
    expect(midnightUtc(NOON)).toBe(Date.UTC(2026, 11, 13))
    expect(nextMidnight(NOON)).toBe(Date.UTC(2026, 11, 14))
  })
})
