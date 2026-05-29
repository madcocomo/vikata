import * as THREE from 'three';
import type { GridSize } from '../../game/core/types';
import type { RenderPoint } from './animation';
import { toWorldPosition } from './worldTransform';

const LINE_HEIGHT = 0.08;
const START_OFFSET = 0.55;

export class PredictionLine {
  readonly object: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;

  private readonly geometry = new THREE.BufferGeometry();
  private readonly material = new THREE.LineBasicMaterial({
    color: '#b4fbff',
    transparent: true,
    opacity: 0.42,
  });

  constructor(private readonly gridSize: GridSize) {
    this.object = new THREE.Line(this.geometry, this.material);
    this.object.visible = false;
    this.object.renderOrder = 3;
  }

  update(head: RenderPoint | null, path: RenderPoint[]): void {
    if (!head || path.length === 0) {
      this.object.visible = false;
      return;
    }

    const points = [createStartPoint(head, path[0], this.gridSize)];

    path.forEach((point) => {
      points.push(toLinePoint(point, this.gridSize));
    });

    this.geometry.setFromPoints(points);
    this.object.visible = true;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

function createStartPoint(
  head: RenderPoint,
  nextPoint: RenderPoint,
  gridSize: GridSize,
): THREE.Vector3 {
  const headPoint = toLinePoint(head, gridSize);
  const nextLinePoint = toLinePoint(nextPoint, gridSize);
  const direction = nextLinePoint.clone().sub(headPoint);

  if (direction.lengthSq() === 0) {
    return headPoint;
  }

  return headPoint.add(direction.normalize().multiplyScalar(START_OFFSET));
}

function toLinePoint(point: RenderPoint, gridSize: GridSize): THREE.Vector3 {
  const worldPoint = toWorldPosition(point, gridSize);
  worldPoint.y = LINE_HEIGHT;
  return worldPoint;
}
