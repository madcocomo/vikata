import { describe, expect, test } from 'vitest';
import type { Direction, GridPosition, GridSize, SnakeGameState } from '../../src/game/core/types';
import { buildForwardPrediction, buildMinimapSnapshot } from '../../src/game/core/perception';

const GRID_SIZE: GridSize = {
  width: 9,
  height: 9,
};

describe('buildForwardPrediction', () => {
  const straightAheadCases: Array<{
    direction: Direction;
    expected: GridPosition[];
  }> = [
    {
      direction: 'north',
      expected: [
        { x: 4, y: 3 },
        { x: 4, y: 2 },
        { x: 4, y: 1 },
      ],
    },
    {
      direction: 'east',
      expected: [
        { x: 5, y: 4 },
        { x: 6, y: 4 },
        { x: 7, y: 4 },
      ],
    },
    {
      direction: 'south',
      expected: [
        { x: 4, y: 5 },
        { x: 4, y: 6 },
        { x: 4, y: 7 },
      ],
    },
    {
      direction: 'west',
      expected: [
        { x: 3, y: 4 },
        { x: 2, y: 4 },
        { x: 1, y: 4 },
      ],
    },
  ];

  straightAheadCases.forEach(({ direction, expected }) => {
    test(`predicts straight-ahead cells while facing ${direction}`, () => {
      const state = createState({
        direction,
        snake: createStraightSnake(direction),
      });

      expect(buildForwardPrediction(state, { gridSize: GRID_SIZE, maxSteps: 3 })).toEqual(
        expected,
      );
    });
  });

  test('stops before the arena wall', () => {
    const state = createState({
      direction: 'north',
      snake: [
        { x: 4, y: 1 },
        { x: 4, y: 2 },
        { x: 4, y: 3 },
      ],
    });

    expect(buildForwardPrediction(state, { gridSize: GRID_SIZE, maxSteps: 4 })).toEqual([
      { x: 4, y: 0 },
    ]);
  });

  test('stops before the snake body', () => {
    const state = createState({
      direction: 'north',
      snake: [
        { x: 4, y: 4 },
        { x: 4, y: 5 },
        { x: 3, y: 5 },
        { x: 3, y: 4 },
        { x: 3, y: 3 },
        { x: 3, y: 2 },
        { x: 4, y: 2 },
      ],
    });

    expect(buildForwardPrediction(state, { gridSize: GRID_SIZE, maxSteps: 4 })).toEqual([
      { x: 4, y: 3 },
    ]);
  });
});

describe('buildMinimapSnapshot', () => {
  const visibilityCases: Array<{
    direction: Direction;
    visibleFoodWorld: GridPosition;
    hiddenSideWorld: GridPosition;
    hiddenRearWorld: GridPosition;
  }> = [
    {
      direction: 'north',
      visibleFoodWorld: { x: 4, y: 1 },
      hiddenSideWorld: { x: 8, y: 4 },
      hiddenRearWorld: { x: 4, y: 6 },
    },
    {
      direction: 'east',
      visibleFoodWorld: { x: 7, y: 4 },
      hiddenSideWorld: { x: 4, y: 8 },
      hiddenRearWorld: { x: 2, y: 4 },
    },
    {
      direction: 'south',
      visibleFoodWorld: { x: 4, y: 7 },
      hiddenSideWorld: { x: 0, y: 4 },
      hiddenRearWorld: { x: 4, y: 2 },
    },
    {
      direction: 'west',
      visibleFoodWorld: { x: 1, y: 4 },
      hiddenSideWorld: { x: 4, y: 0 },
      hiddenRearWorld: { x: 6, y: 4 },
    },
  ];

  visibilityCases.forEach(
    ({ direction, visibleFoodWorld, hiddenSideWorld, hiddenRearWorld }) => {
      test(`keeps the radar forward-biased while facing ${direction}`, () => {
        const state = createState({
          direction,
          snake: createStraightSnake(direction),
          food: visibleFoodWorld,
        });

        const snapshot = buildMinimapSnapshot(state, { gridSize: GRID_SIZE });

        expect(snapshot.head).toEqual({ forward: 0, right: 0 });
        expect(snapshot.food).toEqual({ forward: 3, right: 0 });
        expect(snapshot.body).toContainEqual({ forward: -1, right: 0 });
        expect(snapshot.body).not.toContainEqual({ forward: -2, right: 0 });
        expect(snapshot.cells.some((cell) => isSamePosition(cell.world, visibleFoodWorld))).toBe(true);
        expect(snapshot.cells.some((cell) => isSamePosition(cell.world, hiddenSideWorld))).toBe(false);
        expect(snapshot.cells.some((cell) => isSamePosition(cell.world, hiddenRearWorld))).toBe(false);
      });
    },
  );
});

function createState(overrides: Partial<SnakeGameState>): SnakeGameState {
  return {
    snake: overrides.snake ?? createStraightSnake('north'),
    direction: overrides.direction ?? 'north',
    food: overrides.food ?? { x: 4, y: 1 },
    score: 0,
    foodsEaten: 0,
    status: 'alive',
    deathReason: null,
    tickMs: 320,
    queuedTurns: [],
  };
}

function createStraightSnake(direction: Direction): GridPosition[] {
  const head = { x: 4, y: 4 };

  return [
    head,
    projectRelative(head, direction, -1, 0),
    projectRelative(head, direction, -2, 0),
  ];
}

function projectRelative(
  origin: GridPosition,
  direction: Direction,
  forward: number,
  right: number,
): GridPosition {
  switch (direction) {
    case 'north':
      return { x: origin.x + right, y: origin.y - forward };
    case 'east':
      return { x: origin.x + forward, y: origin.y + right };
    case 'south':
      return { x: origin.x - right, y: origin.y + forward };
    case 'west':
      return { x: origin.x - forward, y: origin.y - right };
  }
}

function isSamePosition(first: GridPosition, second: GridPosition): boolean {
  return first.x === second.x && first.y === second.y;
}
