export type Direction = 'north' | 'east' | 'south' | 'west';
export type RelativeTurn = 'left' | 'right';
export type GameStatus = 'alive' | 'dead';
export type CollisionReason = 'wall' | 'self';

export interface GridPosition {
  x: number;
  y: number;
}

export interface GridSize {
  width: number;
  height: number;
}

export interface SpeedCurve {
  initialTickMs: number;
  minTickMs: number;
  stepMs: number;
  foodsPerStep: number;
}

export interface SnakeGameState {
  snake: GridPosition[];
  direction: Direction;
  food: GridPosition | null;
  score: number;
  foodsEaten: number;
  status: GameStatus;
  deathReason: CollisionReason | null;
  tickMs: number;
  queuedTurns: RelativeTurn[];
}

export interface TickResult {
  moved: boolean;
  ateFood: boolean;
  speedIncreased: boolean;
  status: GameStatus;
  deathReason: CollisionReason | null;
}

export type FoodSpawner = (
  occupied: GridPosition[],
  gridSize: GridSize,
  random: () => number,
) => GridPosition | null;

export interface SnakeGameOptions {
  gridSize?: GridSize;
  initialSnake?: GridPosition[];
  initialDirection?: Direction;
  initialFood?: GridPosition | null;
  random?: () => number;
  foodSpawner?: FoodSpawner;
}
