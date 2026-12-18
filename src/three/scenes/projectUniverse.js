import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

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
 * Builds one of 8 distinct procedural computational visualizations per project slug,
 * keeping draw calls compact (1-2 draw calls per kernel) and tracking disposables.
 */
function buildKernelVisual(slug, { accentColor, glowColor, textColor }, disposables) {
  const container = new THREE.Group();

  const wireMat = new THREE.LineBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.8,
  });
  const subWireMat = new THREE.LineBasicMaterial({
    color: textColor,
    transparent: true,
    opacity: 0.35,
  });
  const ptsMat = new THREE.PointsMaterial({
    color: accentColor,
    size: 0.22,
    transparent: true,
    opacity: 0.9,
  });
  disposables.push(wireMat, subWireMat, ptsMat);

  if (slug === 'aira') {
    // Conversational NLP token-stream double helix
    const pts = [];
    for (let i = 0; i < 28; i++) {
      const a = i * 0.45;
      const y = (i - 13.5) * 0.14;
      pts.push(new THREE.Vector3(Math.cos(a) * 1.15, y, Math.sin(a) * 1.15));
      pts.push(new THREE.Vector3(Math.cos(a + Math.PI) * 1.15, y, Math.sin(a + Math.PI) * 1.15));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    disposables.push(geo);
    container.add(new THREE.LineSegments(geo, wireMat));
    container.add(new THREE.Points(geo, ptsMat));
  } else if (slug === 'skillgap') {
    // Bipartite skill-to-role matching graph
    const left = [-1.4, -0.5, 0.5, 1.4].map(y => new THREE.Vector3(-1.2, y, 0));
    const right = [-1.1, 0, 1.1].map(y => new THREE.Vector3(1.2, y, 0));
    const edges = [];
    left.forEach(l => right.forEach(r => edges.push(l, r)));
    const edgeGeo = new THREE.BufferGeometry().setFromPoints(edges);
    const nodeGeo = new THREE.BufferGeometry().setFromPoints([...left, ...right]);
    disposables.push(edgeGeo, nodeGeo);
    container.add(new THREE.LineSegments(edgeGeo, subWireMat));
    container.add(new THREE.Points(nodeGeo, ptsMat));
  } else if (slug === 'smartstudy') {
    // OCR vision scan grid + bounding-box frame
    const boxGeo = new THREE.BoxGeometry(2.3, 2.8, 0.25);
    const edgeGeo = new THREE.EdgesGeometry(boxGeo);
    const scanGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.1, 0, 0.2),
      new THREE.Vector3(1.1, 0, 0.2),
    ]);
    boxGeo.dispose();
    disposables.push(edgeGeo, scanGeo);
    container.add(new THREE.LineSegments(edgeGeo, wireMat));
    container.add(new THREE.Line(scanGeo, subWireMat));
  } else if (slug === 'music') {
    // Radial audio-spectrum frequency torus
    const torusGeo = new THREE.TorusKnotGeometry(0.95, 0.22, 64, 10, 2, 3);
    const edgeGeo = new THREE.EdgesGeometry(torusGeo);
    torusGeo.dispose();
    disposables.push(edgeGeo);
    container.add(new THREE.LineSegments(edgeGeo, wireMat));
  } else if (slug === 'foundit') {
    // Dual multimodal vector-embedding similarity cloud
    const pts = [];
    for (let i = 0; i < 36; i++) {
      const cluster = i < 18 ? -0.95 : 0.95;
      const a = i * 1.1;
      const r = 0.55 + (i % 4) * 0.22;
      pts.push(new THREE.Vector3(cluster + Math.cos(a) * r, Math.sin(a * 1.3) * r, Math.sin(a) * r));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const bridgeGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.95, 0, 0),
      new THREE.Vector3(0.95, 0, 0),
    ]);
    disposables.push(geo, bridgeGeo);
    container.add(new THREE.Points(geo, ptsMat));
    container.add(new THREE.Line(bridgeGeo, wireMat));
  } else if (slug === 'sentinel') {
    // Rotating icosahedral API security firewall shield
    const icoGeo = new THREE.IcosahedronGeometry(1.45, 1);
    const edgeGeo = new THREE.EdgesGeometry(icoGeo);
    icoGeo.dispose();
    disposables.push(edgeGeo);
    container.add(new THREE.LineSegments(edgeGeo, wireMat));
  } else if (slug === 'roleflow') {
    // Agentic talent-mobility directed routing DAG
    const nodes = [
      new THREE.Vector3(-1.3, 0, 0),
      new THREE.Vector3(0, 1.0, 0.5),
      new THREE.Vector3(0, -1.0, -0.5),
      new THREE.Vector3(1.3, 0.6, 0),
      new THREE.Vector3(1.3, -0.6, 0),
    ];
    const pairs = [nodes[0], nodes[1], nodes[0], nodes[2], nodes[1], nodes[3], nodes[2], nodes[4], nodes[1], nodes[4]];
    const edgeGeo = new THREE.BufferGeometry().setFromPoints(pairs);
    const nodeGeo = new THREE.BufferGeometry().setFromPoints(nodes);
    disposables.push(edgeGeo, nodeGeo);
    container.add(new THREE.LineSegments(edgeGeo, wireMat));
    container.add(new THREE.Points(nodeGeo, ptsMat));
  } else {
    // CodeInsight AI: nested AST / dependency tree lattice
    const outer = new THREE.OctahedronGeometry(1.45, 0);
    const inner = new THREE.BoxGeometry(1.1, 1.1, 1.1);
    const outerEdge = new THREE.EdgesGeometry(outer);
    const innerEdge = new THREE.EdgesGeometry(inner);
    outer.dispose();
    inner.dispose();
    disposables.push(outerEdge, innerEdge);
    container.add(new THREE.LineSegments(outerEdge, wireMat));
    container.add(new THREE.LineSegments(innerEdge, subWireMat));
  }

  return { container, wireMat, ptsMat };
}

