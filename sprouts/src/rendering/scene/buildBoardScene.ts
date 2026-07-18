import { remainingDegree, type GameState, type PlayerSide, type VectorEdge } from '@/rules'
import { EDGE_COLOR_BLACK, EDGE_COLOR_WHITE } from '../constants'
import type { BoardScene, BoardSceneAnimation, BuildBoardSceneOptions } from './types'

export function buildBoardScene(state: GameState, options: BuildBoardSceneOptions = {}): BoardScene {
  return {
    moveNo: state.moveNo,
    nodes: state.nodes.map((node) => ({
      id: node.id,
      position: { ...node.position },
      degree: node.degree,
      remainingDegree: remainingDegree(node)
    })),
    edges: state.edges.map((edge) => ({
      id: edge.id,
      polyline: edge.polyline.map((point) => ({ ...point })),
      color: edgeColor(edge)
    })),
    aiAnimation: buildAnimation(options)
  }
}

function edgeColor(edge: VectorEdge): string {
  const side = edge.createdBySide ?? sideFromMoveId(edge.createdByMoveId)
  return side === 'white' ? EDGE_COLOR_WHITE : EDGE_COLOR_BLACK
}

function sideFromMoveId(moveId: string | undefined): PlayerSide | null {
  const match = /^m(\d+)$/.exec(moveId ?? '')
  if (!match) return null
  return Number(match[1]) % 2 === 1 ? 'black' : 'white'
}

function buildAnimation(options: BuildBoardSceneOptions): BoardSceneAnimation | null {
  const animation = options.aiAnimation
  if (!animation?.active) return null
  return {
    active: true,
    polyline: animation.polyline?.map((point) => ({ ...point })) ?? [],
    sproutPoint: animation.sproutPoint ? { ...animation.sproutPoint } : null,
    progress: animation.progress ?? 0
  }
}
