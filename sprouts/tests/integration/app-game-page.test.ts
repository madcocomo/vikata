import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { scanImportGraph } from '../architecture/support/importGraph'

const testFile = fileURLToPath(import.meta.url)
const projectRoot = resolve(dirname(testFile), '../..')

describe('app game page wiring', () => {
  test('game host wrapper only points at the app page implementation', () => {
    const graph = scanImportGraph(join(projectRoot, 'src/pages/game'), { projectRoot })
    expect(graph.edges).toEqual([
      expect.objectContaining({ from: 'src/pages/game/index.vue', resolved: 'src/app/pages/game/index.vue', external: false })
    ])
  })

  test('app game page uses only app files plus public rendering/rules APIs', () => {
    const graph = scanImportGraph(join(projectRoot, 'src/app/pages/game'), { projectRoot })
    const allowed = new Set([
      'src/app/composables/aiGameQuery.ts',
      'src/app/composables/useBoardDraft.ts',
      'src/app/stores/session.ts',
      'src/rendering/index.ts',
      'src/rules/index.ts'
    ])
    const offenders = graph.edges.filter((edge) => edge.resolved && !allowed.has(edge.resolved))
    expect(offenders).toEqual([])
  })
})
