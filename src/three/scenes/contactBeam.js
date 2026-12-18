import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

/**
 * Scene 07 (Cinematic Contact Ending):
 * One vertical beam of cream light marking the output of "The Forward Pass".
 */
export function createContactBeam() {
  const group = new THREE.Group();
  group.name = 'scene-07-contact';

  const creamColor = new THREE.Color(THEME.secondary);
  const glowColor = new THREE.Color(THEME.primaryGlow);

  const z = -138;
  const baseY = 7.5;

  // Inner bright cream core beam
  const coreGeo = new THREE.CylinderGeometry(0.16, 0.24, 96, 16, 1, true);
  const coreMat = new THREE.MeshBasicMaterial({
    color: creamColor,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreBeam = new THREE.Mesh(coreGeo, coreMat);
  coreBeam.position.set(0, baseY + 46, z);
  group.add(coreBeam);

  // Outer soft glow sheath
  const sheathGeo = new THREE.CylinderGeometry(0.65, 1.35, 96, 20, 1, true);
  const sheathMat = new THREE.MeshBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sheath = new THREE.Mesh(sheathGeo, sheathMat);
  sheath.position.copy(coreBeam.position);
  group.add(sheath);

  // Ground anchor halo
  const haloGeo = new THREE.RingGeometry(1.1, 2.2, 48);
  const haloMat = new THREE.MeshBasicMaterial({
    color: creamColor,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.set(0, baseY + 0.05, z);
  group.add(halo);

  function update(elapsed) {
    const pulse = 0.85 + 0.15 * Math.sin(elapsed * 1.8);
    coreMat.opacity = 0.72 * pulse;
    sheathMat.opacity = 0.22 * pulse;
    halo.scale.setScalar(0.95 + 0.08 * Math.sin(elapsed * 1.8));
  }

  function dispose() {
    coreGeo.dispose();
    coreMat.dispose();
    sheathGeo.dispose();
    sheathMat.dispose();
    haloGeo.dispose();
    haloMat.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
