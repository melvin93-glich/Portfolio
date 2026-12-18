/**
 * Single source of truth for palette tokens across CSS, Three.js shaders,
 * favicon, cursor, and <meta name="theme-color">.
 */
export const THEME = {
  primary: '#790B13',
  primaryDeep: '#54070D',
  primaryGlow: '#C8283A',
  secondary: '#FFF0DC',
  secondaryDark: '#EAD7BE',
  void: '#0A0405',
  voidLight: '#16090B',
};

export function applyThemeToDocument(doc = document) {
  const root = doc.documentElement;
  const s = root.style;

  // Canonical tokens
  s.setProperty('--primary', THEME.primary);
  s.setProperty('--primary-deep', THEME.primaryDeep);
  s.setProperty('--primary-glow', THEME.primaryGlow);
  s.setProperty('--secondary', THEME.secondary);
  s.setProperty('--secondary-dark', THEME.secondaryDark);
  s.setProperty('--void', THEME.void);
  s.setProperty('--void-light', THEME.voidLight);

  // Classic stylesheet aliases so existing rules restyle automatically
  s.setProperty('--orange', THEME.primary);
  s.setProperty('--orange-deep', THEME.primaryDeep);
  s.setProperty('--cream', THEME.secondary);
  s.setProperty('--cream-dark', THEME.secondaryDark);
  s.setProperty('--ink', THEME.void);
  s.setProperty('--ink-light', THEME.voidLight);

  // Meta theme-color
  let meta = doc.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = doc.createElement('meta');
    meta.name = 'theme-color';
    doc.head.appendChild(meta);
  }
  meta.content = THEME.void;

  // Favicon
  const favicon = doc.querySelector('link[rel="icon"]');
  if (favicon) {
    const bg = encodeURIComponent(THEME.primary);
    const fg = encodeURIComponent(THEME.secondary);
    favicon.href = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='12' fill='${bg}'/><text x='50%25' y='50%25' dominant-baseline='central' text-anchor='middle' font-family='Arial Black,sans-serif' font-size='32' fill='${fg}'>MJ</text></svg>`;
  }
}
