/**
 * Addresses for heats.
 *
 * A heat is numbered 1..720 within the UTC day, so the number alone repeats
 * every day. A permanent address carries the day too:
 *
 *   /heat/633?d=2026-12-13
 *
 * A bare number resolves to the most recent running of that heat, which is what
 * an archive row wants on the day it is printed.
 */

import { CYCLE_MS, HEATS_PER_DAY, RACE_MS, bucketAt, heatNumber } from '../engine/race'
import type { Tick } from '../engine/clock'

export const HEAT_DATE = /^\d{4}-\d{2}-\d{2}$/
export const RACE_SECONDS = RACE_MS / 1000

export interface HeatAddress {
  number: number
  startsAt: number
}

/** The UTC day a bucket belongs to, as yyyy-mm-dd. */
export function utcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

/** The permanent address of a heat. */
export function heatPath(heat: HeatAddress): string {
  return `/heat/${heat.number}?d=${utcDay(heat.startsAt)}`
}

/**
 * The bucket named by a heat number and an optional date, or null when the heat
 * is not on the card: a number out of range, a date that does not exist, or a
 * heat that has not been run yet.
 */
export function resolveHeatBucket(raw: string, date: string | null, now: number): number | null {
  if (!/^\d{1,3}$/.test(raw)) return null
  const number = Number(raw)
  if (number < 1 || number > HEATS_PER_DAY) return null

  const nowBucket = bucketAt(now)

  if (date != null) {
    if (!HEAT_DATE.test(date)) return null
    const [year, month, day] = date.split('-').map(Number)
    const start = Date.UTC(year, month - 1, day)
    if (!Number.isFinite(start)) return null
    // A date that rolls over (31 February) is not a date on the card.
    if (new Date(start).toISOString().slice(0, 10) !== date) return null
    const bucket = start / CYCLE_MS + number - 1
    if (!Number.isInteger(bucket)) return null
    return bucket <= nowBucket ? bucket : null
  }

  const dayStart = nowBucket - (heatNumber(nowBucket) - 1)
  const bucket = dayStart + number - 1
  return bucket > nowBucket ? bucket - HEATS_PER_DAY : bucket
}

/**
 * A heat at any second, as the clock would have shown it. The race engine is
 * untouched: this is only a tick aimed at a past bucket.
 */
export function replayTick(heat: { bucket: number; startsAt: number }, seconds: number): Tick {
  const at = Math.max(0, Math.min(RACE_SECONDS, seconds))
  return {
    now: heat.startsAt + at * 1000,
    bucket: heat.bucket,
    elapsed: at * 1000,
    phase: at >= RACE_SECONDS ? 'result' : 'live',
    nextIn: 0,
  }
}
