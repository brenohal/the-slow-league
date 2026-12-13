import { useEffect, useRef, useState } from 'react'
import type { Heat } from '../engine/race'
import type { Tick } from '../engine/clock'
import type { Camera } from '../lib/prefs'
import type { View } from '../stage/logic'
import { fpsGate, towerPlacement } from '../stage/logic'
import type { StageHandle } from '../stage/runtime'
import { StandingsTower } from './StandingsTower'
import { Track } from './Track'
import { Trackside } from './Trackside'

interface Props {
  heat: Heat
  backedId: string | null
  over: boolean
  camera: Camera
  selectedId: string
  view: View
  onBack: (id: string) => void
  onSelect: (id: string) => void
  onFirstFinish: (id: string, time: number) => void
  onFallback: (reason: 'slow' | 'fatal') => void
  /** A clock the page drives, for a finished heat. */
  clock?: () => Tick
  /** A finished heat reads; it does not invite a tap. */
  interactive?: boolean
}

/**
 * The track band's stage. It shows the 3D field by default, with the flat lanes
 * underneath as the first paint and as the fallback. The 3D code is a dynamic
 * import: until it lands, the flat lanes are the race, and if it never lands the
 * page never breaks.
 */
export function RaceStage(props: Props) {
  const { heat, backedId, over, camera, selectedId, view, clock, interactive = true } = props
  const hostRef = useRef<HTMLDivElement>(null)
  const handleRef = useRef<StageHandle | null>(null)
  const [ready, setReady] = useState(false)
  const [placement, setPlacement] = useState(() =>
    towerPlacement(typeof window === 'undefined' ? 390 : window.innerWidth),
  )

  // The standings strip goes under the track on a phone and over the wall band
  // on a desk screen. The CSS does the work; this marks which is which.
  useEffect(() => {
    const onResize = () => setPlacement(towerPlacement(window.innerWidth))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const onBackRef = useRef(props.onBack)
  const selectedRef = useRef(selectedId)
  const finishRef = useRef(props.onFirstFinish)
  const fallbackRef = useRef(props.onFallback)
  onBackRef.current = props.onBack
  selectedRef.current = selectedId
  finishRef.current = props.onFirstFinish
  fallbackRef.current = props.onFallback

  useEffect(() => {
    if (view !== 'stage') return
    const host = hostRef.current
    if (!host) return
    let cancelled = false
    let handle: StageHandle | null = null
    let probe = 0
    let loadedCleanup = () => {}

    import('../stage/runtime')
      .then(({ mountStage }) => {
        if (cancelled) return
        handle = mountStage(host, {
          heat,
          camera,
          clock,
          getSelectedId: () => selectedRef.current,
          onBack: (id) => onBackRef.current(id),
          onFirstFinish: (id, time) => finishRef.current(id, time),
          onFatal: () => fallbackRef.current('fatal'),
        })
        handleRef.current = handle
        setReady(true)

        // The frame-rate gate. It ignores the cold frames of its first half
        // second, then times two seconds of real drawing; under 40 fps the flat
        // lanes take over and the device remembers why.
        //
        // It waits for the page to finish loading first. Fonts, the feed and the
        // first paint are the page's work, not the stage's, and timing them
        // would send a capable phone to the flat lanes for the wrong reason.
        const gate = fpsGate()
        let beat = 0
        const step = (now: number) => {
          const verdict = gate.frame(now)
          if (verdict === 'wait') {
            probe = requestAnimationFrame(step)
            return
          }
          host.dataset.fps = gate.fps.toFixed(1)
          if (verdict === 'fail') fallbackRef.current('slow')
        }
        const begin = () => {
          if (!cancelled) probe = requestAnimationFrame(step)
        }
        if (document.readyState === 'complete') {
          beat = window.setTimeout(begin, 150)
        } else {
          window.addEventListener('load', begin, { once: true })
        }
        loadedCleanup = () => {
          window.clearTimeout(beat)
          window.removeEventListener('load', begin)
        }
      })
      .catch(() => {
        if (!cancelled) fallbackRef.current('fatal')
      })

    return () => {
      cancelled = true
      loadedCleanup()
      cancelAnimationFrame(probe)
      handle?.destroy()
      if (handleRef.current === handle) handleRef.current = null
      setReady(false)
    }
    // The camera is applied through the handle, so changing it does not rebuild
    // the scene. A new heat does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [view, heat, clock])

  useEffect(() => {
    handleRef.current?.setCamera(camera)
  }, [camera])

  const flat =
    camera === 'broadcast' ? (
      <Track
        heat={heat}
        backedId={backedId}
        over={over}
        clock={clock}
        onBack={props.onBack}
        onFirstFinish={props.onFirstFinish}
      />
    ) : (
      <Trackside
        heat={heat}
        selectedId={selectedId || heat.runs[0].snail.id}
        over={over}
        clock={clock}
        onSelect={props.onSelect}
        onBack={props.onBack}
        backedId={backedId}
      />
    )

  if (view === 'flat') return flat

  return (
    <div className="stagewrap" data-placement={placement}>
      <div className="stage3d" ref={hostRef} data-ready={ready}>
        {ready ? (
          interactive ? <p className="stage3d__hint">Tap a snail to back it</p> : null
        ) : (
          // The race is painted at once, in flat lanes, while the stage loads.
          flat
        )}
      </div>
      <StandingsTower
        heat={heat}
        backedId={backedId}
        onBack={props.onBack}
        clock={clock}
        interactive={interactive}
      />
    </div>
  )
}
