/**
 * Race engine — the whole league, as pure functions of the unix clock.
 *
 * Everything a visitor sees is derived from `bucket`, the integer number of
 * completed 2-minute cycles since 1970-01-01T00:00:00Z. There is no server and
 * no state: two visitors with the same clock see the same heat.
 *
 * A cycle is 120 s: 90 s of racing, 26 s of results, 4 s of countdown. A race
 * is on screen 75% of the time.
 */

import { SNAILS, SNAIL_BY_ID, type Snail } from '../data/snails'

export const CYCLE_MS = 120_000 // a heat every two minutes
export const RACE_MS = 90_000 // the flag falls ninety seconds in
export const RESULT_MS = 26_000 // results on screen, then the gate
  
export const COUNTDOWN_MS = CYCLE_MS - RACE_MS - RESULT_MS // 4 s of 3-2-1
  
export const COURSE_CM = 100
export const HEATS_PER_DAY = 86_400_000 / CYCLE_MS // 720
/** Share of a cycle with a race on screen. */
export const LIVE_SHARE = RACE_MS / CYCLE_MS // 0.75

const SEGMENTS = 64

/** Small, fast, deterministic PRNG. Same seed, same league. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface Profile {
  /** Seconds. */
  t: number[]
  /** Fraction of the course. */
  p: number[]
}

function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * A monotone pace profile: 64 uneven segments, most of them slow, a few
 * lurches, and roughly one pause per four snails where progress almost stops.
 * Progress never goes backwards because it is a cumulative sum.
 */
export function buildProfile(rng: () => number, finishTime: number): Profile {
  const durs: number[] = []
  const incs: number[] = []
  for (let i = 0; i < SEGMENTS; i++) {
    const roll = rng()
    const pause = roll < 0.11
    const lurch = roll > 0.84
    const dur = pause ? 1.1 + rng() * 2.4 : 0.55 + rng() * 1.25
    const inc = pause ? rng() * 0.05 : lurch ? 1.55 + rng() * 1.05 : 0.42 + rng() * 0.72
    durs.push(dur)
    incs.push(inc)
  }
  const dSum = durs.reduce((a, b) => a + b, 0)
  const iSum = incs.reduce((a, b) => a + b, 0) || 1

  const t: number[] = [0]
  const p: number[] = [0]
  let tt = 0
  let pp = 0
  for (let i = 0; i < SEGMENTS; i++) {
    tt += (durs[i] / dSum) * finishTime
    pp += incs[i] / iSum
    t.push(tt)
    p.push(Math.min(1, pp))
  }
  t[SEGMENTS] = finishTime
  p[SEGMENTS] = 1
  return { t, p }
}

/** Eased progress at a time, in seconds from the start. Monotone by construction. */
export function progressAt(profile: Profile, seconds: number): number {
  const ts = profile.t
  const ps = profile.p
  if (seconds <= 0) return 0
  if (seconds >= ts[ts.length - 1]) return 1
  let lo = 0
  let hi = ts.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (ts[mid] <= seconds) lo = mid
    else hi = mid
  }
  const span = ts[hi] - ts[lo]
  const u = span > 0 ? (seconds - ts[lo]) / span : 1
  const eased = u * u * (3 - 2 * u) // smoothstep: soft in, soft out within a segment
  return ps[lo] + (ps[hi] - ps[lo]) * eased
}

export function bucketAt(now: number): number {
  return Math.floor(now / CYCLE_MS)
}

export function heatStart(bucket: number): number {
  return bucket * CYCLE_MS
}

/** 1..720 — the heat number within the UTC day. */
export function heatNumber(bucket: number): number {
  const m = ((bucket % HEATS_PER_DAY) + HEATS_PER_DAY) % HEATS_PER_DAY
  return m + 1
}

export interface PaceEntry {
  snail: Snail
  finishTime: number
  lane: number
}

/**
 * The finishing times for a heat. Cheap: no profiles. This is the single source
 * of truth for winners, the record book and the archive.
 */
