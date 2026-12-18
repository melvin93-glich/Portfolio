import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

/**
 * Scene 06 (Achievements):
 * A calm circular plaza with a ring of light pillars counted from
 * #achievements .achievement-list li in the DOM.
 */
export function createAchievementsPlaza() {
  const group = new THREE.Group();
  group.name = 'scene-06-achievements';

  const highlightCount = Math.max(1, document.querySelectorAll('#achievements .achievement-list li').length);
  const glowColor = new THREE.Color(THEME.primaryGlow);
  const creamColor = new THREE.Color(THEME.secondary);

  const centerZ = -124;
  const centerY = 7.5;
  const radius = 8.5;

  // 1. Calm plaza ring
  const ringGeo = new THREE.RingGeometry(radius - 0.35, radius + 0.35, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: glowColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.42,
  });
  const plazaRing = new THREE.Mesh(ringGeo, ringMat);
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.set(0, centerY, centerZ);
  group.add(plazaRing);

  // 2. Ring of light pillars (one per highlight)
  const pillarGeo = new THREE.CylinderGeometry(0.18, 0.34, 11, 14, 1, true);
  const pillarMat = new THREE.MeshBasicMaterial({
    color: creamColor,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const coreGeo = new THREE.CylinderGeometry(0.05, 0.05, 11, 8);
  const coreMat = new THREE.MeshBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.85,
  });

  const pillars = [];
  for (let i = 0; i < highlightCount; i++) {
    const angle = (i / highlightCount) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const z = centerZ + Math.sin(angle) * radius;

    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(x, centerY + 5.5, z);
    group.add(pillar);

    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.copy(pillar.position);
    group.add(core);

    pillars.push({ pillar, core, phase: i * 1.1 });
  }

  function update(elapsed) {
    group.rotation.y = Math.sin(elapsed * 0.15) * 0.05;
    pillarMat.opacity = 0.32 + 0.12 * Math.sin(elapsed * 1.3);
  }

  function dispose() {
    ringGeo.dispose();
    ringMat.dispose();
    pillarGeo.dispose();
    pillarMat.dispose();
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
