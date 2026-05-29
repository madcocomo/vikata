import { describe, expect, test } from 'vitest';
import { getRendererQualityProfile } from '../../src/render/three/renderQuality';

describe('getRendererQualityProfile', () => {
  test('caps retina displays to a safer pixel ratio and disables extra GPU load', () => {
    const profile = getRendererQualityProfile(2);

    expect(profile.pixelRatio).toBeCloseTo(1.25, 5);
    expect(profile.antialias).toBe(false);
    expect(profile.powerPreference).toBe('low-power');
    expect(profile.shadows).toBe(false);
  });

  test('keeps standard displays readable without dropping below 1x', () => {
    const profile = getRendererQualityProfile(1);

    expect(profile.pixelRatio).toBeCloseTo(1, 5);
    expect(profile.antialias).toBe(true);
  });
});
