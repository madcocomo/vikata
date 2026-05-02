import { BOARD_HEIGHT, BOARD_WIDTH, NODE_CLEARANCE } from '../constants'
import { findGridPath } from '../geometry/grid'
import { pointAtPolylineRatio, simplifyPolyline } from '../geometry/polyline'
import type { GameNode, GameState, LegalMoveCandidate, MoveDraft, Point } from '../models'
import { canUseEndpoints, remainingDegree } from './degree'
import { validateMoveDraft } from './validation'

interface EndpointPair {
  from: GameNode
  to: GameNode
}

export function hasLegalMove(state: GameState) {
  const candidate = findLegalMove(state)
  return { available: candidate !== null, candidate, checkedPairs: enumerateEndpointPairs(state).length }
}

export function findLegalMove(state: GameState): LegalMoveCandidate | null {
  for (const pair of enumerateEndpointPairs(state)) {
    const candidate = firstValidCandidate(state, pair)
    if (candidate) return candidate
  }
  return null
}

export function enumerateEndpointPairs(state: GameState): EndpointPair[] {
  const live = state.nodes.filter((node) => remainingDegree(node) > 0)
  const pairs: EndpointPair[] = []
  for (let i = 0; i < live.length; i++) {
    if (remainingDegree(live[i]) >= 2) pairs.push({ from: live[i], to: live[i] })
    for (let j = i + 1; j < live.length; j++) {
      if (canUseEndpoints(live[i], live[j])) pairs.push({ from: live[i], to: live[j] })
    }
  }
  return pairs
}

export function buildCandidateDrafts(state: GameState, from: GameNode, to: GameNode): MoveDraft[] {
  const paths = from.id === to.id ? selfLoopPaths(from) : normalPaths(state, from, to)
  return paths.map((path) => {
    const polyline = simplifyPolyline(path, 2)
    return {
      fromNodeId: from.id,
      toNodeId: to.id,
      polyline,
      sproutPoint: pointAtPolylineRatio(polyline, 0.5)
    }
  })
}

function firstValidCandidate(state: GameState, pair: EndpointPair): LegalMoveCandidate | null {
  for (const draft of buildCandidateDrafts(state, pair.from, pair.to)) {
    if (validateMoveDraft(state, draft).ok) return toCandidate(draft, pair)
  }
  return null
}

function normalPaths(state: GameState, from: GameNode, to: GameNode): Point[][] {
  const direct = directAndBentPaths(from.position, to.position)
  const grid = findGridPath(state, from, to)
  return grid ? [...direct, grid] : direct
}

function directAndBentPaths(from: Point, to: Point): Point[][] {
  const midX = (from.x + to.x) / 2
  const midY = (from.y + to.y) / 2
  const bend = Math.max(NODE_CLEARANCE * 4, Math.min(160, Math.abs(from.x - to.x) + 80))
  return [
    [from, to],
    [from, { x: midX, y: clamp(midY - bend, 40, BOARD_HEIGHT - 40) }, to],
    [from, { x: midX, y: clamp(midY + bend, 40, BOARD_HEIGHT - 40) }, to],
    [from, { x: clamp(midX - bend, 40, BOARD_WIDTH - 40), y: midY }, to],
    [from, { x: clamp(midX + bend, 40, BOARD_WIDTH - 40), y: midY }, to]
  ]
}

function selfLoopPaths(node: GameNode): Point[][] {
  const p = node.position
  const radius = 88
  const y = p.y - radius > 40 ? p.y - radius : p.y + radius
  return [
    [p, { x: p.x - radius, y }, { x: p.x + radius, y }, p],
    [p, { x: p.x, y: clamp(p.y - radius * 1.4, 40, BOARD_HEIGHT - 40) }, { x: p.x + radius, y: p.y }, p],
    [p, { x: p.x - radius, y: p.y }, { x: p.x, y: clamp(p.y + radius * 1.4, 40, BOARD_HEIGHT - 40) }, p]
  ]
}

function toCandidate(draft: MoveDraft, pair: EndpointPair): LegalMoveCandidate {
  return { draft, path: draft.polyline, fromNodeId: pair.from.id, toNodeId: pair.to.id }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}
