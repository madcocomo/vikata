import { describe, expect, test } from 'vitest'
import { generateAICandidates } from '@/interaction/ai/candidates'
import { scoreAIMove } from '@/interaction/ai/scoring'
import { selectAIMove } from '@/interaction/ai/selectMove'
import { validateMoveDraft } from '@/rules'
import { degreeDeadState, finalPairState, finalPairWinningDraft, freshState } from '../fixtures/gameStates'

describe('heuristic AI', () => {
  test('generates only legal candidates on a fresh board', () => {
    const state = freshState()
    const candidates = generateAICandidates(state)

    expect(candidates.length).toBeGreaterThan(0)
    expect(candidates.every((candidate) => validateMoveDraft(state, candidate.draft).ok)).toBe(true)
  })

  test('returns null when no move exists', () => {
    expect(selectAIMove(degreeDeadState(), { rng: () => 0 })).toBeNull()
  })

  test('deterministic rng produces stable selections', () => {
    const first = selectAIMove(freshState(), { rng: () => 0.25 })
    const second = selectAIMove(freshState(), { rng: () => 0.25 })

    expect(first).toEqual(second)
  })

  test('immediate winning move scores above a neutral opening move', () => {
    const winning = scoreAIMove(finalPairState(), finalPairWinningDraft())
    const neutral = scoreAIMove(freshState(), generateAICandidates(freshState())[0].draft)

    expect(winning).toBeGreaterThan(neutral)
  })
})
