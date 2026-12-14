import { useEffect, useRef } from 'react'
import { coveredCm, formatCm, type Heat } from '../engine/race'
import { tickAt, type Tick } from '../engine/clock'
import { gapText, snapshotFor, subscribeSnapshot } from '../lib/liveStore'
import { getSnail } from '../data/snails'
import { standingGap } from '../stage/logic'

/**
 * The standings, as one strip of twelve chips.
 *
 * A phone puts the strip under the track, so no lane is ever hidden; a desk
 * screen lays it over the empty wall band above the top lane. Either way the
 * chips are in race order, the leader first, and each one backs its snail.
 *
 * The text is written by the same snapshot as the track, straight to the DOM,
 * and each chip's `order` is its race position, so the strip re-sorts without
 * React.
 */
export function StandingsTower({
  heat,
  backedId,
  onBack,
  clock,
  interactive = true,
}: {
  heat: Heat
  backedId: string | null
  onBack: (id: string) => void
  /** A clock the page drives, for a finished heat. */
  clock?: () => Tick
  /** A finished heat cannot be backed. The chips read, they do not invite. */
  interactive?: boolean
}) {
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    type Chip = {
      row: HTMLLIElement
      button: HTMLElement
      rank: HTMLElement
      cm: HTMLElement
      gap: HTMLElement
    }
    const chips = new Map<string, Chip>()
    list.querySelectorAll<HTMLLIElement>('[data-row]').forEach((row) => {
      const button = row.querySelector<HTMLElement>('[data-chip]')
      const rank = row.querySelector<HTMLElement>('[data-rank]')
      const cm = row.querySelector<HTMLElement>('[data-cm]')
      const gap = row.querySelector<HTMLElement>('[data-gap]')
      if (!button || !rank || !cm || !gap) return
      chips.set(row.dataset.row as string, { row, button, rank, cm, gap })
    })

    const write = (snap: ReturnType<typeof snapshotFor>) => {
      for (const entry of snap.order) {
        const node = chips.get(entry.id)
        if (!node) continue
        node.row.style.order = String(entry.rank)
        node.rank.textContent = String(entry.rank)
        node.cm.textContent = formatCm(coveredCm(entry.progress))
        // The result column is centimetres. A finisher is zero behind the
        // leader, not a word, so the numbers in the column stay comparable.
        node.gap.textContent =
          entry.rank === 1
            ? '—'
            : entry.progress >= 1
              ? '0.0'
              : standingGap(entry.rank, entry.progress, snap.leader.progress)
        node.row.classList.toggle('is-leader', entry.rank === 1)
        if (!interactive) continue
        const name = getSnail(entry.id)?.name ?? 'A snail'
        node.button.setAttribute(
          'aria-label',
          `Back ${name}, ${entry.rank === 1 ? 'leading' : `${gapText(snap, entry.id).replace('−', '')} behind`}`,
        )
      }
    }

    if (clock) {
      let raf = 0
      const loop = () => {
        raf = requestAnimationFrame(loop)
        write(snapshotFor(heat, clock()))
      }
      loop()
      return () => cancelAnimationFrame(raf)
    }

    write(snapshotFor(heat, tickAt(Date.now())))
    return subscribeSnapshot(heat, write)
  }, [heat, clock, interactive])

  return (
    <div className="tower" aria-label="The standings">
      <p className="tower__head">
        <span>Standings</span>
        {interactive ? <span className="tower__tap">Tap to back</span> : null}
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
              {interactive ? (
                <button
                  type="button"
                  className="tower__btn"
                  data-chip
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
              ) : (
                <span className="tower__btn" data-chip>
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
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
