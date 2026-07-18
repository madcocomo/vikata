import { describe, expect, test } from 'vitest'
import { enumerateConnectablePairs, routeConnectablePair, validateMoveDraft } from '@/rules'
import { freshState, nestedLoopsState, openBarrierState } from '../fixtures/gameStates'

describe('vector face router', () => {
  test.each([
    ['fresh unbounded face', freshState],
    ['unbounded face around a bridge', openBarrierState],
    ['nested bounded faces and holes', nestedLoopsState]
  ] as const)('routes every connectable pair in %s', (_name, createState) => {
    const state = createState()
    const pairs = enumerateConnectablePairs(state)
    expect(pairs.length).toBeGreaterThan(0)
    pairs.forEach((pair) => {
      const result = routeConnectablePair(state, pair)
      expect(result.ok, `${pair.fromNodeId}:${pair.toNodeId}:${pair.faceId} ${result.diagnostics.join(';')}`).toBe(true)
      if (result.ok) expect(validateMoveDraft(state, result.draft)).toEqual({ ok: true })
    })
  })

  test('builds a validating self-loop in an incident face', () => {
    const state = freshState()
    const pair = enumerateConnectablePairs(state).find((candidate) => candidate.fromNodeId === candidate.toNodeId)!
    const result = routeConnectablePair(state, pair)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.draft.fromNodeId).toBe(result.draft.toNodeId)
      expect(result.draft.polyline.length).toBeGreaterThanOrEqual(4)
      expect(validateMoveDraft(state, result.draft)).toEqual({ ok: true })
    }
  })
})
