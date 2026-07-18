import type { GameNode, Point } from '../models'
import { pointOnSegment } from './predicates'

export function polylineTouchesNode(polyline: Point[], node: GameNode, ignoredNodeIds: string[] = []): boolean {
  if (ignoredNodeIds.includes(node.id)) return false
  return polyline.slice(1).some((point, index) => pointOnSegment(node.position, polyline[index], point))
}

export function polylineTouchesAnyNode(polyline: Point[], nodes: GameNode[], ignoredNodeIds: string[] = []): GameNode | null {
  return nodes.find((node) => polylineTouchesNode(polyline, node, ignoredNodeIds)) ?? null
}
