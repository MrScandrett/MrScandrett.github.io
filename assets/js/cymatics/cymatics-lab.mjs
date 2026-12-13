/* Cymatics lesson: the interactive Chladni plate.
   Physics lives in plate-physics.mjs (modes, drive, ring-up, Faraday waves)
   and granular.mjs (sand / powder hopping, spatial-hash separation). This file
   wires them to the page: controls, the top-down canvas, the response curve,
   the mode browser, presets, live probes, Web Audio synthesis and the 3D view. */

import { MATERIALS, buildPlate, modalForces, relaxAmplitude, steadyAmplitude, rmsDisplacement, faradayWavenumber, freqToNote, G } from './plate-physics.mjs';
import { GrainBed, sampleField, streamingVelocity } from './granular.mjs';

const $ = id => document.getElementById(id);
const F_MIN = 20, F_MAX = 20000;
const STROBE_PERIOD = 1.6; // seconds per displayed vibration cycle (slow-motion strobe)
const HEX_APOTHEM = Math.sqrt(3) / 2;

const S = {
  shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008, Q: 500,
  drive: 'driver', driverG: 0.5, bowForce: 0.3, bow: { x: 1, y: 0.42 },
  f: 0, muted: false, sweeping: false, sweepDir: 1,
  medium: 'sand', air: true, speed: 1, view: '3d', overlayMode: 'off',
  modeFilter: 'all', sliceOpen: false, sliceY: 0
};

let plate = null, amps = [], forces = null, forcesKey = '';
let field = null, mask = null, bed = null, slime = [];
let peakA = 0, peakGamma = 0, airborne = 0, phase = 0;
let frfDirty = true, solving = false;
let frozenEx = 0, drivenPeakRef = 0;
let lastFrfRenderKey = '';
let activeModeIndex = -1;

// Ring-down stopwatch state
let ringStartAmp = 0, ringElapsed = 0, ringTau = 0, ringMeasured1e = null;

// FRF hover state & active demo guide state
let frfHover = null; // { f, px }
let activeDemoId = null, activeDemoStep = 0;

function hexRho(th) {
  const p3 = Math.PI / 3;
  const a = ((th % p3) + p3) % p3;
  const d = a > Math.PI / 6 ? a - p3 : a;
  return HEX_APOTHEM / Math.cos(d);
}

function inOutline(x, y) {
  if (S.shape === 'circle') return x * x + y * y <= 1;
  if (S.shape === 'hexagon') {
    return Math.abs(x) <= HEX_APOTHEM
      && Math.abs(0.5 * x + HEX_APOTHEM * y) <= HEX_APOTHEM
      && Math.abs(0.5 * x - HEX_APOTHEM * y) <= HEX_APOTHEM;
  }
  return Math.abs(x) <= 1 && Math.abs(y) <= 1;
}

/* ── Optional Web Audio tone + resonant plate ring-down ───────── */
let toneCtx = null, toneGain = null, toneOn = false;
let driveOsc = null, driveGain = null, driveFilter = null;
let plateOsc = null, shimmerOsc = null, plateGain = null, shimmerGain = null;
let bowNoiseGain = null;

function ensureTone() {
  if (toneCtx) return toneCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  toneCtx = new AC();

  const limiter = toneCtx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.ratio.value = 12;
  toneGain = toneCtx.createGain();
  toneGain.gain.value = 0;
  toneGain.connect(limiter);
  limiter.connect(toneCtx.destination);

  // Excitation voice (sine driver or filtered triangle + rosin noise for bow)
  driveOsc = toneCtx.createOscillator();
  driveOsc.type = 'sine';
  driveOsc.frequency.value = S.f || 440;
  driveFilter = toneCtx.createBiquadFilter();
  driveFilter.type = 'lowpass';
  driveFilter.frequency.value = 2800;
  driveFilter.Q.value = 0.7;
  driveGain = toneCtx.createGain();
  driveGain.gain.value = 0;
  driveOsc.connect(driveFilter);
  driveFilter.connect(driveGain);
  driveGain.connect(toneGain);
  driveOsc.start();

  // Subtle rosin bow friction texture
  const noiseBuf = toneCtx.createBuffer(1, toneCtx.sampleRate * 2, toneCtx.sampleRate);
  const ch = noiseBuf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const noiseSrc = toneCtx.createBufferSource();
  noiseSrc.buffer = noiseBuf;
  noiseSrc.loop = true;
  const noiseFilter = toneCtx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 1800;
  noiseFilter.Q.value = 1.6;
  bowNoiseGain = toneCtx.createGain();
  bowNoiseGain.gain.value = 0;
  noiseSrc.connect(noiseFilter);
  noiseFilter.connect(bowNoiseGain);
  bowNoiseGain.connect(toneGain);
  noiseSrc.start();

  // Resonant plate radiation voice (blooms at resonance, sustains during ring-down)
  plateOsc = toneCtx.createOscillator();
  plateOsc.type = 'sine';
  plateOsc.frequency.value = S.f || 440;
  plateGain = toneCtx.createGain();
  plateGain.gain.value = 0;
  plateOsc.connect(plateGain);
  plateGain.connect(toneGain);
  plateOsc.start();

  // Subtle metallic inharmonic plate shimmer
  shimmerOsc = toneCtx.createOscillator();
  shimmerOsc.type = 'sine';
  shimmerOsc.frequency.value = (S.f || 440) * 2.756;
  shimmerGain = toneCtx.createGain();
  shimmerGain.gain.value = 0;
  shimmerOsc.connect(shimmerGain);
  shimmerGain.connect(toneGain);
  shimmerOsc.start();

  return toneCtx;
}

function dominantActiveMode() {
  if (!plate || !amps.length) return nearestMode();
  let best = -1, bestVal = 0;
  for (let i = 0; i < amps.length; i++) {
    const v = Math.hypot(amps[i][0], amps[i][1]);
    if (v > bestVal) { bestVal = v; best = i; }
  }
  return best >= 0 ? plate.modes[best] : nearestMode();
}

function updateTone() {
  if (!toneCtx || !toneGain) return;
  const now = toneCtx.currentTime;
  const fDrive = Math.max(20, Math.min(18000, S.f || 440));
  const comfort = fDrive > 2500 ? Math.max(0.22, 2500 / fDrive) : 1;
  const driveLevel = S.drive === 'bow' ? Math.min(1, S.bowForce / 1.5) : Math.min(1, Math.sqrt(S.driverG / 2));

  driveOsc.type = S.drive === 'bow' ? 'triangle' : 'sine';
  driveOsc.frequency.setTargetAtTime(fDrive, now, 0.02);

  const dom = S.muted ? dominantActiveMode() : nearestMode();
  const fPlate = Math.max(20, Math.min(18000, S.muted && dom ? dom.f : fDrive));
  plateOsc.frequency.setTargetAtTime(fPlate, now, 0.025);
  shimmerOsc.frequency.setTargetAtTime(Math.min(18000, fPlate * 2.756), now, 0.025);

  if (!toneOn || document.hidden) {
    toneGain.gain.setTargetAtTime(0, now, 0.025);
    return;
  }

  toneGain.gain.setTargetAtTime(1, now, 0.02);
  const baseDrive = (0.028 + 0.042 * driveLevel) * comfort;
  const resStrength = Math.min(1, Math.log1p(peakGamma) / Math.log1p(120));
  const metallic = S.material === 'acrylic' ? 0.04 : S.material === 'glass' ? 0.16 : 0.12;

  if (!S.muted) {
    driveGain.gain.setTargetAtTime(baseDrive, now, 0.025);
    bowNoiseGain.gain.setTargetAtTime(S.drive === 'bow' ? 0.008 * driveLevel : 0, now, 0.025);
    const pGain = (0.015 + 0.11 * resStrength) * comfort;
    plateGain.gain.setTargetAtTime(pGain, now, 0.025);
    shimmerGain.gain.setTargetAtTime(pGain * metallic * resStrength, now, 0.025);
  } else {
    driveGain.gain.setTargetAtTime(0, now, 0.015);
    bowNoiseGain.gain.setTargetAtTime(0, now, 0.015);
    const ratio = drivenPeakRef > 0 && peakA > 0 ? Math.min(1, peakA / drivenPeakRef) : 0;
    const pGain = 0.12 * comfort * ratio;
    plateGain.gain.setTargetAtTime(pGain, now, 0.02);
    shimmerGain.gain.setTargetAtTime(pGain * metallic * ratio, now, 0.02);
  }
}

/* ── Plate setup ──────────────────────────────────────────────── */

function rebuildPlate({ keepFrequency = true, targetFreq = null, targetModeSym = null } = {}) {
  const solvingEl = $('cy-solving');
  solving = true; solvingEl.hidden = false;
  // let the "Solving…" note paint before the first solve for a shape
  setTimeout(() => {
    plate = buildPlate({ shape: S.shape, material: S.material, size: S.size, thickness: S.thickness, boltDiameter: 0.012 });
    amps = plate.modes.map(() => [0, 0]);
    forcesKey = '';
    const N = plate.N;
    field = { N, re: new Float32Array(N * N), im: new Float32Array(N * N), s: plate.s };
    mask = new Uint8Array(N * N);
    for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) {
      const x = plate.coords[gx], y = plate.coords[gy];
      mask[gy * N + gx] = inOutline(x, y) ? 1 : 0;
    }
    snapBow();
    if (targetFreq != null) {
      S.f = targetFreq;
    } else if (!keepFrequency || !S.f) {
      const target = targetModeSym ? 520 : 300;
      const pool = targetModeSym
        ? excitableModes().filter(m => m.sym === targetModeSym)
        : excitableModes();
      const usePool = pool.length ? pool : excitableModes();
      const pick = usePool.reduce((best, m) => Math.abs(m.f - target) < Math.abs(best.f - target) ? m : best, usePool[0]);
      S.f = pick ? pick.f : 440;
    }
    resetMedium();
    frfDirty = true;
    renderModeList();
    updatePlateNote();
    setFrequency(S.f);
    if (three) three.rebuild();
    else if (S.view === '3d') init3D();
    solving = false; solvingEl.hidden = true;
  }, 30);
}

function bowEdgeNormal() {
  if (S.shape === 'circle') {
    const r = Math.hypot(S.bow.x, S.bow.y) || 1;
    return [S.bow.x / r, S.bow.y / r];
  }
  if (S.shape === 'hexagon') {
    const theta = Math.atan2(S.bow.y, S.bow.x);
    const p3 = Math.PI / 3;
    const k = Math.round(theta / p3);
    const a = k * p3;
    return [Math.cos(a), Math.sin(a)];
  }
  if (Math.abs(S.bow.x) >= Math.abs(S.bow.y)) return [Math.sign(S.bow.x || 1), 0];
  return [0, Math.sign(S.bow.y || 1)];
}

function snapBoundaryPoint(x, y) {
  if (S.shape === 'circle') {
    const r = Math.hypot(x, y) || 1;
    x /= r; y /= r;
  } else if (S.shape === 'hexagon') {
    const theta = Math.atan2(y, x);
    const p3 = Math.PI / 3;
    const a = Math.round(theta / p3) * p3;
    const nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx;
    const proj = Math.max(-0.5, Math.min(0.5, x * tx + y * ty));
    x = nx * HEX_APOTHEM + tx * proj;
    y = ny * HEX_APOTHEM + ty * proj;
  } else if (Math.abs(x) >= Math.abs(y)) {
    x = Math.sign(x || 1); y = Math.max(-1, Math.min(1, y));
  } else {
    y = Math.sign(y || 1); x = Math.max(-1, Math.min(1, x));
  }
  return [x * 0.985, y * 0.985];
}

const boundaryPointAtAngle = rad => snapBoundaryPoint(Math.cos(rad), Math.sin(rad));

function sampleModeGrid(m, x, y) {
  if (!m || !plate) return 0;
  const N = plate.N;
  const fx = Math.max(0, Math.min(N - 1.0001, (x + 1) / 2 * (N - 1)));
  const fy = Math.max(0, Math.min(N - 1.0001, (y + 1) / 2 * (N - 1)));
  const i0 = Math.floor(fx), j0 = Math.floor(fy);
  const tx = fx - i0, ty = fy - j0, k = j0 * N + i0;
  return (m.grid[k] * (1 - tx) + m.grid[k + 1] * tx) * (1 - ty)
       + (m.grid[k + N] * (1 - tx) + m.grid[k + N + 1] * tx) * ty;
}

function bowCouplingPct(m) {
  if (!m || !plate) return 100;
  if (m._rimMax === undefined) {
    let maxV = 1e-12;
    for (let i = 0; i < 72; i++) {
      const [bx, by] = boundaryPointAtAngle((i * Math.PI * 2) / 72);
      maxV = Math.max(maxV, Math.abs(sampleModeGrid(m, bx, by)));
    }
    m._rimMax = maxV;
  }
  const v = Math.abs(sampleModeGrid(m, S.bow.x, S.bow.y));
  return Math.max(0, Math.min(100, Math.round((v / m._rimMax) * 100)));
}

function updateBowCoupling() {
  const el = $('cy-bow-coupling');
  if (!el || !plate || S.drive !== 'bow') return;
  const pct = bowCouplingPct(nearestMode());
  el.className = 'cy-bow-coupling ' + (pct >= 50 ? 'hi' : pct >= 10 ? 'mid' : 'low');
  el.textContent = pct < 10
    ? `Coupling: ${pct}% — bow on node!`
    : pct >= 50
      ? `Coupling: ${pct}% — strong antinode push`
      : `Coupling: ${pct}% — partial overlap`;
}

function findRimAngleForMode(m, wantNode) {
  if (!m || !plate) return 23;
  let bestAng = 23, bestScore = wantNode ? Infinity : -1;
  for (let i = 0; i < 180; i++) {
    const deg = i * 2;
    const [bx, by] = boundaryPointAtAngle((deg * Math.PI) / 180);
    const v = Math.abs(sampleModeGrid(m, bx, by));
    if (wantNode ? v < bestScore : v > bestScore) {
      bestScore = v; bestAng = deg;
    }
  }
  return bestAng;
}

function snapBow() {
  const [bx, by] = snapBoundaryPoint(S.bow.x, S.bow.y);
  S.bow = { x: bx, y: by };
  forcesKey = '';
  const bowSlider = $('cy-bow-slider');
  if (bowSlider) {
    const deg = Math.round((Math.atan2(S.bow.y, S.bow.x) * 180 / Math.PI + 360) % 360);
    bowSlider.value = deg;
    const bowOut = $('cy-bow-val');
    if (bowOut) bowOut.textContent = deg + '°';
  }
  updateBowCoupling();
}

/* A moving-coil wave driver at a fixed volume runs above its own resonance, where
   it delivers roughly constant acceleration: its stroke shrinks as 1/f². So the
   control is the bolt's acceleration, and the stroke follows from it. */
const driverStroke = f => S.driverG * G / (2 * Math.PI * f) ** 2;

/* Unit-amplitude coupling of each mode to the current drive (cached). */
function coupling() {
  const key = S.drive + ':' + S.bow.x.toFixed(4) + ':' + S.bow.y.toFixed(4);
  if (key !== forcesKey) {
    forcesKey = key;
    forces = S.drive === 'bow'
      ? modalForces(plate, 1, { type: 'bow', amplitude: 1, x: S.bow.x, y: S.bow.y })
      : plate.modes.map(m => m.participation);
    frfDirty = true;
  }
  return forces;
}

function modalForce(i, omega) {
  const c = coupling()[i];
  return S.drive === 'bow' ? c * S.bowForce : c * omega * omega * driverStroke(omega / (2 * Math.PI));
}

