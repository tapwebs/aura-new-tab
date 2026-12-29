import { applyBackground, applyBackgroundVisuals, hasMediaSourceChanged } from './background.js';
import { applyWidgetLayout, initLayoutEditor } from './layout-editor.js';
import { initSettingsDrawer } from './settings.js';
import { loadSettings, saveSettings } from './storage.js';
import { initCalendar } from './widgets/calendar.js';
import { initClock } from './widgets/clock.js';
import { initCountdown } from './widgets/countdown.js';
import { initLinks } from './widgets/links.js';
import { initPomodoro } from './widgets/pomodoro.js';
import { initSearch } from './widgets/search.js';
import { initTasks } from './widgets/tasks.js';
import { initWeather } from './widgets/weather.js';
import { initWorldClock } from './widgets/worldclock.js';

const FONT_MAP = {
  sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  syne: '"Syne", sans-serif',
  space: '"Space Grotesk", sans-serif',
  orbitron: '"Orbitron", sans-serif',
  unbounded: '"Unbounded", sans-serif',
  cinzel: '"Cinzel", serif',
  instrument: '"Instrument Serif", serif',
  caveat: '"Caveat", cursive',
  silkscreen: '"Silkscreen", monospace',
  geometric: '"Avenir Next", "Century Gothic", "Trebuchet MS", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
};

const GOOGLE_FONT_SPECS = {
  syne: 'Syne:wght@400;600',
  space: 'Space+Grotesk:wght@300;500',
  orbitron: 'Orbitron:wght@400;600',
  unbounded: 'Unbounded:wght@300;500',
  cinzel: 'Cinzel:wght@400;600',
  instrument: 'Instrument+Serif',
  caveat: 'Caveat:wght@500;600',
  silkscreen: 'Silkscreen',
  mono: 'JetBrains+Mono:wght@300;500',
};

const loadedFonts = new Set();

