import { describe, expect, test } from 'vitest'
import { classifySegmentRelation, orientation, pointOnSegment, pointsEqual } from '@/rules'

describe('robust vector predicates', () => {
  test('keeps exact orientation under large translation and tiny offsets', () => {
    const origin = 1e12
    expect(orientation({ x: origin, y: origin }, { x: origin + 10, y: origin + 10 }, { x: origin + 20, y: origin + 20.001 })).toBe(1)
    expect(orientation({ x: origin, y: origin }, { x: origin + 10, y: origin + 10 }, { x: origin + 20, y: origin + 19.999 })).toBe(-1)
  })

  test('uses exact coordinate equality and zero-width point-on-segment semantics', () => {
    expect(pointsEqual({ x: 1, y: 2 }, { x: 1, y: 2 })).toBe(true)
    expect(pointsEqual({ x: 1, y: 2 }, { x: 1 + Number.EPSILON, y: 2 })).toBe(false)
    expect(pointOnSegment({ x: 5, y: 5 }, { x: 0, y: 0 }, { x: 10, y: 10 })).toBe(true)
    expect(pointOnSegment({ x: 5, y: 5.000000001 }, { x: 0, y: 0 }, { x: 10, y: 10 })).toBe(false)
  })

  test.each([
    ['disjoint', [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 1 }, { x: 10, y: 1 }]],
    ['proper-cross', [{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 }]],
    ['endpoint-touch', [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]],
    ['interior-touch', [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 10 }]],
    ['collinear-overlap', [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 4, y: 0 }, { x: 12, y: 0 }]]
  ] as const)('classifies %s', (expected, [a, b, c, d]) => {
    expect(classifySegmentRelation(a, b, c, d)).toBe(expected)
  })

  test('does not turn a near miss into a collision', () => {
    expect(classifySegmentRelation(
      { x: -1e9, y: 0 },
      { x: 1e9, y: 0 },
      { x: 0, y: Number.MIN_VALUE },
      { x: 1, y: Number.MIN_VALUE }
    )).toBe('disjoint')
  })
})