function excitableModes() {
  const c = coupling();
  const max = Math.max(...c.map(Math.abs));
  const seen = new Set();
  return plate.modes.filter((m, i) => {
    if (Math.abs(c[i]) < 1e-6 * max || m.f > plate.trustedF) return false;
    const k = m.f.toFixed(3);
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
}

/* ── Medium on the plate ──────────────────────────────────────── */

const MATTER_RADIUS = { sand: 0.68, powder: 0.48 }; // mm: each dot stands for a pinch of grains
const COUNT = { sand: 4800, powder: 4800, slime: 620 };

function spawn(rng) {
  for (;;) {
    const x = rng() * 2 - 1, y = rng() * 2 - 1;
    if (plate.inside(x, y) && Math.hypot(x, y) > plate.bolt * 1.6) return [x * 0.985, y * 0.985];
  }
}

function resetMedium() {
  bed = null; slime = [];
  if (S.medium === 'sand' || S.medium === 'powder') {
    bed = new GrainBed({ count: COUNT[S.medium], kind: S.medium, inside: (x, y) => plate.inside(x, y), spawn });
  } else if (S.medium === 'slime') {
    slime = Array.from({ length: COUNT.slime }, () => {
      const [x, y] = spawn(Math.random);
      return { x, y, spike: 0, rad: 0.75 + 0.55 * Math.random(), ang: Math.random() * Math.PI * 2 };
    });
  }
}

/* Resting grains can't overlap: a fast spatial-hash pass pushes them apart
   preferentially along nodal contours, so nodal line width reflects grain count. */
function separateGrains() {
  const minDist = (2 * MATTER_RADIUS[S.medium] / 1000) / plate.s;
  bed.separate(minDist, field);
}

function stepSlime(dt) {
  const smp = {}, omega = 2 * Math.PI * S.f;
  for (const p of slime) {
    sampleField(field, p.x, p.y, smp);
    const gamma = omega * omega * smp.A / G;
    const target = gamma > 3 ? Math.min(1, (gamma - 3) / 36) : 0;
    p.spike += (target - p.spike) * (target > p.spike ? 0.35 : 0.08);
    if (p.spike < 0.06 && gamma > 0.6) {
      const gm = Math.hypot(smp.gx, smp.gy) || 1, mob = Math.min(1, gamma / 30) * dt;
      p.x += -smp.gx / gm * 0.045 * mob + (Math.random() * 2 - 1) * 0.03 * mob;
      p.y += -smp.gy / gm * 0.045 * mob + (Math.random() * 2 - 1) * 0.03 * mob;
    }
    if (!plate.inside(p.x, p.y) || Math.hypot(p.x, p.y) < plate.bolt * 1.35) {
      const [x, y] = spawn(Math.random);
      p.x = x; p.y = y; p.spike = 0;
    }
  }
}

/* ── Dynamics ─────────────────────────────────────────────────── */

function stepModes(dt) {
  const omega = 2 * Math.PI * S.f, zeta = 1 / (2 * S.Q);
  for (let i = 0; i < amps.length; i++) {
    const Fi = S.muted ? 0 : modalForce(i, omega);
    amps[i] = relaxAmplitude(amps[i], Fi, plate.modes[i].omega, omega, zeta, dt);
  }
}

/* Absolute displacement amplitude (complex) on the display grid. */
function computeField() {
  const { re, im, N } = field;
  re.fill(0); im.fill(0);
  let maxQ = 0;
  for (const a of amps) maxQ = Math.max(maxQ, Math.hypot(a[0], a[1]));
  for (let i = 0; i < amps.length; i++) {
    const a = amps[i];
    if (Math.hypot(a[0], a[1]) < 1e-4 * maxQ || maxQ === 0) continue;
    const m = plate.modes[i], g = m.grid, qr = a[0] * m.scale, qi = a[1] * m.scale;
    for (let k = 0; k < g.length; k++) { re[k] += qr * g[k]; im[k] += qi * g[k]; }
  }
  const Z = S.drive === 'driver' && !S.muted ? driverStroke(S.f) : 0;
  const omega = 2 * Math.PI * S.f;
  peakA = 0;
  for (let k = 0; k < N * N; k++) {
    re[k] += Z;
    if (!mask[k]) continue;
    const A = Math.hypot(re[k], im[k]);
    if (A > peakA) peakA = A;
  }
  peakGamma = omega * omega * peakA / G;
}

/* ── Frequency control ────────────────────────────────────────── */

const sliderToF = v => F_MIN * Math.pow(F_MAX / F_MIN, v / 3000);
const fToSlider = f => Math.round(3000 * Math.log(f / F_MIN) / Math.log(F_MAX / F_MIN));

function setFrequency(f, { fromSlider = false } = {}) {
  S.f = Math.max(F_MIN, Math.min(F_MAX, Math.round(f * 100) / 100));
  if (!fromSlider) $('cy-freq-slider').value = fToSlider(S.f);
  $('cy-freq-big').textContent = formatHz(S.f);
  const notePill = $('cy-freq-note-pill');
  if (notePill) {
    const note = freqToNote(S.f);
    if (note) {
      const cStr = note.cents === 0 ? '0¢' : (note.cents > 0 ? '+' : '−') + Math.abs(note.cents) + '¢';
      notePill.textContent = note.label + ' ' + cStr;
      notePill.title = 'Nearest equal-temperament pitch (A4 = 440 Hz): ' + note.label + ' (' + cStr + ')';
    } else {
      notePill.textContent = '—';
    }
  }
  updateStatus();
  updateDriveNote();
}

function formatHz(f) {
  if (f >= 1000) return f.toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' Hz';
  const centi = Math.round(f * 100) % 10;
  return (f < 100 && centi !== 0 ? f.toFixed(2) : f.toFixed(1)) + ' Hz';
}

function nearestMode() {
  let best = null, d = Infinity;
  for (const m of plate.modes) { const dd = Math.abs(m.f - S.f); if (dd < d) { d = dd; best = m; } }
  return best;
}

function updateStatus() {
  if (!plate) return;
  const m = nearestMode(), el = $('cy-freq-status');
  const bw = m.f / S.Q, det = Math.abs(S.f - m.f) / bw;
  const reachable = Math.abs(coupling()[m.index]) > 1e-9 * Math.max(...coupling().map(Math.abs));
  if (S.f > plate.trustedF) { el.textContent = 'Beyond the model'; el.className = 'cy-freq-status unlocked'; }
  else if (det < 0.5) { el.textContent = reachable ? '● On resonance' : '● Mode the drive can’t reach'; el.className = 'cy-freq-status ' + (reachable ? 'locked' : 'near'); }
  else if (det < 4) { el.textContent = '◐ Near a mode'; el.className = 'cy-freq-status near'; }
  else { el.textContent = '○ Between modes'; el.className = 'cy-freq-status unlocked'; }

  // Highlight active mode row cheaply without rebuilding thumbnails
  const nextActive = det < 2 ? m.index : -1;
  if (nextActive !== activeModeIndex) {
    activeModeIndex = nextActive;
    const rows = document.querySelectorAll('#cy-mode-list .cy-mode-row');
    rows.forEach(r => {
      const idx = +r.dataset.modeIdx;
      r.classList.toggle('is-active', idx === activeModeIndex);
    });
  }
  updateBowCoupling();
}

function jumpMode(dir) {
  const list = excitableModes();
  const next = dir > 0 ? list.find(m => m.f > S.f + 0.05) : [...list].reverse().find(m => m.f < S.f - 0.05);
  if (next) { stopSweep(); setFrequency(next.f); }
}

function stopSweep() {
  S.sweeping = false;
  const b = $('cy-sweep-btn'); b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); b.textContent = '▶ Sweep';
}

/* ── Readouts, Ring-down HUD, and Notes ───────────────────────── */

const fmtLen = m => m >= 1e-3 ? (m * 1000).toFixed(m >= 0.01 ? 1 : 2) + ' mm' : m >= 1e-6 ? (m * 1e6).toFixed(m >= 1e-5 ? 0 : 1) + ' µm' : (m * 1e9).toFixed(0) + ' nm';

function updateReadouts() {
  const m = nearestMode();
  $('cy-r-freq').textContent = S.muted ? 'stopped' : formatHz(S.f);
  $('cy-r-mode').textContent = '#' + (m.index + 1) + ' · ' + formatHz(m.f);
  $('cy-r-disp').textContent = fmtLen(peakA);
  $('cy-r-accel').textContent = (peakGamma >= 100 ? peakGamma.toFixed(0) : peakGamma.toFixed(peakGamma >= 10 ? 1 : 2)) + ' g';
  $('cy-r-lambda').textContent = fmtLen(plate.bendingWavelength(S.f));
  $('cy-r-air').textContent = bed ? Math.round(airborne * 100) + '%' : '—';
}

function updateRingdownHUD() {
  const hud = $('cy-ringdown-hud');
  if (!hud) return;
  if (!S.muted || ringStartAmp <= 0) {
    hud.hidden = true;
    return;
  }
  hud.hidden = false;
  const pct = Math.max(0, Math.min(100, Math.round((peakA / ringStartAmp) * 100)));
  if (ringMeasured1e !== null) {
    hud.textContent = `Ring-down: ${ringElapsed.toFixed(2)} s (${pct}%) · 1/e hit at ${ringMeasured1e.toFixed(2)} s (theory ${ringTau.toFixed(2)} s) ✓`;
  } else {
    hud.textContent = `Ring-down: ${ringElapsed.toFixed(2)} s · ${pct}% amp · theory τ = ${ringTau.toFixed(2)} s`;
  }
}

function updateDriveNote() {
  if (!plate) return;
  const note = $('cy-drive-note'), over = S.drive === 'driver' && S.driverG > 1;
  note.classList.toggle('cy-warn', over);
  note.textContent = S.drive === 'bow'
    ? 'A steady sine push at the bow point. Drag along the plate edge (or use Bow Edge Angle) to move it.'
    : 'At ' + formatHz(S.f) + ' the bolt moves ±' + fmtLen(driverStroke(S.f)) + ' (a real driver’s stroke shrinks as 1/f² at a fixed volume). '
      + (over ? 'Over 1 g, the whole plate throws sand, so no pattern can settle. Turn it down.' : 'Resonance multiplies the plate’s motion far beyond that.');
}

function updatePlateNote() {
  const mat = MATERIALS[S.material];
  const dimLabel = S.shape === 'hexagon' ? 'vertex diameter' : S.shape === 'circle' ? 'diameter' : 'side';
  $('cy-plate-note').textContent = mat.label + ': E = ' + (mat.E / 1e9).toFixed(mat.E < 1e10 ? 1 : 0) + ' GPa, ρ = ' + mat.rho.toLocaleString() + ' kg/m³, ν = ' + mat.nu
    + '. ' + (S.size * 100) + ' cm ' + dimLabel + ', mass ' + (plate.mass * 1000).toFixed(0) + ' g. Verified to 0.05% up to ' + formatHz(Math.min(plate.trustedF, F_MAX)) + '.';
}

/* ── Mode browser ─────────────────────────────────────────────── */

function renderModeList() {
  const list = $('cy-mode-list');
  list.textContent = '';
  const c = coupling(), maxC = Math.max(...c.map(Math.abs));
  const trustedCap = Math.min(plate.trustedF, F_MAX);
  const shown = plate.modes.filter(m => m.f <= trustedCap && (S.modeFilter === 'all' || Math.abs(c[m.index]) > 1e-6 * maxC));
  const totalTrusted = plate.modes.filter(m => m.f <= trustedCap).length;
  $('cy-modes-note').textContent = S.modeFilter === 'excitable'
    ? `${shown.length} excitable modes (of ${totalTrusted}) below ${formatHz(trustedCap)}. Click one to drive it.`
    : `${totalTrusted} modes below ${formatHz(trustedCap)}. Click one to drive it. ✓ = current excitation can ring it.`;

  activeModeIndex = -1;
  for (const m of shown.slice(0, 160)) {
    const row = document.createElement('button');
    row.type = 'button'; row.className = 'cy-mode-row';
    row.dataset.modeIdx = m.index;
    const thumb = document.createElement('canvas');
    thumb.width = thumb.height = 44;
    drawThumb(thumb, m);
    const reach = Math.abs(c[m.index]) > 1e-6 * maxC;
    const symTag = m.sym ? (m.sym.length <= 3 ? m.sym : m.n === 0 ? 'n=0' : `n=${m.n}`) : '';
    const text = document.createElement('span');
    text.innerHTML = '<b>#' + (m.index + 1) + ' · ' + formatHz(m.f) + (symTag ? ' <span class="cy-mode-sym">' + symTag + '</span>' : '') + '</b><small>' + m.label + '</small>';
    const badge = document.createElement('span');
    badge.className = 'cy-mode-badge' + (reach ? ' on' : '');
    badge.textContent = reach ? '✓' : '—';
    badge.title = reach ? 'The current excitation can ring this mode' : 'The current excitation can’t ring this mode';
    row.append(thumb, text, badge);
    row.addEventListener('click', () => { stopSweep(); setFrequency(m.f); });
    list.appendChild(row);
  }
  updateStatus();
}

function drawThumb(canvas, m) {
  const ctx = canvas.getContext('2d'), W = canvas.width, N = plate.N;
  const img = ctx.createImageData(W, W);
  let max = 1e-12;
  for (let k = 0; k < m.grid.length; k++) if (mask[k]) max = Math.max(max, Math.abs(m.grid[k]));
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const gx = Math.round(x / (W - 1) * (N - 1)), gy = Math.round(y / (W - 1) * (N - 1));
    const k = gy * N + gx;
    const o = (y * W + x) * 4;
    if (!mask[k]) { img.data[o + 3] = 0; continue; }
    const v = m.grid[k] / max, a = Math.abs(v);
    const quiet = a < 0.08;
    img.data[o] = quiet ? 233 : v > 0 ? 40 + 50 * a : 30;
    img.data[o + 1] = quiet ? 217 : v > 0 ? 70 + 40 * a : 60 + 40 * a;
    img.data[o + 2] = quiet ? 168 : v > 0 ? 110 : 90 + 60 * a;
    img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

/* ── Response curve (exact-peak FRF + interactive hover) ──────── */

let frfData = null;

/* RMS acceleration over the plate, in g: what decides whether sand moves.
   Includes exact mode frequencies + half-power shoulders so narrow high-Q
   resonance peaks are never clipped between grid points. */
function computeFRF() {
  const nBase = 360, zeta = 1 / (2 * S.Q), c = coupling();
  const maxC = Math.max(...c.map(Math.abs));
  const fSet = [];
  for (let j = 0; j < nBase; j++) {
    fSet.push(F_MIN * Math.pow(F_MAX / F_MIN, j / (nBase - 1)));
  }
  for (const m of plate.modes) {
    if (m.f > F_MAX || m.f < F_MIN) continue;
    const hw = m.f / (2 * S.Q);
    const pts = Math.abs(c[m.index]) >= 1e-6 * maxC
      ? [m.f - 2 * hw, m.f - hw, m.f, m.f + hw, m.f + 2 * hw]
      : [m.f - hw, m.f, m.f + hw];
    for (const f of pts) {
      if (f >= F_MIN && f <= F_MAX) fSet.push(f);
    }
  }
  fSet.sort((a, b) => a - b);
  const fsArr = [];
  for (const f of fSet) {
    if (!fsArr.length || f - fsArr[fsArr.length - 1] > 1e-4) fsArr.push(f);
  }
  const fs = Float64Array.from(fsArr);
  const acc = new Float64Array(fs.length);
  const accGhost = new Float64Array(fs.length);
  const pG1 = boundaryPointAtAngle(0.29), pG2 = boundaryPointAtAngle(1.07);
  const fG1 = modalForces(plate, 1, { type: 'bow', amplitude: 1, x: pG1[0], y: pG1[1] });
  const fG2 = modalForces(plate, 1, { type: 'bow', amplitude: 1, x: pG2[0], y: pG2[1] });
  const ghostScale = S.drive === 'bow' ? S.bowForce : Math.max(0.15, S.driverG * plate.mass * G * 0.45);
  for (let j = 0; j < fs.length; j++) {
    const f = fs[j], w = 2 * Math.PI * f;
    const q = plate.modes.map((m, i) => steadyAmplitude(S.drive === 'bow' ? c[i] * S.bowForce : c[i] * S.driverG * G, m.omega, w, zeta));
    const qG = plate.modes.map((m, i) => steadyAmplitude(Math.hypot(fG1[i], fG2[i]) * ghostScale, m.omega, w, zeta));
    acc[j] = w * w * rmsDisplacement(plate, q) / G;
    accGhost[j] = w * w * rmsDisplacement(plate, qG) / G;
  }
  frfData = { fs, acc, accGhost };
  frfDirty = false;
}

function frfAccelAt(f) {
  if (!frfData) return 0;
  const { fs, acc } = frfData;
  let lo = 0, hi = fs.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (fs[mid] <= f) lo = mid; else hi = mid;
  }
  const span = fs[hi] - fs[lo];
  if (!(span > 0)) return acc[lo];
  const t = (f - fs[lo]) / span;
  return acc[lo] * (1 - t) + acc[hi] * t;
}

function drawFRF() {
  const canvas = $('cy-frf'), dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.max(200, canvas.clientWidth), H = canvas.clientHeight || 62;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ink = getComputedStyle(canvas).color || '#334155';
  ctx.clearRect(0, 0, W, H);
  if (!frfData) return;
  const padL = 44, padR = 8, padT = 8, padB = 18, pw = W - padL - padR, ph = H - padT - padB;
  const xOf = f => padL + pw * Math.log(f / F_MIN) / Math.log(F_MAX / F_MIN);
  let top = 1;
  frfData.fs.forEach((f, j) => {
    if (f <= Math.min(plate.trustedF, F_MAX)) {
      top = Math.max(top, frfData.acc[j], frfData.accGhost ? frfData.accGhost[j] * 0.6 : 0);
    }
  });
  const decTop = Math.ceil(Math.log10(top)), decBot = Math.min(-2, decTop - 5);
  const yOf = v => padT + ph * (1 - (Math.log10(Math.max(v, 1e-30)) - decBot) / (decTop - decBot));
  ctx.font = '10px system-ui, sans-serif';
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.18; ctx.strokeStyle = ink;
  ctx.beginPath();
  for (let d = decBot; d <= decTop; d++) { const y = Math.round(yOf(10 ** d)) + 0.5; ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); }
  for (const f of [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]) { const x = Math.round(xOf(f)) + 0.5; ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); }
  ctx.stroke();
  ctx.globalAlpha = 0.75; ctx.fillStyle = ink;
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  let lastLabelY = -99;
  for (let d = decTop; d >= decBot; d--) {
    const y = yOf(10 ** d);
    if (y - lastLabelY >= 13 || d === 0) {
      if (d === 0 && y - lastLabelY < 11) continue;
      ctx.fillText((10 ** d).toLocaleString(undefined, { maximumSignificantDigits: 1 }) + ' g', padL - 4, y);
      lastLabelY = y;
    }
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (const [f, t] of [[20, '20'], [100, '100'], [1000, '1k'], [10000, '10k'], [20000, '20 kHz']]) ctx.fillText(t, Math.min(W - 18, xOf(f)), padT + ph + 3);
  ctx.globalAlpha = 1;
  if (plate.trustedF < F_MAX) {
    const x0 = xOf(plate.trustedF);
    ctx.fillStyle = 'rgba(148,163,184,0.22)'; ctx.fillRect(x0, padT, W - padR - x0, ph);
    ctx.fillStyle = ink; ctx.globalAlpha = 0.7; ctx.textAlign = 'left'; ctx.fillText('beyond model', x0 + 4, padT + 2); ctx.globalAlpha = 1;
  }
  // 1 g threshold
  const y1 = Math.round(yOf(1)) + 0.5;
  ctx.setLineDash([4, 3]); ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(padL, y1); ctx.lineTo(W - padR, y1); ctx.stroke(); ctx.setLineDash([]);

  // Ghost peaks showing all modes (including ones the current excitation cannot reach)
  if (frfData.accGhost) {
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    frfData.fs.forEach((f, j) => { const x = xOf(f), y = Math.min(padT + ph, yOf(frfData.accGhost[j])); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.strokeStyle = '#0891b2'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  frfData.fs.forEach((f, j) => { const x = xOf(f), y = Math.min(padT + ph, yOf(frfData.acc[j])); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.stroke();

  const c = coupling(), maxC = Math.max(...c.map(Math.abs));
  for (const m of plate.modes) {
    if (m.f > F_MAX) continue;
    const on = Math.abs(c[m.index]) > 1e-6 * maxC;
    ctx.fillStyle = on ? '#0891b2' : 'rgba(148,163,184,0.7)';
    ctx.fillRect(Math.round(xOf(m.f)), padT + ph - (on ? 6 : 3), 1, on ? 6 : 3);
  }

  // Current frequency marker
  const xm = xOf(S.f);
  ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(xm, padT); ctx.lineTo(xm, padT + ph); ctx.stroke();

  // Interactive hover crosshair & tooltip
  if (frfHover && frfHover.px >= padL && frfHover.px <= W - padR) {
    const nearExc = excitableModes().find(m => Math.abs(xOf(m.f) - frfHover.px) < 8);
    const nearAny = nearExc || plate.modes.find(m => m.f <= F_MAX && Math.abs(xOf(m.f) - frfHover.px) < 8);
    const fDisp = nearAny ? nearAny.f : frfHover.f;
    const hx = nearAny ? xOf(nearAny.f) : frfHover.px;
    const gVal = frfAccelAt(fDisp);
    ctx.setLineDash([2, 2]);
    ctx.strokeStyle = nearExc ? '#22d3ee' : nearAny ? '#94a3b8' : ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(hx, padT); ctx.lineTo(hx, padT + ph); ctx.stroke();
    ctx.setLineDash([]);
    const note = freqToNote(fDisp);
    const forbiddenTag = nearAny && !nearExc
      ? (S.drive === 'bow' ? ' · Bow on node (0%)' : ' · Forbidden (center driver)')
      : '';
    const label = formatHz(fDisp)
      + (note ? ' · ' + note.label : '')
      + (nearAny ? ' · #' + (nearAny.index + 1) : '')
      + forbiddenTag
      + ' · ' + (gVal >= 10 ? gVal.toFixed(0) : gVal.toFixed(2)) + ' g';
    ctx.font = '600 10px system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 10;
    const bx = Math.min(W - padR - tw, Math.max(padL + 2, hx + 6));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.beginPath();
    ctx.roundRect(bx, padT + 1, tw, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + 5, padT + 8.5);
  }

  canvas._xToF = x => F_MIN * Math.pow(F_MAX / F_MIN, Math.max(0, Math.min(1, (x - padL) / pw)));
  canvas._snapPeakAt = x => {
    let best = null, bestPx = 8;
    for (const m of excitableModes()) {
      if (m.f > F_MAX) continue;
      const d = Math.abs(xOf(m.f) - x);
      if (d < bestPx) { bestPx = d; best = m; }
    }
    return best;
  };
}

/* ── Top-down canvas ──────────────────────────────────────────── */

const canvas2d = $('cy-canvas2d'), ctx = canvas2d.getContext('2d');
const off = document.createElement('canvas'), offCtx = off.getContext('2d');
let offImg = null, sheenTmp = null;
const waterCanvas = document.createElement('canvas'), waterCtx = waterCanvas.getContext('2d');
const W_RES = 320;
let waterImg = null;
const waterMacro = new Float32Array(W_RES * W_RES);
const waterCap = new Float32Array(W_RES * W_RES);
const waterAmp = new Float32Array(W_RES * W_RES);
const PILE_N = 112;
const pileCanvas = document.createElement('canvas'), pileCtx = pileCanvas.getContext('2d');
pileCanvas.width = pileCanvas.height = PILE_N;
const pileImg = pileCtx.createImageData(PILE_N, PILE_N);
const pileBuf = new Float32Array(PILE_N * PILE_N), pileTmp = new Float32Array(PILE_N * PILE_N);
const plateCache = document.createElement('canvas'), plateCacheCtx = plateCache.getContext('2d');
let plateCacheKey = '';
let cachedFaradayF = -1, cachedFaradayK = 0;
let layout = { cx: 0, cy: 0, half: 1 };

function getFaradayK(omega) {
  if (S.f !== cachedFaradayF) {
    cachedFaradayF = S.f;
    cachedFaradayK = faradayWavenumber(omega, 0.0015);
  }
  return cachedFaradayK;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex, amt) {
  const ch = hexToRgb(hex);
  return 'rgb(' + ch.map(v => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))).join(',') + ')';
}

function plateOutline(c, cx, cy, half) {
  c.beginPath();
  if (S.shape === 'circle') {
    c.arc(cx, cy, half, 0, Math.PI * 2);
  } else if (S.shape === 'hexagon') {
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 6 + (k * Math.PI) / 3;
      const vx = cx + Math.cos(a) * half, vy = cy + Math.sin(a) * half;
      k ? c.lineTo(vx, vy) : c.moveTo(vx, vy);
    }
    c.closePath();
  } else {
    c.rect(cx - half, cy - half, half * 2, half * 2);
  }
}

function ensurePlateSurface(half, dpr) {
  const size = Math.max(64, Math.round(half * 2 * dpr));
  const key = S.shape + ':' + S.material + ':' + size;
  if (key === plateCacheKey) return;
  plateCacheKey = key;
  plateCache.width = plateCache.height = size;
  const c = plateCacheCtx, cx = size * 0.5, cy = size * 0.5, r = size * 0.5;
  const mat = MATERIALS[S.material];
  const clear = S.material === 'glass' || S.material === 'acrylic';

  c.save();
  plateOutline(c, cx, cy, r);
  c.clip();

  if (clear) {
    c.fillStyle = '#111824';
    c.fillRect(0, 0, size, size);
    c.strokeStyle = 'rgba(148,163,184,0.08)';
    c.lineWidth = Math.max(1, size / 240);
    const step = size / 10;
    c.beginPath();
    for (let g = step; g < size; g += step) { c.moveTo(g, 0); c.lineTo(g, size); c.moveTo(0, g); c.lineTo(size, g); }
    c.stroke();

    const tint = S.material === 'glass' ? 'rgba(130, 196, 188, ' : 'rgba(205, 226, 244, ';
    const g = c.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.08, cx, cy, r * 1.45);
    g.addColorStop(0, tint + '0.32)');
    g.addColorStop(0.65, tint + '0.18)');
    g.addColorStop(1, tint + '0.34)');
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);

    const spec = c.createLinearGradient(0, 0, size, size);
    spec.addColorStop(0, 'rgba(255,255,255,0.16)');
    spec.addColorStop(0.35, 'rgba(255,255,255,0.03)');
    spec.addColorStop(0.65, 'rgba(255,255,255,0)');
    spec.addColorStop(1, 'rgba(255,255,255,0.08)');
    c.fillStyle = spec;
    c.fillRect(0, 0, size, size);
  } else {
    const grad = c.createRadialGradient(cx - r * 0.32, cy - r * 0.38, r * 0.08, cx, cy, r * 1.5);
    grad.addColorStop(0, shade(mat.color, 0.24));
    grad.addColorStop(0.55, shade(mat.color, -0.06));
    grad.addColorStop(1, shade(mat.color, -0.42));
    c.fillStyle = grad;
    c.fillRect(0, 0, size, size);

    const sheen = c.createLinearGradient(0, size * 0.15, size, size * 0.85);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.42, 'rgba(255,255,255,0.09)');
    sheen.addColorStop(0.52, 'rgba(255,255,255,0.14)');
    sheen.addColorStop(0.65, 'rgba(255,255,255,0)');
    c.fillStyle = sheen;
    c.fillRect(0, 0, size, size);

    let seed = 1337;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const streaks = 260;
    c.lineWidth = Math.max(0.75, size / 420);
    for (let i = 0; i < streaks; i++) {
      const y = rnd() * size;
      const x0 = rnd() * size * 0.7;
      const len = size * (0.18 + 0.55 * rnd());
      c.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.036)';
      c.beginPath();
      c.moveTo(x0, y);
      c.lineTo(x0 + len, y + (rnd() - 0.5) * 1.5);
      c.stroke();
    }
  }

  c.lineWidth = Math.max(2, size * 0.012);
  if (S.shape === 'circle') {
    const rim = c.createLinearGradient(0, 0, size, size);
    rim.addColorStop(0, clear ? 'rgba(210,245,240,0.5)' : 'rgba(255,255,255,0.34)');
    rim.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    rim.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.strokeStyle = rim;
    c.beginPath(); c.arc(cx, cy, r - c.lineWidth * 0.5, 0, Math.PI * 2); c.stroke();
  } else if (S.shape === 'hexagon') {
    const rim = c.createLinearGradient(0, 0, size, size);
    rim.addColorStop(0, clear ? 'rgba(210,245,240,0.48)' : 'rgba(255,255,255,0.32)');
    rim.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    rim.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.strokeStyle = rim;
    plateOutline(c, cx, cy, r - c.lineWidth * 0.45);
    c.stroke();
  } else {
    c.strokeStyle = clear ? 'rgba(210,245,240,0.45)' : 'rgba(255,255,255,0.28)';
    c.beginPath(); c.moveTo(0, size); c.lineTo(0, 0); c.lineTo(size, 0); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.42)';
    c.beginPath(); c.moveTo(size, 0); c.lineTo(size, size); c.lineTo(0, size); c.stroke();
  }
  c.restore();
}

