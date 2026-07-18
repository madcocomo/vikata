import { describe, expect, test } from 'vitest'
import { createInitialGameState, validateMoveDraft } from '@/rules'
import { degreeDeadState, freshState, legalOpeningDraft, openBarrierState } from '../fixtures/gameStates'

describe('validateMoveDraft V2', () => {
  test('accepts a legal zero-width opening move', () => {
    expect(validateMoveDraft(freshState(), legalOpeningDraft())).toEqual({ ok: true })
  })

  test('rejects endpoint degree overflow', () => {
    expect(validateMoveDraft(degreeDeadState(), legalOpeningDraft(createInitialGameState()))).toMatchObject({ ok: false, reason: 'DEGREE_LIMIT' })
  })

  test('rejects an exact crossing while allowing an arbitrarily near miss', () => {
    const state = openBarrierState()
    const crossing = {
      fromNodeId: 'left', toNodeId: 'right',
      polyline: [{ x: -200, y: 0 }, { x: -100, y: 50 }, { x: 100, y: 50 }, { x: 200, y: 0 }],
      sprout: { segmentIndex: 1, t: 0.5 }
    }
    const nearMiss = {
      fromNodeId: 'left', toNodeId: 'right',
      polyline: [{ x: -200, y: 0 }, { x: -200, y: 120 + 1e-10 }, { x: 200, y: 120 + 1e-10 }, { x: 200, y: 0 }],
      sprout: { segmentIndex: 1, t: 0.5 }
    }

    expect(validateMoveDraft(state, crossing)).toMatchObject({ ok: false, reason: 'LINE_INTERSECTION' })
    expect(validateMoveDraft(state, nearMiss)).toEqual({ ok: true })
  })

  test('rejects paths through unrelated mathematical nodes', () => {
    const state = freshState()
    const [from, to, other] = state.nodes
    expect(validateMoveDraft(state, {
      fromNodeId: from.id, toNodeId: to.id,
      polyline: [from.position, other.position, to.position],
      sprout: { segmentIndex: 0, t: 0.5 }
    })).toMatchObject({ ok: false, reason: 'TOUCHES_NODE' })
  })

  test('rejects zero-length segments, immediate backtracking, and endpoint sprout locations', () => {
    const state = freshState()
    const [from, to] = state.nodes
    expect(validateMoveDraft(state, { fromNodeId: from.id, toNodeId: to.id, polyline: [from.position, from.position, to.position], sprout: { segmentIndex: 1, t: 0.5 } })).toMatchObject({ ok: false, reason: 'NO_PATH' })
    expect(validateMoveDraft(state, { fromNodeId: from.id, toNodeId: to.id, polyline: [from.position, { x: 400, y: from.position.y }, to.position], sprout: { segmentIndex: 1, t: 0.5 } })).toMatchObject({ ok: false, reason: 'LINE_INTERSECTION' })
    expect(validateMoveDraft(state, { ...legalOpeningDraft(state), sprout: { segmentIndex: 0, t: 0 } })).toMatchObject({ ok: false, reason: 'INVALID_SPROUT_POSITION' })
  })

  test('rejects V1 state instead of migrating it', () => {
    const v1 = { ...freshState(), schemaVersion: 1 } as any
    expect(validateMoveDraft(v1, legalOpeningDraft())).toMatchObject({ ok: false, reason: 'UNSUPPORTED_STATE_VERSION' })
  })
})
