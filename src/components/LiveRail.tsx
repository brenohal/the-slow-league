import { useEffect, useRef } from 'react'
import { Link } from '../router'
import { LiveValue } from '../hooks'
import { RACE_MS, coveredCm, crowdAt, formatCm, formatLive, gapCm, type Heat } from '../engine/race'
import { getSnail } from '../data/snails'
import { nameOf, serialFor, snapshotFor, subscribeSnapshot, surname } from '../lib/liveStore'
import { tickAt } from '../engine/clock'
import type { TicketPick } from './Ticket'

function num(n: number): string {
  return Math.round(n).toLocaleString('en-GB')
}

function clockLabel(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

/** The leader, read from the same snapshot as the headline and the track. */
function LeaderCard({ heat }: { heat: Heat }) {
  const nameRef = useRef<HTMLParagraphElement>(null)
  const laneRef = useRef<HTMLSpanElement>(null)
  const cmRef = useRef<HTMLSpanElement>(null)
  const gapRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    return subscribeSnapshot(heat, (snap) => {
      const lead = snap.leader
      const name = nameOf(lead.id)
      if (nameRef.current && nameRef.current.textContent !== name) {
        nameRef.current.textContent = name
      }
      if (laneRef.current) laneRef.current.textContent = String(lead.lane).padStart(2, '0')
      if (cmRef.current) cmRef.current.textContent = formatCm(coveredCm(lead.progress))
      if (gapRef.current) {
        const second = snap.second
        if (!second) {
          gapRef.current.textContent = 'Unchallenged'
        } else if (lead.progress >= 1) {
          gapRef.current.textContent =
            second.progress >= 1
              ? 'Second at the leaf'
              : `${gapCm(lead.progress, second.progress).toFixed(1)} cm clear of ${surname(nameOf(second.id))}`
        } else {
          gapRef.current.textContent = `${gapCm(lead.progress, second.progress).toFixed(1)} cm clear of ${surname(nameOf(second.id))}`
        }
      }
    })
  }, [heat])

  const first = snapshotFor(heat, tickAt(Date.now())).leader

  return (
    <section className="card card--leader" aria-labelledby="lead-h">
      <div className="card__head">
        <h2 className="kicker" id="lead-h">
          Leading
        </h2>
        <span className="kicker">
          Lane <span className="num" ref={laneRef}>{String(first.lane).padStart(2, '0')}</span>
        </span>
      </div>
      <p className="card__name display" ref={nameRef}>
        {nameOf(first.id)}
      </p>
      <p className="card__read">
        <span className="card__value num" ref={cmRef}>
          {formatCm(coveredCm(first.progress))}
        </span>
        <span className="unit">cm covered</span>
      </p>
      <p className="card__note" ref={gapRef}>
        {first.rank === 1 ? 'Leading' : ''}
      </p>
      <p className="card__note">
        <LiveValue
          render={(t) => num(crowdAt(heat.attendancePeak, Math.min(t.elapsed, RACE_MS) / 1000))}
          srLabel="Crowd in attendance"
        />{' '}
        in attendance
      </p>
    </section>
  )
}

export interface RailRecord {
  wins: number
  total: number
  /** Oldest first; `null` is a heat not backed. */
  dots: (boolean | null)[]
}

/**
 * The notebook. On a phone it sits under the race as two compact rows; on a
 * desk screen it is the rail beside the track. The leader, the ticket and the
 * next heat only — nothing that the track already says.
 */
export function LiveRail({
  heat,
  nextHeat,
  record,
  pick,
  onOpenTicket,
  onJump,
}: {
  heat: Heat
  nextHeat: Heat
  record: RailRecord
  pick: TicketPick | null
  onOpenTicket: () => void
  onJump: () => void
}) {
  const snail = pick ? getSnail(pick.id) : null

  return (
    <aside className="notebook" aria-label="The notebook">
      <LeaderCard heat={heat} />

      <div className="notebook__pair">
        <section className="card" aria-labelledby="ticket-h">
          <div className="card__head">
            <h2 className="kicker" id="ticket-h">
              Your ticket
            </h2>
            <span className="kicker">Local only</span>
          </div>
          <p className="card__value num">
            {record.total === 0 ? 'No picks' : `${record.wins} of ${record.total}`}
          </p>
          <div className="record__dots" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, i) => {
              const dot = record.dots[i]
              return (
                <span
                  className={`dot${dot === true ? ' dot--won' : dot === false ? ' dot--lost' : ''}`}
                  key={i}
                />
              )
            })}
          </div>
          <p className="card__note">
            {pick && snail ? (
              <>
                {snail.name} · lane {String(pick.lane).padStart(2, '0')} ·{' '}
                <span className="num">{serialFor(heat.number, pick.lane)}</span>
              </>
            ) : (
              'Tap a snail on the track to tear off a ticket.'
            )}
          </p>
          {pick ? (
            <button type="button" className="textbtn" onClick={onOpenTicket}>
              Open the ticket
            </button>
          ) : null}
        </section>

        <section className="card" aria-labelledby="next-h">
          <div className="card__head">
            <h2 className="kicker" id="next-h">
              Next heat
            </h2>
            <span className="kicker num">No. {nextHeat.number}</span>
          </div>
          <p className="card__value num">
            <LiveValue render={(t) => formatLive(t.nextIn / 1000)} srLabel="Next heat countdown" />
          </p>
          <p className="card__note">Gate at {clockLabel(nextHeat.startsAt)}. Twelve snails, unchanged.</p>
          <button type="button" className="btn btn--wide" onClick={onJump}>
            Go to the gate
          </button>
        </section>
      </div>

      <nav className="notebook__links" aria-label="Elsewhere">
        <Link to="/today">The day&rsquo;s report</Link>
        <Link to="/archive">The record book</Link>
        <Link to="/about">The rules</Link>
      </nav>
    </aside>
  )
}
