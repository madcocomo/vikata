import type { GameNode, Point } from '@/rules'
import type { CameraState } from '../camera/types'

export interface BoardSceneEdge {
  id: string
  polyline: Point[]
  color: string
}

export interface BoardSceneAnimation {
  active: boolean
  polyline: Point[]
  sproutPoint: Point | null
  progress: number
}

export interface BoardSceneNode extends Pick<GameNode, 'id' | 'position' | 'degree'> {
  remainingDegree: number
}

export interface BoardScene {
  moveNo: number
  nodes: BoardSceneNode[]
  edges: BoardSceneEdge[]
  aiAnimation: BoardSceneAnimation | null
}

export interface BuildBoardSceneOptions {
  aiAnimation?: Partial<BoardSceneAnimation>
  camera?: CameraState
}
