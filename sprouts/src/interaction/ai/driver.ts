import { applyMove, finishTurnOrDetectWinner, type GameState, type MoveDraft } from '@/rules'
import { selectAIMove, type SelectAIOptions } from './selectMove'

export interface ApplyAIMoveResult {
  draft: MoveDraft | null
  state: GameState
}

export function getAIMoveDraft(state: GameState, options: SelectAIOptions = {}): MoveDraft | null {
  return selectAIMove(state, options)
}

export function applyAIMoveDraft(state: GameState, draft: MoveDraft): GameState {
  return finishTurnOrDetectWinner(applyMove(state, draft))
}

export function applyAIMove(state: GameState, options: SelectAIOptions = {}): ApplyAIMoveResult {
  const draft = getAIMoveDraft(state, options)
  if (!draft) return { draft: null, state: finishTurnOrDetectWinner(state) }
  return { draft, state: applyAIMoveDraft(state, draft) }
}
