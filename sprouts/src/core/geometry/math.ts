import { BOARD_HEIGHT, BOARD_WIDTH } from '../constants'
import type { Point } from '../models'

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

export function pointToSegmentDistance(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lengthSquared = dx * dx + dy * dy
  if (lengthSquared === 0) return distance(point, start)
  const t = clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared, 0, 1)
  return distance(point, lerp(start, end, t))
}

export function cross(a: Point, b: Point, c: Point): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
}

export function pointsAlmostEqual(a: Point, b: Point, tolerance = 1.5): boolean {
  return distance(a, b) <= tolerance
}

export function isPointInBounds(point: Point): boolean {
  return point.x >= 0 && point.y >= 0 && point.x <= BOARD_WIDTH && point.y <= BOARD_HEIGHT
}

export function segmentBoundsOverlap(a: Point, b: Point, c: Point, d: Point, tolerance = 0): boolean {
  const minAx = Math.min(a.x, b.x) - tolerance
  const maxAx = Math.max(a.x, b.x) + tolerance
  const minAy = Math.min(a.y, b.y) - tolerance
  const maxAy = Math.max(a.y, b.y) + tolerance
  return Math.max(c.x, d.x) >= minAx && Math.min(c.x, d.x) <= maxAx && Math.max(c.y, d.y) >= minAy && Math.min(c.y, d.y) <= maxAy
}
