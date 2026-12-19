import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

function readSkillLayersFromDOM() {
  const groups = [...document.querySelectorAll('#stack .stack-group')];
  return groups.map((groupEl, layerIdx) => {
    const groupTitle = groupEl.querySelector('h3')?.textContent?.trim() || `Layer ${layerIdx + 1}`;
    const chips = [...groupEl.querySelectorAll('.stack-chips span')].map(span => ({
      label: span.textContent.trim(),
      groupTitle,
      layerIdx,
      el: span,
    }));
    return { groupTitle, layerIdx, chips };
  });
}

/**
 * Horizontal Scenes 05–07:
 * - Scene 05 (x = 120..140): Multi-layer 3D Neural Network (DOM-driven 30 skill nodes)
 * - Scene 06 (x = 152): Binary Search Tree / Algorithm Graph (DSA milestones)
 * - Scene 07 (x = 178): Output Signal Neural Convergence
 */
export function createNeuralCore() {
  const group = new THREE.Group();
  group.name = 'neural-core';

  const textColor = new THREE.Color(THEME.text);
  const accentColor = new THREE.Color(THEME.accent);
  const glowColor = new THREE.Color(THEME.accentGlow);

  const disposables = [];
  const register = obj => {
    disposables.push(obj);
    return obj;
  };

  // --- 1. Multi-layer Neural Network (Scene 05) ---
  const layers = readSkillLayersFromDOM();
  const nodes = layers.flatMap(l => l.chips);
  const nodeCount = Math.max(1, nodes.length);
  const layerNodes = [];
  const nodePositions = [];

  layers.forEach((layer, lIdx) => {
    const x = 122 + lIdx * 6.5;
    const count = Math.max(1, layer.chips.length);
    const cols = count > 6 ? 2 : 1;
    const rows = Math.ceil(count / cols);
    const refs = [];

    layer.chips.forEach((chip, cIdx) => {
      const row = cIdx % rows;
      const col = Math.floor(cIdx / rows);
      const y = ((rows - 1) * 0.5 - row) * 1.45 + 0.8;
      const z = -12 + (col - (cols - 1) * 0.5) * 3.0;
      const pos = new THREE.Vector3(x, y, z);
      nodePositions.push(pos);
      refs.push(pos);
    });
    layerNodes.push(refs);
  });

  const sphereGeo = register(new THREE.SphereGeometry(0.32, 14, 10));
  const sphereMat = register(new THREE.MeshStandardMaterial({
    color: textColor,
    emissive: accentColor,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.35,
  }));
  const nodeMesh = new THREE.InstancedMesh(sphereGeo, sphereMat, nodeCount);
  const dummy = new THREE.Object3D();
  nodePositions.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.updateMatrix();
    nodeMesh.setMatrixAt(i, dummy.matrix);
  });
  nodeMesh.instanceMatrix.needsUpdate = true;
  group.add(nodeMesh);

  // Synaptic edges between adjacent layers
  const edgePts = [];
  const activeEdges = [];
  for (let l = 0; l < layerNodes.length - 1; l++) {
    const aLayer = layerNodes[l];
    const bLayer = layerNodes[l + 1];
    aLayer.forEach((a, ai) => {
      for (let k = 0; k < Math.min(2, bLayer.length); k++) {
        const b = bLayer[(ai + k * 2) % bLayer.length];
        edgePts.push(a.x, a.y, a.z, b.x, b.y, b.z);
        activeEdges.push({ a, b, speed: 0.35 + ((ai + k) % 3) * 0.12, offset: (ai * 0.19) % 1 });
      }
    });
  }
  const edgeGeo = register(new THREE.BufferGeometry());
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePts, 3));
  const edgeMat = register(new THREE.LineBasicMaterial({ color: glowColor, transparent: true, opacity: 0.38 }));
  group.add(new THREE.LineSegments(edgeGeo, edgeMat));

  // Travelling forward-pass data packets
  const packetCount = Math.max(8, Math.min(28, activeEdges.length));
  const packetArr = new Float32Array(packetCount * 3);
  const packetGeo = register(new THREE.BufferGeometry());
  packetGeo.setAttribute('position', new THREE.BufferAttribute(packetArr, 3));
  const packetMat = register(new THREE.PointsMaterial({
    color: accentColor,
    size: 0.36,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  group.add(new THREE.Points(packetGeo, packetMat));

  // --- 2. Binary Tree / Algorithm Graph (Scene 06, x = 154) ---
  const treeOrigin = new THREE.Vector3(154, 4.2, -13);
  const treeNodes = [];
  const treeEdges = [];
  const buildTree = (pos, depth, spread) => {
    treeNodes.push(pos);
    if (depth === 0) return;
    const left = new THREE.Vector3(pos.x - spread, pos.y - 2.3, pos.z);
    const right = new THREE.Vector3(pos.x + spread, pos.y - 2.3, pos.z);
    treeEdges.push(pos, left, pos, right);
    buildTree(left, depth - 1, spread * 0.52);
    buildTree(right, depth - 1, spread * 0.52);
  };
  buildTree(treeOrigin, 3, 5.2);

  const treeEdgeGeo = register(new THREE.BufferGeometry().setFromPoints(treeEdges));
  const treeEdgeMat = register(new THREE.LineBasicMaterial({ color: textColor, transparent: true, opacity: 0.45 }));
  group.add(new THREE.LineSegments(treeEdgeGeo, treeEdgeMat));

  const treeNodeGeo = register(new THREE.OctahedronGeometry(0.32, 0));
  const treeNodeMat = register(new THREE.MeshBasicMaterial({ color: accentColor }));
  const treeMesh = new THREE.InstancedMesh(treeNodeGeo, treeNodeMat, treeNodes.length);
  treeNodes.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.scale.setScalar(i === 0 ? 1.45 : 1.0);
    dummy.updateMatrix();
    treeMesh.setMatrixAt(i, dummy.matrix);
  });
  treeMesh.instanceMatrix.needsUpdate = true;
  group.add(treeMesh);

  // --- 3. Converging Output Signal Cluster (Scene 07, x = 178) ---
  const outCenter = new THREE.Vector3(178, 0.8, -12);
  const outRingPts = [];
  const spokeCount = 12;
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    outRingPts.push(
      outCenter,
      new THREE.Vector3(
        outCenter.x + Math.cos(a) * 6.5,
        outCenter.y + Math.sin(a) * 4.2,
        outCenter.z - 2.5
      )
    );
  }
  const outGeo = register(new THREE.BufferGeometry().setFromPoints(outRingPts));
  const outMat = register(new THREE.LineBasicMaterial({ color: glowColor, transparent: true, opacity: 0.42 }));
  const outLines = new THREE.LineSegments(outGeo, outMat);
  group.add(outLines);

  const coreGeo = register(new THREE.IcosahedronGeometry(1.15, 1));
  const coreMat = register(new THREE.MeshBasicMaterial({ color: accentColor, wireframe: true, transparent: true, opacity: 0.8 }));
  const outCore = new THREE.Mesh(coreGeo, coreMat);
  outCore.position.copy(outCenter);
  group.add(outCore);

  let hoveredInstanceId = -1;
  const tmpVec = new THREE.Vector3();

  function setHoveredInstance(id) {
    hoveredInstanceId = id;
  }

  function getNodeMetadata(id) {
    return nodes[id] || null;
  }

  function update(elapsed) {
    for (let i = 0; i < nodeCount; i++) {
      const p = nodePositions[i];
      const bob = Math.sin(elapsed * 1.3 + i * 0.4) * 0.14;
      const scale = i === hoveredInstanceId ? 1.45 : 1.0;
      dummy.position.set(p.x, p.y + bob, p.z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      nodeMesh.setMatrixAt(i, dummy.matrix);
    }
    nodeMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < packetCount; i++) {
      const edge = activeEdges[i % Math.max(1, activeEdges.length)];
      if (!edge) break;
      const t = (elapsed * edge.speed + edge.offset) % 1;
      tmpVec.lerpVectors(edge.a, edge.b, t);
      packetArr[i * 3] = tmpVec.x;
      packetArr[i * 3 + 1] = tmpVec.y;
      packetArr[i * 3 + 2] = tmpVec.z;
    }
    packetGeo.attributes.position.needsUpdate = true;

    outCore.rotation.y = elapsed * 0.35;
    outCore.rotation.x = elapsed * 0.2;
  }

  function dispose() {
    disposables.forEach(d => d.dispose?.());
  }

  return {
    group,
    nodeMesh,
    setHoveredInstance,
    getNodeMetadata,
    update,
    dispose,
  };
}
