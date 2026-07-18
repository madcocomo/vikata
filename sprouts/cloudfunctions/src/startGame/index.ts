import { isSupportedRoomDocument, type RoomDocument } from '../../../src/interaction/contracts'
import { getCloudContext } from '../_shared/context'

export interface StartGameInput {
  roomId: string
}

export async function main(event: StartGameInput) {
  const context = getCloudContext()
  const ref = context.db.collection('rooms').doc(event.roomId)
  const room = (await ref.get()).data as RoomDocument | undefined
  if (room && !isSupportedRoomDocument(room)) return { ok: false, reason: 'UNSUPPORTED_STATE_VERSION' }
  if (!room || !room.players.black || !room.players.white) return { ok: false, reason: 'ROOM_NOT_READY' }
  if (room.players.black.openid !== context.openid) return { ok: false, reason: 'ONLY_OWNER_CAN_START' }
  const next = { ...room, status: 'playing' as const, updatedAt: Date.now() }
  await ref.update({ data: next })
  return { ok: true, room: next }
}
