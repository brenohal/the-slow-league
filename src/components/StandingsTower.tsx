import { useEffect, useRef } from 'react'
import { coveredCm, formatCm, gapCm, type Heat } from '../engine/race'
import { tickAt } from '../engine/clock'
import { gapText, snapshotFor, subscribeSnapshot } from '../lib/liveStore'
import { getSnail } from '../data/snails'

/**
 * The standings tower on the stage. Twelve rows, always in the air, so the
 * leader, the order and the gaps stay readable even when the phone camera is
 * following the pack and half the field is out of shot.
 *
 * The rows are written by the same snapshot as the track, straight to the DOM.
 * Their `order` is the race position, so the list re-sorts without React.
 */
export function StandingsTower({
  heat,
  backedId,
  onBack,
}: {
  heat: Heat
  backedId: string | null
  onBack: (id: string) => void
}) {
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    type Row = { row: HTMLLIElement; button: HTMLButtonElement; rank: HTMLElement; cm: HTMLElement; gap: HTMLElement }
    const rows = new Map<string, Row>()
    list.querySelectorAll<HTMLLIElement>('[data-row]').forEach((row) => {
      const button = row.querySelector('button')
      const rank = row.querySelector<HTMLElement>('[data-rank]')
      const cm = row.querySelector<HTMLElement>('[data-cm]')
      const gap = row.querySelector<HTMLElement>('[data-gap]')
      if (!button || !rank || !cm || !gap) return
      rows.set(row.dataset.row as string, { row, button, rank, cm, gap })
    })

    const write = (snap: ReturnType<typeof snapshotFor>) => {
      for (const entry of snap.order) {
        const node = rows.get(entry.id)
        if (!node) continue
        node.row.style.order = String(entry.rank)
        node.rank.textContent = String(entry.rank)
        node.cm.textContent = formatCm(coveredCm(entry.progress))
        // Short enough to stay on one line: leads / leaf / −1.7
        const gap =
          entry.rank === 1
            ? 'leads'
            : entry.progress >= 1
              ? 'leaf'
              : `−${gapCm(snap.leader.progress, entry.progress).toFixed(1)}`
        node.gap.textContent = gap
        node.row.classList.toggle('is-leader', entry.rank === 1)
        const name = getSnail(entry.id)?.name ?? 'A snail'
        node.button.setAttribute(
          'aria-label',
          `Back ${name}, ${entry.rank === 1 ? 'leading' : `${gapText(snap, entry.id).replace('−', '')} behind`}`,
        )
      }
    }

    write(snapshotFor(heat, tickAt(Date.now())))
    return subscribeSnapshot(heat, write)
  }, [heat])

  return (
    <div className="tower" aria-label="The standings">
      <p className="tower__head">
        <span>Standings</span>
        <span className="tower__head-unit">Gap · cm</span>
      </p>
      <ol className="tower__list" ref={listRef}>
        {heat.runs.map((run) => {
          const space = run.snail.name.lastIndexOf(' ')
          const surname = space > 0 ? run.snail.name.slice(space + 1) : run.snail.name
          return (
            <li
              className={`tower__row${backedId === run.snail.id ? ' is-backed' : ''}`}
              data-row={run.snail.id}
              key={run.snail.id}
            >
              <button
                type="button"
                className="tower__btn"
                aria-pressed={backedId === run.snail.id}
                onClick={() => onBack(run.snail.id)}
              >
                <span className="tower__rank num" data-rank>
                  ·
                </span>
                <span className="tower__name">{surname}</span>
                <span className="tower__cm num" data-cm>
                  0.0
                </span>
                <span className="tower__gap num" data-gap>
                  —
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
