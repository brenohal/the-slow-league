import { describe, expect, it } from 'vitest'
import {
  COUNTDOWN_MS,
  CYCLE_MS,
  HEATS_PER_DAY,
  LIVE_SHARE,
  RACE_MS,
  RESULT_MS,
  buildHeat,
  buildProfile,
  bucketAt,
  coveredCm,
  crowdAt,
  drawPace,
  finalStandings,
  formatTime,
  gapCm,
  heatNumber,
  mulberry32,
  progressAt,
  splitTime,
  standingsAt,
} from './race'
import { tickAt } from './clock'
import { recentFormFor, recentResults, recordBook } from './archive'

const BUCKET = 972_000 // an arbitrary heat, fixed for all time

describe('mulberry32', () => {
  it('is deterministic for a seed', () => {
    const a = mulberry32(42)
    const b = mulberry32(42)
    const seqA = Array.from({ length: 8 }, () => a())
    const seqB = Array.from({ length: 8 }, () => b())
    expect(seqA).toEqual(seqB)
  })

  it('produces values in [0, 1)', () => {
    const rng = mulberry32(7)
    for (let i = 0; i < 500; i++) {
      const v = rng()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})

describe('pace profiles', () => {
  it('starts at zero, ends at exactly one, and never decreases', () => {
    const profile = buildProfile(mulberry32(99), 96)
    const samples = Array.from({ length: 400 }, (_, i) => (i / 399) * 96)

    expect(progressAt(profile, 0)).toBe(0)
    expect(progressAt(profile, 96)).toBe(1)
    expect(progressAt(profile, 500)).toBe(1)
    expect(progressAt(profile, -3)).toBe(0)

    let previous = -1
    for (const t of samples) {
      const p = progressAt(profile, t)
      expect(p).toBeGreaterThanOrEqual(previous)
      expect(p).toBeLessThanOrEqual(1)
      previous = p
    }
  })

  it('is not linear: there are fast and slow segments', () => {
    const profile = buildProfile(mulberry32(1234), 100)
    const steps: number[] = []
    for (let i = 1; i < profile.t.length; i++) {
      const dt = profile.t[i] - profile.t[i - 1]
      const dp = profile.p[i] - profile.p[i - 1]
      steps.push(dp / dt)
    }
    const fastest = Math.max(...steps)
    const slowest = Math.min(...steps)
    expect(fastest / slowest).toBeGreaterThan(5)
  })

  it('finds a halfway split inside the race', () => {
    const profile = buildProfile(mulberry32(5), 88)
    const split = splitTime(profile, 0.5)
    expect(split).not.toBeNull()
    expect(split!).toBeGreaterThan(10)
    expect(split!).toBeLessThan(88)
    expect(progressAt(profile, split!)).toBeCloseTo(0.5, 2)
  })
})

describe('a heat', () => {
  it('is deterministic given a bucket', () => {
    const a = buildHeat(BUCKET)
    const b = buildHeat(BUCKET)
    expect(a.winnerId).toBe(b.winnerId)
    expect(a.winningTime).toBe(b.winningTime)
    expect(a.events.map((e) => e.text)).toEqual(b.events.map((e) => e.text))
    expect(a.runs.map((r) => [r.snail.id, r.finishTime, r.lane])).toEqual(
      b.runs.map((r) => [r.snail.id, r.finishTime, r.lane]),
    )
  })

  it('has twelve runners on twelve distinct lanes', () => {
    const heat = buildHeat(BUCKET)
    expect(heat.runs).toHaveLength(12)
    expect(new Set(heat.runs.map((r) => r.lane)).size).toBe(12)
    expect(new Set(heat.runs.map((r) => r.snail.id)).size).toBe(12)
    expect(heat.runs.every((r) => r.lane >= 1 && r.lane <= 12)).toBe(true)
  })

  it('has a winner who is the fastest, and a winner inside the race', () => {
    for (let i = 0; i < 40; i++) {
      const heat = buildHeat(BUCKET + i * 7)
      const fastest = heat.runs.reduce((a, b) => (b.finishTime < a.finishTime ? b : a))
      expect(heat.winnerId).toBe(fastest.snail.id)
      expect(heat.winningTime).toBe(fastest.finishTime)
      // The winner must reach the leaf before the flag, or there is no victory.
      expect(heat.winningTime).toBeLessThanOrEqual(RACE_MS / 1000)
    }
  })

  it('records finishers as a subset of the field, in order', () => {
    const heat = buildHeat(BUCKET)
    for (const f of heat.finishers) {
      expect(f.time).toBeLessThanOrEqual(RACE_MS / 1000)
      expect(heat.runs.some((r) => r.snail.id === f.id)).toBe(true)
    }
    const times = heat.finishers.map((f) => f.time)
    expect([...times].sort((a, b) => a - b)).toEqual(times)
  })

  it('keeps commentary in time order', () => {
    const heat = buildHeat(BUCKET)
    const times = heat.events.map((e) => e.t)
    expect([...times].sort((a, b) => a - b)).toEqual(times)
    expect(heat.events[0].kind).toBe('start')
    expect(heat.events.length).toBeGreaterThan(4)
  })

  it('reports standings that move forward for every snail', () => {
    const heat = buildHeat(BUCKET)
    const early = standingsAt(heat.runs, 10)
    const late = standingsAt(heat.runs, 60)
    expect(early).toHaveLength(12)
    for (const entry of late) {
      const before = early.find((e) => e.id === entry.id)!
      expect(entry.progress).toBeGreaterThanOrEqual(before.progress)
    }
  })

  it('usually has at least one finisher, and finishing stays rare', () => {
    let withFinisher = 0
    let totalFinishers = 0
    for (let i = 0; i < 60; i++) {
      const heat = buildHeat(BUCKET + i)
      totalFinishers += heat.finishers.length
      if (heat.finishers.length) withFinisher++
    }
    expect(withFinisher).toBeGreaterThan(50)
    expect(totalFinishers).toBeLessThan(60 * 12 * 0.35)
  })
})

describe('the clock', () => {
  it('maps time to buckets and heat numbers', () => {
    expect(bucketAt(0)).toBe(0)
    expect(bucketAt(CYCLE_MS - 1)).toBe(0)
    expect(bucketAt(CYCLE_MS)).toBe(1)
    expect(heatNumber(0)).toBe(1)
    expect(heatNumber(HEATS_PER_DAY)).toBe(1)
    expect(heatNumber(HEATS_PER_DAY - 1)).toBe(HEATS_PER_DAY)
  })

  it('formats a race time to the hundredth', () => {
    expect(formatTime(71.84)).toBe('1:11.84')
    expect(formatTime(60)).toBe('1:00.00')
    expect(formatTime(9.5)).toBe('0:09.50')
  })

  it('has a crowd that grows through a heat and is stable on refresh', () => {
    const early = crowdAt(8000, 5)
    const late = crowdAt(8000, 85)
    expect(late).toBeGreaterThan(early)
    expect(crowdAt(8000, 42)).toBe(crowdAt(8000, 42))
  })
})

describe('the archive', () => {
  it('is stable across calls and across visits', () => {
    const first = recentResults(BUCKET, 8)
    const second = recentResults(BUCKET, 8)
    expect(second).toEqual(first)
    // Asking from a later moment must not rewrite earlier heats.
    const fromLater = recentResults(BUCKET + 50, 8).filter((r) => r.bucket <= BUCKET)
    for (const row of fromLater) {
      const original = first.find((f) => f.bucket === row.bucket)!
      expect(row).toEqual(original)
    }
  })

  it('lists heats newest first, with no repeats', () => {
    const rows = recentResults(BUCKET, 12)
    expect(rows).toHaveLength(12)
    expect(new Set(rows.map((r) => r.bucket)).size).toBe(12)
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].bucket).toBe(rows[i - 1].bucket - 1)
    }
    for (const row of rows) expect(row.finishers).toBeGreaterThanOrEqual(0)
  })

  it('agrees with the live engine about the winner', () => {
    for (const i of [0, 3, 17]) {
      const result = recentResults(BUCKET + i + 1, 1)[0]
      const heat = buildHeat(BUCKET + i)
      expect(result.winnerId).toBe(heat.winnerId)
      expect(result.winningTime).toBe(heat.winningTime)
    }
  })

  it('builds a record book from a fixed window', () => {
    const book = recordBook(BUCKET, 48)
    expect(book.windowHeats).toBe(48)
    expect(book.courseRecord.time).toBeLessThanOrEqual(book.leastConvincing.time)
    expect(book.totalHeats).toBe(48)
    expect(book.mostWins.wins).toBeGreaterThan(0)
    expect(recordBook(BUCKET, 48)).toEqual(book)
  })

  it('derives recent form for a snail', () => {
    const form = recentFormFor(BUCKET, 'pemberton', 5)
    expect(form).toHaveLength(5)
    for (const row of form) {
      expect(row.place).toBeGreaterThanOrEqual(1)
      expect(row.place).toBeLessThanOrEqual(12)
      expect(row.distance).toBeGreaterThan(0)
      expect(row.distance).toBeLessThanOrEqual(100)
    }
  })
})

