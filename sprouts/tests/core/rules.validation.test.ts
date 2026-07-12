import { describe, expect, test } from 'vitest'
import { createInitialGameState, validateMoveDraft } from '@/rules'
import { degreeDeadState, freshState, legalOpeningDraft, oneLivePairSeparatedByBarrierState } from '../fixtures/gameStates'

describe('validateMoveDraft', () => {
  test('accepts a legal normal opening move', () => {
    expect(validateMoveDraft(freshState(), legalOpeningDraft()).ok).toBe(true)
  })

  test('rejects endpoint degree overflow', () => {
    const state = degreeDeadState()
    const draft = legalOpeningDraft(createInitialGameState())
    expect(validateMoveDraft(state, draft)).toMatchObject({ ok: false, reason: 'DEGREE_LIMIT' })
  })

  test('rejects a stroke crossing an existing stroke', () => {
    const state = oneLivePairSeparatedByBarrierState()
    const draft = {
      fromNodeId: 'left',
      toNodeId: 'right',
      polyline: [{ x: 160, y: 500 }, { x: 160, y: 450 }, { x: 590, y: 450 }, { x: 590, y: 500 }],
      sproutPoint: { x: 300, y: 450 }
    }
    expect(validateMoveDraft(state, draft)).toMatchObject({ ok: false, reason: 'LINE_INTERSECTION' })
  })

  test('rejects strokes touching unrelated nodes', () => {
    const state = freshState()
    const [from, to, other] = state.nodes
    const draft = {
      fromNodeId: from.id,
      toNodeId: to.id,
      polyline: [from.position, other.position, to.position],
      sproutPoint: other.position
    }
    expect(validateMoveDraft(state, draft)).toMatchObject({ ok: false, reason: 'TOUCHES_NODE' })
  })

  test('rejects immediate backtracking over the same line segment', () => {
    const state = freshState()
    const [from, to] = state.nodes
    const draft = {
      fromNodeId: from.id,
      toNodeId: to.id,
      polyline: [from.position, { x: to.position.x + 140, y: to.position.y }, to.position],
      sproutPoint: { x: 445, y: to.position.y }
    }

    expect(validateMoveDraft(state, draft)).toMatchObject({ ok: false, reason: 'LINE_INTERSECTION' })
  })

  test('rejects invalid sprout placement', () => {
    const state = freshState()
    const draft = { ...legalOpeningDraft(state), sproutPoint: state.nodes[0].position }
    expect(validateMoveDraft(state, draft)).toMatchObject({ ok: false, reason: 'INVALID_SPROUT_POSITION' })
  })

  test('allows a self-loop only when the endpoint has two remaining degrees', () => {
    const state = freshState()
    const node = state.nodes[0]
    const loop = {
      fromNodeId: node.id,
      toNodeId: node.id,
      polyline: [node.position, { x: node.position.x - 90, y: node.position.y - 80 }, { x: node.position.x + 90, y: node.position.y - 80 }, node.position],
      sproutPoint: { x: node.position.x, y: node.position.y - 80 }
    }
    expect(validateMoveDraft(state, loop).ok).toBe(true)
    expect(validateMoveDraft({ ...state, nodes: [{ ...node, degree: 2 }, ...state.nodes.slice(1)] }, loop)).toMatchObject({ ok: false, reason: 'DEGREE_LIMIT' })
  })
})