function drawSheenAndOverlay() {
  const N = plate.N;
  if (!offImg || off.width !== N) {
    off.width = off.height = N;
    offImg = offCtx.createImageData(N, N);
    sheenTmp = new Float32Array(N * N);
  }
  const d = offImg.data, omega = 2 * Math.PI * S.f;
  const cp = Math.cos(phase), sp = Math.sin(phase);
  const showSheen = peakA > 0 && peakGamma > 0.05;
  const showPhase = S.overlayMode === 'phase' && peakA > 0;
  const showQuiet = S.overlayMode === 'quiet';
  const showNodal = (showPhase || showQuiet) && peakA > 0 && peakGamma > 0.5;
  const invP = peakA > 0 ? 1 / peakA : 0;
  const sheenGain = showSheen ? Math.min(1, Math.sqrt(peakGamma / 4)) : 0;
  if (showSheen || showPhase) {
    for (let k = 0; k < N * N; k++) sheenTmp[k] = (field.re[k] * cp - field.im[k] * sp) * invP;
  }
  for (let gy = 0; gy < N; gy++) {
    const ym = gy > 0 ? gy - 1 : 0, yp = gy < N - 1 ? gy + 1 : N - 1;
    for (let gx = 0; gx < N; gx++) {
      const k = gy * N + gx, o = k * 4;
      if (!mask[k]) { d[o + 3] = 0; continue; }
      let r = 0, g = 0, b = 0, a = 0;
      if (showSheen) {
        const xm = gx > 0 ? gx - 1 : 0, xp = gx < N - 1 ? gx + 1 : N - 1;
        const sx = sheenTmp[gy * N + xp] - sheenTmp[gy * N + xm];
        const sy = sheenTmp[yp * N + gx] - sheenTmp[ym * N + gx];
        const s = (-0.6 * sx - 0.7 * sy) * 0.85 * sheenGain;
        if (s > 0.005) { r = 255; g = 255; b = 255; a = Math.min(38, s * 110); }
        else if (s < -0.005) { r = 0; g = 0; b = 0; a = Math.min(34, -s * 100); }
      }
      if (showPhase) {
        const wNorm = sheenTmp[k];
        const mag = Math.min(1, Math.abs(wNorm) * 1.25);
        if (mag > 0.04) {
          const oa = 0.72 * mag, ia = a / 255, outA = oa + ia * (1 - oa);
          const pr = wNorm >= 0 ? 34 : 244, pg = wNorm >= 0 ? 211 : 63, pb = wNorm >= 0 ? 238 : 94;
          r = (pr * oa + r * ia * (1 - oa)) / outA;
          g = (pg * oa + g * ia * (1 - oa)) / outA;
          b = (pb * oa + b * ia * (1 - oa)) / outA;
          a = outA * 255;
        }
      } else if (showQuiet && omega * omega * Math.hypot(field.re[k], field.im[k]) < G) {
        const oa = 95 / 255, ia = a / 255, outA = oa + ia * (1 - oa);
        r = (34 * oa + r * ia * (1 - oa)) / outA;
        g = (211 * oa + g * ia * (1 - oa)) / outA;
        b = (238 * oa + b * ia * (1 - oa)) / outA;
        a = outA * 255;
      }
      if (showNodal) {
        const relA = Math.hypot(field.re[k], field.im[k]) * invP;
        if (relA < 0.032) {
          const oa = 0.82 * (1 - relA / 0.032), ia = a / 255, outA = oa + ia * (1 - oa);
          r = (255 * oa + r * ia * (1 - oa)) / outA;
          g = (250 * oa + g * ia * (1 - oa)) / outA;
          b = (224 * oa + b * ia * (1 - oa)) / outA;
          a = outA * 255;
        }
      }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = a;
    }
  }
  offCtx.putImageData(offImg, 0, 0);
}

function drawWater() {
  if (!waterImg) {
    waterCanvas.width = waterCanvas.height = W_RES;
    waterImg = waterCtx.createImageData(W_RES, W_RES);
  }
  const N = plate.N, s = plate.s, omega = 2 * Math.PI * S.f;
  const cp = Math.cos(phase), sp = Math.sin(phase), cpHalf = Math.cos(phase * 0.5);
  const k = getFaradayK(omega);
  const pxPhys = (2 * s) / W_RES, kNyq = Math.PI / pxPhys;
  const visFactor = k <= 0.45 * kNyq ? 1 : Math.max(0, 1 - (k - 0.45 * kNyq) / (0.35 * kNyq));
  const threshold = 1.8 + 0.002 * S.f;
  const visGain = peakA > 0 ? Math.min(1, Math.max(peakGamma / 0.25, peakA / 5e-6)) : 0;
  const activeFaraday = !S.muted && visFactor > 0 && k > 0;
  const c1 = 0.95106, s1 = 0.30902, dCos = 0.70711;
  const isCircle = S.shape === 'circle';
  const denom = Math.max(1.5, 0.35 * threshold + 0.07 * peakGamma);

  for (let gy = 0; gy < W_RES; gy++) {
    const y = -1 + 2 * gy / (W_RES - 1);
    const fy = (gy / (W_RES - 1)) * (N - 1);
    const j0 = Math.min(N - 2, Math.floor(fy)), ty = fy - j0;
    const ym = y * s;
    for (let gx = 0; gx < W_RES; gx++) {
      const idx = gy * W_RES + gx;
      const x = -1 + 2 * gx / (W_RES - 1);
      if (!inOutline(x, y)) {
        waterMacro[idx] = 0; waterCap[idx] = 0; waterAmp[idx] = -1;
        continue;
      }
      const fx = (gx / (W_RES - 1)) * (N - 1);
      const i0 = Math.min(N - 2, Math.floor(fx)), tx = fx - i0;
      const k00 = j0 * N + i0;
      const re = (field.re[k00] * (1 - tx) + field.re[k00 + 1] * tx) * (1 - ty)
               + (field.re[k00 + N] * (1 - tx) + field.re[k00 + N + 1] * tx) * ty;
      const im = (field.im[k00] * (1 - tx) + field.im[k00 + 1] * tx) * (1 - ty)
               + (field.im[k00 + N] * (1 - tx) + field.im[k00 + N + 1] * tx) * ty;
      const amp = Math.hypot(re, im);
      const relAmp = peakA > 0 ? (amp / peakA) * visGain : 0;
      const wInst = re * cp - im * sp;
      const wNorm = peakA > 0 ? (wInst / peakA) * visGain : 0;
      waterMacro[idx] = wNorm;
      waterAmp[idx] = relAmp;

      let cH = 0;
      if (activeFaraday) {
        const gamma = omega * omega * amp / G;
        if (gamma > threshold) {
          const onset = Math.min(1, Math.sqrt((gamma - threshold) / denom));
          const rippleScale = Math.min(1, 1.55 / Math.max(0.35, k * pxPhys));
          const fAmp = 1.05 * visFactor * rippleScale * onset * (0.30 + 0.70 * relAmp);
          const xm = x * s, xr = xm * c1 - ym * s1, yr = xm * s1 + ym * c1;
          const d1 = (xr + yr) * dCos, d2 = (xr - yr) * dCos;
          const warp = wNorm * 0.45;
          let pat = 0.25 * (Math.cos(k * xr + warp) + Math.cos(k * yr + warp) + Math.cos(k * d1) + Math.cos(k * d2));
          if (isCircle) {
            pat = 0.60 * pat + 0.40 * Math.cos(k * Math.hypot(xm, ym) - warp * 0.8);
          }
          cH = fAmp * (pat * cpHalf + 0.22 * (pat * pat - 0.32));
        }
      }
      waterCap[idx] = cH;
    }
  }

  const h1Len = Math.hypot(-0.42, -0.52, 1.35), h1x = -0.42 / h1Len, h1y = -0.52 / h1Len, h1z = 1.35 / h1Len;
  const h2Len = Math.hypot(0.52, 0.44, 1.25), h2x = 0.52 / h2Len, h2y = 0.44 / h2Len, h2z = 1.25 / h2Len;
  const d = waterImg.data;

  for (let gy = 0; gy < W_RES; gy++) {
    for (let gx = 0; gx < W_RES; gx++) {
      const idx = gy * W_RES + gx, o = idx * 4;
      const env = waterAmp[idx];
      if (env < 0) { d[o + 3] = 0; continue; }

      const okL = gx > 0 && waterAmp[idx - 1] >= 0;
      const okR = gx < W_RES - 1 && waterAmp[idx + 1] >= 0;
      const okU = gy > 0 && waterAmp[idx - W_RES] >= 0;
      const okD = gy < W_RES - 1 && waterAmp[idx + W_RES] >= 0;
      const mC = waterMacro[idx], cC = waterCap[idx];
      const mL = okL ? waterMacro[idx - 1] : mC, mR = okR ? waterMacro[idx + 1] : mC;
      const mU = okU ? waterMacro[idx - W_RES] : mC, mD = okD ? waterMacro[idx + W_RES] : mC;
      const cL = okL ? waterCap[idx - 1] : cC, cR = okR ? waterCap[idx + 1] : cC;
      const cU = okU ? waterCap[idx - W_RES] : cC, cD = okD ? waterCap[idx + W_RES] : cC;

      const hxM = (mR - mL) * 0.5, hyM = (mD - mU) * 0.5;
      const lapM = mL + mR + mU + mD - 4 * mC;
      const hxC = (cR - cL) * 0.5, hyC = (cD - cU) * 0.5;
      const lapC = cL + cR + cU + cD - 4 * cC;
      const caustic = Math.max(0.62, Math.min(1.70, 1 - lapM * 48 - lapC * 0.44));

      const nx0 = -(hxM * 14 + hxC * 1.15), ny0 = -(hyM * 14 + hyC * 1.15), nz0 = 1;
      const nLen = Math.hypot(nx0, ny0, nz0);
      const nx = nx0 / nLen, ny = ny0 / nLen, nz = nz0 / nLen;
      const ndh1 = Math.max(0, nx * h1x + ny * h1y + nz * h1z);
      const broadSoftbox = Math.pow(ndh1, 8) * 68;
      const spec1 = Math.pow(ndh1, 42);
      const spec2 = Math.pow(Math.max(0, nx * h2x + ny * h2y + nz * h2z), 16);
      const fres = 0.04 + 0.36 * Math.pow(1 - Math.max(0, nz), 2.4);
      const slopeShade = 0.68 + 0.32 * nz;

      const crestLift = (0.80 + 0.26 * mC + 0.16 * env) * slopeShade;
      const hi = spec1 * 215 + broadSoftbox + spec2 * 95 + fres * 82;
      d[o]     = Math.min(255, 14 * crestLift * caustic + hi);
      d[o + 1] = Math.min(255, (92 * crestLift + env * 18) * caustic + hi * 1.02);
      d[o + 2] = Math.min(255, (148 * crestLift + env * 28) * caustic + hi * 1.06);
      d[o + 3] = Math.min(255, 126 + 40 * Math.max(0, -mC) + env * 28 + (1 - nz) * 75 + hi * 0.65);
    }
  }
  waterCtx.putImageData(waterImg, 0, 0);
}

