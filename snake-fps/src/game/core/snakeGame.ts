import {
  DEFAULT_GRID_SIZE,
  DEFAULT_INITIAL_DIRECTION,
  DEFAULT_INITIAL_SNAKE,
  DEFAULT_POINTS_PER_FOOD,
  DEFAULT_SPEED_CURVE,
  DEFAULT_TURN_BUFFER_SIZE,
} from './constants';
import { createFoodPosition } from './food';
import type {
  CollisionReason,
  Direction,
  FoodSpawner,
  GridPosition,
  GridSize,
  RelativeTurn,
  SnakeGameOptions,
  SnakeGameState,
  SpeedCurve,
  TickResult,
} from './types';

const DIRECTION_ORDER: Direction[] = ['north', 'east', 'south', 'west'];

export class SnakeGame {
  private readonly gridSize: GridSize;
  private readonly random: () => number;
  private readonly foodSpawner: FoodSpawner;
  private readonly turnBufferSize: number;
  private readonly pointsPerFood: number;
  private readonly speedCurve: SpeedCurve;

  private snake: GridPosition[];
  private direction: Direction;
  private food: GridPosition | null;
  private score = 0;
  private foodsEaten = 0;
  private status: SnakeGameState['status'] = 'alive';
  private deathReason: CollisionReason | null = null;
  private tickMs: number;
  private queuedTurns: RelativeTurn[] = [];

  constructor(options: SnakeGameOptions = {}) {
    this.gridSize = cloneGridSize(options.gridSize ?? DEFAULT_GRID_SIZE);
    this.random = options.random ?? Math.random;
    this.foodSpawner = options.foodSpawner ?? createFoodPosition;
    this.turnBufferSize = DEFAULT_TURN_BUFFER_SIZE;
    this.pointsPerFood = DEFAULT_POINTS_PER_FOOD;
    this.speedCurve = { ...DEFAULT_SPEED_CURVE };
    this.snake = cloneSnake(options.initialSnake ?? DEFAULT_INITIAL_SNAKE);
    this.direction = options.initialDirection ?? DEFAULT_INITIAL_DIRECTION;
    this.tickMs = this.speedCurve.initialTickMs;
    this.food = options.initialFood ?? this.spawnFood(this.snake);
  }

  getState(): SnakeGameState {
    return {
      snake: cloneSnake(this.snake),
      direction: this.direction,
      food: clonePosition(this.food),
      score: this.score,
      foodsEaten: this.foodsEaten,
      status: this.status,
      deathReason: this.deathReason,
      tickMs: this.tickMs,
      queuedTurns: [...this.queuedTurns],
    };
  }

  queueTurn(turn: RelativeTurn): void {
    if (this.status !== 'alive') {
      return;
    }

    if (this.queuedTurns.length >= this.turnBufferSize) {
      return;
    }

    this.queuedTurns.push(turn);
  }

  advance(): TickResult {
    if (this.status !== 'alive') {
      return this.buildTickResult(false, false);
    }

    const nextDirection = this.consumeDirection();
    const nextHead = moveForward(this.snake[0], nextDirection);
    const ateFood = isSamePosition(nextHead, this.food);
    const collisionReason = this.getCollisionReason(nextHead, ateFood);

    this.direction = nextDirection;

    if (collisionReason) {
      this.status = 'dead';
      this.deathReason = collisionReason;
      return this.buildTickResult(false, ateFood);
    }

    this.snake = [nextHead, ...this.snake];

    if (ateFood) {
      const previousTickMs = this.tickMs;
      this.score += this.pointsPerFood;
      this.foodsEaten += 1;
      this.tickMs = calculateTickMs(this.foodsEaten, this.speedCurve);
      this.food = this.spawnFood(this.snake);
      return this.buildTickResult(true, true, previousTickMs !== this.tickMs);
    }

    this.snake.pop();
    return this.buildTickResult(true, false);
  }

  private consumeDirection(): Direction {
    const turn = this.queuedTurns.shift();

    if (!turn) {
      return this.direction;
    }

    return turnDirection(this.direction, turn);
  }

  private getCollisionReason(
    nextHead: GridPosition,
    ateFood: boolean,
  ): CollisionReason | null {
    if (!isInsideGrid(nextHead, this.gridSize)) {
      return 'wall';
    }

    const collisionBody = ateFood ? this.snake : this.snake.slice(0, -1);
    return collisionBody.some((segment) => isSamePosition(segment, nextHead))
      ? 'self'
      : null;
  }

  private spawnFood(occupied: GridPosition[]): GridPosition | null {
    return this.foodSpawner(cloneSnake(occupied), this.gridSize, this.random);
  }

  private buildTickResult(
    moved: boolean,
    ateFood: boolean,
    speedIncreased = false,
  ): TickResult {
    return {
      moved,
      ateFood,
      speedIncreased,
      status: this.status,
      deathReason: this.deathReason,
    };
  }
}

function calculateTickMs(foodsEaten: number, speedCurve: SpeedCurve): number {
  const accelerationSteps = Math.floor(foodsEaten / speedCurve.foodsPerStep);
  const reducedTickMs =
    speedCurve.initialTickMs - accelerationSteps * speedCurve.stepMs;

  return Math.max(speedCurve.minTickMs, reducedTickMs);
}

function cloneGridSize(gridSize: GridSize): GridSize {
  return { ...gridSize };
}

function cloneSnake(snake: GridPosition[]): GridPosition[] {
  return snake.map((segment) => ({ ...segment }));
}

function clonePosition(position: GridPosition | null): GridPosition | null {
  return position ? { ...position } : null;
}

function moveForward(head: GridPosition, direction: Direction): GridPosition {
  switch (direction) {
    case 'north':
      return { x: head.x, y: head.y - 1 };
    case 'east':
      return { x: head.x + 1, y: head.y };
    case 'south':
      return { x: head.x, y: head.y + 1 };
    case 'west':
      return { x: head.x - 1, y: head.y };
  }
}

function turnDirection(direction: Direction, turn: RelativeTurn): Direction {
  const currentIndex = DIRECTION_ORDER.indexOf(direction);
  const nextIndex =
    turn === 'left'
      ? (currentIndex + DIRECTION_ORDER.length - 1) % DIRECTION_ORDER.length
      : (currentIndex + 1) % DIRECTION_ORDER.length;

  return DIRECTION_ORDER[nextIndex] ?? direction;
}

function isInsideGrid(position: GridPosition, gridSize: GridSize): boolean {
  return (
    position.x >= 0 &&
    position.x < gridSize.width &&
    position.y >= 0 &&
    position.y < gridSize.height
  );
}

function isSamePosition(
  first: GridPosition | null,
  second: GridPosition | null,
): boolean {
  return first?.x === second?.x && first?.y === second?.y;
}
