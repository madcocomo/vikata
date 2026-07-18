import { describe, expect, test } from 'vitest'
import { enumerateConnectablePairs, finishTurnOrDetectWinner, hasLegalMove } from '@/rules'
import { closedLoopSeparatedState, degreeDeadState, freshState, openBarrierState } from '../fixtures/gameStates'

describe('face-only legal move availability', () => {
  test('fresh board exposes face-qualified connectable pairs', () => {
    const pairs = enumerateConnectablePairs(freshState())
    expect(hasLegalMove(freshState())).toMatchObject({ available: true, checkedPairs: pairs.length })
    expect(pairs).toEqual(expect.arrayContaining([
      expect.objectContaining({ fromNodeId: 'n1', toNodeId: 'n2', faceId: 'face:unbounded' })
    ]))
  })

  test('degree-exhausted nodes are ignored', () => {
    expect(hasLegalMove(degreeDeadState()).available).toBe(false)
  })

  test('only enumerates endpoint pairs that share a mathematical face', () => {
    expect(enumerateConnectablePairs(closedLoopSeparatedState())).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ fromNodeId: 'inside', toNodeId: 'outside' })
    ]))
    expect(enumerateConnectablePairs(openBarrierState())).toEqual(expect.arrayContaining([
      expect.objectContaining({ fromNodeId: 'left', toNodeId: 'right' })
    ]))
  })

  test('hasLegalMove returns topology evidence without synthesizing a route', () => {
    const availability = hasLegalMove(freshState())
    expect(availability.available).toBe(true)
    expect(availability).not.toHaveProperty('candidate')
    expect(finishTurnOrDetectWinner(freshState()).status).toBe('playing')
  })
})