function ensureFontLoaded(fontKey) {
  const spec = GOOGLE_FONT_SPECS[fontKey];
  if (!spec || loadedFonts.has(fontKey)) return;
  loadedFonts.add(fontKey);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${spec}&display=swap`;
  document.head.appendChild(link);
}

let settings = null;
let saveTimer = null;

function applyThemeAndLayout(s) {
  const root = document.documentElement;
  let mode = s.theme;
  if (mode === 'auto') {
    mode = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  root.setAttribute('data-theme', mode);
  root.setAttribute('data-layout', s.layout || 'centered');
  root.setAttribute('data-surface', s.surfaceStyle || 'floating');
  root.setAttribute('data-bookmarks', s.bookmarkStyle || 'icons');
  root.setAttribute('data-zen', String(Boolean(s.zenMode)));
  root.style.setProperty('--accent', s.accent || '#e2e8f0');
  ensureFontLoaded(s.font);
  root.style.setProperty('--font-family', FONT_MAP[s.font] || FONT_MAP.sans);

  const appEl = document.getElementById('app');
  if (appEl) {
    if (s.fontColor) {
      appEl.style.setProperty('--text-primary', s.fontColor);
      appEl.style.setProperty('--text-secondary', `color-mix(in srgb, ${s.fontColor} 74%, transparent)`);
      appEl.style.setProperty('--text-muted', `color-mix(in srgb, ${s.fontColor} 50%, transparent)`);
    } else {
      appEl.style.removeProperty('--text-primary');
      appEl.style.removeProperty('--text-secondary');
      appEl.style.removeProperty('--text-muted');
    }
  }

  const widgetIds = ['clock', 'search', 'weather', 'links', 'tasks', 'calendar', 'countdown', 'worldclock', 'pomodoro'];
  widgetIds.forEach((id) => {
    const el = document.getElementById(`widget-${id}`);
    if (el) el.classList.toggle('hidden', !s.widgets[id]);
  });
}

async function bootstrap() {
  settings = await loadSettings();
  const getSettings = () => settings;

  applyThemeAndLayout(settings);
  applyWidgetLayout(settings.widgetLayout);
  await applyBackground(settings.background);

  const clock = initClock(getSettings);
  const worldClock = initWorldClock(getSettings);
  const search = initSearch(getSettings, (engine) => {
    updateSettings((s) => ({ ...s, search: { ...s.search, engine } }));
  });
  const weather = initWeather(getSettings);
  const links = initLinks(getSettings, (nextLinks) => {
    updateSettings((s) => ({ ...s, links: nextLinks }));
  });
  const tasks = initTasks(getSettings, (nextTasks) => {
    updateSettings((s) => ({ ...s, tasks: nextTasks }));
  });
  const calendar = initCalendar();
  const countdown = initCountdown(getSettings, (nextCountdowns) => {
    updateSettings((s) => ({ ...s, countdowns: nextCountdowns }));
  });
  const pomodoro = initPomodoro(getSettings, (sessions) => {
    updateSettings((s) => ({ ...s, pomodoro: { ...s.pomodoro, sessions } }));
  });

  async function updateSettings(mutator, { bgChanged = true } = {}) {
    const prevBg = settings.background;
    const prevWeatherEnabled = settings.widgets.weather;
    settings = mutator(settings);
    applyThemeAndLayout(settings);
    clock.render();
    worldClock.render();
    search.render();
    if (!prevWeatherEnabled && settings.widgets.weather) {
      weather.ensureLoaded();
    }

    if (bgChanged) {
      if (hasMediaSourceChanged(prevBg, settings.background)) {
        await applyBackground(settings.background);
      } else {
        applyBackgroundVisuals(settings.background);
      }
    }

    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      saveSettings(settings);
    }, 150);
  }

  function flushPendingSave() {
    if (saveTimer === null) return;
    clearTimeout(saveTimer);
    saveTimer = null;
    saveSettings(settings);
  }

  const drawer = initSettingsDrawer({
    getSettings,
    updateSettings,
    onReset: async (defaults) => {
      clearTimeout(saveTimer);
      saveTimer = null;
      settings = await saveSettings(defaults);
      applyThemeAndLayout(settings);
      applyWidgetLayout(settings.widgetLayout);
      await applyBackground(settings.background);
      clock.render();
      worldClock.render();
      search.render();
      links.render();
      tasks.render();
      calendar.render();
      countdown.render();
      pomodoro.syncDurations();
      weather.refresh();
    },
    onWeatherConfigChange: () => weather.refresh(),
    onPomodoroConfigChange: () => pomodoro.syncDurations(),
    onAddBookmark: () => links.openAddModal(),
  });

  // Top-bar quick toggles
  document.getElementById('toggle-calendar-btn').addEventListener('click', () => {
    updateSettings((s) => ({ ...s, widgets: { ...s.widgets, calendar: !s.widgets.calendar } }));
    drawer.syncForm();
  });
  document.getElementById('toggle-focus-btn').addEventListener('click', () => {
    updateSettings((s) => ({ ...s, widgets: { ...s.widgets, pomodoro: !s.widgets.pomodoro } }));
    drawer.syncForm();
  });
  document.getElementById('toggle-tasks-btn').addEventListener('click', () => {
    updateSettings((s) => ({ ...s, widgets: { ...s.widgets, tasks: !s.widgets.tasks } }));
    drawer.syncForm();
  });

  const layoutEditor = initLayoutEditor({
    getSettings,
    onSaveLayout: (nextLayout) => {
      updateSettings((s) => ({ ...s, widgetLayout: nextLayout }), { bgChanged: false });
    },
  });

  document.getElementById('toggle-edit-layout').addEventListener('click', () => {
    layoutEditor.setEditing(!layoutEditor.isEditing());
  });
  document.getElementById('edit-done').addEventListener('click', () => {
    layoutEditor.setEditing(false);
  });
  document.getElementById('edit-reset-layout').addEventListener('click', () => {
    applyWidgetLayout({});
    updateSettings((s) => ({ ...s, widgetLayout: {} }), { bgChanged: false });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && layoutEditor.isEditing()) {
      layoutEditor.setEditing(false);
    }
  });

  // Zen mode toggle
  document.getElementById('toggle-zen').addEventListener('click', () => {
    updateSettings((s) => ({ ...s, zenMode: !s.zenMode }), { bgChanged: false });
  });

  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (settings.theme === 'auto') applyThemeAndLayout(settings);
  });

  window.addEventListener('pagehide', flushPendingSave);
}

bootstrap();
