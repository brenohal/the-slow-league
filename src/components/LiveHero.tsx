import { useEffect, useRef } from 'react'
import { LiveValue } from '../hooks'
import { RACE_MS, formatLive, formatTime, type Heat } from '../engine/race'
import { nameOf, snapshotFor, subscribeSnapshot, surname } from '../lib/liveStore'
import { tickAt } from '../engine/clock'
import { nextGate } from '../lib/stable'
import { StableBand } from './Stable'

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
 * The front door.
 *
 * One kicker, one headline that names who is in front, one line on what a look
 * buys, and one action in the band beneath: the visitor's snail and the day's
 * card. The band lives inside the hero so the live page's own layout still sees
 * a single item and the race keeps its columns.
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
            ? `${formatTime(heat.winningTime)} over one hundred centimetres. ${heat.finishers.length} of twelve reached the leaf. The gate opens again at ${gateAt}.`
            : 'Twelve snails, one hundred centimetres, ninety seconds of considered movement. One heat costs you a look and a minute and a half.'}
        </p>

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
      </div>

      <div className="hero__band" aria-label="Your snail and today's card">
        <StableBand />
      </div>
    </section>
  )
}
