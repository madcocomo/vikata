export interface RendererQualityProfile {
  pixelRatio: number;
  antialias: boolean;
  powerPreference: WebGLPowerPreference;
  shadows: boolean;
}

const MAX_PIXEL_RATIO = 1.25;

export function getRendererQualityProfile(
  devicePixelRatio: number,
): RendererQualityProfile {
  const safePixelRatio = clamp(
    Number.isFinite(devicePixelRatio) ? devicePixelRatio : 1,
    1,
    MAX_PIXEL_RATIO,
  );

  return {
    pixelRatio: safePixelRatio,
    antialias: safePixelRatio <= 1,
    powerPreference: 'low-power',
    shadows: false,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
