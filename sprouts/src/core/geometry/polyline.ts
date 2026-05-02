import { GEOMETRY_TOLERANCE } from '../constants'
import type { Point } from '../models'
import { distance, lerp, pointToSegmentDistance } from './math'

export interface PolylineLocation {
  ok: boolean
  ratio: number
  distance: number
  point: Point
  lengthAtPoint: number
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

export function locatePointOnPolyline(polyline: Point[], point: Point, tolerance = GEOMETRY_TOLERANCE): PolylineLocation {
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

export function simplifyPolyline(points: Point[], tolerance = GEOMETRY_TOLERANCE): Point[] {
  if (points.length <= 2) return points.map(copyPoint)
  const kept = rdp(points, tolerance)
  return kept.map(copyPoint)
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
