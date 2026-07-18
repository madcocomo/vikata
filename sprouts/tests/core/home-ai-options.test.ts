import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'

const projectRoot = resolve(__dirname, '../..')

describe('home page AI game options', () => {
  const source = readFileSync(resolve(projectRoot, 'src/app/pages/home/index.vue'), 'utf8')

  test('offers a sprout count stepper bounded from 2 to 9', () => {
    expect(source).toContain('初始芽点')
    expect(source).toMatch(/sprouts\.value\s*=\s*Math\.max\(\s*MIN_SPROUTS/)
    expect(source).toMatch(/sprouts\.value\s*=\s*Math\.min\(\s*MAX_SPROUTS/)
    expect(source).toContain('MIN_SPROUTS')
    expect(source).toContain('MAX_SPROUTS')
  })

  test('offers a first-move choice between human and AI', () => {
    expect(source).toContain('我先手')
    expect(source).toContain('AI 先手')
  })

  test('navigates with side and sprout query params instead of creating the session early', () => {
    expect(source).toContain('mode=ai&side=')
    expect(source).toContain('sprouts=')
    expect(source).not.toContain('sessionStore.startLocalAiGame')
  })
})

describe('game page AI query wiring', () => {
  const source = readFileSync(resolve(projectRoot, 'src/app/pages/game/index.vue'), 'utf8')

  test('starts the local session from the parsed route query', () => {
    expect(source).toContain('parseAiGameQuery')
    expect(source).toMatch(/startLocalAiGame\(\s*\w+\.side,\s*\w+\.sprouts\s*\)/)
  })
})
