import type { Point } from '../models'

export interface EmbeddedVertex {
  id: string
  point: Point
  nodeIds: string[]
  outgoingHalfEdgeIds: string[]
}

export interface EmbeddedSegment {
  id: string
  edgeId: string
  fromVertexId: string
  toVertexId: string
  from: Point
  to: Point
}

export interface EmbeddedGraph {
  vertices: Record<string, EmbeddedVertex>
  segments: EmbeddedSegment[]
  nodeVertexIds: Record<string, string>
}

export interface VectorHalfEdge {
  id: string
  segmentId: string
  fromVertexId: string
  toVertexId: string
  twinId: string
  nextId: string
  boundaryWalkId: string
  faceId: string
}

export interface BoundaryWalk {
  id: string
  halfEdgeIds: string[]
  points: Point[]
  signedArea: number
  faceId: string
}

export interface VectorFace {
  id: string
  unbounded: boolean
  boundaryWalkIds: string[]
}

export interface FaceSector {
  vertexId: string
  faceId: string
  incomingHalfEdgeId: string
  outgoingHalfEdgeId: string
}

export interface VectorAnalysis {
  graph: EmbeddedGraph
  halfEdges: Record<string, VectorHalfEdge>
  boundaryWalks: BoundaryWalk[]
  faces: VectorFace[]
  nodeFaceIds: Record<string, string[]>
}