export function drawPace(bucket: number): PaceEntry[] {
  const rng = mulberry32((Math.imul(bucket, 2246822519) ^ 0x9e3779b9) >>> 0)
  const meetingShift = (rng() - 0.5) * 9 // the whole field is a little quicker or slower today
  const draws = SNAILS.map(() => rng())
  const order = draws
    .map((d, i) => ({ d, i }))
    .sort((a, b) => a.d - b.d || a.i - b.i)

  const result: PaceEntry[] = []
  order.forEach((o, rank) => {
    const base = 78.5 + 44 * Math.pow(rank / (SNAILS.length - 1), 0.9)
    const jitter = (rng() - 0.5) * 3
    result.push({
      snail: SNAILS[o.i],
      finishTime: round(base + meetingShift + jitter, 2),
      lane: 0,
    })
  })

  const laneRng = mulberry32((Math.imul(bucket, 3266489917) ^ 0x85ebca6b) >>> 0)
  const lanes = Array.from({ length: SNAILS.length }, (_, i) => i + 1)
  for (let i = lanes.length - 1; i > 0; i--) {
    const j = Math.floor(laneRng() * (i + 1))
    ;[lanes[i], lanes[j]] = [lanes[j], lanes[i]]
  }
  return result.map((e, i) => ({ ...e, lane: lanes[i] }))
}

export interface Run {
  snail: Snail
  lane: number
  finishTime: number
  profile: Profile
}

export type EventKind = 'start' | 'lead' | 'split' | 'stop' | 'finish' | 'pb'

export interface HeatEvent {
  t: number
  kind: EventKind
  text: string
  snailId?: string
}

export interface Heat {
  bucket: number
  number: number
  startsAt: number
  runs: Run[]
  events: HeatEvent[]
  winnerId: string
  winningTime: number
  /** Snails that reached the leaf before the flag. */
  finishers: { id: string; time: number }[]
  /** Seconds at 50 cm; null if they had not passed it by the flag. */
  splits: Record<string, number | null>
  attendancePeak: number
}

const STOP_PHRASES = [
  'stops to think about the lettuce',
  'halts to reconsider the whole enterprise',
  'pauses for no stated reason',
  'stops, and appears to be counting something',
  'slows to a stop and studies the wall',
  'comes to a complete stop. Nobody knows why',
]

const LEAD_PHRASES = [
  'goes ahead',
  'takes the lead from',
  'edges past',
  'moves in front of',
  'assumes the lead at the expense of',
]

const PB_PHRASES = [
  'records a personal best',
  'goes quicker than ever before',
  'sets a new mark for the house',
]

