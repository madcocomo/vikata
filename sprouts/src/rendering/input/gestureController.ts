import type { CameraState } from '../camera/types'

export type GestureMode = 'idle' | 'drawing'

export interface GestureState {
  mode: GestureMode
  camera: CameraState
  lockedCamera: CameraState | null
}

export function createGestureState(camera: CameraState): GestureState {
  return { mode: 'idle', camera: cloneCamera(camera), lockedCamera: null }
}

export function beginDrawingGesture(state: GestureState): GestureState {
  if (state.mode === 'drawing') return state
  const lockedCamera = cloneCamera(state.camera)
  return { mode: 'drawing', camera: lockedCamera, lockedCamera }
}

export function updateGestureCamera(state: GestureState, camera: CameraState): GestureState {
  if (state.mode === 'drawing') return state
  return { ...state, camera: cloneCamera(camera) }
}

export function endDrawingGesture(state: GestureState): GestureState {
  return { mode: 'idle', camera: cloneCamera(state.lockedCamera ?? state.camera), lockedCamera: null }
}

function cloneCamera(camera: CameraState): CameraState {
  return { center: { ...camera.center }, zoom: camera.zoom }
}
