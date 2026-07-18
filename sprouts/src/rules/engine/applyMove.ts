import { splitPolylineAtLocation } from '../geometry/polyline'
import type { GameState, MoveDraft, VectorEdge } from '../models'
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
  const split = splitPolylineAtLocation(draft.polyline, draft.sprout)
  const updatedNodes = state.nodes.map((node) => ({
    ...node,
    position: { ...node.position },
    degree: node.degree + endpointDegreeDelta(draft.fromNodeId, draft.toNodeId, node.id)
  }))
  return {
    ...state,
    nodes: [...updatedNodes, { id: sproutNodeId, position: { ...split.point }, degree: 2, createdByMoveId: moveId }],
    edges: [
      ...state.edges.map(cloneEdge),
      createEdge(`${moveId}:a`, draft.fromNodeId, sproutNodeId, split.before, moveId, state.currentTurn),
      createEdge(`${moveId}:b`, sproutNodeId, draft.toNodeId, split.after, moveId, state.currentTurn)
    ],
    currentTurn: otherSide(state.currentTurn),
    moveNo,
    status: 'playing',
    winner: null,
    lastMoveAt: options.now ?? Date.now()
  }
}

function createEdge(id: string, fromNodeId: string, toNodeId: string, polyline: VectorEdge['polyline'], createdByMoveId: string, createdBySide: VectorEdge['createdBySide']): VectorEdge {
  return { id: `edge-${id}`, fromNodeId, toNodeId, polyline: polyline.map((point) => ({ ...point })), createdByMoveId, createdBySide }
}

function cloneEdge(edge: VectorEdge): VectorEdge {
  return { ...edge, polyline: edge.polyline.map((point) => ({ ...point })) }
}
