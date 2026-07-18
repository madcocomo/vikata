import type { GameState, MoveDraft, PlayerSide, Point, ValidationResult } from '@/rules'

export type SessionPhase = 'player-turn' | 'opponent-turn' | 'recoverable-error' | 'ended'

export interface SessionAiAnimation {
  active: boolean
  polyline: Point[]
  sproutPoint: Point | null
  progress: number
}

export interface SessionSnapshot {
  mode: 'ai' | 'online'
  phase: SessionPhase
  playerSide: PlayerSide
  state: GameState
  lastValidation: ValidationResult | null
  errorMessage: string
  recoverable: boolean
  aiAnimation: SessionAiAnimation
}

export interface SubmitDraftResult {
  accepted: boolean
  validation: ValidationResult
  snapshot: SessionSnapshot
}

export interface GameSession {
  getSnapshot(): SessionSnapshot
  subscribe(listener: (snapshot: SessionSnapshot) => void): () => void
  submitDraft(draft: MoveDraft): Promise<SubmitDraftResult>
  restart(): void | Promise<void>
  retry(): void | Promise<void>
  dispose(): void
}
