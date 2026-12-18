# Phase 1 Report — Vite Migration, Theme System & Capability Detection

## Completed
- **Vite + npm setup:** Created [package.json](package.json) and [vite.config.js](vite.config.js) with `three`, `gsap`, `lenis`, and `vite` (code-splitting `three-vendor` and `three-world` chunks for Phase 2+).
- **Static URLs preserved:** Moved `assets/` and `fonts/` to `public/assets/` and `public/fonts/` so `/assets/...` and `/fonts/...` resolve identically.
- **Centralized palette (`src/config/theme.js`):** Implemented `THEME` (`primary: #790B13`, `primaryGlow: #C8283A`, `secondary: #FFF0DC`, `void: #0A0405`) and `applyThemeToDocument()` driving CSS custom properties, `<meta name="theme-color">`, and the SVG favicon.
- **Progressive enhancement (`src/core/capability.js`, `src/core/quality.js`):** Added WebGL + `prefers-reduced-motion` + `saveData` detection (`html.has-webgl` vs `html.classic`) and `QualityGovernor` with hysteresis (`high` / `medium` / `low` tiers).
- **Entry & Markup (`index.html`, `src/main.js`, `src/styles/3d.css`):** Added `#webgl-canvas`, `data-scene` attributes (`01-city` through `07-contact`), and ESM module entrypoint.

## Test Gate Results
- `npm run build`: succeeded in 565 ms (`dist/assets/index-*.js`: 148.45 kB / **55.30 kB gzip**, `dist/assets/index-*.css`: 30.36 kB / **6.74 kB gzip**).
- `npm run check:content`: **PASSED** (100% match: 8 projects, 4 skill groups / 30 chips, 5 certs, 5 highlights).
