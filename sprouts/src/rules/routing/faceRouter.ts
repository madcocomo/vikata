import { canonicalizePolyline, polylineLength } from '../geometry/polyline'
import { pointsEqual } from '../geometry/predicates'
import type { ConnectablePair, GameState, MoveDraft, Point } from '../models'
import { analyzeVectorState } from '../topology/cache'
import { locateFaceAtPoint } from '../topology/faces'
import { validateMoveDraft } from '../engine/validation'
import { edgeAngle, localRadius, positiveAngle, sampleFaceSectors } from './sectorSamples'
import type { FaceRouteResult } from './types'
import { findVisibilityPath, type VisibilityVertex } from './visibilityGraph'

const ROUTE_SCALES = [0.2, 0.08, 0.03, 0.01, 0.003]

export function routeConnectablePair(state: GameState, pair: ConnectablePair): FaceRouteResult {
  const diagnostics: string[] = []
  const from = state.nodes.find((node) => node.id === pair.fromNodeId)
  const to = state.nodes.find((node) => node.id === pair.toNodeId)
  if (!from || !to) return { ok: false, diagnostics: ['missing endpoint'] }
  const analysis = analyzeVectorState(state)
  if (from.id === to.id) return routeSelfLoop(state, pair, analysis, from.position, diagnostics)

  for (const scale of ROUTE_SCALES) {
    const samples = sampleFaceSectors(analysis, pair.faceId, scale)
      .filter((sample) => locateFaceAtPoint(analysis, sample.point) === pair.faceId)
    const vertices: VisibilityVertex[] = [
      { id: 'route:start', point: from.position },
      { id: 'route:end', point: to.position },
      ...samples.map((sample) => ({ id: sample.id, point: sample.point }))
    ]
    const path = findVisibilityPath(state, analysis, pair.faceId, vertices, 'route:start', 'route:end', [from.id, to.id])
    if (!path) {
      diagnostics.push(`scale ${scale}: no visibility path`)
      continue
    }
    const draft = toDraft(pair, path)
    if (validateMoveDraft(state, draft).ok) return { ok: true, draft, diagnostics }
    diagnostics.push(`scale ${scale}: route failed validation`)
  }
  return { ok: false, diagnostics }
}

function routeSelfLoop(
  state: GameState,
  pair: ConnectablePair,
  analysis: ReturnType<typeof analyzeVectorState>,
  origin: Point,
  diagnostics: string[]
): FaceRouteResult {
  const vertex = analysis.graph.vertices[analysis.graph.nodeVertexIds[pair.fromNodeId]]
  const sectors = selfLoopSectors(analysis, vertex.id, pair.faceId)
  const radiusBase = localRadius(analysis, vertex.id)
  for (const scale of ROUTE_SCALES) {
    const radius = radiusBase * scale
    for (const sector of sectors) {
      const halfWidth = Math.min(sector.width / 4, Math.PI / 5)
      const p1 = offset(origin, sector.center - halfWidth, radius)
      const middle = offset(origin, sector.center, radius * 1.25)
      const p2 = offset(origin, sector.center + halfWidth, radius)
      if (![p1, middle, p2].every((point) => locateFaceAtPoint(analysis, point) === pair.faceId)) continue
      const draft = toDraft(pair, [origin, p1, middle, p2, origin])
      if (validateMoveDraft(state, draft).ok) return { ok: true, draft, diagnostics }
    }
    diagnostics.push(`scale ${scale}: no validating self-loop`)
  }
  return { ok: false, diagnostics }
}

function selfLoopSectors(analysis: ReturnType<typeof analyzeVectorState>, vertexId: string, faceId: string) {
  const outgoing = analysis.graph.vertices[vertexId].outgoingHalfEdgeIds
  if (outgoing.length === 0) return Array.from({ length: 16 }, (_, index) => ({ center: index * Math.PI / 8, width: Math.PI / 4 }))
  return outgoing.flatMap((halfEdgeId, index) => {
    const halfEdge = analysis.halfEdges[halfEdgeId]
    if (halfEdge.faceId !== faceId) return []
    const start = edgeAngle(analysis, halfEdge)
    const next = analysis.halfEdges[outgoing[(index + 1) % outgoing.length]]
    const width = positiveAngle(edgeAngle(analysis, next) - start)
    if (width > Math.PI * 1.9) return Array.from({ length: 16 }, (_, part) => ({ center: start + part * Math.PI / 8, width: Math.PI / 4 }))
    return [{ center: start + width / 2, width }]
  })
}

function toDraft(pair: ConnectablePair, sourcePath: Point[]): MoveDraft {
  const polyline = canonicalizePolyline(sourcePath)
  return { fromNodeId: pair.fromNodeId, toNodeId: pair.toNodeId, polyline, sprout: midpointLocation(polyline) }
}

function midpointLocation(polyline: Point[]) {
  const target = polylineLength(polyline) / 2
  let travelled = 0
  for (let segmentIndex = 0; segmentIndex < polyline.length - 1; segmentIndex++) {
    const length = Math.hypot(polyline[segmentIndex + 1].x - polyline[segmentIndex].x, polyline[segmentIndex + 1].y - polyline[segmentIndex].y)
    if (travelled + length >= target) return { segmentIndex, t: (target - travelled) / length }
    travelled += length
  }
  return { segmentIndex: polyline.length - 2, t: 0.5 }
}

function offset(origin: Point, angle: number, radius: number): Point {
  return { x: origin.x + Math.cos(angle) * radius, y: origin.y + Math.sin(angle) * radius }
}
