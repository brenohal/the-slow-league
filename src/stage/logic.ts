/**
 * The rules of the 3D stage — no WebGL, no React, so they can be tested.
 *
 * Everything here is a pure function of what the browser tells us: the saved
 * choice, the frame count over two seconds, and where the snails are.
 */

export type View = 'stage' | 'flat'

export const FPS_FLOOR = 40
export const FPS_SAMPLE_MS = 2000
/** The startup frames are cold: shaders compile, the page finishes painting. */
export const FPS_WARMUP_MS = 500

export type GateVerdict = 'wait' | 'pass' | 'fail'

/**
 * The frame-rate gate. Watch for two seconds, then judge the average. A stage
 * that cannot hold 40 fps hands the race back to the flat lanes, and the choice
 * is remembered on the device. The caller starts counting after FPS_WARMUP_MS,
 * so a page that is still loading is not mistaken for a slow stage.
 */
export function gateVerdict(frames: number, elapsedMs: number): GateVerdict {
  if (elapsedMs < FPS_SAMPLE_MS) return 'wait'
  const fps = (frames * 1000) / elapsedMs
  return fps < FPS_FLOOR ? 'fail' : 'pass'
}

/**
 * The same gate as a state machine: feed it one timestamp per drawn frame. The
 * first FPS_WARMUP_MS is ignored — shaders compile and the page finishes
 * painting in that half second — and the next two seconds are judged.
 */
export function fpsGate(
  warmupMs = FPS_WARMUP_MS,
  sampleMs = FPS_SAMPLE_MS,
  floor = FPS_FLOOR,
) {
  let origin = -1
  let sampleStart = 0
  let frames = 0
  let verdict: GateVerdict = 'wait'
  let measured = 0

  return {
    /** The average once the gate has decided, in frames a second. */
    get fps(): number {
      return measured
    },
    frame(now: number): GateVerdict {
      if (verdict !== 'wait') return verdict
      if (origin < 0) {
        origin = now
        return verdict
      }
      if (now - origin < warmupMs) return verdict
      if (!sampleStart) sampleStart = now
      frames++
      const elapsed = now - sampleStart
      if (elapsed >= sampleMs) {
        measured = (frames * 1000) / elapsed
        verdict = measured < floor ? 'fail' : 'pass'
      }
      return verdict
    },
  }
}

/**
 * The first view. Reduced motion and a browser without WebGL both get the flat
 * lanes, and so does a device that already failed the frame-rate gate. A saved
 * choice only matters when the device can run the stage at all.
 */
export function initialView(
  saved: View | null,
  env: { reducedMotion: boolean; webgl: boolean },
): View {
  if (env.reducedMotion || !env.webgl) return 'flat'
  return saved === 'flat' ? 'flat' : 'stage'
}

/** One canvas, thrown away, to see if the browser will give us a context. */
export function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      canvas.getContext('webgl2') ??
        canvas.getContext('webgl') ??
        canvas.getContext('experimental-webgl'),
    )
  } catch {
    return false
  }
}

export interface TapTarget {
  id: string
  x: number
  y: number
}

export const TAP_RADIUS = 28
export const TAP_SLOP = 10

/**
 * The tap-to-back path. The runtime projects each snail to CSS pixels; this
 * picks the nearest one inside the radius. A miss returns null, so a tap on the
 * paper does nothing.
 */
export function pickTap(targets: TapTarget[], x: number, y: number, radius = TAP_RADIUS): string | null {
  let best: string | null = null
  let bestD = radius * radius
  for (const target of targets) {
    const dx = target.x - x
    const dy = target.y - y
    const d = dx * dx + dy * dy
    if (d <= bestD) {
      bestD = d
      best = target.id
    }
  }
  return best
}

/** A drag is not a tap. Ten pixels of slop, which is a thumb width. */
export function isTapMove(dx: number, dy: number, slop = TAP_SLOP): boolean {
  return dx * dx + dy * dy <= slop * slop
}

/**
 * The phone camera follows the pack. The window always holds every snail, keeps
 * the leader in frame, and never shows paper past the ends of the wall by more
 * than a few centimetres.
 */
export function followWindow(
  xs: number[],
  minSpan = 26,
  margin = 9,
  course = 100,
): { center: number; span: number } {
  if (!xs.length) return { center: course / 2, span: minSpan }
  let lo = xs[0]
  let hi = xs[0]
  for (const x of xs) {
    if (x < lo) lo = x
    if (x > hi) hi = x
  }
  const span = Math.min(course + 12, Math.max(minSpan, hi - lo + margin * 2))
  const half = span / 2
  const edge = 8
  const lower = Math.max(hi - half, half - edge)
  const upper = Math.min(lo + half, course - half + edge)
  const center = lower <= upper ? Math.min(upper, Math.max(lower, (lo + hi) / 2)) : (lo + hi) / 2
  return { center, span }
}

export interface Personality {
  cadence: number
  lift: number
  shy: number
}

export interface Motion {
  /** Footfalls a second. */
  cadence: number
  /** Height gained at the front of the field, in centimetres. */
  lift: number
  /** Head pitch in radians; negative is head down. */
  head: number
  /** Eye stalks pulled in, 0 to 0.9. */
  retract: number
  /** A snail that has all but stopped is thinking, not racing. */
  thinking: boolean
}

/**
 * Personality as arithmetic. A leader lifts and quickens, a snail at the back
 * puts its head down and slows, and a stopped snail thinks with its head up.
 * Shy snails pull their stalks in when the race goes badly.
 */
export function motionFor(input: {
  rank: number
  /** Centimetres a second, from the 60 ms sample in the frame builder. */
  speed: number
  personality: Personality
}): Motion {
  const { rank, speed, personality } = input
  const thinking = speed < 0.06
  const leading = rank === 1
  const behind = rank > 8

  let cadence = personality.cadence
  if (thinking) cadence *= 0.32
  else if (leading) cadence *= 1.16
  else if (behind) cadence *= 0.84

  const lift = leading && !thinking ? 0.05 + personality.lift * 0.05 : 0
  const head = behind ? -0.26 : thinking ? 0.22 : 0
  const retract = Math.min(0.9, personality.shy * (behind ? 0.55 : 0) + (thinking ? personality.shy * 0.22 : 0))

  return { cadence, lift, head, retract, thinking }
}
