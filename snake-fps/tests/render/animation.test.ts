import { describe, expect, test } from 'vitest';
import type { GridPosition, SnakeGameState } from '../../src/game/core/types';
import { buildRenderFrame } from '../../src/render/three/animation';

describe('buildRenderFrame', () => {
  test('threads the forward prediction path into alive frames', () => {
    const previousState = createState({
      snake: [
        { x: 4, y: 4 },
        { x: 4, y: 5 },
      ],
    });
    const currentState = createState({
      snake: [
        { x: 4, y: 3 },
        { x: 4, y: 4 },
      ],
    });
    const predictionPath: GridPosition[] = [
      { x: 4, y: 2 },
      { x: 4, y: 1 },
    ];

    const frame = buildRenderFrame(previousState, currentState, 0.5, {
      predictionPath,
    });

    expect(frame.status).toBe('alive');
    expect(frame.snake[0]).toEqual({ x: 4, y: 3.5 });
    expect(frame.predictionPath).toEqual(predictionPath);
  });

  test('hides the prediction path once the current state is dead', () => {
    const previousState = createState();
    const currentState = createState({
      status: 'dead',
      deathReason: 'wall',
    });

    const frame = buildRenderFrame(previousState, currentState, 1, {
      predictionPath: [
        { x: 4, y: 3 },
        { x: 4, y: 2 },
      ],
    });

    expect(frame.status).toBe('dead');
    expect(frame.predictionPath).toEqual([]);
  });
});

function createState(overrides: Partial<SnakeGameState> = {}): SnakeGameState {
  return {
    snake: overrides.snake ?? [
      { x: 4, y: 4 },
      { x: 4, y: 5 },
      { x: 4, y: 6 },
    ],
    direction: overrides.direction ?? 'north',
    food: overrides.food ?? { x: 1, y: 1 },
    score: 0,
    foodsEaten: 0,
    status: overrides.status ?? 'alive',
    deathReason: overrides.deathReason ?? null,
    tickMs: 320,
    queuedTurns: [],
  };
}
