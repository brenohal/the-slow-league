/**
 * Sound, made with WebAudio and nothing else. No files, no autoplay: the
 * context is created on the visitor's own click, and the choice is remembered.
 */

import { readSound, writeSound } from './prefs'

type Listener = (on: boolean) => void

const listeners = new Set<Listener>()
let enabled = readSound()
let ctx: AudioContext | null = null

export function soundOn(): boolean {
  return enabled
}

export function subscribeSound(fn: Listener): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function ensure(): AudioContext | null {
  if (!enabled) return null
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Paper. A short filtered burst, the sound of a ticket being torn. */
export function paperTear(): void {
  const audio = ensure()
  if (!audio) return
  const now = audio.currentTime
  const length = Math.floor(audio.sampleRate * 0.16)
  const buffer = audio.createBuffer(1, length, audio.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    const u = i / length
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - u, 2.2) * 0.9
  }
  const source = audio.createBufferSource()
  source.buffer = buffer
  const filter = audio.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 2600
  filter.Q.value = 0.9
  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.1, now + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
  source.connect(filter).connect(gain).connect(audio.destination)
  source.start(now)
}

/** A soft tick as a snail takes its halfway split. */
export function splitTick(): void {
  const audio = ensure()
  if (!audio) return
  const now = audio.currentTime
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(1180, now)
  osc.frequency.exponentialRampToValueAtTime(760, now + 0.05)
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.045, now + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
  osc.connect(gain).connect(audio.destination)
  osc.start(now)
  osc.stop(now + 0.1)
}

/** The stamp: a low thud with a little paper underneath. */
export function stampThud(): void {
  const audio = ensure()
  if (!audio) return
  const now = audio.currentTime
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(120, now)
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.16)
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.16, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
  osc.connect(gain).connect(audio.destination)
  osc.start(now)
  osc.stop(now + 0.24)
  paperTear()
}

/** The crowd, rising for the last three seconds. Filtered noise, no samples. */
export function crowdSwell(seconds = 3): void {
  const audio = ensure()
  if (!audio) return
  const now = audio.currentTime
  const length = Math.floor(audio.sampleRate * 2)
  const buffer = audio.createBuffer(1, length, audio.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < length; i++) {
    // Brown-ish noise: warmer than white, closer to a room full of people.
    last = (last + (Math.random() * 2 - 1) * 0.06) * 0.996
    data[i] = last * 0.9
  }
  const source = audio.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const filter = audio.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 0.6
  filter.frequency.setValueAtTime(420, now)
  filter.frequency.linearRampToValueAtTime(1250, now + seconds)
  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(0.16, now + seconds * 0.92)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds + 0.5)
  source.connect(filter).connect(gain).connect(audio.destination)
  source.start(now)
  source.stop(now + seconds + 0.6)
}

export function setSound(on: boolean): void {
  enabled = on
  writeSound(on)
  if (on) ensure()
  for (const fn of listeners) fn(on)
}
