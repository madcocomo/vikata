import type { GameState, PlayerSide, ValidationReason } from '../../rules'

export const ROOM_SCHEMA_VERSION = 2 as const
export const ROOM_STATUS_VALUES = ['waiting', 'playing', 'ended'] as const
export const JOIN_ROOM_FAILURE_REASONS = ['ROOM_UNAVAILABLE', 'UNSUPPORTED_STATE_VERSION'] as const
export const START_GAME_FAILURE_REASONS = ['ROOM_NOT_READY', 'ONLY_OWNER_CAN_START', 'UNSUPPORTED_STATE_VERSION'] as const
export const SUBMIT_MOVE_FAILURE_REASONS = ['ROOM_NOT_FOUND', 'ROOM_NOT_PLAYING', 'NOT_PLAYER', 'NOT_YOUR_TURN', 'STALE_MOVE', 'CONFLICT', 'UNSUPPORTED_STATE_VERSION'] as const

export type RoomStatus = typeof ROOM_STATUS_VALUES[number]

export interface PlayerProfile {
  openid: string
  nickName: string
  avatarUrl: string
  side?: PlayerSide
  ready?: boolean
}

export interface RoomDocument {
  schemaVersion: typeof ROOM_SCHEMA_VERSION
  roomId: string
  status: RoomStatus
  mode: 'online'
  players: Partial<Record<PlayerSide, PlayerProfile>>
  currentTurn: PlayerSide
  moveNo: number
  gameState: GameState
  winner: PlayerSide | null
  updatedAt: number
  expiresAt: number
}

export type JoinRoomFailureReason = typeof JOIN_ROOM_FAILURE_REASONS[number]
export type StartGameFailureReason = typeof START_GAME_FAILURE_REASONS[number]
export type SubmitMoveFailureReason = typeof SUBMIT_MOVE_FAILURE_REASONS[number]
export type SubmitMoveReason = ValidationReason | SubmitMoveFailureReason

export function isSupportedRoomDocument(room: unknown): room is RoomDocument {
  if (!room || typeof room !== 'object') return false
  const candidate = room as { schemaVersion?: number, gameState?: { schemaVersion?: number } }
  return candidate.schemaVersion === ROOM_SCHEMA_VERSION && candidate.gameState?.schemaVersion === 2
}
