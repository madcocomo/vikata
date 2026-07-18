import { classifySegmentRelation, pointOnSegment, pointsEqual, type Point } from '@/rules'

interface DraftGeometry {
  nodes: Array<{ id: string, position: Point }>
  edges: Array<{ polyline: Point[] }>
}

export function isSafeDraftExtension(
  state: DraftGeometry,
  fromNodeId: string,
  sampled: Point[],
  candidate: Point,
  toNodeId?: string
): boolean {
  const start = sampled[sampled.length - 1]
  if (!start || pointsEqual(start, candidate)) return false
  if (touchesNode(state, fromNodeId, start, candidate, sampled.length === 1, toNodeId)) return false
  if (crossesEdges(state, fromNodeId, start, candidate, sampled.length === 1, toNodeId)) return false
  return !crossesDraft(sampled, start, candidate)
}

function touchesNode(
  state: DraftGeometry,
  fromNodeId: string,
  start: Point,
  end: Point,
  firstSegment: boolean,
  toNodeId?: string
) {
  return state.nodes.some((node) => pointOnSegment(node.position, start, end)
    && !(firstSegment && node.id === fromNodeId && pointsEqual(node.position, start))
    && !(toNodeId && node.id === toNodeId && pointsEqual(node.position, end)))
}

function crossesEdges(
  state: DraftGeometry,
  fromNodeId: string,
  start: Point,
  end: Point,
  firstSegment: boolean,
  toNodeId?: string
) {
  const from = state.nodes.find((node) => node.id === fromNodeId)
  const to = toNodeId ? state.nodes.find((node) => node.id === toNodeId) : undefined
  return state.edges.some((edge) => edge.polyline.slice(1).some((edgeEnd, index) => {
    const relation = classifySegmentRelation(start, end, edge.polyline[index], edgeEnd)
    if (relation === 'disjoint') return false
    // First segment may touch existing edges incident to the start node
    if (firstSegment && relation === 'endpoint-touch' && from && pointsEqual(start, from.position)
      && (pointsEqual(edge.polyline[index], from.position) || pointsEqual(edgeEnd, from.position))) return false
    // Last segment may touch existing edges incident to the intended target node
    if (to && relation === 'endpoint-touch' && pointsEqual(end, to.position)
      && (pointsEqual(edge.polyline[index], to.position) || pointsEqual(edgeEnd, to.position))) return false
    return true
  }))
}

function crossesDraft(sampled: Point[], start: Point, end: Point) {
  for (let index = 1; index < sampled.length - 1; index++) {
    if (classifySegmentRelation(start, end, sampled[index - 1], sampled[index]) !== 'disjoint') return true
  }
  return false
}
