import { pointToSegmentDistance } from '../geometry/math'
import type { SectorSample } from './types'
import type { VectorAnalysis, VectorHalfEdge } from '../topology/types'

export function sampleFaceSectors(analysis: VectorAnalysis, faceId: string, scale: number): SectorSample[] {
  const samples: SectorSample[] = []
  Object.values(analysis.graph.vertices).forEach((vertex) => {
    const outgoing = vertex.outgoingHalfEdgeIds
    outgoing.forEach((halfEdgeId, index) => {
      const halfEdge = analysis.halfEdges[halfEdgeId]
      if (halfEdge.faceId !== faceId) return
      const start = edgeAngle(analysis, halfEdge)
      const next = analysis.halfEdges[outgoing[(index + 1) % outgoing.length]]
      const width = positiveAngle(edgeAngle(analysis, next) - start)
      const radius = localRadius(analysis, vertex.id) * scale
      const angle = start + width / 2
      samples.push({
        id: `sample:${vertex.id}:${halfEdgeId}:${scale}`,
        vertexId: vertex.id,
        faceId,
        point: { x: vertex.point.x + Math.cos(angle) * radius, y: vertex.point.y + Math.sin(angle) * radius }
      })
    })
  })
  return samples
}

export function localRadius(analysis: VectorAnalysis, vertexId: string): number {
  const vertex = analysis.graph.vertices[vertexId]
  const incidentSegments = new Set(vertex.outgoingHalfEdgeIds.map((id) => analysis.halfEdges[id].segmentId))
  const incidentLengths = vertex.outgoingHalfEdgeIds.map((id) => {
    const halfEdge = analysis.halfEdges[id]
    const to = analysis.graph.vertices[halfEdge.toVertexId].point
    return Math.hypot(to.x - vertex.point.x, to.y - vertex.point.y)
  })
  const separation = analysis.graph.segments
    .filter((segment) => !incidentSegments.has(segment.id))
    .reduce((nearest, segment) => Math.min(nearest, pointToSegmentDistance(vertex.point, segment.from, segment.to)), Number.POSITIVE_INFINITY)
  const feature = Math.min(...incidentLengths, Number.isFinite(separation) ? separation : Number.POSITIVE_INFINITY)
  return Number.isFinite(feature) && feature > 0 ? feature : 100
}

export function edgeAngle(analysis: VectorAnalysis, halfEdge: VectorHalfEdge) {
  const from = analysis.graph.vertices[halfEdge.fromVertexId].point
  const to = analysis.graph.vertices[halfEdge.toVertexId].point
  return Math.atan2(to.y - from.y, to.x - from.x)
}

export function positiveAngle(angle: number) {
  const full = Math.PI * 2
  const normalized = angle % full
  return normalized > 0 ? normalized : normalized + full
}
