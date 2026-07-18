import { describe, expect, test } from 'vitest'
import { enumerateConnectablePairs, hasLegalMove, type GameState, type GameNode, type VectorEdge } from '@/rules'

function node(id: string, x: number, y: number, degree: number): GameNode {
  return { id, position: { x, y }, degree }
}

function edge(id: string, fromNodeId: string, toNodeId: string, points: Array<[number, number]>, createdByMoveId = id): VectorEdge {
  return {
    id,
    fromNodeId,
    toNodeId,
    createdByMoveId,
    polyline: points.map(([x, y]) => ({ x, y }))
  }
}

function stateWith(nodes: GameNode[], edges: VectorEdge[]): GameState {
  return { schemaVersion: 2, nodes, edges, currentTurn: 'black', moveNo: edges.length, status: 'playing', winner: null }
}

function pairKeys(state: GameState) {
  return enumerateConnectablePairs(state).map((pair) => `${pair.fromNodeId}:${pair.toNodeId}`)
}

describe('disconnected loop components with live nodes', () => {
  test('live nodes on two disjoint floating loops share the unbounded face', () => {
    const state = stateWith(
      [
        node('a1', 0, 0, 2), node('a2', 100, 0, 3), node('a3', 50, 80, 3),
        node('b1', 300, 0, 2), node('b2', 400, 0, 3), node('b3', 350, 80, 3)
      ],
      [
        edge('ea1', 'a1', 'a2', [[0, 0], [100, 0]]),
        edge('ea2', 'a2', 'a3', [[100, 0], [50, 80]]),
        edge('ea3', 'a3', 'a1', [[50, 80], [0, 0]]),
        edge('eb1', 'b1', 'b2', [[300, 0], [400, 0]]),
        edge('eb2', 'b2', 'b3', [[400, 0], [350, 80]]),
        edge('eb3', 'b3', 'b1', [[350, 80], [300, 0]])
      ]
    )
    expect(hasLegalMove(state).available).toBe(true)
    expect(pairKeys(state)).toContain('a1:b1')
  })

  test('a live node on a bridge between components shares the unbounded face with a floating loop node', () => {
    // 模拟截图：左侧死环 + 长桥到右上端点 t，桥上有活点 c1；下方漂浮小环带活点 b1
    const state = stateWith(
      [
        node('a1', 0, 0, 3), node('a2', 100, 0, 3), node('a3', 50, 80, 3),
        node('c1', 250, -60, 2),
        node('t', 500, -120, 1),
        node('b1', 300, 200, 2), node('b2', 400, 200, 3), node('b3', 350, 280, 3)
      ],
      [
        edge('ea1', 'a1', 'a2', [[0, 0], [100, 0]]),
        edge('ea2', 'a2', 'a3', [[100, 0], [50, 80]]),
        edge('ea3', 'a3', 'a1', [[50, 80], [0, 0]]),
        // 桥：a2 → c1 → t（开口弧，不封闭任何区域）
        edge('eb1', 'a2', 'c1', [[100, 0], [250, -60]]),
        edge('eb2', 'c1', 't', [[250, -60], [500, -120]]),
        // 漂浮小环
        edge('ec1', 'b1', 'b2', [[300, 200], [400, 200]]),
        edge('ec2', 'b2', 'b3', [[400, 200], [350, 280]]),
        edge('ec3', 'b3', 'b1', [[350, 280], [300, 200]])
      ]
    )
    const keys = pairKeys(state)
    expect(hasLegalMove(state).available).toBe(true)
    expect(keys).toContain('c1:b1')
    expect(keys).toContain('t:b1')
  })

  test('a live node sealed alone inside a closed loop correctly has no outside partner', () => {
    // 负例：活点被封在闭环内部，外部活点不可达
    const state = stateWith(
      [
        node('in', 50, 30, 1),
        node('a1', 0, 0, 3), node('a2', 100, 0, 3), node('a3', 50, 80, 3),
        node('out', 300, 200, 1)
      ],
      [
        edge('ea1', 'a1', 'a2', [[0, 0], [100, 0]]),
        edge('ea2', 'a2', 'a3', [[100, 0], [50, 80]]),
        edge('ea3', 'a3', 'a1', [[50, 80], [0, 0]])
      ]
    )
    expect(pairKeys(state)).not.toContain('in:out')
  })
})
