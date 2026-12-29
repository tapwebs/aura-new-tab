import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_SETTINGS, normalizeSettings, exportSettingsJson, parseImportedSettings } from '../js/storage.js';
import { formatClock, getGreeting, getAnalogAngles } from '../js/widgets/clock.js';
import { buildSearchUrl } from '../js/widgets/search.js';
import { mapWmoCode, isWeatherCacheHit } from '../js/widgets/weather.js';
import { sanitizeUrl } from '../js/widgets/links.js';
import { formatDuration } from '../js/widgets/pomodoro.js';
import { buildMonthGrid } from '../js/widgets/calendar.js';
import { daysUntil } from '../js/widgets/countdown.js';
import { formatTimeInZone } from '../js/widgets/worldclock.js';
import { clampScale, clampPosition, computeEdgeResize, computeCornerResize } from '../js/layout-editor.js';
import { applyBackgroundVisuals, hasMediaSourceChanged } from '../js/background.js';

test('normalizeSettings merges partial user config with defaults', () => {
  const s = normalizeSettings({ name: 'Alex', background: { blur: 12 } });
  assert.equal(s.name, 'Alex');
  assert.equal(s.background.blur, 12);
  assert.equal(s.surfaceStyle, 'floating');
  assert.equal(s.bookmarkStyle, 'icons');
  assert.equal(s.background.type, DEFAULT_SETTINGS.background.type);
  assert.equal(s.widgets.calendar, true);
});

test('exportSettingsJson and parseImportedSettings round-trip cleanly', () => {
  const custom = normalizeSettings({ theme: 'light', accent: '#10b981', surfaceStyle: 'subtle' });
  const json = exportSettingsJson(custom);
  const parsed = parseImportedSettings(json);
  assert.equal(parsed.theme, 'light');
  assert.equal(parsed.accent, '#10b981');
  assert.equal(parsed.surfaceStyle, 'subtle');
});

test('parseImportedSettings strips unsafe link URLs', () => {
  const parsed = parseImportedSettings(
    JSON.stringify({
      links: [
        { id: 'ok', title: 'Example', url: 'example.com' },
        { id: 'bad1', title: 'XSS', url: 'javascript:alert(1)' },
        { id: 'bad2', title: 'Data', url: 'data:text/html,hi' },
      ],
    })
  );
  assert.deepEqual(parsed.links, [{ id: 'ok', title: 'Example', url: 'https://example.com/' }]);
});

test('parseImportedSettings rejects invalid JSON', () => {
  assert.throws(() => parseImportedSettings('not-json'));
});

test('getGreeting returns appropriate time-of-day greeting', () => {
  assert.equal(getGreeting(8, 'Sam'), 'Good morning, Sam');
  assert.equal(getGreeting(14, 'Sam'), 'Good afternoon, Sam');
  assert.equal(getGreeting(19, 'Sam'), 'Good evening, Sam');
  assert.equal(getGreeting(23, ''), 'Good night, Friend');
});

test('formatClock and getAnalogAngles compute clock values', () => {
  const d = new Date('2026-06-01T15:05:09');
  assert.match(formatClock(d, { hour24: true, showSeconds: true }), /15:05:09/);
  const angles = getAnalogAngles(new Date('2026-06-01T03:00:00'));
  assert.equal(angles.hourDeg, 90);
  assert.equal(angles.minuteDeg, 0);
});

test('buildSearchUrl encodes query and falls back to Google', () => {
  assert.equal(buildSearchUrl('duckduckgo', 'hello world'), 'https://duckduckgo.com/?q=hello%20world');
  assert.equal(buildSearchUrl('unknown', 'test'), 'https://www.google.com/search?q=test');
});

test('mapWmoCode maps standard WMO codes to SVG icon keys', () => {
  assert.deepEqual(mapWmoCode(0), { icon: 'sun', label: 'Clear sky' });
  assert.deepEqual(mapWmoCode(95), { icon: 'storm', label: 'Thunderstorm' });
});

test('isWeatherCacheHit matches normalized city query and rejects stale city switches', () => {
  const now = 1_000_000;
  const cached = { query: 'tokyo', city: 'Tokyo', unit: 'c', ts: now - 60_000 };
  assert.equal(isWeatherCacheHit(cached, 'Tokyo', 'c', now), true);
  assert.equal(isWeatherCacheHit(cached, ' tokyo ', 'c', now), true);
  assert.equal(isWeatherCacheHit(cached, '', 'c', now), false);
  assert.equal(isWeatherCacheHit(cached, 'Tokyo', 'f', now), false);
  assert.equal(isWeatherCacheHit(cached, 'Tokyo', 'c', now + 31 * 60_000), false);
});

