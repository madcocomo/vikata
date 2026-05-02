import { describe, expect, test } from 'vitest'
import { applyMove } from '@/core/rules/applyMove'
import { finishTurnOrDetectWinner } from '@/core/rules/result'
import { finalPairState, finalPairWinningDraft, freshState, legalOpeningDraft } from '../fixtures/gameStates'

describe('applyMove', () => {
  test('immutably applies a legal move and toggles turn', () => {
    const state = freshState()
    const next = applyMove(state, legalOpeningDraft(state), { id: 'm1', now: 100 })

    expect(state.nodes).toHaveLength(3)
    expect(next.nodes).toHaveLength(4)
    expect(next.strokes).toHaveLength(1)
    expect(next.currentTurn).toBe('white')
    expect(next.moveNo).toBe(1)
    expect(next.lastMoveAt).toBe(100)
    expect(next.nodes.find((node) => node.id === 'n1')?.degree).toBe(1)
    expect(next.nodes.find((node) => node.id === 'n2')?.degree).toBe(1)
    const sprout = next.nodes.find((node) => node.id === next.strokes[0].sproutNodeId)
    expect(sprout?.degree).toBe(2)
    expect(sprout?.position).toEqual({ x: 375, y: 260 })
  })

  test('self-loop consumes two degrees on one endpoint', () => {
    const state = freshState()
    const node = state.nodes[0]
    const next = applyMove(state, {
      fromNodeId: node.id,
      toNodeId: node.id,
      polyline: [node.position, { x: node.position.x - 90, y: node.position.y - 80 }, { x: node.position.x + 90, y: node.position.y - 80 }, node.position],
      sproutPoint: { x: node.position.x, y: node.position.y - 80 }
    }, { id: 'loop', now: 100 })

    expect(next.nodes.find((candidate) => candidate.id === node.id)?.degree).toBe(2)
  })

  test('result helper marks winner when next player has no legal move', () => {
    const afterMove = applyMove(finalPairState(), finalPairWinningDraft(), { id: 'final', now: 100 })
    const result = finishTurnOrDetectWinner(afterMove)

    expect(result.status).toBe('ended')
    expect(result.winner).toBe('black')
  })
})
