import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from '../router'
import { LiveValue, useHeatClock } from '../hooks'
import { heatFor, prefersReducedMotion, subscribeTick, tickAt } from '../engine/clock'
import {
  CYCLE_MS,
  RACE_MS,
  coveredCm,
  crowdAt,
  drawPace,
  formatCm,
  formatLive,
  formatTime,
  gapCm,
  standingsAt,
  type Heat,
} from '../engine/race'
import { getSnail } from '../data/snails'
import { Track } from '../components/Track'
import { Trackside } from '../components/Trackside'
import { Feed, formatMark, type PersonalLine } from '../components/Feed'
import { StartGate } from '../components/StartGate'
import { LeadFlash } from '../components/LeadFlash'
import { PhotoFinish, type FinishMoment } from '../components/PhotoFinish'
import { TicketSheet, TicketStub, type TicketPick } from '../components/Ticket'
import { addPick, readPicks, type Pick } from '../lib/storage'
import {
  gapText,
  nameOf,
  serialFor,
  snapshotFor,
  subscribeSnapshot,
  surname,
  type Snapshot,
} from '../lib/liveStore'
import { hasSeenHeat, markHeatSeen, readCamera, writeCamera, type Camera } from '../lib/prefs'
import { crowdSwell, splitTick } from '../lib/sound'
import { drawShareCard, shareOrDownload } from '../lib/shareCard'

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

function num(n: number): string {
  return Math.round(n).toLocaleString('en-GB')
}

/** The headline, written by the same snapshot as the track. */
function LeaderTitle({ heat }: { heat: Heat }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    return subscribeSnapshot(heat, (snap) => {
      const next = surname(nameOf(snap.leader.id))
      if (ref.current && ref.current.textContent !== next) ref.current.textContent = next
    })
  }, [heat])
  return <span ref={ref}>{surname(nameOf(heat.runs[0].snail.id))}</span>
}

/**
 * The ticker says what happened, in the language of the thing that happened.
 * While the leader is still out on the course it is a lead; once the leader is
 * at the leaf the ticker is a finish, and it counts the chase back from the leaf.
 */
export function tickerLine(snap: Snapshot): string {
  const lead = snap.leader
  const second = snap.second
  const leadName = surname(nameOf(lead.id)).toUpperCase()
  if (lead.progress >= 1) {
    if (!second) return `${leadName} AT THE LEAF`
    const chaseName = surname(nameOf(second.id)).toUpperCase()
    if (second.progress >= 1) return `${leadName} AT THE LEAF · ${chaseName} AT THE LEAF`
    return `${leadName} AT THE LEAF · ${chaseName} ${gapCm(lead.progress, second.progress).toFixed(1)} CM BACK`
  }
  const chase = second
    ? ` · ${gapCm(lead.progress, second.progress).toFixed(1)} CM ON ${surname(nameOf(second.id)).toUpperCase()}`
    : ''
  return `${leadName} LEADS · ${formatCm(coveredCm(lead.progress))} CM${chase}`
}

/** The caption inside the track panel: the same snapshot, the same leader. */
function TrackNote({ heat, over }: { heat: Heat; over: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    return subscribeSnapshot(heat, (snap) => {
      const el = ref.current
      if (!el || over) return
      el.textContent = `${nameOf(snap.leader.id)} leads · going damp · 14°C`
    })
  }, [heat, over])
  return (
    <span className="rule-label__note" ref={ref}>
      {`${nameOf(snapshotFor(heat, tickAt(Date.now())).leader.id)} leads · going damp · 14°C`}
    </span>
  )
}

