import { describe, expect, test } from 'vitest'
import { applyMove, createInitialGameState } from '@/rules'
import { buildBoardScene } from '@/rendering'
import { legalOpeningDraft } from '../fixtures/gameStates'

describe('world-space board scene contract', () => {
  test('contains vector edges without authoritative board dimensions', () => {
    const initial = createInitialGameState()
    const state = applyMove(initial, legalOpeningDraft(initial), { id: 'scene', now: 1 })
    const scene = buildBoardScene(state)

    expect(scene).not.toHaveProperty('width')
    expect(scene).not.toHaveProperty('height')
    expect(scene.nodes).toHaveLength(4)
    expect(scene.edges).toHaveLength(2)
    expect(scene.edges[0].polyline).toEqual(state.edges[0].polyline)
    expect(scene.nodes.every((node) => node.remainingDegree >= 0)).toBe(true)
  })

  test('is independent of camera state', () => {
    const state = createInitialGameState()
    expect(buildBoardScene(state, { camera: { center: { x: 999, y: 999 }, zoom: 0.01 } } as any)).toEqual(buildBoardScene(state))
  })
})
