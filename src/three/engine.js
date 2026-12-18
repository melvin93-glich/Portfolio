import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { THEME } from '../config/theme.js';
import { fallbackToClassic } from '../core/capability.js';
import { QualityGovernor } from '../core/quality.js';
import { CameraRig } from './cameraRig.js';
import { createDebugOverlay } from './debug.js';
import { createCityScene } from './scenes/cityScene.js';
import { createAboutPlaza } from './scenes/aboutPlaza.js';
import { createProjectUniverse } from './scenes/projectUniverse.js';
import { createJourneyCorridor } from './scenes/journeyCorridor.js';
import { createNeuralNetwork } from './scenes/neuralNetwork.js';
import { createAchievementsPlaza } from './scenes/achievementsPlaza.js';
import { createContactBeam } from './scenes/contactBeam.js';
import { setCursorContextLabel } from '../fx/text.js';

export function mountEngine({ canvas, initialQuality, scrollDirector, onIntroComplete }) {
  let quality = initialQuality;
  let disposed = false;
  let rafId = null;
  let composer = null;
  let bloomPass = null;
  let lastPointerAt = performance.now();

  const scene = new THREE.Scene();
  const voidColor = new THREE.Color(THEME.void);
  const primaryColor = new THREE.Color(THEME.primary);
  const glowColor = new THREE.Color(THEME.primaryGlow);
  const creamColor = new THREE.Color(THEME.secondary);

  scene.background = voidColor;
  scene.fog = new THREE.FogExp2(voidColor, 0.015);

  const camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    360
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
  renderer.toneMappingExposure = 1.05;

  // Context loss -> graceful classic fallback
  const onContextLost = e => {
    e.preventDefault();
    fallbackToClassic('context-lost');
    destroy();
  };
  canvas.addEventListener('webglcontextlost', onContextLost, false);

  // Post-processing (desktop high tier only)
  function setupComposer() {
    if (composer) {
      composer.dispose();
      composer = null;
      bloomPass = null;
    }
    if (!quality.bloom) return;
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.42,
      0.55,
      0.72
    );
    composer.addPass(bloomPass);
  }
  setupComposer();

  // Base ambient + crimson origin light (Scene 00 boot state)
  const ambient = new THREE.AmbientLight(creamColor, 0.35);
  scene.add(ambient);

  const originLight = new THREE.PointLight(glowColor, 18, 90, 1.5);
  originLight.position.set(0, 6, 20);
  scene.add(originLight);

  // Procedural ground grid
  const grid = new THREE.GridHelper(280, 70, primaryColor, new THREE.Color(THEME.voidLight));
  grid.position.set(0, -0.5, -55);
  grid.material.transparent = true;
  grid.material.opacity = 0.34;
  scene.add(grid);

  const pixelRatio = Math.min(window.devicePixelRatio || 1, quality.pixelRatioCap);
  const cityScene = createCityScene({
    densityScale: quality.densityScale,
    pixelRatio,
  });
  scene.add(cityScene.group);

  const aboutPlaza = createAboutPlaza();
  scene.add(aboutPlaza.group);

  const projectUniverse = createProjectUniverse();
  scene.add(projectUniverse.group);

  const journeyCorridor = createJourneyCorridor({
    densityScale: quality.densityScale,
  });
  scene.add(journeyCorridor.group);

  const neuralNetwork = createNeuralNetwork({
    towerAnchors: cityScene.towerAnchors,
  });
  scene.add(neuralNetwork.group);

  const achievementsPlaza = createAchievementsPlaza();
  scene.add(achievementsPlaza.group);

  const contactBeam = createContactBeam();
  scene.add(contactBeam.group);

  const rig = new CameraRig(camera);
  const debug = createDebugOverlay();
  const raycaster = new THREE.Raycaster();
  const rayPointer = new THREE.Vector2();
  let hoveredMonolith = null;
  let ownsCursorLabel = false;

  const governor = new QualityGovernor(quality, nextTier => {
    quality = nextTier;
    const nextPr = Math.min(window.devicePixelRatio || 1, quality.pixelRatioCap);
    renderer.setPixelRatio(nextPr);
    cityScene.setPixelRatio(nextPr);
    setupComposer();
  });

  // Pointer tracking for subtle camera sway + 3D monolith raycasting
  const onPointerMove = e => {
    lastPointerAt = performance.now();
    if (!quality.pointerEffects) return;
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    rig.setPointer(nx, ny);

    const domBlocked = e.target?.closest?.('a, button, .work-card, .hud-panel, [data-cursor]');
    if (domBlocked) {
      if (hoveredMonolith) {
        hoveredMonolith = null;
        projectUniverse.setHovered(null);
      }
      neuralNetwork.setHoveredInstance(-1);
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

    if (hit !== hoveredMonolith) {
      hoveredMonolith = hit;
      projectUniverse.setHovered(hit);
    }

    if (hit?.userData?.project) {
      neuralNetwork.setHoveredInstance(-1);
      ownsCursorLabel = true;
      setCursorContextLabel(hit.userData.project.title);
      return;
    }

    const nodeHits = raycaster.intersectObject(neuralNetwork.nodeMesh, false);
    if (nodeHits.length && nodeHits[0].instanceId !== undefined) {
      const id = nodeHits[0].instanceId;
      neuralNetwork.setHoveredInstance(id);
      const meta = neuralNetwork.getNodeMetadata(id);
      if (meta) {
        ownsCursorLabel = true;
        setCursorContextLabel(meta.label);
      }
    } else {
      neuralNetwork.setHoveredInstance(-1);
      if (ownsCursorLabel) {
        ownsCursorLabel = false;
        setCursorContextLabel(null);
      }
    }
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const onCanvasAreaClick = e => {
    if (!quality.pointerEffects || !hoveredMonolith?.userData?.project) return;
    if (e.target?.closest?.('a, button, .work-card, .hud-panel')) return;
    const { el } = hoveredMonolith.userData.project;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
  window.addEventListener('click', onCanvasAreaClick);

  // Resize handling
  const onResize = () => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const pr = Math.min(window.devicePixelRatio || 1, quality.pixelRatioCap);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    cityScene.setPixelRatio(pr);
    if (composer) composer.setSize(w, h);
    if (bloomPass) bloomPass.setSize(w, h);
  };
  window.addEventListener('resize', onResize, { passive: true });

  // Scroll subscription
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

    if (minFrameMs > 0 && now - lastRenderAt < minFrameMs) {
      return;
    }

    const dtMs = Math.min(100, now - prevTime);
    const dt = dtMs / 1000;
    const elapsed = (now - startTime) / 1000;
    prevTime = now;
    lastRenderAt = now;

    rig.update(dt, quality.pointerEffects);

    // Scene 00 boot progress + fog & light easing across the journey
    const bootProgress = rig.introComplete ? 1 : Math.min(1, rig.introElapsed / 2.2);
    const aboutEase = THREE.MathUtils.smoothstep(rig.currentT, 0.08, 0.24);
    const endingEase = THREE.MathUtils.smoothstep(rig.currentT, 0.84, 1.0);
    const baseFog = THREE.MathUtils.lerp(0.016, 0.0105, aboutEase);
    scene.fog.density = THREE.MathUtils.lerp(baseFog, 0.0042, endingEase);
    originLight.intensity = THREE.MathUtils.lerp(18, 9, aboutEase);

    const neuralMorph = THREE.MathUtils.smoothstep(rig.currentT, 0.52, 0.72);

    cityScene.update(elapsed, bootProgress);
    aboutPlaza.update(elapsed);
    projectUniverse.update(elapsed);
    journeyCorridor.update(elapsed);
    neuralNetwork.update(elapsed, neuralMorph);
    achievementsPlaza.update(elapsed);
    contactBeam.update(elapsed);

    if (rig.introComplete && !introNotified) {
      introNotified = true;
      onIntroComplete?.();
    }

    if (composer && quality.bloom) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }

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
    window.removeEventListener('click', onCanvasAreaClick);
    window.removeEventListener('resize', onResize);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    debug.destroy();
    if (composer) composer.dispose();
    cityScene.dispose();
    aboutPlaza.dispose();
    projectUniverse.dispose();
    journeyCorridor.dispose();
    neuralNetwork.dispose();
    achievementsPlaza.dispose();
    contactBeam.dispose();
    renderer.dispose();
  }

  return {
    scene,
    camera,
    renderer,
    rig,
    towerAnchors: cityScene.towerAnchors,
    skipIntro,
    destroy,
  };
}
