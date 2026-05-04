import { describe, expect, test } from 'vitest'

describe('board input contract', () => {
  test('exposes pure helpers for hit-testing, sampling, and draft creation', async () => {
    const rules = (await import('@/rules')) as Record<string, any>
    const rendering = (await import('@/rendering')) as Record<string, any>

    expect(rendering.pickDraftNode).toBeTypeOf('function')
    expect(rendering.appendDraftPoint).toBeTypeOf('function')
    expect(rendering.createDraftForNodes).toBeTypeOf('function')
    if (
      typeof rules.createInitialGameState !== 'function'
      || typeof rendering.pickDraftNode !== 'function'
      || typeof rendering.appendDraftPoint !== 'function'
      || typeof rendering.createDraftForNodes !== 'function'
    ) return

    const state = rules.createInitialGameState()
    const [from, to] = state.nodes
    const picked = rendering.pickDraftNode(state.nodes, from.position)
    expect(picked?.id).toBe(from.id)
    expect(rendering.pickDraftNode([{ ...from, degree: 3 }], from.position)).toBeNull()

    const sampled = rendering.appendDraftPoint([from.position], { x: 375, y: 260 })
    expect(sampled).toHaveLength(2)

    const draft = rendering.createDraftForNodes(from, to, [from.position, { x: 375, y: 260 }, to.position])
    expect(draft.fromNodeId).toBe(from.id)
    expect(draft.toNodeId).toBe(to.id)
    expect(draft.polyline[0]).toEqual(from.position)
    expect(draft.polyline[draft.polyline.length - 1]).toEqual(to.position)
  })
})
