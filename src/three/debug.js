/**
 * Lightweight ?debug=1 telemetry HUD for draw calls, triangles, FPS, and quality tier.
 */
export function createDebugOverlay() {
  const params = new URLSearchParams(window.location.search);
  const enabled = params.get('debug') === '1' || Boolean(window.__PORTFOLIO_DEBUG__);
  if (!enabled) {
    return {
      update() {},
      destroy() {},
    };
  }

  const el = document.createElement('aside');
  el.id = 'webgl-debug';
  el.style.cssText = [
    'position:fixed',
    'bottom:4.5rem',
    'left:1rem',
    'z-index:9998',
    'padding:0.55rem 0.75rem',
    'font:11px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace',
    'color:#FFF0DC',
    'background:rgba(10,4,5,0.85)',
    'border:1px solid rgba(200,40,58,0.45)',
    'border-radius:8px',
    'pointer-events:none',
    'white-space:pre',
  ].join(';');
  document.body.appendChild(el);

  let frames = 0;
  let accMs = 0;
  let fps = 60;

  return {
    update(dtMs, { renderer, camera, tier, sceneState }) {
      frames += 1;
      accMs += dtMs;
      if (accMs >= 400) {
        fps = Math.round((frames * 1000) / accMs);
        frames = 0;
        accMs = 0;
      }

      const info = renderer.info.render;
      const p = camera.position;
      el.textContent =
        `FPS: ${fps} | Tier: ${tier.name}\n` +
        `Calls: ${info.calls} | Tris: ${info.triangles}\n` +
        `Scene: ${sceneState.sceneLabel} ${sceneState.sceneName} (${Math.round(sceneState.globalProgress * 100)}%)\n` +
        `Cam: (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`;
    },
    destroy() {
      el.remove();
    },
  };
}
