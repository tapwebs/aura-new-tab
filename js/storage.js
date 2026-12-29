import { sanitizeUrl } from './widgets/links.js';

const STORAGE_KEY = 'aura_newtab_settings_v1';

export const DEFAULT_SETTINGS = {
  theme: 'auto', // 'auto' | 'dark' | 'light'
  layout: 'centered', // 'centered' | 'dashboard'
  surfaceStyle: 'floating', // 'floating' (no boxes) | 'subtle' | 'glass'
  bookmarkStyle: 'icons', // 'icons' | 'tiles'
  font: 'sans', // 'sans' | 'geometric' | 'serif' | 'mono'
  fontColor: '', // '' = theme default, or hex color
  accent: '#e2e8f0',
  name: 'Friend',
  zenMode: false,
  background: {
    type: 'gradient', // 'gradient' | 'canvas' | 'image' | 'video' | 'solid'
    gradientIndex: 0,
    solidColor: '#0b0f17',
    imageUrl: '',
    imageSource: 'none',
    videoUrl: '',
    videoSource: 'none',
    blur: 0,
    dim: 22,
    glassOpacity: 12,
  },
  widgets: {
    clock: true,
    search: true,
    weather: true,
    links: true,
    tasks: true,
    pomodoro: false,
    calendar: true,
    countdown: true,
    worldclock: false,
  },
  clock: {
    style: 'thin', // 'thin' | 'bold' | 'analog'
    hour24: false,
    showSeconds: false,
  },
  search: {
    engine: 'google',
    placeholder: 'Search or press /',
  },
  weather: {
    city: '',
    unit: 'c',
  },
  links: [
    { id: 'gh', title: 'GitHub', url: 'https://github.com' },
    { id: 'yt', title: 'YouTube', url: 'https://youtube.com' },
    { id: 'gm', title: 'Gmail', url: 'https://mail.google.com' },
    { id: 'rd', title: 'Reddit', url: 'https://reddit.com' },
  ],
  tasks: {
    items: [],
    notes: '',
  },
  pomodoro: {
    focusMinutes: 25,
    breakMinutes: 5,
    sessions: 0,
  },
  countdowns: [
    { id: 'cd_1', title: 'New Year', date: '2027-01-01' },
  ],
  worldClocks: [
    { id: 'wc_1', label: 'New York', tz: 'America/New_York' },
    { id: 'wc_2', label: 'London', tz: 'Europe/London' },
    { id: 'wc_3', label: 'Tokyo', tz: 'Asia/Tokyo' },
  ],
  widgetLayout: {},
};

function normalizeLinks(rawLinks) {
  if (!Array.isArray(rawLinks)) return [...DEFAULT_SETTINGS.links];
  return rawLinks.reduce((acc, item) => {
    if (!item || typeof item !== 'object') return acc;
    const url = sanitizeUrl(item.url);
    if (!url) return acc;
    acc.push({
      id: typeof item.id === 'string' && item.id ? item.id : `lnk_${acc.length}`,
      title: typeof item.title === 'string' && item.title.trim() ? item.title.trim() : new URL(url).hostname,
      url,
    });
    return acc;
  }, []);
}

export function normalizeSettings(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  return {
    ...DEFAULT_SETTINGS,
    ...input,
    background: { ...DEFAULT_SETTINGS.background, ...(input.background || {}) },
    widgets: { ...DEFAULT_SETTINGS.widgets, ...(input.widgets || {}) },
    clock: { ...DEFAULT_SETTINGS.clock, ...(input.clock || {}) },
    search: { ...DEFAULT_SETTINGS.search, ...(input.search || {}) },
    weather: { ...DEFAULT_SETTINGS.weather, ...(input.weather || {}) },
    links: normalizeLinks(input.links),
    tasks: {
      ...DEFAULT_SETTINGS.tasks,
      ...(input.tasks || {}),
      items: Array.isArray(input.tasks?.items) ? input.tasks.items : [],
    },
    pomodoro: { ...DEFAULT_SETTINGS.pomodoro, ...(input.pomodoro || {}) },
    countdowns: Array.isArray(input.countdowns) ? input.countdowns : [...DEFAULT_SETTINGS.countdowns],
    worldClocks: Array.isArray(input.worldClocks) ? input.worldClocks : [...DEFAULT_SETTINGS.worldClocks],
    widgetLayout: input.widgetLayout && typeof input.widgetLayout === 'object' ? input.widgetLayout : {},
  };
}

function hasChromeStorage() {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

export async function loadSettings() {
  if (hasChromeStorage()) {
    const res = await chrome.storage.local.get(STORAGE_KEY);
    return normalizeSettings(res[STORAGE_KEY]);
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return normalizeSettings(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizeSettings(null);
  }
}

export async function saveSettings(settings) {
  const normalized = normalizeSettings(settings);
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [STORAGE_KEY]: normalized });
    return normalized;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function exportSettingsJson(settings) {
  return JSON.stringify(normalizeSettings(settings), null, 2);
}

export function parseImportedSettings(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid settings JSON');
  }
  return normalizeSettings(parsed);
}
