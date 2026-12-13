import { describe, expect, it } from 'vitest'
import { HEATS_PER_DAY, RACE_MS, bucketAt, drawPace, heatNumber } from './race'
import { dayHeat, dayReport, dayStartOf } from './day'

const NOON = Date.UTC(2026, 11, 13, 12, 0)

describe("the day's report", () => {
  it('starts at midnight UTC and counts only heats whose flag has fallen', () => {
    const midnight = Date.UTC(2026, 11, 13, 0, 0)
    expect(dayStartOf(midnight + 30_000)).toBe(midnight)
    // A minute in: heat 1 is still running.
    expect(dayReport(midnight + 60_000).heatsRun).toBe(0)
    // The flag has just fallen on heat 1.
    expect(dayReport(midnight + 90_000).heatsRun).toBe(1)
    // Two minutes in: heat 1 is done, heat 2 is running.
    expect(dayReport(midnight + 150_000).heatsRun).toBe(1)
    expect(dayReport(midnight + 210_000).heatsRun).toBe(2)
    expect(dayReport(NOON).heatsRun).toBe(360)
  })

  it('names the fastest heat of the day, and it is the quickest of them', () => {
    const report = dayReport(NOON)
    const first = dayStartOf(NOON) / 120_000
    const winnerOf = (bucket: number) =>
      drawPace(bucket).reduce((a, b) => (b.finishTime < a.finishTime ? b : a))
    const best = Math.min(
      ...Array.from({ length: report.heatsRun }, (_, i) => winnerOf(first + i).finishTime),
    )
    expect(report.fastest?.winningTime).toBe(best)
    expect(report.fastest?.number).toBe(heatNumber(report.fastest!.bucket))
  })

  it('names a closest finish with two snails at the leaf, and no tighter one', () => {
    const report = dayReport(NOON)
    const closest = report.closest!
    expect(closest.finishers).toBeGreaterThanOrEqual(2)
    expect(closest.margin).toBeGreaterThan(0)
    const first = dayStartOf(NOON) / 120_000
    for (let bucket = first; bucket < first + report.heatsRun; bucket++) {
      const margin = dayHeat(bucket).margin
      if (margin != null) expect(margin).toBeGreaterThanOrEqual(closest.margin!)
    }
  })

  it('keeps every heat inside the day', () => {
    const report = dayReport(NOON)
    expect(report.heatsRun + report.heatsLeft).toBe(HEATS_PER_DAY)
    expect(report.fastest!.startsAt).toBeGreaterThanOrEqual(report.dayStart)
    expect(report.fastest!.startsAt + RACE_MS).toBeLessThanOrEqual(NOON)
    expect(bucketAt(report.fastest!.startsAt)).toBe(report.fastest!.bucket)
  })
})
