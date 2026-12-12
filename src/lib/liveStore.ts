/**
 * One snapshot of the race, shared by every part of the page.
 *
 * The hero line, the sticky ticker, the track, the table and the trackside
 * camera all read the same object for a given frame. That is the only way the
 * words and the numbers can agree.
 */

import { RACE_MS, finalStandings, gapCm, standingsAt, type Heat, type Standing } from '../engine/race'
import { subscribeTick, type Tick } from '../engine/clock'
import { SNAIL_BY_ID } from '../data/snails'

export const SPLIT_MARKS = [10, 25, 50, 75, 100] as const

export interface Snapshot {
  tick: Tick
  /** Seconds into the heat, clamped to the flag. */
  secs: number
  order: Standing[]
  leader: Standing
  second: Standing | null
  byId: Map<string, Standing>
}

let cache: { heat: Heat; tick: Tick; snap: Snapshot } | null = null

export function snapshotFor(heat: Heat, tick: Tick): Snapshot {
  if (cache && cache.heat === heat && cache.tick === tick) return cache.snap
  const secs = Math.min(tick.elapsed, RACE_MS) / 1000
  // Once the flag has fallen the board is a result, ranked by the clock, not by
  // twelve snails all sitting at exactly one hundred centimetres.
  const order = tick.phase === 'live' ? standingsAt(heat.runs, secs) : finalStandings(heat)
  const snap: Snapshot = {
    tick,
    secs,
    order,
    leader: order[0],
    second: order[1] ?? null,
    byId: new Map(order.map((row) => [row.id, row])),
  }
  cache = { heat, tick, snap }
  return snap
}

export function subscribeSnapshot(heat: Heat, fn: (snap: Snapshot) => void): () => void {
  return subscribeTick((tick) => fn(snapshotFor(heat, tick)))
}

/** The printed name: surname only, for headlines and flashes. */
export function surname(name: string): string {
  const parts = name.trim().split(/\s+/)
  return parts[parts.length - 1] ?? name
}

export function nameOf(id: string): string {
  return SNAIL_BY_ID.get(id)?.name ?? 'A snail'
}

/** The gap line under a snail: leads / at the leaf / −2.4 cm. */
export function gapText(snap: Snapshot, id: string): string {
  const row = snap.byId.get(id)
  if (!row) return '—'
  if (row.progress >= 1) return 'at the leaf'
  if (row.rank === 1) return 'leads'
  return `−${gapCm(snap.leader.progress, row.progress).toFixed(1)} cm`
}

/** Marks a trackside runner has already passed. */
export function passedMarks(progress: number): number[] {
  return SPLIT_MARKS.filter((mark) => progress >= mark / 100 - 1e-9)
}

/** SL-0412-07 — the heat, then the lane. */
export function serialFor(heatNumber: number, lane: number): string {
  return `SL-${String(heatNumber).padStart(4, '0')}-${String(lane).padStart(2, '0')}`
}
