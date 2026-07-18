import { afterEach, describe, expect, test, vi } from 'vitest'
import { generateAICandidates } from '@/interaction/ai/candidates'
import { scoreAIMove } from '@/interaction/ai/scoring'
import { selectAIMove } from '@/interaction/ai/selectMove'
import { applyMove, finishTurnOrDetectWinner, hasLegalMove, validateMoveDraft, type GameState } from '@/rules'
import {
  degreeDeadState,
  finalPairState,
  finalPairWinningDraft,
  freshState,
  outerBoundaryReachableState
} from '../fixtures/gameStates'

afterEach(() => {
  vi.resetModules()
  vi.doUnmock('@/interaction/ai/selectMove')
})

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

  test('outer-boundary regression still yields at least one AI candidate', () => {
    const state = outerBoundaryReachableState()
    const candidates = generateAICandidates(state)

    expect(hasLegalMove(state).available).toBe(true)
    expect(candidates.length).toBeGreaterThan(0)
    expect(selectAIMove(state, { rng: () => 0 })).not.toBeNull()
  })

  test('reports synthesis failure separately from a true no-move state', async () => {
    vi.doMock('@/interaction/ai/selectMove', () => ({ selectAIMove: () => null }))
    const { applyAIMove } = await import('@/interaction/ai/driver')
    const state = outerBoundaryReachableState()

    expect(hasLegalMove(state).available).toBe(true)
    expect(applyAIMove(state, { rng: () => 0 })).toMatchObject({
      draft: null,
      state: expect.objectContaining({ status: 'playing' }),
      status: 'synthesis-failed'
    })
  })

  test('continues deterministic play when topology still has legal moves', () => {
    let state: GameState = freshState()
    let seed = 1
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0x100000000
    }

    for (let turn = 0; turn < 10 && state.status === 'playing'; turn++) {
      const draft = selectAIMove(state, { rng })
      if (!draft) {
        expect(hasLegalMove(state).available).toBe(false)
        break
      }
      state = finishTurnOrDetectWinner(applyMove(state, draft, { id: `ai-${turn}`, now: turn }))
    }
  })

  test('does not stall on the minimized seeded synthesis mismatch', () => {
    let state: GameState = freshState()
    let seed = 5
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 0x100000000
    }

    for (let turn = 0; turn < 12 && state.status === 'playing'; turn++) {
      const draft = selectAIMove(state, { rng })
      expect(draft, `AI stalled with a legal move at turn ${turn}`).not.toBeNull()
      if (!draft) break
      state = finishTurnOrDetectWinner(applyMove(state, draft, { id: `seed-5-${turn}`, now: turn }))
    }
  })

  test('immediate winning move scores above a neutral opening move', () => {
    const winning = scoreAIMove(finalPairState(), finalPairWinningDraft())
    const neutral = scoreAIMove(freshState(), generateAICandidates(freshState())[0].draft)

    expect(winning).toBeGreaterThan(neutral)
  })
})
