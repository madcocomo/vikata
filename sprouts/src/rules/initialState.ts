import { GAME_STATE_SCHEMA_VERSION } from './constants'
import type { GameNode, GameState } from './models'

const INITIAL_NODES: GameNode[] = [
  { id: 'n1', position: { x: -120, y: -60 }, degree: 0 },
  { id: 'n2', position: { x: 120, y: -60 }, degree: 0 },
  { id: 'n3', position: { x: 0, y: 120 }, degree: 0 }
]

const INITIAL_SPROUT_RADIUS = 100
const MIN_INITIAL_SPROUTS = 2
const MAX_INITIAL_SPROUTS = 20

export function createInitialGameState(initialSprouts = 3): GameState {
  return {
    schemaVersion: GAME_STATE_SCHEMA_VERSION,
    nodes: createInitialNodes(initialSprouts),
    edges: [],
    currentTurn: 'black',
    moveNo: 0,
    status: 'playing',
    winner: null
  }
}

function createInitialNodes(count: number): GameNode[] {
  if (!Number.isInteger(count) || count < MIN_INITIAL_SPROUTS || count > MAX_INITIAL_SPROUTS) {
    throw new RangeError(`initialSprouts 必须是 ${MIN_INITIAL_SPROUTS}~${MAX_INITIAL_SPROUTS} 的整数`)
  }
  // 经典三点布局保持不变，避免旧棋局/测试坐标漂移
  if (count === 3) return INITIAL_NODES.map((node) => ({ ...node, position: { ...node.position } }))
  // 其余数量均匀分布在以原点为中心的圆上，首个点在正上方
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / count
    return {
      id: `n${index + 1}`,
      position: {
        x: INITIAL_SPROUT_RADIUS * Math.cos(angle),
        y: INITIAL_SPROUT_RADIUS * Math.sin(angle)
      },
      degree: 0
    }
  })
}
