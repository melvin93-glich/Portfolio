import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

/**
 * Reads project metadata directly from the DOM ([data-project] cards)
 * so the 3D constellation never duplicates or drifts from index.html.
 */
function readProjectsFromDOM() {
  return [...document.querySelectorAll('#work [data-project]')].map((el, idx) => {
    const titleEl = el.querySelector('.work-card-title');
    const linkEl = el.querySelector('.work-card-link');
    return {
      index: idx,
      slug: el.dataset.project || `project-${idx + 1}`,
      title: titleEl ? titleEl.textContent.trim() : `Project ${idx + 1}`,
      href: linkEl ? linkEl.getAttribute('href') : '',
      el,
    };
  });
}

/**
 * Scene 03 (Interactive Project Universe):
 * Constellation of monoliths arranged along a spiral path beyond the city.
 */
export function createProjectUniverse() {
  const group = new THREE.Group();
  group.name = 'scene-03-projects';

  const projects = readProjectsFromDOM();
  const primaryColor = new THREE.Color(THEME.primary);
  const glowColor = new THREE.Color(THEME.primaryGlow);
  const creamColor = new THREE.Color(THEME.secondary);
  const voidLight = new THREE.Color(THEME.voidLight);

  const monolithGeo = new THREE.BoxGeometry(2.6, 4.2, 0.36);
  const edgeGeo = new THREE.EdgesGeometry(monolithGeo);

  const monoliths = [];
  const interactiveMeshes = [];

  const count = Math.max(1, projects.length);
  projects.forEach((proj, i) => {
    const t = i / Math.max(1, count - 1);
    const angle = i * 0.92 - 0.6;
    const radius = 8.5 + (i % 2) * 2.4;
    const x = Math.cos(angle) * radius;
    const y = 14.5 + Math.sin(angle * 1.3) * 3.2;
    const z = -26 - t * 28;

    const mat = new THREE.MeshStandardMaterial({
      color: voidLight,
      emissive: primaryColor,
      emissiveIntensity: 0.25,
      roughness: 0.4,
      metalness: 0.6,
    });

    const mesh = new THREE.Mesh(monolithGeo, mat);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, y, z + 6);
    mesh.userData = { project: proj, baseY: y, baseScale: 1 };

    const rimMat = new THREE.LineBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.7,
    });
    const rim = new THREE.LineSegments(edgeGeo, rimMat);
    mesh.add(rim);

    group.add(mesh);
    monoliths.push({ mesh, mat, rimMat, phase: i * 0.8 });
    interactiveMeshes.push(mesh);
  });

  // Subtle constellation tether lines connecting consecutive monoliths
  const linePts = monoliths.map(m => m.mesh.position.clone());
  const tetherGeo = new THREE.BufferGeometry().setFromPoints(linePts);
  const tetherMat = new THREE.LineBasicMaterial({
    color: creamColor,
    transparent: true,
    opacity: 0.16,
  });
  const tether = new THREE.Line(tetherGeo, tetherMat);
  group.add(tether);

  let hoveredMesh = null;

  function setHovered(mesh) {
    hoveredMesh = mesh;
  }

  function update(elapsed) {
    monoliths.forEach(item => {
      const isHovered = item.mesh === hoveredMesh;
      const targetScale = isHovered ? 1.12 : 1.0;
      const targetEmissive = isHovered ? 0.85 : 0.25;
      item.mesh.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        0.12
      );
      item.mat.emissiveIntensity = THREE.MathUtils.lerp(
        item.mat.emissiveIntensity,
        targetEmissive,
        0.12
      );
      item.rimMat.opacity = isHovered ? 1.0 : 0.65;
      item.mesh.position.y = item.mesh.userData.baseY + Math.sin(elapsed * 0.9 + item.phase) * 0.28;
    });
  }

  function dispose() {
    monolithGeo.dispose();
    edgeGeo.dispose();
    tetherGeo.dispose();
    tetherMat.dispose();
    monoliths.forEach(item => {
      item.mat.dispose();
      item.rimMat.dispose();
    });
  }

  return {
    group,
    interactiveMeshes,
    setHovered,
    update,
    dispose,
  };
}
