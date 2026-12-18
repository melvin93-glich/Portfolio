import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

/**
 * Scene 02 (About Me — Feature Extraction Matrix):
 * Orbital attention ring transition + calm 3D tensor lattice representing
 * AI feature extraction & computational identity.
 */
export function createTensorMatrix() {
  const group = new THREE.Group();
  group.name = 'scene-02-tensor-matrix';

  const accentColor = new THREE.Color(THEME.accent);
  const glowColor = new THREE.Color(THEME.accentGlow);
  const textColor = new THREE.Color(THEME.text);

  // 1. Orbital attention ring (Compute Core -> Tensor Matrix gate)
  const ringGeo = new THREE.TorusGeometry(6.8, 0.09, 14, 72);
  const ringMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.85,
  });
  const attentionRing = new THREE.Mesh(ringGeo, ringMat);
  attentionRing.position.set(0, 10.5, -4);
  group.add(attentionRing);

  const innerRingGeo = new THREE.TorusGeometry(6.35, 0.03, 10, 72);
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: textColor,
    transparent: true,
    opacity: 0.35,
  });
  const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
  innerRing.position.copy(attentionRing.position);
  group.add(innerRing);

  // 2. 4x4x4 3D Tensor Lattice (1 InstancedMesh draw call)
  const dim = 4;
  const total = dim * dim * dim;
  const cellGeo = new THREE.BoxGeometry(0.48, 0.48, 0.48);
  const cellMat = new THREE.MeshStandardMaterial({
    color: textColor,
    emissive: glowColor,
    emissiveIntensity: 0.42,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });
  const tensorMesh = new THREE.InstancedMesh(cellGeo, cellMat, total);
  const dummy = new THREE.Object3D();
  const baseCoords = [];

  let idx = 0;
  for (let x = 0; x < dim; x++) {
    for (let y = 0; y < dim; y++) {
      for (let z = 0; z < dim; z++) {
        const px = (x - 1.5) * 2.4;
        const py = 10.5 + (y - 1.5) * 1.75;
        const pz = -15 + (z - 1.5) * 2.4;
        baseCoords.push({ x: px, y: py, z: pz, phase: idx * 0.28 });
        dummy.position.set(px, py, pz);
        dummy.updateMatrix();
        tensorMesh.setMatrixAt(idx, dummy.matrix);
        idx += 1;
      }
    }
  }
  tensorMesh.instanceMatrix.needsUpdate = true;
  group.add(tensorMesh);

  function update(elapsed) {
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 1.5);
    ringMat.opacity = 0.85 * pulse;
    innerRingMat.opacity = 0.32 * pulse;
    attentionRing.rotation.z = elapsed * 0.08;

    for (let i = 0; i < total; i++) {
      const c = baseCoords[i];
      const s = 0.85 + 0.25 * Math.sin(elapsed * 1.4 + c.phase);
      dummy.position.set(c.x, c.y, c.z);
      dummy.scale.setScalar(s);
      dummy.rotation.y = elapsed * 0.25 + c.phase * 0.2;
      dummy.updateMatrix();
      tensorMesh.setMatrixAt(i, dummy.matrix);
    }
    tensorMesh.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    ringGeo.dispose();
    ringMat.dispose();
    innerRingGeo.dispose();
    innerRingMat.dispose();
    cellGeo.dispose();
    cellMat.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
