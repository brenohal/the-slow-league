/**
 * Small preferences, kept on the device. Nothing is sent anywhere.
 */

import type { View } from '../stage/logic'

export type Camera = 'broadcast' | 'trackside'

const CAMERA_KEY = 'slow-league.camera.v1'
// v2 clears the flat-lane choice an older build saved automatically when a
// phone dipped under the frame-rate floor once.
const VIEW_KEY = 'slow-league.view.v2'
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

/**
 * The stage or the flat lanes. `null` means nothing has been chosen yet, so the
 * page is free to pick the 3D stage when the device can run it.
 */
export function readStageView(): View | null {
  const value = get(VIEW_KEY)
  return value === 'flat' || value === 'stage' ? value : null
}

/** Written when the visitor chooses, and when the frame-rate gate gives up. */
export function writeStageView(view: View): void {
  set(VIEW_KEY, view)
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
