import { describe, expect, test } from 'vitest'
import { isSafeDraftExtension } from '@/rendering/input/safeExtension'
import type { Point } from '@/rules'

describe('safe draft extension', () => {
  const nodes = [
    { id: 'a', position: { x: 0, y: 0 } },
    { id: 'b', position: { x: 0, y: 100 } },
    { id: 'c', position: { x: 100, y: 50 } }
  ]

  test('allows first segment to touch edges incident to start node', () => {
    const state = {
      nodes,
      edges: [{ polyline: [{ x: 0, y: 0 }, { x: 0, y: 100 }] }] // a-b
    }
    const sampled: Point[] = [{ x: 0, y: 0 }]
    const candidate: Point = { x: 30, y: 0 } // away from edge a-b
    expect(isSafeDraftExtension(state, 'a', sampled, candidate)).toBe(true)
  })

  test('rejects touching a non-target node', () => {
    const state = {
      nodes,
      edges: [{ polyline: [{ x: 0, y: 100 }, { x: 100, y: 50 }] }] // b-c
    }
    const sampled: Point[] = [{ x: 0, y: 0 }]
    const candidate: Point = { x: 150, y: 75 } // line a->candidate passes through c
    expect(isSafeDraftExtension(state, 'a', sampled, candidate)).toBe(false)
  })

  test('allows last segment to touch edges incident to intended target node', () => {
    const state = {
      nodes,
      edges: [{ polyline: [{ x: 0, y: 0 }, { x: -30, y: 50 }, { x: 0, y: 100 }] }] // a-b left side
    }
    const sampled: Point[] = [{ x: 0, y: 0 }, { x: 30, y: 50 }]
    const candidate: Point = { x: 0, y: 100 }
    expect(isSafeDraftExtension(state, 'a', sampled, candidate, 'b')).toBe(true)
  })

  test('rejects segment crossing an existing edge interior', () => {
    const state = {
      nodes,
      edges: [{ polyline: [{ x: 0, y: 0 }, { x: 100, y: 0 }] }] // horizontal edge
    }
    const sampled: Point[] = [{ x: -10, y: -10 }]
    const candidate: Point = { x: 50, y: 10 }
    // Segment (-10,-10)->(50,10) crosses the horizontal edge at (25,0)
    expect(isSafeDraftExtension(state, 'a', sampled, candidate)).toBe(false)
  })
})
