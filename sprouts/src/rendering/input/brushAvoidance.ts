import { distance, pointToSegmentDistance, type Point } from '@/rules'
import { classifySegmentRelation, pointOnSegment, pointsEqual } from '@/rules'
import { screenToWorld, worldToScreen } from '../camera/camera'
import type { CameraState, Viewport } from '../camera/types'
import type { BoardScene } from '../scene/types'

interface ScreenAdjustment {
  polylineIndex: number
  t: number
  pushDistance: number
}

/**
 * Apply one-time brush-avoidance to the polyline at save time.
 *
 * Detects positions where the polyline passes near (but does not intersect)
 * existing geometry and injects small avoidance bends so the saved path
 * appears visually separated from obstacles.  The adjusted polyline is
 * validated locally; if an adjustment would create a real intersection the
 * original polyline is returned instead.
 */
export function applyBrushAvoidance(
  polyline: Point[],
  scene: BoardScene,
  fromNodeId: string,
  toNodeId: string,
  camera: CameraState,
  viewport: Viewport,
  screenClearance: number
): Point[] {
  if (polyline.length < 2) return polyline

  const screenLine = polyline.map((p) => worldToScreen(p, camera, viewport))
  const obstacleNodes = scene.nodes
    .filter((n) => n.id !== fromNodeId && n.id !== toNodeId)
    .map((n) => worldToScreen(n.position, camera, viewport))
  const obstacleEdges = scene.edges.map((e) =>
    e.polyline.map((p) => worldToScreen(p, camera, viewport))
  )
  const screenObstacles = [...obstacleNodes, ...obstacleEdges.flat()]

  // Collect adjustments (segment index along polyline, t, push distance)
  const adjustments: ScreenAdjustment[] = []

  for (let i = 0; i < screenLine.length - 1; i++) {
    const segA = screenLine[i]
    const segB = screenLine[i + 1]

    for (const node of obstacleNodes) {
      const d = pointToSegmentDistance(node, segA, segB)
      if (d >= screenClearance || d <= 0) continue

      const param = projectionParam(node, segA, segB)
      if (param <= 0.01 || param >= 0.99) continue

      adjustments.push({ polylineIndex: i, t: param, pushDistance: screenClearance - d })
    }

    for (const edge of obstacleEdges) {
      for (let j = 0; j < edge.length - 1; j++) {
        const pair = segmentDistPair(segA, segB, edge[j], edge[j + 1])
        if (!pair || pair.dist >= screenClearance) continue
        if (pair.t1 <= 0.01 || pair.t1 >= 0.99) continue

        adjustments.push({ polylineIndex: i, t: pair.t1, pushDistance: screenClearance - pair.dist })
      }
    }
  }

  if (adjustments.length === 0) return polyline

  adjustments.sort((a, b) =>
    a.polylineIndex !== b.polylineIndex ? a.polylineIndex - b.polylineIndex : a.t - b.t
  )

  // Build adjusted world polyline by inserting avoidance points
  const worldResult = buildAdjustedPolyline(
    polyline,
    screenLine,
    adjustments,
    screenObstacles,
    camera,
    viewport
  )

  if (!isAdjustedPolylineValid(worldResult, scene, fromNodeId, toNodeId)) return polyline
  return worldResult
}

// -- helpers ----------------------------------------------------------------

function projectionParam(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const len2 = dx * dx + dy * dy
  if (len2 === 0) return 0
  return Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / len2))
}

interface SegmentDistPair {
  dist: number
  t1: number
  t2: number
}

function segmentDistPair(a: Point, b: Point, c: Point, d: Point): SegmentDistPair | null {
  const abx = b.x - a.x
  const aby = b.y - a.y
  const cdx = d.x - c.x
  const cdy = d.y - c.y
  const denom = abx * cdy - aby * cdx

  // Parallel / collinear – use endpoint distances
  if (Math.abs(denom) < 1e-12) {
    let best: SegmentDistPair | null = null
    for (const p of [a, b]) {
      const d2 = pointToSegmentDistance(p, c, d)
      if (d2 === 0) continue
      if (!best || d2 < best.dist) {
        best = { dist: d2, t1: p === a ? 0 : 1, t2: projectionParam(p, c, d) }
      }
    }
    for (const p of [c, d]) {
      const d2 = pointToSegmentDistance(p, a, b)
      if (d2 === 0) continue
      if (!best || d2 < best.dist) {
        best = { dist: d2, t1: projectionParam(p, a, b), t2: p === c ? 0 : 1 }
      }
    }
    return best
  }

  const acx = a.x - c.x
  const acy = a.y - c.y
  const t1 = (cdx * acy - cdy * acx) / denom
  const t2 = (abx * acy - aby * acx) / denom

  if (t1 < 0 || t1 > 1 || t2 < 0 || t2 > 1) return null

  const ix = a.x + t1 * abx
  const iy = a.y + t1 * aby
  // Segments intersect — zero distance, not a brush-by
  return { dist: 0, t1, t2 }
}

