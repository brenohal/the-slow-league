import { useMemo } from 'react'
import { Link } from '../router'
import { RACE_MS, coveredCm, formatCm, gapCm, formatTime, type Heat } from '../engine/race'
import { snapshotFor } from '../lib/liveStore'
import { tickAt } from '../engine/clock'
import { heatPath } from '../lib/heatLink'
import { formatMark } from './Feed'

/**
 * The finishing order. Only rendered once the flag falls — on the live page
 * after the race, and on a heat's own page for its whole life.
 */
export function LiveResults({
  heat,
  onShare,
  shareState,
  shareLabel = 'Share the card',
  shareDoneLabel = 'Card saved or shared',
  note = 'Drawn from the clock, not from a database. The same heat, on every device, without a server.',
  heatLink = true,
}: {
  heat: Heat
  onShare: () => void
  shareState: 'idle' | 'working' | 'done'
  shareLabel?: string
  shareDoneLabel?: string
  note?: string
  heatLink?: boolean
}) {
  const results = useMemo(() => {
    const snap = snapshotFor(heat, tickAt(heat.startsAt + RACE_MS))
    return snap.order.map((entry) => {
      const run = heat.runs.find((r) => r.snail.id === entry.id)!
      return {
        rank: entry.rank,
        snail: run.snail,
        lane: run.lane,
        cm: coveredCm(entry.progress),
        reached: entry.progress >= 1,
        split: heat.splits[run.snail.id],
        gap:
          entry.rank === 1
            ? '—'
            : entry.progress >= 1
              ? '0.0 cm'
              : `−${gapCm(snap.leader.progress, entry.progress).toFixed(1)} cm`,
      }
    })
  }, [heat])

  return (
    <section className="results" aria-labelledby="results-h">
      <div className="sectionhead">
        <h2 id="results-h">Finishing order</h2>
        <span className="sectionhead__note">
          {formatTime(heat.winningTime)} · flag at 1:30
        </span>
      </div>

      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Pos</th>
            <th scope="col">Snail</th>
            <th scope="col" className="col-desk">
              House
            </th>
            <th scope="col" className="ta-r">
              Covered
            </th>
            <th scope="col" className="ta-r col-desk">
              Gap
            </th>
            <th scope="col" className="ta-r col-desk">
              Halfway
            </th>
          </tr>
        </thead>
        <tbody>
          {results.map((row) => (
            <tr key={row.snail.id} className={row.reached ? 'is-leaf' : undefined}>
              <td className="num">{row.rank}</td>
              <td>
                <Link className="rowlink" to={`/snail/${row.snail.id}`}>
                  {row.snail.name}
                </Link>
                <span className="lanechip num">LN {String(row.lane).padStart(2, '0')}</span>
              </td>
              <td className="col-desk house-cell">{row.snail.house}</td>
              <td className="num ta-r">
                {row.reached ? 'at the leaf' : `${formatCm(row.cm)} cm`}
              </td>
              <td className="num ta-r col-desk">{row.gap}</td>
              <td className="num ta-r col-desk">{row.split ? formatMark(row.split) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="results__actions">
        <p className="results__note">
          {note}{' '}
          {heatLink ? (
            <Link className="results__link" to={heatPath(heat)}>
              Heat {heat.number}, on its own page.
            </Link>
          ) : null}
        </p>
        <button
          type="button"
          className="btn btn--inline"
          onClick={onShare}
          disabled={shareState === 'working'}
        >
          {shareState === 'working'
            ? 'Drawing the card…'
            : shareState === 'done'
              ? shareDoneLabel
              : shareLabel}
        </button>
      </div>
    </section>
  )
}
