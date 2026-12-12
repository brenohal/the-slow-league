/**
 * The ticker line. Pure text from one snapshot, so the words and the numbers
 * cannot disagree with the track.
 */
import { coveredCm, formatCm, gapCm } from '../engine/race'
import { nameOf, surname, type Snapshot } from './liveStore'

/**
 * While the leader is out on the course the ticker is a lead. Once the leader
 * is at the leaf it is a finish, and the chase is counted back from the leaf.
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