function drawWaterOverlay() {
  const N = plate.N;
  if (!offImg || off.width !== N) { off.width = off.height = N; offImg = offCtx.createImageData(N, N); }
  const d = offImg.data, omega = 2 * Math.PI * S.f;
  const cp = Math.cos(phase), sp = Math.sin(phase);
  const invP = peakA > 0 ? 1 / peakA : 0;
  const showNodal = (S.overlayMode === 'phase' || S.overlayMode === 'quiet') && peakA > 0 && peakGamma > 0.5;
  for (let k = 0; k < N * N; k++) {
    const o = k * 4;
    if (!mask[k]) { d[o + 3] = 0; continue; }
    let r = 0, g = 0, b = 0, a = 0;
    if (S.overlayMode === 'phase' && peakA > 0) {
      const wNorm = (field.re[k] * cp - field.im[k] * sp) * invP;
      const mag = Math.min(1, Math.abs(wNorm) * 1.15);
      r = wNorm >= 0 ? 34 : 244; g = wNorm >= 0 ? 211 : 63; b = wNorm >= 0 ? 238 : 94;
      a = mag > 0.04 ? 145 * mag : 0;
    } else if (S.overlayMode === 'quiet') {
      const quiet = omega * omega * Math.hypot(field.re[k], field.im[k]) < G;
      r = 34; g = 211; b = 238; a = quiet ? 95 : 0;
    }
    if (showNodal) {
      const relA = Math.hypot(field.re[k], field.im[k]) * invP;
      if (relA < 0.032) {
        const oa = 0.82 * (1 - relA / 0.032), ia = a / 255, outA = oa + ia * (1 - oa);
        r = (255 * oa + r * ia * (1 - oa)) / outA;
        g = (250 * oa + g * ia * (1 - oa)) / outA;
        b = (224 * oa + b * ia * (1 - oa)) / outA;
        a = outA * 255;
      }
    }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = Math.round(a);
  }
  offCtx.putImageData(offImg, 0, 0);
}

function plateXSpanAtY(y) {
  if (S.shape === 'circle') return Math.sqrt(Math.max(0.01, 1 - y * y)) * 0.99;
  if (S.shape === 'hexagon') return Math.max(0.02, Math.min(HEX_APOTHEM, 2 * HEX_APOTHEM * (1 - Math.abs(y)))) * 0.99;
  return 0.99;
}

const FLOW_GRID_N = 13;
function computeFlowArrows() {
  if (!plate || !field || peakA <= 0) return null;
  const omega = 2 * Math.PI * S.f, boltClear = plate.bolt * 1.55, smp = {};
  const raw = [];
  let uMax = 0;
  for (let j = 0; j < FLOW_GRID_N; j++) {
    const y = -0.84 + (1.68 * j) / (FLOW_GRID_N - 1);
    for (let i = 0; i < FLOW_GRID_N; i++) {
      const x = -0.84 + (1.68 * i) / (FLOW_GRID_N - 1);
      if (!inOutline(x, y) || Math.hypot(x, y) < boltClear) continue;
      sampleField(field, x, y, smp);
      const [ux, uy] = streamingVelocity(smp.A, smp.gx, smp.gy, omega);
      const mag = Math.hypot(ux, uy);
      if (mag > uMax) uMax = mag;
      raw.push({ x, y, ux, uy, mag });
    }
  }
  if (uMax < 1e-8) return null;
  const drift = ((phase / (2 * Math.PI)) % 1) - 0.5;
  return { raw, uMax, drift };
}

function drawAirflow2D(cx, cy, half) {
  const flow = computeFlowArrows();
  if (!flow) return;
  const { raw, uMax, drift } = flow;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pt of raw) {
    const frac = Math.sqrt(pt.mag / uMax);
    if (frac < 0.08) continue;
    const dx = pt.ux / pt.mag, dy = pt.uy / pt.mag;
    const len = (5 + 13 * frac);
    const sx = cx + pt.x * half + dx * drift * len * 0.35;
    const sy = cy + pt.y * half + dy * drift * len * 0.35;
    const x0 = sx - dx * len * 0.5, y0 = sy - dy * len * 0.5;
    const x1 = sx + dx * len * 0.5, y1 = sy + dy * len * 0.5;
    const alpha = 0.28 + 0.68 * frac;
    ctx.strokeStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
    ctx.fillStyle = `rgba(253, 224, 71, ${Math.min(1, alpha + 0.12).toFixed(2)})`;
    ctx.lineWidth = 1.2 + 0.9 * frac;
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.stroke();
    const head = 3.2 + 2.2 * frac, ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - head * Math.cos(ang - 0.55), y1 - head * Math.sin(ang - 0.55));
    ctx.lineTo(x1 - head * Math.cos(ang + 0.55), y1 - head * Math.sin(ang + 0.55));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSliceLine2D(cx, cy, half) {
  const span = plateXSpanAtY(S.sliceY);
  const x0 = cx - span * half, x1 = cx + span * half, y = cy + S.sliceY * half;
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath(); ctx.arc(x0, y, 3.6, 0, Math.PI * 2); ctx.arc(x1, y, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSlice() {
  if (!S.sliceOpen || !plate || !field) return;
  const canvas = $('cy-slice-canvas');
  if (!canvas) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.max(220, canvas.clientWidth || 520), H = canvas.clientHeight || 68;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  const sctx = canvas.getContext('2d');
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sctx.clearRect(0, 0, W, H);

  const padL = 8, padR = 8, pw = W - padL - padR, midY = H * 0.52, halfH = H * 0.38;
  const M = 160, span = plateXSpanAtY(S.sliceY), N = plate.N;
  const cp = Math.cos(phase), sp = Math.sin(phase);
  const xs = new Float32Array(M), wInst = new Float32Array(M), env = new Float32Array(M);
  const fy = Math.max(0, Math.min(N - 1.0001, (S.sliceY + 1) / 2 * (N - 1)));
  const j0 = Math.floor(fy), ty = fy - j0;
  for (let i = 0; i < M; i++) {
    const x = -span + (2 * span * i) / (M - 1);
    xs[i] = x;
    const fx = Math.max(0, Math.min(N - 1.0001, (x + 1) / 2 * (N - 1)));
    const i0 = Math.floor(fx), tx = fx - i0, k = j0 * N + i0;
    const reVal = (field.re[k] * (1 - tx) + field.re[k + 1] * tx) * (1 - ty)
                + (field.re[k + N] * (1 - tx) + field.re[k + N + 1] * tx) * ty;
    const imVal = (field.im[k] * (1 - tx) + field.im[k + 1] * tx) * (1 - ty)
                + (field.im[k + N] * (1 - tx) + field.im[k + N + 1] * tx) * ty;
    wInst[i] = reVal * cp - imVal * sp;
    env[i] = Math.hypot(reVal, imVal);
  }

  const scaleA = Math.max(peakA, 1e-12);
  const xToPx = i => padL + (i / (M - 1)) * pw;

  // Bolt shading if slice passes across center bolt
  if (Math.abs(S.sliceY) < plate.bolt * 1.15) {
    const bx = Math.sqrt(Math.max(0, (plate.bolt * 1.15) ** 2 - S.sliceY * S.sliceY));
    const bx0 = padL + ((-bx + span) / (2 * span)) * pw;
    const bx1 = padL + ((bx + span) / (2 * span)) * pw;
    sctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    sctx.fillRect(bx0, 4, Math.max(2, bx1 - bx0), H - 8);
  }

  // Γ = 1 gravity takeoff band
  const omega = 2 * Math.PI * S.f;
  const aCrit = omega > 0 ? G / (omega * omega) : Infinity;
  const bandPx = Math.min(halfH, (aCrit / scaleA) * halfH);
  if (bandPx > 0.5) {
    sctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    sctx.fillRect(padL, midY - bandPx, pw, bandPx * 2);
    sctx.setLineDash([3, 3]);
    sctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    sctx.lineWidth = 1;
    sctx.beginPath();
    sctx.moveTo(padL, midY - bandPx); sctx.lineTo(W - padR, midY - bandPx);
    sctx.moveTo(padL, midY + bandPx); sctx.lineTo(W - padR, midY + bandPx);
    sctx.stroke();
    sctx.setLineDash([]);
    if (bandPx >= 7) {
      sctx.fillStyle = '#fbbf24';
      sctx.font = '700 9px system-ui, sans-serif';
      sctx.textAlign = 'right'; sctx.textBaseline = 'bottom';
      sctx.fillText('Γ = 1', W - padR - 2, midY - bandPx - 1);
    }
  }

  // Zero axis
  sctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  sctx.lineWidth = 1;
  sctx.beginPath(); sctx.moveTo(padL, midY); sctx.lineTo(W - padR, midY); sctx.stroke();

  // ±|w| standing-wave envelope
  sctx.setLineDash([4, 3]);
  sctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
  sctx.lineWidth = 1;
  sctx.beginPath();
  for (let i = 0; i < M; i++) { const x = xToPx(i), y = midY - (env[i] / scaleA) * halfH; i ? sctx.lineTo(x, y) : sctx.moveTo(x, y); }
  for (let i = M - 1; i >= 0; i--) { const x = xToPx(i), y = midY + (env[i] / scaleA) * halfH; sctx.lineTo(x, y); }
  sctx.stroke();
  sctx.setLineDash([]);

  // Shaded instantaneous + / − displacement lobes
  if (peakA > 0) {
    sctx.fillStyle = 'rgba(34, 211, 238, 0.24)';
    sctx.beginPath(); sctx.moveTo(xToPx(0), midY);
    for (let i = 0; i < M; i++) sctx.lineTo(xToPx(i), midY - Math.max(0, wInst[i] / scaleA) * halfH);
    sctx.lineTo(xToPx(M - 1), midY); sctx.closePath(); sctx.fill();

    sctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
    sctx.beginPath(); sctx.moveTo(xToPx(0), midY);
    for (let i = 0; i < M; i++) sctx.lineTo(xToPx(i), midY - Math.min(0, wInst[i] / scaleA) * halfH);
    sctx.lineTo(xToPx(M - 1), midY); sctx.closePath(); sctx.fill();

    // Instantaneous w(x, t) curve
    sctx.lineWidth = 2;
    for (let i = 1; i < M; i++) {
      sctx.strokeStyle = (wInst[i - 1] + wInst[i]) >= 0 ? '#22d3ee' : '#f43f5e';
      sctx.beginPath();
      sctx.moveTo(xToPx(i - 1), midY - (wInst[i - 1] / scaleA) * halfH);
      sctx.lineTo(xToPx(i), midY - (wInst[i] / scaleA) * halfH);
      sctx.stroke();
    }

    // Nodal markers + λ/2 bracket
    const nodes = [];
    for (let i = 3; i < M - 3; i++) {
      if (Math.abs(xs[i]) < plate.bolt * 1.4) continue;
      if (env[i] <= env[i - 1] && env[i] <= env[i + 1] && env[i] < 0.08 * scaleA) {
        if (!nodes.length || i - nodes[nodes.length - 1] >= 6) nodes.push(i);
      }
    }
    sctx.fillStyle = '#fef9c3';
    for (const ni of nodes) {
      sctx.beginPath(); sctx.arc(xToPx(ni), midY, 2.7, 0, Math.PI * 2); sctx.fill();
    }
    if (nodes.length >= 2) {
      const n0 = nodes[0], n1 = nodes[1];
      const xA = xToPx(n0), xB = xToPx(n1);
      const distMm = Math.abs(xs[n1] - xs[n0]) * plate.s * 1000;
      sctx.strokeStyle = 'rgba(254, 249, 195, 0.78)';
      sctx.lineWidth = 1;
      sctx.beginPath();
      sctx.moveTo(xA, 12); sctx.lineTo(xA, 8); sctx.lineTo(xB, 8); sctx.lineTo(xB, 12);
      sctx.stroke();
      sctx.fillStyle = '#fef9c3';
      sctx.font = '700 9.5px ui-monospace, monospace';
      sctx.textAlign = 'center'; sctx.textBaseline = 'top';
      sctx.fillText(`λ/2 ≈ ${distMm.toFixed(0)} mm`, (xA + xB) * 0.5, 10);
    }
  }
}

function draw2D() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = canvas2d.clientWidth || 600, H = canvas2d.clientHeight || 420;
  if (canvas2d.width !== Math.round(W * dpr) || canvas2d.height !== Math.round(H * dpr)) { canvas2d.width = Math.round(W * dpr); canvas2d.height = Math.round(H * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0b0e14'; ctx.fillRect(0, 0, W, H);
  const half = Math.min(W, H) / 2 - 22, cx = W / 2, cy = H / 2;
  layout = { cx, cy, half };
  const pxPerM = half / plate.s;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 9;
  plateOutline(ctx, cx, cy, half);
  ctx.fillStyle = '#0b0e14';
  ctx.fill();
  ctx.restore();

  ensurePlateSurface(half, dpr);

  ctx.save();
  plateOutline(ctx, cx, cy, half); ctx.clip();
  if (S.medium === 'water') {
    ctx.drawImage(plateCache, cx - half, cy - half, half * 2, half * 2);
    drawWater();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(waterCanvas, cx - half, cy - half, half * 2, half * 2);
    if (S.overlayMode === 'quiet' || S.overlayMode === 'phase') { drawWaterOverlay(); ctx.drawImage(off, cx - half, cy - half, half * 2, half * 2); }
  } else {
    ctx.drawImage(plateCache, cx - half, cy - half, half * 2, half * 2);
    if (S.overlayMode === 'quiet' || S.overlayMode === 'phase' || (peakA > 0 && peakGamma > 0.05)) {
      drawSheenAndOverlay();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, cx - half, cy - half, half * 2, half * 2);
    }
    if (bed) drawGrains(cx, cy, half, pxPerM);
    else drawSlime(cx, cy, half);
  }
  if (S.overlayMode === 'flow' && S.air) drawAirflow2D(cx, cy, half);
  if (S.sliceOpen) drawSliceLine2D(cx, cy, half);
  ctx.restore();

  plateOutline(ctx, cx, cy, half);
  ctx.strokeStyle = 'rgba(148,163,184,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  drawBolt(cx, cy, half);
  if (S.drive === 'bow') drawBow(cx, cy, half);
  drawScaleBar(W, H, pxPerM);
}

function drawBolt(cx, cy, half) {
  const br = Math.max(4, plate.bolt * half);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.beginPath(); ctx.arc(cx, cy, br * 1.45, 0, Math.PI * 2);
  const wg = ctx.createRadialGradient(cx - br * 0.4, cy - br * 0.4, br * 0.2, cx, cy, br * 1.45);
  wg.addColorStop(0, '#cbd5e1'); wg.addColorStop(0.65, '#64748b'); wg.addColorStop(1, '#334155');
  ctx.fillStyle = wg; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(226,232,240,0.45)'; ctx.lineWidth = 0.8; ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.26;
    const hx = cx + Math.cos(a) * br, hy = cy + Math.sin(a) * br;
    i ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy);
  }
  ctx.closePath();
  const hg = ctx.createLinearGradient(cx - br, cy - br, cx + br, cy + br);
  hg.addColorStop(0, '#94a3b8'); hg.addColorStop(0.5, '#475569'); hg.addColorStop(1, '#1e293b');
  ctx.fillStyle = hg; ctx.fill();
  ctx.strokeStyle = 'rgba(241,245,249,0.55)'; ctx.lineWidth = 0.9; ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.26;
    const hx = cx + Math.cos(a) * br * 0.5, hy = cy + Math.sin(a) * br * 0.5;
    i ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy);
  }
  ctx.closePath();
  ctx.fillStyle = '#0f172a'; ctx.fill();
}

