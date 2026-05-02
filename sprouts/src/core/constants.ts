export const BOARD_WIDTH = 750
export const BOARD_HEIGHT = 1000
export const BOARD_MARGIN = 24
export const MAX_NODE_DEGREE = 3
export const NODE_RADIUS = 18
export const HIT_RADIUS = 46
export const NODE_CLEARANCE = 24
export const STROKE_CLEARANCE = 12
export const GEOMETRY_TOLERANCE = 1.5
export const SIMPLIFY_TOLERANCE = 4
export const ENDPOINT_CLEARANCE = 36
export const MIN_SPROUT_ENDPOINT_DISTANCE = 28
export const GRID_CELL_SIZE = 32
export const GRID_SEARCH_LIMIT = 8000

export const AI_MOVE_DURATION_MS = 600
export const AI_WEIGHTS = {
  immediateWin: 10_000,
  legalMove: 100,
  ownFlexibility: 7,
  opponentFlexibility: -5,
  degreePressure: 3,
  randomness: 8
} as const
