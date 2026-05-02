import { describe, expect, test } from 'vitest'
import { locatePointOnPolyline, pointAtPolylineRatio, polylineLength, simplifyPolyline } from '@/core/geometry/polyline'

describe('polyline utilities', () => {
  test('simplifies nearly collinear points while preserving endpoints', () => {
    const simplified = simplifyPolyline([
      { x: 0, y: 0 },
      { x: 5, y: 0.2 },
      { x: 10, y: 0 }
    ], 1)

    expect(simplified).toEqual([{ x: 0, y: 0 }, { x: 10, y: 0 }])
  })

  test('computes length and points along a polyline', () => {
    const line = [{ x: 0, y: 0 }, { x: 3, y: 4 }, { x: 6, y: 4 }]
    const halfway = pointAtPolylineRatio(line, 0.5)
    expect(polylineLength(line)).toBeCloseTo(8)
    expect(halfway.x).toBeCloseTo(2.4)
    expect(halfway.y).toBeCloseTo(3.2)
  })

  test('locates an interior point on a polyline', () => {
    const location = locatePointOnPolyline([{ x: 0, y: 0 }, { x: 10, y: 0 }], { x: 4, y: 0.2 }, 1)
    expect(location.ok).toBe(true)
    expect(location.ratio).toBeCloseTo(0.4)
  })
})
