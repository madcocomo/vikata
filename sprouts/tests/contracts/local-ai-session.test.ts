import { describe, expect, test } from 'vitest'
import { runGameSessionContract } from './support/runGameSessionContract'

describe('local AI session', () => {
  test('satisfies the shared GameSession contract', async () => {
    const interaction = (await import('@/interaction')) as Record<string, any>
    expect(interaction.createLocalAiSession).toBeTypeOf('function')
    if (typeof interaction.createLocalAiSession !== 'function') return

    await runGameSessionContract(
      () => interaction.createLocalAiSession({ humanSide: 'black', rng: () => 0, aiMoveDurationMs: 0 }),
      (state) => {
        const [from, to] = state.nodes
        return {
          fromNodeId: from.id,
          toNodeId: to.id,
          polyline: [from.position, { x: 375, y: 260 }, to.position],
          sproutPoint: { x: 375, y: 260 }
        }
      }
    )
  })

  test('applies an AI reply after a legal human move', async () => {
    const interaction = (await import('@/interaction')) as Record<string, any>
    expect(interaction.createLocalAiSession).toBeTypeOf('function')
    if (typeof interaction.createLocalAiSession !== 'function') return

    const session = interaction.createLocalAiSession({ humanSide: 'black', rng: () => 0, aiMoveDurationMs: 0 })
    const state = session.getSnapshot().state
    const [from, to] = state.nodes
    const result = await session.submitDraft({
      fromNodeId: from.id,
      toNodeId: to.id,
      polyline: [from.position, { x: 375, y: 260 }, to.position],
      sproutPoint: { x: 375, y: 260 }
    })

    expect(result.accepted).toBe(true)
    expect(session.getSnapshot().state.moveNo).toBeGreaterThanOrEqual(2)
    expect(['player-turn', 'ended']).toContain(session.getSnapshot().phase)
    session.dispose()
  })
})
