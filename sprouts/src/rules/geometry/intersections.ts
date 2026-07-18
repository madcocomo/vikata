import type { Point } from '../models'
import { classifySegmentRelation } from './segmentRelations'
import { pointsEqual } from './predicates'

export interface IntersectionOptions {
  allowedContactPoints?: Point[]
  tolerance?: number
  endpointSafeRadius?: number
}

export function segmentsIntersect(a: Point, b: Point, c: Point, d: Point, _tolerance?: number): boolean {
  return classifySegmentRelation(a, b, c, d) !== 'disjoint'
}

export function findPolylineIntersection(a: Point[], b: Point[], options: IntersectionOptions = {}): Point | null {
  for (let ai = 1; ai < a.length; ai++) {
    for (let bi = 1; bi < b.length; bi++) {
      const relation = classifySegmentRelation(a[ai - 1], a[ai], b[bi - 1], b[bi])
      if (relation === 'disjoint') continue
      const contact = exactSharedEndpoint(a[ai - 1], a[ai], b[bi - 1], b[bi])
      if (relation === 'endpoint-touch' && contact && isAllowedContact(contact, options.allowedContactPoints)) continue
      return contact ?? intersectionPoint(a[ai - 1], a[ai], b[bi - 1], b[bi])
    }
  }
  return null
}

export function hasSelfIntersection(polyline: Point[], allowedPoint?: Point): boolean {
  for (let first = 1; first < polyline.length; first++) {
    for (let second = first + 2; second < polyline.length; second++) {
      const relation = classifySegmentRelation(polyline[first - 1], polyline[first], polyline[second - 1], polyline[second])
      if (relation === 'disjoint') continue
      const contact = exactSharedEndpoint(polyline[first - 1], polyline[first], polyline[second - 1], polyline[second])
      const closesAtAllowedPoint = first === 1
        && second === polyline.length - 1
        && contact
        && allowedPoint
        && pointsEqual(contact, allowedPoint)
      if (!closesAtAllowedPoint) return true
    }
  }
  return false
}

function exactSharedEndpoint(a: Point, b: Point, c: Point, d: Point): Point | null {
  return [a, b].find((left) => [c, d].some((right) => pointsEqual(left, right))) ?? null
}

function isAllowedContact(point: Point, allowed: Point[] = []) {
  return allowed.some((candidate) => pointsEqual(candidate, point))
}

function intersectionPoint(a: Point, b: Point, c: Point, d: Point): Point {
  const denominator = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x)
  if (denominator === 0) return { ...a }
  return {
    x: ((a.x * b.y - a.y * b.x) * (c.x - d.x) - (a.x - b.x) * (c.x * d.y - c.y * d.x)) / denominator,
    y: ((a.x * b.y - a.y * b.x) * (c.y - d.y) - (a.y - b.y) * (c.x * d.y - c.y * d.x)) / denominator
  }
}
