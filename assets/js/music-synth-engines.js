/* Retro & modular Web Audio synth engines for Music Lab.
 * Shared by live playback, channel experiences, and OfflineAudioContext WAV export.
 * Zero timers or AudioWorklets are used for synthesis so live and offline renders match. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MusicSynthEngines = api;
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const midiHz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const clamp = (v, min, max, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  const safeFreq = (ctx, hz) => {
    const cap = Math.max(2000, ((ctx && ctx.sampleRate) || 44100) * 0.45);
    return Math.max(20, Math.min(cap, Number.isFinite(hz) ? hz : 1000));
  };
  const setParam = (param, value, at, instant, tau = 0.015) => {
    if (!param) return;
    if (instant || typeof param.setTargetAtTime !== 'function') param.value = value;
    else param.setTargetAtTime(value, at, Math.max(0.002, tau));
  };

  const range = (key, label, min, max, step, value, unit = '', group = 'Tone') => ({
    key, label, type: 'range', min, max, step, value, unit, group,
  });
  const select = (key, label, options, value, group = 'Oscillator') => ({
    key, label, type: 'select', options, value, group,
  });

  // ── Cached WaveShaper Curves, PeriodicWaves & Control/Noise Buffers ──────
  const driveCurves = new Map();
  function driveCurve(amount) {
    const key = Math.round(clamp(amount, 0, 1, 0) * 40);
    let curve = driveCurves.get(key);
    if (!curve) {
      const k = 1 + (key / 40) * 5.5;
      const asym = 0.04 * (key / 40);
      const norm = Math.tanh(k) || 1;
      curve = new Float32Array(513);
      for (let i = 0; i < curve.length; i++) {
        const x = (i * 2) / (curve.length - 1) - 1;
        curve[i] = Math.tanh((x + asym * (1 - x * x)) * k) / norm;
      }
      driveCurves.set(key, curve);
    }
    return curve;
  }

  const foldCurves = new Map();
  function foldCurve(amount) {
    const key = Math.round(clamp(amount, 0, 1, 0) * 40);
    let curve = foldCurves.get(key);
    if (!curve) {
      const amt = key / 40;
      const stages = 1 + amt * 4.5;
      curve = new Float32Array(513);
      for (let i = 0; i < curve.length; i++) {
        const x = (i * 2) / (curve.length - 1) - 1;
        const folded = Math.sin(x * Math.PI * 0.5 * stages);
        curve[i] = x * (1 - amt) + folded * amt;
      }
      foldCurves.set(key, curve);
    }
    return curve;
  }

  const crunchCurves = new Map();
  function crunchCurve(amount) {
    const key = Math.round(clamp(amount, 0, 1, 0) * 20);
    let curve = crunchCurves.get(key);
    if (!curve) {
      const amt = key / 20;
      const steps = Math.max(4, Math.round(64 - amt * 56));
      curve = new Float32Array(513);
      for (let i = 0; i < curve.length; i++) {
        const x = (i * 2) / (curve.length - 1) - 1;
        const q = Math.round(x * steps) / steps;
        curve[i] = x * (1 - amt) + q * amt;
      }
      crunchCurves.set(key, curve);
    }
    return curve;
  }

  const waveCache = new WeakMap();
  function contextMap(cache, ctx) {
    let map = cache.get(ctx);
    if (!map) { map = new Map(); cache.set(ctx, map); }
    return map;
  }

  function pulseWave(ctx, duty) {
    const map = contextMap(waveCache, ctx);
    const key = `pulse:${duty}`;
    if (map.has(key)) return map.get(key);
    let wave = null;
    if (typeof ctx.createPeriodicWave === 'function') {
      try {
        const harmonics = 28;
        const real = new Float32Array(harmonics + 1);
        const imag = new Float32Array(harmonics + 1);
        for (let n = 1; n <= harmonics; n++) {
          imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
        }
        wave = ctx.createPeriodicWave(real, imag);
      } catch (_) { wave = null; }
    }
    map.set(key, wave);
    return wave;
  }

  function nesTriangleWave(ctx) {
    const map = contextMap(waveCache, ctx);
    const key = 'nes-tri';
    if (map.has(key)) return map.get(key);
    let wave = null;
    if (typeof ctx.createPeriodicWave === 'function') {
      try {
        const harmonics = 15;
        const real = new Float32Array(harmonics + 1);
        const imag = new Float32Array(harmonics + 1);
        for (let n = 1; n <= harmonics; n += 2) {
          const sign = ((n - 1) / 2) % 2 === 0 ? 1 : -1;
          imag[n] = sign * (8 / (Math.PI * Math.PI * n * n));
        }
        wave = ctx.createPeriodicWave(real, imag);
      } catch (_) { wave = null; }
    }
    map.set(key, wave);
    return wave;
  }

  const bufferCache = new WeakMap();
  function whiteNoiseBuffer(ctx) {
    const map = contextMap(bufferCache, ctx);
    if (map.has('white')) return map.get('white');
    const sr = ctx.sampleRate || 44100;
    const buf = ctx.createBuffer(1, sr * 2, sr);
    const data = buf.getChannelData(0);
    let seed = 0x1234567;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 0xffffffff) * 2 - 1;
    }
    map.set('white', buf);
    return buf;
  }

  function lfsrNoiseBuffer(ctx) {
    const map = contextMap(bufferCache, ctx);
    if (map.has('lfsr')) return map.get('lfsr');
    const sr = ctx.sampleRate || 44100;
    const len = sr;
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let reg = 0x7fff;
    const hold = Math.max(4, Math.round(sr / 11025));
    let val = 1;
    for (let i = 0; i < len; i++) {
      if (i % hold === 0) {
        const bit = ((reg ^ (reg >> 1)) & 1);
        reg = (reg >> 1) | (bit << 14);
        val = (reg & 1) ? 0.85 : -0.85;
      }
      data[i] = val;
    }
    map.set('lfsr', buf);
    return buf;
  }

  function sampleHoldBuffer(ctx) {
    const map = contextMap(bufferCache, ctx);
    if (map.has('sh')) return map.get('sh');
    const sr = ctx.sampleRate || 44100;
    const steps = 64;
    const stepSamples = Math.max(16, Math.round(sr / 8));
    const buf = ctx.createBuffer(1, steps * stepSamples, sr);
    const data = buf.getChannelData(0);
    let seed = 0x9e3779b9;
    for (let s = 0; s < steps; s++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = (seed / 0xffffffff) * 2 - 1;
      const start = s * stepSamples;
      for (let i = 0; i < stepSamples; i++) data[start + i] = v;
    }
    map.set('sh', buf);
    return buf;
  }

  const ARP_PATTERNS = {
    off: [0],
    maj: [0, 4, 7],
    min: [0, 3, 7],
    oct: [0, 12],
    fifth: [0, 7, 12],
    sus4: [0, 5, 7],
  };

  function arpBuffer(ctx, mode) {
    const pattern = ARP_PATTERNS[mode] || ARP_PATTERNS.off;
    const map = contextMap(bufferCache, ctx);
    const key = `arp:${mode}`;
    if (map.has(key)) return map.get(key);
    const sr = ctx.sampleRate || 44100;
    const stepSamples = Math.max(16, Math.round(sr / 16));
    const buf = ctx.createBuffer(1, pattern.length * stepSamples, sr);
    const data = buf.getChannelData(0);
    pattern.forEach((semi, idx) => {
      const norm = semi / 24;
      const start = idx * stepSamples;
      for (let i = 0; i < stepSamples; i++) data[start + i] = norm;
    });
    map.set(key, buf);
    return buf;
  }

  // ── Semi-Modular Routing Matrix Metadata ─────────────────────────────────
  const MOD_SOURCES = [
    { id: 'lfo', label: 'LFO' },
    { id: 'modEnv', label: 'Mod Env' },
    { id: 'sh', label: 'Sample & Hold' },
    { id: 'vco2', label: 'VCO 2' },
    { id: 'velocity', label: 'Velocity' },
    { id: 'keyTrack', label: 'Key Track' },
  ];
  const MOD_TARGETS = [
    { id: 'cutoff', label: 'Filter Cutoff' },
    { id: 'vco1Pitch', label: 'VCO 1 Pitch' },
    { id: 'vco2Pitch', label: 'VCO 2 Pitch' },
    { id: 'vco1Fm', label: 'VCO 1 FM' },
    { id: 'fold', label: 'Wavefolder' },
    { id: 'amp', label: 'VCA AM' },
  ];
  const VALID_MOD_SOURCES = new Set(MOD_SOURCES.map(s => s.id));
  const VALID_MOD_TARGETS = new Set(MOD_TARGETS.map(t => t.id));
  const DEFAULT_MOD_ROUTES = [
    { from: 'modEnv', to: 'cutoff', amount: 0.45 },
    { from: 'lfo', to: 'vco1Pitch', amount: 0.04 },
  ];

  function normalizeRoutes(routes) {
    if (!Array.isArray(routes)) return DEFAULT_MOD_ROUTES.map(r => ({ ...r }));
    const dedup = new Map();
    for (const r of routes) {
      if (!r || typeof r !== 'object') continue;
      const from = String(r.from || '');
      const to = String(r.to || '');
      if (!VALID_MOD_SOURCES.has(from) || !VALID_MOD_TARGETS.has(to)) continue;
      const amount = Math.round(clamp(r.amount, -1, 1, 0) * 100) / 100;
      dedup.set(`${from}->${to}`, { from, to, amount });
    }
    return [...dedup.values()].slice(0, 8);
  }

  // ── Voice Lifecycle Helper ───────────────────────────────────────────────
  function createTracker(ctx, pitch, env, baseGain, settings, onEnded) {
    const nodes = [env];
    const stoppable = [];
    const tuned = [];
    const filterDetunes = [];
    const lfoDepths = [];
    let cleaned = false;
    let releaseAt = Infinity;
    let pitchCentsOffset = 0;

    const track = (node) => { if (node) nodes.push(node); return node; };
    const startSource = (src, when) => {
      track(src);
      stoppable.push(src);
      src.start(when);
      return src;
    };
    const tune = (node, ratio) => {
      if (node && node.frequency) tuned.push({ node, ratio });
      return node;
    };
    const setRatio = (node, ratio) => {
      const entry = tuned.find(item => item.node === node);
      if (entry) entry.ratio = ratio;
    };
    const computeGain = (s, def) => {
      const level = clamp(s?.level, 0, 1, def.level ?? 0.85);
      const patched = s?.oscToVca !== false && s?.vcaToChannel !== false;
      return patched ? baseGain * level : 0;
    };

    const envLevel = (voice, time) => {
      const dt = time - voice.t;
      if (dt <= 0) return 0;
      if (dt < voice.a) return voice.peak * (dt / voice.a);
      return voice.peak * voice.s + (voice.peak - voice.peak * voice.s) * Math.exp(-(dt - voice.a) / Math.max(0.004, voice.d / 3));
    };

    const voice = {
      t: 0, a: 0.01, d: 0.3, s: 0.7, r: 0.16, peak: 0.25,
      engine: '', pitch, env, sources: stoppable, done: false,
      release(at) {
        if (cleaned) return;
        const t0 = Math.max(ctx.currentTime, at, voice.t + 0.002);
        if (t0 >= releaseAt) return;
        const prev = releaseAt;
        releaseAt = t0;
        voice.done = true;
        env.gain.cancelScheduledValues(t0);
        if (t0 < voice.t + voice.a && prev === Infinity) env.gain.linearRampToValueAtTime(envLevel(voice, t0), t0);
        else env.gain.setValueAtTime(envLevel(voice, t0), t0);
        env.gain.setTargetAtTime(0, t0, Math.max(0.004, voice.r / 3));
        const end = t0 + voice.r * 1.85 + 0.06;
        let stoppedAll = true;
        stoppable.forEach((src) => {
          try { src.stop(end); } catch (_) { stoppedAll = false; }
        });
        if (stoppable[0]) stoppable[0].onended = cleanup;
        if (!stoppedAll && typeof setTimeout === 'function') {
          setTimeout(cleanup, Math.max(0, (end - ctx.currentTime) * 1000));
        }
      },
      kill(at) {
        if (cleaned) return;
        voice.done = true;
        const t0 = Math.max(ctx.currentTime, at == null ? ctx.currentTime : at);
        releaseAt = Math.min(releaseAt, t0);
        env.gain.cancelScheduledValues(t0);
        env.gain.setValueAtTime(t0 < voice.t ? 0 : envLevel(voice, t0), t0);
        env.gain.setTargetAtTime(0, t0, 0.008);
        if (stoppable[0]) stoppable[0].onended = cleanup;
        let stoppedAll = true;
        stoppable.forEach((src) => {
          try { src.stop(t0 + 0.06); } catch (_) { stoppedAll = false; }
        });
        if (!stoppedAll && typeof setTimeout === 'function') {
          setTimeout(cleanup, Math.max(0, (t0 - ctx.currentTime + 0.08) * 1000));
        }
      },
      glide(toPitch, at, tau = 0.015) {
        const hz = midiHz(toPitch);
        voice.pitch = toPitch;
        const when = Math.max(at ?? ctx.currentTime, ctx.currentTime);
        const tc = Math.max(0.002, tau);
        tuned.forEach(({ node, ratio }) => setParam(node.frequency, hz * ratio, when, false, tc));
        voice._onGlide?.(hz, when, tc);
      },
      setControl(cc, value, at) {
        const when = Math.max(at ?? ctx.currentTime, ctx.currentTime);
        const norm = clamp(value, 0, 1, 0);
        if (cc === 74) {
          // Brightness / filter cutoff offset in cents: -2400 .. +2400 around midpoint 0.5
          const cents = (norm - 0.5) * 4800;
          filterDetunes.forEach((f) => setParam(f.detune, cents, when, false, 0.02));
        } else if (cc === 1) {
          lfoDepths.forEach(({ node, base, scale }) => setParam(node.gain, base + norm * scale, when, false, 0.02));
        }
      },
      update(nextSettings, at) {
        if (cleaned) return;
        const when = Math.max(at ?? ctx.currentTime, ctx.currentTime);
        voice._onUpdate?.(nextSettings || {}, when);
      },
      _cleanup: cleanup,
    };

    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      voice.done = true;
      nodes.forEach((node) => { try { node.disconnect(); } catch (_) {} });
      if (onEnded) onEnded(voice);
    }

    return {
      voice, track, startSource, tune, setRatio, filterDetunes, lfoDepths,
      computeGain, cleanup,
      setEnvelope(t, p, s) {
        voice.t = t;
        voice.a = p.attack;
        voice.d = p.decay;
        voice.s = p.sustain;
        voice.r = p.release;
        voice.peak = computeGain(s, p);
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(voice.peak, t + voice.a);
        env.gain.setTargetAtTime(voice.peak * voice.s, t + voice.a, Math.max(0.004, voice.d / 3));
      },
      bindPrimary() {
        if (stoppable[0]) stoppable[0].onended = cleanup;
      },
      get pitchCentsOffset() { return pitchCentsOffset; },
      set pitchCentsOffset(v) { pitchCentsOffset = v; },
    };
  }

  // ── 1. Analog Mono Ladder Synth ──────────────────────────────────────────
  const ANALOG_MONO = {
    id: 'analog-mono',
    name: 'Amber Ladder Mono',
    shortName: 'Amber Ladder',
    badge: 'MODEL A-3',
    category: 'analog',
    faceplate: 'amber',
    description: 'Fat dual-oscillator analog mono lead & bass with sub-oscillator, ladder drive saturation, and dual-stage 24 dB/oct resonant lowpass filter.',
    controls: [
      select('osc1Wave', 'Osc 1 Wave', [['sawtooth', 'Saw'], ['square', 'Square'], ['triangle', 'Triangle'], ['sine', 'Sine']], 'sawtooth', 'Oscillators'),
      select('osc2Wave', 'Osc 2 Wave', [['sawtooth', 'Saw'], ['square', 'Square'], ['triangle', 'Triangle'], ['sine', 'Sine']], 'square', 'Oscillators'),
      range('osc2Semi', 'Osc 2 Semi', -24, 24, 1, 0, 'st', 'Oscillators'),
      range('osc2Detune', 'Osc 2 Detune', -50, 50, 1, 7, 'ct', 'Oscillators'),
      range('oscMix', 'Osc Mix', 0, 1, 0.02, 0.45, '', 'Oscillators'),
      range('subLevel', 'Sub Osc', 0, 1, 0.02, 0.35, '', 'Oscillators'),
      range('noiseLevel', 'Noise', 0, 1, 0.02, 0, '', 'Oscillators'),
      range('cutoff', 'Cutoff', 40, 16000, 10, 1400, 'Hz', 'Filter'),
      range('resonance', 'Resonance', 0.5, 18, 0.1, 3.2, 'Q', 'Filter'),
      range('drive', 'Ladder Drive', 0, 1, 0.02, 0.25, '', 'Filter'),
      range('filterEnvAmt', 'Filter Env', -6000, 8000, 50, 2800, 'Hz', 'Filter'),
      range('filterDecay', 'Filter Decay', 0.02, 4, 0.01, 0.32, 's', 'Filter'),
      range('keyTrack', 'Key Track', 0, 1, 0.05, 0.4, '', 'Filter'),
      range('glide', 'Glide', 0, 0.5, 0.01, 0.03, 's', 'Performance'),
      range('attack', 'Attack', 0.002, 3, 0.005, 0.006, 's', 'Envelope'),
      range('decay', 'Decay', 0.02, 4, 0.01, 0.35, 's', 'Envelope'),
      range('sustain', 'Sustain', 0, 1, 0.02, 0.65, '', 'Envelope'),
      range('release', 'Release', 0.02, 5, 0.01, 0.14, 's', 'Envelope'),
      range('level', 'Level', 0, 1, 0.02, 0.85, '', 'Output'),
    ],
    presets: [
      { id: 'mono-sub-punch', name: 'Sub Bass Punch', category: 'Bass', params: { osc1Wave: 'sawtooth', osc2Wave: 'square', osc2Semi: -12, osc2Detune: 5, oscMix: 0.35, subLevel: 0.7, noiseLevel: 0, cutoff: 420, resonance: 4.2, drive: 0.35, filterEnvAmt: 2400, filterDecay: 0.22, keyTrack: 0.35, glide: 0.02, attack: 0.004, decay: 0.35, sustain: 0.55, release: 0.1, level: 0.9 } },
      { id: 'mono-acid-squelch', name: 'Acid Squelch', category: 'Bass', params: { osc1Wave: 'sawtooth', osc2Wave: 'sawtooth', osc2Semi: 0, osc2Detune: 0, oscMix: 0.1, subLevel: 0.15, noiseLevel: 0, cutoff: 280, resonance: 13.5, drive: 0.65, filterEnvAmt: 4200, filterDecay: 0.18, keyTrack: 0.25, glide: 0.05, attack: 0.003, decay: 0.25, sustain: 0.3, release: 0.08, level: 0.85 } },
      { id: 'mono-brass-lead', name: 'Ladder Brass Lead', category: 'Lead', params: { osc1Wave: 'sawtooth', osc2Wave: 'sawtooth', osc2Semi: 0, osc2Detune: 11, oscMix: 0.5, subLevel: 0.25, noiseLevel: 0.04, cutoff: 1100, resonance: 2.2, drive: 0.3, filterEnvAmt: 3600, filterDecay: 0.45, keyTrack: 0.6, glide: 0.04, attack: 0.02, decay: 0.45, sustain: 0.75, release: 0.18, level: 0.85 } },
      { id: 'mono-filter-pluck', name: 'Funky Filter Pluck', category: 'Pluck', params: { osc1Wave: 'square', osc2Wave: 'sawtooth', osc2Semi: 12, osc2Detune: -8, oscMix: 0.4, subLevel: 0.4, noiseLevel: 0.05, cutoff: 340, resonance: 6.4, drive: 0.25, filterEnvAmt: 4800, filterDecay: 0.14, keyTrack: 0.5, glide: 0, attack: 0.003, decay: 0.24, sustain: 0.12, release: 0.12, level: 0.85 } },
      { id: 'mono-triangle-sub', name: 'Warm Triangle Sub', category: 'Bass', params: { osc1Wave: 'triangle', osc2Wave: 'sine', osc2Semi: -12, osc2Detune: 3, oscMix: 0.4, subLevel: 0.55, noiseLevel: 0, cutoff: 680, resonance: 1.2, drive: 0.15, filterEnvAmt: 750, filterDecay: 0.35, keyTrack: 0.2, glide: 0.04, attack: 0.008, decay: 0.4, sustain: 0.8, release: 0.18, level: 0.9 } },
    ],
    build(ctx, out, pitch, vel, t, onEnded, rawSettings) {
      const p = normalizeParams('analog-mono', rawSettings);
      const env = ctx.createGain();
      env.connect(out);
      const baseGain = 0.28 * (0.3 + 0.7 * vel);
      const tr = createTracker(ctx, pitch, env, baseGain, rawSettings, onEnded);
      tr.setEnvelope(t, p, rawSettings);

      const f0 = midiHz(pitch);
      const sum = tr.track(ctx.createGain());
      const shaper = tr.track(ctx.createWaveShaper());
      shaper.curve = driveCurve(p.drive);
      shaper.oversample = '2x';
      const f1 = tr.track(ctx.createBiquadFilter());
      const f2 = tr.track(ctx.createBiquadFilter());
      f1.type = 'lowpass';
      f2.type = 'lowpass';
      tr.filterDetunes.push(f1, f2);

      const applyFilter = (params, when, instant) => {
        const trackOffset = (f0 - 261.63) * params.keyTrack * 1.4;
        const baseCut = safeFreq(ctx, params.cutoff + trackOffset);
        const q = Math.max(0.5, params.resonance);
        setParam(f1.Q, Math.max(0.7, q * 0.45), when, instant);
        setParam(f2.Q, q, when, instant);
        if (instant) {
          const envPeak = safeFreq(ctx, baseCut + params.filterEnvAmt * (0.4 + 0.6 * vel));
          f1.frequency.setValueAtTime(envPeak, when);
          f2.frequency.setValueAtTime(envPeak, when);
          f1.frequency.setTargetAtTime(baseCut, when, Math.max(0.008, params.filterDecay / 3));
          f2.frequency.setTargetAtTime(baseCut, when, Math.max(0.008, params.filterDecay / 3));
        } else {
          setParam(f1.frequency, baseCut, when, false, 0.02);
          setParam(f2.frequency, baseCut, when, false, 0.02);
        }
      };
      applyFilter(p, t, true);

      const osc1 = tr.tune(tr.startSource(ctx.createOscillator(), t), 1);
      osc1.type = p.osc1Wave;
      osc1.frequency.value = f0;
      const g1 = tr.track(ctx.createGain());
      g1.gain.value = 1 - p.oscMix * 0.65;
      osc1.connect(g1); g1.connect(sum);

      const ratio2 = Math.pow(2, p.osc2Semi / 12);
      const osc2 = tr.tune(tr.startSource(ctx.createOscillator(), t), ratio2);
      osc2.type = p.osc2Wave;
      osc2.frequency.value = f0 * ratio2;
      osc2.detune.value = p.osc2Detune;
      const g2 = tr.track(ctx.createGain());
      g2.gain.value = p.oscMix * 0.9;
      osc2.connect(g2); g2.connect(sum);

      const sub = tr.tune(tr.startSource(ctx.createOscillator(), t), 0.5);
      sub.type = 'square';
      sub.frequency.value = f0 * 0.5;
      const gSub = tr.track(ctx.createGain());
      gSub.gain.value = p.subLevel * 0.55;
      sub.connect(gSub); gSub.connect(sum);

      const noiseSrc = tr.startSource(ctx.createBufferSource(), t);
      noiseSrc.buffer = whiteNoiseBuffer(ctx);
      noiseSrc.loop = true;
      const gNoise = tr.track(ctx.createGain());
      gNoise.gain.value = p.noiseLevel * 0.35;
      noiseSrc.connect(gNoise); gNoise.connect(sum);

      sum.connect(shaper); shaper.connect(f1); f1.connect(f2); f2.connect(env);
      tr.bindPrimary();

      tr.voice._onUpdate = (next, when) => {
        const np = normalizeParams('analog-mono', next);
        osc1.type = np.osc1Wave;
        osc2.type = np.osc2Wave;
        const r2 = Math.pow(2, np.osc2Semi / 12);
        tr.setRatio(osc2, r2);
        setParam(osc2.frequency, midiHz(tr.voice.pitch) * r2, when, false, 0.015);
        setParam(osc2.detune, np.osc2Detune, when, false, 0.015);
        setParam(g1.gain, 1 - np.oscMix * 0.65, when, false);
        setParam(g2.gain, np.oscMix * 0.9, when, false);
        setParam(gSub.gain, np.subLevel * 0.55, when, false);
        setParam(gNoise.gain, np.noiseLevel * 0.35, when, false);
        shaper.curve = driveCurve(np.drive);
        applyFilter(np, when, false);
        tr.voice.peak = tr.computeGain(next, np);
        setParam(env.gain, tr.voice.peak * np.sustain, when, false, 0.03);
      };

      return tr.voice;
    },
  };

  // ── 2. Vintage Poly Synth (Juno-60 / Prophet inspired) ───────────────────
  const VINTAGE_POLY = {
    id: 'vintage-poly',
    name: 'Cobalt-60 Poly',
    shortName: 'Cobalt-60',
    badge: 'POLY-60 DCO',
    category: 'analog',
    faceplate: 'cobalt',
    description: '80s polyphonic DCO synth with saw + LFO-modulated PWM pulse, sub oscillator, high-pass/low-pass filters, and lush BBD stereo chorus.',
    controls: [
      range('sawLevel', 'Saw Level', 0, 1, 0.02, 0.7, '', 'Oscillators'),
      range('pulseLevel', 'PWM Pulse', 0, 1, 0.02, 0.6, '', 'Oscillators'),
      range('pulseWidth', 'Pulse Width', 0.1, 0.9, 0.02, 0.5, '', 'Oscillators'),
      range('subLevel', 'Sub Osc', 0, 1, 0.02, 0.25, '', 'Oscillators'),
      range('detune', 'Poly Detune', 0, 30, 0.5, 6, 'ct', 'Oscillators'),
      range('hpf', 'HPF', 20, 1200, 10, 40, 'Hz', 'Filter'),
      range('cutoff', 'Cutoff', 80, 16000, 10, 2200, 'Hz', 'Filter'),
      range('resonance', 'Resonance', 0.5, 14, 0.1, 1.6, 'Q', 'Filter'),
      range('filterEnvAmt', 'Filter Env', -4000, 8000, 50, 1800, 'Hz', 'Filter'),
      range('filterDecay', 'Filter Decay', 0.02, 4, 0.01, 0.6, 's', 'Filter'),
      range('lfoRate', 'LFO Rate', 0.1, 16, 0.1, 2.4, 'Hz', 'Modulation'),
      range('lfoPitch', 'LFO → Pitch', 0, 50, 0.5, 4, 'ct', 'Modulation'),
      range('lfoPwm', 'LFO → PWM', 0, 0.35, 0.01, 0.14, '', 'Modulation'),
      range('lfoCutoff', 'LFO → Cutoff', 0, 3000, 20, 0, 'Hz', 'Modulation'),
      range('chorus', 'BBD Chorus', 0, 1, 0.02, 0.45, '', 'Effects'),
      range('attack', 'Attack', 0.002, 3, 0.005, 0.04, 's', 'Envelope'),
      range('decay', 'Decay', 0.02, 4, 0.01, 0.5, 's', 'Envelope'),
      range('sustain', 'Sustain', 0, 1, 0.02, 0.78, '', 'Envelope'),
      range('release', 'Release', 0.02, 5, 0.01, 0.45, 's', 'Envelope'),
      range('level', 'Level', 0, 1, 0.02, 0.8, '', 'Output'),
    ],
    presets: [
      { id: 'poly-lush-pad', name: 'Cobalt Lush Pad', category: 'Pad', params: { sawLevel: 0.65, pulseLevel: 0.75, pulseWidth: 0.45, subLevel: 0.3, detune: 8, hpf: 90, cutoff: 1450, resonance: 1.4, filterEnvAmt: 1100, filterDecay: 1.4, lfoRate: 1.2, lfoPitch: 5, lfoPwm: 0.22, lfoCutoff: 180, chorus: 0.7, attack: 0.35, decay: 1.2, sustain: 0.85, release: 1.1, level: 0.8 } },
      { id: 'poly-80s-brass', name: '80s Poly Brass', category: 'Brass', params: { sawLevel: 0.9, pulseLevel: 0.4, pulseWidth: 0.5, subLevel: 0.2, detune: 10, hpf: 60, cutoff: 950, resonance: 2.8, filterEnvAmt: 4200, filterDecay: 0.42, lfoRate: 4.8, lfoPitch: 7, lfoPwm: 0.06, lfoCutoff: 0, chorus: 0.4, attack: 0.035, decay: 0.5, sustain: 0.75, release: 0.3, level: 0.82 } },
      { id: 'poly-pwm-strings', name: 'Dreamy PWM Strings', category: 'Strings', params: { sawLevel: 0.3, pulseLevel: 0.9, pulseWidth: 0.5, subLevel: 0.25, detune: 12, hpf: 120, cutoff: 2600, resonance: 1.1, filterEnvAmt: 900, filterDecay: 1.6, lfoRate: 0.8, lfoPitch: 4, lfoPwm: 0.3, lfoCutoff: 120, chorus: 0.85, attack: 0.45, decay: 1.0, sustain: 0.9, release: 1.3, level: 0.78 } },
      { id: 'poly-synthwave-pluck', name: 'Synthwave Pluck', category: 'Pluck', params: { sawLevel: 0.8, pulseLevel: 0.55, pulseWidth: 0.3, subLevel: 0.35, detune: 6, hpf: 80, cutoff: 520, resonance: 3.4, filterEnvAmt: 3900, filterDecay: 0.24, lfoRate: 3.0, lfoPitch: 2, lfoPwm: 0.1, lfoCutoff: 0, chorus: 0.5, attack: 0.004, decay: 0.32, sustain: 0.18, release: 0.28, level: 0.85 } },
      { id: 'poly-detuned-organ', name: 'Detuned Organ Wash', category: 'Keys', params: { sawLevel: 0.45, pulseLevel: 0.65, pulseWidth: 0.25, subLevel: 0.5, detune: 14, hpf: 50, cutoff: 3400, resonance: 1.2, filterEnvAmt: 600, filterDecay: 0.3, lfoRate: 5.5, lfoPitch: 9, lfoPwm: 0.08, lfoCutoff: 0, chorus: 0.65, attack: 0.01, decay: 0.2, sustain: 0.92, release: 0.18, level: 0.8 } },
    ],
    build(ctx, out, pitch, vel, t, onEnded, rawSettings) {
      const p = normalizeParams('vintage-poly', rawSettings);
      const env = ctx.createGain();
      const baseGain = 0.24 * (0.3 + 0.7 * vel);
      const tr = createTracker(ctx, pitch, env, baseGain, rawSettings, onEnded);
      tr.setEnvelope(t, p, rawSettings);

      const f0 = midiHz(pitch);
      const sum = tr.track(ctx.createGain());
      const saw = tr.tune(tr.startSource(ctx.createOscillator(), t), 1);
      saw.type = 'sawtooth';
      saw.frequency.value = f0;
      saw.detune.value = -p.detune * 0.5;
      const sawGain = tr.track(ctx.createGain());
      sawGain.gain.value = p.sawLevel * 0.65;
      saw.connect(sawGain); sawGain.connect(sum);

      // Feedforward PWM pulse: saw(f0) - delayed saw(f0) by pulseWidth / f0
      const pwmOsc = tr.tune(tr.startSource(ctx.createOscillator(), t), 1);
      pwmOsc.type = 'sawtooth';
      pwmOsc.frequency.value = f0;
      pwmOsc.detune.value = p.detune * 0.5;
      const pwmDelay = tr.track(ctx.createDelay(0.2));
      pwmDelay.delayTime.value = Math.max(0.0002, Math.min(0.18, p.pulseWidth / f0));
      const pwmDirect = tr.track(ctx.createGain());
      const pwmInv = tr.track(ctx.createGain());
      pwmDirect.gain.value = p.pulseLevel * 0.55;
      pwmInv.gain.value = -p.pulseLevel * 0.55;
      pwmOsc.connect(pwmDirect); pwmDirect.connect(sum);
      pwmOsc.connect(pwmDelay); pwmDelay.connect(pwmInv); pwmInv.connect(sum);

      const sub = tr.tune(tr.startSource(ctx.createOscillator(), t), 0.5);
      sub.type = 'square';
      sub.frequency.value = f0 * 0.5;
      const subGain = tr.track(ctx.createGain());
      subGain.gain.value = p.subLevel * 0.45;
      sub.connect(subGain); subGain.connect(sum);

      const hpf = tr.track(ctx.createBiquadFilter());
      hpf.type = 'highpass';
      hpf.frequency.value = safeFreq(ctx, p.hpf);
      const lpf = tr.track(ctx.createBiquadFilter());
      lpf.type = 'lowpass';
      lpf.Q.value = Math.max(0.5, p.resonance);
      tr.filterDetunes.push(lpf);

      const baseCut = safeFreq(ctx, p.cutoff);
      const peakCut = safeFreq(ctx, baseCut + p.filterEnvAmt * (0.35 + 0.65 * vel));
      lpf.frequency.setValueAtTime(peakCut, t);
      lpf.frequency.setTargetAtTime(baseCut, t, Math.max(0.008, p.filterDecay / 3));

      // LFO -> pitch, PWM, cutoff
      const lfo = tr.startSource(ctx.createOscillator(), t);
      lfo.type = 'sine';
      lfo.frequency.value = p.lfoRate;
      const lfoPitchGain = tr.track(ctx.createGain());
      lfoPitchGain.gain.value = p.lfoPitch;
      lfo.connect(lfoPitchGain);
      lfoPitchGain.connect(saw.detune);
      lfoPitchGain.connect(pwmOsc.detune);
      tr.lfoDepths.push({ node: lfoPitchGain, base: p.lfoPitch, scale: 35 });

      const lfoPwmGain = tr.track(ctx.createGain());
      lfoPwmGain.gain.value = Math.min(0.08, p.lfoPwm / Math.max(40, f0));
      lfo.connect(lfoPwmGain);
      lfoPwmGain.connect(pwmDelay.delayTime);

      const lfoCutGain = tr.track(ctx.createGain());
      lfoCutGain.gain.value = p.lfoCutoff;
      lfo.connect(lfoCutGain);
      lfoCutGain.connect(lpf.frequency);

      sum.connect(hpf); hpf.connect(lpf); lpf.connect(env);

      // Dual-tap BBD chorus post-env
      const dry = tr.track(ctx.createGain());
      dry.gain.value = 1 - p.chorus * 0.25;
      env.connect(dry); dry.connect(out);

      const chorusL = tr.track(ctx.createDelay(0.05));
      const chorusR = tr.track(ctx.createDelay(0.05));
      chorusL.delayTime.value = 0.008;
      chorusR.delayTime.value = 0.011;
      const chorusMixL = tr.track(ctx.createGain());
      const chorusMixR = tr.track(ctx.createGain());
      chorusMixL.gain.value = p.chorus * 0.55;
      chorusMixR.gain.value = p.chorus * 0.55;
      const bbdLfo = tr.startSource(ctx.createOscillator(), t);
      bbdLfo.type = 'triangle';
      bbdLfo.frequency.value = 0.55;
      const bbdDepthL = tr.track(ctx.createGain());
      const bbdDepthR = tr.track(ctx.createGain());
      bbdDepthL.gain.value = 0.0028;
      bbdDepthR.gain.value = -0.0028;
      bbdLfo.connect(bbdDepthL); bbdDepthL.connect(chorusL.delayTime);
      bbdLfo.connect(bbdDepthR); bbdDepthR.connect(chorusR.delayTime);
      env.connect(chorusL); chorusL.connect(chorusMixL); chorusMixL.connect(out);
      env.connect(chorusR); chorusR.connect(chorusMixR); chorusMixR.connect(out);

      tr.bindPrimary();

      let currentParams = p;
      tr.voice._onGlide = (hz, when, tc) => {
        setParam(pwmDelay.delayTime, Math.max(0.0002, Math.min(0.18, currentParams.pulseWidth / hz)), when, false, tc);
        setParam(lfoPwmGain.gain, Math.min(0.08, currentParams.lfoPwm / Math.max(40, hz)), when, false, tc);
      };

      tr.voice._onUpdate = (next, when) => {
        const np = normalizeParams('vintage-poly', next);
        currentParams = np;
        const hz = midiHz(tr.voice.pitch);
        setParam(sawGain.gain, np.sawLevel * 0.65, when, false);
        setParam(pwmDirect.gain, np.pulseLevel * 0.55, when, false);
        setParam(pwmInv.gain, -np.pulseLevel * 0.55, when, false);
        setParam(pwmDelay.delayTime, Math.max(0.0002, Math.min(0.18, np.pulseWidth / hz)), when, false);
        setParam(subGain.gain, np.subLevel * 0.45, when, false);
        setParam(saw.detune, -np.detune * 0.5, when, false);
        setParam(pwmOsc.detune, np.detune * 0.5, when, false);
        setParam(hpf.frequency, safeFreq(ctx, np.hpf), when, false);
        setParam(lpf.frequency, safeFreq(ctx, np.cutoff), when, false);
        setParam(lpf.Q, Math.max(0.5, np.resonance), when, false);
        setParam(lfo.frequency, np.lfoRate, when, false);
        setParam(lfoPitchGain.gain, np.lfoPitch, when, false);
        setParam(lfoPwmGain.gain, Math.min(0.08, np.lfoPwm / Math.max(40, hz)), when, false);
        setParam(lfoCutGain.gain, np.lfoCutoff, when, false);
        setParam(dry.gain, 1 - np.chorus * 0.25, when, false);
        setParam(chorusMixL.gain, np.chorus * 0.55, when, false);
        setParam(chorusMixR.gain, np.chorus * 0.55, when, false);
        tr.voice.peak = tr.computeGain(next, np);
        setParam(env.gain, tr.voice.peak * np.sustain, when, false, 0.03);
      };

      return tr.voice;
    },
  };

  // ── 3. Retro FM Synth (DX7 / YM2612 inspired) ────────────────────────────
  const RETRO_FM = {
    id: 'retro-fm',
    name: 'Crystal-7 FM',
    shortName: 'Crystal-7 FM',
    badge: 'FM-7 DIGITAL',
    category: 'digital',
    faceplate: 'teal',
    description: '3-operator phase/frequency modulation synth with switchable FM algorithms, harmonic/inharmonic ratios, per-operator decay, and bright bell harmonics.',
    controls: [
      select('algorithm', 'Algorithm', [['stack', '3→2→1 Stack'], ['parallel', '2+3→1 Dual'], ['bell', '2→1 + 3 Bell']], 'stack', 'Architecture'),
      range('ratio2', 'Op 2 Ratio', 0.5, 12, 0.25, 2, '×', 'Operators'),
      range('ratio3', 'Op 3 Ratio', 0.5, 14, 0.25, 3.5, '×', 'Operators'),
      range('index2', 'Op 2 Index', 0, 8, 0.1, 2.2, '', 'Operators'),
      range('index3', 'Op 3 Index', 0, 8, 0.1, 0.8, '', 'Operators'),
      range('modDecay2', 'Op 2 Decay', 0.02, 4, 0.01, 0.45, 's', 'Modulation'),
      range('modDecay3', 'Op 3 Decay', 0.02, 4, 0.01, 0.25, 's', 'Modulation'),
      range('modSustain', 'Mod Sustain', 0, 1, 0.02, 0.2, '', 'Modulation'),
      range('detune', 'Op Detune', 0, 25, 0.5, 2, 'ct', 'Operators'),
      range('brightness', 'Tone', 400, 18000, 100, 12000, 'Hz', 'Filter'),
      range('velToIndex', 'Vel → Index', 0, 1, 0.05, 0.7, '', 'Performance'),
      range('attack', 'Attack', 0.002, 3, 0.005, 0.004, 's', 'Envelope'),
      range('decay', 'Decay', 0.02, 4, 0.01, 1.2, 's', 'Envelope'),
      range('sustain', 'Sustain', 0, 1, 0.02, 0.35, '', 'Envelope'),
      range('release', 'Release', 0.02, 5, 0.01, 0.35, 's', 'Envelope'),
      range('level', 'Level', 0, 1, 0.02, 0.85, '', 'Output'),
    ],
    presets: [
      { id: 'fm-crystal-ep', name: 'Crystal Tine EP', category: 'Keys', params: { algorithm: 'bell', ratio2: 1, ratio3: 14, index2: 2.1, index3: 0.6, modDecay2: 0.7, modDecay3: 0.12, modSustain: 0.15, detune: 2, brightness: 13500, velToIndex: 0.8, attack: 0.003, decay: 1.6, sustain: 0.22, release: 0.35, level: 0.88 } },
      { id: 'fm-lately-bass', name: 'Lately Slap Bass', category: 'Bass', params: { algorithm: 'stack', ratio2: 1, ratio3: 2, index2: 3.4, index3: 1.8, modDecay2: 0.18, modDecay3: 0.12, modSustain: 0.08, detune: 1, brightness: 8500, velToIndex: 0.75, attack: 0.002, decay: 0.45, sustain: 0.35, release: 0.1, level: 0.9 } },
      { id: 'fm-tubular-bell', name: 'Tubular FM Bell', category: 'Bell', params: { algorithm: 'parallel', ratio2: 3.5, ratio3: 7, index2: 3.8, index3: 1.9, modDecay2: 1.5, modDecay3: 0.55, modSustain: 0.05, detune: 4, brightness: 16000, velToIndex: 0.6, attack: 0.002, decay: 2.2, sustain: 0.05, release: 0.9, level: 0.82 } },
      { id: 'fm-glass-harp', name: 'Glass Harp', category: 'Pluck', params: { algorithm: 'bell', ratio2: 3, ratio3: 6, index2: 1.6, index3: 0.9, modDecay2: 0.38, modDecay3: 0.22, modSustain: 0.1, detune: 3, brightness: 14000, velToIndex: 0.65, attack: 0.003, decay: 1.1, sustain: 0.12, release: 0.5, level: 0.82 } },
      { id: 'fm-genesis-brass', name: '16-Bit FM Brass', category: 'Brass', params: { algorithm: 'stack', ratio2: 1, ratio3: 1, index2: 2.6, index3: 1.2, modDecay2: 0.4, modDecay3: 0.25, modSustain: 0.55, detune: 5, brightness: 9500, velToIndex: 0.5, attack: 0.03, decay: 0.6, sustain: 0.78, release: 0.22, level: 0.85 } },
    ],
    build(ctx, out, pitch, vel, t, onEnded, rawSettings) {
      const p = normalizeParams('retro-fm', rawSettings);
      const env = ctx.createGain();
      env.connect(out);
      const baseGain = 0.34 * (0.3 + 0.7 * vel);
      const tr = createTracker(ctx, pitch, env, baseGain, rawSettings, onEnded);
      tr.setEnvelope(t, p, rawSettings);

      const f0 = midiHz(pitch);
      const op1 = tr.tune(tr.startSource(ctx.createOscillator(), t), 1);
      const op2 = tr.tune(tr.startSource(ctx.createOscillator(), t), p.ratio2);
      const op3 = tr.tune(tr.startSource(ctx.createOscillator(), t), p.ratio3);
      op1.type = op2.type = op3.type = 'sine';
      op1.frequency.value = f0;
      op2.frequency.value = f0 * p.ratio2;
      op3.frequency.value = f0 * p.ratio3;
      op2.detune.value = p.detune;
      op3.detune.value = -p.detune;

      // Switchable routing matrix for live algorithm updates
      const mod2to1 = tr.track(ctx.createGain());
      const mod3to2 = tr.track(ctx.createGain());
      const mod3to1 = tr.track(ctx.createGain());
      const car3toOut = tr.track(ctx.createGain());
      const g2 = tr.track(ctx.createGain());
      const g3 = tr.track(ctx.createGain());

      const tone = tr.track(ctx.createBiquadFilter());
      tone.type = 'lowpass';
      tone.frequency.value = safeFreq(ctx, p.brightness);
      tone.Q.value = 0.7;
      tr.filterDetunes.push(tone);

      op2.connect(g2);
      g2.connect(mod2to1); mod2to1.connect(op1.frequency);
      op3.connect(g3);
      g3.connect(mod3to2); mod3to2.connect(op2.frequency);
      g3.connect(mod3to1); mod3to1.connect(op1.frequency);
      op3.connect(car3toOut); car3toOut.connect(tone);
      op1.connect(tone);
      tone.connect(env);

      const applyAlgo = (algo, when, instant) => {
        setParam(mod2to1.gain, 1, when, instant);
        setParam(mod3to2.gain, algo === 'stack' ? 1 : 0, when, instant);
        setParam(mod3to1.gain, algo === 'parallel' ? 1 : 0, when, instant);
        setParam(car3toOut.gain, algo === 'bell' ? 0.35 : 0, when, instant);
      };
      applyAlgo(p.algorithm, t, true);

      const velScale = (1 - p.velToIndex) + p.velToIndex * vel;
      const peak2 = f0 * p.index2 * velScale;
      const peak3 = f0 * p.index3 * velScale;
      g2.gain.setValueAtTime(peak2, t);
      g2.gain.setTargetAtTime(peak2 * p.modSustain, t, Math.max(0.008, p.modDecay2 / 3));
      g3.gain.setValueAtTime(peak3, t);
      g3.gain.setTargetAtTime(peak3 * p.modSustain, t, Math.max(0.008, p.modDecay3 / 3));

      tr.bindPrimary();

      tr.voice._onUpdate = (next, when) => {
        const np = normalizeParams('retro-fm', next);
        const hz = midiHz(tr.voice.pitch);
        tr.setRatio(op2, np.ratio2);
        tr.setRatio(op3, np.ratio3);
        setParam(op2.frequency, hz * np.ratio2, when, false);
        setParam(op3.frequency, hz * np.ratio3, when, false);
        setParam(op2.detune, np.detune, when, false);
        setParam(op3.detune, -np.detune, when, false);
        applyAlgo(np.algorithm, when, false);
        const vScale = (1 - np.velToIndex) + np.velToIndex * vel;
        setParam(g2.gain, hz * np.index2 * vScale * np.modSustain, when, false, 0.025);
        setParam(g3.gain, hz * np.index3 * vScale * np.modSustain, when, false, 0.025);
        setParam(tone.frequency, safeFreq(ctx, np.brightness), when, false);
        tr.voice.peak = tr.computeGain(next, np);
        setParam(env.gain, tr.voice.peak * np.sustain, when, false, 0.03);
      };

      return tr.voice;
    },
  };

  // ── 4. 8-Bit Chiptune Console Synth (NES / Game Boy / C64 SID) ───────────
  const CHIPTUNE = {
    id: 'chiptune',
    name: 'Pixel-8 Chip',
    shortName: 'Pixel-8 Chip',
    badge: 'PSG-8 CHIP',
    category: 'retro',
    faceplate: 'pixel',
    description: 'Retro 8-bit console soundchip with stepped pulse duty cycles, 4-bit triangle, LFSR noise, pitch sweep, crunch quantizer, and fast chord arpeggiator.',
    controls: [
      select('channel', 'Sound Channel', [['pulse12', '12.5% Pulse'], ['pulse25', '25% Pulse'], ['pulse50', '50% Square'], ['triangle', '4-Bit Triangle'], ['noise', 'LFSR Noise']], 'pulse25', 'Chip'),
      select('arpMode', 'Arpeggiator', [['off', 'Off'], ['maj', 'Major (0-4-7)'], ['min', 'Minor (0-3-7)'], ['oct', 'Octave (0-12)'], ['fifth', 'Power (0-7-12)'], ['sus4', 'Sus4 (0-5-7)']], 'off', 'Arp'),
      range('arpRate', 'Arp Speed', 4, 60, 1, 18, 'Hz', 'Arp'),
      range('pitchSweep', 'Pitch Sweep', -24, 24, 1, 0, 'st', 'Pitch'),
      range('sweepTime', 'Sweep Time', 0.01, 0.5, 0.01, 0.06, 's', 'Pitch'),
      range('vibratoDepth', 'Vibrato', 0, 40, 1, 6, 'ct', 'Modulation'),
      range('vibratoRate', 'Vibrato Rate', 1, 12, 0.5, 6, 'Hz', 'Modulation'),
      range('crunch', 'Bit Crunch', 0, 1, 0.05, 0.25, '', 'Tone'),
      range('cutoff', 'Chip Filter', 500, 16000, 100, 9000, 'Hz', 'Tone'),
      range('attack', 'Attack', 0.002, 1.5, 0.005, 0.003, 's', 'Envelope'),
      range('decay', 'Decay', 0.02, 3, 0.01, 0.28, 's', 'Envelope'),
      range('sustain', 'Sustain', 0, 1, 0.02, 0.7, '', 'Envelope'),
      range('release', 'Release', 0.02, 2, 0.01, 0.08, 's', 'Envelope'),
      range('level', 'Level', 0, 1, 0.02, 0.8, '', 'Output'),
    ],
    presets: [
      { id: 'chip-hero-lead', name: '8-Bit Hero Lead', category: 'Lead', params: { channel: 'pulse25', arpMode: 'off', arpRate: 18, pitchSweep: 0, sweepTime: 0.05, vibratoDepth: 10, vibratoRate: 6, crunch: 0.2, cutoff: 11000, attack: 0.003, decay: 0.25, sustain: 0.78, release: 0.08, level: 0.82 } },
      { id: 'chip-gb-arp', name: 'Pocket Major Arp', category: 'Arp', params: { channel: 'pulse12', arpMode: 'maj', arpRate: 24, pitchSweep: 0, sweepTime: 0.04, vibratoDepth: 0, vibratoRate: 6, crunch: 0.35, cutoff: 10500, attack: 0.002, decay: 0.22, sustain: 0.85, release: 0.09, level: 0.8 } },
      { id: 'chip-tri-bass', name: '4-Bit Triangle Bass', category: 'Bass', params: { channel: 'triangle', arpMode: 'off', arpRate: 18, pitchSweep: 0, sweepTime: 0.04, vibratoDepth: 0, vibratoRate: 5, crunch: 0.15, cutoff: 4200, attack: 0.002, decay: 0.25, sustain: 0.85, release: 0.05, level: 0.9 } },
      { id: 'chip-sid-minor', name: 'Chip Minor Chord', category: 'Arp', params: { channel: 'pulse50', arpMode: 'min', arpRate: 30, pitchSweep: 0, sweepTime: 0.05, vibratoDepth: 6, vibratoRate: 5.5, crunch: 0.3, cutoff: 8500, attack: 0.004, decay: 0.35, sustain: 0.72, release: 0.14, level: 0.8 } },
      { id: 'chip-laser-pluck', name: 'Retro Laser Pluck', category: 'FX', params: { channel: 'pulse12', arpMode: 'oct', arpRate: 36, pitchSweep: 14, sweepTime: 0.09, vibratoDepth: 4, vibratoRate: 8, crunch: 0.45, cutoff: 9500, attack: 0.002, decay: 0.22, sustain: 0.1, release: 0.08, level: 0.82 } },
      { id: 'chip-metallic-noise', name: '8-Bit Metallic Noise', category: 'FX', params: { channel: 'noise', arpMode: 'off', arpRate: 18, pitchSweep: 7, sweepTime: 0.08, vibratoDepth: 0, vibratoRate: 6, crunch: 0.6, cutoff: 6500, attack: 0.002, decay: 0.18, sustain: 0.35, release: 0.08, level: 0.78 } },
    ],
    build(ctx, out, pitch, vel, t, onEnded, rawSettings) {
      const p = normalizeParams('chiptune', rawSettings);
      const env = ctx.createGain();
      env.connect(out);
      const baseGain = 0.26 * (0.3 + 0.7 * vel);
      const tr = createTracker(ctx, pitch, env, baseGain, rawSettings, onEnded);
      tr.setEnvelope(t, p, rawSettings);

      const f0 = midiHz(pitch);
      const cruncher = tr.track(ctx.createWaveShaper());
      cruncher.curve = crunchCurve(p.crunch);
      const filt = tr.track(ctx.createBiquadFilter());
      filt.type = 'lowpass';
      filt.frequency.value = safeFreq(ctx, p.cutoff);
      filt.Q.value = 0.8;
      tr.filterDetunes.push(filt);
      cruncher.connect(filt);
      filt.connect(env);

      let mainSrc;
      let isNoise = p.channel === 'noise';
      const setWave = (oscNode, ch) => {
        if (ch === 'pulse12') { const w = pulseWave(ctx, 0.125); if (w) oscNode.setPeriodicWave(w); else oscNode.type = 'square'; }
        else if (ch === 'pulse25') { const w = pulseWave(ctx, 0.25); if (w) oscNode.setPeriodicWave(w); else oscNode.type = 'square'; }
        else if (ch === 'pulse50') { const w = pulseWave(ctx, 0.5); if (w) oscNode.setPeriodicWave(w); else oscNode.type = 'square'; }
        else if (ch === 'triangle') { const w = nesTriangleWave(ctx); if (w) oscNode.setPeriodicWave(w); else oscNode.type = 'triangle'; }
      };

      if (isNoise) {
        mainSrc = tr.startSource(ctx.createBufferSource(), t);
        mainSrc.buffer = lfsrNoiseBuffer(ctx);
        mainSrc.loop = true;
        mainSrc.playbackRate.value = Math.max(0.15, Math.min(4, f0 / 440));
        mainSrc.connect(cruncher);
        tr.voice._onGlide = (hz, when, tc) => setParam(mainSrc.playbackRate, Math.max(0.15, Math.min(4, hz / 440)), when, false, tc);
      } else {
        mainSrc = tr.tune(tr.startSource(ctx.createOscillator(), t), 1);
        setWave(mainSrc, p.channel);
        mainSrc.frequency.value = f0;
        if (p.pitchSweep !== 0) {
          mainSrc.detune.setValueAtTime(p.pitchSweep * 100, t);
          mainSrc.detune.linearRampToValueAtTime(0, t + Math.max(0.01, p.sweepTime));
        }
        mainSrc.connect(cruncher);

        // Vibrato LFO
        const vib = tr.startSource(ctx.createOscillator(), t);
        vib.type = 'sine';
        vib.frequency.value = p.vibratoRate;
        const vibDepth = tr.track(ctx.createGain());
        vibDepth.gain.value = p.vibratoDepth;
        vib.connect(vibDepth);
        vibDepth.connect(mainSrc.detune);
        tr.lfoDepths.push({ node: vibDepth, base: p.vibratoDepth, scale: 35 });

        // Stepped chiptune arpeggiator (AudioBufferSourceNode -> detune, works in OfflineAudioContext)
        const arpSrc = tr.startSource(ctx.createBufferSource(), t);
        arpSrc.buffer = arpBuffer(ctx, p.arpMode);
        arpSrc.loop = true;
        arpSrc.playbackRate.value = p.arpRate / 16;
        const arpGain = tr.track(ctx.createGain());
        arpGain.gain.value = p.arpMode === 'off' ? 0 : 2400;
        arpSrc.connect(arpGain);
        arpGain.connect(mainSrc.detune);

        tr.voice._chipRefs = { vib, vibDepth, arpSrc, arpGain };
      }

      tr.bindPrimary();

      tr.voice._onUpdate = (next, when) => {
        const np = normalizeParams('chiptune', next);
        cruncher.curve = crunchCurve(np.crunch);
        setParam(filt.frequency, safeFreq(ctx, np.cutoff), when, false);
        if (!isNoise) {
          if (np.channel !== 'noise') setWave(mainSrc, np.channel);
          const refs = tr.voice._chipRefs;
          setParam(refs.vib.frequency, np.vibratoRate, when, false);
          setParam(refs.vibDepth.gain, np.vibratoDepth, when, false);
          setParam(refs.arpSrc.playbackRate, np.arpRate / 16, when, false);
          setParam(refs.arpGain.gain, np.arpMode === 'off' ? 0 : 2400, when, false);
        }
        tr.voice.peak = tr.computeGain(next, np);
        setParam(env.gain, tr.voice.peak * np.sustain, when, false, 0.025);
      };

      return tr.voice;
    },
  };

  // ── 5. Semi-Modular Patch Synth (MS-20 / Eurorack / West-Coast) ──────────
  const SEMI_MODULAR = {
    id: 'semi-modular',
    name: 'Patch-20 Modular',
    shortName: 'Patch-20',
    badge: 'PATCH-20 CV',
    category: 'modular',
    faceplate: 'eurorack',
    description: 'Semi-modular East/West-Coast synthesizer with dual VCOs, ring modulator, wavefolder, multimode filter, LFO, Mod Env, Sample & Hold, and patchable CV routes.',
    modSources: MOD_SOURCES,
    modTargets: MOD_TARGETS,
    defaultRoutes: DEFAULT_MOD_ROUTES,
    controls: [
      select('vco1Wave', 'VCO 1 Wave', [['sawtooth', 'Saw'], ['square', 'Square'], ['triangle', 'Triangle'], ['sine', 'Sine']], 'sawtooth', 'VCOs'),
      select('vco2Wave', 'VCO 2 Wave', [['sawtooth', 'Saw'], ['square', 'Square'], ['triangle', 'Triangle'], ['sine', 'Sine']], 'triangle', 'VCOs'),
      range('vco2Ratio', 'VCO 2 Ratio', 0.25, 8, 0.25, 2, '×', 'VCOs'),
      range('vcoMix', 'VCO Mix', 0, 1, 0.02, 0.3, '', 'VCOs'),
      range('noiseLevel', 'Noise', 0, 1, 0.02, 0, '', 'VCOs'),
      range('fold', 'Wavefolder', 0, 1, 0.02, 0.15, '', 'Waveshaper'),
      range('ringMod', 'Ring Mod', 0, 1, 0.02, 0, '', 'Waveshaper'),
      select('filterMode', 'Filter Mode', [['lowpass', 'Lowpass'], ['bandpass', 'Bandpass'], ['highpass', 'Highpass']], 'lowpass', 'Filter'),
      range('cutoff', 'Cutoff', 40, 16000, 10, 1800, 'Hz', 'Filter'),
      range('resonance', 'Resonance', 0.5, 18, 0.1, 2.8, 'Q', 'Filter'),
      select('lfoWave', 'LFO Wave', [['sine', 'Sine'], ['triangle', 'Triangle'], ['square', 'Square'], ['sawtooth', 'Saw']], 'sine', 'Modulation'),
      range('lfoRate', 'LFO / S&H Rate', 0.1, 24, 0.1, 3.2, 'Hz', 'Modulation'),
      range('modAttack', 'Mod Attack', 0.002, 3, 0.005, 0.01, 's', 'Modulation'),
      range('modDecay', 'Mod Decay', 0.02, 4, 0.01, 0.4, 's', 'Modulation'),
      range('attack', 'Attack', 0.002, 3, 0.005, 0.008, 's', 'Envelope'),
      range('decay', 'Decay', 0.02, 4, 0.01, 0.35, 's', 'Envelope'),
      range('sustain', 'Sustain', 0, 1, 0.02, 0.7, '', 'Envelope'),
      range('release', 'Release', 0.02, 5, 0.01, 0.2, 's', 'Envelope'),
      range('level', 'Level', 0, 1, 0.02, 0.8, '', 'Output'),
    ],
    presets: [
      { id: 'mod-east-coast', name: 'East-Coast Classic', category: 'Lead', params: { vco1Wave: 'sawtooth', vco2Wave: 'square', vco2Ratio: 1, vcoMix: 0.4, noiseLevel: 0, fold: 0.1, ringMod: 0, filterMode: 'lowpass', cutoff: 900, resonance: 4.5, lfoWave: 'sine', lfoRate: 4.2, modAttack: 0.005, modDecay: 0.35, attack: 0.006, decay: 0.35, sustain: 0.65, release: 0.18, level: 0.82, routes: [{ from: 'modEnv', to: 'cutoff', amount: 0.6 }, { from: 'lfo', to: 'vco1Pitch', amount: 0.03 }] } },
      { id: 'mod-west-coast', name: 'West-Coast Wavefold', category: 'Pluck', params: { vco1Wave: 'sine', vco2Wave: 'triangle', vco2Ratio: 2, vcoMix: 0.15, noiseLevel: 0, fold: 0.72, ringMod: 0.1, filterMode: 'lowpass', cutoff: 5500, resonance: 1.4, lfoWave: 'triangle', lfoRate: 2.2, modAttack: 0.004, modDecay: 0.42, attack: 0.004, decay: 0.45, sustain: 0.25, release: 0.25, level: 0.8, routes: [{ from: 'modEnv', to: 'fold', amount: 0.85 }, { from: 'lfo', to: 'vco1Fm', amount: 0.15 }] } },
      { id: 'mod-sh-scifi', name: 'S&H Sci-Fi Computer', category: 'FX', params: { vco1Wave: 'square', vco2Wave: 'sawtooth', vco2Ratio: 1.5, vcoMix: 0.35, noiseLevel: 0.08, fold: 0.25, ringMod: 0.2, filterMode: 'bandpass', cutoff: 1400, resonance: 7.5, lfoWave: 'square', lfoRate: 9.5, modAttack: 0.01, modDecay: 0.6, attack: 0.01, decay: 0.4, sustain: 0.8, release: 0.3, level: 0.8, routes: [{ from: 'sh', to: 'cutoff', amount: 0.75 }, { from: 'sh', to: 'vco1Pitch', amount: 0.35 }] } },
      { id: 'mod-ring-bell', name: 'Ring-Mod Bell', category: 'Bell', params: { vco1Wave: 'sine', vco2Wave: 'sine', vco2Ratio: 2.75, vcoMix: 0.2, noiseLevel: 0, fold: 0.2, ringMod: 0.85, filterMode: 'lowpass', cutoff: 6800, resonance: 1.6, lfoWave: 'sine', lfoRate: 5, modAttack: 0.003, modDecay: 0.55, attack: 0.003, decay: 1.4, sustain: 0.1, release: 0.7, level: 0.85, routes: [{ from: 'modEnv', to: 'vco2Pitch', amount: 0.12 }, { from: 'velocity', to: 'cutoff', amount: 0.4 }] } },
      { id: 'mod-fm-growl', name: 'Audio-Rate FM Growl', category: 'Bass', params: { vco1Wave: 'sawtooth', vco2Wave: 'sine', vco2Ratio: 0.5, vcoMix: 0.1, noiseLevel: 0, fold: 0.45, ringMod: 0.35, filterMode: 'lowpass', cutoff: 720, resonance: 6.2, lfoWave: 'sawtooth', lfoRate: 1.8, modAttack: 0.01, modDecay: 0.35, attack: 0.006, decay: 0.35, sustain: 0.75, release: 0.15, level: 0.85, routes: [{ from: 'vco2', to: 'vco1Fm', amount: 0.55 }, { from: 'modEnv', to: 'cutoff', amount: 0.5 }, { from: 'lfo', to: 'amp', amount: 0.25 }] } },
      { id: 'mod-bp-drone', name: 'Bandpass Vocal Drone', category: 'Pad', params: { vco1Wave: 'sawtooth', vco2Wave: 'sawtooth', vco2Ratio: 1.5, vcoMix: 0.5, noiseLevel: 0.12, fold: 0.3, ringMod: 0, filterMode: 'bandpass', cutoff: 1100, resonance: 5.5, lfoWave: 'triangle', lfoRate: 0.6, modAttack: 0.4, modDecay: 1.5, attack: 0.3, decay: 0.9, sustain: 0.85, release: 0.8, level: 0.82, routes: [{ from: 'lfo', to: 'cutoff', amount: 0.55 }, { from: 'keyTrack', to: 'cutoff', amount: 0.45 }] } },
    ],
    build(ctx, out, pitch, vel, t, onEnded, rawSettings) {
      const p = normalizeParams('semi-modular', rawSettings);
      const env = ctx.createGain();
      env.connect(out);
      const baseGain = 0.28 * (0.3 + 0.7 * vel);
      const tr = createTracker(ctx, pitch, env, baseGain, rawSettings, onEnded);
      tr.setEnvelope(t, p, rawSettings);

      const f0 = midiHz(pitch);

      // Audio sources: VCO 1, VCO 2, Ring Mod (VCO1 * VCO2), White Noise
      const vco1 = tr.tune(tr.startSource(ctx.createOscillator(), t), 1);
      vco1.type = p.vco1Wave;
      vco1.frequency.value = f0;
      const vco2 = tr.tune(tr.startSource(ctx.createOscillator(), t), p.vco2Ratio);
      vco2.type = p.vco2Wave;
      vco2.frequency.value = f0 * p.vco2Ratio;

      const mixSum = tr.track(ctx.createGain());
      const gVco1 = tr.track(ctx.createGain());
      const gVco2 = tr.track(ctx.createGain());
      gVco1.gain.value = 1 - p.vcoMix * 0.65;
      gVco2.gain.value = p.vcoMix * 0.9;
      vco1.connect(gVco1); gVco1.connect(mixSum);
      vco2.connect(gVco2); gVco2.connect(mixSum);

      // Ring Modulator: VCO1 multiplied by VCO2
      const ringCarrier = tr.track(ctx.createGain());
      ringCarrier.gain.value = 0;
      const ringOut = tr.track(ctx.createGain());
      ringOut.gain.value = p.ringMod * 0.8;
      vco1.connect(ringCarrier);
      vco2.connect(ringCarrier.gain);
      ringCarrier.connect(ringOut);
      ringOut.connect(mixSum);

      const noiseSrc = tr.startSource(ctx.createBufferSource(), t);
      noiseSrc.buffer = whiteNoiseBuffer(ctx);
      noiseSrc.loop = true;
      const gNoise = tr.track(ctx.createGain());
      gNoise.gain.value = p.noiseLevel * 0.35;
      noiseSrc.connect(gNoise); gNoise.connect(mixSum);

      // Wavefolder -> Multimode Filter -> AM Gain -> Amp Env
      const foldPre = tr.track(ctx.createGain());
      foldPre.gain.value = 1;
      const folder = tr.track(ctx.createWaveShaper());
      folder.curve = foldCurve(p.fold);
      folder.oversample = '2x';
      const filt = tr.track(ctx.createBiquadFilter());
      filt.type = p.filterMode;
      filt.frequency.value = safeFreq(ctx, p.cutoff);
      filt.Q.value = Math.max(0.5, p.resonance);
      tr.filterDetunes.push(filt);

      const amGain = tr.track(ctx.createGain());
      amGain.gain.value = 1;

      mixSum.connect(foldPre);
      foldPre.connect(folder);
      folder.connect(filt);
      filt.connect(amGain);
      amGain.connect(env);

      // Modulation sources: LFO, Mod Env, Sample & Hold, VCO2, Velocity, Key Track
      const lfo = tr.startSource(ctx.createOscillator(), t);
      lfo.type = p.lfoWave;
      lfo.frequency.value = p.lfoRate;

      const modEnv = tr.startSource(ctx.createConstantSource(), t);
      modEnv.offset.setValueAtTime(0, t);
      modEnv.offset.linearRampToValueAtTime(1, t + Math.max(0.002, p.modAttack));
      modEnv.offset.setTargetAtTime(0, t + Math.max(0.002, p.modAttack), Math.max(0.006, p.modDecay / 3));

      const sh = tr.startSource(ctx.createBufferSource(), t);
      sh.buffer = sampleHoldBuffer(ctx);
      sh.loop = true;
      sh.playbackRate.value = Math.max(0.1, p.lfoRate / 8);

      const velConst = tr.startSource(ctx.createConstantSource(), t);
      velConst.offset.value = vel;

      const keyConst = tr.startSource(ctx.createConstantSource(), t);
      keyConst.offset.value = Math.max(-1, Math.min(1, (pitch - 60) / 36));

      const sourceNodes = { lfo, modEnv, sh, vco2, velocity: velConst, keyTrack: keyConst };
      const targetSpecs = {
        cutoff: { param: filt.detune, scale: 4800 },
        vco1Pitch: { param: vco1.detune, scale: 1200 },
        vco2Pitch: { param: vco2.detune, scale: 1200 },
        vco1Fm: { param: vco1.frequency, scale: f0 * 3 },
        fold: { param: foldPre.gain, scale: 1.5 },
        amp: { param: amGain.gain, scale: 0.5 },
      };

      const routeNodes = new Map();
      const applyRoutes = (routes, when, instant) => {
        const activeKeys = new Set();
        for (const r of routes) {
          const key = `${r.from}->${r.to}`;
          activeKeys.add(key);
          const srcNode = sourceNodes[r.from];
          const tgt = targetSpecs[r.to];
          if (!srcNode || !tgt) continue;
          let g = routeNodes.get(key);
          if (!g) {
            g = tr.track(ctx.createGain());
            srcNode.connect(g);
            g.connect(tgt.param);
            routeNodes.set(key, g);
          }
          setParam(g.gain, r.amount * tgt.scale, when, instant, 0.015);
        }
        for (const [key, g] of routeNodes.entries()) {
          if (!activeKeys.has(key)) setParam(g.gain, 0, when, instant, 0.015);
        }
      };

      let currentParams = p;
      applyRoutes(p.routes, t, true);
      tr.bindPrimary();

      tr.voice._onGlide = (hz, when, tc) => {
        const fmRoute = routeNodes.get('vco2->vco1Fm');
        if (fmRoute) {
          const route = (currentParams.routes || []).find(r => r.from === 'vco2' && r.to === 'vco1Fm');
          if (route) setParam(fmRoute.gain, route.amount * hz * 3, when, false, tc);
        }
      };

      tr.voice._onUpdate = (next, when) => {
        const np = normalizeParams('semi-modular', next);
        currentParams = np;
        const hz = midiHz(tr.voice.pitch);
        vco1.type = np.vco1Wave;
        vco2.type = np.vco2Wave;
        tr.setRatio(vco2, np.vco2Ratio);
        setParam(vco2.frequency, hz * np.vco2Ratio, when, false);
        setParam(gVco1.gain, 1 - np.vcoMix * 0.65, when, false);
        setParam(gVco2.gain, np.vcoMix * 0.9, when, false);
        setParam(ringOut.gain, np.ringMod * 0.8, when, false);
        setParam(gNoise.gain, np.noiseLevel * 0.35, when, false);
        folder.curve = foldCurve(np.fold);
        filt.type = np.filterMode;
        setParam(filt.frequency, safeFreq(ctx, np.cutoff), when, false);
        setParam(filt.Q, Math.max(0.5, np.resonance), when, false);
        lfo.type = np.lfoWave;
        setParam(lfo.frequency, np.lfoRate, when, false);
        setParam(sh.playbackRate, Math.max(0.1, np.lfoRate / 8), when, false);
        targetSpecs.vco1Fm.scale = hz * 3;
        applyRoutes(np.routes, when, false);
        tr.voice.peak = tr.computeGain(next, np);
        setParam(env.gain, tr.voice.peak * np.sustain, when, false, 0.03);
      };

      return tr.voice;
    },
  };

  // ── Registry & Normalization ─────────────────────────────────────────────
  const REGISTRY = {
    'analog-mono': ANALOG_MONO,
    'vintage-poly': VINTAGE_POLY,
    'retro-fm': RETRO_FM,
    chiptune: CHIPTUNE,
    'semi-modular': SEMI_MODULAR,
  };
  const ORDER = ['analog-mono', 'vintage-poly', 'retro-fm', 'chiptune', 'semi-modular'];

  function get(id) {
    return Object.hasOwn(REGISTRY, id) ? REGISTRY[id] : null;
  }

  function has(id) {
    return Object.hasOwn(REGISTRY, id);
  }

  function defaults(id) {
    const engine = get(id);
    if (!engine) return {};
    const out = {};
    for (const c of engine.controls) out[c.key] = c.value;
    if (engine.defaultRoutes) out.routes = engine.defaultRoutes.map(r => ({ ...r }));
    return out;
  }

  function normalizeParams(id, raw = {}) {
    const engine = get(id);
    if (!engine) return {};
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const out = {};
    for (const c of engine.controls) {
      if (c.type === 'select') {
        const valid = c.options.map(([opt]) => opt);
        out[c.key] = valid.includes(src[c.key]) ? src[c.key] : c.value;
      } else {
        out[c.key] = clamp(src[c.key], c.min, c.max, c.value);
      }
    }
    if (id === 'semi-modular') out.routes = normalizeRoutes(src.routes);
    if (typeof src.oscToVca === 'boolean') out.oscToVca = src.oscToVca;
    if (typeof src.vcaToChannel === 'boolean') out.vcaToChannel = src.vcaToChannel;
    return out;
  }

  function list() {
    return ORDER.map((id) => {
      const e = REGISTRY[id];
      return {
        id: e.id,
        name: e.name,
        shortName: e.shortName,
        badge: e.badge || e.shortName.toUpperCase(),
        category: e.category,
        faceplate: e.faceplate,
        description: e.description,
        controls: e.controls.map(c => ({ ...c })),
        modSources: e.modSources ? e.modSources.map(s => ({ ...s })) : [],
        modTargets: e.modTargets ? e.modTargets.map(t => ({ ...t })) : [],
        defaults: defaults(id),
        presets: e.presets.map(p => ({ ...p, engine: id, params: normalizeParams(id, p.params) })),
      };
    });
  }

  function factoryPresets(engineId) {
    const ids = engineId ? (has(engineId) ? [engineId] : []) : ORDER;
    return ids.flatMap((id) => REGISTRY[id].presets.map((p) => ({
      id: p.id,
      engine: id,
      name: p.name,
      category: p.category,
      params: normalizeParams(id, p.params),
    })));
  }

  function startVoice(ctx, out, engineId, pitch, vel, t, onEnded, settings = {}) {
    const engine = get(engineId) || ANALOG_MONO;
    const voice = engine.build(ctx, out, pitch, vel, t, onEnded, settings);
    voice.engine = engine.id;
    return voice;
  }

  return {
    ENGINES: ORDER,
    MOD_SOURCES,
    MOD_TARGETS,
    list,
    get,
    has,
    defaults,
    normalizeParams,
    normalizeRoutes,
    factoryPresets,
    startVoice,
    midiHz,
  };
}));
