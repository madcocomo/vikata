import { describe, expect, test } from 'vitest';
import type { GridSize } from '../../src/game/core/types';
import { SnakeHeadRig } from '../../src/render/three/snakeHeadRig';

const GRID_SIZE: GridSize = {
  width: 9,
  height: 9,
};

describe('SnakeHeadRig', () => {
  test('uses a rough scaled skin and subtle translucent red eyes', () => {
    const rig = new SnakeHeadRig(GRID_SIZE);
    const headMaterial = rig.head.material as {
      map: unknown;
      bumpMap: unknown;
      roughness: number;
      metalness: number;
    };
    const leftEyeMaterial = rig.eyes[0].material as {
      color: { getHexString(): string };
      transparent: boolean;
      opacity: number;
      depthWrite: boolean;
    };

    expect(headMaterial.map).toBeTruthy();
    expect(headMaterial.bumpMap).toBeTruthy();
    expect(headMaterial.roughness).toBeGreaterThan(0.8);
    expect(headMaterial.metalness).toBeCloseTo(0, 5);
    expect(Math.abs(rig.eyes[0].position.x)).toBeLessThan(0.24);
    expect(rig.eyes[0].position.y).toBeLessThan(0.16);
    expect(rig.eyes[0].scale.x).toBeLessThan(1);
    expect(rig.eyes[0].scale.z).toBeLessThan(0.8);
    expect(leftEyeMaterial.color.getHexString()).toBe('c61f2a');
    expect(leftEyeMaterial.transparent).toBe(true);
    expect(leftEyeMaterial.opacity).toBeLessThan(0.8);
    expect(leftEyeMaterial.depthWrite).toBe(false);
    rig.dispose();
  });

  test('keeps a neutral pose without eat feedback', () => {
    const rig = new SnakeHeadRig(GRID_SIZE);

    rig.update({ x: 4, y: 4 }, 0, 0);

    expect(rig.root.position.x).toBeCloseTo(0, 5);
    expect(rig.root.position.z).toBeCloseTo(0, 5);
    expect(rig.pose.position.z).toBeCloseTo(0, 5);
    expect(rig.pose.rotation.x).toBeCloseTo(0, 5);
    expect(rig.tongue.scale.z).toBeCloseTo(1, 5);
    rig.dispose();
  });

  test('leans and lunges forward during the eat pulse', () => {
    const rig = new SnakeHeadRig(GRID_SIZE);

    rig.update({ x: 4, y: 4 }, 0, 1);

    expect(rig.pose.position.z).toBeLessThan(-0.05);
    expect(rig.pose.rotation.x).toBeLessThan(-0.08);
    expect(rig.tongue.scale.z).toBeGreaterThan(1.1);
    rig.dispose();
  });
});
