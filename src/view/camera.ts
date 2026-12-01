import * as THREE from 'three';
import { TUNING } from '../config/tuning';

export function computeCameraDistanceZ(viewWidthM: number, fovDeg: number, aspect: number): number {
  const halfFovRad = THREE.MathUtils.degToRad(fovDeg) * 0.5;
  const safeAspect = Math.max(aspect, 0.1);
  return viewWidthM / (2 * safeAspect * Math.tan(halfFovRad));
}

export class LevelCamera {
  readonly camera: THREE.PerspectiveCamera;
  private viewWidthM: number;
  private x = 0;
  private minX = -5;
  private maxX = 185;
  private lockedX: number | null = null;

  constructor(aspect: number, viewWidthM = TUNING.cameraDefaultViewWidthM) {
    this.viewWidthM = viewWidthM;
    this.camera = new THREE.PerspectiveCamera(
      TUNING.cameraFovDeg,
      Math.max(aspect, 0.1),
      TUNING.cameraNearM,
      TUNING.cameraFarM,
    );
    this.syncTransform();
  }

  setBounds(minX: number, maxX: number): void {
    this.minX = minX;
    this.maxX = maxX;
    this.x = THREE.MathUtils.clamp(this.x, this.minX, this.maxX);
    if (this.lockedX !== null) {
      this.lockedX = THREE.MathUtils.clamp(this.lockedX, this.minX, this.maxX);
    }
    this.syncTransform();
  }

  setViewWidthM(viewWidthM: number): void {
    this.viewWidthM = viewWidthM;
    this.syncTransform();
  }

  setAspect(aspect: number): void {
    this.camera.aspect = Math.max(aspect, 0.1);
    this.camera.updateProjectionMatrix();
    this.syncTransform();
  }

  setX(x: number): void {
    this.x = THREE.MathUtils.clamp(x, this.minX, this.maxX);
    this.syncTransform();
  }

  getX(): number {
    return this.x;
  }

  lockX(x: number | null): void {
    if (x === null) {
      this.lockedX = null;
      return;
    }
    this.lockedX = THREE.MathUtils.clamp(x, this.minX, this.maxX);
    this.x = this.lockedX;
    this.syncTransform();
  }

  isLocked(): boolean {
    return this.lockedX !== null;
  }

  update(dt: number, panInput: -1 | 0 | 1): void {
    if (this.lockedX !== null) {
      this.x = this.lockedX;
    } else if (panInput !== 0) {
      this.x = THREE.MathUtils.clamp(
        this.x + panInput * TUNING.cameraPanSpeedMps * dt,
        this.minX,
        this.maxX,
      );
    }
    this.syncTransform();
  }

  private syncTransform(): void {
    const distZ = computeCameraDistanceZ(
      this.viewWidthM,
      this.camera.fov,
      this.camera.aspect,
    );
    this.camera.position.set(this.x, TUNING.cameraBaseYM, distZ);
    this.camera.lookAt(this.x, TUNING.cameraBaseYM, 0);
  }
}
