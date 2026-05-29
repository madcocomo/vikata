import * as THREE from 'three';
import type { GridSize } from '../../game/core/types';
import type { RenderFrame, RenderPoint } from './animation';
import { FoodLaneHighlight } from './foodLaneHighlight';
import { getSnakeBodyPose } from './snakeBodyPose';
import { getSnakeBodyWave } from './snakeBodyWave';
import { SnakeHeadRig } from './snakeHeadRig';
import {
  createSnakeSkinTextures,
  disposeSnakeSkinTextures,
} from './snakeSkinTexture';
import { toWorldPosition } from './worldTransform';

export class WorldMeshes {
  private readonly root = new THREE.Group();
  private readonly bodyTextures = createSnakeSkinTextures(6.4, 2.1);
  private readonly snakeGeometry = createSnakeBodyGeometry();
  private readonly bodyMaterial = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: this.bodyTextures.colorMap,
    bumpMap: this.bodyTextures.bumpMap,
    bumpScale: 0.05,
    emissive: '#102314',
    emissiveIntensity: 0.1,
    roughness: 0.94,
    metalness: 0,
  });
  private readonly foodMaterial = new THREE.MeshStandardMaterial({
    color: '#ffd166',
    emissive: '#ff7b00',
    emissiveIntensity: 1.2,
    roughness: 0.18,
    metalness: 0.22,
  });
  private readonly boundaryMaterial = new THREE.MeshStandardMaterial({
    color: '#2f4cff',
    emissive: '#1038ff',
    emissiveIntensity: 1,
    transparent: true,
    opacity: 0.82,
  });
  private readonly snakeMeshes: THREE.Mesh[] = [];
  private readonly foodLaneHighlight: FoodLaneHighlight;
  private readonly headRig: SnakeHeadRig;
  private readonly foodMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.35, 0),
    this.foodMaterial,
  );

  constructor(
    scene: THREE.Scene,
    private readonly gridSize: GridSize,
  ) {
    this.root.add(createGround(this.gridSize));
    this.root.add(createGridGuide(this.gridSize));

    for (const wall of createBoundaryWalls(this.gridSize, this.boundaryMaterial)) {
      this.root.add(wall);
    }

    this.foodLaneHighlight = new FoodLaneHighlight(this.gridSize);
    this.headRig = new SnakeHeadRig(this.gridSize);
    this.root.add(this.foodLaneHighlight.root);
    this.root.add(this.headRig.root);

    this.foodMesh.castShadow = true;
    this.foodMesh.visible = false;
    this.root.add(this.foodMesh);
    scene.add(this.root);
  }

  update(
    frame: RenderFrame,
    elapsedSeconds: number,
    feedback: { eatPulse: number; crashPulse: number; startPulse: number },
  ): void {
    this.syncSnakeMeshes(Math.max(0, frame.snake.length - 1));
    this.updateHead(frame, feedback);
    this.updateBody(frame.snake, feedback);
    this.foodLaneHighlight.update(frame.food);
    this.updateFood(frame.food, elapsedSeconds, feedback);
    this.updateBoundaryGlow(elapsedSeconds, frame.status, feedback);
  }

  dispose(): void {
    this.snakeGeometry.dispose();
    this.bodyMaterial.dispose();
    this.foodMaterial.dispose();
    this.boundaryMaterial.dispose();
    this.foodLaneHighlight.dispose();
    this.headRig.dispose();
    this.foodMesh.geometry.dispose();
    disposeSnakeSkinTextures(this.bodyTextures);
  }

  private syncSnakeMeshes(targetCount: number): void {
    while (this.snakeMeshes.length < targetCount) {
      const segmentMesh = new THREE.Mesh(this.snakeGeometry, this.bodyMaterial);
      segmentMesh.castShadow = true;
      segmentMesh.receiveShadow = true;
      this.snakeMeshes.push(segmentMesh);
      this.root.add(segmentMesh);
    }

    this.snakeMeshes.forEach((mesh, index) => {
      mesh.visible = index < targetCount;
    });
  }

  private updateHead(
    frame: RenderFrame,
    feedback: { eatPulse: number; crashPulse: number; startPulse: number },
  ): void {
    const head = frame.snake[0];
    this.headRig.root.visible = Boolean(head);

    if (!head) {
      return;
    }

    this.headRig.update(head, frame.headingAngle, frame.status === 'dead' ? 0 : feedback.eatPulse);
  }

  private updateBody(
    snake: RenderPoint[],
    feedback: { eatPulse: number; crashPulse: number; startPulse: number },
  ): void {
    for (let index = 1; index < snake.length; index += 1) {
      const mesh = this.snakeMeshes[index - 1];
      const frontPoint = snake[index - 1];
      const point = snake[index];

      if (!mesh || !frontPoint || !point) {
        continue;
      }

      const pose = getSnakeBodyPose(frontPoint, point);
      const wave = getSnakeBodyWave(index, feedback.eatPulse);
      const radiusScale = getBodyRadiusScale(index) + wave.scaleBoost;
      mesh.scale.set(radiusScale, radiusScale * 0.84, pose.lengthScale);
      mesh.position.copy(toWorldPosition(pose.center, this.gridSize));
      mesh.position.y = 0.28 + wave.lift;
      mesh.rotation.set(feedback.crashPulse * 0.04, pose.headingAngle, 0);
    }
  }

  private updateFood(
    food: RenderPoint | null,
    elapsedSeconds: number,
    feedback: { eatPulse: number; crashPulse: number; startPulse: number },
  ): void {
    if (!food) {
      this.foodMesh.visible = false;
      return;
    }

    this.foodMesh.visible = true;
    this.foodMesh.position.copy(toWorldPosition(food, this.gridSize));
    this.foodMesh.position.y = 0.46 + Math.sin(elapsedSeconds * 4) * 0.06;
    this.foodMesh.rotation.y = elapsedSeconds * 2.4;
    this.foodMesh.scale.setScalar(1 + feedback.startPulse * 0.08 + feedback.eatPulse * 0.18);
    this.foodMaterial.emissiveIntensity = 1.2 + feedback.eatPulse * 1.4;
  }

  private updateBoundaryGlow(
    elapsedSeconds: number,
    status: RenderFrame['status'],
    feedback: { eatPulse: number; crashPulse: number; startPulse: number },
  ): void {
    const idlePulse = 1 + Math.sin(elapsedSeconds * 2.2) * 0.18;
    const crashGlow = feedback.crashPulse * 1.9;
    const eatGlow = feedback.eatPulse * 0.6;
    const deathBase = status === 'dead' ? 1.5 : 0;
    this.boundaryMaterial.emissiveIntensity = idlePulse + deathBase + crashGlow + eatGlow;
    this.boundaryMaterial.color.set(status === 'dead' ? '#7a5cff' : '#2f4cff');
  }
}

