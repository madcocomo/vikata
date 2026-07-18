const STORAGE_KEY = 'sprouts:console-debug'
const MAX_RECORDS = 100

interface ConsoleLike {
  log: (...args: unknown[]) => void
  groupCollapsed?: (...args: unknown[]) => void
  groupEnd?: () => void
}

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

interface ClipboardLike {
  writeText(value: string): Promise<void>
}

interface DocumentLike {
  createElement(tag: string): any
  body?: { appendChild(node: any): void }
  execCommand?(command: string): boolean
}

export interface SproutsDebugRecord {
  timestamp: string
  event: string
  payload: unknown
}

export interface SproutsDebugController {
  enable(): void
  disable(): void
  clear(): void
  status(): { enabled: boolean, recordCount: number }
  record(event: string, payload: unknown): void
  dump(): string
  copy(): Promise<boolean>
}

interface ControllerOptions {
  console?: ConsoleLike
  storage?: StorageLike
  clipboard?: ClipboardLike
  document?: DocumentLike
  now?: () => Date
}

export function createSproutsDebugController(options: ControllerOptions = {}): SproutsDebugController {
  const consoleLike = options.console ?? console
  const now = options.now ?? (() => new Date())
  const records: SproutsDebugRecord[] = []
  let enabled = readEnabled(options.storage)

  function persist(next: boolean) {
    try {
      if (next) options.storage?.setItem(STORAGE_KEY, '1')
      else options.storage?.removeItem(STORAGE_KEY)
    } catch {
      // Storage may be unavailable in privacy mode; the in-memory toggle still works.
    }
  }

  function dump() {
    return JSON.stringify({ schemaVersion: 1, generatedAt: now().toISOString(), records }, null, 2)
  }

  return {
    enable() {
      enabled = true
      persist(true)
      consoleLike.log('[SproutsDebug] 已开启。复现问题后运行 sproutsDebug.copy() 复制诊断信息。')
    },
    disable() {
      enabled = false
      persist(false)
      consoleLike.log('[SproutsDebug] 已关闭。')
    },
    clear() {
      records.length = 0
    },
    status() {
      return { enabled, recordCount: records.length }
    },
    record(event, payload) {
      if (!enabled) return
      const record = { timestamp: now().toISOString(), event, payload: clonePayload(payload) }
      records.push(record)
      if (records.length > MAX_RECORDS) records.splice(0, records.length - MAX_RECORDS)
      consoleLike.groupCollapsed?.(`[SproutsDebug] ${event}`)
      consoleLike.log(record)
      consoleLike.groupEnd?.()
    },
    dump,
    async copy() {
      const text = dump()
      if (options.clipboard) {
        try {
          await options.clipboard.writeText(text)
          consoleLike.log('[SproutsDebug] 诊断信息已复制。')
          return true
        } catch {
          // 剪贴板 API 可能因权限/焦点失败，继续尝试回退方案
        }
      }
      if (options.document?.createElement && options.document.body) {
        try {
          const textarea = options.document.createElement('textarea')
          textarea.value = text
          textarea.style.position = 'fixed'
          textarea.style.opacity = '0'
          options.document.body.appendChild(textarea)
          textarea.select()
          const copied = options.document.execCommand?.('copy') ?? false
          textarea.remove()
          if (copied) {
            consoleLike.log('[SproutsDebug] 诊断信息已复制。')
            return true
          }
        } catch {
          // 继续走最后的日志回退
        }
      }
      consoleLike.log(`[SproutsDebug] 自动复制失败，请手动复制以下 JSON：\n${text}`)
      return false
    }
  }
}

export const sproutsDebug = createSproutsDebugController(browserOptions())

export function recordSproutsDebug(event: string, payload: unknown) {
  sproutsDebug.record(event, payload)
}

function readEnabled(storage?: StorageLike) {
  try {
    return storage?.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function clonePayload(payload: unknown) {
  try {
    return JSON.parse(JSON.stringify(payload)) as unknown
  } catch {
    return String(payload)
  }
}

function browserOptions(): ControllerOptions {
  if (typeof window === 'undefined') return {}
  return {
    storage: window.localStorage,
    clipboard: window.navigator.clipboard,
    document: window.document
  }
}

declare global {
  interface Window {
    sproutsDebug?: SproutsDebugController
  }
}

if (typeof window !== 'undefined') window.sproutsDebug = sproutsDebug
