import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

/**
 * Scene 02 (About Me): Vertical ring of light transition + quieter rooftop plaza
 * overlooking the digital city below.
 */
export function createAboutPlaza() {
  const group = new THREE.Group();
  group.name = 'scene-02-about';

  const glowColor = new THREE.Color(THEME.primaryGlow);
  const creamColor = new THREE.Color(THEME.secondary);
  const voidLightColor = new THREE.Color(THEME.voidLight);

  // 1. Vertical ring of light (City -> About transition gate)
  const gateGeo = new THREE.TorusGeometry(6.8, 0.11, 14, 72);
  const gateMat = new THREE.MeshBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.85,
  });
  const lightGate = new THREE.Mesh(gateGeo, gateMat);
  lightGate.position.set(0, 10.5, -4);
  group.add(lightGate);

  // Inner subtle cream halo
  const haloGeo = new THREE.TorusGeometry(6.35, 0.035, 10, 72);
  const haloMat = new THREE.MeshBasicMaterial({
    color: creamColor,
    transparent: true,
    opacity: 0.35,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.copy(lightGate.position);
  group.add(halo);

  // 2. Rooftop plaza deck (quieter composition above the city)
  const deckGeo = new THREE.BoxGeometry(18, 0.45, 20);
  const deckMat = new THREE.MeshStandardMaterial({
    color: voidLightColor,
    roughness: 0.82,
    metalness: 0.18,
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, 7.6, -15);
  group.add(deck);

  // Crisp perimeter rim on the rooftop plaza
  const edgesGeo = new THREE.EdgesGeometry(deckGeo);
  const edgesMat = new THREE.LineBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.4,
  });
  const deckRim = new THREE.LineSegments(edgesGeo, edgesMat);
  deckRim.position.copy(deck.position);
  group.add(deckRim);

  function update(elapsed) {
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 1.6);
    gateMat.opacity = 0.85 * pulse;
    haloMat.opacity = 0.32 * pulse;
  }

  function dispose() {
    gateGeo.dispose();
    gateMat.dispose();
    haloGeo.dispose();
    haloMat.dispose();
    deckGeo.dispose();
    deckMat.dispose();
    edgesGeo.dispose();
    edgesMat.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
