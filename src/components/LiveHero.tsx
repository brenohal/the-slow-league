import { useEffect, useRef } from 'react'
import { formatTime, type Heat } from '../engine/race'
import { nameOf, snapshotFor, subscribeSnapshot, surname } from '../lib/liveStore'
import { tickAt } from '../engine/clock'
import { nextGate } from '../lib/stable'

/**
 * The lead, written by the same snapshot as the track. Only the text node is
 * replaced, and the line never wraps, so a change of leader cannot move the
 * page.
 */
function HeroTitle({ heat, over }: { heat: Heat; over: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const fallback = over
    ? surname(nameOf(heat.winnerId))
    : surname(nameOf(snapshotFor(heat, tickAt(Date.now())).leader.id))

  useEffect(() => {
    if (over) return
    return subscribeSnapshot(heat, (snap) => {
      const next = surname(nameOf(snap.leader.id))
      if (ref.current && ref.current.textContent !== next) ref.current.textContent = next
    })
  }, [heat, over])

  return <span ref={ref}>{fallback}</span>
}

/**
 * The front door: one name, one sentence, one line of small print. The race
 * starts immediately under it. The entry form waits at the foot of the page,
 * because the race is the product, not the sign-up.
 */
export function LiveHero({ heat, over, date }: { heat: Heat; over: boolean; date: string }) {
  const gate = nextGate(Date.now())
  const gateAt = new Date(gate.startsAt).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <section className="hero">
      <div className="hero__lead">
        <h1 className="hero__title display">
          <HeroTitle heat={heat} over={over} /> {over ? 'wins' : 'leads'}
          <span className="hero__stop">.</span>
        </h1>

        <p className="hero__dateline">
          <span className="num">Heat {heat.number} of 720</span>
          <span className="dot-sep" aria-hidden="true" />
          <span>{date}</span>
          <span className="dot-sep" aria-hidden="true" />
          <span>Garden wall, England</span>
        </p>

        <p className="hero__standfirst">
          {over
            ? `${formatTime(heat.winningTime)} over one hundred centimetres. ${heat.finishers.length} of twelve reached the leaf. The gate opens again at ${gateAt}.`
            : 'Twelve snails, one hundred centimetres, ninety seconds of considered movement. One heat costs you a look and a minute and a half.'}
        </p>
      </div>
    </section>
  )
}
