import * as THREE from 'three';
import type { GridSize } from '../../game/core/types';
import type { RenderPoint } from './animation';
import { toWorldPosition } from './worldTransform';

export class SnakeHeadRig {
  readonly root = new THREE.Group();
  readonly pose = new THREE.Group();
  readonly tongue: THREE.Mesh;

  private readonly headGeometry = new THREE.SphereGeometry(0.42, 18, 14);
  private readonly eyeGeometry = new THREE.SphereGeometry(0.09, 12, 10);
  private readonly tongueGeometry = new THREE.BoxGeometry(0.06, 0.02, 0.24);
  private readonly headMaterial = new THREE.MeshStandardMaterial({
    color: '#9af6ff',
    emissive: '#0aa5d7',
    emissiveIntensity: 1,
    roughness: 0.24,
    metalness: 0.08,
  });
  private readonly eyeMaterial = new THREE.MeshStandardMaterial({
    color: '#d8fdff',
    emissive: '#9ef5ff',
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.18,
  });
  private readonly tongueMaterial = new THREE.MeshStandardMaterial({
    color: '#ff6a9b',
    emissive: '#ff3c7d',
    emissiveIntensity: 0.9,
    roughness: 0.38,
    metalness: 0.04,
  });
  private readonly head: THREE.Mesh;

  constructor(private readonly gridSize: GridSize) {
    this.head = new THREE.Mesh(this.headGeometry, this.headMaterial);
    this.head.castShadow = true;
    this.head.receiveShadow = true;
    this.head.scale.set(0.92, 0.7, 1.24);

    const leftEye = createEye(this.eyeGeometry, this.eyeMaterial, -0.19);
    const rightEye = createEye(this.eyeGeometry, this.eyeMaterial, 0.19);

    this.tongue = new THREE.Mesh(this.tongueGeometry, this.tongueMaterial);
    this.tongue.castShadow = true;
    this.tongue.position.set(0, -0.05, -0.42);

    this.pose.add(this.head, leftEye, rightEye, this.tongue);
    this.root.add(this.pose);
  }

  update(point: RenderPoint, headingAngle: number, eatPulse: number): void {
    const worldPosition = toWorldPosition(point, this.gridSize);
    const pulse = easeOutQuad(eatPulse);

    this.root.position.copy(worldPosition);
    this.root.position.y = 0.44 + pulse * 0.02;
    this.root.rotation.y = headingAngle;

    this.pose.position.set(0, pulse * 0.01, -pulse * 0.12);
    this.pose.rotation.x = -pulse * 0.2;

    this.tongue.scale.set(1, 1, 1 + pulse * 0.32);
    this.tongue.position.y = -0.05 - pulse * 0.01;
    this.tongue.position.z = -0.42 - pulse * 0.04;
  }

  dispose(): void {
    this.headGeometry.dispose();
    this.eyeGeometry.dispose();
    this.tongueGeometry.dispose();
    this.headMaterial.dispose();
    this.eyeMaterial.dispose();
    this.tongueMaterial.dispose();
  }
}

function createEye(
  geometry: THREE.SphereGeometry,
  material: THREE.MeshStandardMaterial,
  x: number,
): THREE.Mesh {
  const eye = new THREE.Mesh(geometry, material);
  eye.position.set(x, 0.1, -0.16);
  eye.scale.set(1, 1.1, 0.85);
  return eye;
}

function easeOutQuad(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return 1 - (1 - clamped) ** 2;
}
