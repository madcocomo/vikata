import { HIT_RADIUS, SIMPLIFY_TOLERANCE, distance, pointAtPolylineRatio, remainingDegree, simplifyPolyline, type GameNode, type MoveDraft, type Point } from '@/rules'

interface DraftNode extends Pick<GameNode, 'id' | 'position' | 'degree'> {
  position: Point
}

export function pickDraftNode<T extends DraftNode>(nodes: T[], point: Point, hitRadius = HIT_RADIUS): T | null {
  return nodes.find((node) => remainingDegree(node) > 0 && distance(node.position, point) <= hitRadius) ?? null
}

export function appendDraftPoint(sampled: Point[], point: Point, minimumDistance = 4): Point[] {
  const last = sampled[sampled.length - 1]
  if (last && distance(last, point) < minimumDistance) return sampled
  return [...sampled, { ...point }]
}

export function createDraftForNodes(fromNode: DraftNode, toNode: DraftNode, sampled: Point[], simplifyTolerance = SIMPLIFY_TOLERANCE): MoveDraft {
  const polyline = simplifyPolyline(normalizeDraftPoints(fromNode, toNode, sampled), simplifyTolerance)
  return {
    fromNodeId: fromNode.id,
    toNodeId: toNode.id,
    polyline,
    sproutPoint: pointAtPolylineRatio(polyline, 0.5)
  }
}

function normalizeDraftPoints(fromNode: DraftNode, toNode: DraftNode, sampled: Point[]): Point[] {
  const points = sampled.length > 0 ? sampled.map((point) => ({ ...point })) : [{ ...fromNode.position }, { ...toNode.position }]
  points[0] = { ...fromNode.position }
  if (points.length === 1) points.push({ ...toNode.position })
  else points[points.length - 1] = { ...toNode.position }
  return points
}
