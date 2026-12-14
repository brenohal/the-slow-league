import { Fragment, useMemo } from 'react'
import { Link } from '../router'
import { useHeatClock } from '../hooks'
import { CYCLE_MS, formatTime, heatNumber } from '../engine/race'
import { recentResults, recordBook } from '../engine/archive'
import { heatPath } from '../lib/heatLink'
import { PageHead } from '../components/PageHead'
import { RecordBook } from '../components/RecordBook'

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
      <PageHead
        title={
          <>
            Every heat,
            <br />
            to the hundredth.
          </>
        }
        standfirst={
          <>
            Drawn from the clock, so the page is the same on every device. Nothing
            is stored, and all of it has already happened.
          </>
        }
        folio="The record book"
        note="Seven hundred and twenty heats to the day, and every one of them replayed from its own number."
        links={
          <Link className="textlink" to="/today">
            The day&rsquo;s report
          </Link>
        }
      />

      <RecordBook
        id="records-h"
        heading="Records"
        note="Last 720 heats · course 100 cm"
        lead={{
          value: formatTime(book.courseRecord.time),
          caption: (
            <>
              Course record, taken by{' '}
              <Link to={`/snail/${book.courseRecord.winner.id}`}>
                {book.courseRecord.winner.name}
              </Link>
              .
            </>
          ),
          meta: `${book.courseRecord.winner.house} · heat ${heatNumber(book.courseRecord.bucket)} · ${dayOf(book.courseRecord.bucket * CYCLE_MS)}`,
        }}
        rows={[
          {
            label: 'Most successful',
            value: book.mostWins.wins,
            who: (
              <Link to={`/snail/${book.mostWins.snail.id}`}>{book.mostWins.snail.name}</Link>
            ),
            note: 'Wins in the window, which is a season of sorts.',
          },
          {
            label: 'Reached the leaf',
            value: book.totalFinishers,
            who: 'Snails, in 720 heats',
            note: `${book.totalFinishers} of ${720 * 12} possible. Rarity is the point.`,
          },
          {
            label: 'Least convincing victory',
            value: formatTime(book.leastConvincing.time),
            who: (
              <Link to={`/snail/${book.leastConvincing.winner.id}`}>
                {book.leastConvincing.winner.name}
              </Link>
            ),
            note: `Heat ${heatNumber(book.leastConvincing.bucket)}, ${dayOf(book.leastConvincing.bucket * CYCLE_MS)}. A win is a win.`,
          },
        ]}
      />

      <section className="wrap heatsheet" aria-labelledby="recent-h">
        <div className="sectionhead">
          <h2 id="recent-h">Recent heats</h2>
          <span className="sectionhead__note">Newest first · {rows.length} shown</span>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Heat</th>
              <th scope="col">Winner</th>
              <th scope="col" className="col-desk">
                House
              </th>
              <th scope="col" className="col-desk">
                Gate
              </th>
              <th scope="col" className="ta-r">
                Time
              </th>
              <th scope="col" className="ta-r col-desk">
                Leaf
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const day = dayOf(row.startsAt)
              const previous = index > 0 ? dayOf(rows[index - 1].startsAt) : null
              return (
                <Fragment key={row.bucket}>
                  {/* The ledger keeps the date even when the gate column is
                      dropped on a phone: a run of heats crosses midnight. */}
                  {day !== previous ? (
                    <tr className="dayrule">
                      <td colSpan={6}>{day}</td>
                    </tr>
                  ) : null}
                  <tr>
                    <td>
                      <Link
                        className="heatlink"
                        to={heatPath({ number: row.number, startsAt: row.startsAt })}
                        aria-label={`Heat ${row.number}, its own page`}
                      >
                        {row.number}
                      </Link>
                      <span className="gate">{timeOfDay(row.startsAt)}</span>
                    </td>
                    <td>
                      <Link className="rowlink" to={`/snail/${row.winnerId}`}>
                        {row.winnerName}
                      </Link>
                      <span className="house winner-house">{row.winnerHouse}</span>
                    </td>
                    <td className="col-desk house-cell">{row.winnerHouse}</td>
                    <td className="col-desk gate-cell">
                      <span className="num">{timeOfDay(row.startsAt)}</span>
                    </td>
                    <td className="num ta-r">{formatTime(row.winningTime)}</td>
                    <td className="num ta-r col-desk">{row.finishers}</td>
                  </tr>
                </Fragment>
              )
            })}
          </tbody>
        </table>

        <p className="heatsheet__note">
          A heat runs every two minutes, 720 times a day. The record book covers
          the last twenty-four hours. Older results remain true, but the league has
          no plans to publish them.
        </p>
      </section>
    </>
  )
}
