import type { GameState, PlayerSide, ValidationReason } from '../../rules'

export const ROOM_STATUS_VALUES = ['waiting', 'playing', 'ended'] as const
export const JOIN_ROOM_FAILURE_REASONS = ['ROOM_UNAVAILABLE'] as const
export const START_GAME_FAILURE_REASONS = ['ROOM_NOT_READY', 'ONLY_OWNER_CAN_START'] as const
export const SUBMIT_MOVE_FAILURE_REASONS = ['ROOM_NOT_FOUND', 'ROOM_NOT_PLAYING', 'NOT_PLAYER', 'NOT_YOUR_TURN', 'STALE_MOVE', 'CONFLICT'] as const

export type RoomStatus = typeof ROOM_STATUS_VALUES[number]

export interface PlayerProfile {
  openid: string
  nickName: string
  avatarUrl: string
  side?: PlayerSide
  ready?: boolean
}

export interface RoomDocument {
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
