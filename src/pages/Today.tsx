import { Fragment, useMemo } from 'react'
import { Link } from '../router'
import { useHeatClock } from '../hooks'
import { formatTime } from '../engine/race'
import { dayHeat } from '../engine/day'
import { recentResults } from '../engine/archive'
import { heatPath } from '../lib/heatLink'
import { daySheet } from '../lib/daySheet'
import { EmptyLane } from '../components/EmptyLane'
import { PageHead } from '../components/PageHead'
import { RecordBook } from '../components/RecordBook'
import { DayGrid } from '../components/DayGrid'

function timeOfDay(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function dayOf(ms: number): string {
  return new Date(ms).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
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

/** The gap from first to second in a heat, from the same draw the sheet uses. */
function marginOf(bucket: number): number | null {
  return dayHeat(bucket).margin
}

/**
 * The day's report.
 *
 * One leading figure for the day, then the day drawn as a chart of its own —
 * twenty-four ruled hours, thirty heats to an hour — then the heats that made
 * it. The page is not the archive with other numbers: the archive is a ledger
 * of recent heats, and this is the shape of a single day.
 *
 * Every number comes from the pace draw the rest of the site uses, so a heat
 * printed here is the heat its own page prints. The day is the UTC day, because
 * the clock is the referee.
 */
export function Today() {
  const clock = useHeatClock()
  const sheet = useMemo(() => daySheet(Date.now()), [clock.bucket, clock.phase])

  const today = useMemo(
    () =>
      recentResults(clock.bucket, Math.min(720, sheet.heatsRun + 1))
        .filter((row) => row.startsAt >= sheet.dayStart)
        .slice(0, 48),
    [clock.bucket, sheet],
  )

  const fastest = sheet.fastest
  const closest = sheet.closest

  return (
    <>
      <PageHead
        title={
          <>
            The day,
            <br />
            in ruled hours.
          </>
        }
        standfirst={
          <>
            Thirty heats to an hour, twenty-four hours to a day. Each column is an
            hour: the bar is the heats it ran, the red mark its fastest win.
          </>
        }
        folio="The day’s report"
        note={`${sheet.heatsRun} of 720 heats run on ${longDay(sheet.dayStart)}.`}
        links={
          <Link className="textlink" to="/archive">
            The record book
          </Link>
        }
      />

      {sheet.heatsRun === 0 ? (
        <section className="wrap blank blank--short">
          <EmptyLane />
          <h2 className="display blank__title">Nothing has fallen yet.</h2>
          <p className="blank__note">
            No flag has fallen today. Heat 1 finishes at 00:01:30 UTC. Until then
            there is nothing to report but the gate.
          </p>
          <div className="blank__actions">
            <Link className="btn" to="/">
              Watch the live heat
            </Link>
          </div>
        </section>
      ) : (
        <>
          <section className="wrap daysheet" aria-labelledby="daysheet-h">
            <div className="sectionhead">
              <h2 id="daysheet-h">The day, hour by hour</h2>
              <span className="sectionhead__note">Thirty heats an hour · UTC</span>
            </div>
            <DayGrid sheet={sheet} now={Date.now()} />
          </section>

          <RecordBook
            id="day-cards"
            heading="The day’s extremes"
            note="Course 100 cm · garden wall"
            lead={{
              value: formatTime(fastest!.winningTime),
              caption: (
                <>
                  Fastest snail of the day,{' '}
                  <Link to={`/snail/${fastest!.winnerId}`}>{fastest!.winnerName}</Link>.
                </>
              ),
              meta: (
                <>
                  {fastest!.winnerHouse} · heat{' '}
                  <Link
                    className="heatlink"
                    to={heatPath({ number: fastest!.number, startsAt: fastest!.startsAt })}
                  >
                    {fastest!.number}
                  </Link>{' '}
                  · {timeOfDay(fastest!.startsAt)}
                </>
              ),
            }}
            rows={[
              {
                label: 'Closest finish',
                value: closest ? `${closest.margin!.toFixed(2)} s` : '—',
                who: closest ? (
                  <Link to={`/snail/${closest.winnerId}`}>{closest.winnerName}</Link>
                ) : (
                  'One snail at the leaf, every time'
                ),
                note: closest ? (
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
                ),
              },
              {
                label: 'Heats run',
                value: sheet.heatsRun,
                who: 'Of 720 today',
                note: `${sheet.heatsLeft} still to come.`,
              },
              {
                label: 'Snails to the leaf',
                value: sheet.finishers,
                who: `Of ${sheet.heatsRun * 12} possible starts`,
                note: 'Counted at the flag, at ninety seconds.',
              },
            ]}
          />

          <section className="wrap heatsheet" aria-labelledby="day-heats">
            <div className="sectionhead">
              <h2 id="day-heats">Today&rsquo;s heats</h2>
              <span className="sectionhead__note">
                Newest first · {today.length} of {sheet.heatsRun}
              </span>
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
                    Margin
                  </th>
                  <th scope="col" className="ta-r col-desk">
                    Leaf
                  </th>
                </tr>
              </thead>
              <tbody>
                {today.map((row, index) => {
                  const day = dayOf(row.startsAt)
                  const previous = index > 0 ? dayOf(today[index - 1].startsAt) : null
                  return (
                    <Fragment key={row.bucket}>
                      {day !== previous ? (
                        <tr className="dayrule">
                          <td colSpan={7}>{day}</td>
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
                        <td className="num ta-r col-desk">{seconds(marginOf(row.bucket))}</td>
                        <td className="num ta-r col-desk">{row.finishers}</td>
                      </tr>
                    </Fragment>
                  )
                })}
              </tbody>
            </table>

            <p className="heatsheet__note">
              A heat runs every two minutes. The day is the UTC day, so these are
              the heats of {longDay(sheet.dayStart)}, newest first. The record book
              keeps the last twenty-four hours; the day resets at midnight.
            </p>
          </section>
        </>
      )}
    </>
  )
}
