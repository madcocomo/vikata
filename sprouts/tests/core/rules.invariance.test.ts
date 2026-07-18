import { describe, expect, test } from 'vitest'
import { enumerateConnectablePairs, finishTurnOrDetectWinner, hasLegalMove, type GameState, type Point } from '@/rules'
import { nestedLoopsState } from '../fixtures/gameStates'

describe('vector rule invariance', () => {
  test.each([
    ['translation', (point: Point) => ({ x: point.x + 1e6, y: point.y - 2e6 })],
    ['rotation', (point: Point) => ({ x: -point.y, y: point.x })],
    ['positive uniform scaling', (point: Point) => ({ x: point.x * 37, y: point.y * 37 })]
  ] as const)('preserves availability under %s', (_name, transform) => {
    const state = nestedLoopsState()
    const transformed = transformState(state, transform)
    expect(pairKeys(transformed)).toEqual(pairKeys(state))
    expect(hasLegalMove(transformed).available).toBe(hasLegalMove(state).available)
    expect(finishTurnOrDetectWinner(transformed).winner).toBe(finishTurnOrDetectWinner(state).winner)
  })

  test('camera-shaped metadata cannot affect rule results', () => {
    const state = nestedLoopsState()
    const withCamera = { ...state, camera: { center: { x: 999, y: -999 }, zoom: 0.01 } } as GameState
    expect(pairKeys(withCamera)).toEqual(pairKeys(state))
  })
})

function transformState(state: GameState, transform: (point: Point) => Point): GameState {
  return {
    ...state,
    nodes: state.nodes.map((node) => ({ ...node, position: transform(node.position) })),
    edges: state.edges.map((edge) => ({ ...edge, polyline: edge.polyline.map(transform) }))
  }
}

function pairKeys(state: GameState) {
  return enumerateConnectablePairs(state).map((pair) => `${pair.fromNodeId}:${pair.toNodeId}:${pair.faceId}`).sort()
}
