import type { GameState } from '../models'
import { enumerateConnectablePairs } from '../topology/reachability'

export function hasLegalMove(state: GameState) {
  const pairs = enumerateConnectablePairs(state)
  return { available: pairs.length > 0, checkedPairs: pairs.length }
}

export { enumerateConnectablePairs }
export const enumerateEndpointPairs = enumerateConnectablePairs
