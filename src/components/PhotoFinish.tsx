import { useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { RACE_MS, formatTime, standingsAt, type Heat } from '../engine/race'
import { getSnail } from '../data/snails'
import { SnailMark } from './SnailMark'

export interface FinishMoment {
  id: string
  time: number
}

const FRAMES = 5

/**
 * The photo finish: five frames of the closing seconds, printed as a contact
 * strip, with the winning time set large. Shown once per heat, dismissible.
 */
export function PhotoFinish({
  heat,
  moment,
  onClose,
  onShare,
  shareState,
}: {
  heat: Heat
  moment: FinishMoment | null
  onClose: () => void
  onShare: () => void
  shareState: 'idle' | 'working' | 'done'
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const snail = moment ? getSnail(moment.id) : null

  const frames = useMemo(() => {
    if (!moment) return []
    const end = Math.min(moment.time, RACE_MS / 1000)
    return Array.from({ length: FRAMES }, (_, i) => {
      const at = Math.max(0, end - (FRAMES - 1 - i) * (end > 5 ? end / 6 : 1))
      return { at, rows: standingsAt(heat.runs, at) }
    })
  }, [heat, moment])

  useEffect(() => {
    if (!moment) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    closeRef.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [moment, onClose])

  if (!moment || !snail) return null

  // Rendered at the end of the body, so no transformed ancestor can turn the
  // fixed overlay back into a block in the flow.
  return createPortal(
    <div className="finish" role="dialog" aria-modal="true" aria-labelledby="finish-title">
      <button type="button" className="finish__scrim" onClick={onClose} aria-label="Close photo finish" tabIndex={-1} />
      <div className="finish__card">
        <header className="finish__head">
          <span className="kicker">Photo finish · heat {heat.number}</span>
          <span className="kicker">Five frames</span>
        </header>

        <div className="finish__strip" role="img" aria-label={`The last seconds of heat ${heat.number}, five frames`}>
          {frames.map((frame, i) => (
            <div className="finish__frame" key={i}>
              <div className="finish__frame-rails">
                <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
                  {Array.from({ length: 11 }).map((_, line) => (
                    <line
                      key={line}
                      x1="0"
                      x2="100"
                      y1={line * 6}
                      y2={line * 6}
                      stroke="var(--hairline)"
                      strokeWidth="0.4"
                    />
                  ))}
                </svg>
                {frame.rows.map((row, i) => (
                  <span
                    className={`finish__dot${row.id === moment.id ? ' is-winner' : ''}`}
                    key={row.id}
                    style={{
                      left: `${Math.min(100, row.progress * 100).toFixed(2)}%`,
                      top: `${((i + 0.5) / frame.rows.length) * 100}%`,
                    }}
                  />
                ))}
              </div>
              <span className="finish__frame-time num">{formatTime(frame.at)}</span>
            </div>
          ))}
        </div>

        <div className="finish__result">
          <div>
            <h2 className="finish__name display" id="finish-title">
              {snail.name}
            </h2>
            <p className="finish__note">
              First to the leaf. {heat.finishers.length > 1 ? `${heat.finishers.length - 1} more followed.` : 'The rest are still thinking about it.'}
            </p>
          </div>
          <div className="finish__time-block">
            <span className="kicker">Winning time</span>
            <span className="finish__time num">{formatTime(moment.time)}</span>
          </div>
          <span className="finish__mark">
            <SnailMark id={snail.id} size={72} shell={snail.shell} />
          </span>
        </div>

        <footer className="finish__foot">
          <button type="button" className="btn btn--inline" onClick={onShare} disabled={shareState === 'working'}>
            {shareState === 'working' ? 'Drawing the card…' : shareState === 'done' ? 'Card saved or shared' : 'Share this finish'}
          </button>
          <button type="button" className="textbtn" onClick={onClose} ref={closeRef}>
            Back to the wall
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
