import { describe, expect, test } from 'vitest';
import { getSnakeBodyPose } from '../../src/render/three/snakeBodyPose';

describe('getSnakeBodyPose', () => {
  test('centers a body bridge between the current segment and the point ahead', () => {
    const pose = getSnakeBodyPose({ x: 4, y: 4 }, { x: 4, y: 5 });

    expect(pose.center).toEqual({ x: 4, y: 4.5 });
    expect(pose.headingAngle).toBeCloseTo(Math.PI, 5);
    expect(pose.lengthScale).toBeGreaterThan(1.1);
  });

  test('keeps a minimum bridge length while body points interpolate close together', () => {
    const pose = getSnakeBodyPose({ x: 4, y: 4.5 }, { x: 4, y: 5 });

    expect(pose.center).toEqual({ x: 4, y: 4.75 });
    expect(pose.lengthScale).toBeGreaterThan(1);
  });
});
