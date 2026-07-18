import { pointToSegmentDistance } from '../geometry/math'
import { orientation, pointOnSegment } from '../geometry/predicates'
import type { GameState, Point } from '../models'
import type { BoundaryWalk, EmbeddedGraph, EmbeddedSegment, VectorAnalysis, VectorFace, VectorHalfEdge } from './types'

export function deriveVectorAnalysis(state: GameState, graph: EmbeddedGraph): VectorAnalysis {
  const halfEdges = buildHalfEdges(graph)
  linkHalfEdges(graph, halfEdges)
  const boundaryWalks = walkBoundaries(graph, halfEdges)
  assignFaces(graph, halfEdges, boundaryWalks)
  const faces = buildFaces(boundaryWalks)
  return { graph, halfEdges, boundaryWalks, faces, nodeFaceIds: locateNodeFaces(state, graph, halfEdges, boundaryWalks) }
}

function buildHalfEdges(graph: EmbeddedGraph) {
  const halfEdges: Record<string, VectorHalfEdge> = {}
  graph.segments.forEach((segment) => {
    const forwardId = `${segment.id}:forward`
    const reverseId = `${segment.id}:reverse`
    halfEdges[forwardId] = createHalfEdge(forwardId, segment, segment.fromVertexId, segment.toVertexId, reverseId)
    halfEdges[reverseId] = createHalfEdge(reverseId, segment, segment.toVertexId, segment.fromVertexId, forwardId)
    graph.vertices[segment.fromVertexId].outgoingHalfEdgeIds.push(forwardId)
    graph.vertices[segment.toVertexId].outgoingHalfEdgeIds.push(reverseId)
  })
  return halfEdges
}

function createHalfEdge(id: string, segment: EmbeddedSegment, fromVertexId: string, toVertexId: string, twinId: string): VectorHalfEdge {
  return { id, segmentId: segment.id, fromVertexId, toVertexId, twinId, nextId: '', boundaryWalkId: '', faceId: '' }
}

function linkHalfEdges(graph: EmbeddedGraph, halfEdges: Record<string, VectorHalfEdge>) {
  Object.values(graph.vertices).forEach((vertex) => {
    vertex.outgoingHalfEdgeIds.sort((leftId, rightId) => {
      const angleDelta = edgeAngle(graph, halfEdges[leftId]) - edgeAngle(graph, halfEdges[rightId])
      return angleDelta || leftId.localeCompare(rightId)
    })
  })
  Object.values(halfEdges).forEach((halfEdge) => {
    const outgoing = graph.vertices[halfEdge.toVertexId].outgoingHalfEdgeIds
    const twinIndex = outgoing.indexOf(halfEdge.twinId)
    halfEdge.nextId = outgoing[(twinIndex - 1 + outgoing.length) % outgoing.length]
  })
}

function edgeAngle(graph: EmbeddedGraph, halfEdge: VectorHalfEdge) {
  const from = graph.vertices[halfEdge.fromVertexId].point
  const to = graph.vertices[halfEdge.toVertexId].point
  return Math.atan2(to.y - from.y, to.x - from.x)
}

function walkBoundaries(graph: EmbeddedGraph, halfEdges: Record<string, VectorHalfEdge>) {
  const walks: BoundaryWalk[] = []
  const visited = new Set<string>()
  for (const start of Object.values(halfEdges)) {
    if (visited.has(start.id)) continue
    const ids: string[] = []
    let current = start
    while (!visited.has(current.id)) {
      visited.add(current.id)
      ids.push(current.id)
      current = halfEdges[current.nextId]
    }
    const id = `walk:${walks.length + 1}`
    const points = ids.map((halfEdgeId) => ({ ...graph.vertices[halfEdges[halfEdgeId].fromVertexId].point }))
    ids.forEach((halfEdgeId) => { halfEdges[halfEdgeId].boundaryWalkId = id })
    walks.push({ id, halfEdgeIds: ids, points, signedArea: signedArea(points), faceId: '' })
  }
  return walks
}

