import type { Point } from '@/rules'

export interface ScreenObstacles {
  nodes: Point[]
  segments: Array<[Point, Point]>
}

export function applyScreenRepulsion(point: Point, obstacles: ScreenObstacles, radius: number): Point {
  let adjusted = { ...point }
  for (const node of obstacles.nodes) adjusted = pushFromFeature(adjusted, node, radius, { x: 1, y: 0 })
  for (const [start, end] of obstacles.segments) {
    const nearest = nearestPoint(adjusted, start, end)
    const normal = segmentNormal(start, end)
    adjusted = pushFromFeature(adjusted, nearest, radius, normal)
  }
  return adjusted
}

function pushFromFeature(point: Point, nearest: Point, radius: number, fallback: Point): Point {
  const dx = point.x - nearest.x
  const dy = point.y - nearest.y
  const distance = Math.hypot(dx, dy)
  if (distance >= radius) return point
  const direction = distance > 0 ? { x: dx / distance, y: dy / distance } : fallback
  return { x: nearest.x + direction.x * radius, y: nearest.y + direction.y * radius }
}

function nearestPoint(point: Point, start: Point, end: Point): Point {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const squared = dx * dx + dy * dy
  if (squared === 0) return start
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / squared))
  return { x: start.x + dx * t, y: start.y + dy * t }
}

function segmentNormal(start: Point, end: Point): Point {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.hypot(dx, dy)
  return length > 0 ? { x: -dy / length, y: dx / length } : { x: 1, y: 0 }
}
