# Aura New Tab Implementation Plan

> **For agentic workers:** Implementing directly in `d:\Tapwebs_Projects\Extensions` as a zero-build Manifest V3 Chrome extension.

**Goal:** Build an unpacked Chrome extension for New Tab theme, multi-type background (image/video/canvas/gradient/solid), and widget customization.

**Architecture:** Modular ES6 (`type="module"`) with `chrome.storage.local` + `localStorage` fallback for settings, IndexedDB for binary image/video blobs, and CSS custom properties for instant live-preview theming.

**Tech Stack:** HTML5, CSS3, Vanilla ES6 JavaScript, Manifest V3, Node.js `node --test` for pure logic unit tests.

**Spec:** `docs/superpowers/specs/2026-12-17-aura-newtab-design.md`

---

### Task 1: Manifest, Icons & Core Shell (`manifest.json`, `newtab.html`, `styles/theme.css`)
- Create `manifest.json` (MV3, `newtab` override, `storage` permission, generated PNG icons).
- Create `icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png` via a quick Node/Canvas or minimal PNG script so Chrome loads unpacked cleanly with zero warnings.
- Create `newtab.html` and `styles/theme.css` implementing the Minimalist Glass design, CSS variables, responsive layout (`centered` & `dashboard`), and slide-out settings drawer.

### Task 2: Storage, IndexedDB Media & Background Engine (`js/storage.js`, `js/media-db.js`, `js/background.js`)
- `js/storage.js`: Default settings schema, deep-merge normalization, `loadSettings()`, `saveSettings()`, `exportSettings()`, `importSettings()`, `resetSettings()`.
- `js/media-db.js`: IndexedDB wrapper for saving/loading/deleting `bgImage` and `bgVideo` Blobs.
- `js/background.js`: Renders gradient, solid, image (URL or Blob), video (URL or Blob), and animated aurora canvas; applies blur, dim, and glass opacity; pauses video/canvas on `visibilitychange`.

### Task 3: Six Widgets (`js/widgets/*.js`)
- `js/widgets/clock.js`: Time/date/greeting formatting + live 1s/minute tick.
- `js/widgets/search.js`: Search engine URL builder + `/` hotkey.
- `js/widgets/weather.js`: Open-Meteo geocoding + forecast fetch + 30-min cache + WMO weather code mapping.
- `js/widgets/links.js`: Quick links CRUD, URL sanitization (`https://` auto-prefix, blocks `javascript:`), favicon + fallback badge.
- `js/widgets/tasks.js`: To-do list CRUD + scratchpad notes.
- `js/widgets/pomodoro.js`: Timer state machine + Web Audio API soft chime.

### Task 4: Settings Drawer & App Bootstrap (`js/settings.js`, `js/app.js`)
- Wire all controls in the slide-out settings drawer with live instant updates and debounced storage writes.
- Wire background file uploaders (image & video), preset swatches, widget toggles, layout switcher, and JSON backup/restore.

### Task 5: Unit Tests & Live Browser Verification
- Write `tests/core.test.js` using `node --test` covering settings normalization, URL sanitization, clock/greeting formatting, weather code mapping, and pomodoro state transitions.
- Run `node --test` and verify all tests pass.
- Serve locally and inspect `newtab.html` in a real headless/DevTools browser (or via `browser` subagent) to verify layout, console errors, and widget interactions.
