import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { scanImportGraph } from '../architecture/support/importGraph'

const testFile = fileURLToPath(import.meta.url)
const projectRoot = resolve(dirname(testFile), '../..')

describe('app room flow wiring', () => {
  test('home and room host wrappers only point at app pages', () => {
    const homeGraph = scanImportGraph(join(projectRoot, 'src/pages/home'), { projectRoot })
    const roomGraph = scanImportGraph(join(projectRoot, 'src/pages/room'), { projectRoot })

    expect(homeGraph.edges).toEqual([
      expect.objectContaining({ from: 'src/pages/home/index.vue', resolved: 'src/app/pages/home/index.vue', external: false })
    ])
    expect(roomGraph.edges).toEqual([
      expect.objectContaining({ from: 'src/pages/room/index.vue', resolved: 'src/app/pages/room/index.vue', external: false })
    ])
  })

  test('app home and room pages import only app files plus public interaction/rendering APIs', () => {
    const homeGraph = scanImportGraph(join(projectRoot, 'src/app/pages/home'), { projectRoot })
    const roomGraph = scanImportGraph(join(projectRoot, 'src/app/pages/room'), { projectRoot })
    const allowed = new Set([
      'src/app/composables/aiGameQuery.ts',
      'src/app/stores/player.ts',
      'src/app/stores/session.ts',
      'src/interaction/index.ts',
      'src/rendering/index.ts'
    ])

    const offenders = [...homeGraph.edges, ...roomGraph.edges].filter((edge) => edge.resolved && !allowed.has(edge.resolved))
    expect(offenders).toEqual([])
  })
})
