export type PlayerSide = 'black' | 'white'
export type GameStatus = 'playing' | 'ended'
export type RoomStatus = 'waiting' | 'playing' | 'ended'
export type GameMode = 'ai' | 'online'

export interface Point {
  x: number
  y: number
}

export interface GameNode {
  id: string
  position: Point
  degree: number
  createdByMoveId?: string
}

export interface GameStroke {
  id: string
  fromNodeId: string
  toNodeId: string
  sproutNodeId: string
  polyline: Point[]
  createdByMoveId: string
}

export interface MoveDraft {
  fromNodeId: string
  toNodeId: string
  polyline: Point[]
  sproutPoint: Point
}

export interface Move extends MoveDraft {
  id: string
  player: PlayerSide
  moveNo: number
  createdAt: number
  sproutNodeId: string
}

export interface GameState {
  nodes: GameNode[]
  strokes: GameStroke[]
  currentTurn: PlayerSide
  moveNo: number
  status: GameStatus
  winner: PlayerSide | null
  lastMoveAt?: number
}

export type ValidationReason =
  | 'INVALID_ENDPOINT'
  | 'DEGREE_LIMIT'
  | 'LINE_INTERSECTION'
  | 'TOUCHES_NODE'
  | 'INVALID_SPROUT_POSITION'
  | 'NO_PATH'
  | 'OUT_OF_BOUNDS'

export interface ValidationResult {
  ok: boolean
  reason?: ValidationReason
  message?: string
}

export interface LegalMoveCandidate {
  draft: MoveDraft
  path: Point[]
  fromNodeId: string
  toNodeId: string
}

export interface AvailabilityResult {
  available: boolean
  candidate?: LegalMoveCandidate
  checkedPairs: number
}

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

export function otherSide(side: PlayerSide): PlayerSide {
  return side === 'black' ? 'white' : 'black'
}
