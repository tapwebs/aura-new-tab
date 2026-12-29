export function sanitizeUrl(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

function getFaviconUrl(url) {
  try {
    const { origin } = new URL(url);
    return `https://www.google.com/s2/favicons?sz=64&domain_url=${encodeURIComponent(origin)}`;
  } catch {
    return '';
  }
}

export function initLinks(getSettings, onSaveLinks) {
  const grid = document.getElementById('links-grid');
  const modal = document.getElementById('link-modal');
  const modalTitle = document.getElementById('link-modal-title');
  const form = document.getElementById('link-form');
  const titleIn = document.getElementById('link-title');
  const urlIn = document.getElementById('link-url');
  const deleteBtn = document.getElementById('link-delete');
  const cancelBtn = document.getElementById('link-cancel');

  let editingId = null;

  const openModal = (link = null) => {
    editingId = link ? link.id : null;
    modalTitle.textContent = link ? 'Edit Quick Link' : 'Add Quick Link';
    titleIn.value = link ? link.title : '';
    urlIn.value = link ? link.url : '';
    deleteBtn.classList.toggle('hidden', !link);
    modal.showModal();
  };

  const render = () => {
    const links = getSettings().links;
    grid.innerHTML = '';

    for (const link of links) {
      const safeUrl = sanitizeUrl(link.url);
      if (!safeUrl) continue;

      const tile = document.createElement('a');
      tile.className = 'link-tile';
      tile.href = safeUrl;
      tile.rel = 'noopener noreferrer';

      const iconBox = document.createElement('div');
      iconBox.className = 'link-icon-box';
      const img = document.createElement('img');
      img.src = getFaviconUrl(safeUrl);
      img.alt = '';
      img.onerror = () => {
        iconBox.textContent = (link.title || '?')[0].toUpperCase();
      };
      iconBox.appendChild(img);

      const label = document.createElement('span');
      label.className = 'link-title';
      label.textContent = link.title;

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'link-edit-btn';
      editBtn.textContent = '✎';
      editBtn.title = 'Edit link';
      editBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openModal(link);
      });

      tile.append(iconBox, label, editBtn);
      grid.appendChild(tile);
    }
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const safe = sanitizeUrl(urlIn.value);
    if (!safe) {
      urlIn.setCustomValidity('Enter a valid http(s) URL');
      urlIn.reportValidity();
      return;
    }
    urlIn.setCustomValidity('');
    const title = titleIn.value.trim() || new URL(safe).hostname;
    const current = [...getSettings().links];

    if (editingId) {
      const idx = current.findIndex((l) => l.id === editingId);
      if (idx !== -1) current[idx] = { id: editingId, title, url: safe };
    } else {
      current.push({ id: `lnk_${Date.now()}`, title, url: safe });
    }
    onSaveLinks(current);
    modal.close();
    render();
  });

  deleteBtn.addEventListener('click', () => {
    if (!editingId) return;
    const next = getSettings().links.filter((l) => l.id !== editingId);
    onSaveLinks(next);
    modal.close();
    render();
  });

  cancelBtn.addEventListener('click', () => modal.close());

  render();
  return { render, openAddModal: () => openModal(null) };
}
