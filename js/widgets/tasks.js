export function initTasks(getSettings, onSaveTasks) {
  const todoForm = document.getElementById('todo-form');
  const todoInput = document.getElementById('todo-input');
  const todoList = document.getElementById('todo-list');
  const countEl = document.getElementById('tasks-count');
  const notesEl = document.getElementById('notes-area');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      flushNotes();
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      tabPanels.forEach((p) => p.classList.toggle('active', p.id === `tab-${target}`));
    });
  });

  const render = () => {
    const { items, notes } = getSettings().tasks;
    notesEl.value = notes || '';
    const remaining = items.filter((t) => !t.done).length;
    countEl.textContent = `${remaining} left`;
    todoList.innerHTML = '';

    for (const item of items) {
      const li = document.createElement('li');
      li.className = `todo-item${item.done ? ' done' : ''}`;

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = item.done;
      cb.addEventListener('change', () => {
        const next = getSettings().tasks.items.map((t) =>
          t.id === item.id ? { ...t, done: cb.checked } : t
        );
        onSaveTasks({ ...getSettings().tasks, items: next });
        render();
      });

      const span = document.createElement('span');
      span.textContent = item.text;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon-btn subtle';
      del.textContent = '✕';
      del.setAttribute('aria-label', 'Delete task');
      del.addEventListener('click', () => {
        const next = getSettings().tasks.items.filter((t) => t.id !== item.id);
        onSaveTasks({ ...getSettings().tasks, items: next });
        render();
      });

      li.append(cb, span, del);
      todoList.appendChild(li);
    }
  };

  todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = todoInput.value.trim();
    if (!text) return;
    const next = [...getSettings().tasks.items, { id: `t_${Date.now()}`, text, done: false }];
    onSaveTasks({ ...getSettings().tasks, items: next });
    todoInput.value = '';
    render();
  });

  let notesTimer = null;
  const flushNotes = () => {
    if (notesTimer === null) return;
    clearTimeout(notesTimer);
    notesTimer = null;
    onSaveTasks({ ...getSettings().tasks, notes: notesEl.value });
  };

  notesEl.addEventListener('input', () => {
    clearTimeout(notesTimer);
    notesTimer = setTimeout(() => {
      notesTimer = null;
      onSaveTasks({ ...getSettings().tasks, notes: notesEl.value });
    }, 250);
  });

  window.addEventListener('pagehide', flushNotes);

  render();
  return { render };
}
