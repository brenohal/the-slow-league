import { useEffect, useMemo, useRef } from 'react'
import { SPLIT_MARKS, gapText, snapshotFor } from '../lib/liveStore'
import { coveredCm, formatCm, formatTime, splitTime, type Heat, type Run } from '../engine/race'
import { subscribeTick, tickAt, type Tick } from '../engine/clock'
import { Lettuce, SnailMark } from './SnailMark'
import { getSnail } from '../data/snails'

interface Props {
  heat: Heat
  selectedId: string
  over: boolean
  onSelect: (id: string) => void
  onBack: (id: string) => void
  backedId: string | null
  /** A clock the page drives, for a finished heat. */
  clock?: () => Tick
}

/**
 * Trackside. One runner, large, with the marks ticking past underneath and the
 * rest of the field in a strip. Arrow keys or a swipe move between runners.
 */
export function Trackside({ heat, selectedId, over, onSelect, onBack, backedId, clock }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const snailRef = useRef<HTMLSpanElement>(null)
  const trailRef = useRef<HTMLSpanElement>(null)
  const distRef = useRef<HTMLSpanElement>(null)
  const gapRef = useRef<HTMLSpanElement>(null)
  const marksRef = useRef<Map<number, HTMLElement>>(new Map())
  const stripRef = useRef<HTMLUListElement>(null)

  const run: Run = useMemo(
    () => heat.runs.find((r) => r.snail.id === selectedId) ?? heat.runs[0],
    [heat, selectedId],
  )
  const snail = getSnail(run.snail.id)

  const splitTimes = useMemo(() => {
    const out = new Map<number, number | null>()
    for (const mark of SPLIT_MARKS) out.set(mark, splitTime(run.profile, mark / 100))
    return out
  }, [run])

  const step = (direction: number) => {
    const snap = snapshotFor(heat, clock ? clock() : tickAt(Date.now()))
    const index = snap.order.findIndex((row) => row.id === run.snail.id)
    if (index < 0) return
    const next = (index + direction + snap.order.length) % snap.order.length
    onSelect(snap.order[next].id)
  }

  // Arrow keys move between runners, in the order they currently stand.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      event.preventDefault()
      step(event.key === 'ArrowRight' ? 1 : -1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Swipe, for thumbs.
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    let startX: number | null = null
    const start = (event: TouchEvent) => {
      startX = event.touches[0]?.clientX ?? null
    }
    const end = (event: TouchEvent) => {
      if (startX == null) return
      const x = event.changedTouches[0]?.clientX ?? startX
      const dx = x - startX
      startX = null
      if (Math.abs(dx) < 44) return
      step(dx < 0 ? 1 : -1)
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchend', end, { passive: true })
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchend', end)
    }
  })

  useEffect(() => {
    const marks = new Map<number, HTMLElement>()
    rootRef.current?.querySelectorAll<HTMLElement>('[data-mark]').forEach((el) => {
      marks.set(Number(el.dataset.mark), el)
    })
    marksRef.current = marks

    const write = (tick: Tick) => {
      const snap = snapshotFor(heat, tick)
      const row = snap.byId.get(run.snail.id)
      const p = row?.progress ?? 0
      if (snailRef.current) snailRef.current.style.setProperty('--p', p.toFixed(4))
      if (trailRef.current) trailRef.current.style.transform = `scaleX(${p.toFixed(4)})`
      if (distRef.current) distRef.current.textContent = formatCm(coveredCm(p))
      if (gapRef.current) gapRef.current.textContent = gapText(snap, run.snail.id)

      for (const mark of SPLIT_MARKS) {
        const el = marks.get(mark)
        if (!el) continue
        const passed = p >= mark / 100 - 1e-9
        el.classList.toggle('is-passed', passed)
        const time = el.querySelector('[data-marktime]')
        if (time) {
          const t = splitTimes.get(mark)
          time.textContent = passed && t != null ? formatTime(t) : '—'
        }
      }

      const strip = stripRef.current
      if (strip) {
        for (const li of Array.from(strip.querySelectorAll<HTMLElement>('[data-strip]'))) {
          const entry = snap.byId.get(li.dataset.strip as string)
          if (!entry) continue
          const cm = li.querySelector('[data-stripcm]')
          const rank = li.querySelector('[data-striprow]')
          if (cm) cm.textContent = formatCm(coveredCm(entry.progress))
          if (rank) rank.textContent = String(entry.rank)
        }
      }
    }

    if (clock) {
      let raf = 0
      const loop = () => {
        raf = requestAnimationFrame(loop)
        write(clock())
      }
      loop()
      return () => cancelAnimationFrame(raf)
    }

    write(tickAt(Date.now()))
    return subscribeTick(write)
  }, [heat, run, splitTimes, clock])

  const others = heat.runs.filter((r) => r.snail.id !== run.snail.id)

  return (
    <div className="trackside" ref={rootRef} role="region" aria-label="Trackside camera">
      <div className="trackside__head">
        <span className="kicker">
          Lane {String(run.lane).padStart(2, '0')} · {snail?.house}
        </span>
        <span className="kicker trackside__hint">Arrow keys or swipe</span>
      </div>

      <div className="trackside__name-row">
        <h2 className="trackside__name display">{snail?.name}</h2>
        <div className="trackside__read">
          <span className="trackside__dist num">
            <span ref={distRef}>0.0</span>
            <span className="unit"> cm</span>
          </span>
          <span className="trackside__gap num" ref={gapRef}>
            leads
          </span>
        </div>
      </div>

      <div className="trackside__stage">
        <span className="trackside__rail" aria-hidden="true" />
        <span className="trackside__trail" ref={trailRef} aria-hidden="true" />
        <span className="trackside__snail" ref={snailRef}>
          <SnailMark id={run.snail.id} size={150} shell={run.snail.shell} />
        </span>
        <span className="trackside__leaf" aria-hidden="true">
          <Lettuce size={30} />
        </span>
      </div>

      <ol className="splits">
        {SPLIT_MARKS.map((mark) => (
          <li className="split" data-mark={mark} key={mark}>
            <span className="split__cm num">{mark}</span>
            <span className="split__unit">cm</span>
            <span className="split__time num" data-marktime>
              —
            </span>
          </li>
        ))}
      </ol>

      <ul className="strip" ref={stripRef} aria-label="The rest of the field">
        {others.map((other) => {
          const entry = getSnail(other.snail.id)
          return (
            <li key={other.snail.id} data-strip={other.snail.id}>
              <button
                type="button"
                className={`strip__btn${backedId === other.snail.id ? ' is-backed' : ''}`}
                onClick={() => onSelect(other.snail.id)}
                aria-label={`Watch ${entry?.name}`}
              >
                <span className="strip__rank num" data-striprow>
                  ·
                </span>
                <span className="strip__mark">
                  <SnailMark id={other.snail.id} size={22} shell={other.snail.shell} />
                </span>
                <span className="strip__name">{entry?.name}</span>
                <span className="strip__cm num">
                  <span data-stripcm>0.0</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        className={`trackside__back${backedId === run.snail.id ? ' is-on' : ''}`}
        onClick={() => onBack(run.snail.id)}
        aria-pressed={backedId === run.snail.id}
      >
        {backedId === run.snail.id ? 'Your ticket is on this snail' : `Back ${snail?.name}`}
      </button>

      {over ? <p className="trackside__over">Heat complete. The gate opens again shortly.</p> : null}
    </div>
  )
}
