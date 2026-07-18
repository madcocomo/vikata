import { orient2d } from 'robust-predicates'
import type { Point } from '../models'

export type Orientation = -1 | 0 | 1

export function orientation(a: Point, b: Point, c: Point): Orientation {
  const determinant = -orient2d(a.x, a.y, b.x, b.y, c.x, c.y)
  return determinant > 0 ? 1 : determinant < 0 ? -1 : 0
}

export function pointsEqual(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y
}

export function pointOnSegment(point: Point, start: Point, end: Point): boolean {
  if (orientation(start, end, point) !== 0) return false
  return point.x >= Math.min(start.x, end.x)
    && point.x <= Math.max(start.x, end.x)
    && point.y >= Math.min(start.y, end.y)
    && point.y <= Math.max(start.y, end.y)
}
