import { describe, expect, test } from 'vitest';
import type { GridSize } from '../../src/game/core/types';
import { SnakeHeadRig } from '../../src/render/three/snakeHeadRig';

const GRID_SIZE: GridSize = {
  width: 9,
  height: 9,
};

describe('SnakeHeadRig', () => {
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
