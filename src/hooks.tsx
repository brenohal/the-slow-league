import { useEffect, useRef, useState } from 'react'
import { subscribeTick, tickAt, type Tick } from './engine/clock'

/** Re-renders only when the heat changes or the race turns over. */
export function useHeatClock(): Tick {
  const [state, setState] = useState<Tick>(() => tickAt(Date.now()))
  const keyRef = useRef(`${state.bucket}:${state.phase}`)
  useEffect(() => {
    return subscribeTick((tick) => {
      const key = `${tick.bucket}:${tick.phase}`
      if (key === keyRef.current) return
      keyRef.current = key
      setState(tick)
    })
  }, [])
  return state
}

/**
 * Renders a live value as text, updated outside React. Used for clocks and
 * counters so a 60fps number does not re-render a page.
 */
export function LiveValue({
  render,
  className,
  srLabel,
}: {
  render: (tick: Tick) => string
  className?: string
  srLabel?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const renderRef = useRef(render)
  renderRef.current = render

  useEffect(() => {
    const write = (tick: Tick) => {
      const el = ref.current
      if (!el) return
      const next = renderRef.current(tick)
      if (el.textContent !== next) el.textContent = next
    }
    write(tickAt(Date.now()))
    return subscribeTick(write)
  }, [])

  return (
    <span ref={ref} className={className} aria-hidden={srLabel ? undefined : true}>
      {srLabel ? <span className="sr-only">{srLabel}</span> : null}
    </span>
  )
}
