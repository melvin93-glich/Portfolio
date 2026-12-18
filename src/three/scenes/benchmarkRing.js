import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

/**
 * Scene 06 (Achievements — Convergence Benchmarks):
 * Orbital benchmark columns counted dynamically from #achievements .achievement-list li.
 */
export function createBenchmarkRing() {
  const group = new THREE.Group();
  group.name = 'scene-06-benchmarks';

  const highlightCount = Math.max(1, document.querySelectorAll('#achievements .achievement-list li').length);
  const accentColor = new THREE.Color(THEME.accent);
  const glowColor = new THREE.Color(THEME.accentGlow);
  const textColor = new THREE.Color(THEME.text);

  const centerZ = -124;
  const centerY = 7.5;
  const radius = 8.5;

  const ringGeo = new THREE.RingGeometry(radius - 0.3, radius + 0.3, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.45,
  });
  const baseRing = new THREE.Mesh(ringGeo, ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.set(0, centerY, centerZ);
  group.add(baseRing);

  const colGeo = new THREE.CylinderGeometry(0.16, 0.3, 10.5, 14, 1, true);
  const colMat = new THREE.MeshBasicMaterial({
    color: textColor,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const coreGeo = new THREE.CylinderGeometry(0.05, 0.05, 10.5, 8);
  const coreMat = new THREE.MeshBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.85,
  });

  for (let i = 0; i < highlightCount; i++) {
    const angle = (i / highlightCount) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const z = centerZ + Math.sin(angle) * radius;

    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(x, centerY + 5.25, z);
    group.add(col);

    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.copy(col.position);
    group.add(core);
  }

  function update(elapsed) {
    group.rotation.y = Math.sin(elapsed * 0.15) * 0.05;
    colMat.opacity = 0.3 + 0.12 * Math.sin(elapsed * 1.3);
  }

  function dispose() {
    ringGeo.dispose();
    ringMat.dispose();
    colGeo.dispose();
    colMat.dispose();
    coreGeo.dispose();
    coreMat.dispose();
  }

  return {
    group,
    highlightCount,
    update,
    dispose,
  };
}
