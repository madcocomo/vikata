import { applyMove, finishTurnOrDetectWinner, hasLegalMove, type GameState, type MoveDraft } from '@/rules'
import { selectAIMove, type SelectAIOptions } from './selectMove'

export type AIDraftStatus = 'draft' | 'no-move' | 'synthesis-failed'

export type ResolvedAIMoveDraft =
  | { status: 'draft', draft: MoveDraft }
  | { status: 'no-move', draft: null }
  | { status: 'synthesis-failed', draft: null }

export type ApplyAIMoveResult = ResolvedAIMoveDraft & { state: GameState }

export function resolveAIMoveDraft(state: GameState, options: SelectAIOptions = {}): ResolvedAIMoveDraft {
  const draft = selectAIMove(state, options)
  if (draft) return { status: 'draft', draft }
  return hasLegalMove(state).available ? { status: 'synthesis-failed', draft: null } : { status: 'no-move', draft: null }
}

export function getAIMoveDraft(state: GameState, options: SelectAIOptions = {}): MoveDraft | null {
  return resolveAIMoveDraft(state, options).draft
}

export function applyAIMoveDraft(state: GameState, draft: MoveDraft): GameState {
  return finishTurnOrDetectWinner(applyMove(state, draft))
}

export function applyAIMove(state: GameState, options: SelectAIOptions = {}): ApplyAIMoveResult {
  const resolved = resolveAIMoveDraft(state, options)
  if (resolved.status === 'draft') return { ...resolved, state: applyAIMoveDraft(state, resolved.draft) }
  if (resolved.status === 'no-move') return { ...resolved, state: finishTurnOrDetectWinner(state) }
  return { ...resolved, state }
}
