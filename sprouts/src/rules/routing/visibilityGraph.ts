import { classifySegmentRelation } from '../geometry/segmentRelations'
import { pointOnSegment, pointsEqual } from '../geometry/predicates'
import type { GameState, Point } from '../models'
import { locateFaceAtPoint } from '../topology/faces'
import type { VectorAnalysis } from '../topology/types'

export interface VisibilityVertex {
  id: string
  point: Point
}

export function findVisibilityPath(
  state: GameState,
  analysis: VectorAnalysis,
  faceId: string,
  vertices: VisibilityVertex[],
  startId: string,
  endId: string,
  endpointNodeIds: string[]
): Point[] | null {
  const adjacency = new Map(vertices.map((vertex) => [vertex.id, [] as Array<{ id: string, distance: number }>]))
  for (let left = 0; left < vertices.length; left++) {
    for (let right = left + 1; right < vertices.length; right++) {
      if (!isVisible(state, analysis, faceId, vertices[left].point, vertices[right].point, endpointNodeIds)) continue
      const distance = Math.hypot(vertices[left].point.x - vertices[right].point.x, vertices[left].point.y - vertices[right].point.y)
      adjacency.get(vertices[left].id)!.push({ id: vertices[right].id, distance })
      adjacency.get(vertices[right].id)!.push({ id: vertices[left].id, distance })
    }
  }
  return shortestPath(vertices, adjacency, startId, endId)
}

function isVisible(state: GameState, analysis: VectorAnalysis, faceId: string, a: Point, b: Point, endpointNodeIds: string[]) {
  if (pointsEqual(a, b)) return false
  if (state.nodes.some((node) => pointOnSegment(node.position, a, b)
    && !(endpointNodeIds.includes(node.id) && (pointsEqual(node.position, a) || pointsEqual(node.position, b))))) return false
  for (const segment of analysis.graph.segments) {
    const relation = classifySegmentRelation(a, b, segment.from, segment.to)
    if (relation === 'disjoint') continue
    const allowed = relation === 'endpoint-touch' && state.nodes.some((node) => endpointNodeIds.includes(node.id)
      && (pointsEqual(node.position, a) || pointsEqual(node.position, b))
      && (pointsEqual(node.position, segment.from) || pointsEqual(node.position, segment.to)))
    if (!allowed) return false
  }
  const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  return locateFaceAtPoint(analysis, middle) === faceId
}

function shortestPath(
  vertices: VisibilityVertex[],
  adjacency: Map<string, Array<{ id: string, distance: number }>>,
  startId: string,
  endId: string
) {
  const distance = new Map(vertices.map((vertex) => [vertex.id, Number.POSITIVE_INFINITY]))
  const previous = new Map<string, string>()
  const pending = new Set(vertices.map((vertex) => vertex.id))
  distance.set(startId, 0)
  while (pending.size > 0) {
    const current = [...pending].sort((left, right) => distance.get(left)! - distance.get(right)! || left.localeCompare(right))[0]
    pending.delete(current)
    if (current === endId || !Number.isFinite(distance.get(current)!)) break
    for (const edge of adjacency.get(current) ?? []) {
      if (!pending.has(edge.id)) continue
      const candidate = distance.get(current)! + edge.distance
      if (candidate < distance.get(edge.id)!) {
        distance.set(edge.id, candidate)
        previous.set(edge.id, current)
      }
    }
  }
  if (!Number.isFinite(distance.get(endId)!)) return null
  const byId = new Map(vertices.map((vertex) => [vertex.id, vertex.point]))
  const ids = [endId]
  while (ids[0] !== startId) ids.unshift(previous.get(ids[0])!)
  return ids.map((id) => ({ ...byId.get(id)! }))
}
