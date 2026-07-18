import { describe, expect, test } from 'vitest'
import { createInitialGameState } from '@/rules'
import type { RoomDocument } from '@/interaction/contracts'
import { createOnlineRoomSession } from '@/interaction'
import { runGameSessionContract } from './support/runGameSessionContract'
import { createFakeOnlineRoomClient } from './support/fakeOnlineRoomClient'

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

describe('online room session', () => {
  test('rejects an incompatible room before starting a watcher', () => {
    const room = { ...createRoom(), schemaVersion: 1 } as any
    expect(() => createOnlineRoomSession({ client: createFakeOnlineRoomClient(room), room, playerSide: 'black' })).toThrow('UNSUPPORTED_STATE_VERSION')
  })

  test('satisfies the shared GameSession contract with a fake room client', async () => {
    await runGameSessionContract(
      () => {
        const room = createRoom()
        const client = createFakeOnlineRoomClient(room)
        return createOnlineRoomSession({ client, room, playerSide: 'black' })
      },
      (state) => {
        const [from, to] = state.nodes
        return {
          fromNodeId: from.id,
          toNodeId: to.id,
          polyline: [from.position, { x: 375, y: 260 }, to.position],
          sprout: { segmentIndex: 0, t: 1 }
        }
      },
      {
        assertRestart(beforeRestart, afterRestart) {
          expect(afterRestart.state.moveNo).toBe(beforeRestart.state.moveNo)
        }
      }
    )
  })

  test('updates snapshot when the room watcher pushes a remote move', async () => {
    const room = createRoom()
    const client = createFakeOnlineRoomClient(room)
    const session = createOnlineRoomSession({ client, room, playerSide: 'white' })

    const [from, to] = room.gameState.nodes
    await client.submitRoomMove(room.roomId, room.moveNo, {
      fromNodeId: from.id,
      toNodeId: to.id,
      polyline: [from.position, { x: 375, y: 260 }, to.position],
      sprout: { segmentIndex: 0, t: 1 }
    })

    expect(session.getSnapshot().state.moveNo).toBe(1)
    expect(session.getSnapshot().phase).toBe('player-turn')
    session.dispose()
  })
})
