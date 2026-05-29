import { describe, expect, test } from 'vitest';
import { SnakeGame } from '../../src/game/core/snakeGame';
import { GameSession } from '../../src/game/state/session';

describe('SnakeGame', () => {
  test('starts with a centered snake, zero score, and food off the body', () => {
    const game = new SnakeGame();
    const state = game.getState();

    expect(state.status).toBe('alive');
    expect(state.score).toBe(0);
    expect(state.foodsEaten).toBe(0);
    expect(state.snake).toHaveLength(4);
    expect(state.direction).toBe('north');
    expect(state.tickMs).toBeGreaterThan(0);
    expect(state.snake[0]).toEqual({ x: 8, y: 10 });
    expect(state.food).not.toBeNull();
    expect(state.snake).not.toContainEqual(state.food);
  });

  test('moves one cell forward on each advance', () => {
    const game = new SnakeGame();
    const before = game.getState();

    game.advance();

    expect(game.getState().snake[0]).toEqual({
      x: before.snake[0].x,
      y: before.snake[0].y - 1,
    });
  });

  test('applies buffered turns one per tick', () => {
    const game = new SnakeGame();

    game.queueTurn('right');
    game.queueTurn('right');
    game.advance();
    game.advance();

    expect(game.getState().direction).toBe('south');
    expect(game.getState().snake[0]).toEqual({ x: 9, y: 11 });
  });

  test('grows, scores, and respawns food after eating', () => {
    const game = new SnakeGame({
      initialFood: { x: 8, y: 9 },
      foodSpawner: () => ({ x: 2, y: 2 }),
    });

    const result = game.advance();
    const state = game.getState();

    expect(result.ateFood).toBe(true);
    expect(state.score).toBe(10);
    expect(state.foodsEaten).toBe(1);
    expect(state.snake).toHaveLength(5);
    expect(state.food).toEqual({ x: 2, y: 2 });
  });

  test('dies when leaving the arena bounds', () => {
    const game = new SnakeGame({
      initialSnake: [
        { x: 0, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: 2 },
        { x: 0, y: 3 },
      ],
      initialFood: { x: 4, y: 4 },
    });

    const result = game.advance();

    expect(result.moved).toBe(false);
    expect(result.status).toBe('dead');
    expect(result.deathReason).toBe('wall');
    expect(game.getState().status).toBe('dead');
  });

  test('dies when moving into its own body', () => {
    const game = new SnakeGame({
      initialSnake: [
        { x: 2, y: 2 },
        { x: 2, y: 3 },
        { x: 1, y: 3 },
        { x: 1, y: 2 },
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
        { x: 3, y: 2 },
        { x: 3, y: 3 },
      ],
      initialDirection: 'east',
      initialFood: { x: 0, y: 0 },
    });

    const result = game.advance();

    expect(result.status).toBe('dead');
    expect(result.deathReason).toBe('self');
  });

  test('speeds up every three foods', () => {
    const upcomingFood = [
      { x: 8, y: 8 },
      { x: 8, y: 7 },
      { x: 8, y: 6 },
    ];
    const game = new SnakeGame({
      initialFood: { x: 8, y: 9 },
      foodSpawner: () => upcomingFood.shift() ?? null,
    });

    game.advance();
    game.advance();
    const result = game.advance();

    expect(result.speedIncreased).toBe(true);
    expect(game.getState().foodsEaten).toBe(3);
    expect(game.getState().tickMs).toBe(300);
  });
});

describe('GameSession', () => {
  test('supports ready, running, paused, game-over, and restart transitions', () => {
    const session = new GameSession(
      () =>
        new SnakeGame({
          initialSnake: [
            { x: 0, y: 0 },
            { x: 0, y: 1 },
            { x: 0, y: 2 },
            { x: 0, y: 3 },
          ],
          initialFood: { x: 4, y: 4 },
        }),
    );

    expect(session.getState().phase).toBe('ready');

    session.start();
    expect(session.getState().phase).toBe('running');

    session.togglePause();
    expect(session.getState().phase).toBe('paused');

    session.togglePause();
    expect(session.getState().phase).toBe('running');

    session.tick();
    expect(session.getState().phase).toBe('game-over');

    session.restart();
    expect(session.getState().phase).toBe('running');
    expect(session.getState().game.getState().score).toBe(0);
  });
});
