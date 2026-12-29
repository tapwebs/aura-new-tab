const clockFormatters = new Map();
let cachedDateFormatter = null;

export function formatClock(date, { hour24 = false, showSeconds = false } = {}) {
  const key = `${Boolean(hour24)}:${Boolean(showSeconds)}`;
  let fmt = clockFormatters.get(key);
  if (!fmt) {
    const opts = {
      hour: '2-digit',
      minute: '2-digit',
      hour12: !hour24,
    };
    if (showSeconds) opts.second = '2-digit';
    fmt = new Intl.DateTimeFormat(undefined, opts);
    clockFormatters.set(key, fmt);
  }
  return fmt.format(date);
}

export function formatDate(date) {
  if (!cachedDateFormatter) {
    cachedDateFormatter = new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }
  return cachedDateFormatter.format(date);
}

export function getGreeting(hour, name = 'Friend') {
  const who = (name || 'Friend').trim();
  if (hour >= 5 && hour < 12) return `Good morning, ${who}`;
  if (hour >= 12 && hour < 17) return `Good afternoon, ${who}`;
  if (hour >= 17 && hour < 22) return `Good evening, ${who}`;
  return `Good night, ${who}`;
}

export function getAnalogAngles(date) {
  const secs = date.getSeconds();
  const mins = date.getMinutes() + secs / 60;
  const hrs = (date.getHours() % 12) + mins / 60;
  return {
    hourDeg: hrs * 30,
    minuteDeg: mins * 6,
    secondDeg: secs * 6,
  };
}

export function initClock(getSettings) {
  const blockEl = document.getElementById('widget-clock');
  const timeEl = document.getElementById('clock-time');
  const analogEl = document.getElementById('clock-analog');
  const handHour = document.getElementById('hand-hour');
  const handMin = document.getElementById('hand-minute');
  const handSec = document.getElementById('hand-second');
  const dateEl = document.getElementById('clock-date');
  const greetEl = document.getElementById('clock-greeting');

  let lastTimeText = '';
  let lastDateText = '';
  let lastGreetText = '';
  let lastStyle = '';
  let lastShowSeconds = null;

  const render = (force = true) => {
    const s = getSettings();
    if (!force && (document.visibilityState === 'hidden' || !s.widgets?.clock)) return;
    const now = new Date();
    const style = s.clock.style || 'thin';

    if (style !== lastStyle) {
      lastStyle = style;
      blockEl.setAttribute('data-clock-style', style);
    }
    const isAnalog = style === 'analog';
    timeEl.classList.toggle('hidden', isAnalog);
    analogEl.classList.toggle('hidden', !isAnalog);

    if (isAnalog) {
      const { hourDeg, minuteDeg, secondDeg } = getAnalogAngles(now);
      handHour.style.transform = `rotate(${hourDeg}deg)`;
      handMin.style.transform = `rotate(${minuteDeg}deg)`;
      if (s.clock.showSeconds) {
        handSec.style.transform = `rotate(${secondDeg}deg)`;
      }
      if (lastShowSeconds !== s.clock.showSeconds) {
        lastShowSeconds = s.clock.showSeconds;
        handSec.classList.toggle('hidden', !s.clock.showSeconds);
      }
    } else {
      const nextTime = formatClock(now, s.clock);
      if (nextTime !== lastTimeText) {
        lastTimeText = nextTime;
        timeEl.textContent = nextTime;
      }
    }

    const nextDate = formatDate(now);
    if (nextDate !== lastDateText) {
      lastDateText = nextDate;
      dateEl.textContent = nextDate;
    }

    const nextGreet = getGreeting(now.getHours(), s.name);
    if (nextGreet !== lastGreetText) {
      lastGreetText = nextGreet;
      greetEl.textContent = nextGreet;
    }
  };

  render(true);
  setInterval(() => render(false), 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') render(false);
  });

  return {
    render: () => render(true),
  };
}
