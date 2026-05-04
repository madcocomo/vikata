import { applyMove, finishTurnOrDetectWinner, validateMoveDraft, type MoveDraft } from '@/rules'
import type { OnlineRoomClient } from '@/interaction/online/cloudRoomClient'
import { OnlineRoomClientError } from '@/interaction/online/cloudRoomClient'
import type { PlayerProfile, RoomDocument } from '@/interaction/contracts'

export function createFakeOnlineRoomClient(initialRoom: RoomDocument): OnlineRoomClient & {
  getRoom(): RoomDocument
  pushRoom(nextRoom: RoomDocument): void
} {
  let room = structuredClone(initialRoom)
  const watchers = new Set<(room: RoomDocument) => void>()

  return {
    async createRoom(profile: Omit<PlayerProfile, 'openid' | 'side'>) {
      const black = { ...profile, openid: 'black-openid', side: 'black' as const, ready: false }
      room = structuredClone({ ...room, players: { ...room.players, black } })
      notify()
      return { room: structuredClone(room) }
    },
    async joinRoom(_roomId: string, profile: Omit<PlayerProfile, 'openid' | 'side'>) {
      const white = { ...profile, openid: 'white-openid', side: 'white' as const, ready: false }
      room = structuredClone({ ...room, players: { ...room.players, white } })
      notify()
      return { room: structuredClone(room) }
    },
    async startRoomGame() {
      room = structuredClone({ ...room, status: 'playing', updatedAt: room.updatedAt + 1 })
      notify()
      return { room: structuredClone(room) }
    },
    async submitRoomMove(roomId: string, moveNo: number, draft: MoveDraft) {
      if (room.roomId !== roomId || room.moveNo !== moveNo) throw new OnlineRoomClientError('STALE_MOVE', 'STALE_MOVE')
      const validation = validateMoveDraft(room.gameState, draft)
      if (!validation.ok) throw new OnlineRoomClientError(validation.message ?? validation.reason ?? 'INVALID_ENDPOINT', validation.reason)
      const gameState = finishTurnOrDetectWinner(applyMove(room.gameState, draft, { now: room.updatedAt + 1 }))
      room = structuredClone({
        ...room,
        status: gameState.status,
        currentTurn: gameState.currentTurn,
        moveNo: gameState.moveNo,
        gameState,
        winner: gameState.winner,
        updatedAt: room.updatedAt + 1
      })
      notify()
      return { room: structuredClone(room) }
    },
    watchRoom(roomId: string, onChange: (room: RoomDocument) => void) {
      if (room.roomId !== roomId) return () => {}
      watchers.add(onChange)
      return () => {
        watchers.delete(onChange)
      }
    },
    getRoom() {
      return structuredClone(room)
    },
    pushRoom(nextRoom: RoomDocument) {
      room = structuredClone(nextRoom)
      notify()
    }
  }

  function notify() {
    const snapshot = structuredClone(room)
    watchers.forEach((watcher) => {
      watcher(snapshot)
    })
  }
}
