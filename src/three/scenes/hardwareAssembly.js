import * as THREE from 'three';
import { THEME } from '../../config/theme.js';
import circuitVert from '../shaders/circuitGrid.vert.glsl?raw';
import circuitFrag from '../shaders/circuitGrid.frag.glsl?raw';

function createChipTopTexture(label, sublabel) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = THEME.surface;
  ctx.fillRect(0, 0, 512, 512);

  // Outer etched die border
  ctx.strokeStyle = 'rgba(220, 231, 240, 0.55)';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, 464, 464);

  // Corner pin-1 triangle marker in Sun Yellow
  ctx.fillStyle = THEME.accent;
  ctx.beginPath();
  ctx.moveTo(40, 40);
  ctx.lineTo(100, 40);
  ctx.lineTo(40, 100);
  ctx.closePath();
  ctx.fill();

  // Die contact pads
  ctx.strokeStyle = 'rgba(220, 231, 240, 0.22)';
  ctx.lineWidth = 3;
  for (let i = 96; i <= 416; i += 64) {
    ctx.strokeRect(i - 16, 40, 32, 20);
    ctx.strokeRect(i - 16, 452, 32, 20);
  }

  ctx.fillStyle = THEME.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 68px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(label, 256, 236);

  ctx.fillStyle = THEME.accent;
  ctx.font = '500 26px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(sublabel, 256, 304);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAttentionMatrixTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(31, 38, 47, 0.9)';
  ctx.fillRect(0, 0, 512, 512);

  const n = 8;
  const pad = 28;
  const cell = (512 - pad * 2) / n;

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      // Diagonal self-attention + sparse cross-attention weights
      const diag = Math.exp(-Math.abs(r - c) * 0.65);
      const sparse = ((r * 7 + c * 3) % 11 === 0) ? 0.55 : 0;
      const w = Math.min(1, diag * 0.85 + sparse);
      if (w > 0.6) {
        ctx.fillStyle = `rgba(255, 210, 31, ${0.28 + w * 0.62})`;
      } else {
        ctx.fillStyle = `rgba(220, 231, 240, ${0.08 + w * 0.42})`;
      }
      ctx.fillRect(pad + c * cell + 3, pad + r * cell + 3, cell - 6, cell - 6);
    }
  }

  ctx.strokeStyle = 'rgba(220, 231, 240, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 508);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Pure AI / ML / Computer Engineering 3D structures along +X:
 * - Motherboard PCB Plane (continuous circuit traces)
 * - CPU / Microprocessor Package with pin array (Scene 01, x = 5)
 * - Transformer Attention Matrix & Multi-Head Layers (Scene 02, x = 28)
 * - Computer Vision Feature-Map Stack & Detection Frame (Scene 02->03, x = 44)
 *
 * ZERO vehicles, ZERO railway carts, ZERO wheels, ZERO pillars.
 */