test('sanitizeUrl normalizes valid URLs and blocks dangerous schemes', () => {
  assert.equal(sanitizeUrl('github.com'), 'https://github.com/');
  assert.equal(sanitizeUrl('https://example.com/a'), 'https://example.com/a');
  assert.equal(sanitizeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeUrl('data:text/html,hi'), null);
  assert.equal(sanitizeUrl(''), null);
});

test('formatDuration formats mm:ss accurately', () => {
  assert.equal(formatDuration(1500), '25:00');
  assert.equal(formatDuration(65), '01:05');
  assert.equal(formatDuration(-5), '00:00');
});

test('buildMonthGrid builds calendar grid with leading nulls', () => {
  const grid = buildMonthGrid(2026, 11); // Dec 2026 starts on Tuesday (2)
  assert.equal(grid[0], null);
  assert.equal(grid[1], null);
  assert.equal(grid[2], 1);
  assert.equal(grid[grid.length - 1], 31);
});

test('daysUntil calculates positive, zero, and negative day offsets', () => {
  const now = new Date(2026, 11, 17); // Dec 17 2026
  assert.equal(daysUntil('2026-12-17', now), 0);
  assert.equal(daysUntil('2026-12-20', now), 3);
  assert.equal(daysUntil('2026-12-15', now), -2);
  assert.equal(daysUntil('2026-11-02', new Date(2026, 10, 1)), 1);
  assert.equal(daysUntil('bad-date', now), null);
});

test('formatTimeInZone formats valid timezones and handles invalid gracefully', () => {
  const d = new Date('2026-06-01T12:00:00Z');
  assert.match(formatTimeInZone(d, 'UTC', true), /12:00/);
  assert.equal(formatTimeInZone(d, 'Invalid/Zone', true), '--:--');
});

test('clampScale and clampPosition bound resize and viewport coords', () => {
  assert.equal(clampScale(0.2), 0.5);
  assert.equal(clampScale(3.5), 2.5);
  assert.equal(clampScale(1.346), 1.35);
  assert.deepEqual(clampPosition(-50, -20, 1280, 720), { x: 8, y: 8 });
  assert.deepEqual(clampPosition(1400, 900, 1280, 720), { x: 1200, y: 672 });
});

test('computeEdgeResize adjusts width and height independently with anchored opposite edges', () => {
  const base = { x: 200, y: 150, w: 300, h: 200, scale: 1 };
  assert.deepEqual(computeEdgeResize(base, 'e', 50, 0), { x: 200, y: 150, w: 350, h: 200, scale: 1 });
  assert.deepEqual(computeEdgeResize(base, 'w', 40, 0), { x: 240, y: 150, w: 260, h: 200, scale: 1 });
  assert.deepEqual(computeEdgeResize(base, 's', 0, 60), { x: 200, y: 150, w: 300, h: 260, scale: 1 });
  assert.deepEqual(computeEdgeResize(base, 'n', 0, -30), { x: 200, y: 120, w: 300, h: 230, scale: 1 });
});

test('computeCornerResize scales proportionally and anchors opposite corner', () => {
  const base = { x: 200, y: 150, w: 300, h: 200, scale: 1 };
  const se = computeCornerResize(base, 'se', 80, 60);
  assert.equal(se.x, 200);
  assert.equal(se.y, 150);
  assert.ok(se.scale > 1);

  const nw = computeCornerResize(base, 'nw', -80, -60);
  assert.ok(nw.scale > 1);
  assert.ok(nw.x < 200);
  assert.ok(nw.y < 150);
});

test('hasMediaSourceChanged ignores slider changes and detects file re-uploads', () => {
  const base = {
    type: 'video',
    videoSource: 'file',
    videoUrl: '',
    mediaRevision: 100,
    blur: 0,
    dim: 20,
    glassOpacity: 12,
  };
  assert.equal(hasMediaSourceChanged(base, { ...base, blur: 16, dim: 50, glassOpacity: 30 }), false);
  assert.equal(hasMediaSourceChanged(base, { ...base, type: 'gradient' }), true);
  assert.equal(hasMediaSourceChanged(base, { ...base, videoSource: 'url', videoUrl: 'https://example.com/a.mp4' }), true);
  assert.equal(hasMediaSourceChanged(base, { ...base, mediaRevision: 200 }), true);
});

test('applyBackgroundVisuals preserves 0% glass opacity', () => {
  const props = {};
  const attrs = {};
  const prevDoc = globalThis.document;
  globalThis.document = {
    documentElement: {
      style: { setProperty: (k, v) => { props[k] = v; } },
      setAttribute: (k, v) => { attrs[k] = v; },
    },
  };
  try {
    applyBackgroundVisuals({ type: 'gradient', blur: 0, dim: 0, glassOpacity: 0 });
    assert.equal(props['--glass-opacity'], '0');
    assert.equal(props['--bg-dim'], '0');
    assert.equal(attrs['data-bg-blur'], 'off');
  } finally {
    globalThis.document = prevDoc;
  }
});
