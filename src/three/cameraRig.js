import * as THREE from 'three';

/**
 * Continuous spline-based camera rig for "The Forward Pass".
 * Scene 00: time-based aerial descent (~4.5s) to street level, then hands off to scroll.
 * Scenes 01-07: continuous CatmullRomCurve3 flight with pointer sway.
 */
export class CameraRig {
  constructor(camera) {
    this.camera = camera;

    // World waypoints along the continuous Forward Pass path
    this.positionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 5.5, 42),    // 01 Digital City entrance
      new THREE.Vector3(0, 4.2, 16),    // 01 Digital City avenue
      new THREE.Vector3(0, 11.5, -4),   // 02 About Plaza (rises through light gate)
      new THREE.Vector3(8, 17, -28),    // 03 Project Universe (spiral approach)
      new THREE.Vector3(-8, 19, -46),   // 03 Project Universe (spiral exit)
      new THREE.Vector3(0, 9, -68),     // 04 Journey Corridor
      new THREE.Vector3(0, 10, -94),    // 05 Neural Network
      new THREE.Vector3(0, 12, -120),   // 06 Achievements Plaza
      new THREE.Vector3(0, 28, -148),   // 07 Contact Constellation pull-back
    ]);

    this.lookAtCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.5, 22),
      new THREE.Vector3(0, 4.5, -4),
      new THREE.Vector3(0, 10, -24),
      new THREE.Vector3(0, 15, -38),
      new THREE.Vector3(0, 12, -58),
      new THREE.Vector3(0, 8, -84),
      new THREE.Vector3(0, 10, -112),
      new THREE.Vector3(0, 11, -134),
      new THREE.Vector3(0, 10, -90),
    ]);

    this.introStartPos = new THREE.Vector3(0, 52, 76);
    this.introStartLook = new THREE.Vector3(0, 2, 18);
    this.introDuration = 4.5;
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
      // Cubic ease-out descent
      const eased = 1 - Math.pow(1 - raw, 3);

      this.camera.position.lerpVectors(this.introStartPos, this._entryPos, eased);
      this._look.lerpVectors(this.introStartLook, this._entryLook, eased);
      this.camera.lookAt(this._look);

      if (raw >= 1) {
        this.introComplete = true;
      }
      return;
    }

    const damp = 1 - Math.exp(-5.5 * dt);
    this.currentT = THREE.MathUtils.lerp(this.currentT, this.targetT, damp);

    this.positionCurve.getPointAt(this.currentT, this._pos);
    this.lookAtCurve.getPointAt(this.currentT, this._look);

    if (enablePointerSway) {
      const pDamp = 1 - Math.exp(-4.0 * dt);
      this.smoothedPointer.lerp(this.pointer, pDamp);
      this._pos.x += this.smoothedPointer.x * 1.4;
      this._pos.y += this.smoothedPointer.y * 0.85;
    } else {
      this.smoothedPointer.set(0, 0);
    }

    this.camera.position.copy(this._pos);
    this.camera.lookAt(this._look);
  }
}
