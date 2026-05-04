import type { RoomDocument } from '../../../src/interaction/contracts'
import type { SubmitMoveRepository } from '../submitMove/index'

export function createRoomRepository(db: any): SubmitMoveRepository {
  const rooms = db.collection('rooms')
  return {
    async getRoom(roomId: string) {
      const result = await rooms.doc(roomId).get()
      return (result.data as RoomDocument | undefined) ?? null
    },
    async updateRoom(roomId: string, expectedMoveNo: number, nextRoom: RoomDocument) {
      const result = await rooms.where({ roomId, moveNo: expectedMoveNo }).update({ data: nextRoom })
      return (result.updated ?? result.stats?.updated ?? 0) > 0
    }
  }
}
