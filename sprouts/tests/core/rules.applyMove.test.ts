import { describe, expect, test } from 'vitest'
import { applyMove, finishTurnOrDetectWinner } from '@/rules'
import { finalPairState, finalPairWinningDraft, freshState, legalOpeningDraft } from '../fixtures/gameStates'

describe('applyMove V2', () => {
  test('immutably splits one accepted move into two vector edges', () => {
    const state = freshState()
    const next = applyMove(state, legalOpeningDraft(state), { id: 'm1', now: 100 })

    expect(state.edges).toHaveLength(0)
    expect(next.schemaVersion).toBe(2)
    expect(next.nodes).toHaveLength(4)
    expect(next.edges).toHaveLength(2)
    expect(next.currentTurn).toBe('white')
    expect(next.moveNo).toBe(1)
    const sprout = next.nodes.find((node) => node.createdByMoveId === 'm1')!
    expect(sprout.degree).toBe(2)
    expect(next.edges[0].toNodeId).toBe(sprout.id)
    expect(next.edges[1].fromNodeId).toBe(sprout.id)
    expect(next.edges[0].polyline[next.edges[0].polyline.length - 1]).toEqual(sprout.position)
    expect(next.edges[1].polyline[0]).toEqual(sprout.position)
  })

  test('represents a self-loop as two vector edges through the new sprout', () => {
    const state = freshState()
    const node = state.nodes[0]
    const next = applyMove(state, {
      fromNodeId: node.id,
      toNodeId: node.id,
      polyline: [node.position, { x: node.position.x - 90, y: node.position.y - 80 }, { x: node.position.x + 90, y: node.position.y - 80 }, node.position],
      sprout: { segmentIndex: 1, t: 0.5 }
    }, { id: 'loop', now: 100 })

    const sprout = next.nodes.find((candidate) => candidate.createdByMoveId === 'loop')!
    expect(next.nodes.find((candidate) => candidate.id === node.id)?.degree).toBe(2)
    expect(next.edges.map((edge) => [edge.fromNodeId, edge.toNodeId])).toEqual([[node.id, sprout.id], [sprout.id, node.id]])
  })

  test('result helper marks winner when next player has no legal move', () => {
    const result = finishTurnOrDetectWinner(applyMove(finalPairState(), finalPairWinningDraft(), { id: 'final', now: 100 }))
    expect(result.status).toBe('ended')
    expect(result.winner).toBe('black')
  })
})
