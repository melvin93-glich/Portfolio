import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

import cityWindowVert from '../shaders/cityWindow.vert.glsl?raw';
import cityWindowFrag from '../shaders/cityWindow.frag.glsl?raw';
import dataStreamVert from '../shaders/dataStream.vert.glsl?raw';
import dataStreamFrag from '../shaders/dataStream.frag.glsl?raw';

function createSeededRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Scene 00 (Boot Grid) + Scene 01 (Futuristic Digital City).
 * Exports `towerAnchors` so Scene 05 (Neural Network) can reuse tower positions.
 */
export function createCityScene({ densityScale = 1, pixelRatio = 1 }) {
  const group = new THREE.Group();
  group.name = 'scene-01-city';

  const rng = createSeededRng(2026);
  const towerCount = Math.max(32, Math.round(140 * densityScale));
  const towerAnchors = [];

  // 1. Instanced procedural towers (1 draw call)
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const seeds = new Float32Array(towerCount);

  const cityMat = new THREE.ShaderMaterial({
    vertexShader: cityWindowVert,
    fragmentShader: cityWindowFrag,
    uniforms: {
      uTime: { value: 0 },
      uPrimary: { value: new THREE.Color(THEME.primary) },
      uGlow: { value: new THREE.Color(THEME.primaryGlow) },
      uCream: { value: new THREE.Color(THEME.secondary) },
      uVoid: { value: new THREE.Color(THEME.void) },
    },
  });

  const towers = new THREE.InstancedMesh(boxGeo, cityMat, towerCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < towerCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const lane = Math.floor(rng() * 4);
    const x = side * (6.8 + lane * 4.6 + rng() * 2.2);
    const z = 38 - rng() * 64;
    const width = 1.6 + rng() * 2.4;
    const depth = 1.6 + rng() * 2.4;
    const height = 4.5 + rng() * 19.0 + lane * 2.5;

    dummy.position.set(x, height * 0.5 - 0.5, z);
    dummy.scale.set(width, height, depth);
    dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);

    seeds[i] = rng();
    towerAnchors.push({ x, y: height * 0.5 - 0.5, z, width, height, depth });
  }

  boxGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  towers.instanceMatrix.needsUpdate = true;
  group.add(towers);

  // 2. Glowing avenue lanes (1 draw call)
  const lanePositions = [];
  const laneXs = [-4.6, -2.2, 2.2, 4.6];
  for (const lx of laneXs) {
    lanePositions.push(lx, -0.45, 42, lx, -0.45, -28);
  }
  const laneGeo = new THREE.BufferGeometry();
  laneGeo.setAttribute('position', new THREE.Float32BufferAttribute(lanePositions, 3));
  const laneMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(THEME.primaryGlow),
    transparent: true,
    opacity: 0.55,
  });
  const lanes = new THREE.LineSegments(laneGeo, laneMat);
  group.add(lanes);

  // 3. Streaming data particles along central avenue (1 draw call)
  const particleCount = Math.max(120, Math.round(420 * densityScale));
  const pPos = new Float32Array(particleCount * 3);
  const pSpeed = new Float32Array(particleCount);
  const pOffset = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (rng() - 0.5) * 9.5;
    pPos[i * 3 + 1] = 0.2 + rng() * 8.5;
    pPos[i * 3 + 2] = -34 + rng() * 76;
    pSpeed[i] = 4.0 + rng() * 8.5;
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
      uGlow: { value: new THREE.Color(THEME.primaryGlow) },
      uCream: { value: new THREE.Color(THEME.secondary) },
    },
  });

  const dataStream = new THREE.Points(streamGeo, streamMat);
  group.add(dataStream);

  function update(elapsed, bootProgress = 1) {
    cityMat.uniforms.uTime.value = elapsed;
    streamMat.uniforms.uTime.value = elapsed;
    // Scene 00 boot expansion: scale city & stream smoothly into place
    const s = THREE.MathUtils.clamp(bootProgress, 0.05, 1);
    towers.scale.y = s;
    laneMat.opacity = 0.55 * s;
  }

  function setPixelRatio(pr) {
    streamMat.uniforms.uPixelRatio.value = pr;
  }

  function dispose() {
    boxGeo.dispose();
    cityMat.dispose();
    laneGeo.dispose();
    laneMat.dispose();
    streamGeo.dispose();
    streamMat.dispose();
  }

  return {
    group,
    towerAnchors,
    update,
    setPixelRatio,
    dispose,
  };
}