function drawPileRelief(cx, cy, half) {
  pileBuf.fill(0);
  const pm = PILE_N - 1;
  for (const g of bed.grains) {
    if (g.airborne) continue;
    const fx = (g.x + 1) * 0.5 * pm, fy = (g.y + 1) * 0.5 * pm;
    const i0 = Math.max(0, Math.min(PILE_N - 2, Math.floor(fx))), j0 = Math.max(0, Math.min(PILE_N - 2, Math.floor(fy)));
    const tx = fx - i0, ty = fy - j0, idx = j0 * PILE_N + i0;
    pileBuf[idx] += (1 - tx) * (1 - ty);
    pileBuf[idx + 1] += tx * (1 - ty);
    pileBuf[idx + PILE_N] += (1 - tx) * ty;
    pileBuf[idx + PILE_N + 1] += tx * ty;
  }
  for (let y = 0; y < PILE_N; y++) {
    const row = y * PILE_N;
    for (let x = 0; x < PILE_N; x++) {
      const xm = x > 0 ? x - 1 : 0, xp = x < pm ? x + 1 : pm;
      pileTmp[row + x] = 0.25 * pileBuf[row + xm] + 0.5 * pileBuf[row + x] + 0.25 * pileBuf[row + xp];
    }
  }
  for (let y = 0; y < PILE_N; y++) {
    const ym = (y > 0 ? y - 1 : 0) * PILE_N, yc = y * PILE_N, yp = (y < pm ? y + 1 : pm) * PILE_N;
    for (let x = 0; x < PILE_N; x++) {
      pileBuf[yc + x] = 0.25 * pileTmp[ym + x] + 0.5 * pileTmp[yc + x] + 0.25 * pileTmp[yp + x];
    }
  }
  const d = pileImg.data, isPowder = S.medium === 'powder';
  const br = isPowder ? 246 : 214, bg = isPowder ? 234 : 190, bb = isPowder ? 178 : 138;
  const thresh = isPowder ? 0.07 : 0.14;
  const alphaGain = isPowder ? 0.44 : 0.28, maxAlpha = isPowder ? 0.88 : 0.64;
  for (let y = 0; y < PILE_N; y++) {
    const ym = (y > 0 ? y - 1 : 0) * PILE_N, yc = y * PILE_N, yp = (y < pm ? y + 1 : pm) * PILE_N;
    for (let x = 0; x < PILE_N; x++) {
      const idx = yc + x, o = idx * 4, h = pileBuf[idx];
      if (h <= thresh) { d[o + 3] = 0; continue; }
      const xm = x > 0 ? x - 1 : 0, xp = x < pm ? x + 1 : pm;
      const slope = (pileBuf[yc + xm] - pileBuf[yc + xp]) + (pileBuf[ym + x] - pileBuf[yp + x]);
      const lit = 1 + Math.max(-0.35, Math.min(0.35, slope * 0.55));
      d[o] = Math.min(255, br * lit);
      d[o + 1] = Math.min(255, bg * lit);
      d[o + 2] = Math.min(255, bb * lit);
      d[o + 3] = Math.min(maxAlpha, (h - thresh) * alphaGain) * 255;
    }
  }
  pileCtx.putImageData(pileImg, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(pileCanvas, cx - half, cy - half, half * 2, half * 2);
}

const SAND_TONES = ['#cbb07a', '#dfc798', '#ede0be', '#faf0d6'];
const POWDER_TONES = ['#efe09c', '#fbf2c6'];

function drawGrains(cx, cy, half, pxPerM) {
  drawPileRelief(cx, cy, half);
  const isPowder = S.medium === 'powder';
  const baseR = Math.max(isPowder ? 0.7 : 0.9, MATTER_RADIUS[S.medium] / 1000 * pxPerM);
  const tones = isPowder ? POWDER_TONES : SAND_TONES;
  const flying = [];
  const buckets = tones.map(() => []);
  const glints = [];

  for (const g of bed.grains) {
    if (g.airborne) { flying.push(g); continue; }
    const bi = Math.min(tones.length - 1, Math.floor(g.tone * tones.length));
    buckets[bi].push(g);
    if (!isPowder && g.glint > 0.88) glints.push(g);
  }

  for (let b = 0; b < tones.length; b++) {
    ctx.fillStyle = tones[b];
    ctx.beginPath();
    for (const g of buckets[b]) {
      const r = baseR * (isPowder ? 0.85 : 1) * g.rScale;
      const x = cx + g.x * half, y = cy + g.y * half;
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  if (glints.length) {
    ctx.fillStyle = 'rgba(255, 253, 245, 0.85)';
    ctx.beginPath();
    for (const g of glints) {
      const r = baseR * 0.45 * g.rScale;
      const x = cx + g.x * half - r * 0.4, y = cy + g.y * half - r * 0.4;
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  if (flying.length) {
    const poses = flying.map(g => ({ p: bed.pose(g), r: baseR * g.rScale, tone: g.tone }));
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    for (const { p, r } of poses) {
      const x = cx + p.x * half + p.z * pxPerM * 0.25, y = cy + p.y * half + p.z * pxPerM * 0.35;
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = isPowder ? '#fcf5d4' : '#f4e8c6';
    ctx.beginPath();
    for (const { p, r } of poses) {
      const liftR = r * (1.08 + Math.min(0.4, p.z * 200));
      const x = cx + p.x * half, y = cy + p.y * half - p.z * pxPerM;
      ctx.moveTo(x + liftR, y); ctx.arc(x, y, liftR, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

function drawSlime(cx, cy, half) {
  const puddleAlpha = S.overlayMode !== 'off' ? 0.5 : 0.86;
  ctx.save();
  if (S.shape === 'hexagon') {
    plateOutline(ctx, cx, cy, half * 0.93);
  } else {
    ctx.beginPath();
    if (S.shape === 'circle') ctx.arc(cx, cy, half * 0.94, 0, Math.PI * 2);
    else ctx.roundRect(cx - half * 0.92, cy - half * 0.92, half * 1.84, half * 1.84, half * 0.14);
  }
  const poolGrad = ctx.createRadialGradient(cx - half * 0.25, cy - half * 0.3, half * 0.08, cx, cy, half);
  poolGrad.addColorStop(0, 'rgba(248, 244, 234, ' + puddleAlpha + ')');
  poolGrad.addColorStop(0.75, 'rgba(232, 224, 206, ' + puddleAlpha + ')');
  poolGrad.addColorStop(1, 'rgba(206, 196, 174, ' + puddleAlpha + ')');
  ctx.fillStyle = poolGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(182, 170, 145, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.clip();

  pileBuf.fill(0);
  const pm = PILE_N - 1;
  for (const p of slime) {
    const fx = (p.x + 1) * 0.5 * pm, fy = (p.y + 1) * 0.5 * pm;
    const i0 = Math.max(0, Math.min(PILE_N - 2, Math.floor(fx))), j0 = Math.max(0, Math.min(PILE_N - 2, Math.floor(fy)));
    const tx = fx - i0, ty = fy - j0, idx = j0 * PILE_N + i0;
    const w = (0.45 + p.spike * 2.4) * p.rad;
    pileBuf[idx] += w * (1 - tx) * (1 - ty);
    pileBuf[idx + 1] += w * tx * (1 - ty);
    pileBuf[idx + PILE_N] += w * (1 - tx) * ty;
    pileBuf[idx + PILE_N + 1] += w * tx * ty;
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < PILE_N; y++) {
      const row = y * PILE_N;
      for (let x = 0; x < PILE_N; x++) {
        const xm = x > 0 ? x - 1 : 0, xp = x < pm ? x + 1 : pm;
        pileTmp[row + x] = 0.25 * pileBuf[row + xm] + 0.5 * pileBuf[row + x] + 0.25 * pileBuf[row + xp];
      }
    }
    for (let y = 0; y < PILE_N; y++) {
      const ym = (y > 0 ? y - 1 : 0) * PILE_N, yc = y * PILE_N, yp = (y < pm ? y + 1 : pm) * PILE_N;
      for (let x = 0; x < PILE_N; x++) {
        pileBuf[yc + x] = 0.25 * pileTmp[ym + x] + 0.5 * pileTmp[yc + x] + 0.25 * pileTmp[yp + x];
      }
    }
  }
  const d = pileImg.data;
  for (let y = 0; y < PILE_N; y++) {
    const ym = (y > 0 ? y - 1 : 0) * PILE_N, yc = y * PILE_N, yp = (y < pm ? y + 1 : pm) * PILE_N;
    for (let x = 0; x < PILE_N; x++) {
      const idx = yc + x, o = idx * 4, h = pileBuf[idx];
      if (h <= 0.04) { d[o + 3] = 0; continue; }
      const xm = x > 0 ? x - 1 : 0, xp = x < pm ? x + 1 : pm;
      const sx = pileBuf[yc + xm] - pileBuf[yc + xp], sy = pileBuf[ym + x] - pileBuf[yp + x];
      const slope = sx + sy;
      const spec = Math.max(0, slope) > 0.15 ? Math.min(30, (slope - 0.15) * 85) : 0;
      const lit = 1 + Math.max(-0.22, Math.min(0.16, slope * 0.45));
      d[o] = Math.min(255, 240 * lit + spec);
      d[o + 1] = Math.min(255, 234 * lit + spec);
      d[o + 2] = Math.min(255, 218 * lit + spec);
      d[o + 3] = Math.min(235, h * 260);
    }
  }
  pileCtx.putImageData(pileImg, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(pileCanvas, cx - half, cy - half, half * 2, half * 2);

  ctx.fillStyle = 'rgba(255, 253, 246, 0.55)';
  ctx.beginPath();
  for (const p of slime) {
    if (p.spike < 0.35) continue;
    const tx = cx + p.x * half - p.spike * 2.5, ty = cy + p.y * half - p.spike * 6;
    const r = (1.6 + p.spike * 2.8) * p.rad;
    ctx.moveTo(tx + r, ty); ctx.arc(tx, ty, r, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

function drawBow(cx, cy, half) {
  const x = cx + S.bow.x * half, y = cy + S.bow.y * half;
  const [nx, ny] = bowEdgeNormal();
  const tx = -ny, ty = nx, L = 34;
  const stroke = S.muted ? 0 : Math.sin(phase) * 7;
  const bx = x + tx * stroke, by = y + ty * stroke;

  const hx0 = bx - tx * L + nx * 3.5, hy0 = by - ty * L + ny * 3.5;
  const hx1 = bx + tx * L + nx * 3.5, hy1 = by + ty * L + ny * 3.5;
  ctx.strokeStyle = '#f4efe2'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx0, hy0); ctx.lineTo(hx1, hy1); ctx.stroke();

  const sx0 = bx - tx * L + nx * 10, sy0 = by - ty * L + ny * 10;
  const sx1 = bx + tx * L + nx * 10, sy1 = by + ty * L + ny * 10;
  const mx = bx + nx * 13.5, my = by + ny * 13.5;
  ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.quadraticCurveTo(mx, my, sx1, sy1); ctx.stroke();
  ctx.strokeStyle = '#a14a24'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.quadraticCurveTo(mx, my, sx1, sy1); ctx.stroke();

  ctx.fillStyle = '#1c1917';
  ctx.beginPath(); ctx.arc(sx0, sy0, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath(); ctx.arc((sx0 + hx0) * 0.5, (sy0 + hy0) * 0.5, 2, 0, Math.PI * 2); ctx.fill();

  const pct = bowCouplingPct(nearestMode());
  const haloCol = pct >= 50 ? '#10b981' : pct >= 10 ? '#f59e0b' : '#f43f5e';
  ctx.strokeStyle = haloCol;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2); ctx.stroke();

  ctx.fillStyle = 'rgba(255, 244, 214, 0.92)';
  ctx.beginPath(); ctx.arc(x, y, 2.8, 0, Math.PI * 2); ctx.fill();

  const tag = pct < 10 ? 'NODE' : pct + '%';
  ctx.font = '700 9.5px ui-monospace, monospace';
  const tw = ctx.measureText(tag).width + 8;
  const lx = x - nx * 18, ly = y - ny * 18;
  ctx.fillStyle = 'rgba(11, 14, 20, 0.86)';
  ctx.beginPath(); ctx.roundRect(lx - tw * 0.5, ly - 7, tw, 14, 4); ctx.fill();
  ctx.strokeStyle = haloCol; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(tag, lx, ly);
  ctx.lineCap = 'butt';
}

function drawScaleBar(W, H, pxPerM) {
  const len = S.size >= 0.3 ? 0.1 : 0.05, px = len * pxPerM;
  const x = 14, y = H - 14;
  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + px, y); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4); ctx.moveTo(x + px, y - 4); ctx.lineTo(x + px, y + 4); ctx.stroke();
  ctx.fillStyle = '#e2e8f0'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
  ctx.fillText(len * 100 + ' cm', x, y - 6);
  ctx.textAlign = 'right';
  ctx.fillText(MATERIALS[S.material].label + ' · ' + (S.thickness * 1000).toFixed(2) + ' mm · ' + (S.size * 100) + ' cm' + (S.air ? '' : ' · vacuum'), W - 12, y + 4);
}

/* ── 3D view (Three.js loaded lazily) ─────────────────────────── */

let three = null;

async function init3D() {
  if (three) { three.resize(); return; }
  const canvas = $('cy-canvas3d');
  const fallback2D = () => {
    $('cy-webgl-fallback').hidden = false;
    S.view = '2d';
    pressGroup(['cy-view-2d-btn', 'cy-view-3d-btn'], 'cy-view-2d-btn');
    canvas2d.hidden = false;
    canvas.hidden = true;
    $('cy-3d-scale').hidden = true;
    const rst = $('cy-cam-reset');
    if (rst) rst.hidden = true;
  };
  let mod;
  try { mod = await import('../../vendor/three-bundle.min.js'); } catch { fallback2D(); return; }
  const { THREE, OrbitControls } = mod;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); } catch { fallback2D(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e14);
  scene.fog = new THREE.FogExp2(0x0b0e14, 0.085);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 100);
  const CAM_DEFAULT = [1.52, 1.38, 1.56];
  camera.position.set(...CAM_DEFAULT);

  // Procedural studio softbox IBL for metallic & glass reflections
  const envScene = new THREE.Scene();
  const envDomeMat = new THREE.MeshBasicMaterial({ color: 0x0c121e, side: THREE.BackSide });
  const envDomeGeo = new THREE.SphereGeometry(12, 16, 12);
  envScene.add(new THREE.Mesh(envDomeGeo, envDomeMat));
  const envDisposables = [envDomeGeo, envDomeMat];
  const addSoftbox = (color, w, h, posVec) => {
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const box = new THREE.Mesh(g, m);
    box.position.set(...posVec);
    box.lookAt(0, 0, 0);
    envScene.add(box);
    envDisposables.push(g, m);
  };
  addSoftbox(0xf8fafc, 6, 3.2, [-2.4, 5.2, 1.8]);
  addSoftbox(0xf1f5f9, 6, 3.2, [2.6, 5.0, -2.0]);
  addSoftbox(0xffecd6, 4.5, 1.6, [5, 2.2, 3]);
  addSoftbox(0x38bdf8, 4.5, 1.6, [-5, 1.8, -3]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();
  for (const d of envDisposables) d.dispose();

  scene.add(new THREE.AmbientLight(0xffffff, 0.34));
  const sun = new THREE.DirectionalLight(0xfff8f0, 1.35); sun.position.set(2.2, 3.4, 1.8); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x7dd3fc, 0.45); rim.position.set(-2.2, 1.6, -1.8); scene.add(rim);
  const bounce = new THREE.DirectionalLight(0x334155, 0.25); bounce.position.set(0, -2.5, 0); scene.add(bounce);

  // Grounded optical-breadboard lab bench + soft contact shadow
  const benchC = document.createElement('canvas');
  benchC.width = benchC.height = 512;
  const bctx = benchC.getContext('2d');
  const bGrad = bctx.createRadialGradient(256, 256, 30, 256, 256, 260);
  bGrad.addColorStop(0, '#182030');
  bGrad.addColorStop(0.65, '#111622');
  bGrad.addColorStop(1, '#090c12');
  bctx.fillStyle = bGrad;
  bctx.fillRect(0, 0, 512, 512);
  bctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
  bctx.lineWidth = 1;
  for (let p = 16; p < 512; p += 32) {
    bctx.beginPath(); bctx.moveTo(p, 0); bctx.lineTo(p, 512); bctx.moveTo(0, p); bctx.lineTo(512, p); bctx.stroke();
  }
  bctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  for (let y = 16; y < 512; y += 32) {
    for (let x = 16; x < 512; x += 32) {
      bctx.beginPath(); bctx.arc(x, y, 2.2, 0, Math.PI * 2); bctx.fill();
    }
  }
  const benchTex = new THREE.CanvasTexture(benchC);
  benchTex.colorSpace = THREE.SRGBColorSpace;
  const benchMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(2.65, 2.8, 0.05, 64),
    new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.72, metalness: 0.35, envMapIntensity: 0.65 })
  );
  benchMesh.position.y = -0.446;
  scene.add(benchMesh);

  const cShadC = document.createElement('canvas');
  cShadC.width = cShadC.height = 128;
  const csctx = cShadC.getContext('2d');
  const csGrad = csctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  csGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  csGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0.32)');
  csGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csctx.fillStyle = csGrad;
  csctx.fillRect(0, 0, 128, 128);
  const cShadTex = new THREE.CanvasTexture(cShadC);
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.32, 48),
    new THREE.MeshBasicMaterial({ map: cShadTex, transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -0.419;
  scene.add(contactShadow);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minDistance = 0.95; controls.maxDistance = 4.5; controls.maxPolarAngle = Math.PI * 0.49;
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.48;

  const resetCamera = () => {
    camera.position.set(...CAM_DEFAULT);
    controls.target.set(0, 0, 0);
    controls.update();
  };

  // Brushed-metal procedural roughness / bump texture
  const brushC = document.createElement('canvas');
  brushC.width = brushC.height = 512;
  const brCtx = brushC.getContext('2d');
  brCtx.fillStyle = '#b4b4b4';
  brCtx.fillRect(0, 0, 512, 512);
  let brSeed = 1337;
  const brRnd = () => { brSeed = (brSeed * 16807) % 2147483647; return (brSeed - 1) / 2147483646; };
  brCtx.lineWidth = 1;
  for (let i = 0; i < 900; i++) {
    const y = brRnd() * 512, x0 = brRnd() * 380, len = 80 + brRnd() * 240;
    const v = Math.round(150 + brRnd() * 65);
    brCtx.strokeStyle = `rgba(${v},${v},${v},0.35)`;
    brCtx.beginPath(); brCtx.moveTo(x0, y); brCtx.lineTo(x0 + len, y + (brRnd() - 0.5) * 1.2); brCtx.stroke();
  }
  const brushedTex = new THREE.CanvasTexture(brushC);
  brushedTex.wrapS = brushedTex.wrapT = THREE.RepeatWrapping;

  // Top plate mesh
  const R = 96;
  const geom = new THREE.BufferGeometry();
  const pos = new Float32Array((R + 1) * (R + 1) * 3);
  const col = new Float32Array((R + 1) * (R + 1) * 3);
  const uv = new Float32Array((R + 1) * (R + 1) * 2);
  const idx = [];
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const a = j * (R + 1) + i, b = a + 1, c = a + R + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geom.setIndex(idx);
  const plateMat = new THREE.MeshPhysicalMaterial({
    side: THREE.DoubleSide, color: 0xffffff, metalness: 0.78, roughness: 0.34,
    roughnessMap: brushedTex, bumpMap: brushedTex, bumpScale: 0.0025,
    clearcoat: 0.08, clearcoatRoughness: 0.35, envMapIntensity: 1.15, vertexColors: true
  });
  const baseCol = new THREE.Color(), quietCol = new THREE.Color(0x22d3ee), negCol = new THREE.Color(0xf43f5e);
  const mesh = new THREE.Mesh(geom, plateMat);
  scene.add(mesh);

  // Dedicated translucent water film mesh driven by live caustic/Faraday texture
  if (!waterImg) {
    waterCanvas.width = waterCanvas.height = W_RES;
    waterImg = waterCtx.createImageData(W_RES, W_RES);
  }
  const waterTex = new THREE.CanvasTexture(waterCanvas);
  waterTex.flipY = false;
  waterTex.colorSpace = THREE.SRGBColorSpace;
  const waterGeom = new THREE.BufferGeometry();
  const waterPos = new Float32Array((R + 1) * (R + 1) * 3);
  waterGeom.setAttribute('position', new THREE.BufferAttribute(waterPos, 3));
  waterGeom.setAttribute('uv', geom.getAttribute('uv'));
  waterGeom.setIndex(idx);
  const waterFilmMat = new THREE.MeshPhysicalMaterial({
    map: waterTex, transparent: true, opacity: 0.88, roughness: 0.05, metalness: 0.06,
    clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false
  });
  const waterMesh = new THREE.Mesh(waterGeom, waterFilmMat);
  waterMesh.visible = false;
  scene.add(waterMesh);

  // Glossy creamy base puddle for Oobleck medium
  const puddleGeom = new THREE.BufferGeometry();
  const puddlePos = new Float32Array((R + 1) * (R + 1) * 3);
  puddleGeom.setAttribute('position', new THREE.BufferAttribute(puddlePos, 3));
  puddleGeom.setIndex(idx);
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0xf3ecdc, roughness: 0.14, metalness: 0.02,
    clearcoat: 0.92, clearcoatRoughness: 0.10, transparent: true, opacity: 0.92,
    envMapIntensity: 1.0, side: THREE.DoubleSide
  });
  const puddleMesh = new THREE.Mesh(puddleGeom, puddleMat);
  puddleMesh.visible = false;
  scene.add(puddleMesh);

  // Physical plate thickness edge skirt (252 segments divides cleanly by 4 and 6)
  const P_EDGE = 252;
  const edgeXZ = new Float32Array((P_EDGE + 1) * 2);
  const edgePos = new Float32Array((P_EDGE + 1) * 2 * 3);
  const edgeIdx = [];
  for (let i = 0; i < P_EDGE; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    edgeIdx.push(a, b, c, c, b, d);
  }
  const edgeGeom = new THREE.BufferGeometry();
  edgeGeom.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
  edgeGeom.setIndex(edgeIdx);
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.28, envMapIntensity: 1.15, side: THREE.DoubleSide });
  const edgeMesh = new THREE.Mesh(edgeGeom, edgeMat);
  scene.add(edgeMesh);

  // Bow raycasting & edge-drag in 3D
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let draggingBow3D = false, downPos = null;
  const pickPlatePoint = e => {
    const r = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(mesh);
    return hits.length ? hits[0].point : null;
  };
  renderer.domElement.addEventListener('pointerdown', e => {
    controls.autoRotate = false;
    downPos = { x: e.clientX, y: e.clientY };
    if (S.drive === 'bow') {
      const pt = pickPlatePoint(e);
      if (pt && Math.hypot(pt.x, pt.z) > 0.72) {
        draggingBow3D = true;
        controls.enabled = false;
        S.bow = { x: pt.x, y: pt.z };
        snapBow(); updateStatus();
      }
    }
  });
  renderer.domElement.addEventListener('pointermove', e => {
    if (!draggingBow3D) return;
    const pt = pickPlatePoint(e);
    if (pt) {
      S.bow = { x: pt.x, y: pt.z };
      snapBow(); updateStatus();
    }
  });
  renderer.domElement.addEventListener('pointerup', e => {
    if (draggingBow3D) {
      draggingBow3D = false;
      controls.enabled = true;
      renderModeList();
      downPos = null;
      return;
    }
    if (S.drive !== 'bow' || !downPos) return;
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (moved > 6) return;
    const pt = pickPlatePoint(e);
    if (pt) {
      S.bow = { x: pt.x, y: pt.z };
      snapBow(); renderModeList(); updateStatus();
    }
  });
  renderer.domElement.addEventListener('dblclick', resetCamera);

  // Bolt & washer
  const boltGroup = new THREE.Group();
  const metalDark = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.15 });
  const metalBright = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25, envMapIntensity: 1.15 });
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.6 });
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.018, 32), metalBright);
  washer.position.y = 0.009;
  const hexHead = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.045, 6), metalDark);
  hexHead.position.y = 0.038;
  const hexSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.012, 6), socketMat);
  hexSocket.position.y = 0.056;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 20), metalDark);
  shaft.position.y = -0.06;
  boltGroup.add(washer, hexHead, hexSocket, shaft);
  scene.add(boltGroup);

  // Machined wave-driver voice-coil actuator pedestal (visible when driver mode active)
  const driverGroup = new THREE.Group();
  const driverFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.035, 32),
    metalBright
  );
  driverFlange.position.y = -0.145;
  const driverBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.22, 32),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.35 })
  );
  driverBody.position.y = -0.27;
  const driverCoil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.164, 0.164, 0.04, 32),
    new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25, envMapIntensity: 1.15 })
  );
  driverCoil.position.y = -0.21;
  const driverBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 0.04, 32),
    socketMat
  );
  driverBase.position.y = -0.40;
  driverGroup.add(driverFlange, driverBody, driverCoil, driverBase);
  scene.add(driverGroup);

  // Bench clamp post (visible when bow mode active)
  const clampPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 0.36, 20),
    metalDark
  );
  clampPost.position.y = -0.24;
  scene.add(clampPost);

  // 3D violin bow (local +X = outward radial normal, +Z = plate-edge tangent)
  const bowMesh = new THREE.Group();
  const bowInner = new THREE.Group();
  bowInner.rotation.set(0.18, 0, -0.32);
  const bowHair = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.014, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.75, metalness: 0.02 })
  );
  bowHair.position.set(0.024, 0, 0);
  const bowStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.007, 0.011, 0.76, 10),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.35, metalness: 0.08 })
  );
  bowStick.rotation.x = Math.PI / 2;
  bowStick.position.set(0.085, 0.022, 0);
  const bowTip = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.014, 0.018),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.35, metalness: 0.08 })
  );
  bowTip.position.set(0.055, 0.011, 0.365);
  const bowFrog = new THREE.Mesh(
    new THREE.BoxGeometry(0.062, 0.024, 0.075),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.55, metalness: 0.05 })
  );
  bowFrog.position.set(0.055, 0.008, -0.34);
  const bowFerrule = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.018), metalBright);
  bowFerrule.position.set(0.032, 0.003, -0.305);
  bowInner.add(bowHair, bowStick, bowTip, bowFrog, bowFerrule);
  bowMesh.add(bowInner);
  scene.add(bowMesh);

  // Emissive bow contact coupling halo (emerald = antinode, amber = partial, rose = node)
  const bowHaloMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.9 });
  const bowHalo = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.009, 8, 24), bowHaloMat);
  bowHalo.rotation.x = Math.PI / 2;
  scene.add(bowHalo);

  // 3D Airflow streaming vector arrows (nodes -> antinodes)
  const arrowProfile = [
    new THREE.Vector2(0.000, -0.50),
    new THREE.Vector2(0.045, -0.50),
    new THREE.Vector2(0.045, 0.16),
    new THREE.Vector2(0.115, 0.16),
    new THREE.Vector2(0.000, 0.56)
  ];
  const flowGeo = new THREE.LatheGeometry(arrowProfile, 8);
  flowGeo.rotateZ(-Math.PI / 2);
  const flowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 });
  const flowInst = new THREE.InstancedMesh(flowGeo, flowMat, FLOW_GRID_N * FLOW_GRID_N);
  flowInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flowInst.visible = false;
  scene.add(flowInst);

  // 3D 1D Wave Slice indicator line across the plate
  const SLICE_PTS = 129;
  const sliceLinePos = new Float32Array(SLICE_PTS * 3);
  const sliceLineGeom = new THREE.BufferGeometry();
  sliceLineGeom.setAttribute('position', new THREE.BufferAttribute(sliceLinePos, 3));
  const sliceLine = new THREE.Line(sliceLineGeom, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
  sliceLine.visible = false;
  scene.add(sliceLine);

  // Soft spherical grain sprite texture + per-grain vertex colors
  const spriteC = document.createElement('canvas');
  spriteC.width = spriteC.height = 64;
  const sctx = spriteC.getContext('2d');
  const sGrad = sctx.createRadialGradient(22, 20, 4, 32, 32, 30);
  sGrad.addColorStop(0, 'rgba(255,255,255,1)');
  sGrad.addColorStop(0.55, 'rgba(240,235,220,0.96)');
  sGrad.addColorStop(0.85, 'rgba(200,190,170,0.65)');
  sGrad.addColorStop(1, 'rgba(180,170,150,0)');
  sctx.fillStyle = sGrad;
  sctx.fillRect(0, 0, 64, 64);
  const grainTex = new THREE.CanvasTexture(spriteC);

  const ptsGeom = new THREE.BufferGeometry();
  const MAX_PTS = Math.max(COUNT.sand, COUNT.powder);
  ptsGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_PTS * 3), 3));
  ptsGeom.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAX_PTS * 3), 3));
  const ptsMat = new THREE.PointsMaterial({ size: 0.019, map: grainTex, alphaTest: 0.12, transparent: true, vertexColors: true, sizeAttenuation: true });
  const points = new THREE.Points(ptsGeom, ptsMat);
  scene.add(points);

  // Soft plate drop shadows for airborne grains
  const shC = document.createElement('canvas');
  shC.width = shC.height = 64;
  const shCtx = shC.getContext('2d');
  const shGrad = shCtx.createRadialGradient(32, 32, 3, 32, 32, 30);
  shGrad.addColorStop(0, 'rgba(8, 12, 18, 0.52)');
  shGrad.addColorStop(0.55, 'rgba(8, 12, 18, 0.24)');
  shGrad.addColorStop(1, 'rgba(8, 12, 18, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(shC);
  const shadowPtsGeom = new THREE.BufferGeometry();
  shadowPtsGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_PTS * 3), 3));
  const shadowPtsMat = new THREE.PointsMaterial({ size: 0.026, map: shadowTex, transparent: true, depthWrite: false, sizeAttenuation: true });
  const shadowPoints = new THREE.Points(shadowPtsGeom, shadowPtsMat);
  scene.add(shadowPoints);

  // True 3D Oobleck non-Newtonian finger InstancedMesh (smooth Lathe profile)
  const slimeProfile = [
    new THREE.Vector2(0.029, 0.00),
    new THREE.Vector2(0.022, 0.06),
    new THREE.Vector2(0.015, 0.18),
    new THREE.Vector2(0.012, 0.36),
    new THREE.Vector2(0.011, 0.55),
    new THREE.Vector2(0.013, 0.72),
    new THREE.Vector2(0.014, 0.86),
    new THREE.Vector2(0.012, 0.92),
    new THREE.Vector2(0.008, 0.96),
    new THREE.Vector2(0.000, 1.00)
  ];
  const slimeGeo = new THREE.LatheGeometry(slimeProfile, 14);
  const slimeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7f2e6, roughness: 0.16, metalness: 0.02,
    clearcoat: 0.88, clearcoatRoughness: 0.12, envMapIntensity: 1.05
  });
  const slimeInst = new THREE.InstancedMesh(slimeGeo, slimeMat, COUNT.slime);
  slimeInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(slimeInst);
  const dummy = new THREE.Object3D();

  const xz = new Float32Array((R + 1) * (R + 1) * 2);

  function rebuild() {
    for (let j = 0, k = 0; j <= R; j++) for (let i = 0; i <= R; i++, k++) {
      const u = i / R * 2 - 1, v = j / R * 2 - 1;
      const dx = u * Math.sqrt(Math.max(0, 1 - v * v / 2));
      const dy = v * Math.sqrt(Math.max(0, 1 - u * u / 2));
      let x, y;
      if (S.shape === 'circle') {
        x = dx; y = dy;
      } else if (S.shape === 'hexagon') {
        const sc = hexRho(Math.atan2(dy, dx));
        x = dx * sc; y = dy * sc;
      } else {
        x = u; y = v;
      }
      xz[k * 2] = x; xz[k * 2 + 1] = y;
      pos[k * 3] = x; pos[k * 3 + 2] = y;
      uv[k * 2] = (x + 1) * 0.5; uv[k * 2 + 1] = (y + 1) * 0.5;
      waterPos[k * 3] = x; waterPos[k * 3 + 2] = y;
      puddlePos[k * 3] = x * 0.935; puddlePos[k * 3 + 2] = y * 0.935;
    }
    geom.attributes.uv.needsUpdate = true;

    // Trace exact boundary perimeter for thickness skirt
    for (let i = 0; i <= P_EDGE; i++) {
      const t = i / P_EDGE;
      let px, py;
      if (S.shape === 'circle') {
        const a = t * Math.PI * 2;
        px = Math.cos(a); py = Math.sin(a);
      } else if (S.shape === 'hexagon') {
        const seg = Math.min(5, Math.floor(t * 6));
        const local = t * 6 - seg;
        const a0 = Math.PI / 6 + (seg * Math.PI) / 3;
        const a1 = Math.PI / 6 + ((seg + 1) * Math.PI) / 3;
        px = Math.cos(a0) * (1 - local) + Math.cos(a1) * local;
        py = Math.sin(a0) * (1 - local) + Math.sin(a1) * local;
      } else {
        const p4 = t * 4;
        if (p4 < 1) { px = -1 + 2 * p4; py = -1; }
        else if (p4 < 2) { px = 1; py = -1 + 2 * (p4 - 1); }
        else if (p4 < 3) { px = 1 - 2 * (p4 - 2); py = 1; }
        else { px = -1; py = 1 - 2 * (p4 - 3); }
      }
      edgeXZ[i * 2] = px; edgeXZ[i * 2 + 1] = py;
      edgePos[i * 6] = px; edgePos[i * 6 + 2] = py;
      edgePos[i * 6 + 3] = px; edgePos[i * 6 + 5] = py;
    }

    const mat = MATERIALS[S.material];
    baseCol.set(mat.color);
    edgeMat.color.set(mat.color).multiplyScalar(0.75);
    plateMat.color.setHex(0xffffff);
    const clear = S.material === 'glass' || S.material === 'acrylic';
    plateMat.transparent = clear; plateMat.opacity = clear ? 0.62 : 1;
    plateMat.metalness = clear ? 0.04 : 0.78;
    plateMat.roughness = clear ? 0.06 : 0.34;
    plateMat.roughnessMap = clear ? null : brushedTex;
    plateMat.bumpMap = clear ? null : brushedTex;
    plateMat.bumpScale = clear ? 0 : 0.0025;
    plateMat.clearcoat = clear ? 1.0 : 0.08;
    plateMat.clearcoatRoughness = clear ? 0.05 : 0.35;
    plateMat.reflectivity = clear ? 0.9 : 0.5;
    plateMat.envMapIntensity = clear ? 1.45 : 1.15;
    plateMat.needsUpdate = true;
    edgeMat.transparent = clear; edgeMat.opacity = clear ? 0.85 : 1;
    boltGroup.scale.set(plate.bolt, 1, plate.bolt);
    resize();
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function frame() {
    let ex = 0;
    if (peakA > 0) {
      if (S.muted) {
        ex = frozenEx > 0 ? Math.min(frozenEx, 0.1 / peakA) : (0.1 / peakA);
      } else {
        ex = 0.1 / peakA;
        frozenEx = ex;
      }
    }
    const cp = Math.cos(phase), sp = Math.sin(phase), cpHalf = Math.cos(phase * 0.5), N = plate.N;
    const omega = 2 * Math.PI * S.f;
    const isWater = S.medium === 'water';
    const isSlime = S.medium === 'slime';
    const kFar = isWater ? getFaradayK(omega) : 0;
    const kNyq3d = Math.PI / ((2 * plate.s) / R);
    const vis3d = kFar <= 0.7 * kNyq3d ? 1 : Math.max(0, 1 - (kFar - 0.7 * kNyq3d) / (0.3 * kNyq3d));
    const threshold = 1.8 + 0.002 * S.f;
    const activeFaraday = isWater && !S.muted && vis3d > 0 && kFar > 0;
    const ov = S.overlayMode;

    const samplePlate = (x, y) => {
      const fx = Math.max(0, Math.min(N - 1.0001, (x + 1) / 2 * (N - 1)));
      const fy = Math.max(0, Math.min(N - 1.0001, (y + 1) / 2 * (N - 1)));
      const i0 = Math.floor(fx), j0 = Math.floor(fy);
      const tx = fx - i0, ty = fy - j0, k = j0 * N + i0;
      const reVal = (field.re[k] * (1 - tx) + field.re[k + 1] * tx) * (1 - ty) + (field.re[k + N] * (1 - tx) + field.re[k + N + 1] * tx) * ty;
      const imVal = (field.im[k] * (1 - tx) + field.im[k + 1] * tx) * (1 - ty) + (field.im[k + N] * (1 - tx) + field.im[k + N + 1] * tx) * ty;
      const wInst = reVal * cp - imVal * sp;
      return { h: wInst * ex, amp: Math.hypot(reVal, imVal), wInst };
    };
    const heightAt = (x, y) => samplePlate(x, y).h;

    const invP = peakA > 0 ? 1 / peakA : 0;
    const showNodal3d = (ov === 'quiet' || ov === 'phase') && peakA > 0 && peakGamma > 0.5;
    const wc1 = 0.95106, ws1 = 0.30902, wdCos = 0.70711, isCircle = S.shape === 'circle';
    for (let k = 0; k < xz.length / 2; k++) {
      const x = xz[k * 2], y = xz[k * 2 + 1];
      const sHA = samplePlate(x, y);
      pos[k * 3 + 1] = sHA.h;
      let r = baseCol.r, g = baseCol.g, b = baseCol.b;
      if (ov === 'quiet' && omega * omega * sHA.amp < G) {
        r = r * 0.45 + quietCol.r * 0.55; g = g * 0.45 + quietCol.g * 0.55; b = b * 0.45 + quietCol.b * 0.55;
      } else if (ov === 'phase' && peakA > 0) {
        const wNorm = sHA.wInst * invP;
        const m = Math.min(1, Math.abs(wNorm) * 1.25);
        const tgt = wNorm >= 0 ? quietCol : negCol;
        const mix = 0.78 * m;
        r = r * (1 - mix) + tgt.r * mix; g = g * (1 - mix) + tgt.g * mix; b = b * (1 - mix) + tgt.b * mix;
      }
      if (showNodal3d) {
        const relA = sHA.amp * invP;
        if (relA < 0.032) {
          const nMix = 0.85 * (1 - relA / 0.032);
          r = r * (1 - nMix) + 1.0 * nMix;
          g = g * (1 - nMix) + 0.98 * nMix;
          b = b * (1 - nMix) + 0.88 * nMix;
        }
      }
      col[k * 3] = r; col[k * 3 + 1] = g; col[k * 3 + 2] = b;

      if (isWater) {
        let fh = 0;
        if (activeFaraday) {
          const gamma = omega * omega * sHA.amp / G;
          if (gamma > threshold) {
            const fAmp = 0.024 * vis3d * Math.min(1, Math.sqrt((gamma - threshold) / 6));
            const xm = x * plate.s, ym = y * plate.s;
            const xr = xm * wc1 - ym * ws1, yr = xm * ws1 + ym * wc1;
            const d1 = (xr + yr) * wdCos, d2 = (xr - yr) * wdCos;
            let pat = 0.25 * (Math.cos(kFar * xr) + Math.cos(kFar * yr) + Math.cos(kFar * d1) + Math.cos(kFar * d2));
            if (isCircle) pat = 0.60 * pat + 0.40 * Math.cos(kFar * Math.hypot(xm, ym));
            fh = fAmp * pat * cpHalf;
          }
        }
        waterPos[k * 3 + 1] = sHA.h + 0.006 + fh;
      } else if (isSlime) {
        puddlePos[k * 3 + 1] = heightAt(x * 0.935, y * 0.935) + 0.0045;
      }
    }
    geom.attributes.position.needsUpdate = true;
    geom.attributes.color.needsUpdate = true;
    geom.computeVertexNormals();

    waterMesh.visible = isWater;
    if (isWater) {
      drawWater();
      waterTex.needsUpdate = true;
      waterFilmMat.opacity = ov === 'off' ? 0.88 : 0.56;
      waterGeom.attributes.position.needsUpdate = true;
      waterGeom.computeVertexNormals();
    }
    puddleMesh.visible = isSlime;
    if (isSlime) {
      puddleMat.opacity = ov === 'off' ? 0.92 : 0.48;
      puddleGeom.attributes.position.needsUpdate = true;
      puddleGeom.computeVertexNormals();
    }

    // Update physical plate thickness skirt
    const visThick = 0.012 + (S.thickness / 0.004) * 0.044;
    for (let i = 0; i <= P_EDGE; i++) {
      const h = heightAt(edgeXZ[i * 2], edgeXZ[i * 2 + 1]);
      edgePos[i * 6 + 1] = h;
      edgePos[i * 6 + 4] = h - visThick;
    }
    edgeGeom.attributes.position.needsUpdate = true;
    edgeGeom.computeVertexNormals();

    const Z = S.drive === 'driver' && !S.muted ? driverStroke(S.f) * cp * ex : 0;
    boltGroup.position.set(0, Z, 0);
    driverGroup.visible = S.drive === 'driver';
    clampPost.visible = S.drive === 'bow';
    driverGroup.position.set(0, Z * 0.5, 0);

    bowMesh.visible = S.drive === 'bow';
    bowHalo.visible = bowMesh.visible;
    if (bowMesh.visible) {
      const [nx, ny] = bowEdgeNormal();
      const tx = -ny, tz = nx;
      const stroke = S.muted ? 0 : Math.sin(phase) * 0.14;
      const bowH = heightAt(S.bow.x * 0.98, S.bow.y * 0.98);
      bowMesh.position.set(S.bow.x + tx * stroke, bowH + 0.015, S.bow.y + tz * stroke);
      bowMesh.rotation.set(0, Math.atan2(-ny, nx), 0);
      const pct = bowCouplingPct(nearestMode());
      bowHaloMat.color.setHex(pct >= 50 ? 0x10b981 : pct >= 10 ? 0xf59e0b : 0xf43f5e);
      bowHalo.position.set(S.bow.x, bowH + 0.018, S.bow.y);
    }

    const showFlow3d = ov === 'flow' && S.air && peakA > 0;
    const flow = showFlow3d ? computeFlowArrows() : null;
    flowInst.visible = !!flow;
    if (flow) {
      const { raw, uMax, drift } = flow;
      let fc = 0;
      for (const pt of raw) {
        const frac = Math.sqrt(pt.mag / uMax);
        if (frac < 0.08) continue;
        const dx = pt.ux / pt.mag, dy = pt.uy / pt.mag;
        const len = 0.055 + 0.105 * frac;
        const ax = pt.x + dx * drift * len * 0.35;
        const ay = pt.y + dy * drift * len * 0.35;
        dummy.position.set(ax, heightAt(ax, ay) + 0.022, ay);
        dummy.rotation.set(0, Math.atan2(-dy, dx), 0);
        dummy.scale.set(len, 0.09 + 0.05 * frac, 0.09 + 0.05 * frac);
        dummy.updateMatrix();
        flowInst.setMatrixAt(fc++, dummy.matrix);
      }
      flowInst.count = fc;
      flowInst.instanceMatrix.needsUpdate = true;
    }

    sliceLine.visible = S.sliceOpen;
    if (S.sliceOpen) {
      const span = plateXSpanAtY(S.sliceY);
      for (let i = 0; i < SLICE_PTS; i++) {
        const x = -span + (2 * span * i) / (SLICE_PTS - 1);
        sliceLinePos[i * 3] = x;
        sliceLinePos[i * 3 + 1] = heightAt(x, S.sliceY) + 0.014;
        sliceLinePos[i * 3 + 2] = S.sliceY;
      }
      sliceLineGeom.attributes.position.needsUpdate = true;
    }

    if (bed) {
      points.visible = true;
      shadowPoints.visible = true;
      slimeInst.visible = false;
      const isSand = S.medium === 'sand';
      ptsMat.size = isSand ? 0.019 : 0.015;
      shadowPtsMat.size = isSand ? 0.026 : 0.020;
      const p = ptsGeom.attributes.position.array;
      const pc = ptsGeom.attributes.color.array;
      const sPos = shadowPtsGeom.attributes.position.array;
      let n = 0, ns = 0;
      for (const g of bed.grains) {
        const q = bed.pose(g);
        const hPlate = heightAt(q.x, q.y);
        const liftZ = peakA > 0 ? 0.45 * Math.tanh(q.z * ex / 0.35) : q.z / plate.s;
        p[n * 3] = q.x; p[n * 3 + 1] = hPlate + 0.007 + liftZ; p[n * 3 + 2] = q.y;
        const tint = 0.85 + 0.15 * g.tone;
        const airBoost = Math.min(0.18, liftZ * 2.2);
        pc[n * 3]     = Math.min(1, (isSand ? 0.94 : 0.99) * tint + airBoost);
        pc[n * 3 + 1] = Math.min(1, (isSand ? 0.84 : 0.95) * tint + airBoost);
        pc[n * 3 + 2] = Math.min(1, (isSand ? 0.64 : 0.76) * tint + airBoost);
        if (g.airborne && liftZ > 0.002) {
          sPos[ns * 3] = q.x - liftZ * 0.14;
          sPos[ns * 3 + 1] = hPlate + 0.0032;
          sPos[ns * 3 + 2] = q.y - liftZ * 0.11;
          ns++;
        }
        n++;
      }
      ptsGeom.setDrawRange(0, n);
      ptsGeom.attributes.position.needsUpdate = true;
      ptsGeom.attributes.color.needsUpdate = true;
      shadowPtsGeom.setDrawRange(0, ns);
      shadowPtsGeom.attributes.position.needsUpdate = true;
    } else if (slime.length) {
      points.visible = false;
      shadowPoints.visible = false;
      slimeInst.visible = true;
      for (let i = 0; i < slime.length; i++) {
        const q = slime[i];
        if (q.spike <= 0.025) {
          dummy.position.set(q.x, heightAt(q.x, q.y) - 0.02, q.y);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        } else {
          const h = heightAt(q.x, q.y);
          const wobbleX = Math.sin(phase + q.ang) * q.spike * 0.20 + Math.cos(phase * 2 + q.ang * 1.7) * q.spike * 0.06;
          const wobbleZ = Math.cos(phase + q.ang * 1.3) * q.spike * 0.16;
          const height = 0.02 + q.spike * 0.27;
          const rad = q.rad * (0.9 + q.spike * 0.65);
          dummy.position.set(q.x, h + 0.003, q.y);
          dummy.rotation.set(wobbleX, q.ang, wobbleZ);
          dummy.scale.set(rad, height, rad);
        }
        dummy.updateMatrix();
        slimeInst.setMatrixAt(i, dummy.matrix);
      }
      slimeInst.count = slime.length;
      slimeInst.instanceMatrix.needsUpdate = true;
    } else {
      points.visible = false;
      shadowPoints.visible = false;
      slimeInst.visible = false;
    }

    controls.update();
    renderer.render(scene, camera);
    const label = $('cy-3d-scale');
    label.hidden = false;
    const settling = S.muted && peakA < drivenPeakRef * 0.005;
    label.textContent = peakA > 0 && !settling
      ? 'Heights ×' + Math.round(ex * plate.s).toLocaleString() + ' (real peak ' + fmtLen(peakA) + ') · slow-motion strobe'
      : 'Plate at rest';
  }

  three = {
    frame, resize, rebuild, resetCamera,
    renderNow: () => renderer.render(scene, camera)
  };
  rebuild();
  frame();
  window.addEventListener('resize', resize);
  document.addEventListener('creation-app-resize', resize);
}

