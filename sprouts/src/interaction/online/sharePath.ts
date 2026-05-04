export function createRoomSharePath(roomId: string): string {
  return `/pages/room/index?roomId=${encodeURIComponent(roomId)}`
}

export function parseRoomId(query: Record<string, string | undefined>): string {
  return decodeURIComponent(query.roomId ?? '').trim()
}
