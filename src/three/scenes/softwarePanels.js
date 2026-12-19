import * as THREE from 'three';
import { THEME } from '../../config/theme.js';

function createCodePanelTexture(title, lines) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // Storm Gray panel background
  ctx.fillStyle = 'rgba(31, 38, 47, 0.94)';
  ctx.fillRect(0, 0, 512, 320);

  // Elevated header bar
  ctx.fillStyle = 'rgba(54, 65, 79, 0.92)';
  ctx.fillRect(0, 0, 512, 42);

  // Window dots
  [THEME.accent, THEME.text, 'rgba(220,231,240,0.45)'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(22 + i * 18, 21, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = THEME.text;
  ctx.font = '600 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(title, 82, 26);

  // Code lines with Sun Yellow keyword highlights
  ctx.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  lines.forEach((line, idx) => {
    const y = 84 + idx * 32;
    ctx.fillStyle = line.accent ? THEME.accent : 'rgba(220, 231, 240, 0.92)';
    ctx.fillText(line.text, 26, y);
  });

  ctx.strokeStyle = 'rgba(220, 231, 240, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 316);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Floating 3D Software Engineering panels (code editor, terminal, git graph)
 * placed along the horizontal track behind Scenes 02–04.
 */
export function createSoftwarePanels() {
  const group = new THREE.Group();
  group.name = 'software-panels';

  const disposables = [];
  const register = obj => {
    disposables.push(obj);
    return obj;
  };

  const panelGeo = register(new THREE.PlaneGeometry(7.2, 4.5));
  const specs = [
    {
      x: 15, y: 4.4, z: -17, ry: -0.22,
      title: 'forward_pass.py',
      lines: [
        { text: 'class NeuralPortfolio(nn.Module):', accent: true },
        { text: '  def forward(self, x):' },
        { text: '    h = self.attention(x)' },
        { text: '    return self.projects(h)' },
        { text: '# status: open_to_internships', accent: true },
      ],
    },
    {
      x: 102, y: 3.6, z: -16, ry: 0.2,
      title: 'terminal — pipeline',
      lines: [
        { text: '$ git log --oneline -n 3', accent: true },
        { text: '* feat: ociuz analytics dash' },
        { text: '* edu: kit aiml 2024-2028' },
        { text: '$ npm run build' },
        { text: 'PASS · 0 errors · 100% parity', accent: true },
      ],
    },
  ];

  const panels = specs.map((spec, idx) => {
    const tex = register(createCodePanelTexture(spec.title, spec.lines));
    const mat = register(new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    }));
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.position.set(spec.x, spec.y, spec.z);
    mesh.rotation.y = spec.ry;
    group.add(mesh);
    return { mesh, baseY: spec.y, phase: idx * 1.5 };
  });

  // 3D Git Branch & Commit Graph along Scene 04 (x = 96 to 116)
  const commitNodes = [
    new THREE.Vector3(96, -0.5, -14),
    new THREE.Vector3(101, -0.5, -14),
    new THREE.Vector3(106, 1.4, -13),
    new THREE.Vector3(106, -1.6, -14),
    new THREE.Vector3(111, -0.5, -14),
    new THREE.Vector3(116, -0.5, -14),
  ];
  const gitPairs = [
    commitNodes[0], commitNodes[1],
    commitNodes[1], commitNodes[2],
    commitNodes[1], commitNodes[3],
    commitNodes[2], commitNodes[4],
    commitNodes[3], commitNodes[4],
    commitNodes[4], commitNodes[5],
  ];
  const gitEdgeGeo = register(new THREE.BufferGeometry().setFromPoints(gitPairs));
  const gitEdgeMat = register(new THREE.LineBasicMaterial({ color: new THREE.Color(THEME.text), transparent: true, opacity: 0.52 }));
  group.add(new THREE.LineSegments(gitEdgeGeo, gitEdgeMat));

  const commitGeo = register(new THREE.SphereGeometry(0.32, 12, 10));
  const commitMat = register(new THREE.MeshBasicMaterial({ color: new THREE.Color(THEME.accent) }));
  const commitMesh = new THREE.InstancedMesh(commitGeo, commitMat, commitNodes.length);
  const dummy = new THREE.Object3D();
  commitNodes.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.updateMatrix();
    commitMesh.setMatrixAt(i, dummy.matrix);
  });
  commitMesh.instanceMatrix.needsUpdate = true;
  group.add(commitMesh);

  function update(elapsed) {
    panels.forEach(p => {
      p.mesh.position.y = p.baseY + Math.sin(elapsed * 0.75 + p.phase) * 0.25;
    });
  }

  function dispose() {
    disposables.forEach(d => d.dispose?.());
  }

  return { group, update, dispose };
}