/* ── Main loop ────────────────────────────────────────────────── */

function tick(realDt) {
  if (plate && !solving) {
    const dt = realDt * S.speed;
    if (S.sweeping) {
      let f = S.f * Math.pow(2, S.sweepDir * realDt / 6);
      if (f >= F_MAX) { f = F_MAX; S.sweepDir = -1; }
      if (f <= F_MIN) { f = F_MIN; S.sweepDir = 1; }
      setFrequency(f);
    }
    stepModes(dt);
    computeField();
    if (!S.muted && peakA > 0) drivenPeakRef = peakA;
    if (S.muted && ringStartAmp > 0) {
      ringElapsed += dt;
      if (ringMeasured1e === null && peakA <= ringStartAmp / Math.E) {
        ringMeasured1e = ringElapsed;
      }
    }
    if (bed) { airborne = bed.step(dt, { field, omega: 2 * Math.PI * S.f, air: S.air }); separateGrains(); }
    else if (slime.length) stepSlime(dt);
    phase = (phase + 2 * Math.PI * realDt / STROBE_PERIOD) % (2 * Math.PI);
    if (S.view === '2d') draw2D(); else if (three) three.frame();
    if (S.sliceOpen) drawSlice();
    syncVacHud();
    let frfUpdated = false;
    if (frfDirty) { computeFRF(); frfUpdated = true; }
    const frfCanvas = $('cy-frf');
    const frfKey = S.f.toFixed(2) + ':' + frfCanvas.clientWidth + ':' + frfCanvas.clientHeight + ':' + (document.documentElement.dataset.lighting || '') + ':' + (frfHover ? Math.round(frfHover.px) : -1);
    if (frfUpdated || frfKey !== lastFrfRenderKey) {
      lastFrfRenderKey = frfKey;
      drawFRF();
    }
    updateTone();
    updateReadouts();
    updateRingdownHUD();
  }
}

