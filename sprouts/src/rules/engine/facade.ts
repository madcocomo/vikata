import { createInitialGameState } from '../initialState'
import { applyMove, type ApplyMoveOptions } from './applyMove'
import { buildCandidateDrafts, enumerateEndpointPairs, findLegalMove, hasLegalMove } from './availability'
import { canUseEndpoints, endpointDegreeDelta, remainingDegree } from './degree'
import { finishTurnOrDetectWinner } from './result'
import { validateMoveDraft } from './validation'
import type { GameNode, GameState, MoveDraft } from '../models'

export const sproutsRules = {
  createInitialGameState,
  remainingDegree,
  canUseEndpoints,
  endpointDegreeDelta,
  validateMoveDraft,
  applyMove,
  hasLegalMove,
  findLegalMove,
  enumerateEndpointPairs,
  buildCandidateDrafts,
  finishTurnOrDetectWinner
}

export type SproutsRules = typeof sproutsRules
export type SproutsApplyMove = (state: GameState, draft: MoveDraft, options?: ApplyMoveOptions) => GameState
export type SproutsRemainingDegree = (node: GameNode) => number
