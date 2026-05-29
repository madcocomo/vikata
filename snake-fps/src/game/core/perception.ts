import { DEFAULT_GRID_SIZE } from './constants';
import type { Direction, GridPosition, GridSize, SnakeGameState } from './types';

export const DEFAULT_FORWARD_PREDICTION_STEPS = 5;
export const DEFAULT_MINIMAP_WINDOW = {
  forward: 6,
  side: 3,
  rear: 1,
} as const;

export interface LocalRadarPoint {
  forward: number;
  right: number;
}

export type MinimapEdge = 'front' | 'right' | 'rear' | 'left';

export interface MinimapCell {
  world: GridPosition;
  local: LocalRadarPoint;
  edges: MinimapEdge[];
}

export interface MinimapSnapshot {
  heading: Direction;
  window: {
    forward: number;
    side: number;
    rear: number;
  };
  head: LocalRadarPoint;
  body: LocalRadarPoint[];
  food: LocalRadarPoint | null;
  cells: MinimapCell[];
}

export interface ForwardPredictionOptions {
  gridSize?: GridSize;
  maxSteps?: number;
}

export interface MinimapSnapshotOptions {
  gridSize?: GridSize;
  forward?: number;
  side?: number;
  rear?: number;
}

export function buildForwardPrediction(
  state: SnakeGameState,
  options: ForwardPredictionOptions = {},
): GridPosition[] {
  const head = state.snake[0];

  if (!head) {
    return [];
  }

  const gridSize = options.gridSize ?? DEFAULT_GRID_SIZE;
  const maxSteps = options.maxSteps ?? DEFAULT_FORWARD_PREDICTION_STEPS;
  const occupied = new Set(state.snake.slice(1).map(toKey));
  const prediction: GridPosition[] = [];
  let current = head;

  for (let step = 0; step < maxSteps; step += 1) {
    current = stepForward(current, state.direction);

    if (!isInsideGrid(current, gridSize) || occupied.has(toKey(current))) {
      break;
    }

    prediction.push({ ...current });
  }

  return prediction;
}

export function buildMinimapSnapshot(
  state: SnakeGameState,
  options: MinimapSnapshotOptions = {},
): MinimapSnapshot {
  const head = state.snake[0];
  const window = resolveWindow(options);

  if (!head) {
    return {
      heading: state.direction,
      window,
      head: { forward: 0, right: 0 },
      body: [],
      food: null,
      cells: [],
    };
  }

  const gridSize = options.gridSize ?? DEFAULT_GRID_SIZE;
  const cells: MinimapCell[] = [];

  for (let y = 0; y < gridSize.height; y += 1) {
    for (let x = 0; x < gridSize.width; x += 1) {
      const world = { x, y };
      const local = toLocalRadarPoint(head, world, state.direction);

      if (!isVisibleInWindow(local, window)) {
        continue;
      }

      cells.push({
        world,
        local,
        edges: getBoundaryEdges(world, gridSize, state.direction),
      });
    }
  }

  return {
    heading: state.direction,
    window,
    head: { forward: 0, right: 0 },
    body: state.snake.slice(1)
      .map((segment) => toLocalRadarPoint(head, segment, state.direction))
      .filter((point) => isVisibleInWindow(point, window)),
    food: getVisibleFood(head, state, window),
    cells,
  };
}

function getVisibleFood(
  head: GridPosition,
  state: SnakeGameState,
  window: MinimapSnapshot['window'],
): LocalRadarPoint | null {
  if (!state.food) {
    return null;
  }

  const point = toLocalRadarPoint(head, state.food, state.direction);
  return isVisibleInWindow(point, window) ? point : null;
}

function resolveWindow(options: MinimapSnapshotOptions): MinimapSnapshot['window'] {
  return {
    forward: options.forward ?? DEFAULT_MINIMAP_WINDOW.forward,
    side: options.side ?? DEFAULT_MINIMAP_WINDOW.side,
    rear: options.rear ?? DEFAULT_MINIMAP_WINDOW.rear,
  };
}

function toLocalRadarPoint(
  origin: GridPosition,
  target: GridPosition,
  direction: Direction,
): LocalRadarPoint {
  const deltaX = target.x - origin.x;
  const deltaY = target.y - origin.y;

  switch (direction) {
    case 'north':
      return createLocalRadarPoint(-deltaY, deltaX);
    case 'east':
      return createLocalRadarPoint(deltaX, deltaY);
    case 'south':
      return createLocalRadarPoint(deltaY, -deltaX);
    case 'west':
      return createLocalRadarPoint(-deltaX, -deltaY);
  }
}

function createLocalRadarPoint(forward: number, right: number): LocalRadarPoint {
  return {
    forward: normalizeZero(forward),
    right: normalizeZero(right),
  };
}

function isVisibleInWindow(
  point: LocalRadarPoint,
  window: MinimapSnapshot['window'],
): boolean {
  if (point.forward > window.forward || point.forward < -window.rear) {
    return false;
  }

  const sideRadius = window.side + 0.5;

  if (point.forward >= 0) {
    const normalizedForward = point.forward / (window.forward + 0.5);
    const normalizedRight = point.right / sideRadius;
    return normalizedForward ** 2 + normalizedRight ** 2 <= 1;
  }

  const normalizedRear = point.forward / (window.rear + 0.5);
  const normalizedRight = point.right / Math.min(sideRadius, window.rear + 0.5);
  return normalizedRear ** 2 + normalizedRight ** 2 <= 1;
}

function getBoundaryEdges(
  position: GridPosition,
  gridSize: GridSize,
  heading: Direction,
): MinimapEdge[] {
  const edges: MinimapEdge[] = [];

  if (position.y === 0) {
    edges.push(toMinimapEdge('north', heading));
  }

  if (position.x === gridSize.width - 1) {
    edges.push(toMinimapEdge('east', heading));
  }

  if (position.y === gridSize.height - 1) {
    edges.push(toMinimapEdge('south', heading));
  }

  if (position.x === 0) {
    edges.push(toMinimapEdge('west', heading));
  }

  return edges;
}

function toMinimapEdge(edgeDirection: Direction, heading: Direction): MinimapEdge {
  const headingIndex = DIRECTION_ORDER.indexOf(heading);
  const edgeIndex = DIRECTION_ORDER.indexOf(edgeDirection);
  const relativeIndex = (edgeIndex - headingIndex + DIRECTION_ORDER.length) % DIRECTION_ORDER.length;

  return LOCAL_EDGE_ORDER[relativeIndex] ?? 'front';
}

function stepForward(position: GridPosition, direction: Direction): GridPosition {
  switch (direction) {
    case 'north':
      return { x: position.x, y: position.y - 1 };
    case 'east':
      return { x: position.x + 1, y: position.y };
    case 'south':
      return { x: position.x, y: position.y + 1 };
    case 'west':
      return { x: position.x - 1, y: position.y };
  }
}

function isInsideGrid(position: GridPosition, gridSize: GridSize): boolean {
  return (
    position.x >= 0 &&
    position.x < gridSize.width &&
    position.y >= 0 &&
    position.y < gridSize.height
  );
}

function toKey(position: GridPosition): string {
  return `${position.x}:${position.y}`;
}

function normalizeZero(value: number): number {
  return value === 0 ? 0 : value;
}

const DIRECTION_ORDER: Direction[] = ['north', 'east', 'south', 'west'];
const LOCAL_EDGE_ORDER: MinimapEdge[] = ['front', 'right', 'rear', 'left'];
