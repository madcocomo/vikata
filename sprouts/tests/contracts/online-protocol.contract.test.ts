import { describe, expect, test } from 'vitest'
import { createInitialGameState } from '@/rules'
import { SUBMIT_MOVE_FAILURE_REASONS, createRoomSharePath, parseRoomId } from '@/interaction'
import type { RoomDocument } from '@/interaction/contracts'
import { handleSubmitMove, type SubmitMoveRepository } from '../../cloudfunctions/src/submitMove/index'
import { createRoomDocument } from '../../cloudfunctions/src/createRoom/index'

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

function fakeRepository(room: RoomDocument): SubmitMoveRepository {
  return {
    async getRoom() {
      return room
    },
    async updateRoom(_roomId, expectedMoveNo, nextRoom) {
      if (room.moveNo !== expectedMoveNo) return false
      room = nextRoom
      return true
    }
  }
}

describe('online protocol contract', () => {
  test('creates only room/game state V2 and publishes a stable mismatch reason', () => {
    const room = createRoomDocument('owner', { nickName: 'Owner', avatarUrl: '', ready: false })
    expect(room.schemaVersion).toBe(2)
    expect(room.gameState.schemaVersion).toBe(2)
    expect(SUBMIT_MOVE_FAILURE_REASONS).toContain('UNSUPPORTED_STATE_VERSION')
  })

  test('share-path helpers round-trip the room id', () => {
    const path = createRoomSharePath('ROOM42')
    expect(path).toContain('ROOM42')
    expect(parseRoomId({ roomId: encodeURIComponent('ROOM42') })).toBe('ROOM42')
  })

  test('server submit failures stay inside the shared failure-reason contract', async () => {
    const room = createRoom()
    const repo = fakeRepository(room)
    const result = await handleSubmitMove(
      {
        roomId: room.roomId,
        moveNo: 0,
        draft: {
          fromNodeId: room.gameState.nodes[0].id,
          toNodeId: room.gameState.nodes[1].id,
          polyline: [room.gameState.nodes[0].position, { x: 375, y: 260 }, room.gameState.nodes[1].position],
          sprout: { segmentIndex: 0, t: 1 }
        }
      },
      repo,
      { openid: 'white-openid', now: 100 }
    )

    if (result.ok) throw new Error('expected rejection')
    expect(SUBMIT_MOVE_FAILURE_REASONS).toContain(result.reason as typeof SUBMIT_MOVE_FAILURE_REASONS[number])
  })
})