/** Build the full heat: pace, profiles, splits, commentary. Memoised by the caller. */
export function buildHeat(bucket: number): Heat {
  const pace = drawPace(bucket)
  const runs: Run[] = pace
    .map((e) => {
      const rng = mulberry32(((Math.imul(bucket, 668265263) ^ hashStr(e.snail.id)) >>> 0) || 1)
      return {
        snail: e.snail,
        lane: e.lane,
        finishTime: e.finishTime,
        profile: buildProfile(rng, e.finishTime),
      }
    })
    .sort((a, b) => a.lane - b.lane)

  const splits: Record<string, number | null> = {}
  for (const run of runs) {
    splits[run.snail.id] = splitTime(run.profile, 0.5)
  }

  const events: HeatEvent[] = [
    { t: 0, kind: 'start', text: 'The gate is lifted. Twelve snails begin, in their own time.' },
  ]

  // Lead changes, sampled four times a second.
  let leader = leadAt(runs, 0)
  let cooldown = -1
  for (let t = 0.5; t <= RACE_MS / 1000; t += 0.25) {
    const now = leadAt(runs, t)
    if (now && leader && now !== leader && t > 1.5 && t - cooldown > 2.5) {
      const challenger = SNAIL_BY_ID.get(now)!
      const former = SNAIL_BY_ID.get(leader)!
      const rng = mulberry32((hashStr(now + bucket + former.id) >>> 0) || 7)
      const verb = LEAD_PHRASES[Math.floor(rng() * LEAD_PHRASES.length)]
      events.push({
        t: round(t, 1),
        kind: 'lead',
        text: `${challenger.name} ${verb} ${former.name}.`,
        snailId: now,
      })
      leader = now
      cooldown = t
    }
  }

  // Halfway splits.
  for (const run of runs) {
    const s = splits[run.snail.id]
    if (s != null && s <= RACE_MS / 1000) {
      events.push({
        t: round(s, 1),
        kind: 'split',
        text: `${run.snail.name} passes halfway in ${s.toFixed(1)}s.`,
        snailId: run.snail.id,
      })
    }
  }

  // Stops to think — only for snails in contention, and only a few per heat.
  const stopRng = mulberry32(((Math.imul(bucket, 374761393) ^ 0x5bf03635) >>> 0) || 3)
  const stops: { t: number; snailId: string; text: string }[] = []
  for (const run of runs) {
    const { t: ts, p: ps } = run.profile
    for (let i = 1; i < ts.length - 1; i++) {
      const span = ts[i + 1] - ts[i]
      if (span < 1.2) continue
      const v = (ps[i + 1] - ps[i]) / span
      if (v > 0.0006 || ts[i] > 86) continue
      const place = positionOf(runs, ts[i], run.snail.id)
      if (place > 6) continue
      if (stopRng() > 0.5) continue
      stops.push({
        t: round(ts[i], 1),
        snailId: run.snail.id,
        text: `${run.snail.name} ${STOP_PHRASES[Math.floor(stopRng() * STOP_PHRASES.length)]}.`,
      })
    }
  }
  stops.sort((a, b) => a.t - b.t)
  for (const s of stops.slice(0, 5)) events.push({ t: s.t, kind: 'stop', text: s.text, snailId: s.snailId })

  // Finishers. This is the rare event.
  const finishers: { id: string; time: number }[] = []
  for (const run of runs) {
    if (run.finishTime <= RACE_MS / 1000) {
      finishers.push({ id: run.snail.id, time: run.finishTime })
      events.push({
        t: run.finishTime,
        kind: 'finish',
        text: `${run.snail.name} reaches the lettuce in ${formatTime(run.finishTime)}.`,
        snailId: run.snail.id,
      })
      if (run.finishTime < run.snail.best) {
        const pbRng = mulberry32((hashStr(run.snail.id + bucket) >>> 0) || 11)
        events.push({
          t: round(run.finishTime + 1.2, 1),
          kind: 'pb',
          text: `${run.snail.name} ${PB_PHRASES[Math.floor(pbRng() * PB_PHRASES.length)]} — ${formatTime(run.finishTime)}, against a career best of ${formatTime(run.snail.best)}.`,
          snailId: run.snail.id,
        })
      }
    }
  }

  events.sort((a, b) => a.t - b.t || rankKind(a.kind) - rankKind(b.kind))
  finishers.sort((a, b) => a.time - b.time || a.id.localeCompare(b.id))

  const winner = pace.reduce((a, b) => (b.finishTime < a.finishTime ? b : a))
  const attendancePeak = 2400 + Math.round(((Math.imul(bucket, 2654435761) >>> 0) % 5200) / 10) * 10 + 3800

  return {
    bucket,
    number: heatNumber(bucket),
    startsAt: heatStart(bucket),
    runs,
    events,
    winnerId: winner.snail.id,
    winningTime: winner.finishTime,
    finishers,
    splits,
    attendancePeak,
  }
}

function rankKind(k: EventKind): number {
  return k === 'finish' ? 0 : k === 'pb' ? 1 : 2
}

function leadAt(runs: Run[], seconds: number): string | null {
  let best = -1
  let id: string | null = null
  for (const run of runs) {
    const p = progressAt(run.profile, seconds)
    if (p > best + 1e-9) {
      best = p
      id = run.snail.id
    }
  }
  return id
}

function positionOf(runs: Run[], seconds: number, id: string): number {
  const target = runs.find((r) => r.snail.id === id)!
  const p = progressAt(target.profile, seconds)
  let place = 1
  for (const run of runs) {
    if (run.snail.id === id) continue
    if (progressAt(run.profile, seconds) > p) place++
  }
  return place
}

