import { BOARD_HEIGHT, BOARD_WIDTH, NODE_CLEARANCE } from '../constants'
import { pointsAlmostEqual, pointToSegmentDistance } from '../geometry/math'
import type { GameState, GameStroke, Point } from '../models'
import type { BoundaryEdge, EmbeddedBoundary, EmbeddedGraph, EmbeddedSegmentKind, EmbeddedVertexKind } from './types'

interface BoundaryAttachment {
  edge: BoundaryEdge
  nodeId: string
  point: Point
}

interface EmbeddingBuilder extends EmbeddedGraph {
  pointVertexIds: Map<string, string>
}

export function buildEmbeddedGraph(state: GameState): EmbeddedGraph {
  const builder = createBuilder()
  addNodeVertices(builder, state)
  const attachments = collectBoundaryAttachments(state)
  addBoundary(builder, attachments)
  addBoundaryAttachments(builder, attachments)
  state.strokes.forEach((stroke) => addStroke(builder, state, stroke))
  return finalizeBuilder(builder)
}

function createBuilder(): EmbeddingBuilder {
  return {
    vertices: {},
    segments: [],
    boundary: { top: [], right: [], bottom: [], left: [] },
    nodeVertexIds: {},
    pointVertexIds: new Map()
  }
}

function finalizeBuilder(builder: EmbeddingBuilder): EmbeddedGraph {
  return {
    vertices: builder.vertices,
    segments: builder.segments,
    boundary: builder.boundary,
    nodeVertexIds: builder.nodeVertexIds
  }
}

function addNodeVertices(builder: EmbeddingBuilder, state: GameState) {
  state.nodes.forEach((node) => ensureVertex(builder, node.position, 'node', `node:${node.id}`, node.id))
}

function addBoundary(builder: EmbeddingBuilder, attachments: BoundaryAttachment[]) {
  addBoundaryEdge(builder, 'top', edgePoints('top', attachments))
  addBoundaryEdge(builder, 'right', edgePoints('right', attachments))
  addBoundaryEdge(builder, 'bottom', edgePoints('bottom', attachments))
  addBoundaryEdge(builder, 'left', edgePoints('left', attachments))
}

function addBoundaryEdge(builder: EmbeddingBuilder, edge: BoundaryEdge, points: Point[]) {
  const vertexIds = points.map((point) => ensureVertex(builder, point, boundaryKind(point), `boundary:${edge}:${pointKey(point)}`))
  for (let index = 1; index < vertexIds.length; index++) {
    builder.boundary[edge].push(addSegment(builder, vertexIds[index - 1], vertexIds[index], 'boundary'))
  }
}

function addBoundaryAttachments(builder: EmbeddingBuilder, attachments: BoundaryAttachment[]) {
  attachments.forEach((attachment) => {
    const nodeVertexId = builder.nodeVertexIds[attachment.nodeId]
    const boundaryVertexId = ensureVertex(builder, attachment.point, boundaryKind(attachment.point), `boundary:${attachment.edge}:${pointKey(attachment.point)}`)
    addSegment(builder, nodeVertexId, boundaryVertexId, 'boundary-attachment')
  })
}

function addStroke(builder: EmbeddingBuilder, state: GameState, stroke: GameStroke) {
  const points = expandStrokePolyline(state, stroke)
  for (let index = 1; index < points.length; index++) {
    const fromVertexId = ensureStrokeVertex(builder, points[index - 1])
    const toVertexId = ensureStrokeVertex(builder, points[index])
    addSegment(builder, fromVertexId, toVertexId, 'stroke', stroke.id)
  }
}

function ensureStrokeVertex(builder: EmbeddingBuilder, point: Point) {
  const existing = builder.pointVertexIds.get(pointKey(point))
  return existing ?? ensureVertex(builder, point, 'bend', `bend:${pointKey(point)}`)
}

function ensureVertex(builder: EmbeddingBuilder, point: Point, kind: EmbeddedVertexKind, preferredId: string, nodeId?: string) {
  const key = pointKey(point)
  const existingId = builder.pointVertexIds.get(key)
  if (existingId) {
    if (nodeId) {
      builder.vertices[existingId].kind = 'node'
      builder.vertices[existingId].nodeId = nodeId
      builder.nodeVertexIds[nodeId] = existingId
    }
    return existingId
  }
  builder.pointVertexIds.set(key, preferredId)
  builder.vertices[preferredId] = { id: preferredId, point: copyPoint(point), kind, nodeId, incidentSegmentIds: [] }
  if (nodeId) builder.nodeVertexIds[nodeId] = preferredId
  return preferredId
}

