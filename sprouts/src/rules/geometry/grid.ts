import { BOARD_HEIGHT, BOARD_MARGIN, BOARD_WIDTH, GRID_CELL_SIZE, GRID_SEARCH_LIMIT, NODE_CLEARANCE, STROKE_CLEARANCE } from '../constants'
import type { GameNode, GameState, Point } from '../models'
import { pointToSegmentDistance } from './math'

interface Cell {
  x: number
  y: number
}

export function findGridPath(state: GameState, from: GameNode, to: GameNode): Point[] | null {
  if (from.id === to.id) return null
  const start = toCell(from.position)
  const goal = toCell(to.position)
  const queue: Cell[] = [start]
  const previous = new Map<string, string | null>([[key(start), null]])
  for (let cursor = 0; cursor < queue.length && cursor < GRID_SEARCH_LIMIT; cursor++) {
    const current = queue[cursor]
    if (key(current) === key(goal)) return cellsToPath(previous, current, from.position, to.position)
    for (const next of neighbors(current)) {
      const nextKey = key(next)
      if (previous.has(nextKey) || isBlocked(state, next, [from.id, to.id])) continue
      previous.set(nextKey, key(current))
      queue.push(next)
    }
  }
  return null
}

function isBlocked(state: GameState, cell: Cell, ignoredNodeIds: string[]): boolean {
  const point = fromCell(cell)
  if (point.x < BOARD_MARGIN || point.y < BOARD_MARGIN || point.x > BOARD_WIDTH - BOARD_MARGIN || point.y > BOARD_HEIGHT - BOARD_MARGIN) return true
  if (state.nodes.some((node) => !ignoredNodeIds.includes(node.id) && pointToSegmentDistance(node.position, point, point) <= NODE_CLEARANCE)) return true
  return state.strokes.some((stroke) => stroke.polyline.slice(1).some((pointB, index) => pointToSegmentDistance(point, stroke.polyline[index], pointB) <= STROKE_CLEARANCE))
}

function cellsToPath(previous: Map<string, string | null>, goal: Cell, from: Point, to: Point): Point[] {
  const reversed: Point[] = []
  let current: string | null = key(goal)
  while (current) {
    reversed.push(fromCell(parseKey(current)))
    current = previous.get(current) ?? null
  }
  return [from, ...reversed.reverse(), to]
}

function neighbors(cell: Cell): Cell[] {
  return [
    { x: cell.x + 1, y: cell.y }, { x: cell.x - 1, y: cell.y },
    { x: cell.x, y: cell.y + 1 }, { x: cell.x, y: cell.y - 1 }
  ]
}

function toCell(point: Point): Cell {
  return { x: Math.round(point.x / GRID_CELL_SIZE), y: Math.round(point.y / GRID_CELL_SIZE) }
}

function fromCell(cell: Cell): Point {
  return { x: cell.x * GRID_CELL_SIZE, y: cell.y * GRID_CELL_SIZE }
}

function key(cell: Cell): string {
  return `${cell.x},${cell.y}`
}

function parseKey(value: string): Cell {
  const [x, y] = value.split(',').map(Number)
  return { x, y }
}
