export const WIDGET_IDS = [
  'weather',
  'worldclock',
  'clock',
  'search',
  'links',
  'tasks',
  'calendar',
  'countdown',
  'pomodoro',
];

export function clampScale(value, min = 0.5, max = 2.5) {
  return Math.min(max, Math.max(min, Number(value.toFixed(2))));
}

export function clampSize(value, min, max) {
  return Math.round(Math.min(max, Math.max(min, value)));
}

export function clampPosition(x, y, viewW = 1280, viewH = 720) {
  return {
    x: Math.round(Math.max(8, Math.min(viewW - 80, x))),
    y: Math.round(Math.max(8, Math.min(viewH - 48, y))),
  };
}

export function computeEdgeResize(entry, edge, dx, dy, viewW = 1280, viewH = 720) {
  const s = entry.scale || 1;
  const sdx = dx / s;
  const sdy = dy / s;
  let { x, y, w, h } = entry;

  if (edge === 'e') {
    w = clampSize(w + sdx, 120, viewW - 16);
  } else if (edge === 'w') {
    const nextW = clampSize(w - sdx, 120, viewW - 16);
    x = Math.round(x + (w - nextW) * s);
    w = nextW;
  } else if (edge === 's') {
    h = clampSize(h + sdy, 44, viewH - 16);
  } else if (edge === 'n') {
    const nextH = clampSize(h + -sdy, 44, viewH - 16);
    y = Math.round(y + (h - nextH) * s);
    h = nextH;
  }

  return { ...entry, x, y, w, h };
}

export function computeCornerResize(entry, corner, dx, dy) {
  const xSign = corner.includes('e') ? 1 : -1;
  const ySign = corner.includes('s') ? 1 : -1;
  const startScale = entry.scale || 1;
  const baseDiag = Math.max(80, Math.hypot(entry.w, entry.h));
  const delta = ((dx * xSign + dy * ySign) / baseDiag) * 1.4;
  const nextScale = clampScale(startScale + delta);

  let x = entry.x;
  let y = entry.y;
  if (corner.includes('w')) {
    x = Math.round(entry.x + entry.w * (startScale - nextScale));
  }
  if (corner.includes('n')) {
    y = Math.round(entry.y + entry.h * (startScale - nextScale));
  }

  return { ...entry, x, y, scale: nextScale };
}

export function applyWidgetLayout(layout = {}) {
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  for (const id of WIDGET_IDS) {
    const el = document.getElementById(`widget-${id}`);
    if (!el) continue;
    const item = layout[id];

    if (!item || typeof item.x !== 'number' || typeof item.y !== 'number') {
      el.classList.remove('free-placed');
      el.style.left = '';
      el.style.top = '';
      el.style.width = '';
      el.style.height = '';
      el.style.transform = item?.scale && item.scale !== 1 ? `scale(${item.scale})` : '';
      continue;
    }

    const { x, y } = clampPosition(item.x, item.y, viewW, viewH);
    const scale = item.scale ?? 1;
    el.classList.add('free-placed');
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.width = item.w ? `${item.w}px` : '';
    el.style.height = item.h ? `${item.h}px` : '';
    el.style.transform = scale === 1 ? '' : `scale(${scale})`;
  }
}

