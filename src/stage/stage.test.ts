import { describe, expect, it } from 'vitest'
import {
  FPS_FLOOR,
  FPS_SAMPLE_MS,
  FPS_WARMUP_MS,
  FOLLOW_MAX_SPAN,
  FOLLOW_MIN_SPAN,
  GAIT_MAX_DT_S,
  THINKING_HOLD_S,
  fpsGate,
  gaitStepSeconds,
  restGait,
  stepGait,
  gateVerdict,
  followWindow,
  initialView,
  isTapMove,
  motionFor,
  pickTap,
  standingGap,
  towerPlacement,
  type Personality,
} from './logic'
import { LOOKS, lookFor } from './params'
import { SNAILS } from '../data/snails'

const steady: Personality = { cadence: 1, lift: 0.5, shy: 0.5 }

describe('the view the page starts in', () => {
  it('uses the stage when the device can run it', () => {
    expect(initialView(null, { reducedMotion: false, webgl: true })).toBe('stage')
  })

  it('honours a remembered choice of flat lanes', () => {
    expect(initialView('flat', { reducedMotion: false, webgl: true })).toBe('flat')
  })

  it('turns the stage on again when the saved choice is the stage', () => {
    expect(initialView('stage', { reducedMotion: false, webgl: true })).toBe('stage')
  })

  it('never uses the stage under reduced motion, whatever is saved', () => {
    expect(initialView('stage', { reducedMotion: true, webgl: true })).toBe('flat')
    expect(initialView(null, { reducedMotion: true, webgl: true })).toBe('flat')
  })

  it('never uses the stage without WebGL, whatever is saved', () => {
    expect(initialView('stage', { reducedMotion: false, webgl: false })).toBe('flat')
    expect(initialView(null, { reducedMotion: false, webgl: false })).toBe('flat')
  })
})

describe('the frame-rate gate', () => {
  it('waits for the full two seconds', () => {
    expect(gateVerdict(0, 0)).toBe('wait')
    expect(gateVerdict(90, 1999)).toBe('wait')
  })

  it('fails a stage under forty frames a second', () => {
    expect(gateVerdict(79, 2000)).toBe('fail')
    expect(gateVerdict(30, 2000)).toBe('fail')
    expect(gateVerdict(0, 2000)).toBe('fail')
  })

  it('passes at the floor and above it', () => {
    expect(gateVerdict(80, 2000)).toBe('pass')
    expect(FPS_FLOOR).toBe(40)
    expect(gateVerdict(120, 2000)).toBe('pass')
    expect(gateVerdict(200, 4000)).toBe('pass')
  })

  it('judges the average, not one slow frame', () => {
    expect(gateVerdict(119, 2400)).toBe('pass')
    expect(gateVerdict(95, 2400)).toBe('fail')
  })

  it('skips a short warm-up before it starts counting', () => {
    // The stage waits out the shader compile, then times two seconds of drawing.
    expect(FPS_WARMUP_MS).toBeGreaterThan(0)
    expect(FPS_WARMUP_MS).toBeLessThan(FPS_SAMPLE_MS / 2)
    expect(FPS_SAMPLE_MS).toBe(2000)
  })

  it('is not fooled by a page that is still loading', () => {
    const gate = fpsGate()
    // Half a second of cold frames at 30 fps: compiling shaders, painting.
    for (let t = 0; t <= FPS_WARMUP_MS; t += 33) gate.frame(t)
    // Then a warm stage at 60 fps for two seconds.
    let t = FPS_WARMUP_MS
    let verdict = gate.frame(t)
    for (let i = 0; i < 125; i++) {
      t += 16
      verdict = gate.frame(t)
    }
    expect(verdict).toBe('pass')
    expect(gate.fps).toBeGreaterThan(55)
  })

  it('still fails a stage that crawls once it is warm', () => {
    const gate = fpsGate()
    let t = 0
    let verdict = gate.frame(t)
    for (let i = 0; i < 80; i++) {
      t += 33
      verdict = gate.frame(t)
    }
    expect(verdict).toBe('fail')
    expect(gate.fps).toBeLessThan(FPS_FLOOR)
  })

  it('decides once and keeps its answer', () => {
    const gate = fpsGate()
    for (let t = 0; t < 2600; t += 16) gate.frame(t)
    const first = gate.fps
    for (let t = 2600; t < 5000; t += 33) gate.frame(t)
    expect(gate.fps).toBe(first)
  })
})

describe('tapping a snail', () => {
  const targets = [
    { id: 'a', x: 100, y: 100 },
    { id: 'b', x: 200, y: 100 },
  ]

  it('backs the snail under the finger', () => {
    expect(pickTap(targets, 108, 104)).toBe('a')
    expect(pickTap(targets, 196, 96)).toBe('b')
  })

  it('backs the nearer snail when two overlap', () => {
    const close = [
      { id: 'a', x: 100, y: 100 },
      { id: 'b', x: 112, y: 100 },
    ]
    expect(pickTap(close, 110, 100)).toBe('b')
    expect(pickTap(close, 101, 100)).toBe('a')
  })

  it('does nothing on paper', () => {
    expect(pickTap(targets, 150, 100)).toBeNull()
    expect(pickTap(targets, 400, 400)).toBeNull()
    expect(pickTap([], 10, 10)).toBeNull()
  })

  it('separates a tap from a drag', () => {
    expect(isTapMove(0, 0)).toBe(true)
    expect(isTapMove(6, 6)).toBe(true)
    expect(isTapMove(30, 0)).toBe(false)
  })
})

