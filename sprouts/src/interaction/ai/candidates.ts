import { enumerateConnectablePairs, routeConnectablePair, validateMoveDraft, type GameState, type LegalMoveCandidate } from '@/rules'

export function generateAICandidates(state: GameState, limit = 48): LegalMoveCandidate[] {
  const candidates: LegalMoveCandidate[] = []
  for (const pair of enumerateConnectablePairs(state)) {
    const routed = routeConnectablePair(state, pair)
    if (!routed.ok || !validateMoveDraft(state, routed.draft).ok) continue
    candidates.push({
      draft: routed.draft,
      path: routed.draft.polyline,
      fromNodeId: pair.fromNodeId,
      toNodeId: pair.toNodeId,
      faceId: pair.faceId
    })
    if (candidates.length >= limit) break
  }
  return candidates
}