/* ── Demos & Experiment setups ────────────────────────────────── */

const DEMOS = {
  'square-mandala': {
    shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008, Q: 500,
    drive: 'driver', driverG: 0.5, medium: 'sand', air: true, speed: 1, overlayMode: 'off',
    modeTarget: 310, modeSym: 'A1'
  },
  'hex-crystal': {
    shape: 'hexagon', material: 'brass', size: 0.24, thickness: 0.0008, Q: 400,
    drive: 'driver', driverG: 0.55, medium: 'sand', air: true, speed: 1, overlayMode: 'off',
    modeTarget: 550, modeSym: 'A1'
  },
  'bowed-star': {
    shape: 'circle', material: 'brass', size: 0.24, thickness: 0.0008, Q: 400,
    drive: 'bow', bowForce: 0.45, bowDeg: 23, medium: 'sand', air: true, speed: 1, overlayMode: 'off',
    modeTarget: 165, modeSym: '3 nodal diameters'
  },
  'faraday-powder': {
    shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008, Q: 500,
    drive: 'driver', driverG: 0.5, medium: 'powder', air: true, speed: 1, overlayMode: 'off',
    modeTarget: 310, modeSym: 'A1'
  },
  'faraday-water': {
    shape: 'circle', material: 'aluminum', size: 0.24, thickness: 0.0008, Q: 450,
    drive: 'driver', driverG: 0.55, medium: 'water', air: true, speed: 1, overlayMode: 'off',
    modeTarget: 260, modeSym: 'axisymmetric'
  },
  'oobleck-fingers': {
    shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008, Q: 500,
    drive: 'driver', driverG: 0.9, medium: 'slime', air: true, speed: 1, overlayMode: 'off',
    modeTarget: 160, modeSym: 'A1'
  }
};

const EXP_SETUPS = {
  1: { shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008, Q: 500, drive: 'driver', driverG: 0.5, medium: 'sand', air: true, modeIndex: 0 },
  2: { shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008, Q: 500, drive: 'driver', driverG: 0.5, medium: 'sand', air: true, modeTarget: 310, modeSym: 'A1' },
  3: { shape: 'square', material: 'aluminum', size: 0.24, thickness: 0.0008, Q: 450, drive: 'driver', driverG: 0.5, medium: 'sand', air: true, modeTarget: 310, modeSym: 'A1' },
  4: { shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008, Q: 500, drive: 'driver', driverG: 0.85, medium: 'sand', air: true, overlayMode: 'quiet', modeTarget: 310, modeSym: 'A1' },
  5: { shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008, Q: 500, drive: 'bow', bowForce: 0.4, bowDeg: 23, medium: 'sand', air: true, modeTarget: 220 },
  6: { shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008, Q: 500, drive: 'driver', driverG: 0.5, medium: 'powder', air: true, modeTarget: 310, modeSym: 'A1' },
  7: { shape: 'square', material: 'steel', size: 0.24, thickness: 0.0008, Q: 500, drive: 'driver', driverG: 0.5, medium: 'sand', air: true, modeTarget: 310, modeSym: 'A1' },
  8: { shape: 'hexagon', material: 'brass', size: 0.24, thickness: 0.0008, Q: 400, drive: 'driver', driverG: 0.55, medium: 'sand', air: true, overlayMode: 'phase', modeTarget: 550, modeSym: 'A1' }
};

const DEMO_GUIDES = {
  'square-mandala': [
    {
      msg: 'Steady standing wave at ~310 Hz — sand settles along nodal lines where Γ < 1.',
      btn: 'Show Γ < 1 & Slice',
      run: () => { setOverlayMode('quiet'); setSliceOpen(true); }
    },
    {
      msg: 'Notice the white-gold node sitting inside the quiet band. Cut the drive to time Q/(πf).',
      btn: 'Stop drive & ring down',
      run: () => { setMuted(true); }
    }
  ],
  'hex-crystal': [
    {
      msg: '6-fold D₆ brass symmetry produces 6- and 12-pointed stars around the center bolt.',
      btn: 'Show ± Phase lobes',
      run: () => { setOverlayMode('phase'); }
    },
    {
      msg: 'Neighboring cyan (+) and rose (−) lobes swing 180° out of phase across nodal stars.',
      btn: 'Open 1D Wave Slice',
      run: () => { setSliceOpen(true); }
    }
  ],
  'bowed-star': [
    {
      msg: 'Bow pushes an antinode on the rim to excite a 3-diameter star a center driver can’t touch.',
      btn: 'Move bow onto a node',
      run: () => {
        const deg = findRimAngleForMode(nearestMode(), true);
        const rad = (deg * Math.PI) / 180;
        S.bow = { x: Math.cos(rad), y: Math.sin(rad) };
        snapBow(); renderModeList(); updateStatus();
      }
    },
    {
      msg: 'On a node, coupling drops near 0% and the star mode collapses.',
      btn: 'Return bow to antinode',
      run: () => {
        const deg = findRimAngleForMode(nearestMode(), false);
        const rad = (deg * Math.PI) / 180;
        S.bow = { x: Math.cos(rad), y: Math.sin(rad) };
        snapBow(); renderModeList(); updateStatus();
      }
    }
  ],
  'faraday-powder': [
    {
      msg: 'Fine powder rides steady air streaming toward the loudest antinodes (Faraday, 1831).',
      btn: 'Show Airflow',
      run: () => { setOverlayMode('flow'); }
    },
    {
      msg: 'Amber arrows sweep from nodes to antinodes. Pump out the air to invert the pattern!',
      btn: 'Flip to Vacuum & Re-sprinkle',
      run: () => { setAir(false); resetMedium(); }
    }
  ],
  'faraday-water': [
    {
      msg: 'Subharmonic f/2 Faraday ripples shimmer across the aluminium disk wherever Γ > 1.8.',
      btn: 'Open 1D Wave Slice',
      run: () => { setSliceOpen(true); }
    },
    {
      msg: 'Compare the standing wave’s peaks and nodes against the Γ = 1 band and phase lobes.',
      btn: 'Show ± Phase',
      run: () => { setOverlayMode('phase'); }
    }
  ],
  'oobleck-fingers': [
    {
      msg: 'Cornstarch suspension shear-thickens into 3D solid-like fingers over high-Γ antinodes.',
      btn: 'Show Γ < 1 rest zones',
      run: () => { setOverlayMode('quiet'); }
    },
    {
      msg: 'In quiet zones it stays fluid. Cut the drive to watch the jammed fingers relax.',
      btn: 'Stop drive (watch collapse)',
      run: () => { setMuted(true); }
    }
  ]
};

function showDemoGuide(demoId, step = 0) {
  const steps = DEMO_GUIDES[demoId];
  const banner = $('cy-demo-banner');
  if (!steps || !banner) return;
  activeDemoId = demoId;
  activeDemoStep = Math.min(step, steps.length - 1);
  const item = steps[activeDemoStep];
  $('cy-demo-msg').textContent = item.msg;
  const act = $('cy-demo-action');
  act.textContent = item.btn;
  banner.hidden = false;
}

function hideDemoGuide() {
  activeDemoId = null;
  const banner = $('cy-demo-banner');
  if (banner) banner.hidden = true;
}

function syncVacHud() {
  const vacHud = $('cy-vac-hud');
  if (vacHud) vacHud.hidden = !(S.overlayMode === 'flow' && !S.air);
}

function setOverlayMode(mode) {
  S.overlayMode = mode;
  pressGroup(['cy-ov-off', 'cy-ov-quiet', 'cy-ov-phase', 'cy-ov-flow'], 'cy-ov-' + mode);
  syncVacHud();
}

function setAir(on) {
  S.air = on;
  pressGroup(['cy-air-on', 'cy-air-off'], on ? 'cy-air-on' : 'cy-air-off');
  syncVacHud();
}

function setMuted(muted) {
  S.muted = muted;
  const b = $('cy-mute-btn');
  if (b) {
    b.classList.toggle('active', S.muted);
    b.setAttribute('aria-pressed', S.muted ? 'true' : 'false');
    b.textContent = S.muted ? '▶ Start drive' : '⏹ Stop drive (watch it ring down)';
  }
  if (S.muted && peakA > 0) {
    ringStartAmp = peakA;
    ringElapsed = 0;
    const dom = dominantActiveMode();
    ringTau = S.Q / (Math.PI * (dom ? dom.f : S.f));
    ringMeasured1e = null;
  } else {
    ringStartAmp = 0;
  }
  updateRingdownHUD();
}

function setSliceOpen(on) {
  S.sliceOpen = !!on;
  const btn = $('cy-slice-btn');
  if (btn) {
    btn.classList.toggle('active', S.sliceOpen);
    btn.setAttribute('aria-pressed', S.sliceOpen ? 'true' : 'false');
  }
  const hud = $('cy-slice-hud');
  if (hud) hud.hidden = !S.sliceOpen;
  if (S.sliceOpen) drawSlice();
}

function applySetup(cfg) {
  stopSweep();
  setMuted(false);

  S.shape = cfg.shape || 'square';
  S.material = cfg.material || 'steel';
  S.size = cfg.size || 0.24;
  S.thickness = cfg.thickness || 0.0008;
  S.Q = cfg.Q || MATERIALS[S.material].defaultQ || 500;
  S.drive = cfg.drive || 'driver';
  if (cfg.driverG != null) S.driverG = cfg.driverG;
  if (cfg.bowForce != null) S.bowForce = cfg.bowForce;
  if (cfg.bowDeg != null) {
    const rad = (cfg.bowDeg * Math.PI) / 180;
    S.bow = { x: Math.cos(rad), y: Math.sin(rad) };
  }
  S.medium = cfg.medium || 'sand';
  S.air = cfg.air !== false;
  S.speed = cfg.speed || 1;
  S.overlayMode = cfg.overlayMode || 'off';

  // Sync UI controls
  pressGroup(['cy-shape-square', 'cy-shape-hexagon', 'cy-shape-circle'], 'cy-shape-' + S.shape);
  $('cy-material').value = S.material;
  $('cy-size').value = String(S.size);
  $('cy-thick-slider').value = Math.round(S.thickness * 1e5);
  $('cy-thick-val').textContent = (S.thickness * 1000).toFixed(2) + ' mm';
  syncQSlider(S.Q);

  pressGroup(['cy-drive-driver', 'cy-drive-bow'], S.drive === 'bow' ? 'cy-drive-bow' : 'cy-drive-driver');
  const bowWrap = $('cy-bow-pos-wrap');
  if (bowWrap) bowWrap.hidden = S.drive !== 'bow';
  syncAmpSlider();

  pressGroup(['cy-mat-sand', 'cy-mat-powder', 'cy-mat-water', 'cy-mat-slime'], 'cy-mat-' + S.medium);
  setAir(S.air);
  pressGroup(['cy-speed-1', 'cy-speed-4'], S.speed === 4 ? 'cy-speed-4' : 'cy-speed-1');
  setOverlayMode(S.overlayMode);

  // Rebuild and jump to target mode
  const solvingEl = $('cy-solving');
  solving = true; solvingEl.hidden = false;
  setTimeout(() => {
    plate = buildPlate({ shape: S.shape, material: S.material, size: S.size, thickness: S.thickness, boltDiameter: 0.012 });
    amps = plate.modes.map(() => [0, 0]);
    forcesKey = '';
    const N = plate.N;
    field = { N, re: new Float32Array(N * N), im: new Float32Array(N * N), s: plate.s };
    mask = new Uint8Array(N * N);
    for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) {
      mask[gy * N + gx] = inOutline(plate.coords[gx], plate.coords[gy]) ? 1 : 0;
    }
    snapBow();
    const exc = excitableModes();
    let pick = exc[0] || plate.modes[0];
    if (cfg.modeIndex != null && exc[cfg.modeIndex]) {
      pick = exc[cfg.modeIndex];
    } else if (cfg.modeTarget != null) {
      const pool = cfg.modeSym ? exc.filter(m => m.sym === cfg.modeSym) : exc;
      const usePool = pool.length ? pool : exc;
      pick = usePool.reduce((b, m) => Math.abs(m.f - cfg.modeTarget) < Math.abs(b.f - cfg.modeTarget) ? m : b, usePool[0]);
    }
    S.f = pick ? pick.f : 440;
    resetMedium();
    frfDirty = true;
    renderModeList();
    updatePlateNote();
    setFrequency(S.f);
    if (three) three.rebuild();
    else if (S.view === '3d') init3D();
    solving = false; solvingEl.hidden = true;
  }, 30);
}

