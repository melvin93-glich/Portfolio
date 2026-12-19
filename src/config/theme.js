/**
 * Centralized theme configuration — single source of truth for CSS tokens,
 * Three.js shaders, lighting, favicon, cursor, and <meta name="theme-color">.
 * Official Palette: Storm Gray #2C3540 · Pale Sky #DCE7F0 · Sun Yellow #FFD21F
 */
export const THEME = {
  background: '#2C3540',
  surface: '#1F262F',
  surfaceRaised: '#36414F',
  text: '#DCE7F0',
  textMuted: 'rgba(220, 231, 240, 0.80)',
  accent: '#FFD21F',
  accentGlow: '#FFE066',
  accentDim: '#B8960E',

  // Semantic aliases used across shaders & 3D modules
  void: '#2C3540',
  voidLight: '#36414F',
  secondary: '#DCE7F0',
  secondaryDark: '#C2D2E0',
  primary: '#FFD21F',
  primaryDeep: '#B8960E',
  primaryGlow: '#FFE066',
};

export function applyThemeToDocument(doc = document) {
  const root = doc.documentElement;
  const s = root.style;

  s.setProperty('--bg', THEME.background);
  s.setProperty('--surface', THEME.surface);
  s.setProperty('--surface-raised', THEME.surfaceRaised);
  s.setProperty('--text', THEME.text);
  s.setProperty('--text-muted', THEME.textMuted);
  s.setProperty('--muted', 'rgba(44, 53, 64, 0.74)');
  s.setProperty('--border', 'rgba(44, 53, 64, 0.16)');
  s.setProperty('--accent', THEME.accent);
  s.setProperty('--accent-glow', THEME.accentGlow);
  s.setProperty('--accent-dim', THEME.accentDim);

  // Backwards-compatible aliases so existing style.css rules restyle consistently
  s.setProperty('--primary', THEME.accent);
  s.setProperty('--primary-deep', THEME.accentDim);
  s.setProperty('--primary-glow', THEME.accentGlow);
  s.setProperty('--secondary', THEME.text);
  s.setProperty('--secondary-dark', THEME.secondaryDark);
  s.setProperty('--void', THEME.background);
  s.setProperty('--void-light', THEME.surfaceRaised);

  s.setProperty('--orange', THEME.accent);
  s.setProperty('--orange-deep', THEME.accentDim);
  s.setProperty('--cream', THEME.text);
  s.setProperty('--cream-dark', THEME.secondaryDark);
  s.setProperty('--ink', THEME.background);
  s.setProperty('--ink-light', THEME.surfaceRaised);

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
    const fg = encodeURIComponent(THEME.surface);
    favicon.href = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='12' fill='${bg}'/><text x='50%25' y='50%25' dominant-baseline='central' text-anchor='middle' font-family='Arial Black,sans-serif' font-size='32' fill='${fg}'>MJ</text></svg>`;
  }
}
