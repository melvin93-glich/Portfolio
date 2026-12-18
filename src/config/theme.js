/**
 * Centralized theme configuration — single source of truth for CSS tokens,
 * Three.js shaders, lighting, favicon, cursor, and <meta name="theme-color">.
 */
export const THEME = {
  background: '#17181B',
  surface: '#202227',
  text: '#ECE8E1',
  textMuted: 'rgba(236, 232, 225, 0.68)',
  accent: '#FF5A1F',
  accentGlow: '#FF8252',
  accentDim: '#A8340B',

  // Semantic aliases used across shaders & 3D modules
  void: '#17181B',
  voidLight: '#202227',
  secondary: '#ECE8E1',
  secondaryDark: '#D6D0C5',
  primary: '#FF5A1F',
  primaryDeep: '#C93E0B',
  primaryGlow: '#FF8252',
};

export function applyThemeToDocument(doc = document) {
  const root = doc.documentElement;
  const s = root.style;

  s.setProperty('--bg', THEME.background);
  s.setProperty('--surface', THEME.surface);
  s.setProperty('--text', THEME.text);
  s.setProperty('--text-muted', THEME.textMuted);
  s.setProperty('--accent', THEME.accent);
  s.setProperty('--accent-glow', THEME.accentGlow);
  s.setProperty('--accent-dim', THEME.accentDim);

  // Backwards-compatible aliases for classic stylesheet & 3D overlays
  s.setProperty('--primary', THEME.accent);
  s.setProperty('--primary-deep', THEME.primaryDeep);
  s.setProperty('--primary-glow', THEME.accentGlow);
  s.setProperty('--secondary', THEME.text);
  s.setProperty('--secondary-dark', THEME.secondaryDark);
  s.setProperty('--void', THEME.background);
  s.setProperty('--void-light', THEME.surface);

  s.setProperty('--orange', THEME.accent);
  s.setProperty('--orange-deep', THEME.primaryDeep);
  s.setProperty('--cream', THEME.text);
  s.setProperty('--cream-dark', THEME.secondaryDark);
  s.setProperty('--ink', THEME.background);
  s.setProperty('--ink-light', THEME.surface);

  let meta = doc.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = doc.createElement('meta');
    meta.name = 'theme-color';
    doc.head.appendChild(meta);
  }
  meta.content = THEME.background;

  const favicon = doc.querySelector('link[rel="icon"]');
  if (favicon) {
    const bg = encodeURIComponent(THEME.accent);
    const fg = encodeURIComponent(THEME.background);
    favicon.href = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='12' fill='${bg}'/><text x='50%25' y='50%25' dominant-baseline='central' text-anchor='middle' font-family='Arial Black,sans-serif' font-size='32' fill='${fg}'>MJ</text></svg>`;
  }
}
