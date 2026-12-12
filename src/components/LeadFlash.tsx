import { useEffect, useState } from 'react'
import type { Heat } from '../engine/race'
import { nameOf, subscribeSnapshot, surname } from '../lib/liveStore'

const MIN_GAP_MS = 8000
const FLASH_MS = 320

/**
 * A lead change, printed across the page. Rate-limited, so a bar means
 * something: at most one every eight seconds.
 */
export function LeadFlash({ heat }: { heat: Heat }) {
  const [flash, setFlash] = useState<{ text: string; id: number } | null>(null)

  useEffect(() => {
    let leaderId = ''
    let lastAt = -Infinity
    return subscribeSnapshot(heat, (snap) => {
      if (snap.tick.phase !== 'live') return
      const id = snap.leader.id
      if (!leaderId || snap.secs < 4) {
        leaderId = id
        return
      }
      if (id === leaderId) return
      leaderId = id
      if (snap.tick.now - lastAt < MIN_GAP_MS) return
      lastAt = snap.tick.now
      setFlash({ text: `${surname(nameOf(id))} leads`, id: snap.tick.now })
    })
  }, [heat])

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), FLASH_MS)
    return () => window.clearTimeout(timer)
  }, [flash])

  if (!flash) return null

  return (
    <div className="leadflash" role="status" key={flash.id}>
      <span className="leadflash__text">{flash.text.toUpperCase()}</span>
    </div>
  )
}
