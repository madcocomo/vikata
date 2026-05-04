import { buildCandidateDrafts, enumerateEndpointPairs, validateMoveDraft, type GameState, type LegalMoveCandidate } from '@/rules'

export function generateAICandidates(state: GameState, limit = 48): LegalMoveCandidate[] {
  const candidates: LegalMoveCandidate[] = []
  for (const pair of enumerateEndpointPairs(state)) {
    for (const draft of buildCandidateDrafts(state, pair.from, pair.to)) {
      if (!validateMoveDraft(state, draft).ok) continue
      candidates.push({ draft, path: draft.polyline, fromNodeId: pair.from.id, toNodeId: pair.to.id })
      if (candidates.length >= limit) return candidates
    }
  }
  return candidates
}
