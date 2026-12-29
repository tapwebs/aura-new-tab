const SEARCH_URLS = {
  google: 'https://www.google.com/search?q=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  bing: 'https://www.bing.com/search?q=',
  perplexity: 'https://www.perplexity.ai/search?q=',
  youtube: 'https://www.youtube.com/results?search_query=',
};

export function buildSearchUrl(engine, query) {
  const base = SEARCH_URLS[engine] || SEARCH_URLS.google;
  return `${base}${encodeURIComponent(query.trim())}`;
}

export function initSearch(getSettings, onEngineChange) {
  const form = document.getElementById('search-form');
  const input = document.getElementById('search-input');
  const select = document.getElementById('search-engine');

  const render = () => {
    const search = getSettings().search;
    select.value = search.engine || 'google';
    input.placeholder = search.placeholder ?? 'Search or press /';
  };

  select.addEventListener('change', () => onEngineChange(select.value));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    window.location.href = buildSearchUrl(select.value, q);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== '/') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
    const s = getSettings();
    if (s.zenMode || !s.widgets?.search) return;
    if (document.getElementById('settings-drawer')?.classList.contains('open')) return;
    if (document.documentElement.getAttribute('data-editing') === 'true') return;
    e.preventDefault();
    input.focus();
  });

  render();
  return { render };
}
