# Aura New Tab — Chrome Extension Design Spec

## Overview
A zero-build, Manifest V3 Chrome extension replacing the New Tab page (`newtab.html`) with a minimalist glassmorphism UI inspired by Bonjourr, featuring multi-type backgrounds (images, videos, animated canvas, gradients, solid colors), customizable themes, and six toggleable widgets.

## Architecture
- **Stack**: Pure HTML5, CSS3 (Custom Properties + Glassmorphism), Vanilla ES6 Modules (`type="module"`). Zero build step, zero external runtime dependencies.
- **Manifest V3 (`manifest.json`)**:
  - `chrome_url_overrides.newtab`: `"newtab.html"`
  - `permissions`: `["storage"]`
  - `icons`: SVG/PNG icons in `icons/`
- **Storage & Media**:
  - `js/storage.js`: Settings persisted in `chrome.storage.local` with automatic `localStorage` fallback for non-extension preview. Supports JSON export/import and reset.
  - `js/media-db.js`: IndexedDB (`aura-media-db`) stores large user-uploaded images and videos as `Blob`s, avoiding `chrome.storage.local` quota bloat and base64 overhead. Uses `URL.createObjectURL` with cleanup on replacement.

## Background Engine (`js/background.js`)
Supports 5 background modes with live controls for **Blur (0–30px)**, **Dim/Overlay (0–80%)**, and **Glass Opacity (0.08–0.45)**:
1. **Curated Gradients & Scenes**: Built-in CSS gradients and crisp SVG/mesh presets (zero network latency).
2. **Animated Canvas**: Lightweight GPU-friendly ambient aurora/particle canvas that pauses automatically when `document.visibilityState === 'hidden'`.
3. **Solid Color**: Custom color picker.
4. **Image**: Local file upload (stored in IndexedDB) or custom image URL.
5. **Video**: Local `.mp4`/`.webm` file upload (stored in IndexedDB) or custom video URL (`autoplay muted loop playsinline`), automatically paused when tab is hidden.

## Theme & Layout
- **Modes**: `auto` (prefers-color-scheme), `dark`, `light`.
- **Accent Color**: Customizable CSS `--accent` variable.
- **Typography**: System Sans, Geometric Sans, Editorial Serif, Monospace.
- **Layouts**: `centered` (Bonjourr-style centered hero + clean secondary dock) or `dashboard` (compact grid).

## Widgets (`js/widgets/*.js`)
Each widget is independently toggleable in Settings:
1. **Clock, Date & Greeting** (`clock.js`): 12h/24h, optional seconds, date display, time-of-day greeting with custom name.
2. **Search Bar** (`search.js`): Google, DuckDuckGo, Bing, Perplexity, YouTube; `/` shortcut to focus.
3. **Weather** (`weather.js`): Open-Meteo API (no API key) with 30-min cache, geolocation or manual city search, °C/°F toggle, current + high/low.
4. **Quick Links** (`links.js`): Add/edit/delete links with URL normalization, favicon lookup + letter-badge fallback.
5. **Notes & To-Do** (`tasks.js`): Quick-add checklist + persistent scratchpad note tab.
6. **Focus / Pomodoro Timer** (`pomodoro.js`): Configurable focus/break minutes, start/pause/reset, session counter, subtle Web Audio chime on completion.

## Performance & Optimization
- Zero external CSS/JS frameworks or icon fonts.
- `document.visibilityState` listener pauses canvas animation and background video when tab is inactive.
- Debounced settings persistence; weather responses cached for 30 minutes.
- Object URLs revoked when media changes to prevent memory leaks.