describe('the cycle', () => {
  it('puts a race on screen three quarters of the time', () => {
    let live = 0
    const step = 100
    for (let t = 0; t < CYCLE_MS; t += step) if (tickAt(t).phase === 'live') live++
    expect(live / (CYCLE_MS / step)).toBeCloseTo(0.75, 2)
    expect(LIVE_SHARE).toBe(0.75)
  })

  it('counts down for four seconds before the gate', () => {
    const gate = CYCLE_MS * 5
    expect(COUNTDOWN_MS).toBe(4000)
    expect(tickAt(gate - 4001).phase).toBe('result')
    expect(tickAt(gate - 4000).phase).toBe('countdown')
    expect(tickAt(gate - 1).phase).toBe('countdown')
    expect(tickAt(gate).phase).toBe('live')
    expect(tickAt(gate - 4000).nextIn).toBe(4000)
    expect(tickAt(gate).nextIn).toBe(CYCLE_MS)
  })

  it('keeps a two-minute gate and 720 heats a day', () => {
    expect(CYCLE_MS).toBe(120_000)
    expect(RACE_MS + RESULT_MS + COUNTDOWN_MS).toBe(CYCLE_MS)
    expect(HEATS_PER_DAY).toBe(720)
    expect(heatNumber(0)).toBe(1)
    expect(heatNumber(719)).toBe(720)
  })
})

