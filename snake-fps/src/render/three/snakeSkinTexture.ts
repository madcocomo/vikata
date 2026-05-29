import * as THREE from 'three';

const TEXTURE_SIZE = 64;
const SCALE_WIDTH = 6;
const SCALE_HEIGHT = 5;

export interface SnakeSkinTextures {
  colorMap: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
}

export interface SnakeSkinPatternMetrics {
  textureSize: number;
  scaleWidth: number;
  scaleHeight: number;
}

export function createSnakeSkinTextures(
  repeatX = 1,
  repeatY = 1,
): SnakeSkinTextures {
  const colorMap = createColorTexture();
  const bumpMap = createBumpTexture();

  configureTexture(colorMap, repeatX, repeatY);
  configureTexture(bumpMap, repeatX, repeatY);
  colorMap.colorSpace = THREE.SRGBColorSpace;

  return {
    colorMap,
    bumpMap,
  };
}

export function disposeSnakeSkinTextures(textures: SnakeSkinTextures): void {
  textures.colorMap.dispose();
  textures.bumpMap.dispose();
}

export function getSnakeSkinPatternMetrics(): SnakeSkinPatternMetrics {
  return {
    textureSize: TEXTURE_SIZE,
    scaleWidth: SCALE_WIDTH,
    scaleHeight: SCALE_HEIGHT,
  };
}

function createColorTexture(): THREE.DataTexture {
  const data = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE * 4);

  for (let y = 0; y < TEXTURE_SIZE; y += 1) {
    for (let x = 0; x < TEXTURE_SIZE; x += 1) {
      const offset = (y * TEXTURE_SIZE + x) * 4;
      const sample = getScaleSample(x, y);
      const shade = clamp(0.42 + sample.fill * 0.32 + sample.ridge * 0.08 - sample.edge * 0.05, 0, 1);
      const variation = Math.sin((x * 1.6 + y * 1.2) * 0.24) * 0.015;

      data[offset] = toChannel(34, 96, shade + variation);
      data[offset + 1] = toChannel(62, 140, shade + variation * 0.55);
      data[offset + 2] = toChannel(26, 58, shade - sample.edge * 0.03);
      data[offset + 3] = 255;
    }
  }

  return new THREE.DataTexture(data, TEXTURE_SIZE, TEXTURE_SIZE, THREE.RGBAFormat);
}

function createBumpTexture(): THREE.DataTexture {
  const data = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE * 4);

  for (let y = 0; y < TEXTURE_SIZE; y += 1) {
    for (let x = 0; x < TEXTURE_SIZE; x += 1) {
      const offset = (y * TEXTURE_SIZE + x) * 4;
      const sample = getScaleSample(x, y);
      const height = clamp(0.38 + sample.fill * 0.24 + sample.ridge * 0.06 - sample.edge * 0.05, 0, 1);
      const channel = Math.round(height * 255);

      data[offset] = channel;
      data[offset + 1] = channel;
      data[offset + 2] = channel;
      data[offset + 3] = 255;
    }
  }

  return new THREE.DataTexture(data, TEXTURE_SIZE, TEXTURE_SIZE, THREE.RGBAFormat);
}

function configureTexture(
  texture: THREE.DataTexture,
  repeatX: number,
  repeatY: number,
): void {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
}

function getScaleSample(x: number, y: number): {
  fill: number;
  edge: number;
  ridge: number;
} {
  const row = Math.floor(y / SCALE_HEIGHT);
  const offset = row % 2 === 0 ? 0 : SCALE_WIDTH / 2;
  const localX = positiveModulo(x + offset, SCALE_WIDTH) / SCALE_WIDTH;
  const localY = positiveModulo(y, SCALE_HEIGHT) / SCALE_HEIGHT;
  const arch = 0.82 - Math.abs(localX - 0.5) * 1.22;
  const distance = arch - localY;
  const fill = clamp(distance * 6.2, 0, 1);
  const edge = 1 - clamp(Math.abs(distance) * 18, 0, 1);
  const ridge = clamp((1 - Math.abs(localY - 0.3) * 4) * fill, 0, 1);

  return {
    fill,
    edge,
    ridge,
  };
}

function positiveModulo(value: number, base: number): number {
  return ((value % base) + base) % base;
}

function toChannel(min: number, max: number, value: number): number {
  return Math.round(min + (max - min) * clamp(value, 0, 1));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
