import { applyMove } from '../../../src/core/rules/applyMove'
import { finishTurnOrDetectWinner } from '../../../src/core/rules/result'
import { validateMoveDraft } from '../../../src/core/rules/validation'
import type { MoveDraft, PlayerSide, RoomDocument, ValidationReason } from '../../../src/core/models'
import { getCloudContext } from '../_shared/context'
import { createRoomRepository } from '../_shared/roomRepository'

export type SubmitMoveReason = ValidationReason | 'ROOM_NOT_FOUND' | 'ROOM_NOT_PLAYING' | 'NOT_PLAYER' | 'NOT_YOUR_TURN' | 'STALE_MOVE' | 'CONFLICT'

export interface SubmitMoveInput {
  roomId: string
  moveNo: number
  draft: MoveDraft
}

export interface SubmitMoveContext {
  openid: string
  now: number
}

export interface SubmitMoveRepository {
  getRoom(roomId: string): Promise<RoomDocument | null>
  updateRoom(roomId: string, expectedMoveNo: number, nextRoom: RoomDocument): Promise<boolean>
}

export async function handleSubmitMove(input: SubmitMoveInput, repo: SubmitMoveRepository, context: SubmitMoveContext) {
  const room = await repo.getRoom(input.roomId)
  if (!room) return fail('ROOM_NOT_FOUND')
  if (room.status !== 'playing') return fail('ROOM_NOT_PLAYING')
  if (room.moveNo !== input.moveNo || room.gameState.moveNo !== input.moveNo) return fail('STALE_MOVE')
  const side = sideForOpenid(room, context.openid)
  if (!side) return fail('NOT_PLAYER')
  if (side !== room.currentTurn || side !== room.gameState.currentTurn) return fail('NOT_YOUR_TURN')
  const validation = validateMoveDraft(room.gameState, input.draft)
  if (!validation.ok) return fail(validation.reason ?? 'INVALID_ENDPOINT')
  const gameState = finishTurnOrDetectWinner(applyMove(room.gameState, input.draft, { now: context.now }))
  const nextRoom: RoomDocument = { ...room, status: gameState.status, currentTurn: gameState.currentTurn, moveNo: gameState.moveNo, gameState, winner: gameState.winner, updatedAt: context.now }
  const updated = await repo.updateRoom(room.roomId, input.moveNo, nextRoom)
  return updated ? { ok: true as const, room: nextRoom } : fail('CONFLICT')
}

export async function main(event: SubmitMoveInput) {
  const context = getCloudContext()
  return handleSubmitMove(event, createRoomRepository(context.db), { openid: context.openid, now: Date.now() })
}

function sideForOpenid(room: RoomDocument, openid: string): PlayerSide | null {
  if (room.players.black?.openid === openid) return 'black'
  if (room.players.white?.openid === openid) return 'white'
  return null
}

function fail(reason: SubmitMoveReason) {
  return { ok: false as const, reason }
}
