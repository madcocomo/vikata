export type PlayerSide = 'black' | 'white'
export type GameStatus = 'playing' | 'ended'

export interface Point {
  x: number
  y: number
}

export interface PathLocation {
  segmentIndex: number
  t: number
}

export interface GameNode {
  id: string
  position: Point
  degree: number
  createdByMoveId?: string
}

export interface VectorEdge {
  id: string
  fromNodeId: string
  toNodeId: string
  polyline: Point[]
  createdByMoveId: string
  createdBySide?: PlayerSide
}

export interface MoveDraft {
  fromNodeId: string
  toNodeId: string
  polyline: Point[]
  sprout: PathLocation
}

export interface Move extends MoveDraft {
  id: string
  player: PlayerSide
  moveNo: number
  createdAt: number
  sproutNodeId: string
}

export interface GameState {
  schemaVersion: 2
  nodes: GameNode[]
  edges: VectorEdge[]
  currentTurn: PlayerSide
  moveNo: number
  status: GameStatus
  winner: PlayerSide | null
  lastMoveAt?: number
}

export type ValidationReason =
  | 'UNSUPPORTED_STATE_VERSION'
  | 'INVALID_ENDPOINT'
  | 'DEGREE_LIMIT'
  | 'LINE_INTERSECTION'
  | 'TOUCHES_NODE'
  | 'INVALID_SPROUT_POSITION'
  | 'NO_PATH'
  | 'INVALID_COORDINATE'

export interface ValidationResult {
  ok: boolean
  reason?: ValidationReason
  message?: string
}

export interface ConnectablePair {
  fromNodeId: string
  toNodeId: string
  faceId: string
}

export interface LegalMoveCandidate {
  draft: MoveDraft
  path: Point[]
  fromNodeId: string
  toNodeId: string
  faceId: string
}

export interface AvailabilityResult {
  available: boolean
  checkedPairs: number
}

export function otherSide(side: PlayerSide): PlayerSide {
  return side === 'black' ? 'white' : 'black'
}
