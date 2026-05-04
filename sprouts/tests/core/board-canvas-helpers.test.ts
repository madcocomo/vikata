import { describe, expect, test } from 'vitest'

describe('board canvas helpers', () => {
  test('computes canvas size by available width instead of squeezing by viewport height', async () => {
    const rendering = (await import('@/rendering')) as Record<string, any>
    expect(rendering.computeCanvasBox).toBeTypeOf('function')
    if (typeof rendering.computeCanvasBox !== 'function') return

    expect(rendering.computeCanvasBox({ containerWidth: 477, boardWidth: 750, boardHeight: 1000 })).toEqual({ width: 473, height: 630 })
    expect(rendering.computeCanvasBox({ containerWidth: 900, boardWidth: 750, boardHeight: 1000 })).toEqual({ width: 750, height: 1000 })
  })

  test('maps element-relative touch point to logical board point', async () => {
    const rendering = (await import('@/rendering')) as Record<string, any>
    expect(rendering.mapElementPointToBoard).toBeTypeOf('function')
    if (typeof rendering.mapElementPointToBoard !== 'function') return

    const point = rendering.mapElementPointToBoard({ x: 109.5, y: 146 }, { width: 219, height: 292 }, { width: 750, height: 1000 })
    expect(point.x).toBeCloseTo(375)
    expect(point.y).toBeCloseTo(500)
  })

  test('maps client point with DOM rect to logical board point', async () => {
    const rendering = (await import('@/rendering')) as Record<string, any>
    expect(rendering.mapClientPointToBoard).toBeTypeOf('function')
    if (typeof rendering.mapClientPointToBoard !== 'function') return

    const point = rendering.mapClientPointToBoard(
      { x: 140.5 + (240 / 750) * 219, y: 294.6484375 + (360 / 1000) * 292 },
      { left: 140.5, top: 294.6484375, width: 219, height: 292 },
      { width: 750, height: 1000 }
    )
    expect(point.x).toBeCloseTo(240)
    expect(point.y).toBeCloseTo(360)
  })
})
