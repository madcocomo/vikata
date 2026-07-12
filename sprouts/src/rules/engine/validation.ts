import { ENDPOINT_CLEARANCE, GEOMETRY_TOLERANCE, MIN_SPROUT_ENDPOINT_DISTANCE } from '../constants'
import { polylineTouchesAnyNode } from '../geometry/collision'
import { hasSelfIntersection, findPolylineIntersection } from '../geometry/intersections'
import { distance, isPointInBounds, pointToSegmentDistance } from '../geometry/math'
import { locatePointOnPolyline, polylineLength } from '../geometry/polyline'
import type { GameState, MoveDraft, Point, ValidationResult } from '../models'
import { canUseEndpoints } from './degree'

export function validateMoveDraft(state: GameState, draft: MoveDraft): ValidationResult {
  const endpoints = getEndpoints(state, draft)
  if (!endpoints) return fail('INVALID_ENDPOINT', '请选择可用芽点')
  if (!canUseEndpoints(endpoints.from, endpoints.to)) return fail('DEGREE_LIMIT', '芽点连接次数不足')
  if (!hasUsablePolyline(draft, endpoints)) return fail('INVALID_ENDPOINT', '线条端点需要吸附到芽点')
  if (!draft.polyline.every(isPointInBounds)) return fail('OUT_OF_BOUNDS', '线条超出棋盘')
  if (!isValidSprout(draft)) return fail('INVALID_SPROUT_POSITION', '新芽点必须在线中间')
  if (polylineTouchesAnyNode(draft.polyline, state.nodes, [draft.fromNodeId, draft.toNodeId])) return fail('TOUCHES_NODE', '线不能穿过其他芽点')
  if (hasImmediateBacktracking(draft.polyline)) return fail('LINE_INTERSECTION', '线不能自相交')
  if (intersectsExistingStroke(state, draft)) return fail('LINE_INTERSECTION', '线不能与已有线相交')
  if (hasSelfIntersection(draft.polyline, endpoints.from.position)) return fail('LINE_INTERSECTION', '线不能自相交')
  return { ok: true }
}

function getEndpoints(state: GameState, draft: MoveDraft) {
  const from = state.nodes.find((node) => node.id === draft.fromNodeId)
  const to = state.nodes.find((node) => node.id === draft.toNodeId)
  return from && to ? { from, to } : null
}

function hasUsablePolyline(draft: MoveDraft, endpoints: NonNullable<ReturnType<typeof getEndpoints>>): boolean {
  if (draft.polyline.length < 2) return false
  const first = draft.polyline[0]
  const last = draft.polyline[draft.polyline.length - 1]
  return distance(first, endpoints.from.position) <= GEOMETRY_TOLERANCE + 2 && distance(last, endpoints.to.position) <= GEOMETRY_TOLERANCE + 2
}

function isValidSprout(draft: MoveDraft): boolean {
  const length = polylineLength(draft.polyline)
  const location = locatePointOnPolyline(draft.polyline, draft.sproutPoint, GEOMETRY_TOLERANCE + 2)
  if (!location.ok || length < MIN_SPROUT_ENDPOINT_DISTANCE * 2) return false
  return location.lengthAtPoint >= MIN_SPROUT_ENDPOINT_DISTANCE && length - location.lengthAtPoint >= MIN_SPROUT_ENDPOINT_DISTANCE
}

function hasImmediateBacktracking(polyline: Point[]): boolean {
  for (let index = 1; index < polyline.length - 1; index++) {
    const previous = polyline[index - 1]
    const current = polyline[index]
    const next = polyline[index + 1]
    const dot = (current.x - previous.x) * (next.x - current.x) + (current.y - previous.y) * (next.y - current.y)
    if (dot < 0 && pointToSegmentDistance(next, previous, current) <= GEOMETRY_TOLERANCE) return true
  }
  return false
}

function intersectsExistingStroke(state: GameState, draft: MoveDraft): boolean {
  const endpointIds = new Set([draft.fromNodeId, draft.toNodeId])
  const contactPositions = state.nodes.filter((node) => endpointIds.has(node.id)).map((node) => node.position)
  return state.strokes.some((stroke) => {
    const sharesEndpoint = endpointIds.has(stroke.fromNodeId) || endpointIds.has(stroke.toNodeId)
    return findPolylineIntersection(draft.polyline, stroke.polyline, {
      allowedContactPoints: contactPositions,
      endpointSafeRadius: sharesEndpoint ? ENDPOINT_CLEARANCE : undefined
    }) !== null
  })
}

function fail(reason: ValidationResult['reason'], message: string): ValidationResult {
  return { ok: false, reason, message }
}
