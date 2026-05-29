import * as THREE from 'three';
import { DEFAULT_GRID_SIZE } from '../../game/core/constants';
import type { GridSize } from '../../game/core/types';
import type { RenderFrame } from './animation';
import { toWorldPosition } from './worldTransform';

export class CameraController {
  private readonly smoothedPosition = new THREE.Vector3();
  private readonly smoothedLookTarget = new THREE.Vector3();
  private readonly targetPosition = new THREE.Vector3();
  private readonly targetLookTarget = new THREE.Vector3();
  private initialized = false;
  private readonly baseFov: number;

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly gridSize: GridSize = DEFAULT_GRID_SIZE,
  ) {
    this.baseFov = camera.fov;
  }

  update(
    frame: RenderFrame,
    deltaSeconds: number,
    feedback: { eatPulse: number; crashPulse: number; startPulse: number },
  ): void {
    const head = frame.snake[0];

    if (!head) {
      return;
    }

    const forward = getForwardVector(frame.headingAngle);
    const headWorld = toWorldPosition(head, this.gridSize);
    const bounce = feedback.startPulse * 0.05 + feedback.eatPulse * 0.08;
    const crashOffset = feedback.crashPulse * 0.12;
    this.targetPosition.copy(headWorld).add(new THREE.Vector3(0, 0.95 + bounce, 0));
    this.targetPosition.addScaledVector(forward, -0.18 - feedback.crashPulse * 0.06);
    this.targetLookTarget.copy(headWorld).add(new THREE.Vector3(0, 0.42, 0));
    this.targetLookTarget.addScaledVector(forward, 2.25 - feedback.crashPulse * 0.4);
    this.targetLookTarget.y -= crashOffset;

    if (!this.initialized) {
      this.snapToTargets();
    } else {
      const smoothing = Math.min(1, deltaSeconds * 10);
      this.smoothedPosition.lerp(this.targetPosition, smoothing);
      this.smoothedLookTarget.lerp(this.targetLookTarget, smoothing);
    }

    this.camera.fov = this.baseFov + feedback.eatPulse * 4 + feedback.crashPulse * 8;
    this.camera.updateProjectionMatrix();
    this.applyCameraTransform();
  }

  private snapToTargets(): void {
    this.initialized = true;
    this.smoothedPosition.copy(this.targetPosition);
    this.smoothedLookTarget.copy(this.targetLookTarget);
  }

  private applyCameraTransform(): void {
    this.camera.position.copy(this.smoothedPosition);
    this.camera.lookAt(this.smoothedLookTarget);
  }
}

function getForwardVector(angle: number): THREE.Vector3 {
  return new THREE.Vector3(Math.sin(angle), 0, -Math.cos(angle)).normalize();
}
