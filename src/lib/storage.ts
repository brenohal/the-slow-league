/**
 * Local picks. Nothing leaves the device: this is a notebook, not analytics.
 */

export interface Pick {
  bucket: number
  snailId: string
}

const KEY = 'slow-league.picks.v1'
const MAX = 24

export function readPicks(): Pick[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (p): p is Pick =>
          p && typeof p.bucket === 'number' && typeof p.snailId === 'string',
      )
      .slice(-MAX)
  } catch {
    return []
  }
}

export function writePicks(picks: Pick[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(picks.slice(-MAX)))
  } catch {
    /* private mode, full disk: the race goes on */
  }
}

export function addPick(pick: Pick): Pick[] {
  const picks = readPicks().filter((p) => p.bucket !== pick.bucket)
  picks.push(pick)
  writePicks(picks)
  return picks.slice(-MAX)
}
