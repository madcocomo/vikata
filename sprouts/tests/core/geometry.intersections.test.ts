import { describe, expect, test } from 'vitest'
import { polylineTouchesNode } from '@/core/geometry/collision'
import { findPolylineIntersection, segmentsIntersect } from '@/core/geometry/intersections'

describe('intersection and collision utilities', () => {
  test('detects crossing and non-crossing segments', () => {
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 })).toBe(true)
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 10 })).toBe(false)
  })

  test('allows configured endpoint contact while rejecting true crossings', () => {
    const shared = findPolylineIntersection(
      [{ x: 0, y: 0 }, { x: 10, y: 0 }],
      [{ x: 10, y: 0 }, { x: 10, y: 10 }],
      { allowedContactPoints: [{ x: 10, y: 0 }] }
    )
    const crossing = findPolylineIntersection(
      [{ x: 0, y: 0 }, { x: 10, y: 10 }],
      [{ x: 0, y: 10 }, { x: 10, y: 0 }],
      { allowedContactPoints: [] }
    )

    expect(shared).toBeNull()
    expect(crossing).not.toBeNull()
  })

  test('detects stroke contact with unrelated nodes', () => {
    const hit = polylineTouchesNode(
      [{ x: 0, y: 0 }, { x: 10, y: 0 }],
      { id: 'n3', position: { x: 5, y: 1 }, degree: 0 },
      []
    )
    expect(hit).toBe(true)
  })
})
