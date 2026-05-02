import { describe, expect, test } from 'vitest'
import { findLegalMove, hasLegalMove } from '@/core/rules/availability'
import { validateMoveDraft } from '@/core/rules/validation'
import { degreeDeadState, freshState, oneLivePairSeparatedByBarrierState } from '../fixtures/gameStates'

describe('legal move availability', () => {
  test('fresh board has a legal move and returned candidate validates', () => {
    const state = freshState()
    const candidate = findLegalMove(state)

    expect(hasLegalMove(state).available).toBe(true)
    expect(candidate).not.toBeNull()
    expect(validateMoveDraft(state, candidate!.draft).ok).toBe(true)
  })

  test('degree-exhausted nodes are ignored', () => {
    expect(hasLegalMove(degreeDeadState()).available).toBe(false)
  })

  test('reports unavailable when the only live pair is separated by an obstacle', () => {
    expect(hasLegalMove(oneLivePairSeparatedByBarrierState()).available).toBe(false)
  })
})
