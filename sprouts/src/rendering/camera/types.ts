import type { Point } from '@/rules'

export interface Viewport {
  width: number
  height: number
}

export interface CameraState {
  center: Point
  zoom: number
}
