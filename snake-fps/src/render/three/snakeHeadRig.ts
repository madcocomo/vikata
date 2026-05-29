import * as THREE from 'three';
import type { GridSize } from '../../game/core/types';
import type { RenderPoint } from './animation';
import {
  createSnakeSkinTextures,
  disposeSnakeSkinTextures,
} from './snakeSkinTexture';
import { toWorldPosition } from './worldTransform';

export class SnakeHeadRig {
  readonly root = new THREE.Group();
  readonly pose = new THREE.Group();
  readonly tongue: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;
  readonly head: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
  readonly eyes: [
    THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>,
    THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>,
  ];

  private readonly skinTextures = createSnakeSkinTextures(4.2, 3.2);
  private readonly headGeometry = new THREE.SphereGeometry(0.42, 20, 14);
  private readonly eyeGeometry = new THREE.SphereGeometry(0.085, 12, 10);
  private readonly tongueGeometry = new THREE.BoxGeometry(0.06, 0.02, 0.24);
  private readonly headMaterial = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: this.skinTextures.colorMap,
    bumpMap: this.skinTextures.bumpMap,
    bumpScale: 0.05,
    emissive: '#0b1808',
    emissiveIntensity: 0.08,
    roughness: 0.96,
    metalness: 0,
  });
  private readonly eyeMaterial = new THREE.MeshStandardMaterial({
    color: '#c61f2a',
    emissive: '#5f0811',
    emissiveIntensity: 0.12,
    roughness: 0.82,
    metalness: 0,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  private readonly tongueMaterial = new THREE.MeshStandardMaterial({
    color: '#ff6a9b',
    emissive: '#ff3c7d',
    emissiveIntensity: 0.9,
    roughness: 0.38,
    metalness: 0.04,
  });

  constructor(private readonly gridSize: GridSize) {
    this.head = new THREE.Mesh(this.headGeometry, this.headMaterial);
    this.head.castShadow = true;
    this.head.receiveShadow = true;
    this.head.scale.set(0.94, 0.68, 1.28);

    const leftEye = createEye(this.eyeGeometry, this.eyeMaterial, -0.22);
    const rightEye = createEye(this.eyeGeometry, this.eyeMaterial, 0.22);
    this.eyes = [leftEye, rightEye];

    this.tongue = new THREE.Mesh(this.tongueGeometry, this.tongueMaterial);
    this.tongue.castShadow = true;
    this.tongue.position.set(0, -0.05, -0.44);

    this.pose.add(this.head, ...this.eyes, this.tongue);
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
    this.tongue.position.z = -0.44 - pulse * 0.04;
  }

  dispose(): void {
    this.headGeometry.dispose();
    this.eyeGeometry.dispose();
    this.tongueGeometry.dispose();
    this.headMaterial.dispose();
    this.eyeMaterial.dispose();
    this.tongueMaterial.dispose();
    disposeSnakeSkinTextures(this.skinTextures);
  }
}

function createEye(
  geometry: THREE.SphereGeometry,
  material: THREE.MeshStandardMaterial,
  x: number,
): THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial> {
  const eye = new THREE.Mesh(geometry, material);
  eye.position.set(x, 0.14, -0.08);
  eye.scale.set(0.92, 0.96, 0.72);
  return eye;
}

function easeOutQuad(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return 1 - (1 - clamped) ** 2;
}
