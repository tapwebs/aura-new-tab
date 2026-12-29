import { GRADIENT_PRESETS } from './background.js';
import { deleteMediaBlob, saveMediaBlob } from './media-db.js';
import { DEFAULT_SETTINGS, exportSettingsJson, normalizeSettings, parseImportedSettings } from './storage.js';
import { CRAFTED_THEMES } from './themes.js';

export function initSettingsDrawer({ getSettings, updateSettings, onReset, onWeatherConfigChange, onPomodoroConfigChange, onAddBookmark }) {
  const drawer = document.getElementById('settings-drawer');
  const openBtn = document.getElementById('open-settings');
  const closeBtn = document.getElementById('close-settings');

  const craftedEl = document.getElementById('crafted-themes');
  const surfaceEl = document.getElementById('set-surface');
  const bookmarksEl = document.getElementById('set-bookmarks');
  const clockStyleEl = document.getElementById('set-clock-style');

  const bgType = document.getElementById('set-bg-type');
  const swatchesEl = document.getElementById('gradient-presets');
  const bgSolid = document.getElementById('set-bg-solid');
  const bgImageFile = document.getElementById('set-bg-image-file');
  const bgImageFilename = document.getElementById('bg-image-filename');
  const bgImageUrl = document.getElementById('set-bg-image-url');
  const applyBgImageUrl = document.getElementById('apply-bg-image-url');
  const bgVideoFile = document.getElementById('set-bg-video-file');
  const bgVideoFilename = document.getElementById('bg-video-filename');
  const bgVideoUrl = document.getElementById('set-bg-video-url');
  const applyBgVideoUrl = document.getElementById('apply-bg-video-url');
  const addBookmarkBtn = document.getElementById('settings-add-bookmark');

  const bgBlur = document.getElementById('set-bg-blur');
  const bgDim = document.getElementById('set-bg-dim');
  const glassOp = document.getElementById('set-glass-opacity');
  const valBlur = document.getElementById('val-bg-blur');
  const valDim = document.getElementById('val-bg-dim');
  const valGlass = document.getElementById('val-glass-opacity');

  const themeEl = document.getElementById('set-theme');
  const layoutEl = document.getElementById('set-layout');
  const fontEl = document.getElementById('set-font');
  const fontColorEl = document.getElementById('set-font-color');
  const resetFontColorBtn = document.getElementById('reset-font-color');
  const accentEl = document.getElementById('set-accent');

  const nameEl = document.getElementById('set-name');
  const searchPlaceholderEl = document.getElementById('set-search-placeholder');
  const hour24El = document.getElementById('set-24h');
  const secondsEl = document.getElementById('set-seconds');
  const weatherCityEl = document.getElementById('set-weather-city');
  const applyCityBtn = document.getElementById('apply-weather-city');
  const weatherUnitEl = document.getElementById('set-weather-unit');
  const pomoFocusEl = document.getElementById('set-pomo-focus');
  const pomoBreakEl = document.getElementById('set-pomo-break');

  const exportBtn = document.getElementById('export-settings');
  const importInput = document.getElementById('import-settings');
  const resetBtn = document.getElementById('reset-settings');

  const widgetToggles = {
    clock: document.getElementById('tog-clock'),
    search: document.getElementById('tog-search'),
    weather: document.getElementById('tog-weather'),
    links: document.getElementById('tog-links'),
    tasks: document.getElementById('tog-tasks'),
    calendar: document.getElementById('tog-calendar'),
    countdown: document.getElementById('tog-countdown'),
    worldclock: document.getElementById('tog-worldclock'),
    pomodoro: document.getElementById('tog-pomodoro'),
  };

  const toggleDrawer = (open) => {
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
  };

  openBtn.addEventListener('click', () => toggleDrawer(true));
  closeBtn.addEventListener('click', () => toggleDrawer(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) toggleDrawer(false);
  });

  const renderCraftedThemes = () => {
    craftedEl.innerHTML = '';
    CRAFTED_THEMES.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-chip';
      btn.innerHTML = `<span class="theme-chip-swatch" style="background:${t.swatch}"></span><span>${t.name}</span>`;
      btn.addEventListener('click', async () => {
        await updateSettings((s) =>
          normalizeSettings({
            ...s,
            ...t.patch,
            clock: { ...s.clock, ...t.patch.clock },
            background: { ...s.background, ...t.patch.background },
          })
        );
        syncForm();
      });
      craftedEl.appendChild(btn);
    });
  };

  const syncBgSubopts = (type) => {
    document.getElementById('bg-opt-gradient').classList.toggle('hidden', type !== 'gradient');
    document.getElementById('bg-opt-solid').classList.toggle('hidden', type !== 'solid');
    document.getElementById('bg-opt-image').classList.toggle('hidden', type !== 'image');
    document.getElementById('bg-opt-video').classList.toggle('hidden', type !== 'video');
  };

  const renderSwatches = () => {
    const activeIdx = getSettings().background.gradientIndex;
    swatchesEl.innerHTML = '';
    GRADIENT_PRESETS.forEach((grad, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch${idx === activeIdx ? ' active' : ''}`;
      btn.style.background = grad;
      btn.setAttribute('aria-label', `Gradient preset ${idx + 1}`);
      btn.addEventListener('click', () => {
        updateSettings((s) => ({ ...s, background: { ...s.background, type: 'gradient', gradientIndex: idx } }));
        renderSwatches();
      });
      swatchesEl.appendChild(btn);
    });
  };

  const syncForm = () => {
    const s = getSettings();
    surfaceEl.value = s.surfaceStyle || 'floating';
    bookmarksEl.value = s.bookmarkStyle || 'icons';
    clockStyleEl.value = s.clock.style || 'thin';

    bgType.value = s.background.type;
    syncBgSubopts(s.background.type);
    renderSwatches();

    bgSolid.value = s.background.solidColor;
    bgImageUrl.value = s.background.imageUrl || '';
    bgVideoUrl.value = s.background.videoUrl || '';

    bgBlur.value = s.background.blur;
    bgDim.value = s.background.dim;
    glassOp.value = s.background.glassOpacity;
    valBlur.textContent = `${s.background.blur}px`;
    valDim.textContent = `${s.background.dim}%`;
    valGlass.textContent = `${s.background.glassOpacity}%`;

    themeEl.value = s.theme;
    layoutEl.value = s.layout;
    fontEl.value = s.font;
    fontColorEl.value = s.fontColor || (s.theme === 'light' ? '#0f172a' : '#f8fafc');
    accentEl.value = s.accent;

    Object.entries(widgetToggles).forEach(([k, el]) => {
      if (el) el.checked = Boolean(s.widgets[k]);
    });

    nameEl.value = s.name;
    searchPlaceholderEl.value = s.search.placeholder ?? 'Search or press /';
    hour24El.checked = s.clock.hour24;
    secondsEl.checked = s.clock.showSeconds;
    weatherCityEl.value = s.weather.city;
    weatherUnitEl.value = s.weather.unit;
    pomoFocusEl.value = s.pomodoro.focusMinutes;
    pomoBreakEl.value = s.pomodoro.breakMinutes;
  };

  // Surface, Bookmarks, Clock style
  surfaceEl.addEventListener('change', () => updateSettings((s) => ({ ...s, surfaceStyle: surfaceEl.value })));
  bookmarksEl.addEventListener('change', () => updateSettings((s) => ({ ...s, bookmarkStyle: bookmarksEl.value })));
  clockStyleEl.addEventListener('change', () =>
    updateSettings((s) => ({ ...s, clock: { ...s.clock, style: clockStyleEl.value } }))
  );

  // Background Listeners
  bgType.addEventListener('change', () => {
    syncBgSubopts(bgType.value);
    updateSettings((s) => ({ ...s, background: { ...s.background, type: bgType.value } }));
  });

  bgSolid.addEventListener('input', () => {
    updateSettings((s) => ({ ...s, background: { ...s.background, type: 'solid', solidColor: bgSolid.value } }));
  });

  bgImageFile.addEventListener('change', async () => {
    const file = bgImageFile.files?.[0];
    if (!file) return;
    bgImageFilename.textContent = file.name;
    await saveMediaBlob('bgImage', file);
    await updateSettings((s) => ({
      ...s,
      background: { ...s.background, type: 'image', imageSource: 'file', mediaRevision: Date.now() },
    }));
  });

  applyBgImageUrl.addEventListener('click', () => {
    const url = bgImageUrl.value.trim();
    if (!url) return;
    updateSettings((s) => ({
      ...s,
      background: { ...s.background, type: 'image', imageSource: 'url', imageUrl: url },
    }));
  });

  bgVideoFile.addEventListener('change', async () => {
    const file = bgVideoFile.files?.[0];
    if (!file) return;
    bgVideoFilename.textContent = file.name;
    await saveMediaBlob('bgVideo', file);
    await updateSettings((s) => ({
      ...s,
      background: { ...s.background, type: 'video', videoSource: 'file', mediaRevision: Date.now() },
    }));
  });

  if (addBookmarkBtn && onAddBookmark) {
    addBookmarkBtn.addEventListener('click', () => onAddBookmark());
  }

  applyBgVideoUrl.addEventListener('click', () => {
    const url = bgVideoUrl.value.trim();
    if (!url) return;
    updateSettings((s) => ({
      ...s,
      background: { ...s.background, type: 'video', videoSource: 'url', videoUrl: url },
    }));
  });

  bgBlur.addEventListener('input', () => {
    valBlur.textContent = `${bgBlur.value}px`;
    updateSettings((s) => ({ ...s, background: { ...s.background, blur: Number(bgBlur.value) } }));
  });

  bgDim.addEventListener('input', () => {
    valDim.textContent = `${bgDim.value}%`;
    updateSettings((s) => ({ ...s, background: { ...s.background, dim: Number(bgDim.value) } }));
  });

  glassOp.addEventListener('input', () => {
    valGlass.textContent = `${glassOp.value}%`;
    updateSettings((s) => ({ ...s, background: { ...s.background, glassOpacity: Number(glassOp.value) } }));
  });

  // Theme & Layout
  themeEl.addEventListener('change', () => updateSettings((s) => ({ ...s, theme: themeEl.value })));
  layoutEl.addEventListener('change', () => updateSettings((s) => ({ ...s, layout: layoutEl.value })));
  fontEl.addEventListener('change', () => updateSettings((s) => ({ ...s, font: fontEl.value })));
  fontColorEl.addEventListener('input', () => updateSettings((s) => ({ ...s, fontColor: fontColorEl.value })));
  resetFontColorBtn.addEventListener('click', () => {
    updateSettings((s) => ({ ...s, fontColor: '' }));
    syncForm();
  });
  accentEl.addEventListener('input', () => updateSettings((s) => ({ ...s, accent: accentEl.value })));

  // Widget toggles
  Object.entries(widgetToggles).forEach(([key, el]) => {
    if (!el) return;
    el.addEventListener('change', () => {
      updateSettings((s) => ({ ...s, widgets: { ...s.widgets, [key]: el.checked } }));
    });
  });

  // Personalize
  nameEl.addEventListener('input', () => updateSettings((s) => ({ ...s, name: nameEl.value })));
  searchPlaceholderEl.addEventListener('input', () =>
    updateSettings((s) => ({ ...s, search: { ...s.search, placeholder: searchPlaceholderEl.value } }))
  );
  hour24El.addEventListener('change', () =>
    updateSettings((s) => ({ ...s, clock: { ...s.clock, hour24: hour24El.checked } }))
  );
  secondsEl.addEventListener('change', () =>
    updateSettings((s) => ({ ...s, clock: { ...s.clock, showSeconds: secondsEl.checked } }))
  );

  applyCityBtn.addEventListener('click', async () => {
    await updateSettings((s) => ({ ...s, weather: { ...s.weather, city: weatherCityEl.value.trim() } }));
    onWeatherConfigChange();
  });

  weatherUnitEl.addEventListener('change', async () => {
    await updateSettings((s) => ({ ...s, weather: { ...s.weather, unit: weatherUnitEl.value } }));
    onWeatherConfigChange();
  });

  const updatePomoTimes = async () => {
    const focus = Math.max(1, Math.min(120, Number(pomoFocusEl.value) || 25));
    const brk = Math.max(1, Math.min(60, Number(pomoBreakEl.value) || 5));
    await updateSettings((s) => ({
      ...s,
      pomodoro: { ...s.pomodoro, focusMinutes: focus, breakMinutes: brk },
    }));
    onPomodoroConfigChange();
  };
  pomoFocusEl.addEventListener('change', updatePomoTimes);
  pomoBreakEl.addEventListener('change', updatePomoTimes);

  // Backup
  exportBtn.addEventListener('click', () => {
    const blob = new Blob([exportSettingsJson(getSettings())], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aura-newtab-settings.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const parsed = parseImportedSettings(await file.text());
      await updateSettings(() => parsed);
      syncForm();
      onWeatherConfigChange();
      onPomodoroConfigChange();
    } catch {
      alert('Invalid settings JSON file.');
    }
    importInput.value = '';
  });

  resetBtn.addEventListener('click', async () => {
    await deleteMediaBlob('bgImage').catch(() => {});
    await deleteMediaBlob('bgVideo').catch(() => {});
    await onReset(structuredClone(DEFAULT_SETTINGS));
    syncForm();
  });

  renderCraftedThemes();
  syncForm();
  return { syncForm };
}
