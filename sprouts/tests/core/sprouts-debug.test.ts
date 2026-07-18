import { describe, expect, test, vi } from 'vitest'
import { createSproutsDebugController } from '@/debug/sproutsDebug'

describe('sprouts console debug controller', () => {
  test('is disabled by default and records only while enabled', () => {
    const consoleLike = { log: vi.fn(), groupCollapsed: vi.fn(), groupEnd: vi.fn() }
    const debug = createSproutsDebugController({ console: consoleLike })

    debug.record('ignored', { value: 1 })
    expect(debug.status()).toEqual({ enabled: false, recordCount: 0 })

    debug.enable()
    debug.record('move-validation', { ok: false })
    expect(debug.status()).toEqual({ enabled: true, recordCount: 1 })
    expect(JSON.parse(debug.dump()).records[0]).toMatchObject({
      event: 'move-validation',
      payload: { ok: false }
    })

    debug.disable()
    debug.record('ignored-again', { value: 2 })
    expect(debug.status()).toEqual({ enabled: false, recordCount: 1 })
  })

  test('copy falls back to a textarea selection when the clipboard API fails', async () => {
    const consoleLike = { log: vi.fn() }
    const textarea = { value: '', style: {} as Record<string, string>, select: vi.fn(), remove: vi.fn() }
    const documentLike = {
      createElement: vi.fn(() => textarea),
      body: { appendChild: vi.fn() },
      execCommand: vi.fn(() => true)
    }
    const debug = createSproutsDebugController({
      console: consoleLike,
      clipboard: { writeText: vi.fn(() => Promise.reject(new Error('denied'))) },
      document: documentLike
    })
    debug.enable()
    debug.record('move-validation', { ok: false })

    await expect(debug.copy()).resolves.toBe(true)
    expect(documentLike.execCommand).toHaveBeenCalledWith('copy')
    expect(textarea.value).toContain('move-validation')
    expect(textarea.remove).toHaveBeenCalled()
  })

  test('copy returns false and logs the dump when every mechanism fails', async () => {
    const consoleLike = { log: vi.fn() }
    const debug = createSproutsDebugController({
      console: consoleLike,
      clipboard: { writeText: vi.fn(() => Promise.reject(new Error('denied'))) }
    })
    debug.enable()
    debug.record('move-validation', { ok: false })

    await expect(debug.copy()).resolves.toBe(false)
    const calls = consoleLike.log.mock.calls
    const lastLog = calls[calls.length - 1]?.[0] as string
    expect(lastLog).toContain('手动复制')
    expect(lastLog).toContain('move-validation')
  })
})
