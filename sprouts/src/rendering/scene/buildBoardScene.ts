import { BOARD_HEIGHT, BOARD_WIDTH, remainingDegree, type GameState } from '@/rules'
import type { BoardScene, BoardSceneAnimation, BuildBoardSceneOptions } from './types'

export function buildBoardScene(state: GameState, options: BuildBoardSceneOptions = {}): BoardScene {
  return {
    width: BOARD_WIDTH,
    height: BOARD_HEIGHT,
    moveNo: state.moveNo,
    nodes: state.nodes.map((node) => ({
      id: node.id,
      position: { ...node.position },
      degree: node.degree,
      remainingDegree: remainingDegree(node),
      showEndpointClearance: node.degree > 0
    })),
    strokes: state.strokes.map((stroke) => ({
      id: stroke.id,
      polyline: stroke.polyline.map((point) => ({ ...point })),
      color: '#1f2933',
      width: 5
    })),
    aiAnimation: buildAnimation(options)
  }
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