/** The sticky line, written by the same snapshot as the headline. */
function TickerLine({ heat, over }: { heat: Heat; over: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    return subscribeSnapshot(heat, (snap) => {
      const el = ref.current
      if (!el) return
      if (over) {
        el.textContent = `${surname(nameOf(heat.winnerId)).toUpperCase()} WINS · ${formatTime(heat.winningTime)}`
        return
      }
      el.textContent = tickerLine(snap)
    })
  }, [heat, over])
  return (
    <span className="tickerbar__line" ref={ref}>
      {heat.events[0].text}
    </span>
  )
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

  // A visitor who arrives after the winning snail has already crossed still gets
  // the photo finish, once.
  useEffect(() => {
    if (clock.phase !== 'result' || !heat.finishers.length) return
    if (hasSeenHeat(heat.bucket)) return
    markHeatSeen(heat.bucket)
    setMoment({ id: heat.winnerId, time: heat.winningTime })
  }, [clock.phase, heat])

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

  const record = useMemo(() => {
    const recent = picks.slice(-5)
    const wins = recent.filter((p) => winnerOf(p.bucket) === p.snailId).length
    return { recent, wins, total: recent.length }
  }, [picks])

  const results = useMemo(() => {
    const snap = snapshotFor(heat, tickAt(heat.startsAt + RACE_MS))
    return snap.order.map((entry) => {
      const run = heat.runs.find((r) => r.snail.id === entry.id)!
      return {
        rank: entry.rank,
        snail: run.snail,
        lane: run.lane,
        cm: coveredCm(entry.progress),
        reached: entry.progress >= 1,
        time: run.finishTime,
        split: heat.splits[run.snail.id],
        gap:
          entry.rank === 1
            ? '—'
            : entry.progress >= 1
              ? 'at the leaf'
              : `−${gapCm(snap.leader.progress, entry.progress).toFixed(1)} cm`,
      }
    })
  }, [heat])

  const winner = getSnail(heat.winnerId)!
  const armedHeat = over ? nextHeat : heat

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

      <div className="tickerbar">
        <div className="wrap tickerbar__inner">
          <span className={`live-pill${over ? ' live-pill--over' : ''}`}>
            <span className="live-dot" aria-hidden="true" />
            {over ? 'Result' : 'Live'}
          </span>
          <TickerLine heat={heat} over={over} />
          <span className="tickerbar__meta">
            Heat {heat.number} · {clockLabel(heat.startsAt)}
          </span>
        </div>
      </div>

      <section className="hero">
        <div className="wrap hero__inner">
          <p className="kicker hero__kicker">
            <span>Heat {heat.number} of 720</span>
            <span className="dot-sep" aria-hidden="true" />
            <span>{dateLabel(clock.bucket)}</span>
            <span className="dot-sep" aria-hidden="true" />
            <span>Garden wall, England</span>
          </p>

          {over ? (
            <h1 className="hero__title display">
              {surname(winner.name)} wins<span className="hero__stop">.</span>
            </h1>
          ) : (
            <h1 className="hero__title display">
              <LeaderTitle heat={heat} /> leads<span className="hero__stop">.</span>
            </h1>
          )}

          <p className="hero__deck">
            {over ? (
              <>
                {formatTime(heat.winningTime)} over one hundred centimetres.{' '}
                {heat.finishers.length === 0
                  ? 'Nobody reached the leaf, which is not unusual.'
                  : heat.finishers.length === 1
                    ? 'One snail reached the leaf. The rest are still considering it.'
                    : `${heat.finishers.length} snails reached the leaf. The rest are still considering it.`}
              </>
            ) : (
              <>
                Twelve snails. One hundred centimetres. Ninety seconds of considered
                movement, and nobody in a hurry.
              </>
            )}
          </p>
        </div>
      </section>

      <section className="trackband" id="track" ref={trackRef} aria-label="The track">
        <div className="trackband__bar wrap">
          <div className="rule-label rule-label--flush">
            <h2 className="rule-label__text">The track</h2>
            {over ? (
              <span className="rule-label__note">
                {`Won by ${winner.name} in ${formatTime(heat.winningTime)}`}
              </span>
            ) : (
              <TrackNote heat={heat} over={over} />
            )}
          </div>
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
        </div>

        <div className={`trackband__stage${camera === 'trackside' ? ' is-trackside' : ''}`}>
          {camera === 'broadcast' ? (
            <Track
              heat={heat}
              backedId={backedId}
              over={over}
              onBack={handleBack}
              onFirstFinish={handleFirstFinish}
            />
          ) : (
            <Trackside
              heat={heat}
              selectedId={selectedId || heat.runs[0].snail.id}
              over={over}
              onSelect={setSelectedId}
              onBack={handleBack}
              backedId={backedId}
            />
          )}
          <StartGate heat={heat} />
        </div>

        {armed ? (
          <div className="standby wrap">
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

      <section className="band" aria-label="Race figures">
        <div className="wrap band__grid">
          <div className="stat">
            <span className="kicker">Race clock</span>
            <LiveValue
              className="stat__value num"
              render={(t) => formatLive(Math.min(t.elapsed, RACE_MS) / 1000)}
              srLabel="Race clock"
            />
            <span className="stat__note">of 1:30.0</span>
          </div>
          <div className="stat">
            <span className="kicker">To the leaf</span>
            <LiveValue
              className="stat__value num"
              render={(t) => (t.elapsed >= RACE_MS ? '0:00.0' : formatLive((RACE_MS - t.elapsed) / 1000))}
              srLabel="Time to the leaf"
            />
            <span className="stat__note">flag falls at 1:30</span>
          </div>
          <div className="stat">
            <span className="kicker">Next heat</span>
            <LiveValue
              className="stat__value num"
              render={(t) => formatLive(t.nextIn / 1000)}
              srLabel="Next heat countdown"
            />
            <span className="stat__note">gate {clockLabel(clock.bucket * CYCLE_MS + CYCLE_MS)}</span>
          </div>
          <div className="stat">
            <span className="kicker">In attendance</span>
            <LiveValue
              className="stat__value num"
              render={(t) => num(crowdAt(heat.attendancePeak, Math.min(t.elapsed, RACE_MS) / 1000))}
              srLabel="Crowd in attendance"
            />
            <span className="stat__note">standing room only</span>
          </div>
        </div>
      </section>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      <div className="wrap lower">
        <div className="lower__main">
          {over ? (
            <section className="results" aria-labelledby="results-h">
              <div className="rule-label">
                <h2 className="rule-label__text" id="results-h">
                  Finishing order
                </h2>
                <span className="rule-label__note">Flag at 1:30.00</span>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Pos</th>
                    <th scope="col">Snail</th>
                    <th scope="col" className="ta-r">
                      Covered
                    </th>
                    <th scope="col" className="ta-r">
                      Gap
                    </th>
                    <th scope="col" className="ta-r">
                      Halfway
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((row) => (
                    <tr key={row.snail.id} className={row.reached ? 'is-leaf' : undefined}>
                      <td className="num">{row.rank}</td>
                      <td>
                        <Link className="rowlink" to={`/snail/${row.snail.id}`}>
                          {row.snail.name}
                        </Link>
                        <span className="lanechip num">LN {String(row.lane).padStart(2, '0')}</span>
                      </td>
                      <td className="num ta-r">
                        {row.reached ? 'at the leaf' : `${formatCm(row.cm)} cm`}
                      </td>
                      <td className="num ta-r">{row.gap}</td>
                      <td className="num ta-r">{row.split ? formatMark(row.split) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="results__actions">
                <p className="results__note">
                  Drawn from the clock, not from a database. The same heat, on every
                  device, without a server.
                </p>
                <button
                  type="button"
                  className="btn btn--inline"
                  onClick={share}
                  disabled={shareState === 'working'}
                >
                  {shareState === 'working'
                    ? 'Drawing the card…'
                    : shareState === 'done'
                      ? 'Card saved or shared'
                      : 'Share the card'}
                </button>
              </div>
            </section>
          ) : null}

          <section aria-labelledby="feed-h">
            <div className="rule-label">
              <h2 className="rule-label__text" id="feed-h">
                Second by second
              </h2>
              <span className="rule-label__note">Unedited</span>
            </div>
            <Feed heat={heat} personal={personal} over={over} />
          </section>
        </div>

        <aside className="lower__side" aria-label="The notebook">
          <section className="panel panel--record">
            <div className="panel__head">
              <h2 className="kicker">Your ticket</h2>
              <span className="kicker">Local only</span>
            </div>
            {record.total === 0 ? (
              <p className="record__score record__score--empty">No picks yet</p>
            ) : (
              <p className="record__score">
                <strong className="num">{record.wins}</strong> of{' '}
                <span className="num">{record.total}</span> heats
              </p>
            )}
            <div className="record__dots" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, i) => {
                const entry = record.recent[i]
                if (!entry) return <span className="dot" key={i} />
                const won = winnerOf(entry.bucket) === entry.snailId
                return <span className={`dot${won ? ' dot--won' : ' dot--lost'}`} key={i} />
              })}
            </div>
            <p className="record__line">
              {pick ? (
                <>
                  Your stub reads <strong>{getSnail(pick.id)?.name}</strong>, lane{' '}
                  {String(pick.lane).padStart(2, '0')},{' '}
                  <span className="num">{serialFor(heat.number, pick.lane)}</span>.
                </>
              ) : (
                <>No ticket yet. Tap a snail on the track to tear one off.</>
              )}
            </p>
            {pick ? (
              <button type="button" className="textbtn" onClick={() => setTicketOpen(true)}>
                Open the ticket
              </button>
            ) : null}
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2 className="kicker">The crowd</h2>
              <span className="kicker">{over ? 'Dispersing' : 'Settling'}</span>
            </div>
            <LiveValue
              className="panel__value num"
              render={(t) => num(crowdAt(heat.attendancePeak, Math.min(t.elapsed, RACE_MS) / 1000))}
              srLabel="Crowd in attendance"
            />
            <p className="panel__note">in attendance, most of them related to a snail.</p>
          </section>

          <section className="panel panel--next">
            <div className="panel__head">
              <h2 className="kicker">Next heat</h2>
              <span className="kicker">No. {nextHeat.number}</span>
            </div>
            <p className="panel__value panel__value--clock num">
              <LiveValue render={(t) => formatLive(t.nextIn / 1000)} srLabel="Next heat countdown" />
            </p>
            <p className="panel__note">
              Gate at {clockLabel(nextHeat.startsAt)}. Twelve snails, unchanged in outlook.
            </p>
            <button type="button" className="btn" onClick={jump}>
              Go to the gate
            </button>
          </section>

          <section className="panel panel--field">
            <div className="panel__head">
              <h2 className="kicker">The field</h2>
              <span className="kicker">{heat.runs.length} starters</span>
            </div>
            <ul className="fieldlist">
              {heat.runs
                .slice()
                .sort((a, b) => a.lane - b.lane)
                .map((run) => (
                  <li key={run.snail.id}>
                    <span className="fieldlist__lane num">{String(run.lane).padStart(2, '0')}</span>
                    <Link to={`/snail/${run.snail.id}`} className="fieldlist__name">
                      {run.snail.name}
                    </Link>
                    <span className="fieldlist__speed num">{run.snail.topSpeed.toFixed(2)}</span>
                  </li>
                ))}
            </ul>
            <p className="panel__foot kicker">Lane · top speed, cm/s · tap a name for the form book</p>
          </section>
        </aside>
      </div>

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
