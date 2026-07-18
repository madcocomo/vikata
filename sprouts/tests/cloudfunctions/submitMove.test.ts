import { describe, expect, test } from 'vitest'
import type { RoomDocument } from '@/interaction/contracts'
import { createInitialGameState } from '@/rules'
import { handleSubmitMove, type SubmitMoveRepository } from '../../cloudfunctions/src/submitMove/index'
import { legalOpeningDraft } from '../fixtures/gameStates'

function createRoom(): RoomDocument {
  const gameState = createInitialGameState()
  return {
    schemaVersion: 2,
    roomId: 'room-1',
    status: 'playing',
    mode: 'online',
    players: {
      black: { openid: 'black-openid', nickName: 'Black', avatarUrl: '' },
      white: { openid: 'white-openid', nickName: 'White', avatarUrl: '' }
    },
    currentTurn: 'black',
    moveNo: 0,
    gameState,
    winner: null,
    updatedAt: 1,
    expiresAt: 999
  }
}

function fakeRepository(room: RoomDocument): SubmitMoveRepository & { updated?: RoomDocument } {
  return {
    async getRoom() {
      return room
    },
    async updateRoom(_roomId, expectedMoveNo, nextRoom) {
      if (room.moveNo !== expectedMoveNo) return false
      this.updated = nextRoom
      room = nextRoom
      return true
    }
  }
}

describe('submitMove cloud function handler', () => {
  test('rejects non-current player', async () => {
    const room = createRoom()
    const repo = fakeRepository(room)
    const result = await handleSubmitMove({ roomId: room.roomId, moveNo: 0, draft: legalOpeningDraft(room.gameState) }, repo, { openid: 'white-openid', now: 100 })

    if (result.ok) throw new Error('expected rejection')
    expect(result.reason).toBe('NOT_YOUR_TURN')
  })

  test('rejects stale move numbers', async () => {
    const room = { ...createRoom(), moveNo: 2 }
    const repo = fakeRepository(room)
    const result = await handleSubmitMove({ roomId: room.roomId, moveNo: 0, draft: legalOpeningDraft(room.gameState) }, repo, { openid: 'black-openid', now: 100 })

    if (result.ok) throw new Error('expected rejection')
    expect(result.reason).toBe('STALE_MOVE')
  })

  test('rejects V1 rooms before authoritative validation', async () => {
    const room = { ...createRoom(), schemaVersion: 1, gameState: { ...createInitialGameState(), schemaVersion: 1 } } as any
    const result = await handleSubmitMove({ roomId: room.roomId, moveNo: 0, draft: legalOpeningDraft() }, fakeRepository(room), { openid: 'black-openid', now: 100 })
    if (result.ok) throw new Error('expected rejection')
    expect(result.reason).toBe('UNSUPPORTED_STATE_VERSION')
  })

  test('rejects invalid drafts with validation reason', async () => {
    const room = createRoom()
    const repo = fakeRepository(room)
    const draft = { ...legalOpeningDraft(room.gameState), toNodeId: 'missing' }
    const result = await handleSubmitMove({ roomId: room.roomId, moveNo: 0, draft }, repo, { openid: 'black-openid', now: 100 })

    if (result.ok) throw new Error('expected rejection')
    expect(result.reason).toBe('INVALID_ENDPOINT')
  })

  test('applies a legal move through authoritative validation', async () => {
    const room = createRoom()
    const repo = fakeRepository(room)
    const result = await handleSubmitMove({ roomId: room.roomId, moveNo: 0, draft: legalOpeningDraft(room.gameState) }, repo, { openid: 'black-openid', now: 100 })

    expect(result.ok).toBe(true)
    expect(repo.updated?.moveNo).toBe(1)
    expect(repo.updated?.gameState.moveNo).toBe(1)
  })
})