/* ── PNG Snapshot Export ──────────────────────────────────────── */

function savePatternPNG() {
  if (!plate) return;
  const src = S.view === '3d' ? $('cy-canvas3d') : canvas2d;
  if (S.view === '3d' && three) three.renderNow();
  const w = src.width || 800, h = src.height || 520, foot = 42;
  const out = document.createElement('canvas');
  out.width = w; out.height = h + foot;
  const octx = out.getContext('2d');
  octx.fillStyle = '#0b0e14';
  octx.fillRect(0, 0, w, h + foot);
  octx.drawImage(src, 0, 0, w, h);
  octx.fillStyle = '#0f172a';
  octx.fillRect(0, h, w, foot);
  octx.strokeStyle = 'rgba(34,211,238,0.35)';
  octx.beginPath(); octx.moveTo(0, h + 0.5); octx.lineTo(w, h + 0.5); octx.stroke();

  const note = freqToNote(S.f);
  const m = nearestMode();
  const caption = `Chladni Plate · ${S.shape} ${MATERIALS[S.material].label} ${(S.size * 100)} cm × ${(S.thickness * 1000).toFixed(2)} mm · ${formatHz(S.f)}${note ? ' (' + note.label + ')' : ''} · Mode #${m ? m.index + 1 : '—'} · Γ=${peakGamma.toFixed(1)} g`;
  octx.fillStyle = '#e2e8f0';
  octx.font = '600 13px system-ui, -apple-system, sans-serif';
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  octx.fillText(caption, w / 2, h + foot / 2);

  const a = document.createElement('a');
  a.download = `cymatics-${S.shape}-${Math.round(S.f)}hz.png`;
  a.href = out.toDataURL('image/png');
  a.click();
}

/* ── Wiring ───────────────────────────────────────────────────── */

function pressGroup(ids, active) {
  for (const id of ids) {
    const b = $(id);
    if (!b) continue;
    const on = id === active;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}

const ampToValue = {
  driver: v => 0.01 * Math.pow(500, v / 1000),
  bow: v => 0.01 * Math.pow(300, v / 1000)
};
function syncAmpSlider() {
  const v = S.drive === 'bow'
    ? Math.round(1000 * Math.log(S.bowForce / 0.01) / Math.log(300))
    : Math.round(1000 * Math.log(S.driverG / 0.01) / Math.log(500));
  $('cy-amp-slider').value = v;
  $('cy-amp-label').textContent = S.drive === 'bow' ? 'Bow force' : 'Driver strength (bolt acceleration)';
  $('cy-amp-val').textContent = S.drive === 'bow' ? S.bowForce.toFixed(S.bowForce < 0.1 ? 3 : 2) + ' N' : S.driverG.toFixed(S.driverG < 0.1 ? 3 : 2) + ' g';
}

function syncQSlider(q) {
  $('cy-q-slider').value = Math.round(1000 * Math.log(q / 20) / Math.log(100));
  $('cy-q-val').textContent = q;
}

function wire() {
  const matSel = $('cy-material');
  for (const [key, m] of Object.entries(MATERIALS)) matSel.add(new Option(m.label, key, key === S.material, key === S.material));

  $('cy-freq-slider').addEventListener('input', e => { stopSweep(); setFrequency(sliderToF(+e.target.value), { fromSlider: true }); });
  $('cy-fine-row').addEventListener('click', e => { const b = e.target.closest('[data-df]'); if (b) { stopSweep(); setFrequency(S.f + parseFloat(b.dataset.df)); } });
  $('cy-prev-mode').addEventListener('click', () => jumpMode(-1));
  $('cy-next-mode').addEventListener('click', () => jumpMode(1));
  $('cy-sweep-btn').addEventListener('click', () => {
    if (S.sweeping) { stopSweep(); return; }
    S.sweeping = true; const b = $('cy-sweep-btn');
    b.classList.add('active'); b.setAttribute('aria-pressed', 'true'); b.textContent = '⏸ Pause';
  });
  $('cy-mute-btn').addEventListener('click', () => {
    setMuted(!S.muted);
  });
  $('cy-pitch-row').addEventListener('click', e => { const c = e.target.closest('.cy-pitch-chip'); if (c) { stopSweep(); setFrequency(+c.dataset.freq); } });
  $('cy-tune-btn').addEventListener('click', () => {
    const list = excitableModes();
    const pool = list.length ? list : plate.modes;
    let best = pool[0], bestDist = Infinity;
    for (const m of pool) {
      const d = Math.abs(m.f - S.f);
      if (d < bestDist) { bestDist = d; best = m; }
    }
    if (!best) return;
    const rawH = S.thickness * S.f / best.f;
    const h = Math.max(0.0003, Math.min(0.004, rawH));
    S.thickness = h;
    $('cy-thick-slider').value = Math.round(h * 1e5);
    $('cy-thick-val').textContent = (h * 1000).toFixed(2) + ' mm';
    rebuildPlate();
    if (Math.abs(rawH - h) > 1e-6) {
      setTimeout(() => {
        const pn = $('cy-plate-note');
        if (pn) pn.textContent += ' (Thickness hit the 0.30–4.00 mm limit; change plate size to reach this pitch.)';
      }, 45);
    }
  });

  const audioBtn = $('cy-audio-btn');
  if (audioBtn) {
    audioBtn.addEventListener('click', () => {
      toneOn = !toneOn;
      if (toneOn) {
        const ctx = ensureTone();
        if (ctx && ctx.state === 'suspended') ctx.resume();
      }
      audioBtn.classList.toggle('audio-on', toneOn);
      audioBtn.setAttribute('aria-pressed', toneOn ? 'true' : 'false');
      audioBtn.textContent = toneOn ? '🔊 Sound' : '🔇 Sound';
      updateTone();
    });
  }

  const bowPosWrap = $('cy-bow-pos-wrap');
  const bowSlider = $('cy-bow-slider');
  if (bowSlider) {
    bowSlider.addEventListener('input', e => {
      const rad = (+e.target.value * Math.PI) / 180;
      S.bow = { x: Math.cos(rad), y: Math.sin(rad) };
      snapBow();
      renderModeList();
      updateStatus();
    });
  }

  const driveIds = ['cy-drive-driver', 'cy-drive-bow'];
  for (const [id, kind] of [['cy-drive-driver', 'driver'], ['cy-drive-bow', 'bow']]) {
    $(id).addEventListener('click', () => {
      S.drive = kind; pressGroup(driveIds, id); forcesKey = '';
      if (bowPosWrap) bowPosWrap.hidden = kind !== 'bow';
      syncAmpSlider(); updateDriveNote(); renderModeList(); updateStatus();
    });
  }
  $('cy-amp-slider').addEventListener('input', e => {
    if (S.drive === 'bow') S.bowForce = ampToValue.bow(+e.target.value); else S.driverG = ampToValue.driver(+e.target.value);
    syncAmpSlider(); updateDriveNote(); frfDirty = true;
  });

  const shapeIds = ['cy-shape-square', 'cy-shape-hexagon', 'cy-shape-circle'];
  for (const [id, shape] of [['cy-shape-square', 'square'], ['cy-shape-hexagon', 'hexagon'], ['cy-shape-circle', 'circle']]) {
    const btn = $(id);
    if (btn) btn.addEventListener('click', () => { if (S.shape === shape) return; S.shape = shape; pressGroup(shapeIds, id); rebuildPlate({ keepFrequency: false }); });
  }
  matSel.addEventListener('change', () => {
    S.material = matSel.value;
    S.Q = MATERIALS[S.material].defaultQ || 500;
    syncQSlider(S.Q);
    rebuildPlate();
  });
  $('cy-size').addEventListener('change', e => { S.size = +e.target.value; rebuildPlate(); });
  $('cy-thick-slider').addEventListener('input', e => {
    S.thickness = +e.target.value / 1e5;
    $('cy-thick-val').textContent = (S.thickness * 1000).toFixed(2) + ' mm';
  });
  $('cy-thick-slider').addEventListener('change', () => rebuildPlate());
  $('cy-q-slider').addEventListener('input', e => {
    S.Q = Math.round(20 * Math.pow(100, +e.target.value / 1000));
    $('cy-q-val').textContent = S.Q; frfDirty = true; updateStatus();
  });

  const medIds = ['cy-mat-sand', 'cy-mat-powder', 'cy-mat-water', 'cy-mat-slime'];
  for (const id of medIds) $(id).addEventListener('click', () => { S.medium = id.slice(7); pressGroup(medIds, id); resetMedium(); });
  $('cy-air-on').addEventListener('click', () => setAir(true));
  $('cy-air-off').addEventListener('click', () => setAir(false));
  const speedIds = ['cy-speed-1', 'cy-speed-4'];
  $('cy-speed-1').addEventListener('click', () => { S.speed = 1; pressGroup(speedIds, 'cy-speed-1'); });
  $('cy-speed-4').addEventListener('click', () => { S.speed = 4; pressGroup(speedIds, 'cy-speed-4'); });
  $('cy-resprinkle-btn').addEventListener('click', resetMedium);

  for (const [id, mode] of [['cy-ov-off', 'off'], ['cy-ov-quiet', 'quiet'], ['cy-ov-phase', 'phase'], ['cy-ov-flow', 'flow']]) {
    const b = $(id);
    if (b) b.addEventListener('click', () => setOverlayMode(mode));
  }

  const sliceBtn = $('cy-slice-btn');
  if (sliceBtn) sliceBtn.addEventListener('click', () => setSliceOpen(!S.sliceOpen));
  const sliceClose = $('cy-slice-close');
  if (sliceClose) sliceClose.addEventListener('click', () => setSliceOpen(false));
  const sliceSlider = $('cy-slice-slider');
  if (sliceSlider) {
    sliceSlider.addEventListener('input', e => {
      S.sliceY = +e.target.value / 100;
      const yVal = $('cy-slice-y-val');
      if (yVal) yVal.textContent = S.sliceY.toFixed(2);
      if (S.sliceOpen) drawSlice();
    });
  }

  const demoAct = $('cy-demo-action');
  if (demoAct) {
    demoAct.addEventListener('click', () => {
      if (!activeDemoId) return;
      const steps = DEMO_GUIDES[activeDemoId];
      if (!steps || !steps[activeDemoStep]) return;
      steps[activeDemoStep].run();
      if (activeDemoStep + 1 < steps.length) {
        showDemoGuide(activeDemoId, activeDemoStep + 1);
      } else {
        hideDemoGuide();
      }
    });
  }
  const demoClose = $('cy-demo-close');
  if (demoClose) demoClose.addEventListener('click', hideDemoGuide);

  $('cy-view-2d-btn').addEventListener('click', () => {
    S.view = '2d'; pressGroup(['cy-view-2d-btn', 'cy-view-3d-btn'], 'cy-view-2d-btn');
    canvas2d.hidden = false; $('cy-canvas3d').hidden = true; $('cy-3d-scale').hidden = true;
    $('cy-webgl-fallback').hidden = true;
    const rst = $('cy-cam-reset'); if (rst) rst.hidden = true;
  });
  $('cy-view-3d-btn').addEventListener('click', () => {
    S.view = '3d'; pressGroup(['cy-view-2d-btn', 'cy-view-3d-btn'], 'cy-view-3d-btn');
    canvas2d.hidden = true; $('cy-canvas3d').hidden = false;
    const probe = $('cy-probe-hud'); if (probe) probe.hidden = true;
    const rst = $('cy-cam-reset'); if (rst) rst.hidden = false;
    init3D();
  });

  const rstBtn = $('cy-cam-reset');
  if (rstBtn) rstBtn.addEventListener('click', () => { if (three) three.resetCamera(); });
  const saveBtn = $('cy-save-btn');
  if (saveBtn) saveBtn.addEventListener('click', savePatternPNG);

  // 2D smooth bow dragging, 1D slice dragging & live local Γ / |w| probe
  let bowDragging2D = false, sliceDragging2D = false;
  const setBowFrom2D = e => {
    const r = canvas2d.getBoundingClientRect();
    S.bow = { x: (e.clientX - r.left - layout.cx) / layout.half, y: (e.clientY - r.top - layout.cy) / layout.half };
    snapBow(); updateStatus();
  };
  const setSliceFrom2D = e => {
    const r = canvas2d.getBoundingClientRect();
    S.sliceY = Math.max(-0.85, Math.min(0.85, (e.clientY - r.top - layout.cy) / layout.half));
    const sl = $('cy-slice-slider'), yVal = $('cy-slice-y-val');
    if (sl) sl.value = Math.round(S.sliceY * 100);
    if (yVal) yVal.textContent = S.sliceY.toFixed(2);
    if (S.sliceOpen) drawSlice();
  };
  canvas2d.addEventListener('pointerdown', e => {
    if (S.sliceOpen) {
      const r = canvas2d.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const sy = layout.cy + S.sliceY * layout.half;
      const bowDist = Math.hypot(px - (layout.cx + S.bow.x * layout.half), py - (layout.cy + S.bow.y * layout.half));
      if (Math.abs(py - sy) < 12 && (S.drive !== 'bow' || bowDist > 22)) {
        sliceDragging2D = true;
        if (canvas2d.setPointerCapture) canvas2d.setPointerCapture(e.pointerId);
        setSliceFrom2D(e);
        return;
      }
    }
    if (S.drive !== 'bow') return;
    bowDragging2D = true;
    if (canvas2d.setPointerCapture) canvas2d.setPointerCapture(e.pointerId);
    setBowFrom2D(e);
  });
  canvas2d.addEventListener('pointermove', e => {
    if (sliceDragging2D) { setSliceFrom2D(e); return; }
    if (bowDragging2D && S.drive === 'bow') setBowFrom2D(e);
    const probe = $('cy-probe-hud');
    if (!probe || !plate || !field) return;
    const r = canvas2d.getBoundingClientRect();
    const nx = (e.clientX - r.left - layout.cx) / layout.half;
    const ny = (e.clientY - r.top - layout.cy) / layout.half;
    if (!inOutline(nx, ny)) { probe.hidden = true; return; }
    const smp = sampleField(field, nx, ny, {});
    const omega = 2 * Math.PI * S.f;
    const gLoc = omega * omega * smp.A / G;
    const zone = gLoc < 1 ? 'Node (rest)' : peakA > 0 && smp.A > 0.75 * peakA ? 'Antinode' : 'Active';
    probe.textContent = `Γ = ${gLoc >= 10 ? gLoc.toFixed(1) : gLoc.toFixed(2)} g · |w| = ${fmtLen(smp.A)} · ${zone}`;
    probe.hidden = false;
  });
  const endDrag2D = () => {
    if (sliceDragging2D) { sliceDragging2D = false; return; }
    if (!bowDragging2D) return;
    bowDragging2D = false;
    renderModeList();
  };
  canvas2d.addEventListener('pointerup', endDrag2D);
  canvas2d.addEventListener('pointercancel', endDrag2D);
  canvas2d.addEventListener('pointerleave', () => {
    const probe = $('cy-probe-hud');
    if (probe) probe.hidden = true;
  });

  // FRF interactive hover & peak-snap click
  const frfEl = $('cy-frf');
  frfEl.addEventListener('pointermove', e => {
    if (!frfEl._xToF) return;
    const r = frfEl.getBoundingClientRect();
    const px = e.clientX - r.left;
    frfHover = { px, f: frfEl._xToF(px) };
  });
  frfEl.addEventListener('pointerleave', () => { frfHover = null; });
  frfEl.addEventListener('click', e => {
    const r = frfEl.getBoundingClientRect();
    const px = e.clientX - r.left;
    const snap = !e.shiftKey && frfEl._snapPeakAt ? frfEl._snapPeakAt(px) : null;
    if (snap) { stopSweep(); setFrequency(snap.f); }
    else if (frfEl._xToF) { stopSweep(); setFrequency(frfEl._xToF(px)); }
  });

  document.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    const sim = document.querySelector('.cy-sim-card');
    if (!sim || sim.getBoundingClientRect().bottom < 0 || sim.getBoundingClientRect().top > innerHeight) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { stopSweep(); setFrequency(S.f + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 0.1 : 1)); e.preventDefault(); }
    else if (e.key === 'PageUp' || e.key === 'PageDown') { jumpMode(e.key === 'PageUp' ? 1 : -1); e.preventDefault(); }
  });

  // Controls | Modes | Demos | Guide tab switching inside #cy-lab
  const tabBtns = document.querySelectorAll('.cy-tab-btn[data-pane]');
  const panes = document.querySelectorAll('.cy-pane');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.pane;
      tabBtns.forEach(b => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
      panes.forEach(p => { p.hidden = p.id !== targetId; });
    });
  });

  // Modes filter pills (All | Excitable ✓)
  const filterBtns = document.querySelectorAll('.cy-mode-filter-btn[data-filter]');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      S.modeFilter = btn.dataset.filter;
      filterBtns.forEach(b => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      renderModeList();
    });
  });

  // Curated Demo cards
  document.querySelectorAll('.cy-demo-card[data-demo]').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.dataset.demo, cfg = DEMOS[id];
      if (!cfg) return;
      document.querySelectorAll('.cy-demo-card').forEach(c => c.classList.toggle('active', c === card));
      applySetup(cfg);
      showDemoGuide(id, 0);
    });
  });

  // Experiment "Load setup in lab ↑" buttons
  document.querySelectorAll('.cy-exp-load[data-cy-exp]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cfg = EXP_SETUPS[+btn.dataset.cyExp];
      if (!cfg) return;
      hideDemoGuide();
      applySetup(cfg);
      const lab = $('cy-lab');
      if (lab) lab.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  document.addEventListener('visibilitychange', updateTone);
  document.addEventListener('creation-app-resize', () => { lastFrfRenderKey = ''; });
}

wire();
syncAmpSlider();
syncQSlider(S.Q);
rebuildPlate({ keepFrequency: false });
SimKit.loop(tick, { el: SimKit.stage(canvas2d, $('cy-canvas3d')), maxDt: 0.05 });
