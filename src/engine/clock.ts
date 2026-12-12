import { CYCLE_MS, COUNTDOWN_MS, RACE_MS, buildHeat, type Heat } from './race'

export type Phase = 'live' | 'result' | 'countdown'

export interface Tick {
  now: number
  bucket: number
  /** Milliseconds since the gate was lifted. */
  elapsed: number
  phase: Phase
  /** Milliseconds until the next gate. */
  nextIn: number
}

export function tickAt(now: number): Tick {
  const bucket = Math.floor(now / CYCLE_MS)
  const elapsed = now - bucket * CYCLE_MS
  const phase: Phase =
    elapsed < RACE_MS ? 'live' : elapsed < CYCLE_MS - COUNTDOWN_MS ? 'result' : 'countdown'
  return {
    now,
    bucket,
    elapsed,
    phase,
    nextIn: CYCLE_MS - elapsed,
  }
}

type Listener = (tick: Tick) => void

const listeners = new Set<Listener>()
let raf = 0
let lastEmit = 0

const reduceQuery =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null

let reduced = reduceQuery?.matches ?? false
if (reduceQuery) {
  const onChange = (e: MediaQueryListEvent) => {
    reduced = e.matches
  }
  if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', onChange)
  else reduceQuery.addListener(onChange)
}

export function prefersReducedMotion(): boolean {
  return reduced
}

function frame() {
  const tick = tickAt(Date.now())
  // Reduced motion: four updates a second. Positions snap instead of gliding.
  const minGap = reduced ? 240 : 0
  if (tick.now - lastEmit >= minGap) {
    lastEmit = tick.now
    for (const fn of listeners) fn(tick)
  }
  raf = requestAnimationFrame(frame)
}

export function subscribeTick(fn: Listener): () => void {
  listeners.add(fn)
  if (!raf) {
    lastEmit = 0
    raf = requestAnimationFrame(frame)
  }
  return () => {
    listeners.delete(fn)
    if (!listeners.size && raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }
}

const heatCache = new Map<number, Heat>()
const HEAT_CACHE_MAX = 6

/** Heats are immutable, so caching them is safe. */
export function heatFor(bucket: number): Heat {
  const hit = heatCache.get(bucket)
  if (hit) return hit
  const heat = buildHeat(bucket)
  heatCache.set(bucket, heat)
  if (heatCache.size > HEAT_CACHE_MAX) {
    const oldest = heatCache.keys().next().value
    if (oldest !== undefined) heatCache.delete(oldest)
  }
  return heat
}
