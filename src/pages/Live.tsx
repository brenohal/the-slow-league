import { useEffect, useMemo, useRef, useState } from 'react'
import { useHeatClock, LiveValue } from '../hooks'
import { heatFor, prefersReducedMotion, subscribeTick } from '../engine/clock'
import { RACE_MS, coveredCm, drawPace, formatCm, formatLive, formatTime } from '../engine/race'
import { getSnail } from '../data/snails'
import { RaceStage } from '../components/RaceStage'
import { Feed, type PersonalLine } from '../components/Feed'
import { StartGate } from '../components/StartGate'
import { LeadFlash } from '../components/LeadFlash'
import { PhotoFinish, type FinishMoment } from '../components/PhotoFinish'
import { TicketSheet, TicketStub, type TicketPick } from '../components/Ticket'
import { addPick, readPicks, type Pick } from '../lib/storage'
import { nameOf, serialFor, subscribeSnapshot } from '../lib/liveStore'
import {
  hasSeenHeat,
  markHeatSeen,
  readCamera,
  readStageView,
  writeCamera,
  writeStageView,
  type Camera,
} from '../lib/prefs'
import { hasWebGL, initialView, type View } from '../stage/logic'
import { crowdSwell, splitTick } from '../lib/sound'
import { drawShareCard, shareOrDownload } from '../lib/shareCard'
import { LiveHero } from '../components/LiveHero'
import { TickerBar, TrackNote } from '../components/LiveChrome'
import { LiveRail, type RailRecord } from '../components/LiveRail'
import { LiveResults } from '../components/LiveResults'
import { StableBand } from '../components/Stable'

const BACKING_LINES = [
  'A decision taken on instinct, and almost no evidence.',
  'Your support is entered in the local ledger.',
  'The household has been informed. They are indifferent.',
  'You have chosen. The snail has not been told.',
  'A bold reading of very little form.',
]

function winnerOf(bucket: number): string {
  return drawPace(bucket).reduce((a, b) => (b.finishTime < a.finishTime ? b : a)).snail.id
}

