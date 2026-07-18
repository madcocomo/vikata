import { applyMove, enumerateConnectablePairs, finishTurnOrDetectWinner, hasLegalMove, type GameState, type MoveDraft } from '@/rules'

const AI_WEIGHTS = {
  immediateWin: 10_000,
  legalMove: 100,
  ownFlexibility: 7,
  opponentFlexibility: -5,
  degreePressure: 3,
  randomness: 8
} as const

export function scoreAIMove(state: GameState, draft: MoveDraft): number {
  try {
    const afterMove = finishTurnOrDetectWinner(applyMove(state, draft, { id: `score-${state.moveNo + 1}`, now: 0 }))
    if (afterMove.winner === state.currentTurn) return AI_WEIGHTS.immediateWin
    const ownFlexibility = enumerateConnectablePairs(afterMove).length
    const opponentCanMove = hasLegalMove(afterMove).available ? 1 : 0
    return AI_WEIGHTS.legalMove + ownFlexibility * AI_WEIGHTS.ownFlexibility + opponentCanMove * AI_WEIGHTS.opponentFlexibility - totalRemainingDegree(afterMove)
  } catch {
    return Number.NEGATIVE_INFINITY
  }
}

function totalRemainingDegree(state: GameState): number {
  return state.nodes.reduce((total, node) => total + Math.max(0, 3 - node.degree), 0) * AI_WEIGHTS.degreePressure
}
