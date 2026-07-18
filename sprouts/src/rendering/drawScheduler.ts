export type RequestFrame = (callback: () => void) => unknown

export function createFrameScheduler(requestFrame: RequestFrame, draw: () => void) {
  let pending = false
  return () => {
    if (pending) return
    pending = true
    requestFrame(() => {
      pending = false
      draw()
    })
  }
}