/**
 * Scene 03 (Project Engine):
 * 8 distinct computational project kernels arranged in an orbital constellation.
 */
export function createProjectUniverse() {
  const group = new THREE.Group();
  group.name = 'scene-03-project-engine';

  const projects = readProjectsFromDOM();
  const accentColor = new THREE.Color(THEME.accent);
  const glowColor = new THREE.Color(THEME.accentGlow);
  const textColor = new THREE.Color(THEME.text);

  const disposables = [];
  const hitGeo = new THREE.SphereGeometry(2.1, 10, 8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(hitGeo, hitMat);

  const kernels = [];
  const interactiveMeshes = [];
  const count = Math.max(1, projects.length);

  projects.forEach((proj, i) => {
    const t = i / Math.max(1, count - 1);
    const angle = i * 0.92 - 0.6;
    const radius = 8.5 + (i % 2) * 2.4;
    const x = Math.cos(angle) * radius;
    const y = 14.5 + Math.sin(angle * 1.3) * 3.2;
    const z = -26 - t * 28;

    const { container, wireMat, ptsMat } = buildKernelVisual(
      proj.slug,
      { accentColor, glowColor, textColor },
      disposables
    );
    container.position.set(x, y, z);

    // Invisible hit proxy for reliable raycasting
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.userData = { project: proj, baseY: y };
    container.add(hitMesh);

    group.add(container);
    kernels.push({ container, hitMesh, wireMat, ptsMat, baseY: y, phase: i * 0.8 });
    interactiveMeshes.push(hitMesh);
  });

  // Constellation data-bus tether connecting the 8 project kernels
  const linePts = kernels.map(k => k.container.position.clone());
  const tetherGeo = new THREE.BufferGeometry().setFromPoints(linePts);
  const tetherMat = new THREE.LineBasicMaterial({
    color: textColor,
    transparent: true,
    opacity: 0.16,
  });
  disposables.push(tetherGeo, tetherMat);
  group.add(new THREE.Line(tetherGeo, tetherMat));

  let hoveredMesh = null;

  function setHovered(mesh) {
    hoveredMesh = mesh;
  }

  function update(elapsed) {
    kernels.forEach(item => {
      const isHovered = item.hitMesh === hoveredMesh;
      const targetScale = isHovered ? 1.18 : 1.0;
      item.container.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);
      item.wireMat.opacity = isHovered ? 1.0 : 0.72;
      item.ptsMat.size = isHovered ? 0.3 : 0.22;
      item.container.rotation.y = elapsed * 0.22 + item.phase;
      item.container.position.y = item.baseY + Math.sin(elapsed * 0.9 + item.phase) * 0.28;
    });
  }

  function dispose() {
    disposables.forEach(d => d.dispose());
  }

  return {
    group,
    interactiveMeshes,
    setHovered,
    update,
    dispose,
  };
}