function createGround(gridSize: GridSize): THREE.Mesh {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(gridSize.width, gridSize.height),
    new THREE.MeshStandardMaterial({
      color: '#081321',
      emissive: '#050f1a',
      emissiveIntensity: 0.45,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );

  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  return ground;
}

function createGridGuide(gridSize: GridSize): THREE.Object3D {
  const gridGuide = new THREE.GridHelper(
    Math.max(gridSize.width, gridSize.height),
    Math.max(gridSize.width, gridSize.height),
    '#2146ff',
    '#153049',
  );

  gridGuide.position.y = 0.01;
  return gridGuide;
}

function createBoundaryWalls(
  gridSize: GridSize,
  material: THREE.Material,
): THREE.Mesh[] {
  const halfWidth = gridSize.width / 2;
  const halfHeight = gridSize.height / 2;

  return [
    createWall(gridSize.width + 0.5, 0.3, { x: 0, y: 0.55, z: -halfHeight }, material),
    createWall(gridSize.width + 0.5, 0.3, { x: 0, y: 0.55, z: halfHeight }, material),
    createWall(0.3, gridSize.height + 0.5, { x: -halfWidth, y: 0.55, z: 0 }, material),
    createWall(0.3, gridSize.height + 0.5, { x: halfWidth, y: 0.55, z: 0 }, material),
  ];
}

function createWall(
  width: number,
  depth: number,
  position: { x: number; y: number; z: number },
  material: THREE.Material,
): THREE.Mesh {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(width, 1.1, depth), material);
  wall.position.set(position.x, position.y, position.z);
  return wall;
}

function createSnakeBodyGeometry(): THREE.CapsuleGeometry {
  const geometry = new THREE.CapsuleGeometry(0.24, 0.52, 4, 8);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

function getBodyRadiusScale(index: number): number {
  return 0.92 - Math.min(index - 1, 5) * 0.018;
}
