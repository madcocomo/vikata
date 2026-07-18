import type { PlayerSide } from '@/rules'

export const SCREEN_LINE_WIDTH = 4
export const SCREEN_NODE_RADIUS = 12
export const SCREEN_HIT_RADIUS = 28
export const SCREEN_DRAFT_SAMPLE_DISTANCE = 4
export const SCREEN_REPULSION_RADIUS = 22
export const SCREEN_FIT_PADDING = 48
export const EDGE_COLOR_BLACK = '#1f2933'
export const EDGE_COLOR_WHITE = '#2563eb'

/** 各方线条颜色，按 PlayerSide 取值。 */
export const EDGE_COLOR: Record<PlayerSide, string> = {
  black: EDGE_COLOR_BLACK,
  white: EDGE_COLOR_WHITE
}

/** 各方面向用户的名称，按线条颜色命名而非抽象的“黑/白”。 */
export const SIDE_NAME: Record<PlayerSide, string> = {
  black: '墨线方',
  white: '蓝线方'
}
export const DEFAULT_VIEWPORT_ASPECT = 4 / 3
export const MIN_CAMERA_ZOOM = 0.01
export const MAX_CAMERA_ZOOM = 100