export function initLayoutEditor({ getSettings, onSaveLayout }) {
  let editing = false;
  let activeId = null;
  const guideV = document.getElementById('snap-guide-v');

  const setEditing = (next) => {
    editing = Boolean(next);
    document.documentElement.setAttribute('data-editing', String(editing));
    document.getElementById('edit-banner').classList.toggle('hidden', !editing);
    document.getElementById('toggle-edit-layout').classList.toggle('active', editing);
    if (!editing) {
      activeId = null;
      document.querySelectorAll('.editable-widget.selected').forEach((el) => el.classList.remove('selected'));
      if (guideV) guideV.classList.add('hidden');
    }
  };

  const selectWidget = (id) => {
    activeId = id;
    document.querySelectorAll('.editable-widget').forEach((el) => {
      el.classList.toggle('selected', el.id === `widget-${id}`);
    });
  };

  const captureAnchor = (id, el) => {
    const cur = getSettings().widgetLayout?.[id];
    const scale = cur?.scale ?? 1;
    if (cur && typeof cur.x === 'number' && typeof cur.y === 'number') {
      return {
        x: cur.x,
        y: cur.y,
        w: cur.w || Math.round(el.offsetWidth || el.getBoundingClientRect().width / scale),
        h: cur.h || Math.round(el.offsetHeight || el.getBoundingClientRect().height / scale),
        scale,
      };
    }
    const rect = el.getBoundingClientRect();
    return {
      x: Math.round(rect.left),
      y: Math.round(rect.top),
      w: Math.round(el.offsetWidth || rect.width / scale),
      h: Math.round(el.offsetHeight || rect.height / scale),
      scale,
    };
  };

  const HANDLES = [
    { name: 'nw', kind: 'corner' },
    { name: 'ne', kind: 'corner' },
    { name: 'sw', kind: 'corner' },
    { name: 'se', kind: 'corner' },
    { name: 'n', kind: 'edge' },
    { name: 's', kind: 'edge' },
    { name: 'e', kind: 'edge' },
    { name: 'w', kind: 'edge' },
  ];

  for (const id of WIDGET_IDS) {
    const el = document.getElementById(`widget-${id}`);
    if (!el) continue;
    el.classList.add('editable-widget');

    const badge = document.createElement('span');
    badge.className = 'edit-scale-badge';
    el.appendChild(badge);

    HANDLES.forEach(({ name, kind }) => {
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.className = `resize-handle handle-${kind} handle-${name}`;
      handle.setAttribute('aria-label', `Resize ${id} ${name}`);
      el.appendChild(handle);

      handle.addEventListener('pointerdown', (e) => {
        if (!editing) return;
        e.preventDefault();
        e.stopPropagation();
        selectWidget(id);

        const startX = e.clientX;
        const startY = e.clientY;
        const entry = captureAnchor(id, el);
        let latest = entry;

        const onMove = (ev) => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (kind === 'edge') {
            latest = computeEdgeResize(entry, name, dx, dy, window.innerWidth, window.innerHeight);
            badge.textContent = `${latest.w} × ${latest.h}`;
          } else {
            latest = computeCornerResize(entry, name, dx, dy);
            badge.textContent = `${Math.round(latest.scale * 100)}%`;
          }
          applyWidgetLayout({
            ...getSettings().widgetLayout,
            [id]: latest,
          });
        };

        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          onSaveLayout({
            ...getSettings().widgetLayout,
            [id]: latest,
          });
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    el.addEventListener('pointerdown', (e) => {
      if (!editing) return;
      if (e.target.classList.contains('resize-handle')) return;
      e.preventDefault();
      e.stopPropagation();
      selectWidget(id);

      const startX = e.clientX;
      const startY = e.clientY;
      const entry = captureAnchor(id, el);
      let curX = entry.x;
      let curY = entry.y;
      el.classList.add('dragging');

      const onMove = (ev) => {
        const rawX = entry.x + (ev.clientX - startX);
        const rawY = entry.y + (ev.clientY - startY);
        const centerDiff = rawX + (entry.w * entry.scale) / 2 - window.innerWidth / 2;
        const snappedX = Math.abs(centerDiff) <= 10 ? Math.round(window.innerWidth / 2 - (entry.w * entry.scale) / 2) : rawX;
        const clamped = clampPosition(snappedX, rawY, window.innerWidth, window.innerHeight);
        curX = clamped.x;
        curY = clamped.y;

        if (guideV) guideV.classList.toggle('hidden', Math.abs(centerDiff) > 10);
        badge.textContent = `${curX}, ${curY}`;
        applyWidgetLayout({
          ...getSettings().widgetLayout,
          [id]: { ...entry, x: curX, y: curY },
        });
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        el.classList.remove('dragging');
        if (guideV) guideV.classList.add('hidden');
        onSaveLayout({
          ...getSettings().widgetLayout,
          [id]: { ...entry, x: curX, y: curY },
        });
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  document.addEventListener(
    'click',
    (e) => {
      if (editing && e.target.closest('.editable-widget')) {
        e.preventDefault();
      }
    },
    true
  );

  return {
    setEditing,
    isEditing: () => editing,
    getActiveId: () => activeId,
  };
}
