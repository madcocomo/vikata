import { describe, expect, test } from 'vitest'
import { canonicalizePolyline, locatePointOnPolylineExact, pointAtPathLocation, splitPolylineAtLocation } from '@/rules'

describe('vector path operations', () => {
  test('canonicalizes duplicate and exactly collinear interior vertices', () => {
    expect(canonicalizePolyline([
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 5 }
    ])).toEqual([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }])
  })

  test('locates and reconstructs an exact point by segment index and t', () => {
    const path = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 20 }]
    const location = locatePointOnPolylineExact(path, { x: 10, y: 5 })
    expect(location).toEqual({ segmentIndex: 1, t: 0.25 })
    expect(pointAtPathLocation(path, location!)).toEqual({ x: 10, y: 5 })
  })

  test('splits a path at a fractional location and inserts one shared exact vertex', () => {
    const path = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 20 }]
    const split = splitPolylineAtLocation(path, { segmentIndex: 1, t: 0.25 })
    expect(split.point).toEqual({ x: 10, y: 5 })
    expect(split.before).toEqual([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }])
    expect(split.after).toEqual([{ x: 10, y: 5 }, { x: 10, y: 20 }])
    expect(split.before[split.before.length - 1]).toBe(split.after[0])
  })

  test('rejects endpoint and invalid path locations', () => {
    const path = [{ x: 0, y: 0 }, { x: 10, y: 0 }]
    expect(() => splitPolylineAtLocation(path, { segmentIndex: 0, t: 0 })).toThrow('interior')
    expect(() => splitPolylineAtLocation(path, { segmentIndex: 1, t: 0.5 })).toThrow('segmentIndex')
  })

  test('does not duplicate a vertex when lerp lands exactly on it', () => {
    const path = [
      { x: 120, y: -60 },
      { x: 160.20757170178146, y: -67.9977832737887 },
      { x: 171.2441057502042, y: -60 },
      { x: 160.20757170178146, y: -52.00221672621131 },
      { x: 120, y: -60 }
    ]
    // t 接近 1 但不等于 1，lerp 恰好舍入到顶点 (171.2441057502042, -60)
    const split = splitPolylineAtLocation(path, { segmentIndex: 1, t: 0.9999999999999999 })
    expect(split.point).toEqual({ x: 171.2441057502042, y: -60 })
    expect(split.before).toEqual([
      { x: 120, y: -60 },
      { x: 160.20757170178146, y: -67.9977832737887 },
      { x: 171.2441057502042, y: -60 }
    ])
    expect(split.after).toEqual([
      { x: 171.2441057502042, y: -60 },
      { x: 160.20757170178146, y: -52.00221672621131 },
      { x: 120, y: -60 }
    ])
  })
})
