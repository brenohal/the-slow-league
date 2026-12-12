import { useEffect, useRef } from 'react'
import { LiveValue } from '../hooks'
import { RACE_MS, formatLive, formatTime, type Heat } from '../engine/race'
import { nameOf, snapshotFor, subscribeSnapshot, surname } from '../lib/liveStore'
import { tickAt } from '../engine/clock'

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
 * The hero: one kicker line, one headline, one short standfirst. The clock
 * figures sit at the right on a desk screen only; the masthead already carries
 * the race clock on a phone.
 */
export function LiveHero({ heat, over, date }: { heat: Heat; over: boolean; date: string }) {
  return (
    <section className="hero">
      <div className="hero__lead">
        <p className="kicker hero__kicker">
          <span>Heat {heat.number} of 720</span>
          <span className="dot-sep" aria-hidden="true" />
          <span>{date}</span>
          <span className="dot-sep" aria-hidden="true" />
          <span>Garden wall, England</span>
        </p>

        <h1 className="hero__title display">
          <HeroTitle heat={heat} over={over} /> {over ? 'wins' : 'leads'}
          <span className="hero__stop">.</span>
        </h1>

        <p className="hero__standfirst">
          {over
            ? `${formatTime(heat.winningTime)} over one hundred centimetres. ${heat.finishers.length} of twelve reached the leaf.`
            : 'Twelve snails. One hundred centimetres. Ninety seconds.'}
        </p>
      </div>

      <dl className="hero__figs">
        <div>
          <dt className="kicker">Race clock</dt>
          <dd className="hero__fig num">
            <LiveValue
              render={(t) => formatLive(Math.min(t.elapsed, RACE_MS) / 1000)}
              srLabel="Race clock"
            />
          </dd>
        </div>
        <div>
          <dt className="kicker">To the leaf</dt>
          <dd className="hero__fig num">
            <LiveValue
              render={(t) =>
                t.elapsed >= RACE_MS ? '0:00.0' : formatLive((RACE_MS - t.elapsed) / 1000)
              }
              srLabel="Time to the leaf"
            />
          </dd>
        </div>
      </dl>
    </section>
  )
}
