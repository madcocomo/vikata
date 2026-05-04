import { describe, expect, test } from 'vitest'
import { findLegalMove, finishTurnOrDetectWinner, hasLegalMove, validateMoveDraft } from '@/rules'
import {
  degreeDeadState,
  freshState,
  oneLivePairSeparatedByBarrierState,
  outerBoundaryReachableDraft,
  outerBoundaryReachableState
} from '../fixtures/gameStates'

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

  test('keeps the game alive when the only live pair can still route around the outer boundary', () => {
    const state = outerBoundaryReachableState()

    expect(validateMoveDraft(state, outerBoundaryReachableDraft())).toEqual({ ok: true })
    expect(hasLegalMove(state).available).toBe(true)
    expect(finishTurnOrDetectWinner(state).status).toBe('playing')
  })
})