function assignFaces(graph: EmbeddedGraph, halfEdges: Record<string, VectorHalfEdge>, walks: BoundaryWalk[]) {
  const bounded = walks.filter((walk) => walk.signedArea > 0)
  bounded.forEach((walk, index) => { walk.faceId = `face:${index + 1}` })
  walks.filter((walk) => walk.signedArea <= 0).forEach((walk) => {
    const sample = leftSample(graph, halfEdges[walk.halfEdgeIds[0]])
    walk.faceId = smallestContainingWalk(sample, bounded)?.faceId ?? 'face:unbounded'
  })
  walks.forEach((walk) => walk.halfEdgeIds.forEach((halfEdgeId) => { halfEdges[halfEdgeId].faceId = walk.faceId }))
}

function buildFaces(walks: BoundaryWalk[]): VectorFace[] {
  const faceIds = ['face:unbounded', ...walks.filter((walk) => walk.signedArea > 0).map((walk) => walk.faceId)]
  return [...new Set(faceIds)].map((id) => ({
    id,
    unbounded: id === 'face:unbounded',
    boundaryWalkIds: walks.filter((walk) => walk.faceId === id).map((walk) => walk.id)
  }))
}

function locateNodeFaces(state: GameState, graph: EmbeddedGraph, halfEdges: Record<string, VectorHalfEdge>, walks: BoundaryWalk[]) {
  const bounded = walks.filter((walk) => walk.signedArea > 0)
  return Object.fromEntries(state.nodes.map((node) => {
    const vertex = graph.vertices[graph.nodeVertexIds[node.id]]
    const incident = unique(vertex.outgoingHalfEdgeIds.map((id) => halfEdges[id].faceId))
    if (incident.length > 0) return [node.id, incident]
    return [node.id, [smallestContainingWalk(node.position, bounded)?.faceId ?? 'face:unbounded']]
  }))
}

export function locateFaceAtPoint(analysis: VectorAnalysis, point: Point): string {
  const bounded = analysis.boundaryWalks.filter((walk) => walk.signedArea > 0)
  return smallestContainingWalk(point, bounded)?.faceId ?? 'face:unbounded'
}

function smallestContainingWalk(point: Point, walks: BoundaryWalk[]) {
  return walks
    .filter((walk) => pointInPolygon(point, walk.points))
    .sort((left, right) => Math.abs(left.signedArea) - Math.abs(right.signedArea))[0]
}

function pointInPolygon(point: Point, polygon: Point[]) {
  let winding = 0
  for (let index = 0; index < polygon.length; index++) {
    const start = polygon[index]
    const end = polygon[(index + 1) % polygon.length]
    if (pointOnSegment(point, start, end)) return true
    if (start.y <= point.y && end.y > point.y && orientation(start, end, point) > 0) winding += 1
    if (start.y > point.y && end.y <= point.y && orientation(start, end, point) < 0) winding -= 1
  }
  return winding !== 0
}

function leftSample(graph: EmbeddedGraph, halfEdge: VectorHalfEdge): Point {
  const from = graph.vertices[halfEdge.fromVertexId].point
  const to = graph.vertices[halfEdge.toVertexId].point
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy)
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
  const otherDistance = graph.segments
    .filter((segment) => segment.id !== halfEdge.segmentId)
    .reduce((closest, segment) => Math.min(closest, pointToSegmentDistance(middle, segment.from, segment.to)), Number.POSITIVE_INFINITY)
  const offset = Math.min(length * 1e-5, Number.isFinite(otherDistance) ? otherDistance / 4 : length * 1e-5)
  return { x: middle.x - (dy / length) * offset, y: middle.y + (dx / length) * offset }
}

function signedArea(points: Point[]) {
  if (points.length < 3) return 0
  const origin = points[0]
  let doubledArea = 0
  for (let index = 1; index < points.length - 1; index++) {
    const left = points[index]
    const right = points[index + 1]
    doubledArea += (left.x - origin.x) * (right.y - origin.y) - (left.y - origin.y) * (right.x - origin.x)
  }
  return doubledArea / 2
}

function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))]
}
