import { BOARD_HEIGHT, BOARD_WIDTH, NODE_CLEARANCE } from '../constants'
import { pointAtPolylineRatio, simplifyPolyline } from '../geometry/polyline'
import type { GameNode, GameState, LegalMoveCandidate, MoveDraft, Point } from '../models'
import { enumerateConnectablePairs } from '../topology/reachability'
import { validateMoveDraft } from './validation'

interface EndpointPair {
  from: GameNode
  to: GameNode
}

export function hasLegalMove(state: GameState) {
  const pairs = enumerateEndpointPairs(state)
  return { available: pairs.length > 0, candidate: findFirstLegalCandidate(state, pairs), checkedPairs: pairs.length }
}

export function findLegalMove(state: GameState): LegalMoveCandidate | null {
  return findFirstLegalCandidate(state, enumerateEndpointPairs(state))
}

export function enumerateEndpointPairs(state: GameState): EndpointPair[] {
  return enumerateConnectablePairs(state)
}

export function buildCandidateDrafts(state: GameState, from: GameNode, to: GameNode): MoveDraft[] {
  const paths = from.id === to.id ? selfLoopPaths(from) : directAndBentPaths(from.position, to.position)
  return paths.map((path) => toDraft(from, to, simplifyPolyline(path, 2)))
}

function findFirstLegalCandidate(state: GameState, pairs: EndpointPair[]) {
  for (const pair of pairs) {
    for (const draft of buildCandidateDrafts(state, pair.from, pair.to)) {
      if (validateMoveDraft(state, draft).ok) return toCandidate(draft, pair)
    }
  }
  return null
}

function toDraft(from: GameNode, to: GameNode, polyline: Point[]): MoveDraft {
  return {
    fromNodeId: from.id,
    toNodeId: to.id,
    polyline,
    sproutPoint: pointAtPolylineRatio(polyline, 0.5)
  }
}

function directAndBentPaths(from: Point, to: Point): Point[][] {
  const midX = (from.x + to.x) / 2
  const midY = (from.y + to.y) / 2
  const bend = Math.max(NODE_CLEARANCE * 4, Math.min(160, Math.abs(from.x - to.x) + 80))
  const edgeInset = NODE_CLEARANCE / 8
  return [
    [from, to],
    [from, { x: midX, y: clamp(midY - bend, 0, BOARD_HEIGHT) }, to],
    [from, { x: midX, y: clamp(midY + bend, 0, BOARD_HEIGHT) }, to],
    [from, { x: clamp(midX - bend, 0, BOARD_WIDTH), y: midY }, to],
    [from, { x: clamp(midX + bend, 0, BOARD_WIDTH), y: midY }, to],
    [from, { x: from.x, y: edgeInset }, { x: to.x, y: edgeInset }, to],
    [from, { x: from.x, y: BOARD_HEIGHT - edgeInset }, { x: to.x, y: BOARD_HEIGHT - edgeInset }, to],
    [from, { x: edgeInset, y: from.y }, { x: edgeInset, y: to.y }, to],
    [from, { x: BOARD_WIDTH - edgeInset, y: from.y }, { x: BOARD_WIDTH - edgeInset, y: to.y }, to]
  ]
}

function selfLoopPaths(node: GameNode): Point[][] {
  const p = node.position
  const radius = 88
  const y = p.y - radius > 0 ? p.y - radius : p.y + radius
  return [
    [p, { x: p.x - radius, y }, { x: p.x + radius, y }, p],
    [p, { x: p.x, y: clamp(p.y - radius * 1.4, 0, BOARD_HEIGHT) }, { x: p.x + radius, y: p.y }, p],
    [p, { x: p.x - radius, y: p.y }, { x: p.x, y: clamp(p.y + radius * 1.4, 0, BOARD_HEIGHT) }, p]
  ]
}

function toCandidate(draft: MoveDraft, pair: EndpointPair): LegalMoveCandidate {
  return { draft, path: draft.polyline, fromNodeId: pair.from.id, toNodeId: pair.to.id }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}