function dateLabel(bucket: number): string {
  return new Date(heatFor(bucket).startsAt).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function clockLabel(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export function Live() {
  const clock = useHeatClock()
  const heat = heatFor(clock.bucket)
  const nextHeat = heatFor(clock.bucket + 1)
  const over = clock.phase !== 'live'

  const [picks, setPicks] = useState<Pick[]>(() => readPicks())
  const [personal, setPersonal] = useState<PersonalLine[]>([])
  const [armed, setArmed] = useState(false)
  const [announce, setAnnounce] = useState('')
  const [camera, setCamera] = useState<Camera>(() => readCamera())
  // The 3D stage is the default. Reduced motion, a browser without WebGL and a
  // device that failed the frame-rate gate all get the flat lanes instead.
  const [view, setView] = useState<View>(() =>
    initialView(readStageView(), {
      reducedMotion: prefersReducedMotion(),
      webgl: hasWebGL(),
    }),
  )
  const [reduced, setReduced] = useState(() => prefersReducedMotion())
  const mode: View = reduced ? 'flat' : view
  const [selectedId, setSelectedId] = useState('')
  const [ticketOpen, setTicketOpen] = useState(false)
  const [moment, setMoment] = useState<FinishMoment | null>(null)
  const [shareState, setShareState] = useState<'idle' | 'working' | 'done'>('idle')
  const trackRef = useRef<HTMLElement>(null)
  const announcedAt = useRef(0)

  const backedId = useMemo(
    () => picks.find((p) => p.bucket === clock.bucket)?.snailId ?? null,
    [picks, clock.bucket],
  )

  const pick: TicketPick | null = useMemo(() => {
    if (!backedId) return null
    const run = heat.runs.find((r) => r.snail.id === backedId)
    return run ? { id: run.snail.id, lane: run.lane } : null
  }, [backedId, heat])

  useEffect(() => {
    writeCamera(camera)
  }, [camera])

  // Follow the system setting if it changes while the page is open.
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    const onChange = () => setReduced(query.matches)
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])

  // A stage that crawls or fails drops to the flat lanes for this visit only.
  // It is not saved: the next visit tries the stage again, and only a choice the
  // visitor makes with the toggle is remembered.
  const fallbackToFlat = () => {
    setView('flat')
  }

  const toggleView = () => {
    const next: View = mode === 'stage' ? 'flat' : 'stage'
    writeStageView(next)
    setView(next)
  }

  useEffect(() => {
    setPersonal([])
    setArmed(false)
    setMoment(null)
    setShareState('idle')
    const first = picks.find((p) => p.bucket === clock.bucket)?.snailId
    setSelectedId(first ?? heat.runs[0].snail.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock.bucket])

  // Screen-reader commentary: one leader line every few seconds, and the result
  // read once the flag falls.
  useEffect(() => {
    let leader = ''
    const unsub = subscribeSnapshot(heat, (snap) => {
      if (snap.tick.phase !== 'live') return
      if (snap.leader.id === leader) return
      if (snap.tick.now - announcedAt.current < 4000) return
      leader = snap.leader.id
      announcedAt.current = snap.tick.now
      setAnnounce(
        `${nameOf(leader)} leads, at ${formatCm(coveredCm(snap.leader.progress))} centimetres.`,
      )
    })
    return unsub
  }, [heat])

  useEffect(() => {
    if (clock.phase !== 'result') return
    setAnnounce(`${nameOf(heat.winnerId)} wins heat ${heat.number} in ${formatTime(heat.winningTime)}.`)
  }, [clock.phase, heat])

  // Sound: a tick at each halfway split, a crowd for the closing three seconds.
  useEffect(() => {
    const ticked = new Set<string>()
    let swelled = false
    return subscribeTick((tick) => {
      if (tick.bucket !== heat.bucket || tick.phase !== 'live') return
      const secs = Math.min(tick.elapsed, RACE_MS) / 1000
      for (const run of heat.runs) {
        const split = heat.splits[run.snail.id]
        if (split == null || secs < split || ticked.has(run.snail.id)) continue
        ticked.add(run.snail.id)
        splitTick()
      }
      if (!swelled && secs >= RACE_MS / 1000 - 3) {
        swelled = true
        crowdSwell(3)
      }
    })
  }, [heat])

  // The photo finish opens only on a finish the visitor watched: the track
  // calls handleFirstFinish at the flag. A reload during a result must not
  // throw the card over the page.

  const handleBack = (id: string) => {
    const snail = getSnail(id)
    if (!snail) return
    setPicks(addPick({ bucket: clock.bucket, snailId: id }))
    const secs = Math.min(Date.now() - heat.startsAt, RACE_MS) / 1000
    const line = BACKING_LINES[Math.floor((heat.number + id.length) % BACKING_LINES.length)]
    setPersonal((prev) => [
      ...prev.filter((p) => p.snailId !== id),
      { t: secs, snailId: id, text: `You are backing ${snail.name}. ${line}` },
    ])
    setSelectedId(id)
    setTicketOpen(true)
  }

  const handleFirstFinish = (id: string, time: number) => {
    if (hasSeenHeat(heat.bucket)) return
    markHeatSeen(heat.bucket)
    setMoment({ id, time })
    try {
      navigator.vibrate?.(30)
    } catch {
      /* no haptics, no matter */
    }
  }

  const record: RailRecord = useMemo(() => {
    const recent = picks.slice(-5)
    const wins = recent.filter((p) => winnerOf(p.bucket) === p.snailId).length
    const dots = Array.from({ length: 5 }, (_, i) => {
      const entry = recent[i]
      if (!entry) return null
      return winnerOf(entry.bucket) === entry.snailId
    })
    return { wins, total: recent.length, dots }
  }, [picks])

  const winner = getSnail(heat.winnerId)!

  const jump = () => {
    setArmed(true)
    trackRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const share = async () => {
    const id = moment?.id ?? heat.winnerId
    const time = moment?.time ?? heat.winningTime
    const snail = getSnail(id)
    const run = heat.runs.find((r) => r.snail.id === id)
    if (!snail || !run) return
    setShareState('working')
    try {
      const blob = await drawShareCard({
        name: snail.name,
        time: formatTime(time),
        heatNumber: heat.number,
        lane: run.lane,
        serial: serialFor(heat.number, run.lane),
        shell: snail.shell,
      })
      await shareOrDownload(blob, `slow-league-heat-${heat.number}.png`, `${snail.name} — ${formatTime(time)}`)
      setShareState('done')
    } catch {
      setShareState('idle')
    }
  }

  return (
    <>
      <LeadFlash heat={heat} />
      <TickerBar heat={heat} over={over} date={dateLabel(clock.bucket)} />

      <div className="wrap live">
        <LiveHero heat={heat} over={over} date={dateLabel(clock.bucket)} />

        <section className="trackband" id="track" ref={trackRef} aria-label="The track">
          <div className="trackband__bar">
            <div className="sectionhead">
              <h2 className="sectionhead__text">The track</h2>
              {over ? (
                <span className="sectionhead__note">
                  {`Won by ${winner.name} in ${formatTime(heat.winningTime)}`}
                </span>
              ) : (
                <TrackNote heat={heat} over={over} />
              )}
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
                  className={`viewtoggle${mode === 'flat' ? ' is-on' : ''}`}
                  aria-pressed={mode === 'flat'}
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
              backedId={backedId}
              over={over}
              camera={camera}
              selectedId={selectedId || heat.runs[0].snail.id}
              view={mode}
              onBack={handleBack}
              onSelect={setSelectedId}
              onFirstFinish={handleFirstFinish}
              onFallback={fallbackToFlat}
            />
            <StartGate heat={heat} />
          </div>

          {armed ? (
            <div className="standby">
              <div>
                <span className="kicker">Standing by</span>
                <p className="standby__line">
                  Heat {nextHeat.number} lifts at {clockLabel(nextHeat.startsAt)}. The page switches
                  by itself. You do not need to reload anything.
                </p>
              </div>
              <span className="standby__clock num">
                <LiveValue render={(t) => formatLive(t.nextIn / 1000)} srLabel="Time until the next heat" />
              </span>
            </div>
          ) : null}
        </section>

        {over ? <LiveResults heat={heat} onShare={share} shareState={shareState} /> : null}

        <LiveRail
          heat={heat}
          nextHeat={nextHeat}
          record={record}
          pick={pick}
          onOpenTicket={() => setTicketOpen(true)}
          onJump={jump}
        />

        <section className="entryband" id="entry" aria-label="Your snail and today's card">
          <StableBand />
        </section>

        <section className="feedband" aria-labelledby="feed-h">
          <div className="sectionhead">
            <h2 className="sectionhead__text" id="feed-h">
              Second by second
            </h2>
            <span className="sectionhead__note">Unedited · newest first</span>
          </div>
          <Feed heat={heat} personal={personal} over={over} />
        </section>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      <TicketSheet
        heat={heat}
        pick={pick}
        open={ticketOpen && !!pick}
        record={{ wins: record.wins, total: record.total }}
        onClose={() => setTicketOpen(false)}
      />
      {ticketOpen ? null : <TicketStub heat={heat} pick={pick} onOpen={() => setTicketOpen(true)} />}
      <PhotoFinish
        heat={heat}
        moment={moment}
        onClose={() => setMoment(null)}
        onShare={share}
        shareState={shareState}
      />
    </>
  )
}
