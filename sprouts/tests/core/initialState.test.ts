import { describe, expect, test } from 'vitest'

describe('createInitialGameState', () => {
  test('creates a fixed playable three-node board', async () => {
    const rules = (await import('@/rules')) as Record<string, any>

    expect(rules.createInitialGameState).toBeTypeOf('function')
    expect(rules.BOARD_WIDTH).toBeTypeOf('number')
    expect(rules.BOARD_HEIGHT).toBeTypeOf('number')
    if (typeof rules.createInitialGameState !== 'function') return

    const state = rules.createInitialGameState()

    expect(state.nodes).toHaveLength(3)
    expect(state.strokes).toHaveLength(0)
    expect(state.currentTurn).toBe('black')
    expect(state.moveNo).toBe(0)
    expect(state.status).toBe('playing')
    expect(state.winner).toBeNull()
    expect(new Set(state.nodes.map((node: { id: string }) => node.id)).size).toBe(3)
    expect(state.nodes.every((node: { degree: number }) => node.degree === 0)).toBe(true)
    expect(state.nodes.every((node: { position: { x: number } }) => node.position.x > 80 && node.position.x < rules.BOARD_WIDTH - 80)).toBe(true)
    expect(state.nodes.every((node: { position: { y: number } }) => node.position.y > 80 && node.position.y < rules.BOARD_HEIGHT - 80)).toBe(true)
  })
})
