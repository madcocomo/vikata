import { BOARD_HEIGHT } from '@/core/constants'
import type { GameState, MoveDraft } from '@/core/models'
import { createInitialGameState } from '@/core/initialState'

export function freshState(): GameState {
  return createInitialGameState()
}

export function legalOpeningDraft(state = freshState()): MoveDraft {
  const [from, to] = state.nodes
  return {
    fromNodeId: from.id,
    toNodeId: to.id,
    polyline: [from.position, { x: 375, y: 260 }, to.position],
    sproutPoint: { x: 375, y: 260 }
  }
}

export function degreeDeadState(): GameState {
  const state = createInitialGameState()
  return {
    ...state,
    nodes: state.nodes.map((node) => ({ ...node, degree: 3 }))
  }
}

export function oneLivePairSeparatedByBarrierState(): GameState {
  return {
    nodes: [
      { id: 'left', position: { x: 160, y: 500 }, degree: 2 },
      { id: 'right', position: { x: 590, y: 500 }, degree: 2 },
      { id: 'top', position: { x: 375, y: 20 }, degree: 3 },
      { id: 'bottom', position: { x: 375, y: BOARD_HEIGHT - 20 }, degree: 3 },
      { id: 'barrier-sprout', position: { x: 375, y: 500 }, degree: 3 }
    ],
    strokes: [
      {
        id: 'barrier',
        fromNodeId: 'top',
        toNodeId: 'bottom',
        sproutNodeId: 'barrier-sprout',
        polyline: [{ x: 375, y: 20 }, { x: 375, y: BOARD_HEIGHT - 20 }],
        createdByMoveId: 'barrier-move'
      }
    ],
    currentTurn: 'black',
    moveNo: 1,
    status: 'playing',
    winner: null,
    lastMoveAt: 1
  }
}

export function finalPairState(): GameState {
  return {
    nodes: [
      { id: 'a', position: { x: 260, y: 500 }, degree: 2 },
      { id: 'b', position: { x: 490, y: 500 }, degree: 2 }
    ],
    strokes: [],
    currentTurn: 'black',
    moveNo: 4,
    status: 'playing',
    winner: null,
    lastMoveAt: 1
  }
}

export function finalPairWinningDraft(): MoveDraft {
  return {
    fromNodeId: 'a',
    toNodeId: 'b',
    polyline: [{ x: 260, y: 500 }, { x: 375, y: 430 }, { x: 490, y: 500 }],
    sproutPoint: { x: 375, y: 430 }
  }
}
