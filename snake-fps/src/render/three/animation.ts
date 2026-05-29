import type { Direction, GridPosition, SnakeGameState } from '../../game/core/types';

export interface RenderFrameOptions {
  predictionPath?: GridPosition[];
}

export interface RenderPoint {
  x: number;
  y: number;
}

export interface RenderFrame {
  snake: RenderPoint[];
  food: RenderPoint | null;
  headingAngle: number;
  status: SnakeGameState['status'];
  predictionPath: RenderPoint[];
}

export function buildRenderFrame(
  previousState: SnakeGameState,
  currentState: SnakeGameState,
  alpha: number,
  options: RenderFrameOptions = {},
): RenderFrame {
  return {
    snake: interpolateSnake(previousState, currentState, alpha),
    food: currentState.food ? { ...currentState.food } : null,
    headingAngle: interpolateAngle(
      directionToAngle(previousState.direction),
      directionToAngle(currentState.direction),
      alpha,
    ),
    status: currentState.status,
    predictionPath: currentState.status === 'dead'
      ? []
      : options.predictionPath?.map((point) => ({ ...point })) ?? [],
  };
}

export function getRenderAlpha(accumulatorMs: number, tickMs: number): number {
  if (tickMs <= 0) {
    return 1;
  }

  return clamp(accumulatorMs / tickMs, 0, 1);
}

function interpolateSnake(
  previousState: SnakeGameState,
  currentState: SnakeGameState,
  alpha: number,
): RenderPoint[] {
  return currentState.snake.map((segment, index) => {
    const previousSegment = getPreviousSegment(previousState.snake, index);
    return interpolatePoint(previousSegment ?? segment, segment, alpha);
  });
}

function getPreviousSegment(
  previousSnake: GridPosition[],
  currentIndex: number,
): GridPosition | null {
  if (previousSnake.length === 0) {
    return null;
  }

  if (currentIndex === 0) {
    return previousSnake[0] ?? null;
  }

  return previousSnake[Math.min(currentIndex - 1, previousSnake.length - 1)] ?? null;
}

function interpolatePoint(
  start: GridPosition,
  end: GridPosition,
  alpha: number,
): RenderPoint {
  return {
    x: start.x + (end.x - start.x) * alpha,
    y: start.y + (end.y - start.y) * alpha,
  };
}

function directionToAngle(direction: Direction): number {
  switch (direction) {
    case 'north':
      return 0;
    case 'east':
      return Math.PI / 2;
    case 'south':
      return Math.PI;
    case 'west':
      return -Math.PI / 2;
  }
}

function interpolateAngle(start: number, end: number, alpha: number): number {
  const delta = normalizeAngle(end - start);
  return start + delta * alpha;
}

function normalizeAngle(angle: number): number {
  if (angle > Math.PI) {
    return angle - Math.PI * 2;
  }

  if (angle < -Math.PI) {
    return angle + Math.PI * 2;
  }

  return angle;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