/** Invert the profile to find when a snail reached a fraction of the course. */
export function splitTime(profile: Profile, fraction: number): number | null {
  const total = profile.t[profile.t.length - 1]
  if (progressAt(profile, total) < fraction) return null
  let lo = 0
  let hi = total
  for (let i = 0; i < 26; i++) {
    const mid = (lo + hi) / 2
    if (progressAt(profile, mid) < fraction) lo = mid
    else hi = mid
  }
  return round(hi, 2)
}

export interface Standing {
  id: string
  lane: number
  progress: number
  /** 1-based. Stable on ties: equal progress is broken by lane. */
  rank: number
}

/**
 * Standings at a moment: furthest first, and stable. Two snails at the same
 * distance are separated by lane, never by draw order, so the list does not
 * flicker between frames.
 */
export function standingsAt(runs: Run[], seconds: number): Standing[] {
  const rows = runs
    .map((r) => ({ id: r.snail.id, lane: r.lane, progress: progressAt(r.profile, seconds) }))
    .sort((a, b) => b.progress - a.progress || a.lane - b.lane)
  return rows.map((row, i) => ({ ...row, rank: i + 1 }))
}

/**
 * Finishing order. Every finisher is level at the leaf, so distance cannot rank
 * them: the clock does, and only then does the rest of the field fall in behind
 * by how far it got. This is the order the results, the track and the words all
 * use once the flag has fallen.
 */
export function finalStandings(heat: Heat): Standing[] {
  const flag = RACE_MS / 1000
  const rows = heat.runs.map((run) => ({
    id: run.snail.id,
    lane: run.lane,
    progress: progressAt(run.profile, flag),
    time: run.finishTime,
  }))
  const finished = rows.filter((row) => row.time <= flag).sort((a, b) => a.time - b.time || a.lane - b.lane)
  const running = rows.filter((row) => row.time > flag).sort((a, b) => b.progress - a.progress || a.lane - b.lane)
  return [...finished, ...running].map((row, i) => ({
    id: row.id,
    lane: row.lane,
    progress: row.progress,
    rank: i + 1,
  }))
}

/**
 * The gap behind the leader, in centimetres. Never shows 0.0: a snail that is
 * level with the leader but behind on the lane tiebreak is 0.1 cm back, which
 * is the smallest honest figure the board can print.
 */
export function gapCm(leaderProgress: number, progress: number): number {
  return round(Math.max(0.1, (leaderProgress - progress) * COURSE_CM), 1)
}

/** Distance for the board. A snail that has not reached the leaf never reads 100.0. */
export function coveredCm(progress: number): number {
  if (progress >= 1) return COURSE_CM
  return Math.min(99.9, round(progress * COURSE_CM, 1))
}

export function round(n: number, places: number): number {
  const f = 10 ** places
  return Math.round(n * f) / f
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds)
  const m = Math.floor(safe / 60)
  const s = safe - m * 60
  return `${m}:${s.toFixed(2).padStart(5, '0')}`
}

/** 0:42.6 — one decimal, for the live clock. */
export function formatLive(seconds: number): string {
  const safe = Math.max(0, seconds)
  const m = Math.floor(safe / 60)
  const s = Math.floor((safe - m * 60) * 10) / 10
  return `${m}:${s.toFixed(1).padStart(4, '0')}`
}

export function formatCm(cm: number): string {
  return cm.toFixed(1)
}

/**
 * A deterministic crowd curve: fills up over the heat, settles, and never
 * contradicts itself on a refresh.
 */
export function crowdAt(peak: number, seconds: number): number {
  const u = Math.min(Math.max(seconds, 0), RACE_MS / 1000) / (RACE_MS / 1000)
  const ramp = 1 - Math.pow(1 - u, 2.4)
  const wobble = Math.sin(seconds * 0.55) * 26 + Math.sin(seconds * 1.7) * 11
  return Math.round(peak * (0.42 + ramp * 0.58) + wobble)
}