export function createHardwareAssembly() {
  const group = new THREE.Group();
  group.name = 'ai-hardware-assembly';

  const bgColor = new THREE.Color(THEME.background);
  const raisedColor = new THREE.Color(THEME.surfaceRaised);
  const textColor = new THREE.Color(THEME.text);
  const accentColor = new THREE.Color(THEME.accent);
  const glowColor = new THREE.Color(THEME.accentGlow);

  const disposables = [];
  const register = obj => {
    disposables.push(obj);
    return obj;
  };

  // 1. Motherboard PCB plane spanning the full horizontal journey
  const pcbGeo = register(new THREE.PlaneGeometry(340, 130));
  pcbGeo.rotateX(-Math.PI / 2);
  const pcbMat = register(new THREE.ShaderMaterial({
    vertexShader: circuitVert,
    fragmentShader: circuitFrag,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uBoot: { value: 1 },
      uBg: { value: bgColor },
      uAccent: { value: accentColor },
      uGlow: { value: glowColor },
      uText: { value: textColor },
    },
  }));
  const pcb = new THREE.Mesh(pcbGeo, pcbMat);
  pcb.position.set(92, -3.5, -10);
  group.add(pcb);

  // 2. 3D CPU / Microprocessor (Scene 01 hero centerpiece, offset behind portrait)
  const cpuGroup = new THREE.Group();
  cpuGroup.position.set(5.5, -0.4, -12);
  cpuGroup.rotation.set(0.32, -0.45, 0.08);

  const substrateGeo = register(new THREE.BoxGeometry(6.6, 0.42, 6.6));
  const substrateMat = register(new THREE.MeshStandardMaterial({
    color: raisedColor,
    roughness: 0.45,
    metalness: 0.35,
  }));
  cpuGroup.add(new THREE.Mesh(substrateGeo, substrateMat));

  const ihsGeo = register(new THREE.BoxGeometry(5.0, 0.4, 5.0));
  const ihsTex = register(createChipTopTexture('MJ-AI', 'CORE / X64 · ML'));
  const ihsMat = register(new THREE.MeshStandardMaterial({
    map: ihsTex,
    roughness: 0.32,
    metalness: 0.55,
  }));
  const ihs = new THREE.Mesh(ihsGeo, ihsMat);
  ihs.position.y = 0.4;
  cpuGroup.add(ihs);

  // CPU Contact Pin Array (InstancedMesh, 1 draw call)
  const pinGeo = register(new THREE.BoxGeometry(0.14, 0.52, 0.14));
  const pinMat = register(new THREE.MeshStandardMaterial({
    color: textColor,
    metalness: 0.78,
    roughness: 0.25,
  }));
  const gridDim = 8;
  const pins = new THREE.InstancedMesh(pinGeo, pinMat, gridDim * gridDim);
  const dummy = new THREE.Object3D();
  let pIdx = 0;
  for (let ix = 0; ix < gridDim; ix++) {
    for (let iz = 0; iz < gridDim; iz++) {
      dummy.position.set((ix - 3.5) * 0.72, -0.46, (iz - 3.5) * 0.72);
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pins.setMatrixAt(pIdx++, dummy.matrix);
    }
  }
  pins.instanceMatrix.needsUpdate = true;
  cpuGroup.add(pins);

  const socketBase = register(new THREE.BoxGeometry(7.1, 0.48, 7.1));
  const socketEdgeGeo = register(new THREE.EdgesGeometry(socketBase));
  const socketEdgeMat = register(new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0.78 }));
  cpuGroup.add(new THREE.LineSegments(socketEdgeGeo, socketEdgeMat));
  group.add(cpuGroup);

  // 3. Transformer Multi-Head Attention Matrix (Scene 02 — offset cleanly right/back behind About stats)
  const attnGroup = new THREE.Group();
  attnGroup.position.set(31, 1.0, -15);
  attnGroup.rotation.set(0.15, -0.38, 0);

  const attnTex = register(createAttentionMatrixTexture());
  const headGeo = register(new THREE.PlaneGeometry(5.2, 5.2));
  const headMat = register(new THREE.MeshBasicMaterial({
    map: attnTex,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
  }));
  const headEdgeGeo = register(new THREE.EdgesGeometry(headGeo));
  const headEdgeMat = register(new THREE.LineBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.55,
  }));

  const heads = [];
  for (let i = 0; i < 3; i++) {
    const layer = new THREE.Group();
    layer.position.set((i - 1) * 0.85, (i - 1) * 0.35, -i * 1.4);
    layer.add(new THREE.Mesh(headGeo, headMat));
    if (i === 0) layer.add(new THREE.LineSegments(headEdgeGeo, headEdgeMat));
    attnGroup.add(layer);
    heads.push(layer);
  }
  group.add(attnGroup);

  // 4. Computer Vision CNN Feature-Map Stack & Bounding Box (Scene 02 -> 03 transition)
  const cvGroup = new THREE.Group();
  cvGroup.position.set(44, 0.6, -15);
  cvGroup.rotation.set(0.12, -0.46, 0);

  const fmapGeo = register(new THREE.PlaneGeometry(4.2, 4.2));
  const fmapEdges = register(new THREE.EdgesGeometry(fmapGeo));
  const fmapLineMat = register(new THREE.LineBasicMaterial({
    color: textColor,
    transparent: true,
    opacity: 0.42,
  }));
  const bboxGeo = register(new THREE.BoxGeometry(2.4, 2.2, 0.12));
  const bboxEdges = register(new THREE.EdgesGeometry(bboxGeo));
  const bboxMat = register(new THREE.LineBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.85,
  }));

  for (let i = 0; i < 4; i++) {
    const slice = new THREE.LineSegments(fmapEdges, fmapLineMat);
    const s = 1 - i * 0.14;
    slice.scale.setScalar(s);
    slice.position.z = -i * 1.35;
    cvGroup.add(slice);
  }
  const bbox = new THREE.LineSegments(bboxEdges, bboxMat);
  bbox.position.set(0.35, 0.25, 0.25);
  cvGroup.add(bbox);
  group.add(cvGroup);

  function update(elapsed, bootProgress = 1) {
    pcbMat.uniforms.uTime.value = elapsed;
    pcbMat.uniforms.uBoot.value = THREE.MathUtils.clamp(bootProgress, 0.15, 1);

    cpuGroup.position.y = -0.4 + Math.sin(elapsed * 0.7) * 0.3;
    cpuGroup.rotation.y = -0.45 + Math.sin(elapsed * 0.25) * 0.16;

    attnGroup.position.y = 1.0 + Math.sin(elapsed * 0.55 + 1.1) * 0.25;
    heads.forEach((h, i) => {
      h.position.x = (i - 1) * (0.85 + Math.sin(elapsed * 0.65) * 0.14);
    });

    cvGroup.position.y = 0.6 + Math.sin(elapsed * 0.7 + 2.0) * 0.22;
    bbox.position.x = 0.35 + Math.sin(elapsed * 0.9) * 0.35;
  }

  function dispose() {
    disposables.forEach(d => d.dispose?.());
  }

  return { group, update, dispose };
}
