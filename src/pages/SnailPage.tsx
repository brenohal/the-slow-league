import { useMemo } from 'react'
import { Link } from '../router'
import { useHeatClock } from '../hooks'
import { getSnail, SNAILS } from '../data/snails'
import { drawPace, formatTime, heatNumber, standingsAt } from '../engine/race'
import { heatPath } from '../lib/heatLink'
import { heatFor } from '../engine/clock'
import { recentFormFor } from '../engine/archive'
import { SnailMark } from '../components/SnailMark'
import { EmptyLane } from '../components/EmptyLane'

function timeOfDay(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function dayOf(ms: number): string {
  return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export function SnailPage({ id }: { id: string }) {
  const snail = getSnail(id)
  const clock = useHeatClock()
  const bucket = clock.bucket

  const today = useMemo(() => {
    const pace = drawPace(bucket)
    const entry = pace.find((p) => p.snail.id === id)
    return entry ?? null
  }, [bucket, id])

  const form = useMemo(() => recentFormFor(bucket, id, 5), [bucket, id])
  const heat = heatFor(bucket)
  const positionNow = useMemo(() => {
    if (!heat) return null
    const secs = Math.min((Date.now() - heat.startsAt) / 1000, 90)
    const order = standingsAt(heat.runs, secs)
    const index = order.findIndex((o) => o.id === id)
    return index >= 0 ? index + 1 : null
  }, [heat, id])

  if (!snail) {
    return (
      <section className="wrap blank">
        <EmptyLane />
        <h1 className="display blank__title">No such snail.</h1>
        <p className="blank__note">
          Twelve snails race here, and this is not one of them. The league keeps a
          strict register.
        </p>
        <div className="blank__actions">
          <Link className="btn" to="/about">
            See the field
          </Link>
          <Link className="textlink" to="/">
            Watch the live heat
          </Link>
        </div>
      </section>
    )
  }

  const others = SNAILS.filter((s) => s.id !== snail.id).slice(0, 3)

  return (
    <>
      <div className="wrap crumbs">
        <Link to="/">Live</Link>
        <span aria-hidden="true">/</span>
        <Link to="/about">The field</Link>
        <span aria-hidden="true">/</span>
        <span>{snail.name}</span>
      </div>

      <section className="wrap snailhead">
        <div className="snailhead__portrait">
          <div className="portrait">
            <SnailMark
              id={snail.id}
              size={220}
              shell={snail.shell}
              trail
              label={`${snail.name}, drawn side on: a ${snail.shell} shell with its spiral, two eye stalks, and a trail behind`}
            />
            <span className="portrait__caption">
              Plate {SNAILS.findIndex((s) => s.id === snail.id) + 1} · {snail.house}
            </span>
          </div>
        </div>

        <div className="snailhead__text">
          <h1 className="display snailhead__name">{snail.name}</h1>
          <p className="snailhead__house">{snail.house}</p>
          <p className="lede">{snail.note}</p>

          <dl className="facts">
            <div className="fact">
              <dt className="kicker">Top speed</dt>
              <dd>
                {snail.topSpeed.toFixed(2)} <span className="unit">cm/s</span>
              </dd>
            </div>
            <div className="fact">
              <dt className="kicker">Career best</dt>
              <dd>{formatTime(snail.best)}</dd>
            </div>
            <div className="fact">
              <dt className="kicker">Favourite food</dt>
              <dd className="fact__text">{snail.favourite}</dd>
            </div>
            <div className="fact">
              <dt className="kicker">Form</dt>
              <dd>
                <span className="formstr">
                  {snail.form.map((f, i) => (
                    <span key={i} className="formstr__cell num">
                      {f}
                    </span>
                  ))}
                </span>
              </dd>
            </div>
          </dl>

          <p className="snailhead__live">
            In the current heat: <strong>lane {today?.lane ?? '—'}</strong>
            {positionNow ? <> · currently {positionNow} of 12</> : null} · flag at 1:30
          </p>
          <Link className="btn btn--inline" to="/">
            Watch the live heat
          </Link>
        </div>
      </section>

      <section className="wrap snailbody">
        <div className="snailbody__col">
          <div className="sectionhead">
            <h2>Career</h2>
            <span className="sectionhead__note">Verified by the league, roughly</span>
          </div>
          <table className="career-table">
            <tbody>
              <tr>
                <th scope="row">Starts</th>
                <td>{snail.career.starts}</td>
              </tr>
              <tr>
                <th scope="row">Wins</th>
                <td>{snail.career.wins}</td>
              </tr>
              <tr>
                <th scope="row">Places</th>
                <td>{snail.career.places}</td>
              </tr>
              <tr>
                <th scope="row">Podiums</th>
                <td>{snail.career.podiums}</td>
              </tr>
              <tr>
                <th scope="row">Distance covered</th>
                <td>{snail.career.distanceCm.toLocaleString('en-GB')} cm</td>
              </tr>
              <tr>
                <th scope="row">Career best</th>
                <td>{formatTime(snail.best)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="snailbody__col">
          <div className="sectionhead">
            <h2>Recent heats</h2>
            <span className="sectionhead__note">Last five, by distance at the flag</span>
          </div>
          {form.length === 0 ? (
            <p className="entry__lede">
              This snail has no heats on the card yet. The field runs every two
              minutes; the first will be printed here.
            </p>
          ) : (
            <table className="data-table form-table">
              <thead>
                <tr>
                  <th scope="col">Heat</th>
                  <th scope="col" className="col-desk">
                    Gate
                  </th>
                  <th scope="col" className="ta-r">
                    Pos
                  </th>
                  <th scope="col" className="ta-r">
                    Covered
                  </th>
                </tr>
              </thead>
              <tbody>
                {form.map((row) => (
                  <tr key={row.bucket}>
                    <td>
                      <Link
                        className="heatlink"
                        to={heatPath({ number: heatNumber(row.bucket), startsAt: row.startsAt })}
                        aria-label={`Heat ${heatNumber(row.bucket)}, its own page`}
                      >
                        {heatNumber(row.bucket)}
                      </Link>
                      <span className="gate form-gate">
                        {timeOfDay(row.startsAt)} · {dayOf(row.startsAt)}
                      </span>
                    </td>
                    <td className="col-desk gate-cell">
                      <span className="num">{timeOfDay(row.startsAt)}</span>
                      <span className="day">{dayOf(row.startsAt)}</span>
                    </td>
                    <td className="num ta-r">
                      {row.place}
                      <span className="unit"> /{row.of}</span>
                    </td>
                    <td className="num ta-r">
                      {row.reached ? '100.0' : row.distance.toFixed(1)}
                      <span className="unit"> cm</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="heatsheet__note">
            Distance is measured when the flag falls at ninety seconds. A snail that
            reaches the leaf is marked at one hundred centimetres exactly.
          </p>
        </div>
      </section>

      <section className="wrap also">
        <div className="sectionhead">
          <h2>Also in the field</h2>
          <span className="sectionhead__note">The league is not short of snails</span>
        </div>
        <ul className="also__list">
          {others.map((other) => (
            <li key={other.id}>
              <Link to={`/snail/${other.id}`} className="also__item">
                <SnailMark id={other.id} size={44} shell={other.shell} />
                <span>
                  <span className="also__name">{other.name}</span>
                  <span className="also__house">{other.house}</span>
                </span>
                <span className="also__time num">{formatTime(other.best)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
