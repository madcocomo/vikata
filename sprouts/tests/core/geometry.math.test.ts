import { describe, expect, test } from 'vitest'
import { distance, isPointInBounds, pointToSegmentDistance } from '@/core/geometry/math'

describe('geometry math primitives', () => {
  test('measures Euclidean distance', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })

  test('measures point-to-segment distance with clamped projection', () => {
    expect(pointToSegmentDistance({ x: 5, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(4)
    expect(pointToSegmentDistance({ x: 13, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(5)
  })

  test('checks logical board bounds', () => {
    expect(isPointInBounds({ x: 1, y: 1 })).toBe(true)
    expect(isPointInBounds({ x: -1, y: 1 })).toBe(false)
  })
})
