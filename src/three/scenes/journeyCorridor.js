import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

/**
 * Scene 04 (Experience & Education):
 * Transition particle tunnel from Project Universe into a lit corridor
 * with gates corresponding to #journey .timeline-item entries.
 */
export function createJourneyCorridor({ densityScale = 1 }) {
  const group = new THREE.Group();
  group.name = 'scene-04-journey';

  const glowColor = new THREE.Color(THEME.primaryGlow);
  const creamColor = new THREE.Color(THEME.secondary);
  const primaryColor = new THREE.Color(THEME.primary);

  const timelineCount = Math.max(2, document.querySelectorAll('#journey .timeline-item').length);

  // 1. Corridor floor rails (z = -58 to -84, y = 6.2)
  const railGeo = new THREE.BufferGeometry();
  const railPositions = [
    -3.8, 6.2, -58, -3.8, 6.2, -84,
     3.8, 6.2, -58,  3.8, 6.2, -84,
    -5.4, 6.2, -58, -5.4, 6.2, -84,
     5.4, 6.2, -58,  5.4, 6.2, -84,
  ];
  railGeo.setAttribute('position', new THREE.Float32BufferAttribute(railPositions, 3));
  const railMat = new THREE.LineBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.45,
  });
  group.add(new THREE.LineSegments(railGeo, railMat));

  // 2. Architectural gates (one per timeline milestone: Experience + Education)
  const gateGeo = new THREE.BoxGeometry(8.6, 5.8, 0.22);
  const gateEdgesGeo = new THREE.EdgesGeometry(gateGeo);
  const gateMat = new THREE.LineBasicMaterial({
    color: creamColor,
    transparent: true,
    opacity: 0.55,
  });

  const gates = [];
  for (let i = 0; i < timelineCount; i++) {
    const z = -64 - i * 11;
    const gate = new THREE.LineSegments(gateEdgesGeo, gateMat);
    gate.position.set(0, 9.1, z);
    group.add(gate);
    gates.push(gate);
  }

  // 3. Tunnel of streaming particles connecting Projects -> Corridor
  const pCount = Math.max(60, Math.round(180 * densityScale));
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const a = (i / pCount) * Math.PI * 6;
    const r = 4.2 + (i % 5) * 0.45;
    pPos[i * 3] = Math.cos(a) * r;
    pPos[i * 3 + 1] = 9.5 + Math.sin(a) * r * 0.7;
    pPos[i * 3 + 2] = -52 - (i / pCount) * 32;
  }
  const tunnelGeo = new THREE.BufferGeometry();
  tunnelGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const tunnelMat = new THREE.PointsMaterial({
    color: primaryColor.clone().lerp(glowColor, 0.6),
    size: 0.16,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tunnelPoints = new THREE.Points(tunnelGeo, tunnelMat);
  group.add(tunnelPoints);

  function update(elapsed) {
    tunnelPoints.rotation.z = elapsed * 0.08;
    gateMat.opacity = 0.45 + 0.2 * Math.sin(elapsed * 1.4);
  }

  function dispose() {
    railGeo.dispose();
    railMat.dispose();
    gateGeo.dispose();
    gateEdgesGeo.dispose();
    gateMat.dispose();
    tunnelGeo.dispose();
    tunnelMat.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