describe('the phone camera follows the pack', () => {
  it('shows every snail in a tight pack', () => {
    const window = followWindow([46.6, 44.9])
    const left = window.center - window.span / 2
    const right = window.center + window.span / 2
    expect(left).toBeLessThan(44.9)
    expect(right).toBeGreaterThan(46.6)
    expect(window.span).toBeGreaterThanOrEqual(FOLLOW_MIN_SPAN)
  })

  it('stays close, so a shell reads on a phone', () => {
    expect(FOLLOW_MIN_SPAN).toBeLessThanOrEqual(18)
    expect(FOLLOW_MAX_SPAN).toBeLessThanOrEqual(44)
    const window = followWindow([40, 41, 42, 43])
    expect(window.span).toBeLessThanOrEqual(FOLLOW_MIN_SPAN)
  })

  it('keeps the leader in frame, and near the right edge', () => {
    const xs = [0, 12, 25.2, 40, 61, 78.4, 99.9]
    const window = followWindow(xs)
    const right = window.center + window.span / 2
    expect(Math.max(...xs)).toBeLessThanOrEqual(right)
    expect(right - Math.max(...xs)).toBeLessThanOrEqual(8)
    expect(window.span).toBeLessThanOrEqual(FOLLOW_MAX_SPAN)
  })

  it('holds the whole field when the field is inside the window', () => {
    const xs = [70, 72.5, 74, 76.5, 78]
    const window = followWindow(xs)
    const left = window.center - window.span / 2
    const right = window.center + window.span / 2
    for (const x of xs) {
      expect(x).toBeGreaterThanOrEqual(left)
      expect(x).toBeLessThanOrEqual(right)
    }
  })

  it('never runs far past the ends of the wall', () => {
    const start = followWindow([0, 3, 6])
    expect(start.center - start.span / 2).toBeGreaterThan(-14)
    const finish = followWindow([99, 99.9, 100])
    expect(finish.center + finish.span / 2).toBeLessThan(114)
  })

  it('has a sensible answer for an empty field', () => {
    expect(followWindow([])).toEqual({ center: 50, span: FOLLOW_MIN_SPAN })
  })
})

describe('the standings strip', () => {
  it('sits under the track on a phone', () => {
    expect(towerPlacement(320)).toBe('under')
    expect(towerPlacement(390)).toBe('under')
    expect(towerPlacement(719)).toBe('under')
  })

  it('lies over the wall band on a desk screen', () => {
    expect(towerPlacement(720)).toBe('overlay')
    expect(towerPlacement(1440)).toBe('overlay')
  })

  it('gives a chip a gap short enough for one line', () => {
    expect(standingGap(1, 0.4, 0.42)).toBe('leads')
    expect(standingGap(4, 0.3, 0.42)).toBe('−12.0')
    expect(standingGap(7, 1, 1.02)).toBe('leaf')
  })
})

describe('personality', () => {
  it('quickens and lifts at the front', () => {
    const lead = motionFor({ rank: 1, speed: 1.2, personality: steady })
    const mid = motionFor({ rank: 6, speed: 1.2, personality: steady })
    expect(lead.cadence).toBeGreaterThan(mid.cadence)
    expect(lead.lift).toBeGreaterThan(0)
    expect(mid.lift).toBe(0)
    expect(lead.head).toBe(0)
  })

  it('puts the head down at the back', () => {
    const back = motionFor({ rank: 12, speed: 1.2, personality: steady })
    const mid = motionFor({ rank: 6, speed: 1.2, personality: steady })
    expect(back.cadence).toBeLessThan(mid.cadence)
    expect(back.head).toBeLessThan(0)
    expect(back.retract).toBeGreaterThan(0)
  })

  it('thinks when it has stopped, and lifts its head', () => {
    const stopped = motionFor({ rank: 4, speed: 0, personality: steady })
    expect(stopped.thinking).toBe(true)
    expect(stopped.cadence).toBeLessThan(steady.cadence)
    expect(stopped.head).toBeGreaterThan(0)
  })

  it('keeps the stalks inside their travel', () => {
    for (const rank of [1, 6, 12]) {
      const motion = motionFor({ rank, speed: 0.5, personality: { cadence: 1, lift: 1, shy: 1 } })
      expect(motion.retract).toBeGreaterThanOrEqual(0)
      expect(motion.retract).toBeLessThanOrEqual(0.9)
    }
  })
})

