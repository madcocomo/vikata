import { describe, expect, test } from 'vitest'
import { BOARD_HEIGHT, BOARD_WIDTH } from '@/core/constants'
import { createInitialGameState } from '@/core/initialState'

describe('createInitialGameState', () => {
  test('creates a fixed playable three-node board', () => {
    const state = createInitialGameState()

    expect(state.nodes).toHaveLength(3)
    expect(state.strokes).toHaveLength(0)
    expect(state.currentTurn).toBe('black')
    expect(state.moveNo).toBe(0)
    expect(state.status).toBe('playing')
    expect(state.winner).toBeNull()
    expect(new Set(state.nodes.map((node) => node.id)).size).toBe(3)
    expect(state.nodes.every((node) => node.degree === 0)).toBe(true)
    expect(state.nodes.every((node) => node.position.x > 80 && node.position.x < BOARD_WIDTH - 80)).toBe(true)
    expect(state.nodes.every((node) => node.position.y > 80 && node.position.y < BOARD_HEIGHT - 80)).toBe(true)
  })
})
