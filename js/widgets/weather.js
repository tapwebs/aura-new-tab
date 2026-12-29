const WEATHER_CACHE_KEY = 'aura_weather_cache_v1';
const CACHE_TTL_MS = 30 * 60 * 1000;

export function mapWmoCode(code) {
  if (code === 0) return { icon: 'sun', label: 'Clear sky' };
  if (code <= 3) return { icon: 'cloud-sun', label: 'Partly cloudy' };
  if (code <= 48) return { icon: 'fog', label: 'Foggy' };
  if (code <= 67) return { icon: 'rain', label: 'Rain' };
  if (code <= 77) return { icon: 'snow', label: 'Snow' };
  if (code <= 82) return { icon: 'rain', label: 'Showers' };
  if (code <= 99) return { icon: 'storm', label: 'Thunderstorm' };
  return { icon: 'cloud', label: 'Weather' };
}

const WEATHER_SVGS = {
  sun: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>',
  'cloud-sun': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M12 2v2m4.93 1.93l-1.41 1.41M20 12h2M6.34 7.34L4.93 5.93"/><path d="M17.5 19H9a5 5 0 1 1 1.2-9.85A4.5 4.5 0 0 1 19 11.5a3.5 3.5 0 0 1-1.5 7.5z"/></svg>',
  fog: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 14h16M4 18h12M6 10a5 5 0 0 1 9.9-1A3.5 3.5 0 0 1 18 14"/></svg>',
  rain: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M17.5 15H9a5 5 0 1 1 1.2-9.85A4.5 4.5 0 0 1 19 8.5 3.5 3.5 0 0 1 17.5 15z"/><path d="M10 18l-1 3m4-3l-1 3m4-3l-1 3"/></svg>',
  snow: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M17.5 15H9a5 5 0 1 1 1.2-9.85A4.5 4.5 0 0 1 19 8.5 3.5 3.5 0 0 1 17.5 15z"/><path d="M9 19h.01M13 20h.01M17 19h.01"/></svg>',
  storm: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M17.5 15H9a5 5 0 1 1 1.2-9.85A4.5 4.5 0 0 1 19 8.5 3.5 3.5 0 0 1 17.5 15z"/><path d="M13 15l-2 4h3l-2 4"/></svg>',
  cloud: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M17.5 19H9a5 5 0 1 1 1.2-9.85A4.5 4.5 0 0 1 19 11.5 3.5 3.5 0 0 1 17.5 19z"/></svg>',
};

async function resolveCoords(city) {
  if (city && city.trim()) {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=1`
    );
    if (!res.ok) throw new Error('Geocoding error');
    const data = await res.json();
    const hit = data.results?.[0];
    if (!hit) throw new Error('City not found');
    return { lat: hit.latitude, lon: hit.longitude, label: hit.name };
  }

  const geoRes = await fetch('https://get.geojs.io/v1/ip/geo.json');
  if (!geoRes.ok) throw new Error('Location denied');
  const geo = await geoRes.json();
  const lat = Number(geo.latitude);
  const lon = Number(geo.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error('Location denied');
  }
  return { lat, lon, label: geo.city || 'Local' };
}

export function isWeatherCacheHit(cached, city, unit, now = Date.now()) {
  if (!cached || cached.unit !== unit || now - cached.ts >= CACHE_TTL_MS) return false;
  return cached.query === (city || '').trim().toLowerCase();
}

async function fetchWeatherData(city, unit) {
  const { lat, lon, label } = await resolveCoords(city);
  const tempUnit = unit === 'f' ? 'fahrenheit' : 'celsius';
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min` +
    `&temperature_unit=${tempUnit}&timezone=auto&forecast_days=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather API error');
  const data = await res.json();
  return {
    query: (city || '').trim().toLowerCase(),
    city: label,
    temp: Math.round(data.current.temperature_2m),
    code: data.current.weather_code,
    high: Math.round(data.daily.temperature_2m_max[0]),
    low: Math.round(data.daily.temperature_2m_min[0]),
    unit,
    ts: Date.now(),
  };
}

export function initWeather(getSettings) {
  const iconEl = document.getElementById('weather-icon');
  const tempEl = document.getElementById('weather-temp');
  const descEl = document.getElementById('weather-desc');
  const refreshBtn = document.getElementById('weather-refresh');

  const draw = (w) => {
    const info = mapWmoCode(w.code);
    const sym = w.unit === 'f' ? '°F' : '°C';
    iconEl.innerHTML = WEATHER_SVGS[info.icon] || WEATHER_SVGS.cloud;
    tempEl.textContent = `${w.temp}${sym}`;
    descEl.textContent = `${info.label} · ${w.city} (${w.low}°/${w.high}°)`;
  };

  const update = async (force = false) => {
    const { city, unit } = getSettings().weather;
    if (!force) {
      try {
        const cached = JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY) || 'null');
        if (isWeatherCacheHit(cached, city, unit)) {
          draw(cached);
          return;
        }
      } catch {
        // Ignore cache parse error
      }
    }

    descEl.textContent = 'Updating…';
    try {
      const fresh = await fetchWeatherData(city, unit);
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(fresh));
      draw(fresh);
    } catch (err) {
      iconEl.innerHTML = WEATHER_SVGS.cloud;
      tempEl.textContent = '--°';
      descEl.textContent = err.message === 'Location denied' ? 'Set city in Settings' : 'Weather unavailable';
    }
  };

  let initialized = false;
  const ensureLoaded = () => {
    if (initialized) return;
    initialized = true;
    update(false);
  };

  refreshBtn.addEventListener('click', () => {
    initialized = true;
    update(true);
  });
  if (getSettings().widgets?.weather !== false) {
    ensureLoaded();
  }
  return { refresh: () => { initialized = true; return update(true); }, ensureLoaded };
}
