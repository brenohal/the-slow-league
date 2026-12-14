/**
 * The day sheet. One pass over the day's completed heats, grouped into the
 * twenty-four hours of the UTC day, so the report can be drawn as a chart
 * instead of a second archive table.
 *
 * Every number comes from `dayHeat`, which reads the same pace draw as the
 * archive, so the sheet cannot disagree with the ledger below it.
 */

import { HEATS_PER_DAY, RACE_MS, bucketAt } from '../engine/race'
import { dayHeat, dayStartOf, type DayHeat } from '../engine/day'

export interface HourCell {
  /** 0 to 23, UTC. */
  hour: number
  heats: number
  /** The hour's fastest winning time, in seconds, or null if no heat ran. */
  fastest: number | null
  fastestName: string | null
  finishers: number
}

export interface DaySheet {
  dayStart: number
  heatsRun: number
  heatsLeft: number
  finishers: number
  fastest: DayHeat | null
  closest: DayHeat | null
  cells: HourCell[]
}

export function emptyDaySheet(now: number): DaySheet {
  const dayStart = dayStartOf(now)
  return {
    dayStart,
    heatsRun: 0,
    heatsLeft: HEATS_PER_DAY,
    finishers: 0,
    fastest: null,
    closest: null,
    cells: Array.from({ length: 24 }, (_, hour) => ({
      hour,
      heats: 0,
      fastest: null,
      fastestName: null,
      finishers: 0,
    })),
  }
}

export function daySheet(now: number): DaySheet {
  const sheet = emptyDaySheet(now)
  const first = sheet.dayStart / 120_000
  const last = Math.min(bucketAt(now - RACE_MS), first + HEATS_PER_DAY - 1)

  for (let bucket = first; bucket <= last; bucket++) {
    const heat = dayHeat(bucket)
    sheet.heatsRun += 1
    sheet.finishers += heat.finishers

    const hour = Math.floor((heat.startsAt - sheet.dayStart) / 3_600_000)
    const cell = sheet.cells[hour]
    if (cell) {
      cell.heats += 1
      cell.finishers += heat.finishers
      if (cell.fastest == null || heat.winningTime < cell.fastest) {
        cell.fastest = heat.winningTime
        cell.fastestName = heat.winnerName
      }
    }

    if (!sheet.fastest || heat.winningTime < sheet.fastest.winningTime) sheet.fastest = heat
    if (heat.margin != null && (!sheet.closest || heat.margin < sheet.closest.margin!)) {
      sheet.closest = heat
    }
  }

  sheet.heatsLeft = HEATS_PER_DAY - sheet.heatsRun
  return sheet
}

/** The hour with the fastest winning time, for the caption under the sheet. */
export function bestHour(sheet: DaySheet): HourCell | null {
  let best: HourCell | null = null
  for (const cell of sheet.cells) {
    if (cell.fastest == null) continue
    if (!best || cell.fastest < best.fastest!) best = cell
  }
  return best
}

/** Where a winning time sits between the day's fastest and slowest hour: 0 is fast. */
export function markFor(time: number | null, lo: number, hi: number): number | null {
  if (time == null) return null
  const spread = Math.max(0.5, hi - lo)
  return Math.min(1, Math.max(0, (time - lo) / spread))
}

/** The fastest and slowest winning times of the hours that ran. */
export function hourRange(sheet: DaySheet): { lo: number; hi: number } {
  let lo = Infinity
  let hi = -Infinity
  for (const cell of sheet.cells) {
    if (cell.fastest == null) continue
    if (cell.fastest < lo) lo = cell.fastest
    if (cell.fastest > hi) hi = cell.fastest
  }
  return Number.isFinite(lo) ? { lo, hi } : { lo: 70, hi: 90 }
}
