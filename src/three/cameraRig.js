import * as THREE from 'three';

/**
 * Horizontal left-to-right spline camera rig spanning Scenes 01–07 along +X.
 */
export class CameraRig {
  constructor(camera) {
    this.camera = camera;

    this.positionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.8, 12),    // 01 CPU & Kernel
      new THREE.Vector3(24, 2.2, 11),   // 02 GPU & About
      new THREE.Vector3(56, 2.4, 10),   // 03 Project Engine (start)
      new THREE.Vector3(82, 2.0, 10),   // 03 Project Engine (end)
      new THREE.Vector3(106, 2.2, 11),  // 04 Git Pipeline & Experience
      new THREE.Vector3(132, 1.8, 11),  // 05 Neural Core
      new THREE.Vector3(154, 1.8, 12),  // 06 Algorithm Tree
      new THREE.Vector3(178, 1.6, 11),  // 07 Output Signal
    ]);

    this.lookAtCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4, 0.2, -12),
      new THREE.Vector3(27, 0.6, -14),
      new THREE.Vector3(60, 1.4, -12),
      new THREE.Vector3(84, 1.4, -12),
      new THREE.Vector3(106, 0.4, -13),
      new THREE.Vector3(132, 0.8, -12),
      new THREE.Vector3(154, 0.4, -13),
      new THREE.Vector3(178, 0.8, -12),
    ]);

    this.introStartPos = new THREE.Vector3(-12, 14, 28);
    this.introStartLook = new THREE.Vector3(5, -0.5, -12);
    this.introDuration = 3.2;
    this.introElapsed = 0;
    this.introComplete = false;

    this.targetT = 0;
    this.currentT = 0;
    this.pointer = new THREE.Vector2(0, 0);
    this.smoothedPointer = new THREE.Vector2(0, 0);

    this._pos = new THREE.Vector3();
    this._look = new THREE.Vector3();
    this._entryPos = this.positionCurve.getPointAt(0);
    this._entryLook = this.lookAtCurve.getPointAt(0);
  }

  setPointer(nx, ny) {
    this.pointer.set(nx, ny);
  }

  setScrollProgress(t) {
    this.targetT = THREE.MathUtils.clamp(t, 0, 1);
  }

  skipIntro() {
    this.introElapsed = this.introDuration;
    this.introComplete = true;
  }

  update(dt, enablePointerSway = true) {
    if (!this.introComplete) {
      this.introElapsed = Math.min(this.introDuration, this.introElapsed + dt);
      const raw = this.introElapsed / this.introDuration;
      const eased = 1 - Math.pow(1 - raw, 3);
      this.camera.position.lerpVectors(this.introStartPos, this._entryPos, eased);
      this._look.lerpVectors(this.introStartLook, this._entryLook, eased);
      this.camera.lookAt(this._look);
      if (raw >= 1) this.introComplete = true;
      return;
    }

    const damp = 1 - Math.exp(-6.0 * dt);
    this.currentT = THREE.MathUtils.lerp(this.currentT, this.targetT, damp);

    this.positionCurve.getPointAt(this.currentT, this._pos);
    this.lookAtCurve.getPointAt(this.currentT, this._look);

    if (enablePointerSway) {
      const pDamp = 1 - Math.exp(-4.0 * dt);
      this.smoothedPointer.lerp(this.pointer, pDamp);
      this._pos.x += this.smoothedPointer.x * 0.9;
      this._pos.y += this.smoothedPointer.y * 0.7;
    } else {
      this.smoothedPointer.set(0, 0);
    }

    this.camera.position.copy(this._pos);
    this.camera.lookAt(this._look);
  }
}
