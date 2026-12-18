import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

import circuitVert from '../shaders/circuitGrid.vert.glsl?raw';
import circuitFrag from '../shaders/circuitGrid.frag.glsl?raw';
import dataStreamVert from '../shaders/dataStream.vert.glsl?raw';
import dataStreamFrag from '../shaders/dataStream.frag.glsl?raw';

function createSeededRng(seed = 4096) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates an offscreen 4x4 canvas texture atlas of crisp programming & AI glyphs.
 */
function createCodeGlyphAtlas() {
  const tokens = [
    '0x', '=>', 'λ', '∇',
    'Σ', 'NN', 'AI', '{}',
    'fn', 'O(n)', '01', 'ML',
    'GPU', 'RAG', 'API', '::',
  ];
  const size = 512;
  const cell = size / 4;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 42px ui-monospace, SFMono-Regular, Menlo, monospace';

  tokens.forEach((tok, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const cx = col * cell + cell * 0.5;
    const cy = row * cell + cell * 0.5;
    ctx.fillStyle = idx % 3 === 0 ? THEME.accent : THEME.text;
    ctx.fillText(tok, cx, cy);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Scene 00 (System Initialization) + Scene 01 (The Digital Universe / Compute Core).
 * Pure computational environment: PCB circuit-board plane, interconnected compute nodes,
 * floating programming code glyphs, and GPU data streams.
 */
export function createComputeCore({ densityScale = 1, pixelRatio = 1 }) {
  const group = new THREE.Group();
  group.name = 'scene-01-compute-core';

  const rng = createSeededRng(2026);
  const accentColor = new THREE.Color(THEME.accent);
  const glowColor = new THREE.Color(THEME.accentGlow);
  const textColor = new THREE.Color(THEME.text);
  const bgColor = new THREE.Color(THEME.background);

  // 1. Procedural PCB circuit-board plane (1 draw call)
  const pcbGeo = new THREE.PlaneGeometry(240, 220, 1, 1);
  pcbGeo.rotateX(-Math.PI / 2);
  const pcbMat = new THREE.ShaderMaterial({
    vertexShader: circuitVert,
    fragmentShader: circuitFrag,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uBoot: { value: 0 },
      uBg: { value: bgColor },
      uAccent: { value: accentColor },
      uGlow: { value: glowColor },
      uText: { value: textColor },
    },
  });
  const pcbPlane = new THREE.Mesh(pcbGeo, pcbMat);
  pcbPlane.position.set(0, -1.2, -35);
  group.add(pcbPlane);

  // 2. Interconnected computational cluster nodes (InstancedMesh + LineSegments)
  const nodeCount = Math.max(24, Math.round(72 * densityScale));
  const nodeAnchors = [];
  const nodeGeo = new THREE.OctahedronGeometry(0.45, 0);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: textColor,
    emissive: accentColor,
    emissiveIntensity: 0.75,
    roughness: 0.28,
    metalness: 0.55,
    wireframe: true,
  });
  const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < nodeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (4.5 + rng() * 14);
    const y = 1.2 + rng() * 11.5;
    const z = 36 - rng() * 58;
    const scale = 0.55 + rng() * 1.1;

    dummy.position.set(x, y, z);
    dummy.scale.setScalar(scale);
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, 0);
    dummy.updateMatrix();
    nodesMesh.setMatrixAt(i, dummy.matrix);

    nodeAnchors.push({ x, y, z });
  }
  nodesMesh.instanceMatrix.needsUpdate = true;
  group.add(nodesMesh);

  // Connect nearby computational nodes with subtle circuit links
  const linkPts = [];
  for (let i = 0; i < nodeAnchors.length; i++) {
    const a = nodeAnchors[i];
    for (let j = i + 1; j < nodeAnchors.length; j++) {
      const b = nodeAnchors[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dz = a.z - b.z;
      if (dx * dx + dy * dy + dz * dz < 110) {
        linkPts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
  }
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute('position', new THREE.Float32BufferAttribute(linkPts, 3));
  const linkMat = new THREE.LineBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.22,
  });
  const linkLines = new THREE.LineSegments(linkGeo, linkMat);
  group.add(linkLines);

  // 3. Floating programming code / token glyphs (canvas atlas, 1 draw call)
  const glyphAtlas = createCodeGlyphAtlas();
  const glyphCount = Math.max(18, Math.round(48 * densityScale));
  const glyphGroup = new THREE.Group();
  const glyphGeo = new THREE.PlaneGeometry(1.5, 1.5);
  const glyphMat = new THREE.MeshBasicMaterial({
    map: glyphAtlas,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glyphMesh = new THREE.InstancedMesh(glyphGeo, glyphMat, glyphCount);
  const uvOffsets = new Float32Array(glyphCount * 2);

  // Custom shader injection on MeshBasicMaterial to pick 1 of 16 atlas cells per instance
  glyphMat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 aAtlasOffset;\nvarying vec2 vAtlasOffset;'
      )
      .replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvAtlasOffset = aAtlasOffset;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vAtlasOffset;'
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec2 atlasUv = vMapUv * 0.25 + vAtlasOffset;
          vec4 sampledDiffuseColor = texture2D( map, atlasUv );
          diffuseColor *= sampledDiffuseColor;
        #endif`
      );
  };

  for (let i = 0; i < glyphCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (5.2 + rng() * 11);
    const y = 1.8 + rng() * 9.5;
    const z = 34 - rng() * 54;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.8 + rng() * 0.6);
    dummy.updateMatrix();
    glyphMesh.setMatrixAt(i, dummy.matrix);

    const cellIdx = i % 16;
    uvOffsets[i * 2] = (cellIdx % 4) * 0.25;
    uvOffsets[i * 2 + 1] = 0.75 - Math.floor(cellIdx / 4) * 0.25;
  }
  glyphGeo.setAttribute('aAtlasOffset', new THREE.InstancedBufferAttribute(uvOffsets, 2));
  glyphMesh.instanceMatrix.needsUpdate = true;
  glyphGroup.add(glyphMesh);
  group.add(glyphGroup);

  // 4. Directional GPU data-stream particles (1 draw call)
  const particleCount = Math.max(120, Math.round(380 * densityScale));
  const pPos = new Float32Array(particleCount * 3);
  const pSpeed = new Float32Array(particleCount);
  const pOffset = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (rng() - 0.5) * 14;
    pPos[i * 3 + 1] = 0.2 + rng() * 9.5;
    pPos[i * 3 + 2] = -34 + rng() * 76;
    pSpeed[i] = 4.5 + rng() * 8.0;
    pOffset[i] = rng();
  }

  const streamGeo = new THREE.BufferGeometry();
  streamGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  streamGeo.setAttribute('aSpeed', new THREE.BufferAttribute(pSpeed, 1));
  streamGeo.setAttribute('aOffset', new THREE.BufferAttribute(pOffset, 1));

  const streamMat = new THREE.ShaderMaterial({
    vertexShader: dataStreamVert,
    fragmentShader: dataStreamFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uGlow: { value: glowColor },
      uCream: { value: textColor },
    },
  });

  const dataStream = new THREE.Points(streamGeo, streamMat);
  group.add(dataStream);

  function update(elapsed, bootProgress = 1) {
    pcbMat.uniforms.uTime.value = elapsed;
    pcbMat.uniforms.uBoot.value = THREE.MathUtils.clamp(bootProgress, 0.05, 1);
    streamMat.uniforms.uTime.value = elapsed;

    const s = THREE.MathUtils.clamp(bootProgress, 0.08, 1);
    nodesMesh.scale.setScalar(s);
    linkMat.opacity = 0.22 * s;
    glyphMat.opacity = 0.65 * s;
  }

  function setPixelRatio(pr) {
    streamMat.uniforms.uPixelRatio.value = pr;
  }

  function dispose() {
    pcbGeo.dispose();
    pcbMat.dispose();
    nodeGeo.dispose();
    nodeMat.dispose();
    linkGeo.dispose();
    linkMat.dispose();
    glyphAtlas.dispose();
    glyphGeo.dispose();
    glyphMat.dispose();
    streamGeo.dispose();
    streamMat.dispose();
  }

  return {
    group,
    nodeAnchors,
    update,
    setPixelRatio,
    dispose,
  };
}
