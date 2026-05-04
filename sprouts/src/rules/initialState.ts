import type { GameState, GameNode } from './models'

const INITIAL_NODES: GameNode[] = [
  { id: 'n1', position: { x: 240, y: 360 }, degree: 0 },
  { id: 'n2', position: { x: 510, y: 360 }, degree: 0 },
  { id: 'n3', position: { x: 375, y: 640 }, degree: 0 }
]

export function createInitialGameState(): GameState {
  return {
    nodes: INITIAL_NODES.map((node) => ({ ...node, position: { ...node.position } })),
    strokes: [],
    currentTurn: 'black',
    moveNo: 0,
    status: 'playing',
    winner: null
  }
}
