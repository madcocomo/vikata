import { describe, expect, test } from 'vitest'
import { parseAiGameQuery } from '@/app/composables/aiGameQuery'

describe('parseAiGameQuery', () => {
  test('defaults to human black with three sprouts', () => {
    expect(parseAiGameQuery(undefined)).toEqual({ side: 'black', sprouts: 3 })
    expect(parseAiGameQuery({})).toEqual({ side: 'black', sprouts: 3 })
  })

  test('parses side and sprout count from the route query', () => {
    expect(parseAiGameQuery({ mode: 'ai', side: 'white', sprouts: '5' })).toEqual({ side: 'white', sprouts: 5 })
  })

  test('clamps and sanitizes invalid values', () => {
    expect(parseAiGameQuery({ side: 'nobody', sprouts: 'abc' })).toEqual({ side: 'black', sprouts: 3 })
    expect(parseAiGameQuery({ sprouts: '99' }).sprouts).toBe(9)
    expect(parseAiGameQuery({ sprouts: '0' }).sprouts).toBe(2)
    expect(parseAiGameQuery({ sprouts: '4.7' }).sprouts).toBe(4)
  })
})