function addSegment(builder: EmbeddingBuilder, fromVertexId: string, toVertexId: string, kind: EmbeddedSegmentKind, strokeId?: string) {
  if (fromVertexId === toVertexId) return ''
  const id = `segment:${builder.segments.length + 1}`
  builder.segments.push({
    id,
    fromVertexId,
    toVertexId,
    from: copyPoint(builder.vertices[fromVertexId].point),
    to: copyPoint(builder.vertices[toVertexId].point),
    kind,
    strokeId
  })
  builder.vertices[fromVertexId].incidentSegmentIds.push(id)
  builder.vertices[toVertexId].incidentSegmentIds.push(id)
  return id
}

function collectBoundaryAttachments(state: GameState): BoundaryAttachment[] {
  return state.nodes.flatMap((node) => {
    const point = node.position
    const attachments: BoundaryAttachment[] = []
    if (point.y <= NODE_CLEARANCE) attachments.push({ edge: 'top', nodeId: node.id, point: { x: point.x, y: 0 } })
    if (BOARD_WIDTH - point.x <= NODE_CLEARANCE) attachments.push({ edge: 'right', nodeId: node.id, point: { x: BOARD_WIDTH, y: point.y } })
    if (BOARD_HEIGHT - point.y <= NODE_CLEARANCE) attachments.push({ edge: 'bottom', nodeId: node.id, point: { x: point.x, y: BOARD_HEIGHT } })
    if (point.x <= NODE_CLEARANCE) attachments.push({ edge: 'left', nodeId: node.id, point: { x: 0, y: point.y } })
    return attachments
  })
}

function edgePoints(edge: BoundaryEdge, attachments: BoundaryAttachment[]): Point[] {
  const interior = uniquePoints(attachments.filter((attachment) => attachment.edge === edge).map((attachment) => attachment.point))
  if (edge === 'top') return [{ x: 0, y: 0 }, ...interior.sort((a, b) => a.x - b.x), { x: BOARD_WIDTH, y: 0 }]
  if (edge === 'right') return [{ x: BOARD_WIDTH, y: 0 }, ...interior.sort((a, b) => a.y - b.y), { x: BOARD_WIDTH, y: BOARD_HEIGHT }]
  if (edge === 'bottom') return [{ x: BOARD_WIDTH, y: BOARD_HEIGHT }, ...interior.sort((a, b) => b.x - a.x), { x: 0, y: BOARD_HEIGHT }]
  return [{ x: 0, y: BOARD_HEIGHT }, ...interior.sort((a, b) => b.y - a.y), { x: 0, y: 0 }]
}

function uniquePoints(points: Point[]) {
  const seen = new Set<string>()
  return points.filter((point) => {
    const key = pointKey(point)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function boundaryKind(point: Point): EmbeddedVertexKind {
  const touchesLeft = pointsAlmostEqual(point, { x: 0, y: point.y }, 0)
  const touchesRight = pointsAlmostEqual(point, { x: BOARD_WIDTH, y: point.y }, 0)
  const touchesTop = pointsAlmostEqual(point, { x: point.x, y: 0 }, 0)
  const touchesBottom = pointsAlmostEqual(point, { x: point.x, y: BOARD_HEIGHT }, 0)
  return Number(touchesLeft || touchesRight) + Number(touchesTop || touchesBottom) > 1 ? 'boundary-corner' : 'boundary-point'
}

function expandStrokePolyline(state: GameState, stroke: GameStroke): Point[] {
  const from = state.nodes.find((node) => node.id === stroke.fromNodeId)
  const to = state.nodes.find((node) => node.id === stroke.toNodeId)
  const sprout = state.nodes.find((node) => node.id === stroke.sproutNodeId)
  if (!from || !to || !sprout) return stroke.polyline.map(copyPoint)
  const base = stroke.polyline.length ? stroke.polyline.map(copyPoint) : [copyPoint(from.position), copyPoint(to.position)]
  base[0] = copyPoint(from.position)
  base[base.length - 1] = copyPoint(to.position)
  return insertPointOnPolyline(base, sprout.position)
}

function insertPointOnPolyline(points: Point[], target: Point): Point[] {
  if (points.some((point) => pointsAlmostEqual(point, target))) return points
  const expanded = [copyPoint(points[0])]
  for (let index = 1; index < points.length; index++) {
    const start = points[index - 1]
    const end = points[index]
    if (pointOnSegment(target, start, end)) expanded.push(copyPoint(target))
    expanded.push(copyPoint(end))
  }
  return expanded
}

function pointOnSegment(point: Point, start: Point, end: Point) {
  if (pointToSegmentDistance(point, start, end) > 1.5) return false
  const minX = Math.min(start.x, end.x) - 1.5
  const maxX = Math.max(start.x, end.x) + 1.5
  const minY = Math.min(start.y, end.y) - 1.5
  const maxY = Math.max(start.y, end.y) + 1.5
  return point.x >= minX && point.x <= maxX && point.y >= minY && point.y <= maxY
}

function pointKey(point: Point) {
  return `${point.x.toFixed(3)},${point.y.toFixed(3)}`
}

function copyPoint(point: Point): Point {
  return { x: point.x, y: point.y }
}
