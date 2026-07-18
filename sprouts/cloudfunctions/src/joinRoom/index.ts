import { isSupportedRoomDocument, type PlayerProfile, type RoomDocument } from '../../../src/interaction/contracts'
import { getCloudContext } from '../_shared/context'

export interface JoinRoomInput {
  roomId: string
  profile: Omit<PlayerProfile, 'openid' | 'side'>
}

export async function main(event: JoinRoomInput) {
  const context = getCloudContext()
  const ref = context.db.collection('rooms').doc(event.roomId)
  const current = (await ref.get()).data as RoomDocument | undefined
  if (current && !isSupportedRoomDocument(current)) return { ok: false, reason: 'UNSUPPORTED_STATE_VERSION' }
  if (!current || current.status !== 'waiting' || current.players.white) return { ok: false, reason: 'ROOM_UNAVAILABLE' }
  const white = { ...event.profile, openid: context.openid, side: 'white' as const, ready: false }
  const room = { ...current, players: { ...current.players, white }, updatedAt: Date.now() }
  await ref.update({ data: room })
  return { ok: true, room }
}
