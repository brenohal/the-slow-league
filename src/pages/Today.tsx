import { useMemo } from 'react'
import { Link } from '../router'
import { useHeatClock } from '../hooks'
import { formatTime } from '../engine/race'
import { recentResults } from '../engine/archive'
import { dayHeat, dayReport } from '../engine/day'
import { heatPath } from '../lib/heatLink'

function timeOfDay(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function longDay(ms: number): string {
  return new Date(ms).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function seconds(margin: number | null): string {
  return margin == null ? '—' : `${margin.toFixed(2)} s`
}

/**
 * The day's report.
 *
 * One card for the day, then the heats that made it. Every number comes from
 * the pace draw the rest of the site uses, so a heat printed here is the heat
 * its own page prints. The day is the UTC day, because the clock is the
 * referee.
 */
export function Today() {
  const clock = useHeatClock()
  const report = useMemo(() => dayReport(Date.now()), [clock.bucket, clock.phase])

  const today = useMemo(
    () =>
      recentResults(clock.bucket, 48)
        .filter((row) => row.startsAt >= report.dayStart)
        .slice(0, 12),
    [clock.bucket, report.dayStart],
  )

  const fastest = report.fastest
  const closest = report.closest

  return (
    <>
      <section className="page-head wrap">
        <p className="kicker">
          The day&rsquo;s report <span className="dot-sep" aria-hidden="true" />{' '}
          {report.heatsRun} of 720 heats <span className="dot-sep" aria-hidden="true" />{' '}
          {longDay(report.dayStart)}
        </p>
        <h1 className="display page-title">
          The day,
          <br />
          so far.
        </h1>
        <p className="lede">
          Every heat of the day, counted. Nothing is stored: the page reads the
          clock, draws the pace again, and says what happened.
        </p>
      </section>

      {report.heatsRun === 0 ? (
        <section className="wrap">
          <p className="lede">
            No flag has fallen today. Heat 1 finishes at 00:01:30 UTC. Until then
            there is nothing to report but the gate.
          </p>
          <p>
            <Link className="textlink" to="/">
              Watch the live heat
            </Link>
          </p>
        </section>
      ) : (
        <>
          <section className="wrap records" aria-labelledby="day-cards">
            <div className="rule-label">
              <h2 className="rule-label__text" id="day-cards">
                The day&rsquo;s extremes
              </h2>
              <span className="rule-label__note">Course: 100 cm, garden wall</span>
            </div>

            <div className="records__grid">
              <article className="recordcard recordcard--lead">
                <span className="kicker">Fastest snail of the day</span>
                <p className="recordcard__value num">{formatTime(fastest!.winningTime)}</p>
                <p className="recordcard__name">
                  <Link to={`/snail/${fastest!.winnerId}`}>{fastest!.winnerName}</Link>
                </p>
                <p className="recordcard__note">
                  {fastest!.winnerHouse} · heat{' '}
                  <Link
                    className="heatlink"
                    to={heatPath({ number: fastest!.number, startsAt: fastest!.startsAt })}
                  >
                    {fastest!.number}
                  </Link>
                  , {timeOfDay(fastest!.startsAt)}
                </p>
              </article>

              <article className="recordcard">
                <span className="kicker">Closest finish of the day</span>
                <p className="recordcard__value num">
                  {closest ? formatTime(closest.margin!) : '—'}
                </p>
                <p className="recordcard__name">
                  {closest ? (
                    <Link to={`/snail/${closest.winnerId}`}>{closest.winnerName}</Link>
                  ) : (
                    'One snail at the leaf, every time'
                  )}
                </p>
                <p className="recordcard__note">
                  {closest ? (
                    <>
                      Heat{' '}
                      <Link
                        className="heatlink"
                        to={heatPath({ number: closest.number, startsAt: closest.startsAt })}
                      >
                        {closest.number}
                      </Link>
                      , {timeOfDay(closest.startsAt)}. First to second at the flag.
                    </>
                  ) : (
                    'No heat today put two snails at the leaf. Rarity is the point.'
                  )}
                </p>
              </article>

              <article className="recordcard">
                <span className="kicker">Heats run</span>
                <p className="recordcard__value num">{report.heatsRun}</p>
                <p className="recordcard__name">of 720 today</p>
                <p className="recordcard__note">{report.heatsLeft} still to come.</p>
              </article>

              <article className="recordcard">
                <span className="kicker">Snails to the leaf</span>
                <p className="recordcard__value num">{report.finishers}</p>
                <p className="recordcard__name">
                  of {report.heatsRun * 12} possible starts
                </p>
                <p className="recordcard__note">
                  Counted at the flag, at ninety seconds.
                </p>
              </article>
            </div>
          </section>

          <section className="wrap archive-table" aria-labelledby="day-heats">
            <div className="rule-label">
              <h2 className="rule-label__text" id="day-heats">
                Today&rsquo;s heats
              </h2>
              <span className="rule-label__note">
                Newest first · {today.length} shown
              </span>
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
                    Margin
                  </th>
                  <th scope="col" className="ta-r col-leaf">
                    Leaf
                  </th>
                </tr>
              </thead>
              <tbody>
                {today.map((row) => (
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
                    <td className="num gated">{timeOfDay(row.startsAt)}</td>
                    <td>
                      <Link className="rowlink" to={`/snail/${row.winnerId}`}>
                        {row.winnerName}
                      </Link>
                      <span className="house">{row.winnerHouse}</span>
                    </td>
                    <td className="num ta-r">{formatTime(row.winningTime)}</td>
                    <td className="num ta-r col-leaf">
                      {seconds(dayHeat(row.bucket).margin)}
                    </td>
                    <td className="num ta-r col-leaf">{row.finishers}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="archive-note">
              A heat runs every two minutes. The day is the UTC day, so these are
              the heats of {longDay(report.dayStart)}, in order. The record book
              keeps the last twenty-four hours; the day resets at midnight.
            </p>
            <p className="archive-note">
              <Link className="textlink" to="/archive">
                The record book
              </Link>
            </p>
          </section>
        </>
      )}
    </>
  )
}
