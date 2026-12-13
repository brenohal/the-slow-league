/**
 * The day's report.
 *
 * A day is the UTC day the clock is in, and its heats are the buckets of that
 * day whose flag has already fallen. Every number here comes from `drawPace`,
 * the same draw the archive and the record book use, so a heat appears in the
 * report exactly as it appears on its own page.
 */

import {
  HEATS_PER_DAY,
  RACE_MS,
  bucketAt,
  drawPace,
  heatNumber,
  heatStart,
} from './race'

export interface DayHeat {
  bucket: number
  number: number
  startsAt: number
  winnerId: string
  winnerName: string
  winnerHouse: string
  winningTime: number
  /** Snails that reached the leaf before the flag. */
  finishers: number
  /** Seconds between first and second, or null when only one snail finished. */
  margin: number | null
}

export interface DayReport {
  /** Midnight UTC, in milliseconds. */
  dayStart: number
  /** Heats of this day whose flag has fallen. */
  heatsRun: number
  heatsLeft: number
  /** Snails that reached the leaf today, across every heat so far. */
  finishers: number
  fastest: DayHeat | null
  closest: DayHeat | null
}

/** Midnight UTC of the day a moment belongs to. */
export function dayStartOf(now: number): number {
  const at = new Date(now)
  return Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate())
}

/** One completed heat of the day, from the pace draw alone. */
export function dayHeat(bucket: number): DayHeat {
  const pace = drawPace(bucket)
  const winner = pace.reduce((a, b) => (b.finishTime < a.finishTime ? b : a))
  const times = pace.map((entry) => entry.finishTime).sort((a, b) => a - b)
  const finishers = times.filter((t) => t <= RACE_MS / 1000).length
  return {
    bucket,
    number: heatNumber(bucket),
    startsAt: heatStart(bucket),
    winnerId: winner.snail.id,
    winnerName: winner.snail.name,
    winnerHouse: winner.snail.house,
    winningTime: winner.finishTime,
    finishers,
    margin: finishers >= 2 ? times[1] - times[0] : null,
  }
}

/**
 * The day so far. A heat counts once its flag has fallen, so the report never
 * claims a result that is still being run.
 */
export function dayReport(now: number): DayReport {
  const dayStart = dayStartOf(now)
  const first = dayStart / 120_000
  const last = Math.min(bucketAt(now - RACE_MS), first + HEATS_PER_DAY - 1)

  let fastest: DayHeat | null = null
  let closest: DayHeat | null = null
  let finishers = 0

  for (let bucket = first; bucket <= last; bucket++) {
    const heat = dayHeat(bucket)
    finishers += heat.finishers
    if (!fastest || heat.winningTime < fastest.winningTime) fastest = heat
    if (heat.margin != null && (!closest || heat.margin < closest.margin!)) closest = heat
  }

  const heatsRun = Math.max(0, last - first + 1)
  return { dayStart, heatsRun, heatsLeft: HEATS_PER_DAY - heatsRun, finishers, fastest, closest }
}
