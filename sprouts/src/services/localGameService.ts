import { createInitialGameState } from '@/core/initialState'
import type { GameState, MoveDraft, PlayerSide, ValidationResult } from '@/core/models'
import { otherSide } from '@/core/models'
import { selectAIMove, type SelectAIOptions } from '@/core/ai/selectMove'
import { applyMove } from '@/core/rules/applyMove'
import { finishTurnOrDetectWinner } from '@/core/rules/result'
import { validateMoveDraft } from '@/core/rules/validation'

export function getAIMoveDraft(state: GameState, options: SelectAIOptions = {}): MoveDraft | null {
  return selectAIMove(state, options)
}

export function applyAIMoveDraft(session: LocalGameSession, draft: MoveDraft): LocalGameSession {
  return { ...session, state: finishTurnOrDetectWinner(applyMove(session.state, draft)) }
}

export interface LocalGameSession {
  mode: 'ai'
  state: GameState
  humanSide: PlayerSide
  aiSide: PlayerSide
  lastValidation?: ValidationResult
}

export interface StartAIOptions extends SelectAIOptions {
  humanSide?: PlayerSide
}

export function createLocalGameSession(humanSide: PlayerSide = 'black'): LocalGameSession {
  return { mode: 'ai', state: createInitialGameState(), humanSide, aiSide: otherSide(humanSide) }
}

export function startAIGame(options: StartAIOptions = {}): LocalGameSession {
  const session = createLocalGameSession(options.humanSide ?? 'black')
  return session.humanSide === 'white' ? applyAIMove(session, options) : session
}

export function submitHumanMove(session: LocalGameSession, draft: MoveDraft) {
  if (session.state.currentTurn !== session.humanSide) return reject(session, 'INVALID_ENDPOINT', '还没轮到你')
  const validation = validateMoveDraft(session.state, draft)
  if (!validation.ok) return { accepted: false, session: { ...session, lastValidation: validation }, validation }
  const state = finishTurnOrDetectWinner(applyMove(session.state, draft))
  return { accepted: true, session: { ...session, state, lastValidation: validation }, validation }
}

export function performAIMoveIfNeeded(session: LocalGameSession, options: SelectAIOptions = {}) {
  return { session: session.state.currentTurn === session.aiSide ? applyAIMove(session, options) : session }
}

export function resetGame(session: LocalGameSession): LocalGameSession {
  return { ...session, state: createInitialGameState(), lastValidation: undefined }
}

function applyAIMove(session: LocalGameSession, options: SelectAIOptions): LocalGameSession {
  const draft = selectAIMove(session.state, options)
  if (!draft) return { ...session, state: finishTurnOrDetectWinner(session.state) }
  return { ...session, state: finishTurnOrDetectWinner(applyMove(session.state, draft)) }
}

function reject(session: LocalGameSession, reason: ValidationResult['reason'], message: string) {
  const validation = { ok: false, reason, message }
  return { accepted: false, session: { ...session, lastValidation: validation }, validation }
}
