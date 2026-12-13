import { describe, expect, it } from 'vitest'
import { heatPath, replayTick, resolveHeatBucket, utcDay } from './heatLink'

const NOON = Date.UTC(2026, 11, 13, 12, 0)

describe('heat addresses', () => {
  it('names a heat by its number and its UTC day', () => {
    expect(heatPath({ number: 633, startsAt: Date.UTC(2026, 11, 13, 21, 4) })).toBe(
      '/heat/633?d=2026-12-13',
    )
  })

  it('resolves a dated heat exactly, and it stays the same race next year', () => {
    const afterTheHeat = Date.UTC(2026, 11, 13, 23, 0)
    const bucket = resolveHeatBucket('633', '2026-12-13', afterTheHeat)
    expect(bucket).toBe(Date.UTC(2026, 11, 13) / 120_000 + 632)
    expect(resolveHeatBucket('633', '2026-12-13', Date.UTC(2027, 0, 1))).toBe(bucket)
  })

  it('resolves a bare number to the most recent running of that heat', () => {
    const morning = Date.UTC(2026, 11, 13, 10, 0)
    const bucket = resolveHeatBucket('633', null, morning)!
    expect(utcDay(bucket * 120_000)).toBe('2026-12-12')
    const evening = Date.UTC(2026, 11, 13, 22, 0)
    expect(utcDay(resolveHeatBucket('633', null, evening)! * 120_000)).toBe('2026-12-13')
  })

  it('refuses a number out of range, a date that does not exist, and a heat not yet run', () => {
    expect(resolveHeatBucket('721', null, NOON)).toBeNull()
    expect(resolveHeatBucket('0', null, NOON)).toBeNull()
    expect(resolveHeatBucket('twelve', null, NOON)).toBeNull()
    expect(resolveHeatBucket('12', '2026-02-31', NOON)).toBeNull()
    expect(resolveHeatBucket('700', '2026-12-13', NOON)).toBeNull()
  })

  it('drives a replay clock from zero to the flag, and no further', () => {
    const heat = { bucket: 9, startsAt: 0 }
    expect(replayTick(heat, -4).elapsed).toBe(0)
    expect(replayTick(heat, 30).phase).toBe('live')
    expect(replayTick(heat, 300).phase).toBe('result')
    expect(replayTick(heat, 300).elapsed).toBe(90_000)
  })
})
