import type { Point } from '../models'
import { orientation, pointOnSegment, pointsEqual } from './predicates'

export type SegmentRelation = 'disjoint' | 'proper-cross' | 'endpoint-touch' | 'interior-touch' | 'collinear-overlap'

export function classifySegmentRelation(a: Point, b: Point, c: Point, d: Point): SegmentRelation {
  const abC = orientation(a, b, c)
  const abD = orientation(a, b, d)
  const cdA = orientation(c, d, a)
  const cdB = orientation(c, d, b)

  if (abC * abD < 0 && cdA * cdB < 0) return 'proper-cross'
  if (abC === 0 && abD === 0 && cdA === 0 && cdB === 0) return classifyCollinear(a, b, c, d)

  const contacts = uniquePoints([
    ...(abC === 0 && pointOnSegment(c, a, b) ? [c] : []),
    ...(abD === 0 && pointOnSegment(d, a, b) ? [d] : []),
    ...(cdA === 0 && pointOnSegment(a, c, d) ? [a] : []),
    ...(cdB === 0 && pointOnSegment(b, c, d) ? [b] : [])
  ])
  if (contacts.length === 0) return 'disjoint'
  return contacts.every((point) => isEndpoint(point, a, b) && isEndpoint(point, c, d))
    ? 'endpoint-touch'
    : 'interior-touch'
}

function classifyCollinear(a: Point, b: Point, c: Point, d: Point): SegmentRelation {
  const useX = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)
  const values = [a, b, c, d].map((point) => useX ? point.x : point.y)
  const overlapStart = Math.max(Math.min(values[0], values[1]), Math.min(values[2], values[3]))
  const overlapEnd = Math.min(Math.max(values[0], values[1]), Math.max(values[2], values[3]))
  if (overlapStart > overlapEnd) return 'disjoint'
  if (overlapStart < overlapEnd) return 'collinear-overlap'
  const contact = [a, b, c, d].find((point) => (useX ? point.x : point.y) === overlapStart)!
  return isEndpoint(contact, a, b) && isEndpoint(contact, c, d) ? 'endpoint-touch' : 'interior-touch'
}

function isEndpoint(point: Point, start: Point, end: Point) {
  return pointsEqual(point, start) || pointsEqual(point, end)
}

function uniquePoints(points: Point[]) {
  return points.filter((point, index) => points.findIndex((candidate) => pointsEqual(candidate, point)) === index)
}
