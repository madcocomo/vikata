import { describe, expect, test } from 'vitest'
import { findLegalMove } from '@/core/rules/availability'
import { createLocalGameSession, performAIMoveIfNeeded, resetGame, startAIGame, submitHumanMove } from '@/services/localGameService'
import { legalOpeningDraft } from '../fixtures/gameStates'

describe('localGameService', () => {
  test('starts an AI game with the human as black', () => {
    const session = startAIGame({ humanSide: 'black', rng: () => 0 })

    expect(session.mode).toBe('ai')
    expect(session.humanSide).toBe('black')
    expect(session.state.currentTurn).toBe('black')
  })

  test('accepts a legal human move and lets AI answer', async () => {
    const session = startAIGame({ humanSide: 'black', rng: () => 0 })
    const human = submitHumanMove(session, legalOpeningDraft(session.state))

    expect(human.accepted).toBe(true)
    const afterAI = await performAIMoveIfNeeded(human.session, { rng: () => 0 })
    expect(afterAI.session.state.moveNo).toBeGreaterThanOrEqual(1)
    expect(afterAI.session.state.status === 'ended' || afterAI.session.state.currentTurn === 'black').toBe(true)
  })

  test('rejects illegal human moves without changing state', () => {
    const session = createLocalGameSession('black')
    const rejected = submitHumanMove(session, { ...legalOpeningDraft(session.state), toNodeId: 'missing' })

    expect(rejected.accepted).toBe(false)
    expect(rejected.session.state).toEqual(session.state)
  })

  test('resets local state', () => {
    const session = startAIGame({ humanSide: 'black', rng: () => 0 })
    const afterMove = submitHumanMove(session, findLegalMove(session.state)!.draft).session
    expect(afterMove.state.moveNo).toBeGreaterThan(0)
    expect(resetGame(afterMove).state.moveNo).toBe(0)
  })
})
