import { describe, expect, test } from 'vitest'
import { worldToScreen } from '@/rendering/camera/camera'
import { applyBrushAvoidance } from '@/rendering/input/brushAvoidance'
import type { BoardScene } from '@/rendering/scene/types'

const viewport = { width: 200, height: 200 }
const camera = { center: { x: 50, y: 0 }, zoom: 2 }

function sceneWithObstacle(): BoardScene {
  return {
    moveNo: 1,
    nodes: [
      { id: 'from', position: { x: 0, y: 0 }, degree: 0, remainingDegree: 3 },
      { id: 'to', position: { x: 100, y: 0 }, degree: 0, remainingDegree: 3 },
      { id: 'obstacle', position: { x: 50, y: 5 }, degree: 3, remainingDegree: 0 }
    ],
    edges: [],
    aiAnimation: null
  }
}

describe('save-time brush avoidance', () => {
  test('converts screen-space avoidance back to world space under zoom', () => {
    const adjusted = applyBrushAvoidance(
      [{ x: 0, y: 0 }, { x: 100, y: 0 }],
      sceneWithObstacle(),
      'from',
      'to',
      camera,
      viewport,
      20
    )

    expect(adjusted).toHaveLength(3)
    const bend = worldToScreen(adjusted[1], camera, viewport)
    const obstacle = worldToScreen({ x: 50, y: 5 }, camera, viewport)
    expect(bend.x).toBeCloseTo(100)
    expect(bend.y).toBeCloseTo(90)
    expect(Math.hypot(bend.x - obstacle.x, bend.y - obstacle.y)).toBeCloseTo(20)
  })
})
