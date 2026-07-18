import { createInitialGameState, type GameNode, type GameState, type MoveDraft, type VectorEdge } from '@/rules'

export function freshState(): GameState {
  return createInitialGameState()
}

export function legalOpeningDraft(state = freshState()): MoveDraft {
  const [from, to] = state.nodes
  return {
    fromNodeId: from.id,
    toNodeId: to.id,
    polyline: [from.position, { x: 0, y: -180 }, to.position],
    sprout: { segmentIndex: 0, t: 0.5 }
  }
}

export function degreeDeadState(): GameState {
  const state = createInitialGameState()
  return { ...state, nodes: state.nodes.map((node) => ({ ...node, degree: 3 })) }
}

export function openBarrierState(): GameState {
  return stateWith(
    [
      node('left', -200, 0, 2), node('right', 200, 0, 2),
      node('top', 0, -120, 3), node('middle', 0, 0, 3), node('bottom', 0, 120, 3)
    ],
    [edge('barrier-a', 'top', 'middle', [{ x: 0, y: -120 }, { x: 0, y: 0 }]), edge('barrier-b', 'middle', 'bottom', [{ x: 0, y: 0 }, { x: 0, y: 120 }])]
  )
}

export function openBarrierRouteDraft(): MoveDraft {
  return {
    fromNodeId: 'left',
    toNodeId: 'right',
    polyline: [{ x: -200, y: 0 }, { x: -200, y: -200 }, { x: 200, y: -200 }, { x: 200, y: 0 }],
    sprout: { segmentIndex: 1, t: 0.5 }
  }
}

export function closedLoopSeparatedState(): GameState {
  const loopNodes = [node('a', -100, -100, 3), node('b', 100, -100, 3), node('c', 100, 100, 3), node('d', -100, 100, 3)]
  return stateWith(
    [node('inside', 0, 0, 2), node('outside', 220, 0, 2), ...loopNodes],
    [
      edge('ab', 'a', 'b', [loopNodes[0].position, loopNodes[1].position]),
      edge('bc', 'b', 'c', [loopNodes[1].position, loopNodes[2].position]),
      edge('cd', 'c', 'd', [loopNodes[2].position, loopNodes[3].position]),
      edge('da', 'd', 'a', [loopNodes[3].position, loopNodes[0].position])
    ]
  )
}

export function nestedLoopsState(): GameState {
  const state = closedLoopSeparatedState()
  const inner = [node('i1', -30, -30, 3), node('i2', 30, -30, 3), node('i3', 30, 30, 3), node('i4', -30, 30, 3)]
  return stateWith(
    [...state.nodes.filter((node) => !['inside', 'outside'].includes(node.id)), ...inner, node('annulus', 60, 0, 1), node('core', 0, 0, 1), node('far', 220, 0, 1)],
    [...state.edges,
      edge('i12', 'i1', 'i2', [inner[0].position, inner[1].position]),
      edge('i23', 'i2', 'i3', [inner[1].position, inner[2].position]),
      edge('i34', 'i3', 'i4', [inner[2].position, inner[3].position]),
      edge('i41', 'i4', 'i1', [inner[3].position, inner[0].position])]
  )
}

export function finalPairState(): GameState {
  return stateWith([node('a', -100, 0, 2), node('b', 100, 0, 2)], [], 4)
}

export function finalPairWinningDraft(): MoveDraft {
  return {
    fromNodeId: 'a',
    toNodeId: 'b',
    polyline: [{ x: -100, y: 0 }, { x: 0, y: -80 }, { x: 100, y: 0 }],
    sprout: { segmentIndex: 0, t: 1 }
  }
}

export const oneLivePairSeparatedByBarrierState = closedLoopSeparatedState
export const outerBoundaryReachableState = openBarrierState
export const outerBoundaryReachableDraft = openBarrierRouteDraft

function stateWith(nodes: GameNode[], edges: VectorEdge[], moveNo = edges.length): GameState {
  return { schemaVersion: 2, nodes, edges, currentTurn: 'black', moveNo, status: 'playing', winner: null, lastMoveAt: 1 }
}

function node(id: string, x: number, y: number, degree: number): GameNode {
  return { id, position: { x, y }, degree }
}

function edge(id: string, fromNodeId: string, toNodeId: string, polyline: VectorEdge['polyline']): VectorEdge {
  return { id, fromNodeId, toNodeId, polyline: polyline.map((point) => ({ ...point })), createdByMoveId: id }
}
