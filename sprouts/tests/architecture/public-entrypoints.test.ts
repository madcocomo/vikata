import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'

const testFile = fileURLToPath(import.meta.url)
const projectRoot = resolve(dirname(testFile), '../..')

const publicEntrypoints = [
  'src/rules/index.ts',
  'src/rendering/index.ts',
  'src/interaction/index.ts',
  'src/interaction/contracts/index.ts'
]

describe('public entrypoints', () => {
  test.each(publicEntrypoints)('%s exists', (file) => {
    expect(existsSync(join(projectRoot, file))).toBe(true)
  })

  test('public module aliases can be imported', async () => {
    const modules = await Promise.all([
      import('@/rules').catch(() => null),
      import('@/rendering').catch(() => null),
      import('@/interaction').catch(() => null),
      import('@/interaction/contracts').catch(() => null)
    ])

    expect(modules.every((entry) => entry !== null)).toBe(true)
  })
})
