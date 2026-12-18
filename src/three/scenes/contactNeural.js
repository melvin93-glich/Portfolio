import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

function createSeededRng(seed = 9001) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Scene 07 (Connection Established — Intelligent Neural Computational Network):
 * Multi-layered neural nodes, interconnected pathways, and data-pulse particles
 * travelling smoothly along selected connections behind #contact.
 */
export function createContactNeural({ densityScale = 1 } = {}) {
  const group = new THREE.Group();
  group.name = 'scene-07-contact-neural';

  const rng = createSeededRng(777);
  const textColor = new THREE.Color(THEME.text);
  const accentColor = new THREE.Color(THEME.accent);

  const centerZ = -134;
  const centerY = 17.5;

  const totalNodes = Math.max(24, Math.round(52 * densityScale));
  const activeCount = Math.max(6, Math.round(totalNodes * 0.22));
  const passiveCount = totalNodes - activeCount;

  const nodes = [];
  for (let i = 0; i < totalNodes; i++) {
    const layer = i % 3; // 3 depth layers for subtle parallax
    const x = (rng() - 0.5) * 30;
    const y = centerY + (rng() - 0.5) * 16;
    const z = centerZ - layer * 5.5 + (rng() - 0.5) * 4;
    nodes.push({
      pos: new THREE.Vector3(x, y, z),
      basePos: new THREE.Vector3(x, y, z),
      active: i < activeCount,
      phase: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 0.5,
    });
  }

  // 1. Passive muted ivory neural nodes (1 draw call)
  const nodeGeo = new THREE.SphereGeometry(0.18, 12, 10);
  const passiveMat = new THREE.MeshBasicMaterial({
    color: textColor,
    transparent: true,
    opacity: 0.48,
  });
  const passiveMesh = new THREE.InstancedMesh(nodeGeo, passiveMat, passiveCount);
  group.add(passiveMesh);

  // 2. Selective #FF5A1F active compute nodes (1 draw call)
  const activeGeo = new THREE.SphereGeometry(0.25, 14, 12);
  const activeMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.85,
  });
  const activeMesh = new THREE.InstancedMesh(activeGeo, activeMat, activeCount);
  group.add(activeMesh);

  // 3. Neural pathway connections (muted ivory + selective orange)
  const passiveLinePts = [];
  const activeLinePts = [];
  const activeEdges = [];

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const distSq = nodes[i].basePos.distanceToSquared(nodes[j].basePos);
      if (distSq < 82) {
        const isHighlighted = nodes[i].active && nodes[j].active;
        if (isHighlighted || (nodes[i].active && activeEdges.length < 28 && rng() > 0.55)) {
          activeLinePts.push(
            nodes[i].basePos.x, nodes[i].basePos.y, nodes[i].basePos.z,
            nodes[j].basePos.x, nodes[j].basePos.y, nodes[j].basePos.z
          );
          activeEdges.push({ a: nodes[i], b: nodes[j], speed: 0.25 + rng() * 0.35, offset: rng() });
        } else {
          passiveLinePts.push(
            nodes[i].basePos.x, nodes[i].basePos.y, nodes[i].basePos.z,
            nodes[j].basePos.x, nodes[j].basePos.y, nodes[j].basePos.z
          );
        }
      }
    }
  }

  const passiveLineGeo = new THREE.BufferGeometry();
  passiveLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(passiveLinePts, 3));
  const passiveLineMat = new THREE.LineBasicMaterial({
    color: textColor,
    transparent: true,
    opacity: 0.14,
  });
  group.add(new THREE.LineSegments(passiveLineGeo, passiveLineMat));

  const activeLineGeo = new THREE.BufferGeometry();
  activeLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(activeLinePts, 3));
  const activeLineMat = new THREE.LineBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.36,
  });
  group.add(new THREE.LineSegments(activeLineGeo, activeLineMat));

  // 4. Data-pulse particles travelling along selected neural connections (1 draw call)
  const pulseCount = Math.max(8, activeEdges.length);
  const pulsePositions = new Float32Array(pulseCount * 3);
  const pulseGeo = new THREE.BufferGeometry();
  pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3));
  const pulseMat = new THREE.PointsMaterial({
    color: accentColor,
    size: 0.32,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
  group.add(pulsePoints);

  const dummy = new THREE.Object3D();
  const tmpVec = new THREE.Vector3();

  function update(elapsed, scrollProgress = 1) {
    // Subtle scroll-linked depth drift
    group.rotation.y = (scrollProgress - 0.9) * 0.25 + Math.sin(elapsed * 0.12) * 0.04;

    let pIdx = 0;
    let aIdx = 0;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const dx = Math.sin(elapsed * n.speed + n.phase) * 0.22;
      const dy = Math.cos(elapsed * n.speed * 0.8 + n.phase) * 0.22;
      n.pos.set(n.basePos.x + dx, n.basePos.y + dy, n.basePos.z);

      dummy.position.copy(n.pos);
      if (n.active) {
        const s = 0.9 + 0.25 * Math.sin(elapsed * 1.8 + n.phase);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        activeMesh.setMatrixAt(aIdx++, dummy.matrix);
      } else {
        dummy.scale.setScalar(1.0);
        dummy.updateMatrix();
        passiveMesh.setMatrixAt(pIdx++, dummy.matrix);
      }
    }
    passiveMesh.instanceMatrix.needsUpdate = true;
    activeMesh.instanceMatrix.needsUpdate = true;

    // Advance travelling data packets along selected connections
    for (let i = 0; i < pulseCount; i++) {
      const edge = activeEdges[i % Math.max(1, activeEdges.length)];
      if (!edge) break;
      const t = (elapsed * edge.speed + edge.offset) % 1;
      tmpVec.lerpVectors(edge.a.pos, edge.b.pos, t);
      pulsePositions[i * 3] = tmpVec.x;
      pulsePositions[i * 3 + 1] = tmpVec.y;
      pulsePositions[i * 3 + 2] = tmpVec.z;
    }
    pulseGeo.attributes.position.needsUpdate = true;
  }

  function dispose() {
    nodeGeo.dispose();
    passiveMat.dispose();
    activeGeo.dispose();
    activeMat.dispose();
    passiveLineGeo.dispose();
    passiveLineMat.dispose();
    activeLineGeo.dispose();
    activeLineMat.dispose();
    pulseGeo.dispose();
    pulseMat.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
