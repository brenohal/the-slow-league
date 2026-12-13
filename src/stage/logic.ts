/**
 * The rules of the 3D stage — no WebGL, no React, so they can be tested.
 *
 * Everything here is a pure function of what the browser tells us: the saved
 * choice, the frame count over two seconds, where the snails are, and where the
 * standings sit.
 */

import { gapCm } from '../engine/race'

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

/**
 * Where the standings go. A phone cannot spare any of the track, so the strip
 * sits under it. A desk screen has an empty wall band above the top lane, and
 * the strip lies there, out of the way of the race.
 */
export type TowerPlacement = 'under' | 'overlay'

export function towerPlacement(width: number): TowerPlacement {
  return width < 720 ? 'under' : 'overlay'
}

/**
 * The gap on a standings chip, short enough for one line: leads / leaf / −3.4.
 * Ranks come from the race engine; this only decides the word.
 */
export function standingGap(rank: number, progress: number, leaderProgress: number): string {
  if (rank === 1) return 'leads'
  if (progress >= 1) return 'leaf'
  return `−${gapCm(leaderProgress, progress).toFixed(1)}`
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

export const FOLLOW_MIN_SPAN = 16
export const FOLLOW_MAX_SPAN = 40

/**
 * The phone camera follows the pack, close enough to read a shell.
 *
 * The window is narrow — sixteen centimetres at rest, forty at most — so the
 * pack fills the stage. The leader always sits just inside the right edge, with
 * the field trailing behind. The window never shows paper past the ends of the
 * wall by more than a few centimetres.
 */
export function followWindow(
  xs: number[],
  minSpan = FOLLOW_MIN_SPAN,
  margin = 5,
  course = 100,
): { center: number; span: number } {
  if (!xs.length) return { center: course / 2, span: minSpan }
  let lo = xs[0]
  let hi = xs[0]
  for (const x of xs) {
    if (x < lo) lo = x
    if (x > hi) hi = x
  }
  const span = Math.min(FOLLOW_MAX_SPAN, Math.max(minSpan, hi - lo + margin * 2))
  const half = span / 2
  // The leader leads: put it near the right edge and let the pack run back.
  const center = Math.max(half - 6, Math.min(course - half + 6, hi + margin - half))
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

/**
 * The gait: one accumulating phase per snail, and a pose that eases toward what
 * the race is asking for.
 *
 * The step used to be `secs * cadence`, so each change of cadence — a change of
 * rank, a speed sample crossing the thinking threshold — re-scaled the whole
 * elapsed time and the pose jumped. The phase now accumulates from frame time,
 * so a change of cadence only changes when the next footfall comes.
 */

/** Seconds: a pose covers about 95% of the distance to a new target in this long. */
export const GAIT_TAU_S = 0.1
/** The longest step the gait takes in one frame, so a hidden tab resumes calm. */
export const GAIT_MAX_DT_S = 0.1
/** Seconds a change of `thinking` must hold before the snail believes it. */
export const THINKING_HOLD_S = 0.5

export interface Gait {
  /** Radians of footfall. Accumulated, never re-scaled. */
  phase: number
  /** Footfalls a second, eased so a change of rank does not stutter. */
  cadence: number
  head: number
  lift: number
  retract: number
  thinking: boolean
  /** Seconds the raw thinking flag has disagreed with this one. */
  held: number
}

export type GaitTarget = Pick<Motion, 'head' | 'lift' | 'retract' | 'thinking'>

/** Every rig starts here, and a new heat sends it back here. */
export function restGait(): Gait {
  return { phase: 0, cadence: 0, head: 0, lift: 0, retract: 0, thinking: false, held: 0 }
}

/** Frame time for the gait, from two tick clocks in milliseconds. */
export function gaitStepSeconds(lastNow: number, now: number): number {
  if (!(lastNow > 0) || !(now > lastNow)) return 0
  return Math.min(GAIT_MAX_DT_S, (now - lastNow) / 1000)
}

/** An exponential approach: fast at first, then settled. Frame-rate free. */
function easeToward(from: number, to: number, dt: number): number {
  if (dt <= 0) return from
  const k = 1 - Math.exp(-dt / GAIT_TAU_S)
  return from + (to - from) * k
}

/**
 * One frame of the gait. Pure: give it the pose, the target the race asks for,
 * the cadence and the frame time, and it returns the next pose.
 *
 * The phase advances by `cadence * dt * 2π` from where it already is, so no
 * change of cadence or of rank can move the pose in one frame. `thinking` is
 * held for THINKING_HOLD_S, so a speed sample that hovers on the threshold does
 * not flicker the pose.
 */
export function stepGait(pose: Gait, target: GaitTarget, cadence: number, dt: number): Gait {
  const step = Math.min(GAIT_MAX_DT_S, Math.max(0, dt))

  let thinking = pose.thinking
  let held = pose.held
  if (target.thinking === thinking) {
    held = 0
  } else {
    held += step
    if (held >= THINKING_HOLD_S) {
      thinking = target.thinking
      held = 0
    }
  }

  const nextCadence = easeToward(pose.cadence, cadence, step)
  return {
    phase: pose.phase + nextCadence * step * Math.PI * 2,
    cadence: nextCadence,
    head: easeToward(pose.head, target.head, step),
    lift: easeToward(pose.lift, target.lift, step),
    retract: easeToward(pose.retract, target.retract, step),
    thinking,
    held,
  }
}
