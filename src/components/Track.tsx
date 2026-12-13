import { useEffect, useMemo, useRef, useState } from 'react' import {
  RACE_MS,
  coveredCm,
  formatCm,
  progressAt,
  type Heat,
} from '../engine/race' import { subscribeTick, tickAt, type Tick } from '../engine/clock' import { Lettuce, SnailMark } from './SnailMark' import { snailVariant } from '../data/snails' import { gapText, snapshotFor } from '../lib/liveStore' import type { Snapshot } from '../lib/liveStore'

interface Props {
  heat: Heat
  backedId: string | null
  over: boolean
  onBack: (id: string) => void
  /** The first snail to reach the leaf during this visit. */
  onFirstFinish: (id: string, time: number) => void
  /**
   * A clock the page drives, for a finished heat. Without it the lanes follow
   * the live page clock, exactly as before.
   */
  clock?: () => Tick
}

interface Nodes {
  lane: HTMLElement
  snail: HTMLElement
  trail: HTMLElement
  dist: HTMLElement
  gap: HTMLElement
  rank: HTMLElement
}

function orderIds(heat: Heat, snap: Snapshot): string[] {
  return snap.order.map((row) => row.id)
}

/**
 * The track. Twelve lanes, sorted by position, moved by writing to the DOM from
 * one requestAnimationFrame loop. React renders the lanes once per heat and
 * reorders them only when the order actually changes.
 */
export function Track({ heat, backedId, over, onBack, onFirstFinish, clock }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const finishRef = useRef(onFirstFinish)
  finishRef.current = onFirstFinish

  const runById = useMemo(() => new Map(heat.runs.map((run) => [run.snail.id, run])), [heat])
  const [ids, setIds] = useState<string[]>(() =>
    orderIds(heat, snapshotFor(heat, clock ? clock() : tickAt(Date.now()))),
  )
  const idsRef = useRef(ids)
  idsRef.current = ids

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const nodes = new Map<string, Nodes>()
    const collect = () => {
      nodes.clear()
      root.querySelectorAll<HTMLElement>('[data-lane]').forEach((el) => {
        nodes.set(el.dataset.lane as string, {
          lane: el,
          snail: el.querySelector('[data-snailmark]') as HTMLElement,
          trail: el.querySelector('[data-trail]') as HTMLElement,
          dist: el.querySelector('[data-dist]') as HTMLElement,
          gap: el.querySelector('[data-gap]') as HTMLElement,
          rank: el.querySelector('[data-rank]') as HTMLElement,
        })
      })
    }
    collect()

    const maxDelta = 0.02 // a brisk second, in fractions of the course

    const paint = (tick: Tick) => {
      const snap = snapshotFor(heat, tick)
      const order = snap.order

      const key = order.map((row) => row.id).join('|')
      if (key !== idsRef.current.join('|')) setIds(order.map((row) => row.id))

      const secs = snap.secs
      for (let i = 0; i < order.length; i++) {
        const entry = order[i]
        const node = nodes.get(entry.id)
        const run = runById.get(entry.id)
        if (!node || !run) continue
        const p = entry.progress
        const here = progressAt(run.profile, secs)
        const before = progressAt(run.profile, Math.max(0, secs - 1))
        const v = Math.max(0, here - before)
        const tilt = -8 + 16 * Math.min(1, v / maxDelta)
        node.snail.style.setProperty('--p', p.toFixed(4))
        node.snail.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`)
        node.trail.style.transform = `scaleX(${p.toFixed(4)})`
        node.dist.textContent = formatCm(coveredCm(p))
        node.rank.textContent = String(i + 1)
        node.gap.textContent = gapText(snap, entry.id)
        node.lane.classList.toggle('is-leader', i === 0 && p < 1)
        node.lane.classList.toggle('is-done', p >= 1)
        node.lane.classList.toggle('is-leaf', p >= 1)
      }
      return snap
    }

    // A finished heat: the page drives the clock, and nothing is reported as a
    // first finish, because the finish already happened.
    if (clock) {
      let raf = 0
      const loop = () => {
        raf = requestAnimationFrame(loop)
        paint(clock())
      }
      loop()
      return () => cancelAnimationFrame(raf)
    }

    const atStart = Math.min(Date.now() - heat.startsAt, RACE_MS) / 1000
    for (const run of heat.runs) {
      if (atStart >= run.finishTime) {
        nodes.get(run.snail.id)?.lane.classList.add('is-finished')
      }
    }
    let firstReported = heat.runs.some((run) => atStart >= run.finishTime)

    return subscribeTick((tick) => {
      const snap = paint(tick)

      if (tick.phase === 'live' && !firstReported) {
        const winner = heat.runs.reduce((a, b) => (b.finishTime < a.finishTime ? b : a))
        if (snap.secs >= winner.finishTime && winner.finishTime <= RACE_MS / 1000) {
          firstReported = true
          finishRef.current(winner.snail.id, winner.finishTime)
        }
      }
    })
  }, [heat, runById, clock])

  return (
    <div className={`track${over ? ' is-over' : ''}`} ref={rootRef}>
      <div className="track__ruler" aria-hidden="true">
        <span className="track__ruler-label">Start</span>
        <span className="track__ruler-scale">
          <span className="markscale">
            {[0, 25, 50, 75, 100].map((mark) => (
              <span className="markscale__mark" style={{ left: `${mark}%` }} key={mark}>
                <span className="markscale__num">{mark}</span>
              </span>
            ))}
          </span>
          <span className="track__leaf-flag">
            <Lettuce size={16} />
          </span>
        </span>
        <span className="track__ruler-dist">cm</span>
      </div>

      <div className="track__lanes">
        {ids.map((id) => {
          const run = runById.get(id)
          if (!run) return null
          const v = snailVariant(run.snail.id)
          const backed = backedId === run.snail.id
          const space = run.snail.name.lastIndexOf(' ')
          const first = space > 0 ? run.snail.name.slice(0, space) : ''
          const last = space > 0 ? run.snail.name.slice(space + 1) : run.snail.name
          return (
            <button
              key={run.snail.id}
              type="button"
              className={`lane${backed ? ' is-backed' : ''}`}
              data-lane={run.snail.id}
              onClick={() => onBack(run.snail.id)}
              aria-label={`Back ${run.snail.name}, lane ${run.lane} of ${heat.runs.length}`}
              aria-pressed={backed}
            >
              <span className="lane__rank" data-rank>
                1
              </span>
              <span className="lane__lane num" aria-hidden="true">
                {String(run.lane).padStart(2, '0')}
              </span>
              <span className="lane__id">
                <span className="lane__name">
                  {first ? <span className="lane__first">{first} </span> : null}
                  {last}
                </span>
                <span className="lane__gap" data-gap>
                  —
                </span>
              </span>
              <span className="lane__rail">
                <span
                  className="lane__trail"
                  data-trail
                  style={{ opacity: v.trailOpacity + 0.25 }}
                />
                <span className="lane__finish" aria-hidden="true" />
                <span className="lane__snail" data-snailmark>
                  <SnailMark id={run.snail.id} size={59} shell={run.snail.shell} />
                </span>
              </span>
              <span className="lane__dist">
                <span data-dist>0.0</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="track__foot">
        <span className="track__foot-note">
          Sorted by position · tap a snail to back it · distances honest to 0.1 cm
        </span>
        <span className="track__foot-rule" aria-hidden="true" />
      </div>
    </div>
  )
}
