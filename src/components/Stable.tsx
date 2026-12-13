import { useState } from 'react'
import { Link } from '../router'
import { LiveValue, useHeatClock } from '../hooks'
import { RACE_MS, formatLive, formatTime } from '../engine/race'
import { SNAILS, getSnail, type Snail } from '../data/snails'
import { SnailMark } from './SnailMark'
import {
  adopt,
  cardFor,
  makeCard,
  nextGate,
  nextMidnight,
  record,
  setStable,
  settle,
  streak,
  useStable,
  type CardResult,
  type Stable,
} from '../lib/stable'

function timeOfDay(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function last(name: string): string {
  const space = name.lastIndexOf(' ')
  return space > 0 ? name.slice(space + 1) : name
}

/** "4 h 12 m" to midnight, or "12 m" in the last hour. */
function untilMidnight(ms: number): string {
  const left = Math.max(0, ms)
  const hours = Math.floor(left / 3_600_000)
  const minutes = Math.floor((left % 3_600_000) / 60_000)
  return hours > 0 ? `${hours} h ${minutes} m` : `${minutes} m`
}

const RESULT_WORD: Record<CardResult, string> = { won: 'Won', lost: 'Lost' }

/**
 * The front door's one action, in one slot.
 *
 * With no snail it is the entry list: twelve printed entries, pick one. With a
 * snail it is the day: the run of days, the card, and when the next one opens.
 * Nothing here implies an account, because there is none.
 */
export function StableBand() {
  const stable = useStable()
  const mine = stable.snailId ? getSnail(stable.snailId) : null
  return mine ? <MyDay stable={stable} mine={mine} /> : <Adopt stable={stable} />
}

function Adopt({ stable }: { stable: Stable }) {
  const [open, setOpen] = useState(true)
  const [pick, setPick] = useState(SNAILS[0].id)

  if (!open) {
    return (
      <section className="stable stable--bare" aria-label="Your snail">
        <p className="stable__line">No snail of yours yet. The field runs either way.</p>
        <button type="button" className="textbtn" onClick={() => setOpen(true)}>
          Choose a snail
        </button>
      </section>
    )
  }

  return (
    <section className="stable" aria-labelledby="adopt-h">
      <div className="stable__head">
        <h2 className="kicker" id="adopt-h">
          No snail of yours
        </h2>
        <span className="kicker">Twelve entered</span>
      </div>
      <p className="stable__lede">
        Choose one. It is yours on this device: no account, no email, nothing to
        confirm. It stays in this browser and leaves with the cache.
      </p>
      <ul className="field12">
        {SNAILS.map((snail) => (
          <li key={snail.id}>
            <button
              type="button"
              className={`field12__btn${pick === snail.id ? ' is-on' : ''}`}
              aria-pressed={pick === snail.id}
              onClick={() => setPick(snail.id)}
            >
              <SnailMark id={snail.id} size={26} shell={snail.shell} />
              <span className="field12__name">{last(snail.name)}</span>
              <span className="field12__house">{snail.house}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="stable__actions">
        <button
          type="button"
          className="btn"
          onClick={() => setStable(adopt(stable, pick))}
        >
          Make {last(SNAILS.find((s) => s.id === pick)!.name)} yours
        </button>
        <button type="button" className="textbtn" onClick={() => setOpen(false)}>
          Not now
        </button>
      </div>
    </section>
  )
}

function MyDay({ stable, mine }: { stable: Stable; mine: Snail }) {
  const clock = useHeatClock()
  const now = Date.now()
  const card = cardFor(stable, now)
  const settled = card ? settle(card, now) : null
  const run = streak(stable.cards, now)
  const tally = record(stable.cards, now)
  const gate = nextGate(now)
  const [pick, setPick] = useState(mine.id)
  const backed = card ? getSnail(card.snailId) : null

  return (
    <section className="stable" aria-labelledby="stable-h">
      <h2 className="sr-only" id="stable-h">
        Your snail and today&rsquo;s card
      </h2>

      <div className="stable__run">
        <p className="stable__mine">
          <SnailMark id={mine.id} size={22} shell={mine.shell} />
          <Link to={`/snail/${mine.id}`} className="stable__minename">
            {mine.name}
          </Link>
          <span className="stable__house">{mine.house}</span>
        </p>
        {run > 0 ? (
          <p className="stable__streak">
            <span className="stable__n display num">{run}</span>
            <span className="stable__streaktext">
              {run === 1 ? 'day running' : 'days running'}
            </span>
          </p>
        ) : (
          <p className="stable__streak stable__streak--none">
            <span className="stable__streaktext">No run yet. One card starts it.</span>
          </p>
        )}
        <p className="stable__record">
          {tally.made === 0
            ? 'No card torn yet.'
            : `${tally.wins} of ${tally.made} cards have won.`}{' '}
          {tally.lastFive.length > 0 ? (
            <span
              className="stable__dots"
              aria-label={`Last ${tally.lastFive.length}: ${tally.lastFive
                .map((result) => RESULT_WORD[result].toLowerCase())
                .join(', ')}`}
            >
              {tally.lastFive.map((result, index) => (
                <span
                  key={index}
                  className={`stable__dot${result === 'won' ? ' is-won' : ''}`}
                />
              ))}
            </span>
          ) : null}
        </p>
      </div>

      <div className="stable__card">
        {card == null ? (
          <>
            <div className="stable__head">
              <p className="kicker">
                Today&rsquo;s card · heat {gate.number} · gate {timeOfDay(gate.startsAt)}
              </p>
              <span className="kicker">Free · one a day</span>
            </div>
            <p className="stable__lede">
              Back one snail in that heat. The card settles itself when the flag
              falls; come back and it will tell you.
            </p>
            <ul className="field12 field12--tight">
              {SNAILS.map((snail) => (
                <li key={snail.id}>
                  <button
                    type="button"
                    className={`field12__btn${pick === snail.id ? ' is-on' : ''}`}
                    aria-pressed={pick === snail.id}
                    aria-label={`Back ${snail.name}`}
                    onClick={() => setPick(snail.id)}
                  >
                    <SnailMark id={snail.id} size={22} shell={snail.shell} />
                    <span className="field12__name">{last(snail.name)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="stable__actions">
              <button
                type="button"
                className="btn"
                onClick={() => setStable(makeCard(stable, Date.now(), pick))}
              >
                Tear the card
              </button>
              <span className="stable__note">Kept on this device.</span>
            </div>
          </>
        ) : (
          <>
            <div className="stable__head">
              <p className="kicker">
                Your card · heat {card.number} · gate {timeOfDay(card.startsAt)}
              </p>
              <span className="kicker">
                {settled ? RESULT_WORD[settled.result] : 'Running'}
              </span>
            </div>
            <p className="stable__backed display">{backed?.name ?? 'A snail'}</p>
            {settled ? (
              <p className="stable__lede">
                {getSnail(settled.winnerId)?.name ?? 'Another snail'} took heat{' '}
                {card.number} in {formatTime(settled.winningTime)}.{' '}
                {settled.result === 'won'
                  ? 'Your card is paid.'
                  : 'Your card is spent.'}
              </p>
            ) : (
              <p className="stable__lede">
                The flag falls in{' '}
                <LiveValue
                  className="num"
                  render={(tick) =>
                    formatLive(
                      Math.max(0, (card.startsAt + RACE_MS - tick.now) / 1000),
                    )
                  }
                  srLabel="Time to the flag"
                />
                . Nothing else to do; it settles itself.
              </p>
            )}
          </>
        )}

        <p className="stable__next">
          The next heat gates at {timeOfDay(gate.startsAt)}. Your next card opens
          at midnight UTC, in{' '}
          <LiveValue
            className="num"
            render={(tick) => untilMidnight(nextMidnight(tick.now) - tick.now)}
            srLabel="Time to the next card"
          />
          .
        </p>
        <span className="sr-only" aria-live="polite">
          {clock.phase}
        </span>
      </div>
    </section>
  )
}
