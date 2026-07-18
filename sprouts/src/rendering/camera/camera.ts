import type { Point } from '@/rules'
import { MAX_CAMERA_ZOOM, MIN_CAMERA_ZOOM, SCREEN_FIT_PADDING } from '../constants'
import type { CameraState, Viewport } from './types'

export function worldToScreen(point: Point, camera: CameraState, viewport: Viewport): Point {
  return {
    x: (point.x - camera.center.x) * camera.zoom + viewport.width / 2,
    y: (point.y - camera.center.y) * camera.zoom + viewport.height / 2
  }
}

export function screenToWorld(point: Point, camera: CameraState, viewport: Viewport): Point {
  return {
    x: camera.center.x + (point.x - viewport.width / 2) / camera.zoom,
    y: camera.center.y + (point.y - viewport.height / 2) / camera.zoom
  }
}

export function panCamera(camera: CameraState, screenDelta: Point): CameraState {
  return {
    ...camera,
    center: { x: camera.center.x - screenDelta.x / camera.zoom, y: camera.center.y - screenDelta.y / camera.zoom }
  }
}

export function zoomCameraAtAnchor(camera: CameraState, factor: number, anchor: Point, viewport: Viewport): CameraState {
  const worldAnchor = screenToWorld(anchor, camera, viewport)
  const zoom = clamp(camera.zoom * factor, MIN_CAMERA_ZOOM, MAX_CAMERA_ZOOM)
  return {
    center: {
      x: worldAnchor.x - (anchor.x - viewport.width / 2) / zoom,
      y: worldAnchor.y - (anchor.y - viewport.height / 2) / zoom
    },
    zoom
  }
}

export function contentFitPadding(viewport: Viewport, hasExistingEdges: boolean): number {
  // 空棋盘（开局）时留出让线向点围成区域外侧延伸的空间，
  // 初始点约占视图 1/4 面积；有边之后恢复正常 padding。
  return hasExistingEdges ? SCREEN_FIT_PADDING : Math.min(viewport.width, viewport.height) / 4
}

export function fitCamera(points: Point[], viewport: Viewport, padding = 0): CameraState {
  if (points.length === 0) return { center: { x: 0, y: 0 }, zoom: 1 }
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const usableWidth = Math.max(1, viewport.width - padding * 2)
  const usableHeight = Math.max(1, viewport.height - padding * 2)
  const worldWidth = Math.max(1, maxX - minX)
  const worldHeight = Math.max(1, maxY - minY)
  return {
    center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
    zoom: clamp(Math.min(usableWidth / worldWidth, usableHeight / worldHeight), MIN_CAMERA_ZOOM, MAX_CAMERA_ZOOM)
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}
