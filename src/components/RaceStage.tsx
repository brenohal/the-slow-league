import { useEffect, useRef, useState } from 'react'
import type { Heat } from '../engine/race'
import type { Camera } from '../lib/prefs'
import type { View } from '../stage/logic'
import { gateVerdict } from '../stage/logic'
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
}

/**
 * The track band's stage. It shows the 3D field by default, with the flat lanes
 * underneath as the first paint and as the fallback. The 3D code is a dynamic
 * import: until it lands, the flat lanes are the race, and if it never lands the
 * page never breaks.
 */
export function RaceStage(props: Props) {
  const { heat, backedId, over, camera, selectedId, view } = props
  const hostRef = useRef<HTMLDivElement>(null)
  const handleRef = useRef<StageHandle | null>(null)
  const [ready, setReady] = useState(false)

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

    import('../stage/runtime')
      .then(({ mountStage }) => {
        if (cancelled) return
        handle = mountStage(host, {
          heat,
          camera,
          getSelectedId: () => selectedRef.current,
          onBack: (id) => onBackRef.current(id),
          onFirstFinish: (id, time) => finishRef.current(id, time),
          onFps: (frames, elapsed) => {
            if (gateVerdict(frames, elapsed) === 'fail') fallbackRef.current('slow')
          },
          onFatal: () => fallbackRef.current('fatal'),
        })
        handleRef.current = handle
        setReady(true)
      })
      .catch(() => {
        if (!cancelled) fallbackRef.current('fatal')
      })

    return () => {
      cancelled = true
      handle?.destroy()
      if (handleRef.current === handle) handleRef.current = null
      setReady(false)
    }
    // The camera is applied through the handle, so changing it does not rebuild
    // the scene. A new heat does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, heat])

  useEffect(() => {
    handleRef.current?.setCamera(camera)
  }, [camera])

  if (view === 'flat') {
    return camera === 'broadcast' ? (
      <Track
        heat={heat}
        backedId={backedId}
        over={over}
        onBack={props.onBack}
        onFirstFinish={props.onFirstFinish}
      />
    ) : (
      <Trackside
        heat={heat}
        selectedId={selectedId || heat.runs[0].snail.id}
        over={over}
        onSelect={props.onSelect}
        onBack={props.onBack}
        backedId={backedId}
      />
    )
  }

  return (
    <div className="stage3d" ref={hostRef} data-ready={ready}>
      {!ready ? (
        // The race is painted at once, in flat lanes, while the stage loads.
        camera === 'broadcast' ? (
          <Track
            heat={heat}
            backedId={backedId}
            over={over}
            onBack={props.onBack}
            onFirstFinish={props.onFirstFinish}
          />
        ) : (
          <Trackside
            heat={heat}
            selectedId={selectedId || heat.runs[0].snail.id}
            over={over}
            onSelect={props.onSelect}
            onBack={props.onBack}
            backedId={backedId}
          />
        )
      ) : (
        <>
          <p className="stage3d__hint">Tap a snail to back it</p>
          <StandingsTower heat={heat} backedId={backedId} onBack={props.onBack} />
        </>
      )}
    </div>
  )
}
