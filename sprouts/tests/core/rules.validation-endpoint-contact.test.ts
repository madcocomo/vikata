import { describe, expect, test } from 'vitest'
import { applyMove, createInitialGameState, validateMoveDraft, type GameState, type MoveDraft } from '@/rules'
import { reportedDraft, reportedState } from '../fixtures/lineIntersectionFalsePositive'

describe('endpoint contact at edges with duplicated terminal vertices', () => {
  test('allows touching an edge at its terminal node even when the node vertex repeats', () => {
    const state: GameState = {
      schemaVersion: 2,
      nodes: [
        { id: 'n1', position: { x: 0, y: 0 }, degree: 2 },
        { id: 'n2', position: { x: 10, y: 0 }, degree: 2 },
        { id: 'n3', position: { x: 20, y: 5 }, degree: 1 }
      ],
      edges: [
        {
          id: 'edge-loop',
          fromNodeId: 'n2',
          toNodeId: 'n1',
          createdByMoveId: 'm1',
          // n2 同时出现在 polyline[0] 与 polyline[1]（拆分产生的重复顶点）
          polyline: [
            { x: 10, y: 0 },
            { x: 10, y: 0 },
            { x: 4, y: 3 },
            { x: 0, y: 0 }
          ]
        }
      ],
      currentTurn: 'black',
      moveNo: 1,
      status: 'playing',
      winner: null
    }
    const draft: MoveDraft = {
      fromNodeId: 'n3',
      toNodeId: 'n2',
      polyline: [
        { x: 20, y: 5 },
        { x: 15, y: 3 },
        { x: 10, y: 0 }
      ],
      sprout: { segmentIndex: 0, t: 0.5 }
    }
    expect(validateMoveDraft(state, draft)).toEqual({ ok: true })
  })

  test('accepts the exact reported late-game draft (user debug record 2026-07-18)', () => {
    expect(validateMoveDraft(reportedState, reportedDraft)).toEqual({ ok: true })
  })

  test('still rejects a draft that touches an edge away from terminal nodes', () => {
    const state: GameState = {
      schemaVersion: 2,
      nodes: [
        { id: 'n1', position: { x: 0, y: 0 }, degree: 2 },
        { id: 'n2', position: { x: 10, y: 0 }, degree: 2 },
        { id: 'n3', position: { x: 20, y: 5 }, degree: 1 }
      ],
      edges: [
        {
          id: 'edge-loop',
          fromNodeId: 'n2',
          toNodeId: 'n1',
          createdByMoveId: 'm1',
          polyline: [
            { x: 10, y: 0 },
            { x: 4, y: 3 },
            { x: 0, y: 0 }
          ]
        }
      ],
      currentTurn: 'black',
      moveNo: 1,
      status: 'playing',
      winner: null
    }
    const draft: MoveDraft = {
      fromNodeId: 'n3',
      toNodeId: 'n2',
      polyline: [
        { x: 20, y: 5 },
        { x: 6, y: 1 },
        { x: 10, y: 0 }
      ],
      sprout: { segmentIndex: 0, t: 0.5 }
    }
    // 首段 (20,5)→(6,1) 在内部穿越 edge 的 (10,0)→(4,3) 段，必须拒绝
    const result = validateMoveDraft(state, draft)
    expect(result.ok).toBe(false)
  })

  test('applyMove never emits consecutive duplicate vertices in split edges', () => {
    const state = createInitialGameState()
    const draft: MoveDraft = {
      fromNodeId: 'n2',
      toNodeId: 'n2',
      polyline: [
        { x: 120, y: -60 },
        { x: 160.20757170178146, y: -67.9977832737887 },
        { x: 171.2441057502042, y: -60 },
        { x: 160.20757170178146, y: -52.00221672621131 },
        { x: 120, y: -60 }
      ],
      // lerp 恰好落回折线顶点（t 接近 1 但不等于 1）
      sprout: { segmentIndex: 1, t: 0.9999999999999999 }
    }
    const next = applyMove(state, draft)
    for (const edge of next.edges) {
      for (let index = 1; index < edge.polyline.length; index++) {
        const prev = edge.polyline[index - 1]
        const point = edge.polyline[index]
        expect(prev.x === point.x && prev.y === point.y).toBe(false)
      }
    }
  })
})
