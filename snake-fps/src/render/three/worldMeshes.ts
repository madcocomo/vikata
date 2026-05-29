import * as THREE from 'three';
import type { GridSize } from '../../game/core/types';
import type { RenderFrame, RenderPoint } from './animation';
import { PredictionLine } from './predictionLine';
import { SnakeHeadRig } from './snakeHeadRig';
import { getSnakeBodyWave } from './snakeBodyWave';
import { toWorldPosition } from './worldTransform';

export class WorldMeshes {
  private readonly root = new THREE.Group();
  private readonly snakeGeometry = new THREE.BoxGeometry(0.72, 0.52, 0.72);
  private readonly bodyMaterial = new THREE.MeshStandardMaterial({
    color: '#23b5ff',
    emissive: '#0457b8',
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.08,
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
  private readonly predictionLine: PredictionLine;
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

    this.predictionLine = new PredictionLine(this.gridSize);
    this.headRig = new SnakeHeadRig(this.gridSize);
    this.root.add(this.predictionLine.object);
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
    this.updateBody(frame.snake.slice(1), feedback);
    this.predictionLine.update(frame.snake[0] ?? null, frame.predictionPath);
    this.updateFood(frame.food, elapsedSeconds, feedback);
    this.updateBoundaryGlow(elapsedSeconds, frame.status, feedback);
  }

  dispose(): void {
    this.snakeGeometry.dispose();
    this.bodyMaterial.dispose();
    this.foodMaterial.dispose();
    this.boundaryMaterial.dispose();
    this.predictionLine.dispose();
    this.headRig.dispose();
    this.foodMesh.geometry.dispose();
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
    points: RenderPoint[],
    feedback: { eatPulse: number; crashPulse: number; startPulse: number },
  ): void {
    points.forEach((point, index) => {
      const mesh = this.snakeMeshes[index];

      if (!mesh) {
        return;
      }

      const segmentIndex = index + 1;
      const wave = getSnakeBodyWave(segmentIndex, feedback.eatPulse);
      mesh.scale.setScalar(getBodySegmentScale(segmentIndex) + wave.scaleBoost);
      mesh.position.copy(toWorldPosition(point, this.gridSize));
      mesh.position.y = 0.34 + wave.lift;
      mesh.rotation.y = feedback.crashPulse * 0.08;
    });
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

function getBodySegmentScale(index: number): number {
  return 0.92 - Math.min(index - 1, 5) * 0.015;
}

