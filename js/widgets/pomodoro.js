export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      ctx.close().catch(() => {});
    };
    osc.start();
    osc.stop(ctx.currentTime + 0.7);
  } catch {
    // Ignore audio blocked error
  }
}

export function initPomodoro(getSettings, onSessionComplete) {
  const displayEl = document.getElementById('pomo-display');
  const startBtn = document.getElementById('pomo-start');
  const resetBtn = document.getElementById('pomo-reset');
  const sessionsEl = document.getElementById('pomo-sessions');
  const miniLabel = document.getElementById('mini-timer-label');
  const modeBtns = document.querySelectorAll('.pomo-mode');

  let mode = 'focus';
  let running = false;
  let intervalId = null;
  let endTime = null;
  let remaining = (getSettings().pomodoro.focusMinutes || 25) * 60;

  const getModeSeconds = (m) => {
    const p = getSettings().pomodoro;
    return (m === 'break' ? p.breakMinutes || 5 : p.focusMinutes || 25) * 60;
  };

  const render = () => {
    const formatted = formatDuration(remaining);
    displayEl.textContent = formatted;
    miniLabel.textContent = running ? formatted : 'Focus';
    startBtn.textContent = running ? 'Pause' : 'Start';
    sessionsEl.textContent = `${getSettings().pomodoro.sessions || 0} sessions`;
    modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  };

  const stop = () => {
    running = false;
    endTime = null;
    clearInterval(intervalId);
    intervalId = null;
  };

  const reset = () => {
    stop();
    remaining = getModeSeconds(mode);
    render();
  };

  const tick = () => {
    if (!running || endTime === null) return;
    remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
    if (remaining <= 0) {
      stop();
      playSoftChime();
      if (mode === 'focus') {
        onSessionComplete((getSettings().pomodoro.sessions || 0) + 1);
        mode = 'break';
      } else {
        mode = 'focus';
      }
      remaining = getModeSeconds(mode);
    }
    render();
  };

  startBtn.addEventListener('click', () => {
    if (running) {
      tick();
      stop();
      render();
      return;
    }
    running = true;
    endTime = Date.now() + remaining * 1000;
    intervalId = setInterval(tick, 1000);
    render();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && running) tick();
  });

  resetBtn.addEventListener('click', reset);

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      reset();
    });
  });

  render();
  return { render, syncDurations: () => { if (!running) reset(); } };
}
