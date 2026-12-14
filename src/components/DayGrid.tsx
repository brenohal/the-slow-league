import { formatTime } from '../engine/race'
import { bestHour, hourRange, markFor, type DaySheet } from '../lib/daySheet'

function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`
}

/**
 * The day as a printed chart. Twenty-four ruled columns, one an hour, thirty
 * heats to a column: the bar is the heats run, the red mark is that hour's
 * fastest winning time, and the hour the clock is in is set in red.
 *
 * It reads as a newspaper's weather table rather than a dashboard: no axis
 * lines, no grid beyond the column rules, no colour but the one red.
 */
export function DayGrid({ sheet, now }: { sheet: DaySheet; now: number }) {
  const currentHour = new Date(now).getUTCHours()
  const { lo, hi } = hourRange(sheet)
  const best = bestHour(sheet)

  return (
    <div className="daygridwrap">
      <ol className="daygrid" aria-label="The day, hour by hour, in UTC">
        {sheet.cells.map((cell) => {
          const mark = markFor(cell.fastest, lo, hi)
          const bar = Math.min(1, cell.heats / 30)
          const label =
            cell.heats === 0
              ? `${hourLabel(cell.hour)}, no heat run yet`
              : `${hourLabel(cell.hour)}, ${cell.heats} ${
                  cell.heats === 1 ? 'heat' : 'heats'
                }, fastest ${cell.fastest == null ? 'not recorded' : formatTime(cell.fastest)}${
                  cell.fastestName ? ` by ${cell.fastestName}` : ''
                }`
          return (
            <li
              key={cell.hour}
              className={`daygrid__cell${cell.heats === 0 ? ' is-empty' : ''}${
                cell.hour === currentHour ? ' is-now' : ''
              }`}
              aria-label={label}
            >
              <span className="daygrid__plot" aria-hidden="true">
                <span className="daygrid__bar" style={{ height: `${(bar * 100).toFixed(1)}%` }} />
                {mark == null ? null : (
                  <span
                    className="daygrid__mark"
                    style={{ bottom: `${(12 + (1 - mark) * 74).toFixed(1)}%` }}
                  />
                )}
              </span>
              <span className="daygrid__hour num" aria-hidden="true">
                {String(cell.hour).padStart(2, '0')}
              </span>
            </li>
          )
        })}
      </ol>

      <p className="daygrid__caption">
        {best ? (
          <>
            The fastest hour was {hourLabel(best.hour)}, at {formatTime(best.fastest!)}
            {best.fastestName ? `, taken by ${best.fastestName}` : ''}.{' '}
          </>
        ) : null}
        The bar is the heats run; the mark is the hour&rsquo;s fastest win, set against the
        fastest and slowest of the day. The hour in red is the one the clock is in.
      </p>
    </div>
  )
}
