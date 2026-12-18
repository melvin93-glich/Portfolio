# Phase 0 Report — Baseline & Early Fixes

## Content Baseline & Parity
- Extracted verbatim content baseline to `docs/content-baseline.json` via `scripts/extract-baseline.mjs`.
- Verified via `scripts/check-content.mjs`:
  - **Projects:** 8 (`AIRA`, `AI Skill Gap`, `SmartStudy`, `93Music`, `FoundIt`, `Sentinel-API`, `RoleFlow`, `CodeInsight AI`)
  - **Skill groups:** 4 (`Languages`: 4, `Frontend & Web`: 8, `AI / ML & Data`: 11, `Databases & Core`: 7 -> **30 total chips**)
  - **Certifications:** 5
  - **Highlights:** 5
  - **Content parity:** 100% match.

## Section 1.4 Issues Fixed
1. **Single Lenis driver (`js/main.js`):** Removed the duplicate `requestAnimationFrame` loop in `initLenis()`; Lenis is now stepped solely by `gsap.ticker`.
2. **Centralized palette tokens (`js/main.js`):** Magnetic cursor ring color and dynamic SVG favicon fill now read from CSS custom property `--orange` via `getThemeColor()`.
3. **Desktop nav includes Achievements (`index.html`):** Added `<li><a href="#achievements" data-nav-link>Achievements</a></li>` to `.nav-links`.
4. **Pre-rendered noise tile (`css/style.css`, `assets/noise-tile.png`):** Replaced the full-screen runtime SVG `feTurbulence` filter in `body::after` with a pre-rendered 256×256 PNG tile (`assets/noise-tile.png`).
5. **Real preloader progress (`js/main.js`):** `runPreloader()` now tracks `document.fonts.ready`, eager `.hero-portrait-img` decode/load, and `window` `load` instead of a fixed 1.8 s timer (preserving the 4 s safety fallback and reduced-motion bypass).
6. **Idle-aware cursor loop (`js/main.js`):** `animateCursor()` now stops scheduling `requestAnimationFrame` once dot and ring converge within `0.05px` of the pointer, and restarts on `mousemove`.
7. **`prefers-reduced-motion` on count-ups (`js/main.js`):** `initCounters()` immediately sets final `target + suffix` values when reduced motion is preferred.

## Checks
- `node --check js/main.js`: exit 0
- `node scripts/check-content.mjs`: PASSED (100% parity)
