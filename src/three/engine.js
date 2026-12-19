import * as THREE from 'three';
import { THEME } from '../config/theme.js';
import { fallbackToClassic } from '../core/capability.js';
import { QualityGovernor } from '../core/quality.js';
import { CameraRig } from './cameraRig.js';
import { createDebugOverlay } from './debug.js';
import { createHardwareAssembly } from './scenes/hardwareAssembly.js';
import { createSoftwarePanels } from './scenes/softwarePanels.js';
import { createProjectUniverse } from './scenes/projectUniverse.js';
import { createNeuralCore } from './scenes/neuralCore.js';
import { setCursorContextLabel } from '../fx/text.js';

export function mountEngine({ canvas, initialQuality, scrollDirector, onIntroComplete }) {
  let quality = initialQuality;
  let disposed = false;
  let rafId = null;
  let lastPointerAt = performance.now();

  const scene = new THREE.Scene();
  const bgColor = new THREE.Color(THEME.background);
  const accentColor = new THREE.Color(THEME.accent);
  const textColor = new THREE.Color(THEME.text);

  scene.background = bgColor;
  scene.fog = new THREE.FogExp2(bgColor, 0.017);

  const camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    240
  );

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: quality.name !== 'low',
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const onContextLost = e => {
    e.preventDefault();
    fallbackToClassic('context-lost');
    destroy();
  };
  canvas.addEventListener('webglcontextlost', onContextLost, false);

  // Balanced studio lighting: bright Pale Sky key + selective Sun Yellow rim
  scene.add(new THREE.AmbientLight(textColor, 0.85));

  const keyLight = new THREE.DirectionalLight(textColor, 1.5);
  keyLight.position.set(12, 22, 26);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(accentColor, 22, 110, 1.4);
  rimLight.position.set(10, 6, 4);
  scene.add(rimLight);

  const hardwareAssembly = createHardwareAssembly();
  scene.add(hardwareAssembly.group);

  const softwarePanels = createSoftwarePanels();
  scene.add(softwarePanels.group);

  const projectUniverse = createProjectUniverse();
  scene.add(projectUniverse.group);

  const neuralCore = createNeuralCore();
  scene.add(neuralCore.group);

  const rig = new CameraRig(camera);
  const debug = createDebugOverlay();
  const raycaster = new THREE.Raycaster();
  const rayPointer = new THREE.Vector2();
  let hoveredKernel = null;
  let ownsCursorLabel = false;

  const governor = new QualityGovernor(quality, nextTier => {
    quality = nextTier;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatioCap));
  });

  const onPointerMove = e => {
    lastPointerAt = performance.now();
    if (!quality.pointerEffects) return;
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    rig.setPointer(nx, ny);

    const domBlocked = e.target?.closest?.('a, button, .work-card, .hud-panel, [data-cursor]');
    if (domBlocked) {
      if (hoveredKernel) {
        hoveredKernel = null;
        projectUniverse.setHovered(null);
      }
      neuralCore.setHoveredInstance(-1);
      if (ownsCursorLabel) {
        ownsCursorLabel = false;
        setCursorContextLabel(null);
      }
      return;
    }

    rayPointer.set(nx, ny);
    raycaster.setFromCamera(rayPointer, camera);
    const hits = raycaster.intersectObjects(projectUniverse.interactiveMeshes, false);
    const hit = hits.length ? hits[0].object : null;

    if (hit !== hoveredKernel) {
      hoveredKernel = hit;
      projectUniverse.setHovered(hit);
    }

    if (hit?.userData?.project) {
      neuralCore.setHoveredInstance(-1);
      ownsCursorLabel = true;
      setCursorContextLabel(hit.userData.project.title);
      return;
    }

    const nodeHits = raycaster.intersectObject(neuralCore.nodeMesh, false);
    if (nodeHits.length && nodeHits[0].instanceId !== undefined) {
      const id = nodeHits[0].instanceId;
      neuralCore.setHoveredInstance(id);
      const meta = neuralCore.getNodeMetadata(id);
      if (meta) {
        ownsCursorLabel = true;
        setCursorContextLabel(meta.label);
      }
    } else {
      neuralCore.setHoveredInstance(-1);
      if (ownsCursorLabel) {
        ownsCursorLabel = false;
        setCursorContextLabel(null);
      }
    }
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const onResize = () => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatioCap));
    renderer.setSize(w, h, false);
  };
  window.addEventListener('resize', onResize, { passive: true });

  let currentSceneState = scrollDirector.getState();
  const unsubScroll = scrollDirector.subscribe(state => {
    currentSceneState = state;
    rig.setScrollProgress(state.globalProgress);
  });

  let prevTime = performance.now();
  let lastRenderAt = prevTime;
  const startTime = prevTime;
  let introNotified = false;

  function renderFrame(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(renderFrame);

    const idlePointer = now - lastPointerAt > 2000;
    const isIdle = rig.introComplete && currentSceneState.isIdle && idlePointer;
    const minFrameMs = isIdle ? 1000 / quality.idleFps : 0;

    if (minFrameMs > 0 && now - lastRenderAt < minFrameMs) return;

    const dtMs = Math.min(100, now - prevTime);
    const dt = dtMs / 1000;
    const elapsed = (now - startTime) / 1000;
    prevTime = now;
    lastRenderAt = now;

    rig.update(dt, quality.pointerEffects);

    // Move vermilion rim light gently along with the camera
    rimLight.position.x = camera.position.x + 6;

    const bootProgress = rig.introComplete ? 1 : Math.min(1, rig.introElapsed / 1.8);
    hardwareAssembly.update(elapsed, bootProgress);
    softwarePanels.update(elapsed);
    projectUniverse.update(elapsed);
    neuralCore.update(elapsed);

    if (rig.introComplete && !introNotified) {
      introNotified = true;
      onIntroComplete?.();
    }

    renderer.render(scene, camera);

    governor.recordFrame(dtMs);
    debug.update(dtMs, { renderer, camera, tier: quality, sceneState: currentSceneState });
  }

  rafId = requestAnimationFrame(renderFrame);

  function skipIntro() {
    rig.skipIntro();
    if (!introNotified) {
      introNotified = true;
      onIntroComplete?.();
    }
  }

  function destroy() {
    if (disposed) return;
    disposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    unsubScroll();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', onResize);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    debug.destroy();
    hardwareAssembly.dispose();
    softwarePanels.dispose();
    projectUniverse.dispose();
    neuralCore.dispose();
    renderer.dispose();
  }

  return { scene, camera, renderer, rig, skipIntro, destroy };
}
