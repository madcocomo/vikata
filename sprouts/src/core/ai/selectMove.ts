import type { GameState, MoveDraft } from '../models'
import { generateAICandidates } from './candidates'
import { scoreAIMove } from './scoring'

export interface SelectAIOptions {
  rng?: () => number
}

export function selectAIMove(state: GameState, options: SelectAIOptions = {}): MoveDraft | null {
  const rng = options.rng ?? Math.random
  const ranked = generateAICandidates(state)
    .map((candidate) => ({ ...candidate, score: scoreAIMove(state, candidate.draft) }))
    .filter((candidate) => Number.isFinite(candidate.score))
    .sort((left, right) => right.score - left.score)
  if (ranked.length === 0) return null
  const topWindow = ranked.slice(0, Math.min(3, ranked.length))
  const index = Math.min(topWindow.length - 1, Math.floor(rng() * topWindow.length))
  return topWindow[index].draft
}
