import { describe, expect, test } from 'vitest'
import { contentFitPadding, fitCamera } from '@/rendering/camera/camera'
import { SCREEN_FIT_PADDING } from '@/rendering/constants'

const INITIAL_TRIANGLE = [
  { x: -120, y: -60 },
  { x: 120, y: -60 },
  { x: 0, y: 120 }
]

describe('contentFitPadding', () => {
  test('uses the standard padding once edges exist', () => {
    expect(contentFitPadding({ width: 750, height: 562 }, true)).toBe(SCREEN_FIT_PADDING)
  })

  test('leaves drawing room around an empty board so content covers about a quarter of the view', () => {
    const viewport = { width: 750, height: 562 }
    const padding = contentFitPadding(viewport, false)
    expect(padding).toBe(140.5)

    const camera = fitCamera(INITIAL_TRIANGLE, viewport, padding)
    const screenWidth = 240 * camera.zoom
    const screenHeight = 180 * camera.zoom
    expect(screenWidth / viewport.width).toBeLessThanOrEqual(0.55)
    expect(screenHeight / viewport.height).toBeLessThanOrEqual(0.55)
    expect((screenWidth * screenHeight) / (viewport.width * viewport.height)).toBeLessThanOrEqual(0.35)
  })
})
