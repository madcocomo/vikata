import { BOARD_HEIGHT } from '../constants'
import type { GameNode, GameState, Point } from '../models'
import { canUseEndpoints, remainingDegree } from '../engine/degree'
import { buildEmbeddedGraph } from './embedding'
import { deriveRegionPartition } from './faces'
import type { EmbeddedGraph, EmbeddedSegment, RegionPartition, TopologyAnalysis } from './types'

interface EndpointPair {
  from: GameNode
  to: GameNode
}

export function deriveTopologyAnalysis(state: GameState): TopologyAnalysis {
  const graph = buildEmbeddedGraph(state)
  const partition = deriveRegionPartition(graph)
  return { nodeRegionIds: buildNodeRegionIds(state, graph, partition) }
}

export function enumerateConnectablePairs(state: GameState): EndpointPair[] {
  const analysis = deriveTopologyAnalysis(state)
  const live = state.nodes.filter((node) => remainingDegree(node) > 0)
  const pairs: EndpointPair[] = []
  for (let index = 0; index < live.length; index++) {
    const from = live[index]
    if (remainingDegree(from) >= 2 && (analysis.nodeRegionIds[from.id]?.length ?? 0) > 0) pairs.push({ from, to: from })
    for (let next = index + 1; next < live.length; next++) {
      const to = live[next]
      if (canUseEndpoints(from, to) && shareRegion(analysis.nodeRegionIds[from.id], analysis.nodeRegionIds[to.id])) pairs.push({ from, to })
    }
  }
  return pairs
}

function shareRegion(left: string[] = [], right: string[] = []) {
  const seen = new Set(left)
  return right.some((regionId) => seen.has(regionId))
}

function buildNodeRegionIds(state: GameState, graph: EmbeddedGraph, partition: RegionPartition) {
  return Object.fromEntries(state.nodes.map((node) => [node.id, nodeRegionIds(node, graph, partition)]))
}

function nodeRegionIds(node: GameNode, graph: EmbeddedGraph, partition: RegionPartition) {
  const vertexId = graph.nodeVertexIds[node.id]
  if (vertexId && graph.vertices[vertexId].incidentSegmentIds.length > 0) return partition.vertexRegionIds[vertexId] ?? []
  const regionId = locatePointRegion(node.position, graph, partition)
  return regionId ? [regionId] : []
}

function locatePointRegion(point: Point, graph: EmbeddedGraph, partition: RegionPartition) {
  const probe = chooseProbePoint(point, graph)
  const leftBoundary = boundarySegmentAtY(graph, probe.y)
  if (!leftBoundary) return undefined
  let currentRegion = regionAtPoint(leftBoundary, partition, { x: 1, y: probe.y })
  const crossings = rayCrossings(probe, graph.segments.filter((segment) => segment.kind !== 'boundary'))
  for (const crossing of crossings) currentRegion = transitionRegion(currentRegion, crossing.segment, partition, crossing.x, probe.y)
  return currentRegion
}

function chooseProbePoint(point: Point, graph: EmbeddedGraph) {
  const offsets = [0, 0.001, -0.001, 0.01, -0.01, 0.1, -0.1]
  const y = offsets.map((offset) => point.y + offset).find((candidate) => isGenericRayY(candidate, graph.segments)) ?? point.y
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

function transitionRegion(currentRegion: string | undefined, segment: EmbeddedSegment, partition: RegionPartition, x: number, y: number) {
  const before = regionAtPoint(segment, partition, { x: x - 0.0005, y })
  const after = regionAtPoint(segment, partition, { x: x + 0.0005, y })
  if (currentRegion === before) return after
  if (currentRegion === after) return before
  if (before === after) return currentRegion ?? before
  return after ?? before ?? currentRegion
}

function regionAtPoint(segment: EmbeddedSegment, partition: RegionPartition, point: Point) {
  const side = sideOfSegment(segment, point)
  return partition.segmentRegionIds[segment.id]?.[side]
}

function sideOfSegment(segment: EmbeddedSegment, point: Point): 'left' | 'right' {
  const cross = (segment.to.x - segment.from.x) * (point.y - segment.from.y) - (segment.to.y - segment.from.y) * (point.x - segment.from.x)
  return cross < 0 ? 'left' : 'right'
}

function between(value: number, a: number, b: number) {
  const min = Math.min(a, b)
  const max = Math.max(a, b)
  return value > min && value < max
}

function almostEqual(left: number, right: number) {
  return Math.abs(left - right) <= 0.0001
}
