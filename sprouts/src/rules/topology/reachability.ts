import { remainingDegree } from '../engine/degree'
import type { ConnectablePair, GameState } from '../models'
import { analyzeVectorState } from './cache'

export function enumerateConnectablePairs(state: GameState): ConnectablePair[] {
  const analysis = analyzeVectorState(state)
  const live = state.nodes.filter((node) => remainingDegree(node) > 0)
  const pairs: ConnectablePair[] = []
  for (let index = 0; index < live.length; index++) {
    const from = live[index]
    const fromFaces = analysis.nodeFaceIds[from.id] ?? []
    if (remainingDegree(from) >= 2) {
      fromFaces.forEach((faceId) => pairs.push({ fromNodeId: from.id, toNodeId: from.id, faceId }))
    }
    for (let next = index + 1; next < live.length; next++) {
      const to = live[next]
      const sharedFaces = fromFaces.filter((faceId) => (analysis.nodeFaceIds[to.id] ?? []).includes(faceId))
      sharedFaces.forEach((faceId) => pairs.push({ fromNodeId: from.id, toNodeId: to.id, faceId }))
    }
  }
  return pairs
}
