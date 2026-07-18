import { createInitialGameState } from '../initialState'
import type { GameNode, GameState, MoveDraft } from '../models'
import { applyMove, type ApplyMoveOptions } from './applyMove'
import { enumerateConnectablePairs, hasLegalMove } from './availability'
import { canUseEndpoints, endpointDegreeDelta, remainingDegree } from './degree'
import { finishTurnOrDetectWinner } from './result'
import { validateMoveDraft } from './validation'

export const sproutsRules = {
  createInitialGameState,
  remainingDegree,
  canUseEndpoints,
  endpointDegreeDelta,
  validateMoveDraft,
  applyMove,
  hasLegalMove,
  enumerateConnectablePairs,
  finishTurnOrDetectWinner
}

export type SproutsRules = typeof sproutsRules
export type SproutsApplyMove = (state: GameState, draft: MoveDraft, options?: ApplyMoveOptions) => GameState
export type SproutsRemainingDegree = (node: GameNode) => number
