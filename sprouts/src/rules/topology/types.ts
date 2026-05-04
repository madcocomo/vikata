import type { Point } from '../models'

export type EmbeddedVertexKind = 'boundary-corner' | 'boundary-point' | 'node' | 'bend'
export type EmbeddedSegmentKind = 'boundary' | 'boundary-attachment' | 'stroke'
export type BoundaryEdge = 'top' | 'right' | 'bottom' | 'left'

export interface EmbeddedVertex {
  id: string
  point: Point
  kind: EmbeddedVertexKind
  nodeId?: string
  incidentSegmentIds: string[]
}

export interface EmbeddedSegment {
  id: string
  fromVertexId: string
  toVertexId: string
  from: Point
  to: Point
  kind: EmbeddedSegmentKind
  strokeId?: string
}

export interface EmbeddedBoundary {
  top: string[]
  right: string[]
  bottom: string[]
  left: string[]
}

export interface EmbeddedGraph {
  vertices: Record<string, EmbeddedVertex>
  segments: EmbeddedSegment[]
  boundary: EmbeddedBoundary
  nodeVertexIds: Record<string, string>
}

export interface SegmentRegionIds {
  left?: string
  right?: string
}

export interface RegionPartition {
  regionIds: string[]
  segmentRegionIds: Record<string, SegmentRegionIds>
  vertexRegionIds: Record<string, string[]>
}

export interface TopologyAnalysis {
  nodeRegionIds: Record<string, string[]>
}
