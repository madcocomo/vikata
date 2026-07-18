import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test, vi } from 'vitest'
import { createFrameScheduler } from '@/rendering'

const testFile = fileURLToPath(import.meta.url)
const projectRoot = resolve(dirname(testFile), '../..')

describe('board canvas helpers', () => {
  test('draws against the canvas inside the mounted mini-program component', () => {
    const source = readFileSync(resolve(projectRoot, 'src/rendering/components/BoardCanvas.vue'), 'utf8')
    expect(source).toContain('const componentInstance = getCurrentInstance()')
    expect(source).toContain('componentInstance?.proxy?.$nextTick(renderBoard)')
    expect(source).toContain("uni.createCanvasContext('sprouts-board', componentInstance)")
  })

  test('coalesces repeated draw requests into one animation frame', () => {
    const frames: Array<() => void> = []
    const draw = vi.fn()
    const schedule = createFrameScheduler((callback) => { frames.push(callback); return frames.length }, draw)

    schedule()
    schedule()
    schedule()
    expect(frames).toHaveLength(1)
    frames[0]()
    expect(draw).toHaveBeenCalledTimes(1)
    schedule()
    expect(frames).toHaveLength(2)
  })

  test('lets uni-app handle H5 device-pixel scaling exactly once', () => {
    const source = readFileSync(resolve(projectRoot, 'src/rendering/components/BoardCanvas.vue'), 'utf8')
    expect(source).not.toContain('ctx.scale?.(')
  })

  test('uses a shallow scene watcher instead of a deep first-frame watcher', () => {
    const source = readFileSync(resolve(projectRoot, 'src/rendering/components/BoardCanvas.vue'), 'utf8')
    expect(source).not.toContain("watch(() => props.scene, drawBoard, { deep: true })")
    expect(source).toContain('requestLayoutFrame(fitToContent)')
  })

  test('records raw, adjusted, and submitted drafts for optional console diagnostics', () => {
    const source = readFileSync(resolve(projectRoot, 'src/rendering/components/BoardCanvas.vue'), 'utf8')
    expect(source).toContain("recordSproutsDebug('draft-prepared'")
    expect(source).toContain('rawDraft')
    expect(source).toContain('adjustedDraft')
    expect(source).toContain('submittedDraft')
  })

  test('silently ignores zero-length extensions after snapping to the target', () => {
    const source = readFileSync(resolve(projectRoot, 'src/rendering/components/BoardCanvas.vue'), 'utf8')
    expect(source).toMatch(/import \{[^}]*pointsEqual[^}]*\} from '@\/rules'/)
    expect(source).toMatch(/if \(pointsEqual\(sampled\.value\[sampled\.value\.length - 1\], targetPoint\)\) return/)
  })

  test('fits an empty board with generous padding so initial sprouts sit near the center', () => {
    const source = readFileSync(resolve(projectRoot, 'src/rendering/components/BoardCanvas.vue'), 'utf8')
    expect(source).toContain('contentFitPadding')
    expect(source).toMatch(/fitCamera\(points, viewport\.value, contentFitPadding\(viewport\.value, props\.scene\.edges\.length > 0\)\)/)
  })
})
