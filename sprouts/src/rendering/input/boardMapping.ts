import type { Point } from '@/rules'
import { screenToWorld } from '../camera/camera'
import type { CameraState, Viewport } from '../camera/types'
import { DEFAULT_VIEWPORT_ASPECT } from '../constants'

interface Rect extends Viewport {
  left: number
  top: number
}

export function computeCanvasBox(options: {
  containerWidth: number
  maxWidth?: number
  horizontalInset?: number
  aspectRatio?: number
}): Viewport {
  const { containerWidth, maxWidth = 750, horizontalInset = 4, aspectRatio = DEFAULT_VIEWPORT_ASPECT } = options
  const width = Math.floor(Math.min(Math.max(1, containerWidth - horizontalInset), maxWidth))
  return { width, height: Math.floor(width / aspectRatio) }
}

export function mapElementPointToWorld(point: Point, viewport: Viewport, camera: CameraState): Point {
  return screenToWorld(point, camera, viewport)
}

export function mapClientPointToWorld(point: Point, rect: Rect, camera: CameraState): Point {
  return screenToWorld({ x: point.x - rect.left, y: point.y - rect.top }, camera, { width: rect.width, height: rect.height })
}
