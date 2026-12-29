export function buildMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return cells;
}

export function initCalendar() {
  const titleEl = document.getElementById('cal-month-label');
  const gridEl = document.getElementById('cal-grid');
  const prevBtn = document.getElementById('cal-prev');
  const nextBtn = document.getElementById('cal-next');

  const initial = new Date();
  let viewYear = initial.getFullYear();
  let viewMonth = initial.getMonth();

  const render = () => {
    const today = new Date();
    const label = new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric' }).format(
      new Date(viewYear, viewMonth, 1)
    );
    titleEl.textContent = label;
    gridEl.innerHTML = '';

    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((wd) => {
      const h = document.createElement('span');
      h.className = 'cal-weekday';
      h.textContent = wd;
      gridEl.appendChild(h);
    });

    const cells = buildMonthGrid(viewYear, viewMonth);
    const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();

    for (const day of cells) {
      const cell = document.createElement('span');
      cell.className = 'cal-day';
      if (day === null) {
        cell.classList.add('empty');
      } else {
        cell.textContent = String(day);
        if (isCurrentMonth && day === today.getDate()) {
          cell.classList.add('today');
        }
      }
      gridEl.appendChild(cell);
    }
  };

  prevBtn.addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    render();
  });

  nextBtn.addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    render();
  });

  render();
  return { render };
}
