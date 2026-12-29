export function daysUntil(dateStr, now = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!match) return null;
  const targetUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export function initCountdown(getSettings, onSaveCountdowns) {
  const listEl = document.getElementById('countdown-list');
  const formEl = document.getElementById('countdown-form');
  const titleIn = document.getElementById('countdown-title');
  const dateIn = document.getElementById('countdown-date');

  const render = () => {
    const items = getSettings().countdowns || [];
    listEl.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'muted-badge';
      empty.textContent = 'No milestones yet';
      listEl.appendChild(empty);
      return;
    }

    for (const item of items) {
      const days = daysUntil(item.date);
      const row = document.createElement('div');
      row.className = 'countdown-row';

      const meta = document.createElement('div');
      meta.className = 'countdown-meta';
      const num = document.createElement('span');
      num.className = 'countdown-days';
      num.textContent = days === null ? '--' : days === 0 ? 'Today' : days > 0 ? `${days}d` : `${Math.abs(days)}d ago`;

      const name = document.createElement('span');
      name.className = 'countdown-name';
      name.textContent = item.title;
      meta.append(num, name);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon-btn subtle';
      del.textContent = '×';
      del.setAttribute('aria-label', `Remove ${item.title}`);
      del.addEventListener('click', () => {
        onSaveCountdowns(items.filter((c) => c.id !== item.id));
        render();
      });

      row.append(meta, del);
      listEl.appendChild(row);
    }
  };

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = titleIn.value.trim();
    const date = dateIn.value;
    if (!title || !date) return;
    const next = [...(getSettings().countdowns || []), { id: `cd_${Date.now()}`, title, date }];
    onSaveCountdowns(next);
    titleIn.value = '';
    dateIn.value = '';
    render();
  });

  render();
  return { render };
}
