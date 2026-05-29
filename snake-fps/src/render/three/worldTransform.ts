import * as THREE from 'three';
import type { GridSize } from '../../game/core/types';

export interface WorldPositionSource {
  x: number;
  y: number;
}

export function toWorldPosition(
  point: WorldPositionSource,
  gridSize: GridSize,
): THREE.Vector3 {
  const worldX = point.x - gridSize.width / 2 + 0.5;
  const worldZ = point.y - gridSize.height / 2 + 0.5;

  return new THREE.Vector3(worldX, 0, worldZ);
}