function buildAdjustedPolyline(
  worldLine: Point[],
  screenLine: Point[],
  adjustments: ScreenAdjustment[],
  screenObstacles: Point[],
  camera: CameraState,
  viewport: Viewport
): Point[] {
  const result: Point[] = [worldLine[0]]
  let adjIdx = 0

  for (let i = 0; i < worldLine.length - 1; i++) {
    const segAdjustments: ScreenAdjustment[] = []
    while (adjIdx < adjustments.length && adjustments[adjIdx].polylineIndex === i) {
      segAdjustments.push(adjustments[adjIdx])
      adjIdx++
    }

    if (segAdjustments.length === 0) {
      result.push(worldLine[i + 1])
      continue
    }

    // Merge overlapping adjustments on the same segment
    const merged = mergeAdjustments(segAdjustments)

    for (const adj of merged) {
      const screenRef = {
        x: screenLine[i].x + (screenLine[i + 1].x - screenLine[i].x) * adj.t,
        y: screenLine[i].y + (screenLine[i + 1].y - screenLine[i].y) * adj.t
      }

      const pushDir = pushDirection(screenRef, screenLine[i], screenLine[i + 1], screenObstacles)
      result.push(screenToWorld({
        x: screenRef.x + pushDir.x * adj.pushDistance,
        y: screenRef.y + pushDir.y * adj.pushDistance
      }, camera, viewport))
    }

    result.push(worldLine[i + 1])
  }

  return result
}

function mergeAdjustments(adjs: ScreenAdjustment[]): ScreenAdjustment[] {
  if (adjs.length <= 1) return adjs

  const merged: ScreenAdjustment[] = []
  let current = adjs[0]

  for (let i = 1; i < adjs.length; i++) {
    if (adjs[i].t - current.t < 0.05) {
      current = {
        polylineIndex: current.polylineIndex,
        t: (current.t + adjs[i].t) / 2,
        pushDistance: Math.max(current.pushDistance, adjs[i].pushDistance)
      }
    } else {
      merged.push(current)
      current = adjs[i]
    }
  }
  merged.push(current)
  return merged
}

/**
 * Compute a unit direction in screen space that moves away from the nearest obstacle.
 */
function pushDirection(
  screenRef: Point,
  segStart: Point,
  segEnd: Point,
  screenObstacles: Point[]
): Point {
  // Segment normal (perpendicular to the line direction, rotated 90° CW)
  const dx = segEnd.x - segStart.x
  const dy = segEnd.y - segStart.y
  const len = Math.hypot(dx, dy)
  const normal: Point = len > 0 ? { x: -dy / len, y: dx / len } : { x: 1, y: 0 }

  // Pick the side (normal or -normal) that points away from the nearest obstacle
  let bestSide = 1
  let bestGain = -Infinity

  for (const side of [1, -1]) {
    const pushed = {
      x: screenRef.x + normal.x * side,
      y: screenRef.y + normal.y * side
    }
    let minDist = Infinity
    for (const pt of screenObstacles) {
      const d = distance(pushed, pt)
      if (d < minDist) minDist = d
    }
    if (minDist > bestGain) {
      bestGain = minDist
      bestSide = side
    }
  }

  return { x: normal.x * bestSide, y: normal.y * bestSide }
}

/**
 * Lightweight check that the adjusted polyline doesn't introduce real
 * intersections.  Returns false if any interior portion crosses an edge.
 */
function isAdjustedPolylineValid(
  polyline: Point[],
  scene: BoardScene,
  fromNodeId: string,
  toNodeId: string
): boolean {
  // Self-intersections
  for (let i = 0; i < polyline.length - 1; i++) {
    for (let j = i + 2; j < polyline.length - 1; j++) {
      if (j === i + 1) continue
      const rel = classifySegmentRelation(polyline[i], polyline[i + 1], polyline[j], polyline[j + 1])
      if (rel !== 'disjoint' && rel !== 'endpoint-touch') return false
    }
  }

  // Edge intersections
  for (const edge of scene.edges) {
    for (let ei = 0; ei < edge.polyline.length - 1; ei++) {
      for (let pi = 0; pi < polyline.length - 1; pi++) {
        const rel = classifySegmentRelation(
          polyline[pi], polyline[pi + 1],
          edge.polyline[ei], edge.polyline[ei + 1]
        )
        if (rel === 'disjoint') continue
        if (rel === 'endpoint-touch') {
          // Allow at from/to segments touching incident edges
          if (pi === 0 && touchesNodeAtEndpoint(polyline[pi], edge.polyline[ei], edge.polyline[ei + 1], scene, fromNodeId)) continue
          if (pi === polyline.length - 2 && touchesNodeAtEndpoint(polyline[pi + 1], edge.polyline[ei], edge.polyline[ei + 1], scene, toNodeId)) continue
        }
        return false
      }
    }
  }

  // Interior node touches
  for (const node of scene.nodes) {
    if (node.id === fromNodeId || node.id === toNodeId) continue
    for (let i = 0; i < polyline.length - 1; i++) {
      if (
        pointOnSegment(node.position, polyline[i], polyline[i + 1]) &&
        !pointsEqual(node.position, polyline[i]) &&
        !pointsEqual(node.position, polyline[i + 1])
      ) return false
    }
  }

  return true
}

function touchesNodeAtEndpoint(
  endpoint: Point,
  edgeStart: Point,
  edgeEnd: Point,
  scene: BoardScene,
  nodeId: string
): boolean {
  const node = scene.nodes.find((n) => n.id === nodeId)
  if (!node) return false
  return (
    pointsEqual(endpoint, node.position) &&
    (pointsEqual(edgeStart, node.position) || pointsEqual(edgeEnd, node.position))
  )
}
