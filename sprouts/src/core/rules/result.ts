import type { GameState } from '../models'
import { otherSide } from '../models'
import { hasLegalMove } from './availability'

export function finishTurnOrDetectWinner(state: GameState): GameState {
  if (state.status === 'ended') return state
  if (hasLegalMove(state).available) return state
  return {
    ...state,
    status: 'ended',
    winner: otherSide(state.currentTurn)
  }
}
