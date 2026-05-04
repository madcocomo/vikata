import { describe, expect, test } from 'vitest'
import { outerBoundaryReachableDraft, outerBoundaryReachableState } from '../fixtures/gameStates'

describe('rules public contract', () => {
  test('exposes a stable facade for create, validate, apply, and availability queries', async () => {
    const rules = (await import('@/rules')) as Record<string, any>

    expect(rules.createInitialGameState).toBeTypeOf('function')
    expect(rules.sproutsRules).toBeTypeOf('object')
    if (typeof rules.createInitialGameState !== 'function' || typeof rules.sproutsRules !== 'object' || rules.sproutsRules === null) return

    const state = rules.createInitialGameState()
    const [from, to] = state.nodes
    const draft = {
      fromNodeId: from.id,
      toNodeId: to.id,
      polyline: [from.position, { x: 375, y: 260 }, to.position],
      sproutPoint: { x: 375, y: 260 }
    }

    expect(rules.sproutsRules.validateMoveDraft(state, draft)).toEqual({ ok: true })

    const next = rules.sproutsRules.finishTurnOrDetectWinner(
      rules.sproutsRules.applyMove(state, draft, { id: 'm1', now: 1 })
    )

    expect(next.moveNo).toBe(1)
    expect(next.currentTurn).toBe('white')
    expect(next.nodes).toHaveLength(4)
    expect(rules.sproutsRules.hasLegalMove(next).available).toBe(true)
  })

  test('treats outer-boundary reachability as legal availability through the public facade', async () => {
    const rules = (await import('@/rules')) as Record<string, any>
    expect(rules.sproutsRules).toBeTypeOf('object')
    if (typeof rules.sproutsRules !== 'object' || rules.sproutsRules === null) return

    const state = outerBoundaryReachableState()
    const draft = outerBoundaryReachableDraft()

    expect(rules.sproutsRules.validateMoveDraft(state, draft)).toEqual({ ok: true })
    expect(rules.sproutsRules.hasLegalMove(state).available).toBe(true)
    expect(rules.sproutsRules.finishTurnOrDetectWinner(state).status).toBe('playing')
  })
})
