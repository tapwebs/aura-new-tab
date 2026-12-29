const zoneFormatters = new Map();

export function formatTimeInZone(date, tz, hour24 = false) {
  const key = `${tz}|${Boolean(hour24)}`;
  let fmt = zoneFormatters.get(key);
  if (!fmt) {
    try {
      fmt = new Intl.DateTimeFormat(undefined, {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: !hour24,
      });
      zoneFormatters.set(key, fmt);
    } catch {
      return '--:--';
    }
  }
  return fmt.format(date);
}

export function initWorldClock(getSettings) {
  const listEl = document.getElementById('worldclock-list');
  let renderedSignature = '';
  let timeNodes = [];

  const render = (force = true) => {
    const s = getSettings();
    if (!force && (document.visibilityState === 'hidden' || !s.widgets?.worldclock)) return;
    const zones = s.worldClocks || [];
    const now = new Date();
    const signature = zones.map((z) => `${z.id}:${z.label}:${z.tz}`).join('|');

    if (signature !== renderedSignature) {
      renderedSignature = signature;
      listEl.innerHTML = '';
      timeNodes = [];

      for (const z of zones) {
        const item = document.createElement('div');
        item.className = 'wc-item';
        const label = document.createElement('span');
        label.className = 'wc-label';
        label.textContent = z.label;
        const time = document.createElement('span');
        time.className = 'wc-time';
        time.textContent = formatTimeInZone(now, z.tz, s.clock.hour24);
        item.append(label, time);
        listEl.appendChild(item);
        timeNodes.push({ tz: z.tz, el: time });
      }
      return;
    }

    for (const node of timeNodes) {
      const nextText = formatTimeInZone(now, node.tz, s.clock.hour24);
      if (node.el.textContent !== nextText) node.el.textContent = nextText;
    }
  };

  render(true);
  setInterval(() => render(false), 15000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') render(false);
  });

  return {
    render: () => render(true),
  };
}
