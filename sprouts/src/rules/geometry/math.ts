import { MAX_ABS_COORDINATE } from '../constants'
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

export function isSafePoint(point: Point): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y)
    && Math.abs(point.x) <= MAX_ABS_COORDINATE && Math.abs(point.y) <= MAX_ABS_COORDINATE
}

export function segmentBoundsOverlap(a: Point, b: Point, c: Point, d: Point): boolean {
  return Math.max(c.x, d.x) >= Math.min(a.x, b.x)
    && Math.min(c.x, d.x) <= Math.max(a.x, b.x)
    && Math.max(c.y, d.y) >= Math.min(a.y, b.y)
    && Math.min(c.y, d.y) <= Math.max(a.y, b.y)
}
