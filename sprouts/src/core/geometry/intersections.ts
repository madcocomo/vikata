import { GEOMETRY_TOLERANCE } from '../constants'
import type { Point } from '../models'
import { cross, distance, pointToSegmentDistance, pointsAlmostEqual, segmentBoundsOverlap } from './math'

export interface IntersectionOptions {
  allowedContactPoints?: Point[]
  tolerance?: number
  endpointSafeRadius?: number
}

export function segmentsIntersect(a: Point, b: Point, c: Point, d: Point, tolerance = GEOMETRY_TOLERANCE): boolean {
  if (!segmentBoundsOverlap(a, b, c, d, tolerance)) return false
  const c1 = cross(a, b, c)
  const c2 = cross(a, b, d)
  const c3 = cross(c, d, a)
  const c4 = cross(c, d, b)
  if (Math.abs(c1) <= tolerance && pointToSegmentDistance(c, a, b) <= tolerance) return true
  if (Math.abs(c2) <= tolerance && pointToSegmentDistance(d, a, b) <= tolerance) return true
  if (Math.abs(c3) <= tolerance && pointToSegmentDistance(a, c, d) <= tolerance) return true
  if (Math.abs(c4) <= tolerance && pointToSegmentDistance(b, c, d) <= tolerance) return true
  return (c1 > 0) !== (c2 > 0) && (c3 > 0) !== (c4 > 0)
}

export function findPolylineIntersection(a: Point[], b: Point[], options: IntersectionOptions = {}): Point | null {
  const tolerance = options.tolerance ?? GEOMETRY_TOLERANCE
  for (let ai = 1; ai < a.length; ai++) {
    for (let bi = 1; bi < b.length; bi++) {
      const point = segmentIntersectionPoint(a[ai - 1], a[ai], b[bi - 1], b[bi], tolerance)
      if (!point) continue
      if (isAllowedContact(point, options, tolerance)) continue
      return point
    }
  }
  return null
}

export function hasSelfIntersection(polyline: Point[], allowedPoint?: Point): boolean {
  for (let first = 1; first < polyline.length; first++) {
    for (let second = first + 2; second < polyline.length; second++) {
      if (first === 1 && second === polyline.length - 1) continue
      const point = segmentIntersectionPoint(polyline[first - 1], polyline[first], polyline[second - 1], polyline[second])
      if (point && (!allowedPoint || !pointsAlmostEqual(point, allowedPoint, GEOMETRY_TOLERANCE))) return true
    }
  }
  return false
}

function segmentIntersectionPoint(a: Point, b: Point, c: Point, d: Point, tolerance = GEOMETRY_TOLERANCE): Point | null {
  if (!segmentsIntersect(a, b, c, d, tolerance)) return null
  const denominator = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x)
  if (Math.abs(denominator) <= tolerance) return closestEndpoint(a, b, c, d)
  const px = ((a.x * b.y - a.y * b.x) * (c.x - d.x) - (a.x - b.x) * (c.x * d.y - c.y * d.x)) / denominator
  const py = ((a.x * b.y - a.y * b.x) * (c.y - d.y) - (a.y - b.y) * (c.x * d.y - c.y * d.x)) / denominator
  return { x: px, y: py }
}

function closestEndpoint(a: Point, b: Point, c: Point, d: Point): Point {
  const endpoints = [a, b, c, d]
  return endpoints.sort((left, right) => distance(left, c) - distance(right, c))[0]
}

function isAllowedContact(point: Point, options: IntersectionOptions, tolerance: number): boolean {
  if (!options.allowedContactPoints?.length) return false
  const radius = options.endpointSafeRadius ?? (tolerance + 5)
  return options.allowedContactPoints.some((allowed) => pointsAlmostEqual(point, allowed, radius))
}
