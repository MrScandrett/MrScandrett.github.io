/* Synthesized Web Audio foley for Bridge Over Troubled Water (lesson & showcase).
 * Lazily opens an AudioContext on first user gesture and fails silently if unavailable. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BridgeAudio = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  let ctx = null;
  let muted = false;
  let lastCreakMs = 0;

  function ensureContext() {
    if (muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch (e) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, endFreq, duration, type, volume, delay) {
    const c = ensureContext();
    if (!c) return;
    const start = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume || 0.08, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function noiseBurst(duration, cutoff, volume, delay, filterType) {
    const c = ensureContext();
    if (!c) return;
    const start = c.currentTime + (delay || 0);
    const sampleCount = Math.max(1, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, sampleCount, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.4));
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.frequency.setValueAtTime(cutoff || 900, start);
    filter.Q.setValueAtTime(1.4, start);
    const gain = c.createGain();
    gain.gain.setValueAtTime(volume || 0.1, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(start);
  }

  function setMuted(value) { muted = Boolean(value); }
  function isMuted() { return muted; }

  return {
    setMuted,
    isMuted,
    placeNode() {
      tone(520, 320, 0.06, 'triangle', 0.06);
    },
    placeMember(type) {
      if (type === 'steel') {
        tone(680, 440, 0.11, 'sine', 0.075);
        tone(1020, 880, 0.08, 'triangle', 0.035, 0.01);
      } else if (type === 'cable') {
        tone(820, 560, 0.13, 'sine', 0.06);
        tone(1240, 990, 0.07, 'sine', 0.03, 0.015);
      } else if (type === 'road') {
        tone(220, 120, 0.1, 'triangle', 0.09);
        noiseBurst(0.05, 520, 0.04, 0, 'lowpass');
      } else {
        tone(340, 190, 0.08, 'triangle', 0.085);
        noiseBurst(0.04, 1100, 0.035, 0, 'bandpass');
      }
    },
    deleteMember() {
      tone(290, 130, 0.09, 'sawtooth', 0.045);
    },
    error() {
      tone(190, 150, 0.11, 'sawtooth', 0.05);
      tone(150, 120, 0.12, 'sawtooth', 0.045, 0.09);
    },
    startRun() {
      tone(320, 480, 0.12, 'triangle', 0.06);
      tone(480, 640, 0.16, 'triangle', 0.06, 0.09);
    },
    stressCreak(risk) {
      const now = Date.now();
      if (risk < 0.55 || now - lastCreakMs < Math.max(180, 540 - risk * 320)) return;
      lastCreakMs = now;
      const pitch = 95 + risk * 70;
      tone(pitch, pitch * 0.78, 0.16, 'sawtooth', Math.min(0.045, (risk - 0.5) * 0.09));
    },
    collapse() {
      noiseBurst(0.22, 1600, 0.16, 0, 'bandpass');
      tone(180, 52, 0.34, 'sawtooth', 0.11);
      noiseBurst(0.55, 650, 0.15, 0.18, 'lowpass');
    },
    arrive(stars) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (n, i) {
        tone(n, n * 1.005, 0.24, 'triangle', 0.075, i * 0.085);
      });
      if (stars >= 3) {
        tone(1318.5, 1318.5, 0.35, 'sine', 0.065, 0.38);
      }
    }
  };
}));