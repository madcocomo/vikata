import { describe, expect, test } from 'vitest'
import { findPolylineIntersection, polylineTouchesNode, segmentsIntersect } from '@/rules'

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

  test('uses zero-width contact semantics for unrelated nodes', () => {
    const line = [{ x: 0, y: 0 }, { x: 10, y: 0 }]
    const exactHit = polylineTouchesNode(line, { id: 'n3', position: { x: 5, y: 0 }, degree: 0 }, [])
    const nearMiss = polylineTouchesNode(line, { id: 'n4', position: { x: 5, y: 1e-12 }, degree: 0 }, [])

    expect(exactHit).toBe(true)
    expect(nearMiss).toBe(false)
  })
})
