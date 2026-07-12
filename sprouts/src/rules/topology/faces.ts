import { BOARD_HEIGHT, BOARD_WIDTH } from '../constants'
import type { Point } from '../models'
import type { EmbeddedGraph, EmbeddedSegment, RegionPartition, SegmentRegionIds } from './types'

interface HalfEdgeRef {
  segmentId: string
  angle: number
}

interface VertexSectorInfo {
  sectorIds: string[]
  sides: Record<string, { left?: string, right?: string }>
  samples: Record<string, Point>
}

export function deriveRegionPartition(graph: EmbeddedGraph): RegionPartition {
  const halfEdges = buildHalfEdges(graph)
  const vertexInfo = buildVertexSectorInfo(graph, halfEdges)
  const adjacency = buildSectorAdjacency(vertexInfo, graph)
  const fragmentIds = assignRegionIds(adjacency)
  const fragmentSideIds = buildSegmentRegionIds(graph, vertexInfo, fragmentIds)
  const sectorRegionIds = drawableComponentCount(graph) > 1
    ? mergeDisconnectedFragments(graph, vertexInfo, fragmentIds, fragmentSideIds)
    : fragmentIds
  return {
    regionIds: unique(Object.values(sectorRegionIds)),
    segmentRegionIds: buildSegmentRegionIds(graph, vertexInfo, sectorRegionIds),
    vertexRegionIds: buildVertexRegionIds(vertexInfo, sectorRegionIds)
  }
}

function buildHalfEdges(graph: EmbeddedGraph) {
  const byVertex: Record<string, HalfEdgeRef[]> = {}
  Object.keys(graph.vertices).forEach((vertexId) => { byVertex[vertexId] = [] })
  graph.segments.forEach((segment) => {
    byVertex[segment.fromVertexId].push({ segmentId: segment.id, angle: edgeAngle(segment.from, segment.to) })
    byVertex[segment.toVertexId].push({ segmentId: segment.id, angle: edgeAngle(segment.to, segment.from) })
  })
  Object.values(byVertex).forEach((halfEdges) => halfEdges.sort((left, right) => left.angle - right.angle))
  return byVertex
}

function buildVertexSectorInfo(graph: EmbeddedGraph, halfEdges: Record<string, HalfEdgeRef[]>) {
  return Object.fromEntries(Object.entries(halfEdges).map(([vertexId, refs]) => [vertexId, createVertexSectorInfo(graph.vertices[vertexId].point, vertexId, refs)]))
}

function createVertexSectorInfo(point: Point, vertexId: string, halfEdges: HalfEdgeRef[]): VertexSectorInfo {
  if (!halfEdges.length) return { sectorIds: [], sides: {}, samples: {} }
  const sectors = halfEdges.map((_, index) => maybeCreateSector(point, vertexId, halfEdges, index))
  const resolved = sectors.filter((sector): sector is { id: string, sample: Point } => Boolean(sector))
  const sides = Object.fromEntries(halfEdges.map((halfEdge, index) => [halfEdge.segmentId, halfEdges.length === 1
    ? { left: sectors[0]?.id, right: sectors[0]?.id }
    : { left: sectors[index]?.id, right: sectors[(index + halfEdges.length - 1) % halfEdges.length]?.id }
  ]))
  const samples = Object.fromEntries(resolved.map((sector) => [sector.id, sector.sample]))
  return { sectorIds: resolved.map((sector) => sector.id), sides, samples }
}

function maybeCreateSector(point: Point, vertexId: string, halfEdges: HalfEdgeRef[], index: number) {
  const start = halfEdges[index].angle
  const end = nextAngle(start, halfEdges[(index + 1) % halfEdges.length]?.angle ?? start + Math.PI * 2)
  const sample = samplePoint(point, start + (end - start) / 2)
  return isInsideBoard(sample) ? { id: `sector:${vertexId}:${index}`, sample } : undefined
}

function buildSectorAdjacency(vertexInfo: Record<string, VertexSectorInfo>, graph: EmbeddedGraph) {
  const adjacency = new Map<string, Set<string>>()
  Object.values(vertexInfo).flatMap((info) => info.sectorIds).forEach((sectorId) => adjacency.set(sectorId, new Set()))
  graph.segments.forEach((segment) => {
    const from = vertexInfo[segment.fromVertexId].sides[segment.id]
    const to = vertexInfo[segment.toVertexId].sides[segment.id]
    connect(adjacency, from?.left, to?.right)
    connect(adjacency, from?.right, to?.left)
  })
  return adjacency
}

function drawableComponentCount(graph: EmbeddedGraph) {
  const adjacency = new Map<string, Set<string>>()
  graph.segments.filter((segment) => segment.kind !== 'boundary').forEach((segment) => {
    connectVertices(adjacency, segment.fromVertexId, segment.toVertexId)
  })
  let count = 0
  const visited = new Set<string>()
  for (const vertexId of adjacency.keys()) {
    if (visited.has(vertexId)) continue
    count += 1
    visitVertices(vertexId, adjacency, visited)
  }
  return count
}

