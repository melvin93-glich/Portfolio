/**
 * Progressive enhancement capability check.
 * Sets html.has-webgl or html.classic based on reduced-motion, saveData,
 * and WebGL context availability.
 */
export function detectCapabilities() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  let webgl = false;
  if (!prefersReducedMotion && !saveData) {
    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl');
      webgl = Boolean(gl);
    } catch {
      webgl = false;
    }
  }

  const root = document.documentElement;
  root.classList.remove('has-webgl', 'classic');
  root.classList.add(webgl ? 'has-webgl' : 'classic');

  return {
    webgl,
    prefersReducedMotion,
    saveData,
    isTouch,
  };
}

export function fallbackToClassic(reason = 'context-lost') {
  const root = document.documentElement;
  root.classList.remove('has-webgl');
  root.classList.add('classic');
  root.dataset.webglFallback = reason;
}
