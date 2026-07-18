import type { PathLocation, Point } from '../models'
import { distance, lerp, pointToSegmentDistance } from './math'
import { orientation, pointOnSegment, pointsEqual } from './predicates'

export interface SplitPolylineResult {
  before: Point[]
  after: Point[]
  point: Point
}

export interface PolylineLocation {
  ok: boolean
  ratio: number
  distance: number
  point: Point
  lengthAtPoint: number
}

export function canonicalizePolyline(polyline: Point[]): Point[] {
  const canonical: Point[] = []
  for (const source of polyline) {
    const point = copyPoint(source)
    if (canonical.length > 0 && pointsEqual(canonical[canonical.length - 1], point)) continue
    while (canonical.length >= 2 && orientation(canonical[canonical.length - 2], canonical[canonical.length - 1], point) === 0
      && pointOnSegment(canonical[canonical.length - 1], canonical[canonical.length - 2], point)) {
      canonical.pop()
    }
    canonical.push(point)
  }
  return canonical
}

export function locatePointOnPolylineExact(polyline: Point[], point: Point): PathLocation | null {
  for (let segmentIndex = 0; segmentIndex < polyline.length - 1; segmentIndex++) {
    const start = polyline[segmentIndex]
    const end = polyline[segmentIndex + 1]
    if (!pointOnSegment(point, start, end)) continue
    const dx = end.x - start.x
    const dy = end.y - start.y
    const t = Math.abs(dx) >= Math.abs(dy) ? (point.x - start.x) / dx : (point.y - start.y) / dy
    return { segmentIndex, t: Object.is(t, -0) ? 0 : t }
  }
  return null
}

export function pointAtPathLocation(polyline: Point[], location: PathLocation): Point {
  assertPathLocation(polyline, location)
  return lerp(polyline[location.segmentIndex], polyline[location.segmentIndex + 1], location.t)
}

export function splitPolylineAtLocation(polyline: Point[], location: PathLocation): SplitPolylineResult {
  assertPathLocation(polyline, location)
  const isStart = location.segmentIndex === 0 && location.t === 0
  const isEnd = location.segmentIndex === polyline.length - 2 && location.t === 1
  if (isStart || isEnd) throw new Error('Path location must be interior')
  const point = pointAtPathLocation(polyline, location)
  const before = polyline.slice(0, location.segmentIndex + 1).map(copyPoint)
  const after = polyline.slice(location.segmentIndex + 1).map(copyPoint)
  if (location.t === 0) before.pop()
  if (location.t === 1) after.shift()
  // lerp 可能恰好舍入到相邻顶点（t 接近但不等于 0/1），避免产生重复顶点
  if (!pointsEqual(before[before.length - 1], point)) before.push(point)
  if (!pointsEqual(after[0], point)) after.unshift(point)
  return { before, after, point }
}

export function polylineLength(polyline: Point[]): number {
  return polyline.slice(1).reduce((total, point, index) => total + distance(polyline[index], point), 0)
}

export function pointAtPolylineRatio(polyline: Point[], ratio: number): Point {
  if (polyline.length === 0) return { x: 0, y: 0 }
  const target = polylineLength(polyline) * Math.max(0, Math.min(1, ratio))
  return pointAtPolylineDistance(polyline, target)
}

export function pointAtPolylineDistance(polyline: Point[], target: number): Point {
  if (polyline.length < 2) return polyline[0] ?? { x: 0, y: 0 }
  let travelled = 0
  for (let index = 1; index < polyline.length; index++) {
    const start = polyline[index - 1]
    const end = polyline[index]
    const length = distance(start, end)
    if (travelled + length >= target) return lerp(start, end, (target - travelled) / Math.max(length, 1))
    travelled += length
  }
  return polyline[polyline.length - 1]
}

export function locatePointOnPolyline(polyline: Point[], point: Point, tolerance = 0): PolylineLocation {
  const total = polylineLength(polyline)
  let best = { distance: Number.POSITIVE_INFINITY, point: polyline[0] ?? point, lengthAtPoint: 0 }
  let travelled = 0
  for (let index = 1; index < polyline.length; index++) {
    const current = nearestOnSegment(point, polyline[index - 1], polyline[index])
    const lengthAtPoint = travelled + distance(polyline[index - 1], current)
    const candidate = { distance: distance(point, current), point: current, lengthAtPoint }
    if (candidate.distance < best.distance) best = candidate
    travelled += distance(polyline[index - 1], polyline[index])
  }
  return { ok: best.distance <= tolerance, ratio: total === 0 ? 0 : best.lengthAtPoint / total, ...best }
}

export function simplifyPolyline(points: Point[], tolerance = 0): Point[] {
  if (points.length <= 2) return points.map(copyPoint)
  const kept = rdp(points, tolerance)
  return kept.map(copyPoint)
}

function assertPathLocation(polyline: Point[], location: PathLocation) {
  if (!Number.isInteger(location.segmentIndex) || location.segmentIndex < 0 || location.segmentIndex >= polyline.length - 1) {
    throw new Error('Invalid path segmentIndex')
  }
  if (!Number.isFinite(location.t) || location.t < 0 || location.t > 1) throw new Error('Invalid path t')
  if (pointsEqual(polyline[location.segmentIndex], polyline[location.segmentIndex + 1])) throw new Error('Path segment must have non-zero length')
}

function nearestOnSegment(point: Point, start: Point, end: Point): Point {
  const lengthSquared = distance(start, end) ** 2
  if (lengthSquared === 0) return start
  const raw = ((point.x - start.x) * (end.x - start.x) + (point.y - start.y) * (end.y - start.y)) / lengthSquared
  return lerp(start, end, Math.max(0, Math.min(1, raw)))
}

function rdp(points: Point[], tolerance: number): Point[] {
  let maxDistance = 0
  let splitIndex = 0
  for (let index = 1; index < points.length - 1; index++) {
    const current = pointToSegmentDistance(points[index], points[0], points[points.length - 1])
    if (current > maxDistance) {
      maxDistance = current
      splitIndex = index
    }
  }
  if (maxDistance <= tolerance) return [points[0], points[points.length - 1]]
  return [...rdp(points.slice(0, splitIndex + 1), tolerance).slice(0, -1), ...rdp(points.slice(splitIndex), tolerance)]
}

function copyPoint(point: Point): Point {
  return { x: point.x, y: point.y }
}
