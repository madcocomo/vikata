import * as THREE from 'three';
import type { GridSize } from '../../game/core/types';
import type { RenderPoint } from './animation';
import { toWorldPosition } from './worldTransform';

const LANE_HEIGHT = 0.035;
const LANE_OPACITY = 0.28;
const EDGE_INTENSITY = 0.14;
const CENTER_COLOR = new THREE.Color('#ffc85c');

export class FoodLaneHighlight {
  readonly root = new THREE.Group();
  readonly rowHighlight: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly columnHighlight: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  private lastFoodKey: string | null = null;

  constructor(private readonly gridSize: GridSize) {
    this.rowHighlight = createLaneMesh(gridSize.width, 1, gridSize.width, 1);
    this.columnHighlight = createLaneMesh(1, gridSize.height, 1, gridSize.height);
    this.root.add(this.rowHighlight, this.columnHighlight);
    this.root.visible = false;
  }

  update(food: RenderPoint | null): void {
    if (!food) {
      this.root.visible = false;
      this.lastFoodKey = null;
      return;
    }

    const nextFoodKey = `${food.x}:${food.y}`;
    this.root.visible = true;

    if (nextFoodKey === this.lastFoodKey) {
      return;
    }

    this.lastFoodKey = nextFoodKey;
    const world = toWorldPosition(food, this.gridSize);
    this.rowHighlight.position.set(0, LANE_HEIGHT, world.z);
    this.columnHighlight.position.set(world.x, LANE_HEIGHT, 0);
    applyLaneGradient(this.rowHighlight.geometry, 'x', world.x, this.gridSize.width / 2);
    applyLaneGradient(this.columnHighlight.geometry, 'z', world.z, this.gridSize.height / 2);
  }

  dispose(): void {
    disposeLaneMesh(this.rowHighlight);
    disposeLaneMesh(this.columnHighlight);
  }
}

function createLaneMesh(
  width: number,
  height: number,
  widthSegments: number,
  heightSegments: number,
): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const geometry = new THREE.PlaneGeometry(width, height, widthSegments, heightSegments);
  geometry.rotateX(-Math.PI / 2);
  geometry.setAttribute('color', createBaseColors(geometry));

  const material = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    vertexColors: true,
    transparent: true,
    opacity: LANE_OPACITY,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  material.toneMapped = false;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 1;
  return mesh;
}

function createBaseColors(geometry: THREE.PlaneGeometry): THREE.Float32BufferAttribute {
  const positions = geometry.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  const attribute = new THREE.Float32BufferAttribute(colors, 3);

  for (let index = 0; index < positions.count; index += 1) {
    attribute.setXYZ(index, EDGE_INTENSITY, EDGE_INTENSITY * 0.78, EDGE_INTENSITY * 0.3);
  }

  return attribute;
}

function applyLaneGradient(
  geometry: THREE.PlaneGeometry,
  axis: 'x' | 'z',
  focus: number,
  halfSpan: number,
): void {
  const positions = geometry.getAttribute('position');
  const colors = geometry.getAttribute('color') as THREE.BufferAttribute;

  for (let index = 0; index < positions.count; index += 1) {
    const coordinate = axis === 'x'
      ? positions.getX(index)
      : positions.getZ(index);
    const distanceRatio = Math.min(1, Math.abs(coordinate - focus) / Math.max(halfSpan, 0.001));
    const falloff = 1 - distanceRatio ** 1.35;
    const intensity = EDGE_INTENSITY + falloff * (1 - EDGE_INTENSITY);

    colors.setXYZ(
      index,
      CENTER_COLOR.r * intensity,
      CENTER_COLOR.g * intensity,
      CENTER_COLOR.b * intensity,
    );
  }

  colors.needsUpdate = true;
}

function disposeLaneMesh(
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>,
): void {
  mesh.geometry.dispose();
  mesh.material.dispose();
}
