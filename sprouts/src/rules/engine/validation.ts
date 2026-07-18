import { GAME_STATE_SCHEMA_VERSION, MAX_PATH_POINTS } from '../constants'
import { classifySegmentRelation } from '../geometry/segmentRelations'
import { hasSelfIntersection } from '../geometry/intersections'
import { isSafePoint } from '../geometry/math'
import { pointOnSegment, pointsEqual } from '../geometry/predicates'
import { pointAtPathLocation } from '../geometry/polyline'
import type { GameNode, GameState, MoveDraft, Point, ValidationResult, VectorEdge } from '../models'
import { canUseEndpoints } from './degree'

export function validateMoveDraft(state: GameState, draft: MoveDraft): ValidationResult {
  if ((state as { schemaVersion?: number }).schemaVersion !== GAME_STATE_SCHEMA_VERSION) {
    return fail('UNSUPPORTED_STATE_VERSION', '棋局版本不受支持，请重新开局')
  }
  if (!stateGeometryIsSafe(state) || !draftGeometryIsSafe(draft)) return fail('INVALID_COORDINATE', '坐标无效')
  const endpoints = getEndpoints(state, draft)
  if (!endpoints || !pathMatchesEndpoints(draft, endpoints)) return fail('INVALID_ENDPOINT', '线条端点需要吸附到芽点')
  if (!canUseEndpoints(endpoints.from, endpoints.to)) return fail('DEGREE_LIMIT', '芽点连接次数不足')
  if (hasZeroLengthSegment(draft.polyline)) return fail('NO_PATH', '线段长度必须大于零')
  if (hasInvalidSegments(draft.polyline)) return fail('LINE_INTERSECTION', '线不能重叠或自相交')
  const sproutPoint = getStrictInteriorSprout(draft)
  if (!sproutPoint) return fail('INVALID_SPROUT_POSITION', '新芽点必须在线中间')
  if (touchesDisallowedNode(state, draft)) return fail('TOUCHES_NODE', '线不能穿过其他芽点')
  if (intersectsExistingEdge(state, draft)) return fail('LINE_INTERSECTION', '线不能与已有线相交')
  if (hasSelfIntersection(draft.polyline, draft.fromNodeId === draft.toNodeId ? endpoints.from.position : undefined)) {
    return fail('LINE_INTERSECTION', '线不能自相交')
  }
  return { ok: true }
}

function getEndpoints(state: GameState, draft: MoveDraft) {
  const from = state.nodes.find((node) => node.id === draft.fromNodeId)
  const to = state.nodes.find((node) => node.id === draft.toNodeId)
  return from && to ? { from, to } : null
}

function pathMatchesEndpoints(draft: MoveDraft, endpoints: { from: GameNode, to: GameNode }) {
  return pointsEqual(draft.polyline[0], endpoints.from.position)
    && pointsEqual(draft.polyline[draft.polyline.length - 1], endpoints.to.position)
}

function draftGeometryIsSafe(draft: MoveDraft) {
  return Boolean(draft && Array.isArray(draft.polyline) && draft.polyline.length >= 2
    && draft.polyline.length <= MAX_PATH_POINTS && draft.polyline.every(isSafePoint)
    && draft.sprout && Number.isInteger(draft.sprout.segmentIndex) && Number.isFinite(draft.sprout.t))
}

function stateGeometryIsSafe(state: GameState) {
  return Array.isArray(state.nodes) && Array.isArray(state.edges)
    && state.nodes.every((node) => isSafePoint(node.position))
    && state.edges.every((edge) => edge.polyline.length >= 2 && edge.polyline.every(isSafePoint))
}

function getStrictInteriorSprout(draft: MoveDraft): Point | null {
  try {
    const point = pointAtPathLocation(draft.polyline, draft.sprout)
    const atStart = draft.sprout.segmentIndex === 0 && draft.sprout.t === 0
    const atEnd = draft.sprout.segmentIndex === draft.polyline.length - 2 && draft.sprout.t === 1
    return atStart || atEnd ? null : point
  } catch {
    return null
  }
}

function hasZeroLengthSegment(polyline: Point[]) {
  return polyline.slice(1).some((point, index) => pointsEqual(polyline[index], point))
}

function hasInvalidSegments(polyline: Point[]) {
  for (let index = 2; index < polyline.length; index++) {
    if (classifySegmentRelation(polyline[index - 2], polyline[index - 1], polyline[index - 1], polyline[index]) === 'collinear-overlap') return true
  }
  return false
}

function touchesDisallowedNode(state: GameState, draft: MoveDraft) {
  return state.nodes.some((node) => draft.polyline.slice(1).some((end, index) => {
    if (!pointOnSegment(node.position, draft.polyline[index], end)) return false
    const atAllowedStart = node.id === draft.fromNodeId && index === 0 && pointsEqual(node.position, draft.polyline[0])
    const atAllowedEnd = node.id === draft.toNodeId && index === draft.polyline.length - 2 && pointsEqual(node.position, end)
    return !atAllowedStart && !atAllowedEnd
  }))
}

function intersectsExistingEdge(state: GameState, draft: MoveDraft) {
  return state.edges.some((edge) => draft.polyline.slice(1).some((draftEnd, draftIndex) => edge.polyline.slice(1).some((edgeEnd, edgeIndex) => {
    const draftStart = draft.polyline[draftIndex]
    const edgeStart = edge.polyline[edgeIndex]
    const relation = classifySegmentRelation(draftStart, draftEnd, edgeStart, edgeEnd)
    if (relation === 'disjoint') return false
    return relation !== 'endpoint-touch' || !isAllowedEndpointContact(state, draft, edge, draftIndex, edgeIndex)
  })))
}

function isAllowedEndpointContact(state: GameState, draft: MoveDraft, edge: VectorEdge, draftIndex: number, edgeIndex: number) {
  const contacts = [draft.polyline[draftIndex], draft.polyline[draftIndex + 1]].filter((point) =>
    [edge.polyline[edgeIndex], edge.polyline[edgeIndex + 1]].some((candidate) => pointsEqual(point, candidate)))
  return contacts.some((contact) => state.nodes.some((node) => {
    if (!pointsEqual(node.position, contact)) return false
    // 按位置判断：接触点必须是线/边的端点位置。折线可能因拆分产生重复顶点，
    // 同一节点位置会出现在多个段索引上，不能依赖段索引判断。
    const draftAtNode = (node.id === draft.fromNodeId && pointsEqual(contact, draft.polyline[0]))
      || (node.id === draft.toNodeId && pointsEqual(contact, draft.polyline[draft.polyline.length - 1]))
    const edgeAtNode = (node.id === edge.fromNodeId && pointsEqual(contact, edge.polyline[0]))
      || (node.id === edge.toNodeId && pointsEqual(contact, edge.polyline[edge.polyline.length - 1]))
    return draftAtNode && edgeAtNode
  }))
}

function fail(reason: ValidationResult['reason'], message: string): ValidationResult {
  return { ok: false, reason, message }
}
