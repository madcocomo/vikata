import { describe, expect, test } from 'vitest'
import {
  applyScreenRepulsion,
  beginDrawingGesture,
  createGestureState,
  endDrawingGesture,
  updateGestureCamera
} from '@/rendering'

describe('screen-space input assistance', () => {
  test('pushes a sample away from nearby nodes and edge centerlines', () => {
    const nearNode = applyScreenRepulsion({ x: 8, y: 0 }, { nodes: [{ x: 0, y: 0 }], segments: [] }, 20)
    const nearEdge = applyScreenRepulsion({ x: 5, y: 4 }, {
      nodes: [], segments: [[{ x: 0, y: 0 }, { x: 10, y: 0 }]]
    }, 20)
    expect(nearNode.x).toBeGreaterThan(8)
    expect(nearEdge.y).toBeGreaterThan(4)
  })

  test('uses screen distances independent of world zoom', () => {
    const obstacles = { nodes: [{ x: 100, y: 100 }], segments: [] as Array<[any, any]> }
    const first = applyScreenRepulsion({ x: 110, y: 100 }, obstacles, 24)
    const second = applyScreenRepulsion({ x: 110, y: 100 }, obstacles, 24)
    expect(second).toEqual(first)
    expect(Math.hypot(first.x - 100, first.y - 100)).toBeCloseTo(24)
  })

  test('locks camera mutations for the lifetime of a drawing gesture', () => {
    const initial = createGestureState({ center: { x: 0, y: 0 }, zoom: 1 })
    const drawing = beginDrawingGesture(initial)
    const attempted = updateGestureCamera(drawing, { center: { x: 50, y: 50 }, zoom: 2 })
    expect(attempted.camera).toEqual(initial.camera)
    const idle = endDrawingGesture(attempted)
    expect(updateGestureCamera(idle, { center: { x: 50, y: 50 }, zoom: 2 }).camera.zoom).toBe(2)
  })
})
