import { useEffect, useRef } from 'react'
import { formatTime, type Heat } from '../engine/race'
import { nameOf, snapshotFor, subscribeSnapshot, surname } from '../lib/liveStore'
import { tickAt } from '../engine/clock'
import { tickerLine } from '../lib/ticker'

function clockLabel(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

/** The sticky line, written by the same snapshot as the headline. */
function TickerLine({ heat, over }: { heat: Heat; over: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    return subscribeSnapshot(heat, (snap) => {
      const el = ref.current
      if (!el) return
      if (over) {
        el.textContent = `${surname(nameOf(heat.winnerId)).toUpperCase()} WINS · ${formatTime(heat.winningTime)}`
        return
      }
      el.textContent = tickerLine(snap)
    })
  }, [heat, over])
  return (
    <span className="tickerbar__line" ref={ref}>
      {heat.events[0].text}
    </span>
  )
}

/** The live band under the masthead. */
export function TickerBar({ heat, over, date }: { heat: Heat; over: boolean; date?: string }) {
  return (
    <div className="tickerbar">
      <div className="wrap tickerbar__inner">
        <span className={`live-pill${over ? ' live-pill--over' : ''}`}>
          <span className="live-dot" aria-hidden="true" />
          {over ? 'Result' : 'Live'}
        </span>
        <TickerLine heat={heat} over={over} />
        <span className="tickerbar__meta">
          Heat {heat.number} · {date ? `${date} · ` : ''}
          {clockLabel(heat.startsAt)}
        </span>
      </div>
    </div>
  )
}

/** The caption inside the track header: the same snapshot, the same leader. */
export function TrackNote({ heat, over }: { heat: Heat; over: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    return subscribeSnapshot(heat, (snap) => {
      const el = ref.current
      if (!el || over) return
      el.textContent = `${nameOf(snap.leader.id)} leads · going damp · 14°C`
    })
  }, [heat, over])
  return (
    <span className="sectionhead__note" ref={ref}>
      {`${nameOf(snapshotFor(heat, tickAt(Date.now())).leader.id)} leads · going damp · 14°C`}
    </span>
  )
}
