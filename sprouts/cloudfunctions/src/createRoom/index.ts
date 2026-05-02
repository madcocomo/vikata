import { createInitialGameState } from '../../../src/core/initialState'
import type { PlayerProfile, RoomDocument } from '../../../src/core/models'
import { getCloudContext } from '../_shared/context'

export interface CreateRoomInput {
  profile: Omit<PlayerProfile, 'openid' | 'side'>
}

export async function main(event: CreateRoomInput) {
  const context = getCloudContext()
  const room = createRoomDocument(context.openid, event.profile)
  await context.db.collection('rooms').doc(room.roomId).set({ data: room })
  return { ok: true, room }
}

export function createRoomDocument(openid: string, profile: Omit<PlayerProfile, 'openid' | 'side'>): RoomDocument {
  const now = Date.now()
  const roomId = createRoomId(now)
  const black = { ...profile, openid, side: 'black' as const, ready: false }
  return { roomId, status: 'waiting', mode: 'online', players: { black }, currentTurn: 'black', moveNo: 0, gameState: createInitialGameState(), winner: null, updatedAt: now, expiresAt: now + 1000 * 60 * 60 * 12 }
}

function createRoomId(seed: number): string {
  return seed.toString(36).slice(-6).toUpperCase()
}
