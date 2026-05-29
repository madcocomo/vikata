import { describe, expect, test } from 'vitest';
import type { GridSize } from '../../src/game/core/types';
import { FoodLaneHighlight } from '../../src/render/three/foodLaneHighlight';

const GRID_SIZE: GridSize = {
  width: 9,
  height: 9,
};

describe('FoodLaneHighlight', () => {
  test('hides itself when there is no food', () => {
    const highlight = new FoodLaneHighlight(GRID_SIZE);

    highlight.update(null);

    expect(highlight.root.visible).toBe(false);
    highlight.dispose();
  });

  test('aligns the row and column strips to the food cell', () => {
    const highlight = new FoodLaneHighlight(GRID_SIZE);

    highlight.update({ x: 6, y: 2 });

    expect(highlight.root.visible).toBe(true);
    expect(highlight.rowHighlight.position.z).toBeCloseTo(-2, 5);
    expect(highlight.columnHighlight.position.x).toBeCloseTo(2, 5);
    highlight.dispose();
  });

  test('fades the highlight intensity away from the food cell', () => {
    const highlight = new FoodLaneHighlight(GRID_SIZE);

    highlight.update({ x: 4, y: 4 });

    const rowCenter = readIntensityNear(highlight.rowHighlight.geometry, 'x', 0);
    const rowEdge = readIntensityNear(highlight.rowHighlight.geometry, 'x', -4.5);
    const columnCenter = readIntensityNear(highlight.columnHighlight.geometry, 'z', 0);
    const columnEdge = readIntensityNear(highlight.columnHighlight.geometry, 'z', 4.5);

    expect(rowCenter).toBeGreaterThan(rowEdge * 1.8);
    expect(columnCenter).toBeGreaterThan(columnEdge * 1.8);
    highlight.dispose();
  });
});

type Axis = 'x' | 'z';

function readIntensityNear(
  geometry: { getAttribute(name: 'position' | 'color'): { count: number; getX(index: number): number; getY(index: number): number; getZ(index: number): number } },
  axis: Axis,
  target: number,
): number {
  const positions = geometry.getAttribute('position');
  const colors = geometry.getAttribute('color');
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestIntensity = 0;

  for (let index = 0; index < positions.count; index += 1) {
    const coordinate = axis === 'x'
      ? positions.getX(index)
      : positions.getZ(index);
    const distance = Math.abs(coordinate - target);

    if (distance > bestDistance + 1e-4) {
      continue;
    }

    const intensity = colors.getX(index) + colors.getY(index) + colors.getZ(index);

    if (distance < bestDistance - 1e-4 || intensity > bestIntensity) {
      bestDistance = distance;
      bestIntensity = intensity;
    }
  }

  return bestIntensity;
}
