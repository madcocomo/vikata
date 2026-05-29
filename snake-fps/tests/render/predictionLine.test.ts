import { describe, expect, test } from 'vitest';
import type { GridSize } from '../../src/game/core/types';
import { PredictionLine } from '../../src/render/three/predictionLine';

const GRID_SIZE: GridSize = {
  width: 9,
  height: 9,
};

describe('PredictionLine', () => {
  test('hides itself when the prediction path is empty', () => {
    const predictionLine = new PredictionLine(GRID_SIZE);

    predictionLine.update({ x: 4, y: 4 }, []);

    expect(predictionLine.object.visible).toBe(false);
    predictionLine.dispose();
  });

  test('updates its geometry when a prediction path is present', () => {
    const predictionLine = new PredictionLine(GRID_SIZE);

    predictionLine.update(
      { x: 4, y: 4 },
      [
        { x: 4, y: 3 },
        { x: 4, y: 2 },
      ],
    );

    const points = readPoints(predictionLine);

    expect(predictionLine.object.visible).toBe(true);
    expect(points).toHaveLength(3);
    expect(points[2]?.x).toBeCloseTo(0, 5);
    expect(points[2]?.y).toBeCloseTo(0.08, 5);
    expect(points[2]?.z).toBeCloseTo(-2, 5);
    predictionLine.dispose();
  });

  test('starts at least half a cell ahead of the head', () => {
    const predictionLine = new PredictionLine(GRID_SIZE);

    predictionLine.update({ x: 4, y: 4 }, [{ x: 4, y: 3 }]);

    const [startPoint, endPoint] = readPoints(predictionLine);

    expect(startPoint.x).toBeCloseTo(0, 5);
    expect(startPoint.y).toBeCloseTo(0.08, 5);
    expect(startPoint.z).toBeLessThan(-0.5);
    expect(startPoint.z).toBeGreaterThan(-1);
    expect(endPoint.z).toBeCloseTo(-1, 5);
    predictionLine.dispose();
  });
});

function readPoints(predictionLine: PredictionLine): Array<{ x: number; y: number; z: number }> {
  const positions = predictionLine.object.geometry.getAttribute('position');
  const points: Array<{ x: number; y: number; z: number }> = [];

  for (let index = 0; index < positions.count; index += 1) {
    points.push({
      x: positions.getX(index),
      y: positions.getY(index),
      z: positions.getZ(index),
    });
  }

  return points;
}
