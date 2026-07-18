import { describe, expect, test } from 'vitest'
import { createInitialGameState } from '@/rules'

describe('createInitialGameState', () => {
  test('creates an unbounded V2 three-node state without board dimensions', async () => {
    const rules = (await import('@/rules')) as Record<string, any>
    const state = createInitialGameState()

    expect(state.schemaVersion).toBe(2)
    expect(state.nodes).toHaveLength(3)
    expect(state.edges).toHaveLength(0)
    expect(state).not.toHaveProperty('strokes')
    expect(rules).not.toHaveProperty('BOARD_WIDTH')
    expect(rules).not.toHaveProperty('BOARD_HEIGHT')
    expect(state.currentTurn).toBe('black')
    expect(state.status).toBe('playing')
    expect(new Set(state.nodes.map((node) => node.id)).size).toBe(3)
    expect(state.nodes.every((node) => Number.isFinite(node.position.x) && Number.isFinite(node.position.y))).toBe(true)
  })

  test('keeps the legacy triangle positions for the default three sprouts', () => {
    const state = createInitialGameState()
    expect(state.nodes.map((node) => node.position)).toEqual([
      { x: -120, y: -60 },
      { x: 120, y: -60 },
      { x: 0, y: 120 }
    ])
    expect(createInitialGameState(3).nodes.map((node) => node.position)).toEqual(
      state.nodes.map((node) => node.position)
    )
  })

  test('creates a configurable number of sprouts on a centered circle', () => {
    const state = createInitialGameState(5)
    expect(state.nodes).toHaveLength(5)
    expect(new Set(state.nodes.map((node) => node.id)).size).toBe(5)
    expect(state.nodes.every((node) => node.degree === 0)).toBe(true)
    for (const node of state.nodes) {
      expect(Math.hypot(node.position.x, node.position.y)).toBeCloseTo(100, 6)
    }
    expect(state.nodes[0].position.x).toBeCloseTo(0, 10)
    expect(state.nodes[0].position.y).toBeCloseTo(-100, 10)
    expect(state.edges).toHaveLength(0)
    expect(state.currentTurn).toBe('black')
  })

  test('rejects invalid sprout counts', () => {
    expect(() => createInitialGameState(1)).toThrow(RangeError)
    expect(() => createInitialGameState(2.5)).toThrow(RangeError)
    expect(() => createInitialGameState(Number.NaN)).toThrow(RangeError)
  })
})
