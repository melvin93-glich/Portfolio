import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

/**
 * Scene 04 (Experience & Education — GPU Execution Pipeline):
 * Parallel compute-lane traces and algorithmic checkpoint rings counted
 * from #journey .timeline-item entries in the DOM.
 */
export function createPipelineTunnel({ densityScale = 1 }) {
  const group = new THREE.Group();
  group.name = 'scene-04-pipeline';

  const accentColor = new THREE.Color(THEME.accent);
  const glowColor = new THREE.Color(THEME.accentGlow);
  const textColor = new THREE.Color(THEME.text);

  const timelineCount = Math.max(2, document.querySelectorAll('#journey .timeline-item').length);

  // 1. Parallel GPU execution bus lanes (z = -58 to -84)
  const laneGeo = new THREE.BufferGeometry();
  const lanePositions = [
    -3.8, 6.4, -58, -3.8, 6.4, -84,
     3.8, 6.4, -58,  3.8, 6.4, -84,
    -5.4, 7.6, -58, -5.4, 7.6, -84,
     5.4, 7.6, -58,  5.4, 7.6, -84,
  ];
  laneGeo.setAttribute('position', new THREE.Float32BufferAttribute(lanePositions, 3));
  const laneMat = new THREE.LineBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.45,
  });
  group.add(new THREE.LineSegments(laneGeo, laneMat));

  // 2. Algorithmic checkpoint rings (one per timeline milestone)
  const ringGeo = new THREE.TorusGeometry(4.6, 0.06, 12, 48);
  const ringMat = new THREE.MeshBasicMaterial({
    color: textColor,
    transparent: true,
    opacity: 0.5,
  });

  const checkpoints = [];
  for (let i = 0; i < timelineCount; i++) {
    const z = -64 - i * 11;
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, 9.1, z);
    group.add(ring);
    checkpoints.push(ring);
  }

  // 3. Streaming data-bus particles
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
    color: accentColor.clone().lerp(glowColor, 0.5),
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
    ringMat.opacity = 0.42 + 0.2 * Math.sin(elapsed * 1.4);
  }

  function dispose() {
    laneGeo.dispose();
    laneMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    tunnelGeo.dispose();
    tunnelMat.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
