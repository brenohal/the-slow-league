import { useEffect, useRef, useState } from 'react'
import type { Heat } from '../engine/race'
import { getSnail } from '../data/snails'
import { serialFor } from '../lib/liveStore'
import { prefersReducedMotion } from '../engine/clock'
import { paperTear } from '../lib/sound'
import { useDialog } from '../lib/dialog'

export interface TicketPick {
  id: string
  lane: number
}

/**
 * A torn-off ticket stub. It arrives from the bottom with a 320 ms settle, the
 * name typed out a letter at a time, and the serial printed at the foot.
 */
export function TicketSheet({
  heat,
  pick,
  open,
  record,
  onClose,
}: {
  heat: Heat
  pick: TicketPick | null
  open: boolean
  record: { wins: number; total: number }
  onClose: () => void
}) {
  const snail = pick ? getSnail(pick.id) : null
  const serial = pick ? serialFor(heat.number, pick.lane) : ''
  const [typed, setTyped] = useState('')
  const closeRef = useRef<HTMLButtonElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)

  // Escape, the tab trap, a still page behind it, and focus back where it was.
  useDialog(open, onClose, sheetRef)

  useEffect(() => {
    if (!open || !snail) return
    paperTear()
    const name = snail.name
    if (prefersReducedMotion()) {
      setTyped(name)
      return
    }
    setTyped('')
    let i = 0
    const timer = window.setInterval(() => {
      i += 1
      setTyped(name.slice(0, i))
      if (i >= name.length) window.clearInterval(timer)
    }, 42)
    return () => window.clearInterval(timer)
  }, [open, snail])

  useEffect(() => {
    if (open) closeRef.current?.focus()
  }, [open])

  if (!open || !pick || !snail) return null

  return (
    <div
      className="ticket"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-title"
      ref={sheetRef}
      tabIndex={-1}
    >
      <button type="button" className="ticket__scrim" onClick={onClose} aria-label="Close ticket" tabIndex={-1} />
      <div className="ticket__sheet">
        <div className="ticket__tear" aria-hidden="true">
          {Array.from({ length: 22 }).map((_, i) => (
            <span className="ticket__tooth" key={i} />
          ))}
        </div>

        <div className="ticket__body">
          <div className="ticket__head">
            <span className="kicker">The Slow League · Gate pass</span>
            <span className="kicker">Heat {heat.number}</span>
          </div>

          <p className="ticket__admit">Admit one · your support</p>
          <h2 className="ticket__name display" id="ticket-title">
            {typed}
            <span className="ticket__caret" aria-hidden="true" />
          </h2>
          <p className="ticket__house">
            {snail.house} · lane {String(pick.lane).padStart(2, '0')}
          </p>

          <dl className="ticket__facts">
            <div>
              <dt className="kicker">Serial</dt>
              <dd className="num">{serial}</dd>
            </div>
            <div>
              <dt className="kicker">Post time</dt>
              <dd className="num">
                {new Date(heat.startsAt).toLocaleTimeString('en-GB', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </dd>
            </div>
            <div>
              <dt className="kicker">Your record</dt>
              <dd className="num">
                {record.wins} of {record.total}
              </dd>
            </div>
          </dl>

          <p className="ticket__fine">
            Keep this stub. It is the only proof that you chose this snail, and the snail
            will not remember.
          </p>

          <button type="button" className="textbtn" onClick={onClose} ref={closeRef}>
            Fold it away
          </button>
        </div>

        <div className="ticket__stub-edge" aria-hidden="true" />
      </div>
    </div>
  )
}

/** The small corner stub that stays after the sheet is folded away. */
export function TicketStub({
  heat,
  pick,
  onOpen,
}: {
  heat: Heat
  pick: TicketPick | null
  onOpen: () => void
}) {
  if (!pick) return null
  const snail = getSnail(pick.id)
  if (!snail) return null
  return (
    <button type="button" className="stub" onClick={onOpen} aria-label={`Open your ticket for ${snail.name}`}>
      <span className="stub__label">Your ticket</span>
      <span className="stub__name">{snail.name}</span>
      <span className="stub__serial num">{serialFor(heat.number, pick.lane)}</span>
    </button>
  )
}
