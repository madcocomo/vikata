import { describe, expect, test } from 'vitest'
import { enumerateConnectablePairs, finishTurnOrDetectWinner, hasLegalMove, validateMoveDraft } from '@/rules'
import { closedLoopSeparatedState, nestedLoopsState, openBarrierRouteDraft, openBarrierState } from '../fixtures/gameStates'

describe('unbounded vector face analysis', () => {
  test('a finite open barrier never splits the unbounded face', () => {
    const state = openBarrierState()
    expect(validateMoveDraft(state, openBarrierRouteDraft())).toEqual({ ok: true })
    expect(pairKeys(state)).toContain('left:right')
    expect(hasLegalMove(state).available).toBe(true)
  })

  test('a closed loop separates interior and exterior nodes', () => {
    const state = closedLoopSeparatedState()
    expect(pairKeys(state)).not.toContain('inside:outside')
    expect(finishTurnOrDetectWinner(state).status).toBe('ended')
  })

  test('nested disconnected loops create annulus, core, and unbounded faces', () => {
    const state = nestedLoopsState()
    const keys = pairKeys(state)
    expect(keys).not.toContain('annulus:core')
    expect(keys).not.toContain('annulus:far')
    expect(keys).not.toContain('core:far')
    expect(enumerateConnectablePairs(state).every((pair) => pair.faceId.length > 0)).toBe(true)
  })

  test('bridge edges expose the same face on both sides', () => {
    const pairs = enumerateConnectablePairs(openBarrierState()).filter((pair) => pair.fromNodeId === 'left' && pair.toNodeId === 'right')
    expect(pairs).toHaveLength(1)
    expect(pairs[0].faceId).toBe('face:unbounded')
  })
})

function pairKeys(state: Parameters<typeof enumerateConnectablePairs>[0]) {
  return enumerateConnectablePairs(state).map((pair) => `${pair.fromNodeId}:${pair.toNodeId}`)
}
