import type { PlayerSide } from '@/rules'

export const MIN_SPROUTS = 2
export const MAX_SPROUTS = 9
export const DEFAULT_SPROUTS = 3

export interface AiGameOptions {
  side: PlayerSide
  sprouts: number
}

type RouteQuery = Record<string, string | undefined> | undefined

export function parseAiGameQuery(query: RouteQuery): AiGameOptions {
  return {
    side: query?.side === 'white' ? 'white' : 'black',
    sprouts: clampSprouts(Number(query?.sprouts))
  }
}

function clampSprouts(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SPROUTS
  return Math.min(MAX_SPROUTS, Math.max(MIN_SPROUTS, Math.floor(value)))
}
