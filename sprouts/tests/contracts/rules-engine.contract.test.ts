import { describe, expect, test } from 'vitest'

describe('rules V2 public contract', () => {
  test('exposes create, validate, split apply, and face availability', async () => {
    const rules = (await import('@/rules')) as Record<string, any>
    const state = rules.createInitialGameState()
    const [from, to] = state.nodes
    const draft = {
      fromNodeId: from.id,
      toNodeId: to.id,
      polyline: [from.position, { x: 0, y: -180 }, to.position],
      sprout: { segmentIndex: 0, t: 0.5 }
    }

    expect(state.schemaVersion).toBe(2)
    expect(state).toHaveProperty('edges')
    expect(state).not.toHaveProperty('strokes')
    expect(rules.sproutsRules.validateMoveDraft(state, draft)).toEqual({ ok: true })

    const next = rules.sproutsRules.finishTurnOrDetectWinner(rules.sproutsRules.applyMove(state, draft, { id: 'm1', now: 1 }))
    expect(next.edges).toHaveLength(2)
    expect(next.currentTurn).toBe('white')
    expect(rules.sproutsRules.hasLegalMove(next).available).toBe(true)
    expect(rules.sproutsRules.enumerateConnectablePairs(next)[0]).toEqual(expect.objectContaining({ faceId: expect.any(String) }))
  })
})
