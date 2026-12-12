/**
 * Archive and record book. Both are pure functions of past buckets, so they are
 * identical on every visit and for every visitor.
 */

import { RACE_MS, buildHeat, drawPace, heatNumber, heatStart, progressAt, type Heat } from './race'
import { SNAILS, SNAIL_BY_ID, type Snail } from '../data/snails'

export interface ArchiveRow {
  bucket: number
  number: number
  startsAt: number
  winnerId: string
  winnerName: string
  winnerHouse: string
  winningTime: number
  finishers: number
}

/**
 * Recent results. Cheap on purpose: no pace profiles, only the finishing draws,
 * so a page of results costs a few hundred random numbers.
 */
export function recentResults(bucketNow: number, count: number): ArchiveRow[] {
  const rows: ArchiveRow[] = []
  for (let i = 1; i <= count; i++) {
    const bucket = bucketNow - i
    const pace = drawPace(bucket)
    const winner = pace.reduce((a, b) => (b.finishTime < a.finishTime ? b : a))
    rows.push({
      bucket,
      number: heatNumber(bucket),
      startsAt: heatStart(bucket),
      winnerId: winner.snail.id,
      winnerName: winner.snail.name,
      winnerHouse: winner.snail.house,
      winningTime: winner.finishTime,
      finishers: pace.filter((p) => p.finishTime <= RACE_MS / 1000).length,
    })
  }
  return rows
}

export interface RecordBook {
  windowHeats: number
  courseRecord: { time: number; winner: Snail; bucket: number }
  mostWins: { snail: Snail; wins: number }
  leastConvincing: { time: number; winner: Snail; bucket: number }
  totalFinishers: number
  totalHeats: number
}

/** Record book over a fixed window of completed heats. */
export function recordBook(bucketNow: number, windowHeats = 720): RecordBook {
  let courseRecord: RecordBook['courseRecord'] | null = null
  let slowest: RecordBook['leastConvincing'] | null = null
  let totalFinishers = 0
  const wins = new Map<string, number>(SNAILS.map((s) => [s.id, 0]))

  for (let i = 1; i <= windowHeats; i++) {
    const bucket = bucketNow - i
    const pace = drawPace(bucket)
    const winner = pace.reduce((a, b) => (b.finishTime < a.finishTime ? b : a))
    wins.set(winner.snail.id, (wins.get(winner.snail.id) ?? 0) + 1)
    totalFinishers += pace.filter((p) => p.finishTime <= RACE_MS / 1000).length
    if (!courseRecord || winner.finishTime < courseRecord.time) {
      courseRecord = { time: winner.finishTime, winner: winner.snail, bucket }
    }
    if (!slowest || winner.finishTime > slowest.time) {
      slowest = { time: winner.finishTime, winner: winner.snail, bucket }
    }
  }

  let topId = SNAILS[0].id
  let topWins = -1
  for (const [id, n] of wins) {
    if (n > topWins) {
      topWins = n
      topId = id
    }
  }

  return {
    windowHeats,
    courseRecord: courseRecord!,
    mostWins: { snail: SNAIL_BY_ID.get(topId)!, wins: topWins },
    leastConvincing: slowest!,
    totalFinishers,
    totalHeats: windowHeats,
  }
}

export interface SnailForm {
  bucket: number
  startsAt: number
  place: number
  of: number
  /** Centimetres covered when the flag fell. */
  distance: number
  reached: boolean
}

/** A snail's last five heats, ranked by distance covered at the flag. */
export function recentFormFor(bucketNow: number, snailId: string, count = 5): SnailForm[] {
  const out: SnailForm[] = []
  for (let i = 1; i <= count; i++) {
    const bucket = bucketNow - i
    const heat: Heat = buildHeat(bucket)
    const ranked = heat.runs
      .map((r) => ({ id: r.snail.id, p: progressAt(r.profile, RACE_MS / 1000) }))
      .sort((a, b) => b.p - a.p || a.id.localeCompare(b.id))
    const index = ranked.findIndex((r) => r.id === snailId)
    if (index < 0) continue
    const entry = ranked[index]
    out.push({
      bucket,
      startsAt: heat.startsAt,
      place: index + 1,
      of: ranked.length,
      distance: Math.round(entry.p * 1000) / 10,
      reached: entry.p >= 1,
    })
  }
  return out
}
