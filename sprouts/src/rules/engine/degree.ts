import { MAX_NODE_DEGREE } from '../constants'
import type { GameNode } from '../models'

export function remainingDegree(node: GameNode): number {
  return Math.max(0, MAX_NODE_DEGREE - node.degree)
}

export function canUseEndpoints(from: GameNode, to: GameNode): boolean {
  if (from.id === to.id) return remainingDegree(from) >= 2
  return remainingDegree(from) >= 1 && remainingDegree(to) >= 1
}

export function endpointDegreeDelta(fromId: string, toId: string, nodeId: string): number {
  if (fromId === toId && fromId === nodeId) return 2
  return Number(fromId === nodeId) + Number(toId === nodeId)
}
