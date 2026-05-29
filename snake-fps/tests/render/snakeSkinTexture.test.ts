import { describe, expect, test } from 'vitest';
import {
  createSnakeSkinTextures,
  disposeSnakeSkinTextures,
  getSnakeSkinPatternMetrics,
} from '../../src/render/three/snakeSkinTexture';

describe('snakeSkinTexture', () => {
  test('uses a denser scale pattern instead of broad melon-like bands', () => {
    const metrics = getSnakeSkinPatternMetrics();

    expect(metrics.textureSize).toBe(64);
    expect(metrics.scaleWidth).toBeLessThanOrEqual(6);
    expect(metrics.scaleHeight).toBeLessThanOrEqual(5);
  });

  test('creates repeatable color and bump textures', () => {
    const textures = createSnakeSkinTextures(3.2, 1.8);

    expect(textures.colorMap.repeat.x).toBeCloseTo(3.2, 5);
    expect(textures.colorMap.repeat.y).toBeCloseTo(1.8, 5);
    expect(textures.bumpMap.repeat.x).toBeCloseTo(3.2, 5);
    expect(textures.bumpMap.repeat.y).toBeCloseTo(1.8, 5);

    disposeSnakeSkinTextures(textures);
  });
});
