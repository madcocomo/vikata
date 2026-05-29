import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import type { RenderFrame } from '../../src/render/three/animation';
import { CameraController } from '../../src/render/three/cameraController';

describe('CameraController', () => {
  test('keeps the camera just above the snake head world position', () => {
    const camera = new THREE.PerspectiveCamera(78, 1, 0.1, 100);
    const controller = new CameraController(camera);
    const frame: RenderFrame = {
      snake: [
        { x: 8, y: 8 },
        { x: 8, y: 9 },
      ],
      food: null,
      headingAngle: 0,
      status: 'alive',
      predictionPath: [],
    };

    controller.update(frame, 1 / 60, {
      eatPulse: 0,
      crashPulse: 0,
      startPulse: 0,
    });

    expect(camera.position.x).toBeCloseTo(0, 5);
    expect(camera.position.y).toBeCloseTo(0.95, 5);
    expect(camera.position.z).toBeCloseTo(0.18, 5);
  });
});
