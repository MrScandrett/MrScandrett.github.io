// Volcano Simulator main entry module.
// Mounts HUD & Vesuvius baseline data immediately (<20 ms), shows a static
// poster until #vol-outer is near the viewport or interacted with, then lazily
// boots the tree-shaken Three.js scene, Web Worker terrain, and SimKit.loop.

import { createConduitController } from './volcano-conduit-controller.mjs';
import { createVolcanoHUD } from './volcano-hud.mjs';

const loadedScripts = new Map();
function loadClassicScript(src) {
  if (loadedScripts.has(src)) return loadedScripts.get(src);
  const promise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = (err) => reject(err);
    document.head.appendChild(s);
  });
  loadedScripts.set(src, promise);
  return promise;
}

let threePromise = null;
function loadThree() {
  if (threePromise) return threePromise;
  threePromise = import('../../vendor/three-volcano.min.mjs').then((mod) => {
    window.THREE = mod.THREE;
    window.OrbitControls = mod.OrbitControls;
    return mod;
  });
  return threePromise;
}

const ERUPTIONS = Object.values(window.VolcanoHistory || {}).map((record) => record.preset);
const state = {
  mode: 'historical',
  intensity: 72,
  column: 18,
  viscosity: 50,
  pyro: 40,
  vtype: 'strato',
  timeline: 0.0,
};

let activeEruption = 'vesuvius79';
let customVents = [];
let currentView = 'surface';
let isPlaying = false;
let playbackSpeed = 1.0;

let sceneApi = null;
let sceneBootPromise = null;
let loopHandle = null;

const conduitController = createConduitController({
  getState: () => state,
  getActiveEruption: () => activeEruption,
  loadThree,
  loadClassicScript,
  onVentChange: (vents) => {
    customVents = vents;
  },
});

const hud = createVolcanoHUD({
  state,
  eruptions: ERUPTIONS,
  getActiveEruption: () => activeEruption,
  setActiveEruption: (id) => { activeEruption = id; },
  getCurrentView: () => currentView,
  setCurrentView: (v) => { currentView = v; },
  isPlayingFn: () => isPlaying,
  setPlayingFn: (v) => { isPlaying = v; },
  getPlaybackSpeed: () => playbackSpeed,
  setPlaybackSpeed: (s) => { playbackSpeed = s; },
  getScene: () => sceneApi,
  conduitController,
  onUserInteraction: () => { ensureSceneBooted(); },
});

function hidePoster() {
  const poster = document.getElementById('vol-poster');
  if (poster) poster.classList.add('is-ready');
}

function startSimLoop() {
  if (loopHandle || !sceneApi) return;
  const stageEl = window.SimKit?.stage('#vol-outer', '#conduit-outer');
  loopHandle = window.SimKit.loop((dt, ts) => {
    sceneApi.animate(dt, ts);
    if (currentView !== 'surface') {
      conduitController.render(dt);
    }
  }, { el: stageEl, maxDt: 0.05 });
}

function ensureSceneBooted() {
  if (sceneApi) return Promise.resolve(sceneApi);
  if (sceneBootPromise) return sceneBootPromise;

  const canvas = document.getElementById('vol-canvas');
  const outer = document.getElementById('vol-outer');
  if (!canvas || !outer) return Promise.resolve(null);

  sceneBootPromise = Promise.all([
    loadThree(),
    import('./volcano-scene.mjs'),
  ]).then(([{ THREE }, { createVolcanoScene }]) => {
    sceneApi = createVolcanoScene({
      THREE,
      canvas,
      outer,
      state,
      getActiveEruption: () => activeEruption,
      getEruptions: () => ERUPTIONS,
      getCustomVents: () => customVents,
      getCurrentView: () => currentView,
      isPlayingFn: () => isPlaying,
      onTimelineStep: (dt) => hud.stepTimeline(dt),
      loadClassicScript,
      onFirstFrame: hidePoster,
    });

    // Honor any auto-spin button state toggled before 3D finished booting
    const spinBtn = document.getElementById('btn-cam-spin');
    if (spinBtn) sceneApi.setAutoSpin(spinBtn.classList.contains('active'));

    sceneApi.updateSky(state.intensity);
    sceneApi.updateLighting(state.intensity / 100);
    sceneApi.rebuildTerrain();
    startSimLoop();
    return sceneApi;
  });

  return sceneBootPromise;
}

// Mount static UI immediately so first paint has full telemetry, controls, and poster.
hud.buildStaticChrome();
hud.bindAllEvents();
window.loadEruption = (id) => {
  hud.loadEruption(id, { syncScene: !!sceneApi });
  if (!sceneApi) ensureSceneBooted();
};
hud.loadEruption('vesuvius79', { syncScene: false });

// Print support (renders latest frame if 3D scene is booted, else event photo)
window.addEventListener('beforeprint', () => {
  const figure = document.getElementById('vol-print-still');
  if (!figure) return;
  const img = figure.querySelector('img');
  const cap = figure.querySelector('figcaption');
  if (sceneApi) sceneApi.renderNow();
  const conduitCanvas = document.getElementById('conduit-canvas');
  const volCanvas = document.getElementById('vol-canvas');
  const imageCanvas = currentView === 'cross-section' ? conduitCanvas : volCanvas;
  if (img && imageCanvas && imageCanvas.width > 0 && imageCanvas.height > 0) {
    try {
      img.src = imageCanvas.toDataURL('image/png');
    } catch {
      const evImg = document.getElementById('event-photo');
      if (evImg?.src) img.src = evImg.src;
    }
  }
  const badgeText = document.getElementById('vol-name-badge')?.textContent || 'Volcano';
  const phaseText = document.getElementById('phase-label')?.textContent || '';
  if (cap) cap.textContent = `${badgeText} — illustrative model; ${phaseText}`;
  figure.hidden = false;
});
window.addEventListener('afterprint', () => {
  const figure = document.getElementById('vol-print-still');
  if (figure) figure.hidden = true;
});

// Lazy 3D boot when #vol-outer is near the viewport (or on first interaction),
// yielding briefly so initial paint & LCP flush before WebGL initialization.
function scheduleBoot() {
  const kick = () => { ensureSceneBooted(); };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(kick, { timeout: 150 });
  } else {
    setTimeout(kick, 0);
  }
}

const volOuter = document.getElementById('vol-outer');
if (volOuter && typeof IntersectionObserver === 'function') {
  let triggered = false;
  const io = new IntersectionObserver((entries) => {
    if (triggered) return;
    if (entries.some((e) => e.isIntersecting)) {
      triggered = true;
      io.disconnect();
      scheduleBoot();
    }
  }, { rootMargin: '200px' });
  io.observe(volOuter);
} else {
  scheduleBoot();
}
