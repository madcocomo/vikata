import type { GameNode, Point } from '@/rules'

export interface BoardSceneStroke {
  id: string
  polyline: Point[]
  color: string
  width: number
}

export interface BoardSceneAnimation {
  active: boolean
  polyline: Point[]
  sproutPoint: Point | null
  progress: number
}

export interface BoardSceneNode extends Pick<GameNode, 'id' | 'position' | 'degree'> {
  remainingDegree: number
  showEndpointClearance: boolean
}

export interface BoardScene {
  width: number
  height: number
  moveNo: number
  nodes: BoardSceneNode[]
  strokes: BoardSceneStroke[]
  aiAnimation: BoardSceneAnimation | null
}

export interface BuildBoardSceneOptions {
  aiAnimation?: Partial<BoardSceneAnimation>
}
