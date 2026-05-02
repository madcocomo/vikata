import { AI_WEIGHTS } from '../constants'
import type { GameState, MoveDraft } from '../models'
import { applyMove } from '../rules/applyMove'
import { enumerateEndpointPairs, hasLegalMove } from '../rules/availability'
import { finishTurnOrDetectWinner } from '../rules/result'

export function scoreAIMove(state: GameState, draft: MoveDraft): number {
  try {
    const afterMove = finishTurnOrDetectWinner(applyMove(state, draft, { id: `score-${state.moveNo + 1}`, now: 0 }))
    if (afterMove.winner === state.currentTurn) return AI_WEIGHTS.immediateWin
    const ownFlexibility = enumerateEndpointPairs(afterMove).length
    const opponentCanMove = hasLegalMove(afterMove).available ? 1 : 0
    return AI_WEIGHTS.legalMove + ownFlexibility * AI_WEIGHTS.ownFlexibility + opponentCanMove * AI_WEIGHTS.opponentFlexibility - totalRemainingDegree(afterMove)
  } catch {
    return Number.NEGATIVE_INFINITY
  }
}

function totalRemainingDegree(state: GameState): number {
  return state.nodes.reduce((total, node) => total + Math.max(0, 3 - node.degree), 0) * AI_WEIGHTS.degreePressure
}
