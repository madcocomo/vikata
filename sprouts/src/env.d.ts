/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
  export default component
}

declare const uni: {
  navigateTo(options: { url: string; success?: () => void; fail?: (error: unknown) => void }): void
  redirectTo(options: { url: string; success?: () => void; fail?: (error: unknown) => void }): void
  reLaunch(options: { url: string; success?: () => void; fail?: (error: unknown) => void }): void
  showToast(options: { title: string; icon?: string; duration?: number }): void
  showModal(options: { title: string; content: string; showCancel?: boolean; success?: (res: { confirm: boolean }) => void }): void
  createCanvasContext(canvasId: string, component?: unknown): UniCanvasContext
  getSystemInfoSync(): { windowWidth: number; windowHeight: number; pixelRatio: number }
  getUserProfile?(options: { desc: string; success: (res: { userInfo: WechatUserInfo }) => void; fail: (error: unknown) => void }): void
}

interface UniCanvasContext {
  setFillStyle(color: string): void
  setStrokeStyle(color: string): void
  setLineWidth(width: number): void
  setLineCap?(value: string): void
  setLineJoin?(value: string): void
  fillRect(x: number, y: number, width: number, height: number): void
  beginPath(): void
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  arc(x: number, y: number, radius: number, startAngle: number, endAngle: number): void
  stroke(): void
  fill(): void
  setFontSize(size: number): void
  fillText(text: string, x: number, y: number): void
  draw(reserve?: boolean): void
}

declare const wx: {
  cloud?: {
    init(options?: { env?: string; traceUser?: boolean }): void
    callFunction<T = unknown>(options: { name: string; data?: unknown; success?: (res: { result: T }) => void; fail?: (error: unknown) => void }): void
    database(): any
  }
}

interface WechatUserInfo {
  nickName: string
  avatarUrl: string
}
