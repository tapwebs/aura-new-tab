import { loadMediaBlob } from './media-db.js';

export const GRADIENT_PRESETS = [
  'linear-gradient(135deg, #0f172a 0%, #1e3a5f 48%, #0d9488 100%)',
  'linear-gradient(135deg, #1a1033 0%, #4c1d95 50%, #db2777 100%)',
  'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
  'linear-gradient(135deg, #232526 0%, #414345 100%)',
  'linear-gradient(135deg, #134e5e 0%, #71b280 100%)',
  'linear-gradient(135deg, #ff7e5f 0%, #feb47b 100%)',
];

let activeObjectUrl = null;
let canvasRafId = null;
let auroraActive = false;
let canvasResizeHandler = null;
let canvasVisHandler = null;
let applySeq = 0;
let currentBg = null;

export function hasMediaSourceChanged(prevBg = {}, nextBg = {}) {
  const keys = [
    'type',
    'gradientIndex',
    'solidColor',
    'imageSource',
    'imageUrl',
    'videoSource',
    'videoUrl',
    'mediaRevision',
  ];
  return keys.some((k) => (prevBg?.[k] ?? null) !== (nextBg?.[k] ?? null));
}

export function applyBackgroundVisuals(bg) {
  const root = document.documentElement;
  const blur = Number(bg.blur) || 0;
  root.style.setProperty('--bg-blur', `${blur}px`);
  root.style.setProperty('--bg-dim', String((bg.dim ?? 0) / 100));
  root.style.setProperty('--glass-opacity', String((bg.glassOpacity ?? 12) / 100));
  root.setAttribute('data-bg-type', bg.type || 'gradient');
  root.setAttribute('data-bg-blur', blur > 0 ? 'on' : 'off');
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function revokeActiveUrl() {
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

function stopCanvas() {
  auroraActive = false;
  if (canvasRafId !== null) {
    cancelAnimationFrame(canvasRafId);
    canvasRafId = null;
  }
  if (canvasResizeHandler) {
    window.removeEventListener('resize', canvasResizeHandler);
    canvasResizeHandler = null;
  }
  if (canvasVisHandler) {
    document.removeEventListener('visibilitychange', canvasVisHandler);
    canvasVisHandler = null;
  }
}

function startAuroraCanvas(canvas) {
  stopCanvas();
  auroraActive = true;
  const ctx = canvas.getContext('2d');
  let t = 0;

  canvasResizeHandler = () => {
    const scale = 0.5; // Render at half-res for smooth 60fps with blur
    canvas.width = Math.max(320, Math.floor(window.innerWidth * scale));
    canvas.height = Math.max(200, Math.floor(window.innerHeight * scale));
  };
  canvasResizeHandler();
  window.addEventListener('resize', canvasResizeHandler, { passive: true });

  const blobs = [
    { x: 0.25, y: 0.35, r: 0.45, color: 'rgba(56, 189, 248, 0.55)', sp: 0.008 },
    { x: 0.72, y: 0.4, r: 0.5, color: 'rgba(139, 92, 246, 0.45)', sp: 0.006 },
    { x: 0.5, y: 0.75, r: 0.48, color: 'rgba(20, 184, 166, 0.45)', sp: 0.007 },
  ];

  const tick = () => {
    if (!auroraActive) return;
    if (document.visibilityState === 'hidden') {
      canvasRafId = null;
      return;
    }
    t += 1;
    const { width: w, height: h } = canvas;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      const cx = w * (b.x + Math.sin(t * b.sp + i * 2) * 0.14);
      const cy = h * (b.y + Math.cos(t * b.sp * 0.9 + i) * 0.12);
      const rad = Math.max(w, h) * b.r;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, b.color);
      g.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    if (!prefersReducedMotion()) {
      canvasRafId = requestAnimationFrame(tick);
    } else {
      canvasRafId = null;
    }
  };

  canvasVisHandler = () => {
    if (auroraActive && document.visibilityState === 'visible' && canvasRafId === null) {
      canvasRafId = requestAnimationFrame(tick);
    }
  };
  document.addEventListener('visibilitychange', canvasVisHandler);

  if (document.visibilityState === 'visible') {
    canvasRafId = requestAnimationFrame(tick);
  }
}

function unloadVideoElement(vidEl) {
  vidEl.pause();
  if (vidEl.hasAttribute('src')) {
    vidEl.removeAttribute('src');
    vidEl.load();
  }
  revokeActiveUrl();
}

function snapshotVideoToCanvas(vidEl, canvasEl) {
  if (!vidEl || !canvasEl || vidEl.readyState < 2 || !vidEl.videoWidth) return;
  canvasEl.width = Math.min(1280, vidEl.videoWidth);
  canvasEl.height = Math.min(720, vidEl.videoHeight);
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;
  try {
    ctx.drawImage(vidEl, 0, 0, canvasEl.width, canvasEl.height);
    canvasEl.classList.add('active');
  } catch {
    // Cross-origin video without CORS cannot be drawn to canvas
  }
}

export async function applyBackground(bg) {
  const seq = ++applySeq;
  currentBg = bg;
  applyBackgroundVisuals(bg);

  const gradEl = document.getElementById('bg-gradient');
  const canvasEl = document.getElementById('bg-canvas');
  const imgEl = document.getElementById('bg-image');
  const vidEl = document.getElementById('bg-video');

  [gradEl, canvasEl, imgEl, vidEl].forEach((el) => el.classList.remove('active'));
  stopCanvas();
  unloadVideoElement(vidEl);
  imgEl.removeAttribute('src');

  if (bg.type === 'solid') {
    gradEl.style.background = bg.solidColor || '#0f172a';
    gradEl.classList.add('active');
    return;
  }

  if (bg.type === 'canvas') {
    canvasEl.classList.add('active');
    startAuroraCanvas(canvasEl);
    return;
  }

  if (bg.type === 'image') {
    let src = '';
    let objectUrl = null;
    if (bg.imageSource === 'file') {
      const blob = await loadMediaBlob('bgImage');
      if (seq !== applySeq) return;
      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        src = objectUrl;
      }
    } else if (bg.imageUrl) {
      src = bg.imageUrl;
    }
    if (src) {
      activeObjectUrl = objectUrl;
      imgEl.src = src;
      imgEl.classList.add('active');
      return;
    }
  }

  if (bg.type === 'video') {
    let src = '';
    let objectUrl = null;
    if (bg.videoSource === 'file') {
      const blob = await loadMediaBlob('bgVideo');
      if (seq !== applySeq) return;
      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        src = objectUrl;
      }
    } else if (bg.videoUrl) {
      src = bg.videoUrl;
    }
    if (src) {
      activeObjectUrl = objectUrl;
      vidEl.src = src;
      vidEl.classList.add('active');
      vidEl.addEventListener('loadeddata', () => snapshotVideoToCanvas(vidEl, canvasEl), { once: true });
      if (document.visibilityState === 'visible' && !prefersReducedMotion()) {
        vidEl.play().catch(() => {});
      }
      return;
    }
  }

  // Fallback / default gradient
  const idx = Number.isInteger(bg.gradientIndex) ? bg.gradientIndex : 0;
  gradEl.style.background = GRADIENT_PRESETS[idx] || GRADIENT_PRESETS[0];
  gradEl.classList.add('active');
}

// Pause/resume video when tab is hidden and release resources on unload
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    const vidEl = document.getElementById('bg-video');
    const canvasEl = document.getElementById('bg-canvas');
    if (!vidEl || !vidEl.classList.contains('active')) return;
    if (document.visibilityState === 'hidden') {
      snapshotVideoToCanvas(vidEl, canvasEl);
      vidEl.pause();
    } else if (!prefersReducedMotion()) {
      vidEl.play().catch(() => {});
    }
  });

  window.addEventListener('pagehide', () => {
    stopCanvas();
    const vidEl = document.getElementById('bg-video');
    if (vidEl) unloadVideoElement(vidEl);
  });
}
