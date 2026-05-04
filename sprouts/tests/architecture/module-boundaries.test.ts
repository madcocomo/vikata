import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'

const testFile = fileURLToPath(import.meta.url)
const projectRoot = resolve(dirname(testFile), '../..')

async function loadImportGraphModule() {
  return import('./support/importGraph').catch(() => null)
}

describe('architecture import graph helper', () => {
  test('scanImportGraph resolves TypeScript and Vue import edges', async () => {
    const helpers = await loadImportGraphModule()
    expect(helpers?.scanImportGraph).toBeTypeOf('function')
    if (!helpers?.scanImportGraph) return

    const fixtureRoot = mkdtempSync(join(tmpdir(), 'sprouts-arch-'))
    const srcRoot = join(fixtureRoot, 'src')
    mkdirSync(srcRoot, { recursive: true })
    writeFileSync(join(srcRoot, 'alpha.ts'), "import { beta } from './beta'\nimport Widget from './widget.vue'\nexport const alpha = beta + 1\n")
    writeFileSync(join(srcRoot, 'beta.ts'), 'export const beta = 1\n')
    writeFileSync(join(srcRoot, 'widget.vue'), `<script setup lang=\"ts\">\nimport { beta } from './beta'\nvoid beta\n</script>\n`)

    try {
      const graph = helpers.scanImportGraph(srcRoot, { projectRoot: fixtureRoot })
      expect(graph.files).toEqual(expect.arrayContaining(['src/alpha.ts', 'src/beta.ts', 'src/widget.vue']))
      expect(graph.edges).toEqual(expect.arrayContaining([
        expect.objectContaining({ from: 'src/alpha.ts', specifier: './beta', resolved: 'src/beta.ts', external: false }),
        expect.objectContaining({ from: 'src/alpha.ts', specifier: './widget.vue', resolved: 'src/widget.vue', external: false }),
        expect.objectContaining({ from: 'src/widget.vue', specifier: './beta', resolved: 'src/beta.ts', external: false })
      ]))
    } finally {
      rmSync(fixtureRoot, { recursive: true, force: true })
    }
  })
})

describe('module boundaries', () => {
  test('new module shells exist under src/', async () => {
    expect(existsSync(join(projectRoot, 'src/rules'))).toBe(true)
    expect(existsSync(join(projectRoot, 'src/rendering'))).toBe(true)
    expect(existsSync(join(projectRoot, 'src/interaction'))).toBe(true)
  })

  test('rules, rendering, and interaction follow the allowed dependency direction', async () => {
    const helpers = await loadImportGraphModule()
    expect(helpers?.scanImportGraph).toBeTypeOf('function')
    if (!helpers?.scanImportGraph) return

    const modules = [
      { name: 'rules', dir: 'src/rules', forbiddenPrefixes: ['src/rendering/', 'src/interaction/', 'src/app/'] },
      { name: 'rendering', dir: 'src/rendering', forbiddenPrefixes: ['src/interaction/', 'src/app/', 'src/stores/', 'src/services/'] },
      { name: 'interaction', dir: 'src/interaction', forbiddenPrefixes: ['src/rendering/', 'src/app/'] }
    ]

    for (const module of modules) {
      const absoluteDir = join(projectRoot, module.dir)
      expect(existsSync(absoluteDir), `${module.name} directory should exist`).toBe(true)
      if (!existsSync(absoluteDir)) continue
      const graph = helpers.scanImportGraph(absoluteDir, { projectRoot })
      const offenders = graph.edges.filter((edge) => {
        const resolved = edge.resolved
        return resolved !== null && module.forbiddenPrefixes.some((prefix) => resolved.startsWith(prefix))
      })
      expect(offenders, `${module.name} imported forbidden internals:\n${offenders.map((edge) => `${edge.from} -> ${edge.resolved} (${edge.specifier})`).join('\n')}`).toEqual([])
    }
  })

  test('app files import only app internals or public module entrypoints', async () => {
    const helpers = await loadImportGraphModule()
    expect(helpers?.scanImportGraph).toBeTypeOf('function')
    const appDir = join(projectRoot, 'src/app')
    expect(existsSync(appDir)).toBe(true)
    if (!helpers?.scanImportGraph || !existsSync(appDir)) return

    const graph = helpers.scanImportGraph(appDir, { projectRoot })
    const allowedPublicTargets = new Set([
      'src/rules/index.ts',
      'src/rendering/index.ts',
      'src/interaction/index.ts'
    ])
    const offenders = graph.edges.filter((edge) => {
      if (!edge.resolved) return false
      if (edge.resolved.startsWith('src/app/')) return false
      return !allowedPublicTargets.has(edge.resolved)
    })

    expect(offenders, `app imported non-public internals:\n${offenders.map((edge) => `${edge.from} -> ${edge.resolved} (${edge.specifier})`).join('\n')}`).toEqual([])
  })
})
