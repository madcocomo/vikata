import type { GameState, MoveDraft } from '../models'
import { otherSide } from '../models'
import { endpointDegreeDelta } from './degree'
import { validateMoveDraft } from './validation'

export interface ApplyMoveOptions {
  id?: string
  now?: number
}

export function applyMove(state: GameState, draft: MoveDraft, options: ApplyMoveOptions = {}): GameState {
  const validation = validateMoveDraft(state, draft)
  if (!validation.ok) throw new Error(`Invalid move: ${validation.reason}`)
  const moveNo = state.moveNo + 1
  const moveId = options.id ?? `m${moveNo}`
  const sproutNodeId = `${moveId}-sprout`
  const updatedNodes = state.nodes.map((node) => ({
    ...node,
    position: { ...node.position },
    degree: node.degree + endpointDegreeDelta(draft.fromNodeId, draft.toNodeId, node.id)
  }))
  return {
    ...state,
    nodes: [...updatedNodes, { id: sproutNodeId, position: { ...draft.sproutPoint }, degree: 2, createdByMoveId: moveId }],
    strokes: [...state.strokes, createStroke(moveId, sproutNodeId, draft)],
    currentTurn: otherSide(state.currentTurn),
    moveNo,
    status: 'playing',
    winner: null,
    lastMoveAt: options.now ?? Date.now()
  }
}

function createStroke(moveId: string, sproutNodeId: string, draft: MoveDraft) {
  return {
    id: `stroke-${moveId}`,
    fromNodeId: draft.fromNodeId,
    toNodeId: draft.toNodeId,
    sproutNodeId,
    polyline: draft.polyline.map((point) => ({ ...point })),
    createdByMoveId: moveId
  }
}
