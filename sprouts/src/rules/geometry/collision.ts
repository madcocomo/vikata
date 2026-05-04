import { NODE_CLEARANCE } from '../constants'
import type { GameNode, Point } from '../models'
import { pointToSegmentDistance } from './math'

export function polylineTouchesNode(polyline: Point[], node: GameNode, ignoredNodeIds: string[] = []): boolean {
  if (ignoredNodeIds.includes(node.id)) return false
  return polyline.slice(1).some((point, index) => pointToSegmentDistance(node.position, polyline[index], point) <= NODE_CLEARANCE)
}

export function polylineTouchesAnyNode(polyline: Point[], nodes: GameNode[], ignoredNodeIds: string[] = []): GameNode | null {
  return nodes.find((node) => polylineTouchesNode(polyline, node, ignoredNodeIds)) ?? null
}
