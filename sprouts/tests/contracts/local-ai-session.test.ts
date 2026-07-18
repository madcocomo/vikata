import { afterEach, describe, expect, test, vi } from 'vitest'
import { runGameSessionContract } from './support/runGameSessionContract'

afterEach(() => {
  vi.resetModules()
  vi.doUnmock('@/interaction/ai/driver')
})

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
          sprout: { segmentIndex: 0, t: 1 }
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
      sprout: { segmentIndex: 0, t: 1 }
    })

    expect(result.accepted).toBe(true)
    expect(session.getSnapshot().state.moveNo).toBeGreaterThanOrEqual(2)
    expect(['player-turn', 'ended']).toContain(session.getSnapshot().phase)
    session.dispose()
  })

  test('records state, draft, and validation while console debugging is enabled', async () => {
    const interaction = (await import('@/interaction')) as Record<string, any>
    const { sproutsDebug } = await import('@/debug/sproutsDebug')
    sproutsDebug.clear()
    sproutsDebug.enable()

    const session = interaction.createLocalAiSession({ humanSide: 'black', aiMoveDurationMs: 0 })
    const state = session.getSnapshot().state
    const [from, to] = state.nodes
    const draft = {
      fromNodeId: from.id,
      toNodeId: to.id,
      polyline: [{ x: from.position.x + 1, y: from.position.y }, to.position],
      sprout: { segmentIndex: 0, t: 0.5 }
    }
    const result = await session.submitDraft(draft)
    const report = JSON.parse(sproutsDebug.dump())
    const record = report.records.find((entry: any) => entry.event === 'move-validation')

    expect(result.accepted).toBe(false)
    expect(record.payload).toMatchObject({
      state: { moveNo: 0 },
      draft,
      validation: { ok: false, reason: 'INVALID_ENDPOINT' }
    })

    sproutsDebug.disable()
    sproutsDebug.clear()
    session.dispose()
  })

  test('creates and restarts with a configurable number of initial sprouts', async () => {
    const interaction = (await import('@/interaction')) as Record<string, any>
    const session = interaction.createLocalAiSession({ humanSide: 'black', initialSprouts: 5, aiMoveDurationMs: 0 })

    expect(session.getSnapshot().state.nodes).toHaveLength(5)
    await session.restart()
    expect(session.getSnapshot().state.nodes).toHaveLength(5)
    expect(session.getSnapshot().state.moveNo).toBe(0)
    session.dispose()
  })

  test('lets the AI open the game when the human plays white', async () => {
    const interaction = (await import('@/interaction')) as Record<string, any>
    const session = interaction.createLocalAiSession({ humanSide: 'white', initialSprouts: 4, aiMoveDurationMs: 0 })
    await vi.waitFor(() => {
      expect(session.getSnapshot().state.moveNo).toBe(1)
    })
    expect(session.getSnapshot().state.nodes).toHaveLength(5)
    expect(session.getSnapshot().state.currentTurn).toBe('white')
    session.dispose()
  })

  test('records the exact final state and face assignment when the game ends', async () => {
    const interaction = (await import('@/interaction')) as Record<string, any>
    const { resolveAIMoveDraft } = await import('@/interaction/ai/driver')
    const { sproutsDebug } = await import('@/debug/sproutsDebug')
    sproutsDebug.clear()
    sproutsDebug.enable()

    const session = interaction.createLocalAiSession({ humanSide: 'black', initialSprouts: 2, aiMoveDurationMs: 0 })
    let guard = 0
    while (session.getSnapshot().state.status === 'playing' && guard < 12) {
      const resolved = resolveAIMoveDraft(session.getSnapshot().state, {})
      if (resolved.status !== 'draft') break
      await session.submitDraft(resolved.draft)
      guard += 1
    }

    const finalState = session.getSnapshot().state
    expect(finalState.status).toBe('ended')
    const report = JSON.parse(sproutsDebug.dump())
    const record = report.records.find((entry: any) => entry.event === 'game-ended')
    expect(record).toBeDefined()
    expect(record.payload.state.moveNo).toBe(finalState.moveNo)
    expect(record.payload.state.status).toBe('ended')
    expect(record.payload.state.winner).toBe(finalState.winner)
    expect(record.payload.connectablePairs).toEqual([])
    expect(record.payload.liveNodes).toBeInstanceOf(Array)
    expect(record.payload.nodeFaceIds).toBeTypeOf('object')

    sproutsDebug.disable()
    sproutsDebug.clear()
    session.dispose()
  })

  test('makes a synthesis invariant failure recoverable with a working retry', async () => {
    vi.doMock('@/interaction/ai/driver', async () => {
      const actual = await vi.importActual<any>('@/interaction/ai/driver')
      let attempts = 0
      return {
        ...actual,
        resolveAIMoveDraft: (...args: any[]) => {
          attempts += 1
          return attempts === 1 ? { status: 'synthesis-failed', draft: null } : actual.resolveAIMoveDraft(...args)
        }
      }
    })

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
      sprout: { segmentIndex: 0, t: 1 }
    })

    expect(result.accepted).toBe(true)
    const failed = session.getSnapshot()
    expect(failed.state.status).toBe('playing')
    expect(failed.phase).toBe('recoverable-error')
    expect(failed.recoverable).toBe(true)
    expect(failed.errorMessage).toContain('AI')

    await session.retry()
    expect(session.getSnapshot().state.moveNo).toBeGreaterThan(failed.state.moveNo)
    expect(['player-turn', 'ended']).toContain(session.getSnapshot().phase)
    session.dispose()
  })
})
