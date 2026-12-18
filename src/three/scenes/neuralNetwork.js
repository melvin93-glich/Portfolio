import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

/**
 * Reads skill groups and individual skill chips directly from #stack in the DOM.
 * Never hard-codes the node count.
 */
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
 * Scene 05 (Technology Core / Neural Network):
 * Reuses compute-core node anchor positions, morphing them into a layered network
 * of skill nodes with animated synaptic edges.
 */
export function createNeuralNetwork({ nodeAnchors = [] }) {
  const group = new THREE.Group();
  group.name = 'scene-05-neural';

  const layers = readSkillLayersFromDOM();
  const nodes = layers.flatMap(l => l.chips);
  const nodeCount = Math.max(1, nodes.length);

  const primaryColor = new THREE.Color(THEME.primary);
  const glowColor = new THREE.Color(THEME.primaryGlow);
  const creamColor = new THREE.Color(THEME.secondary);

  // Compute target positions per layer (z = -88 to -110)
  const layerCount = Math.max(1, layers.length);
  const layerNodes = [];
  let flatIdx = 0;

  layers.forEach((layer, lIdx) => {
    const z = -88 - (lIdx / Math.max(1, layerCount - 1)) * 22;
    const nInLayer = Math.max(1, layer.chips.length);
    const cols = Math.min(4, nInLayer);
    const rows = Math.ceil(nInLayer / cols);
    const currentLayerRefs = [];

    layer.chips.forEach((chip, cIdx) => {
      const col = cIdx % cols;
      const row = Math.floor(cIdx / cols);
      const tx = (col - (cols - 1) * 0.5) * 3.4;
      const ty = 10.5 + ((rows - 1) * 0.5 - row) * 2.4;
      const tz = z + ((cIdx % 2) - 0.5) * 1.1;

      const anchor = nodeAnchors[flatIdx % Math.max(1, nodeAnchors.length)] || {
        x: tx,
        y: ty - 6,
        z: tz + 60,
      };

      const record = {
        index: flatIdx,
        label: chip.label,
        groupTitle: chip.groupTitle,
        origin: new THREE.Vector3(anchor.x, anchor.y, anchor.z),
        target: new THREE.Vector3(tx, ty, tz),
        current: new THREE.Vector3(tx, ty, tz),
        phase: flatIdx * 0.45,
      };
      nodes[flatIdx]._record = record;
      currentLayerRefs.push(record);
      flatIdx += 1;
    });

    layerNodes.push(currentLayerRefs);
  });

  // 1. Instanced node spheres (1 draw call)
  const sphereGeo = new THREE.SphereGeometry(0.42, 16, 12);
  const sphereMat = new THREE.MeshStandardMaterial({
    color: creamColor,
    emissive: glowColor,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.35,
  });
  const nodeMesh = new THREE.InstancedMesh(sphereGeo, sphereMat, nodeCount);
  nodeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(nodeMesh);

  // 2. Tower-echo boxes that scale down as nodes scale up (1 draw call)
  const echoGeo = new THREE.BoxGeometry(1.1, 2.2, 1.1);
  const echoMat = new THREE.MeshBasicMaterial({
    color: primaryColor,
    wireframe: true,
    transparent: true,
    opacity: 0.35,
  });
  const echoMesh = new THREE.InstancedMesh(echoGeo, echoMat, nodeCount);
  echoMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(echoMesh);

  // 3. Synaptic edges between adjacent layers (1 draw call, animated drawRange)
  const edgePositions = [];
  for (let l = 0; l < layerNodes.length - 1; l++) {
    const fromLayer = layerNodes[l];
    const toLayer = layerNodes[l + 1];
    fromLayer.forEach((a, ai) => {
      // Connect each node to 2 nearest/strided nodes in next layer to keep visual clarity
      for (let k = 0; k < Math.min(2, toLayer.length); k++) {
        const b = toLayer[(ai + k * 2) % toLayer.length];
        edgePositions.push(
          a.target.x, a.target.y, a.target.z,
          b.target.x, b.target.y, b.target.z
        );
      }
    });
  }

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
  const totalEdgeVertices = edgePositions.length / 3;
  const edgeMat = new THREE.LineBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.42,
  });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  group.add(edges);

  const dummy = new THREE.Object3D();
  let hoveredInstanceId = -1;

  function setHoveredInstance(instanceId) {
    hoveredInstanceId = instanceId;
  }

  function getNodeMetadata(instanceId) {
    return nodes[instanceId] || null;
  }

  function update(elapsed, morphProgress = 1) {
    const m = THREE.MathUtils.clamp(morphProgress, 0, 1);
    const eased = m * m * (3 - 2 * m);

    for (let i = 0; i < nodeCount; i++) {
      const rec = nodes[i]._record;
      if (!rec) continue;

      rec.current.lerpVectors(rec.origin, rec.target, eased);
      const bob = Math.sin(elapsed * 1.4 + rec.phase) * 0.14 * eased;
      const hoverBoost = i === hoveredInstanceId ? 1.45 : 1.0;

      // Node spheres scale up as morph completes
      const nodeScale = Math.max(0.001, eased * hoverBoost);
      dummy.position.set(rec.current.x, rec.current.y + bob, rec.current.z);
      dummy.scale.setScalar(nodeScale);
      dummy.updateMatrix();
      nodeMesh.setMatrixAt(i, dummy.matrix);

      // Tower echoes scale down as morph completes
      const boxScale = Math.max(0.001, 1.0 - eased);
      dummy.position.copy(rec.current);
      dummy.scale.setScalar(boxScale);
      dummy.updateMatrix();
      echoMesh.setMatrixAt(i, dummy.matrix);
    }

    nodeMesh.instanceMatrix.needsUpdate = true;
    echoMesh.instanceMatrix.needsUpdate = true;
    echoMat.opacity = 0.35 * (1 - eased);

    // Draw synaptic edges in as nodes settle
    const edgeProgress = THREE.MathUtils.smoothstep(eased, 0.35, 1.0);
    const vertexCount = Math.floor((totalEdgeVertices / 2) * edgeProgress) * 2;
    edgeGeo.setDrawRange(0, vertexCount);
    edgeMat.opacity = 0.42 * edgeProgress;
  }

  function dispose() {
    sphereGeo.dispose();
    sphereMat.dispose();
    echoGeo.dispose();
    echoMat.dispose();
    edgeGeo.dispose();
    edgeMat.dispose();
  }

  return {
    group,
    nodeMesh,
    nodeCount,
    setHoveredInstance,
    getNodeMetadata,
    update,
    dispose,
  };
}