function connectVertices(adjacency: Map<string, Set<string>>, left: string, right: string) {
  if (!adjacency.has(left)) adjacency.set(left, new Set())
  if (!adjacency.has(right)) adjacency.set(right, new Set())
  adjacency.get(left)!.add(right)
  adjacency.get(right)!.add(left)
}

function visitVertices(start: string, adjacency: Map<string, Set<string>>, visited: Set<string>) {
  const stack = [start]
  while (stack.length) {
    const current = stack.pop()!
    if (visited.has(current)) continue
    visited.add(current)
    adjacency.get(current)?.forEach((next) => { if (!visited.has(next)) stack.push(next) })
  }
}

function connect(adjacency: Map<string, Set<string>>, left?: string, right?: string) {
  if (!left || !right) return
  adjacency.get(left)?.add(right)
  adjacency.get(right)?.add(left)
}

function assignRegionIds(adjacency: Map<string, Set<string>>) {
  const sectorRegionIds: Record<string, string> = {}
  let index = 0
  for (const sectorId of adjacency.keys()) {
    if (sectorRegionIds[sectorId]) continue
    index += 1
    const regionId = `fragment:${index}`
    const queue = [sectorId]
    while (queue.length) {
      const current = queue.pop()!
      if (sectorRegionIds[current]) continue
      sectorRegionIds[current] = regionId
      adjacency.get(current)?.forEach((next) => { if (!sectorRegionIds[next]) queue.push(next) })
    }
  }
  return sectorRegionIds
}

function mergeDisconnectedFragments(
  graph: EmbeddedGraph,
  vertexInfo: Record<string, VertexSectorInfo>,
  fragmentIds: Record<string, string>,
  fragmentSideIds: Record<string, SegmentRegionIds>
) {
  const parent = new Map(unique(Object.values(fragmentIds)).map((fragmentId) => [fragmentId, fragmentId]))
  const samples = fragmentSamples(vertexInfo, fragmentIds)
  for (const [fragmentId, sample] of Object.entries(samples)) {
    const located = locateRegionAtPoint(sample, graph, fragmentSideIds)
    if (located) union(parent, fragmentId, located)
  }
  return collapseRegionIds(fragmentIds, parent)
}

function fragmentSamples(vertexInfo: Record<string, VertexSectorInfo>, fragmentIds: Record<string, string>) {
  const samples: Record<string, Point> = {}
  Object.values(vertexInfo).forEach((info) => {
    Object.entries(info.samples).forEach(([sectorId, sample]) => {
      const fragmentId = fragmentIds[sectorId]
      if (!samples[fragmentId]) samples[fragmentId] = sample
    })
  })
  return samples
}

function locateRegionAtPoint(point: Point, graph: EmbeddedGraph, segmentRegionIds: Record<string, SegmentRegionIds>) {
  const probe = chooseProbePoint(point, graph.segments)
  const boundary = boundarySegmentAtY(graph, probe.y)
  if (!boundary) return undefined
  let current = regionAtPoint(boundary, segmentRegionIds, { x: 1, y: probe.y })
  const crossings = rayCrossings(probe, graph.segments.filter((segment) => segment.kind !== 'boundary'))
  for (const crossing of crossings) current = transitionRegion(current, crossing.segment, segmentRegionIds, crossing.x, probe.y)
  return current
}

function chooseProbePoint(point: Point, segments: EmbeddedSegment[]) {
  const offsets = [0, 0.001, -0.001, 0.01, -0.01, 0.1, -0.1]
  const y = offsets.map((offset) => point.y + offset).find((candidate) => isGenericRayY(candidate, segments)) ?? point.y
  return { x: point.x, y }
}

function isGenericRayY(y: number, segments: EmbeddedSegment[]) {
  return y > 0.001 && y < BOARD_HEIGHT - 0.001 && !segments.some((segment) => touchesRayY(segment, y))
}

function touchesRayY(segment: EmbeddedSegment, y: number) {
  return almostEqual(segment.from.y, y) || almostEqual(segment.to.y, y) || (almostEqual(segment.from.y, segment.to.y) && almostEqual(segment.from.y, y))
}

function boundarySegmentAtY(graph: EmbeddedGraph, y: number) {
  for (const segmentId of graph.boundary.left) {
    const segment = graph.segments.find((candidate) => candidate.id === segmentId)
    if (segment && between(y, segment.from.y, segment.to.y)) return segment
  }
  return undefined
}

