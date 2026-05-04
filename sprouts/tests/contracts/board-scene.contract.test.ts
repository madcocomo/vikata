import { describe, expect, test } from 'vitest'

describe('board scene contract', () => {
  test('buildBoardScene turns rules state and UI animation into a render scene', async () => {
    const rules = (await import('@/rules')) as Record<string, any>
    const rendering = (await import('@/rendering')) as Record<string, any>

    expect(rendering.buildBoardScene).toBeTypeOf('function')
    if (typeof rules.createInitialGameState !== 'function' || typeof rendering.buildBoardScene !== 'function') return

    const state = rules.createInitialGameState()
    const scene = rendering.buildBoardScene(state, {
      aiAnimation: {
        active: true,
        polyline: [state.nodes[0].position, { x: 375, y: 260 }, state.nodes[1].position],
        sproutPoint: { x: 375, y: 260 },
        progress: 0.75
      }
    })

    expect(scene.width).toBe(rules.BOARD_WIDTH)
    expect(scene.height).toBe(rules.BOARD_HEIGHT)
    expect(scene.nodes).toHaveLength(3)
    expect(scene.strokes).toHaveLength(0)
    expect(scene.aiAnimation).toMatchObject({ active: true, progress: 0.75 })
    expect(scene.nodes.every((node: { remainingDegree: number }) => node.remainingDegree === 3)).toBe(true)
  })
})
