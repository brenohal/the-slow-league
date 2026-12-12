import { describe, expect, it } from 'vitest'
import { tickerLine } from './ticker'
import type { Snapshot } from './liveStore'
import type { Standing } from '../engine/race'

function at(id: string, progress: number, rank: number): Standing {
  return { id, progress, rank, lane: rank } as Standing
}

function snapshot(leader: Standing, second: Standing | null): Snapshot {
  return {
    leader,
    second,
    order: second ? [leader, second] : [leader],
    secs: 0,
  } as Snapshot
}

describe('the ticker line', () => {
  it('reports a lead in centimetres while the leader is on the course', () => {
    expect(tickerLine(snapshot(at('nora-petty', 0.5, 1), at('bertram-ock', 0.49, 2)))).toBe(
      'PETTY LEADS · 50.0 CM · 1.0 CM ON OCK',
    )
  })

  it('reports a lead with no chaser', () => {
    expect(tickerLine(snapshot(at('nora-petty', 0.5, 1), null))).toBe('PETTY LEADS · 50.0 CM')
  })

  it('counts the chase back from the leaf once the leader has finished', () => {
    expect(tickerLine(snapshot(at('nora-petty', 1, 1), at('bertram-ock', 0.966, 2)))).toBe(
      'PETTY AT THE LEAF · OCK 3.4 CM BACK',
    )
  })

  it('reports both snails at the leaf', () => {
    expect(tickerLine(snapshot(at('nora-petty', 1, 1), at('bertram-ock', 1, 2)))).toBe(
      'PETTY AT THE LEAF · OCK AT THE LEAF',
    )
  })

  it('reports a lone finisher', () => {
    expect(tickerLine(snapshot(at('rufus-gable', 1, 1), null))).toBe('GABLE AT THE LEAF')
  })
})
