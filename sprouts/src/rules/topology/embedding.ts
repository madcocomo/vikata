import { pointsEqual } from '../geometry/predicates'
import type { GameState, Point } from '../models'
import type { EmbeddedGraph, EmbeddedSegment, EmbeddedVertex } from './types'

interface Builder extends EmbeddedGraph {
  pointVertexIds: Map<string, string>
}

export function buildEmbeddedGraph(state: GameState): EmbeddedGraph {
  const builder: Builder = { vertices: {}, segments: [], nodeVertexIds: {}, pointVertexIds: new Map() }
  state.nodes.forEach((node) => {
    const vertexId = ensureVertex(builder, node.position)
    builder.vertices[vertexId].nodeIds.push(node.id)
    builder.nodeVertexIds[node.id] = vertexId
  })
  state.edges.forEach((edge) => {
    for (let index = 1; index < edge.polyline.length; index++) {
      const from = edge.polyline[index - 1]
      const to = edge.polyline[index]
      if (pointsEqual(from, to)) continue
      addSegment(builder, edge.id, index - 1, from, to)
    }
  })
  return { vertices: builder.vertices, segments: builder.segments, nodeVertexIds: builder.nodeVertexIds }
}

function ensureVertex(builder: Builder, point: Point) {
  const key = pointKey(point)
  const existing = builder.pointVertexIds.get(key)
  if (existing) return existing
  const id = `vertex:${builder.pointVertexIds.size + 1}`
  const vertex: EmbeddedVertex = { id, point: { ...point }, nodeIds: [], outgoingHalfEdgeIds: [] }
  builder.pointVertexIds.set(key, id)
  builder.vertices[id] = vertex
  return id
}

function addSegment(builder: Builder, edgeId: string, segmentIndex: number, from: Point, to: Point) {
  const segment: EmbeddedSegment = {
    id: `segment:${edgeId}:${segmentIndex}`,
    edgeId,
    fromVertexId: ensureVertex(builder, from),
    toVertexId: ensureVertex(builder, to),
    from: { ...from },
    to: { ...to }
  }
  builder.segments.push(segment)
}

function pointKey(point: Point) {
  return `${Object.is(point.x, -0) ? 0 : point.x},${Object.is(point.y, -0) ? 0 : point.y}`
}
