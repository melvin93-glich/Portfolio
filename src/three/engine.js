import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { THEME } from '../config/theme.js';
import { fallbackToClassic } from '../core/capability.js';
import { QualityGovernor } from '../core/quality.js';
import { CameraRig } from './cameraRig.js';
import { createDebugOverlay } from './debug.js';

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

  // Procedural ground grid & spline guide markers (replaced/expanded by scene modules in Phases 3-6)
  const grid = new THREE.GridHelper(280, 70, primaryColor, new THREE.Color(THEME.voidLight));
  grid.position.set(0, -0.5, -55);
  grid.material.transparent = true;
  grid.material.opacity = 0.38;
  scene.add(grid);

  const rig = new CameraRig(camera);

  // Subtle spline guide nodes so camera travel is legible immediately
  const guidePoints = rig.positionCurve.getPoints(36);
  const guideGeo = new THREE.BufferGeometry().setFromPoints(guidePoints);
  const guideMat = new THREE.LineBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.28,
  });
  const guideLine = new THREE.Line(guideGeo, guideMat);
  guideLine.position.y = -2.2;
  scene.add(guideLine);

  const debug = createDebugOverlay();

  const governor = new QualityGovernor(quality, nextTier => {
    quality = nextTier;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatioCap));
    setupComposer();
  });

  // Pointer tracking for subtle camera sway
  const onPointerMove = e => {
    lastPointerAt = performance.now();
    if (!quality.pointerEffects) return;
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    rig.setPointer(nx, ny);
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  // Resize handling
  const onResize = () => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatioCap));
    renderer.setSize(w, h, false);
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
    prevTime = now;
    lastRenderAt = now;

    rig.update(dt, quality.pointerEffects);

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
    window.removeEventListener('resize', onResize);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    debug.destroy();
    if (composer) composer.dispose();
    guideGeo.dispose();
    guideMat.dispose();
    renderer.dispose();
  }

  return {
    scene,
    camera,
    renderer,
    rig,
    skipIntro,
    destroy,
  };
}
