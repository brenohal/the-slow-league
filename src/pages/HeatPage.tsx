import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from '../router'
import { heatFor, prefersReducedMotion, type Tick } from '../engine/clock'
import { formatLive, formatTime } from '../engine/race'
import { RACE_SECONDS, heatPath, replayTick, resolveHeatBucket } from '../lib/heatLink'
import { useMeta } from '../lib/meta'
import { RaceStage } from '../components/RaceStage'
import { LiveResults } from '../components/LiveResults'
import { readCamera, readStageView, writeCamera, writeStageView, type Camera } from '../lib/prefs'
import { hasWebGL, initialView, type View } from '../stage/logic'
import { getSnail } from '../data/snails'
import { serialFor } from '../lib/liveStore'
import { drawShareCard, shareOrDownload } from '../lib/shareCard'
import { EmptyLane } from '../components/EmptyLane'

/** The d= parameter, read from the address bar. */
function dayParam(): string | null {
  return new URLSearchParams(window.location.search).get('d')
}

function dayLabel(ms: number): string {
  return new Date(ms).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function clockLabel(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function NotOnTheCard({ raw }: { raw: string }) {
  const shown = /^\d{1,6}$/.test(raw) ? raw : ''
  useMeta({
    title: 'That heat is not on the card — The Slow League',
    description: 'No heat by that number. The card holds heats 1 to 720, and only those already run.',
  })

  return (
    <section className="wrap blank">
      <EmptyLane />
      <h1 className="display blank__title">
        {shown ? `No heat ${shown}.` : 'No such heat.'}
      </h1>
      <p className="blank__note">
        The card holds heats one to seven hundred and twenty, and only those that
        have been run. This one is not among them.
      </p>
      <div className="blank__actions">
        <Link className="btn" to="/archive">
          See the heats that were run
        </Link>
        <Link className="textlink" to="/">
          Watch the live heat
        </Link>
      </div>
    </section>
  )
}

/**
 * A finished heat on its own page: the result, a replay you drive, and an
 * address that keeps working. The heat is derived from its bucket, so the page
 * needs no database and no server.
 */
export function HeatPage({ raw }: { raw: string }) {
  const [day] = useState(dayParam)
  const bucket = useMemo(() => resolveHeatBucket(raw, day, Date.now()), [raw, day])

  if (bucket == null) return <NotOnTheCard raw={raw} />
  return <FinishedHeat bucket={bucket} />
}

function FinishedHeat({ bucket }: { bucket: number }) {
  const heat = heatFor(bucket)
  const winner = getSnail(heat.winnerId)!
  const finishers = heat.finishers.length
  const seconds = useRef(0)
  const [position, setPosition] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [camera, setCamera] = useState<Camera>(() => readCamera())
  const [view, setView] = useState<View>(() =>
    initialView(readStageView(), { reducedMotion: prefersReducedMotion(), webgl: hasWebGL() }),
  )
  const [status, setStatus] = useState('')
  const [shareState, setShareState] = useState<'idle' | 'working' | 'done'>('idle')
  const [reduced] = useState(() => prefersReducedMotion())

  const path = heatPath(heat)

  useMeta({
    title: `Heat ${heat.number} — ${winner.name}, ${formatTime(heat.winningTime)} | The Slow League`,
    description: `Heat ${heat.number}, run on ${dayLabel(heat.startsAt)}. ${winner.name} took it in ${formatTime(
      heat.winningTime,
    )}. The replay is yours to drive.`,
    path,
  })

  useEffect(() => {
    writeCamera(camera)
  }, [camera])

  // The replay clock: a number the page owns, read by the stage on every frame.
  const clock = useMemo(() => {
    return (): Tick => replayTick(heat, seconds.current)
  }, [heat])

  const seek = (value: number) => {
    const next = Math.max(0, Math.min(RACE_SECONDS, value))
    seconds.current = next
    setPosition(next)
  }

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      const delta = (now - last) / 1000
      last = now
      const next = Math.min(RACE_SECONDS, seconds.current + delta)
      seconds.current = next
      setPosition(next)
      if (next >= RACE_SECONDS) {
        setPlaying(false)
        return
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  const atTheEnd = position >= RACE_SECONDS
  const toggle = () => {
    if (atTheEnd) {
      seek(0)
      setPlaying(true)
      return
    }
    setPlaying((p) => !p)
  }

  const copy = async () => {
    const url = window.location.origin + path
    try {
      await navigator.clipboard.writeText(url)
      setStatus('On the clipboard. It will keep.')
    } catch {
      setStatus(`Copy it by hand: ${url}`)
    }
  }

  const share = async () => {
    const run = heat.runs.find((r) => r.snail.id === heat.winnerId)
    if (!run) return
    setShareState('working')
    try {
      const blob = await drawShareCard({
        name: winner.name,
        time: formatTime(heat.winningTime),
        heatNumber: heat.number,
        lane: run.lane,
        serial: serialFor(heat.number, run.lane),
        shell: winner.shell,
      })
      await shareOrDownload(
        blob,
        `slow-league-heat-${heat.number}.png`,
        `${winner.name} — ${formatTime(heat.winningTime)}`,
      )
      setShareState('done')
    } catch {
      setShareState('idle')
    }
  }

  const toggleView = () => {
    const next: View = view === 'stage' ? 'flat' : 'stage'
    writeStageView(next)
    setView(next)
  }

  return (
    <div className="wrap heatpage">
      <div className="crumbs">
        <Link to="/">Live</Link>
        <span aria-hidden="true">/</span>
        <Link to="/archive">Archive</Link>
        <span aria-hidden="true">/</span>
        <span>Heat {heat.number}</span>
      </div>

      <header className="pagehead heatpage__head">
        <div className="pagehead__main">
          <h1 className="display pagehead__title">
            {winner.name} took heat {heat.number}.
          </h1>

          <p className="heatpage__meta">
            <span>{dayLabel(heat.startsAt)}</span>
            <span className="dot-sep" aria-hidden="true" />
            <span className="num">Gate {clockLabel(heat.startsAt)}</span>
            <span className="dot-sep" aria-hidden="true" />
            <span className="num">Heat {heat.number} of 720</span>
          </p>

          <div className="heatpage__win">
            <span className="heatpage__time num">{formatTime(heat.winningTime)}</span>
            <span className="heatpage__win-note">
              over one hundred centimetres of garden wall
            </span>
          </div>

          <p className="heatpage__standfirst">
            {finishers} {finishers === 1 ? 'snail' : 'snails'} reached the leaf before
            the flag; the other {heat.runs.length - finishers} were still somewhere
            on the wall.
          </p>
          <p className="heatpage__state">
            The flag fell at 1:30. This heat is finished. The replay below is the
            same race, second for second.
          </p>
        </div>

        <aside className="pagehead__side">
          <p className="pagehead__folio">The result sheet</p>
          <p className="pagehead__note">
            A heat keeps its own address. The day travels in the link, so it will
            still print the same race next week.
          </p>
          <div className="heatpage__links">
            <button type="button" className="btn btn--inline" onClick={copy}>
              Copy the heat link
            </button>
            <Link className="textlink" to={`/snail/${winner.id}`}>
              {winner.name} in the form book
            </Link>
            <Link className="textlink" to="/archive">
              The archive
            </Link>
          </div>
          {status ? (
            <p className="heatpage__status" role="status">
              {status}
            </p>
          ) : null}
        </aside>
      </header>

      <section className="trackband" aria-label="The replay">
        <div className="trackband__bar">
          <div className="sectionhead">
            <h2 className="sectionhead__text">The replay</h2>
            <span className="sectionhead__note">
              {`Won by ${winner.name} in ${formatTime(heat.winningTime)}`}
            </span>
          </div>
          <div className="trackband__controls">
            <div className="camera" role="group" aria-label="Camera">
              <button
                type="button"
                className={`camera__btn${camera === 'broadcast' ? ' is-on' : ''}`}
                aria-pressed={camera === 'broadcast'}
                onClick={() => setCamera('broadcast')}
              >
                Broadcast
              </button>
              <button
                type="button"
                className={`camera__btn${camera === 'trackside' ? ' is-on' : ''}`}
                aria-pressed={camera === 'trackside'}
                onClick={() => setCamera('trackside')}
              >
                Trackside
              </button>
            </div>
            {reduced ? null : (
              <button
                type="button"
                className={`viewtoggle${view === 'flat' ? ' is-on' : ''}`}
                aria-pressed={view === 'flat'}
                onClick={toggleView}
              >
                Flat lanes
              </button>
            )}
          </div>
        </div>

        <div className={`trackband__stage${camera === 'trackside' ? ' is-trackside' : ''}`}>
          <RaceStage
            heat={heat}
            backedId={null}
            over
            camera={camera}
            selectedId={winner.id}
            view={reduced ? 'flat' : view}
            clock={clock}
            interactive={false}
            onBack={() => undefined}
            onSelect={() => undefined}
            onFirstFinish={() => undefined}
            onFallback={() => setView('flat')}
          />
        </div>

        <div className="replaybar">
          <button
            type="button"
            className="btn replaybar__btn"
            onClick={toggle}
            aria-label={playing ? 'Pause the replay' : atTheEnd ? 'Play the replay again' : 'Play the replay'}
          >
            {playing ? 'Pause' : atTheEnd ? 'Again' : 'Play'}
          </button>
          <input
            className="replaybar__scrub"
            type="range"
            min={0}
            max={RACE_SECONDS}
            step={0.1}
            value={position}
            aria-label="The replay clock, in seconds"
            onChange={(event) => {
              setPlaying(false)
              seek(Number(event.target.value))
            }}
          />
          <span className="replaybar__time num">{formatLive(position)}</span>
        </div>
      </section>

      <LiveResults heat={heat} onShare={share} shareState={shareState} heatLink={false} />

      <div className="heatpage__foot">
        <p>
          Same heat, same second, on every device. No server decides this one; the
          clock does. The address carries the day, so it keeps working.
        </p>
        <Link className="textlink" to="/">
          Watch the live heat
        </Link>
      </div>
    </div>
  )
}
