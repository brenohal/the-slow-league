import { useMemo } from 'react'
import { Link } from '../router'
import { useHeatClock } from '../hooks'
import { CYCLE_MS, formatTime, heatNumber } from '../engine/race'
import { recentResults, recordBook } from '../engine/archive'
import { heatPath } from '../lib/heatLink'

function timeOfDay(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function dayOf(ms: number): string {
  return new Date(ms).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function Archive() {
  const clock = useHeatClock()
  const bucket = clock.bucket
  const rows = useMemo(() => recentResults(bucket, 18), [bucket])
  const book = useMemo(() => recordBook(bucket, 720), [bucket])

  return (
    <>
      <section className="page-head wrap">
        <p className="kicker">
          The record book <span className="dot-sep" aria-hidden="true" /> 720 heats to the day
        </p>
        <h1 className="display page-title">
          Every heat,
          <br />
          to the hundredth.
        </h1>
        <p className="lede">
          Drawn from the clock, so the page is the same on every device. Nothing is
          stored, and all of it has already happened.
        </p>
        <p>
          <Link className="textlink" to="/today">
            The day&rsquo;s report
          </Link>
        </p>
      </section>

      <section className="wrap records" aria-labelledby="records-h">
        <div className="rule-label">
          <h2 className="rule-label__text" id="records-h">
            Records, last 720 heats
          </h2>
          <span className="rule-label__note">Course: 100 cm, garden wall</span>
        </div>

        <div className="records__grid">
          <article className="recordcard recordcard--lead">
            <span className="kicker">Course record</span>
            <p className="recordcard__value num">{formatTime(book.courseRecord.time)}</p>
            <p className="recordcard__name">
              <Link to={`/snail/${book.courseRecord.winner.id}`}>
                {book.courseRecord.winner.name}
              </Link>
            </p>
            <p className="recordcard__note">
              {book.courseRecord.winner.house} · heat {heatNumber(book.courseRecord.bucket)},{' '}
              {dayOf(book.courseRecord.bucket * CYCLE_MS)}
            </p>
          </article>

          <article className="recordcard">
            <span className="kicker">Most successful</span>
            <p className="recordcard__value num">{book.mostWins.wins}</p>
            <p className="recordcard__name">
              <Link to={`/snail/${book.mostWins.snail.id}`}>{book.mostWins.snail.name}</Link>
            </p>
            <p className="recordcard__note">wins in the window, which is a season of sorts.</p>
          </article>

          <article className="recordcard">
            <span className="kicker">Reached the leaf</span>
            <p className="recordcard__value num">{book.totalFinishers}</p>
            <p className="recordcard__name">snails, in 720 heats</p>
            <p className="recordcard__note">
              {book.totalFinishers} of {720 * 12} possible. Rarity is the point.
            </p>
          </article>

          <article className="recordcard">
            <span className="kicker">Least convincing victory</span>
            <p className="recordcard__value num">{formatTime(book.leastConvincing.time)}</p>
            <p className="recordcard__name">
              <Link to={`/snail/${book.leastConvincing.winner.id}`}>
                {book.leastConvincing.winner.name}
              </Link>
            </p>
            <p className="recordcard__note">
              Heat {heatNumber(book.leastConvincing.bucket)}, {dayOf(book.leastConvincing.bucket * CYCLE_MS)}.
              A win is a win.
            </p>
          </article>
        </div>
      </section>

      <section className="wrap archive-table" aria-labelledby="recent-h">
        <div className="rule-label">
          <h2 className="rule-label__text" id="recent-h">
            Recent heats
          </h2>
          <span className="rule-label__note">Newest first · {rows.length} shown</span>
        </div>

        <table className="data-table data-table--archive">
          <thead>
            <tr>
              <th scope="col">Heat</th>
              <th scope="col">Gate</th>
              <th scope="col">Winner</th>
              <th scope="col" className="ta-r">
                Time
              </th>
              <th scope="col" className="ta-r col-leaf">
                Leaf
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.bucket}>
                <td className="num heatno">
                  <Link
                    className="heatlink"
                    to={heatPath({ number: row.number, startsAt: row.startsAt })}
                    aria-label={`Heat ${row.number}, its own page`}
                  >
                    {row.number}
                  </Link>
                </td>
                <td className="num gated">
                  {timeOfDay(row.startsAt)}
                  <span className="daylabel">{dayOf(row.startsAt)}</span>
                </td>
                <td>
                  <Link className="rowlink" to={`/snail/${row.winnerId}`}>
                    {row.winnerName}
                  </Link>
                  <span className="house">{row.winnerHouse}</span>
                </td>
                <td className="num ta-r" data-leaf={row.finishers}>
                  {formatTime(row.winningTime)}
                </td>
                <td className="num ta-r col-leaf">{row.finishers}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="archive-note">
          A heat runs every two minutes, 720 times a day. The record book covers
          the last twenty-four hours. Older results remain true, but the league has
          no plans to publish them.
        </p>
      </section>
    </>
  )
}
