/**
 * The stable. What belongs to this visitor: one snail, one card a day, and the
 * run of days they have come back for it.
 *
 * All of it is local. One key in localStorage, no account, no email, no server.
 * Nothing is sent anywhere, and clearing the cache takes the lot. The shape is
 * deliberately small and the store is behind four functions, so a real account
 * can replace the store later without a line of layout changing.
 */

import { useSyncExternalStore } from 'react'
import { RACE_MS, bucketAt, drawPace, heatNumber, heatStart } from '../engine/race'

export const STABLE_KEY = 'slow-league.stable.v1'
const MAX_CARDS = 40
const DAY_MS = 86_400_000

export interface DailyCard {
  /** The UTC day the card was made, as yyyy-mm-dd. */
  day: string
  bucket: number
  number: number
  startsAt: number
  snailId: string
}

export interface Stable {
  snailId: string | null
  cards: DailyCard[]
}

export type CardResult = 'won' | 'lost'

export interface Settled {
  result: CardResult
  winnerId: string
  winningTime: number
}

const EMPTY: Stable = { snailId: null, cards: [] }

/** The UTC day a moment belongs to, as yyyy-mm-dd. */
export function dayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

/** Midnight UTC of the day a moment belongs to. */
export function midnightUtc(ms: number): number {
  const at = new Date(ms)
  return Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate())
}

/** The midnight that ends the day a moment is in: when the next card opens. */
export function nextMidnight(ms: number): number {
  return midnightUtc(ms) + DAY_MS
}

/** The next heat to gate. This is the heat a card names. */
export function nextGate(now: number): { bucket: number; number: number; startsAt: number } {
  const bucket = bucketAt(now) + 1
  return { bucket, number: heatNumber(bucket), startsAt: heatStart(bucket) }
}

export function cardFor(stable: Stable, now: number): DailyCard | null {
  const day = dayKey(now)
  return stable.cards.find((card) => card.day === day) ?? null
}

/** One card a day. A second tear hands back the card already made. */
export function makeCard(stable: Stable, now: number, snailId: string): Stable {
  if (cardFor(stable, now)) return stable
  const gate = nextGate(now)
  const card: DailyCard = {
    day: dayKey(now),
    bucket: gate.bucket,
    number: gate.number,
    startsAt: gate.startsAt,
    snailId,
  }
  return { ...stable, cards: [...stable.cards, card].slice(-MAX_CARDS) }
}

export function adopt(stable: Stable, snailId: string): Stable {
  return { ...stable, snailId }
}

/** The card's result, or null while its heat is still running. */
export function settle(card: DailyCard, now: number): Settled | null {
  if (now < card.startsAt + RACE_MS) return null
  const pace = drawPace(card.bucket)
  const winner = pace.reduce((a, b) => (b.finishTime < a.finishTime ? b : a))
  return {
    result: winner.snail.id === card.snailId ? 'won' : 'lost',
    winnerId: winner.snail.id,
    winningTime: winner.finishTime,
  }
}

/**
 * Days in a row with a card on them. A day without one breaks the run, and the
 * run starts again at one. A visitor who has not torn today's card yet still
 * sees the run they are on: it is theirs until midnight.
 */
export function streak(cards: DailyCard[], now: number): number {
  const days = new Set(cards.map((card) => card.day))
  let day = midnightUtc(now)
  if (!days.has(dayKey(day))) day -= DAY_MS
  let run = 0
  while (days.has(dayKey(day))) {
    run += 1
    day -= DAY_MS
  }
  return run
}

export function record(
  cards: DailyCard[],
  now: number,
): { made: number; wins: number; lastFive: CardResult[] } {
  const settled = cards
    .map((card) => settle(card, now))
    .filter((result): result is Settled => result != null)
  const lastFive = cards
    .slice()
    .sort((a, b) => b.bucket - a.bucket)
    .slice(0, 5)
    .map((card) => settle(card, now))
    .filter((result): result is Settled => result != null)
    .map((result) => result.result)
  return {
    made: cards.length,
    wins: settled.filter((result) => result.result === 'won').length,
    lastFive,
  }
}

function isCard(value: unknown): value is DailyCard {
  if (!value || typeof value !== 'object') return false
  const card = value as DailyCard
  return (
    typeof card.day === 'string' &&
    typeof card.bucket === 'number' &&
    typeof card.number === 'number' &&
    typeof card.startsAt === 'number' &&
    typeof card.snailId === 'string'
  )
}

export function readStable(): Stable {
  try {
    const raw = localStorage.getItem(STABLE_KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as Partial<Stable>
    const cards = Array.isArray(parsed.cards) ? parsed.cards.filter(isCard) : []
    return {
      snailId: typeof parsed.snailId === 'string' ? parsed.snailId : null,
      cards: cards.slice(-MAX_CARDS),
    }
  } catch {
    return EMPTY
  }
}

let cache: Stable | null = null
const listeners = new Set<() => void>()

export function getStable(): Stable {
  if (!cache) cache = readStable()
  return cache
}

export function setStable(next: Stable): Stable {
  cache = next
  try {
    localStorage.setItem(STABLE_KEY, JSON.stringify(next))
  } catch {
    /* private mode, full disk: the stable still lives in this tab */
  }
  for (const listener of listeners) listener()
  return next
}

export function subscribeStable(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The stable, fresh on every write. */
export function useStable(): Stable {
  return useSyncExternalStore(subscribeStable, getStable, getStable)
}
