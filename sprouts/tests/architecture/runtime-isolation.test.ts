import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'

const testFile = fileURLToPath(import.meta.url)
const projectRoot = resolve(dirname(testFile), '../..')
const rulesDir = join(projectRoot, 'src/rules')
const bannedImportSpecifiers = [/^vue$/, /^pinia$/, /^@dcloudio\//]
const bannedRuntimeTokens = ['wx.', 'uni.', 'cloudbase', 'createSSRApp', 'defineStore']

async function loadImportGraphModule() {
  return import('./support/importGraph').catch(() => null)
}

describe('rules runtime isolation', () => {
  test('rules module exists and is importable', async () => {
    expect(existsSync(rulesDir)).toBe(true)
    const rules = await import('@/rules').catch(() => null)
    expect(rules).not.toBeNull()
  })

  test('rules module does not import app/runtime frameworks', async () => {
    const helpers = await loadImportGraphModule()
    expect(helpers?.scanImportGraph).toBeTypeOf('function')
    expect(existsSync(rulesDir)).toBe(true)
    if (!helpers?.scanImportGraph || !existsSync(rulesDir)) return

    const graph = helpers.scanImportGraph(rulesDir, { projectRoot })
    const offendingImports = graph.edges.filter((edge) => bannedImportSpecifiers.some((pattern) => pattern.test(edge.specifier)))
    expect(offendingImports).toEqual([])

    const offendingFiles = graph.files.filter((file) => {
      const source = readFileSync(join(projectRoot, file), 'utf8')
      return bannedRuntimeTokens.some((token) => source.includes(token))
    })
    expect(offendingFiles).toEqual([])
  })
})
