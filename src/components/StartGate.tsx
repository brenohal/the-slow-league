import { useEffect, useRef, useState } from 'react'
import { COUNTDOWN_MS, type Heat } from '../engine/race'
import { subscribeTick } from '../engine/clock'
import { stampThud } from '../lib/sound'

type Token = '3' | '2' | '1' | 'GO' | 'OFF' | null

/**
 * The gate. Three counts, then the gun: a printed rubber stamp that lands with
 * a 120 ms settle. Reduced motion gets the words without the thump.
 */
export function StartGate({ heat }: { heat: Heat }) {
  const [token, setToken] = useState<Token>(null)
  const tokenRef = useRef<Token>(null)
  const stampRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    return subscribeTick((tick) => {
      let next: Token = null
      if (tick.phase === 'countdown') {
        const left = Math.ceil(tick.nextIn / 1000)
        next = left >= 3 ? '3' : left === 2 ? '2' : '1'
      } else if (tick.phase === 'live' && tick.elapsed < 950) {
        next = tick.elapsed < 620 ? 'GO' : 'OFF'
      }
      if (next === tokenRef.current) return
      tokenRef.current = next
      if (next === 'GO') stampThud()
      setToken(next)
    })
  }, [heat])

  if (!token) return null

  return (
    <div className={`gate${token === 'OFF' ? ' is-stamped' : ''}`} aria-hidden="true">
      <span className="gate__paper" />
      {token === 'GO' ? (
        <span className="gate__go">GO</span>
      ) : token === 'OFF' ? (
        <span className="gate__stamp" ref={stampRef}>
          <span className="gate__stamp-word">OFF</span>
          <span className="gate__stamp-meta">
            Heat {heat.number} · {COUNTDOWN_MS / 1000}s gate
          </span>
        </span>
      ) : (
        <span className="gate__count">{token}</span>
      )}
    </div>
  )
}
