import { describe, expect, test } from 'vitest'
import { enumerateEndpointPairs, finishTurnOrDetectWinner, hasLegalMove, validateMoveDraft } from '@/rules'
import {
  oneLivePairSeparatedByBarrierState,
  outerBoundaryReachableDraft,
  outerBoundaryReachableState
} from '../fixtures/gameStates'

describe('topology-backed availability regressions', () => {
  test('outer boundary route keeps the only live pair connectable', () => {
    const state = outerBoundaryReachableState()
    const pairs = enumerateEndpointPairs(state)

    expect(validateMoveDraft(state, outerBoundaryReachableDraft())).toEqual({ ok: true })
    expect(pairs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ from: expect.objectContaining({ id: 'left' }), to: expect.objectContaining({ id: 'right' }) })
      ])
    )
    expect(hasLegalMove(state).available).toBe(true)
    expect(finishTurnOrDetectWinner(state).status).toBe('playing')
  })

  test('full-height barrier still leaves the only live pair unavailable', () => {
    const state = oneLivePairSeparatedByBarrierState()

    expect(hasLegalMove(state).available).toBe(false)
    expect(finishTurnOrDetectWinner(state).status).toBe('ended')
  })
})
