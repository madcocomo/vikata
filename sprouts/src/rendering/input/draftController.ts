import { distance, polylineLength, remainingDegree, type GameNode, type MoveDraft, type Point } from '@/rules'
import { SCREEN_DRAFT_SAMPLE_DISTANCE, SCREEN_HIT_RADIUS } from '../constants'

interface DraftNode extends Pick<GameNode, 'id' | 'position' | 'degree'> {
  position: Point
}

export function pickDraftNode<T extends DraftNode>(nodes: T[], point: Point, hitRadius = SCREEN_HIT_RADIUS): T | null {
  return nodes.find((node) => remainingDegree(node) > 0 && distance(node.position, point) <= hitRadius) ?? null
}

export function appendDraftPoint(sampled: Point[], point: Point, minimumDistance = SCREEN_DRAFT_SAMPLE_DISTANCE): Point[] {
  const last = sampled[sampled.length - 1]
  if (last && distance(last, point) < minimumDistance) return sampled
  return [...sampled, { ...point }]
}

export function createDraftForNodes(fromNode: DraftNode, toNode: DraftNode, sampled: Point[]): MoveDraft {
  const polyline = normalizeDraftPoints(fromNode, toNode, sampled)
  return { fromNodeId: fromNode.id, toNodeId: toNode.id, polyline, sprout: midpointLocation(polyline) }
}

function normalizeDraftPoints(fromNode: DraftNode, toNode: DraftNode, sampled: Point[]): Point[] {
  const points = sampled.length > 0 ? sampled.map((point) => ({ ...point })) : [{ ...fromNode.position }, { ...toNode.position }]
  points[0] = { ...fromNode.position }
  if (points.length === 1) points.push({ ...toNode.position })
  else points[points.length - 1] = { ...toNode.position }
  return points
}

function midpointLocation(polyline: Point[]) {
  const target = polylineLength(polyline) / 2
  let travelled = 0
  for (let segmentIndex = 0; segmentIndex < polyline.length - 1; segmentIndex++) {
    const segmentLength = distance(polyline[segmentIndex], polyline[segmentIndex + 1])
    if (travelled + segmentLength >= target) return { segmentIndex, t: (target - travelled) / segmentLength }
    travelled += segmentLength
  }
  return { segmentIndex: 0, t: 0.5 }
}
