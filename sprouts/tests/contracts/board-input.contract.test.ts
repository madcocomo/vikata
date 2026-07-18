import { describe, expect, test } from 'vitest'
import { createInitialGameState } from '@/rules'
import {
  applyScreenRepulsion,
  createDraftForNodes,
  fitCamera,
  panCamera,
  screenToWorld,
  worldToScreen,
  zoomCameraAtAnchor,
  type CameraState,
  type Viewport
} from '@/rendering'

describe('camera and board input contract', () => {
  const viewport: Viewport = { width: 800, height: 600 }
  const camera: CameraState = { center: { x: 10, y: -20 }, zoom: 2 }

  test('world/screen transforms are inverse', () => {
    const world = { x: 123.5, y: -81.25 }
    expect(screenToWorld(worldToScreen(world, camera, viewport), camera, viewport)).toEqual(world)
  })

  test('zoom-at-anchor preserves the world point under the anchor', () => {
    const anchor = { x: 170, y: 450 }
    const before = screenToWorld(anchor, camera, viewport)
    const zoomed = zoomCameraAtAnchor(camera, 1.75, anchor, viewport)
    expect(screenToWorld(anchor, zoomed, viewport).x).toBeCloseTo(before.x, 10)
    expect(screenToWorld(anchor, zoomed, viewport).y).toBeCloseTo(before.y, 10)
  })

  test('screen-space pan changes camera center by inverse zoom', () => {
    expect(panCamera(camera, { x: 20, y: -10 })).toEqual({ center: { x: 0, y: -15 }, zoom: 2 })
  })

  test('fit-content handles widely separated geometry', () => {
    const fitted = fitCamera([{ x: -1000, y: -10 }, { x: 1000, y: 10 }], viewport, 40)
    expect(fitted.center).toEqual({ x: 0, y: 0 })
    expect(worldToScreen({ x: -1000, y: -10 }, fitted, viewport).x).toBeGreaterThanOrEqual(39.9)
  })

  test('the adjusted preview points are exactly the submitted world polyline', () => {
    const state = createInitialGameState()
    const [from, to, obstacle] = state.nodes
    const camera = fitCamera(state.nodes.map((node) => node.position), viewport, 40)
    const rawScreen = worldToScreen({ x: obstacle.position.x + 2, y: obstacle.position.y }, camera, viewport)
    const adjustedScreen = applyScreenRepulsion(rawScreen, { nodes: [worldToScreen(obstacle.position, camera, viewport)], segments: [] }, 24)
    const adjustedWorld = screenToWorld(adjustedScreen, camera, viewport)
    const preview = [from.position, adjustedWorld, to.position]
    const draft = createDraftForNodes(from, to, preview)
    expect(draft.polyline).toEqual(preview)
  })
})
