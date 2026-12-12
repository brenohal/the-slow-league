import { useEffect, useMemo, useRef, useState } from 'react'
import { RACE_MS, type Heat } from '../engine/race'
import { subscribeTick } from '../engine/clock'

export interface PersonalLine {
  t: number
  text: string
  snailId: string
}

interface Item {
  key: string
  t: number
  text: string
  kind: string
  snailId?: string
  mine?: boolean
}

const MAX_LINES = 30

export function formatMark(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export function Feed({
  heat,
  personal,
  over,
}: {
  heat: Heat
  personal: PersonalLine[]
  over: boolean
}) {
  const all = useMemo<Item[]>(() => {
    const fromHeat: Item[] = heat.events.map((e, i) => ({
      key: `${e.kind}-${e.t}-${i}`,
      t: e.t,
      text: e.text,
      kind: e.kind,
      snailId: e.snailId,
    }))
    const mine: Item[] = personal.map((p, i) => ({
      key: `mine-${p.t}-${i}`,
      t: p.t,
      text: p.text,
      kind: 'mine',
      snailId: p.snailId,
      mine: true,
    }))
    return [...fromHeat, ...mine].sort((a, b) => a.t - b.t)
  }, [heat, personal])

  const [count, setCount] = useState(0)
  const countRef = useRef(0)
  countRef.current = count

  useEffect(() => {
    const update = () => {
      const secs = over ? RACE_MS / 1000 : Math.min(Date.now() - heat.startsAt, RACE_MS) / 1000
      let n = 0
      for (const item of all) if (item.t <= secs) n++
      if (n !== countRef.current) setCount(n)
    }
    update()
    return subscribeTick(update)
  }, [all, heat, over])

  // `all` is oldest first, so the visible window is the newest tail of what has
  // already happened. Reading from the top would print the future.
  const items = all.slice(Math.max(0, count - MAX_LINES), Math.max(count, 0)).reverse()

  return (
    <ol className="feed">
      {items.length === 0 ? (
        <li className="feed__empty">Waiting for the gate.</li>
      ) : null}
      {items.map((item) => (
        <li
          className={`feed__item feed__item--${item.kind}${item.mine ? ' is-mine' : ''}`}
          key={item.key}
        >
          <span className="feed__time num">{formatMark(item.t)}</span>
          <span className="feed__rail" aria-hidden="true">
            <span className="feed__dot" />
          </span>
          <span className="feed__body">
            {item.mine ? <span className="feed__tag">Yours</span> : null}
            {item.kind === 'finish' ? <span className="feed__tag feed__tag--finish">Leaf</span> : null}
            {item.text}
          </span>
        </li>
      ))}
    </ol>
  )
}