describe('the gait', () => {
  const FRAME = 1 / 60

  it('keeps the phase going forward when the cadence changes with the rank', () => {
    let gait = restGait()
    const mid = motionFor({ rank: 6, speed: 0.5, personality: steady })
    const back = motionFor({ rank: 12, speed: 0.5, personality: steady })
    let lastStep = 0
    for (let i = 0; i < 30; i++) {
      const next = stepGait(gait, mid, mid.cadence, FRAME)
      lastStep = next.phase - gait.phase
      gait = next
    }
    const changed = stepGait(gait, back, back.cadence, FRAME)
    const step = changed.phase - gait.phase
    // It carries on at the rate it was walking, instead of re-scaling the whole
    // elapsed time. The old pose moved by tens of radians in that frame.
    expect(step).toBeGreaterThan(0)
    expect(step).toBeGreaterThan(lastStep * 0.5)
    expect(step).toBeLessThan(lastStep * 1.5)
  })

  it('never steps the pose when the rank and the cadence change', () => {
    // A heat of 60 fps frames, with the rank crossing eighth place and a speed
    // sample hovering across the thinking threshold, as a 60 ms sample does.
    const ranks = [1, 1, 1, 12, 12, 8, 9, 9, 1, 12]
    const speeds = [0.9, 0.061, 0.059, 0.058, 0.062, 1.2, 0.3, 0.04, 0.07, 0.05]
    let gait = restGait()
    let worstHead = 0
    let worstBody = 0
    for (let i = 0; i < 90 * 60; i++) {
      const motion = motionFor({
        rank: ranks[Math.floor(i / 37) % ranks.length],
        speed: speeds[Math.floor(i / 13) % speeds.length],
        personality: steady,
      })
      const prev = gait
      gait = stepGait(prev, motion, motion.cadence, FRAME)
      worstHead = Math.max(worstHead, Math.abs(gait.head - prev.head))
      worstBody = Math.max(
        worstBody,
        Math.abs(gait.lift - prev.lift),
        Math.abs(gait.retract - prev.retract),
      )
    }
    // Under 6 degrees in a frame. The old pose snapped 0.48 rad (27.5 degrees)
    // when a snail crossed eighth place.
    expect(worstHead).toBeLessThan(0.1)
    expect(worstBody).toBeLessThan(0.1)
  })

  it('holds thinking for half a second, then believes it', () => {
    let gait = restGait()
    const moving = motionFor({ rank: 8, speed: 0.5, personality: steady })
    for (let i = 0; i < 60; i++) gait = stepGait(gait, moving, moving.cadence, FRAME)
    expect(gait.thinking).toBe(false)

    const stopped = motionFor({ rank: 8, speed: 0, personality: steady })
    // One short sample below the threshold is not a decision.
    gait = stepGait(gait, stopped, stopped.cadence, 0.06)
    expect(gait.thinking).toBe(false)

    let frames = 0
    while (!gait.thinking && frames < 120) {
      gait = stepGait(gait, stopped, stopped.cadence, FRAME)
      frames++
    }
    expect(gait.thinking).toBe(true)
    // It disagreed for 0.06 s of short sample plus these frames before it flipped.
    expect(0.06 + frames * FRAME).toBeGreaterThanOrEqual(THINKING_HOLD_S)
  })

  it('does not flicker when a speed sample hovers on the threshold', () => {
    let gait = restGait()
    for (let i = 0; i < 240; i++) {
      const speed = i % 2 ? 0.061 : 0.059
      const motion = motionFor({ rank: 8, speed, personality: steady })
      gait = stepGait(gait, motion, motion.cadence, 0.06)
    }
    expect(gait.thinking).toBe(false)
  })

  it('caps the frame time, so a hidden tab does not jump', () => {
    expect(gaitStepSeconds(0, 1000)).toBe(0)
    expect(gaitStepSeconds(1000, 400)).toBe(0)
    expect(gaitStepSeconds(1000, 1000 + 5000)).toBe(GAIT_MAX_DT_S)

    const motion = motionFor({ rank: 6, speed: 0.9, personality: steady })
    const gait = stepGait(restGait(), motion, motion.cadence, 5)
    expect(gait.phase).toBeLessThanOrEqual(motion.cadence * GAIT_MAX_DT_S * Math.PI * 2 + 1e-9)
  })
})

describe('the twelve looks', () => {
  it('covers every snail in the app', () => {
    for (const snail of SNAILS) {
      expect(lookFor(snail.id).id).toBe(snail.id)
    }
    expect(LOOKS).toHaveLength(12)
  })

  it('gives every snail its own shell', () => {
    expect(new Set(LOOKS.map((look) => look.shell)).size).toBe(12)
    expect(new Set(LOOKS.map((look) => look.id)).size).toBe(12)
  })

  it('varies size, gait and accessories, not just colour', () => {
    const scales = LOOKS.map((look) => look.scale)
    expect(Math.max(...scales) - Math.min(...scales)).toBeGreaterThan(0.5)
    expect(new Set(LOOKS.map((look) => look.accessory)).size).toBeGreaterThanOrEqual(5)
    expect(new Set(LOOKS.map((look) => look.cadence)).size).toBeGreaterThanOrEqual(10)
  })

  it('never moves two snails in step', () => {
    expect(new Set(LOOKS.map((look) => look.phase)).size).toBe(12)
  })
})