function rayCrossings(point: Point, segments: EmbeddedSegment[]) {
  return segments
    .map((segment) => crossingX(segment, point.y, point.x))
    .filter((value): value is { segment: EmbeddedSegment, x: number } => value !== null)
    .sort((left, right) => left.x - right.x)
}

function crossingX(segment: EmbeddedSegment, y: number, maxX: number) {
  if (almostEqual(segment.from.y, segment.to.y)) return null
  const minY = Math.min(segment.from.y, segment.to.y)
  const maxY = Math.max(segment.from.y, segment.to.y)
  if (!(y > minY && y < maxY)) return null
  const x = segment.from.x + ((y - segment.from.y) * (segment.to.x - segment.from.x)) / (segment.to.y - segment.from.y)
  return x > 0.001 && x < maxX - 0.001 ? { segment, x } : null
}

function transitionRegion(
  current: string | undefined,
  segment: EmbeddedSegment,
  segmentRegionIds: Record<string, SegmentRegionIds>,
  x: number,
  y: number
) {
  const before = regionAtPoint(segment, segmentRegionIds, { x: x - 0.0005, y })
  const after = regionAtPoint(segment, segmentRegionIds, { x: x + 0.0005, y })
  if (current === before) return after
  if (current === after) return before
  if (before === after) return current ?? before
  return after ?? before ?? current
}

function regionAtPoint(segment: EmbeddedSegment, segmentRegionIds: Record<string, SegmentRegionIds>, point: Point) {
  const side = sideOfSegment(segment, point)
  return segmentRegionIds[segment.id]?.[side]
}

function buildSegmentRegionIds(graph: EmbeddedGraph, vertexInfo: Record<string, VertexSectorInfo>, sectorRegionIds: Record<string, string>) {
  return Object.fromEntries(graph.segments.map((segment) => {
    const from = vertexInfo[segment.fromVertexId].sides[segment.id]
    const to = vertexInfo[segment.toVertexId].sides[segment.id]
    return [segment.id, {
      left: pickRegionId(from?.left, to?.right, sectorRegionIds),
      right: pickRegionId(from?.right, to?.left, sectorRegionIds)
    } satisfies SegmentRegionIds]
  }))
}

function buildVertexRegionIds(vertexInfo: Record<string, VertexSectorInfo>, sectorRegionIds: Record<string, string>) {
  return Object.fromEntries(Object.entries(vertexInfo).map(([vertexId, info]) => [vertexId, unique(info.sectorIds.map((sectorId) => sectorRegionIds[sectorId]))]))
}

function pickRegionId(first: string | undefined, second: string | undefined, sectorRegionIds: Record<string, string>) {
  if (first) return sectorRegionIds[first]
  if (second) return sectorRegionIds[second]
  return undefined
}

function collapseRegionIds(fragmentIds: Record<string, string>, parent: Map<string, string>) {
  const rootIds = unique(Object.values(fragmentIds).map((fragmentId) => find(parent, fragmentId)))
  const canonical = new Map(rootIds.map((rootId, index) => [rootId, `region:${index + 1}`]))
  return Object.fromEntries(Object.entries(fragmentIds).map(([sectorId, fragmentId]) => [sectorId, canonical.get(find(parent, fragmentId))!]))
}

function union(parent: Map<string, string>, left: string, right: string) {
  const leftRoot = find(parent, left)
  const rightRoot = find(parent, right)
  if (leftRoot !== rightRoot) parent.set(rightRoot, leftRoot)
}

function find(parent: Map<string, string>, value: string): string {
  const next = parent.get(value) ?? value
  if (next === value) return value
  const root = find(parent, next)
  parent.set(value, root)
  return root
}

function samplePoint(point: Point, angle: number) {
  return { x: point.x + Math.cos(angle), y: point.y - Math.sin(angle) }
}

function edgeAngle(from: Point, to: Point) {
  const angle = Math.atan2(-(to.y - from.y), to.x - from.x)
  return angle >= 0 ? angle : angle + Math.PI * 2
}

function nextAngle(start: number, end: number) {
  return end > start ? end : end + Math.PI * 2
}

function sideOfSegment(segment: EmbeddedSegment, point: Point): 'left' | 'right' {
  const cross = (segment.to.x - segment.from.x) * (point.y - segment.from.y) - (segment.to.y - segment.from.y) * (point.x - segment.from.x)
  return cross < 0 ? 'left' : 'right'
}

function isInsideBoard(point: Point) {
  return point.x > 0.001 && point.x < BOARD_WIDTH - 0.001 && point.y > 0.001 && point.y < BOARD_HEIGHT - 0.001
}

function between(value: number, a: number, b: number) {
  const min = Math.min(a, b)
  const max = Math.max(a, b)
  return value > min && value < max
}

function almostEqual(left: number, right: number) {
  return Math.abs(left - right) <= 0.0001
}

function unique(values: (string | undefined)[]) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))]
}
