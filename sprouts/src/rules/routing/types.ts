import type { ConnectablePair, MoveDraft, Point } from '../models'
import type { VectorAnalysis } from '../topology/types'

export interface FaceRouteInput {
  stateMoveNo: number
  pair: ConnectablePair
  analysis: VectorAnalysis
}

export interface SectorSample {
  id: string
  vertexId: string
  faceId: string
  point: Point
}

export type FaceRouteResult =
  | { ok: true, draft: MoveDraft, diagnostics: string[] }
  | { ok: false, diagnostics: string[] }
