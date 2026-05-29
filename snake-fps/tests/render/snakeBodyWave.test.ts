import { describe, expect, test } from 'vitest';
import { getSnakeBodyWave } from '../../src/render/three/snakeBodyWave';

describe('getSnakeBodyWave', () => {
  test('returns a neutral transform without an eat pulse', () => {
    expect(getSnakeBodyWave(1, 0)).toEqual({ lift: 0, scaleBoost: 0 });
  });

  test('keeps the swallow wave strongest on the front segments and fades fast', () => {
    const first = getSnakeBodyWave(1, 1);
    const second = getSnakeBodyWave(2, 1);
    const third = getSnakeBodyWave(3, 1);
    const fifth = getSnakeBodyWave(5, 1);

    expect(first.lift).toBeGreaterThan(second.lift);
    expect(second.lift).toBeGreaterThan(third.lift);
    expect(first.scaleBoost).toBeGreaterThan(third.scaleBoost);
    expect(fifth.lift).toBeLessThan(0.01);
    expect(fifth.scaleBoost).toBeLessThan(0.01);
  });
});
