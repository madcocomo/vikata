import type { GridPosition, GridSize } from './types';

export function createFoodPosition(
  occupied: GridPosition[],
  gridSize: GridSize,
  random: () => number = Math.random,
): GridPosition | null {
  const availableCells = createAvailableCells(occupied, gridSize);

  if (availableCells.length === 0) {
    return null;
  }

  const randomIndex = Math.floor(random() * availableCells.length);
  return availableCells[randomIndex] ?? null;
}

function createAvailableCells(
  occupied: GridPosition[],
  gridSize: GridSize,
): GridPosition[] {
  const occupiedKeys = new Set(occupied.map(toPositionKey));
  const cells: GridPosition[] = [];

  for (let y = 0; y < gridSize.height; y += 1) {
    for (let x = 0; x < gridSize.width; x += 1) {
      if (!occupiedKeys.has(toPositionKey({ x, y }))) {
        cells.push({ x, y });
      }
    }
  }

  return cells;
}

function toPositionKey(position: GridPosition): string {
  return `${position.x}:${position.y}`;
}