describe('the board', () => {
  it('sorts by distance and breaks ties by lane, every time', () => {
    const heat = buildHeat(BUCKET)
    const board = standingsAt(heat.runs, 41)
    expect(board.map((row) => row.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(new Set(board.map((row) => row.id)).size).toBe(12)
    for (let i = 1; i < board.length; i++) {
      expect(board[i - 1].progress).toBeGreaterThanOrEqual(board[i].progress)
      if (board[i - 1].progress === board[i].progress) {
        expect(board[i - 1].lane).toBeLessThan(board[i].lane)
      }
    }
    expect(standingsAt(heat.runs, 41)).toEqual(board)
  })

  it('ranks finishers by the clock, not by distance at the flag', () => {
    for (let i = 0; i < 12; i++) {
      const heat = buildHeat(BUCKET + i)
      const final = finalStandings(heat)
      const finished = final.filter((row) => heat.finishers.some((f) => f.id === row.id))
      expect(finished.map((row) => row.id)).toEqual(heat.finishers.map((f) => f.id))
      expect(final[0].id).toBe(heat.winnerId)
      expect(final.map((row) => row.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
      for (let j = 1; j < final.length; j++) {
        const a = heat.runs.find((r) => r.snail.id === final[j - 1].id)!
        const b = heat.runs.find((r) => r.snail.id === final[j].id)!
        if (a.finishTime <= RACE_MS / 1000 && b.finishTime <= RACE_MS / 1000) {
          expect(a.finishTime).toBeLessThanOrEqual(b.finishTime)
        }
      }
    }
  })

  it('never prints a gap of zero', () => {
    expect(gapCm(0.5, 0.5)).toBe(0.1)
    expect(gapCm(0.5, 0.50004)).toBe(0.1)
    expect(gapCm(0.5, 0.49)).toBe(1)
    expect(gapCm(0.9, 0.1)).toBe(80)
  })

  it('never shows 100 cm to a snail that has not reached the leaf', () => {
    expect(coveredCm(1)).toBe(100)
    expect(coveredCm(1.2)).toBe(100)
    expect(coveredCm(0.9999)).toBe(99.9)
    expect(coveredCm(0.5)).toBe(50)
    expect(coveredCm(0)).toBe(0)
  })
})

describe('the field', () => {
  it('draws the same pace for the same bucket twice', () => {
    expect(drawPace(1234)).toEqual(drawPace(1234))
  })

  it('never produces a duplicate lane', () => {
    for (let i = 0; i < 25; i++) {
      const pace = drawPace(BUCKET + i)
      expect(new Set(pace.map((p) => p.lane)).size).toBe(12)
    }
  })
})
