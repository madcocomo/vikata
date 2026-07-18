import { describe, expect, test } from 'vitest'
import { distance, isSafePoint, pointToSegmentDistance } from '@/rules'

describe('geometry math primitives', () => {
  test('measures Euclidean distance', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })

  test('measures point-to-segment distance with clamped projection', () => {
    expect(pointToSegmentDistance({ x: 5, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(4)
    expect(pointToSegmentDistance({ x: 13, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(5)
  })

  test('accepts safe unbounded coordinates and rejects non-finite input', () => {
    expect(isSafePoint({ x: -1e12, y: 1e12 })).toBe(true)
    expect(isSafePoint({ x: Number.POSITIVE_INFINITY, y: 0 })).toBe(false)
  })
})
