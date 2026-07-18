import { describe, expect, test } from 'vitest'
import { applyMove, createInitialGameState, type GameState, type VectorEdge } from '@/rules'
import { buildBoardScene } from '@/rendering'
import { EDGE_COLOR_BLACK, EDGE_COLOR_WHITE } from '@/rendering/constants'
import { legalOpeningDraft } from '../fixtures/gameStates'

function edge(id: string, createdByMoveId: string, createdBySide?: 'black' | 'white'): VectorEdge {
  return {
    id,
    fromNodeId: 'n1',
    toNodeId: 'n2',
    createdByMoveId,
    createdBySide,
    polyline: [
      { x: -120, y: -60 },
      { x: 120, y: -60 }
    ]
  }
}

function stateWithEdges(edges: VectorEdge[]): GameState {
  return { ...createInitialGameState(), edges }
}

describe('per-side edge colors', () => {
  test('colors edges by the side that created them', () => {
    const scene = buildBoardScene(stateWithEdges([
      edge('e1', 'm1', 'black'),
      edge('e2', 'm2', 'white'),
      edge('e3', 'm3', 'black')
    ]))
    expect(scene.edges.map((sceneEdge) => sceneEdge.color)).toEqual([
      EDGE_COLOR_BLACK,
      EDGE_COLOR_WHITE,
      EDGE_COLOR_BLACK
    ])
  })

  test('derives the side from the move id for legacy edges without createdBySide', () => {
    const scene = buildBoardScene(stateWithEdges([
      edge('e1', 'm1'),
      edge('e2', 'm2'),
      edge('e3', 'm7')
    ]))
    expect(scene.edges.map((sceneEdge) => sceneEdge.color)).toEqual([
      EDGE_COLOR_BLACK,
      EDGE_COLOR_WHITE,
      EDGE_COLOR_BLACK
    ])
  })

  test('falls back to the default ink color for unparseable move ids', () => {
    const scene = buildBoardScene(stateWithEdges([edge('e1', 'scene')]))
    expect(scene.edges[0].color).toBe(EDGE_COLOR_BLACK)
  })

  test('applyMove stamps the moving side on newly created edges', () => {
    const initial = createInitialGameState()
    const afterBlack = applyMove(initial, legalOpeningDraft(initial))
    expect(afterBlack.edges.every((item) => item.createdBySide === 'black')).toBe(true)

    const secondDraft = {
      fromNodeId: 'n3',
      toNodeId: 'm1-sprout',
      polyline: [
        { x: 0, y: 120 },
        { x: -40, y: 60 },
        afterBlack.nodes.find((node) => node.id === 'm1-sprout')!.position
      ],
      sprout: { segmentIndex: 0, t: 0.5 }
    }
    const afterWhite = applyMove(afterBlack, secondDraft)
    const whiteEdges = afterWhite.edges.filter((item) => item.createdByMoveId === 'm2')
    expect(whiteEdges).toHaveLength(2)
    expect(whiteEdges.every((item) => item.createdBySide === 'white')).toBe(true)

    const scene = buildBoardScene(afterWhite)
    const colorsByMove = scene.edges.map((sceneEdge) => sceneEdge.color)
    expect(colorsByMove.slice(0, 2)).toEqual([EDGE_COLOR_BLACK, EDGE_COLOR_BLACK])
    expect(colorsByMove.slice(2)).toEqual([EDGE_COLOR_WHITE, EDGE_COLOR_WHITE])
  })
})
