import * as THREE from 'three';
import type { GridSize } from '../../game/core/types';
import type { RenderFrame } from './animation';
import { CameraController } from './cameraController';
import { getRendererQualityProfile } from './renderQuality';
import { WorldMeshes } from './worldMeshes';

const BASE_BACKGROUND = new THREE.Color('#02060f');
const EAT_BACKGROUND = new THREE.Color('#07172c');
const CRASH_BACKGROUND = new THREE.Color('#120611');

export class SceneRenderer {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(78, 1, 0.1, 100);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly worldMeshes: WorldMeshes;
  private readonly cameraController: CameraController;
  private readonly sceneColor = BASE_BACKGROUND.clone();

  constructor(canvas: HTMLCanvasElement, gridSize: GridSize) {
    const qualityProfile = getRendererQualityProfile(window.devicePixelRatio);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: qualityProfile.antialias,
      alpha: true,
      powerPreference: qualityProfile.powerPreference,
    });
    this.renderer.setPixelRatio(qualityProfile.pixelRatio);
    this.renderer.shadowMap.enabled = qualityProfile.shadows;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.scene.background = this.sceneColor;
    this.scene.fog = new THREE.Fog(this.sceneColor.clone(), 10, 28);
    addLights(this.scene, qualityProfile.shadows);
    this.worldMeshes = new WorldMeshes(this.scene, gridSize);
    this.cameraController = new CameraController(this.camera, gridSize);
  }

  resize(width: number, height: number): void {
    const safeHeight = Math.max(height, 1);
    this.camera.aspect = width / safeHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, safeHeight, false);
  }

  render(
    frame: RenderFrame,
    deltaSeconds: number,
    elapsedSeconds: number,
    feedback: { eatPulse: number; crashPulse: number; startPulse: number },
  ): void {
    this.applySceneFeedback(feedback);
    this.worldMeshes.update(frame, elapsedSeconds, feedback);
    this.cameraController.update(frame, deltaSeconds, feedback);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.worldMeshes.dispose();
    this.renderer.dispose();
  }

  private applySceneFeedback(feedback: {
    eatPulse: number;
    crashPulse: number;
  }): void {
    this.sceneColor.copy(BASE_BACKGROUND);
    this.sceneColor.lerp(EAT_BACKGROUND, feedback.eatPulse * 0.45);
    this.sceneColor.lerp(CRASH_BACKGROUND, feedback.crashPulse * 0.75);
    this.scene.background = this.sceneColor;

    if (this.scene.fog) {
      this.scene.fog.color.copy(this.sceneColor);
    }
  }
}

function addLights(scene: THREE.Scene, shadowsEnabled: boolean): void {
  scene.add(new THREE.HemisphereLight('#95b7ff', '#02040a', 1.4));

  const sunLight = new THREE.DirectionalLight('#ffffff', 1.2);
  sunLight.position.set(6, 12, 8);
  sunLight.castShadow = shadowsEnabled;
  sunLight.shadow.mapSize.setScalar(512);
  scene.add(sunLight);

  const accentLight = new THREE.PointLight('#1bdcff', 2.1, 22, 2);
  accentLight.position.set(0, 4.5, 0);
  scene.add(accentLight);
}
