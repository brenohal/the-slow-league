/**
 * Small preferences, kept on the device. Nothing is sent anywhere.
 */

export type Camera = 'broadcast' | 'trackside'

const CAMERA_KEY = 'slow-league.camera.v1'
const SOUND_KEY = 'slow-league.sound.v1'
const SEEN_KEY = 'slow-league.seen.v1'

function get(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function set(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private mode: the race goes on */
  }
}

export function readCamera(): Camera {
  return get(CAMERA_KEY) === 'trackside' ? 'trackside' : 'broadcast'
}

export function writeCamera(camera: Camera): void {
  set(CAMERA_KEY, camera)
}

export function readSound(): boolean {
  return get(SOUND_KEY) === 'on'
}

export function writeSound(on: boolean): void {
  set(SOUND_KEY, on ? 'on' : 'off')
}

/** Photo finishes already shown, so a heat is not interrupted twice. */
export function hasSeenHeat(bucket: number): boolean {
  try {
    const raw = get(SEEN_KEY)
    const list: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(list) && list.includes(bucket)
  } catch {
    return false
  }
}

export function markHeatSeen(bucket: number): void {
  try {
    const raw = get(SEEN_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    const list = Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : []
    set(SEEN_KEY, JSON.stringify([...list.slice(-7), bucket]))
  } catch {
    set(SEEN_KEY, JSON.stringify([bucket]))
  }
}
