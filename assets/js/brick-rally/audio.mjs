// Brick Rally procedural Web Audio engine: engine hum, tire screech, boost whoosh,
// brick clacks, countdown beeps, and lap/finish chimes with zero external audio assets.

const MUTE_KEY = 'classroomos:brick-rally:muted';

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this._muted = false;
    try {
      this._muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch { /* private mode */ }
    this.engine = null;
    this.lastBumpAt = 0;
  }

  get muted() {
    return this._muted;
  }

  setMuted(muted) {
    this._muted = !!muted;
    try {
      localStorage.setItem(MUTE_KEY, this._muted ? '1' : '0');
    } catch { /* private mode */ }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this._muted ? 0 : 0.75, this.ctx.currentTime, 0.03);
    }
    return this._muted;
  }

  toggleMute() {
    return this.setMuted(!this._muted);
  }

  unlock() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!this.ctx) {
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this._muted ? 0 : 0.75;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch {
      return null;
    }
  }

  _noiseBuffer(ctx, seconds = 1) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    return buf;
  }

  startEngine() {
    const ctx = this.unlock();
    if (!ctx || this.engine) return;
    const now = ctx.currentTime;

    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.setValueAtTime(220, now);
    engFilter.Q.value = 1.6;

    const engGain = ctx.createGain();
    engGain.gain.setValueAtTime(0.0001, now);
    engGain.connect(this.master);
    engFilter.connect(engGain);

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(55, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(110, now);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.55;
    oscA.connect(engFilter);
    oscB.connect(subGain).connect(engFilter);

    // Tire drift / offroad noise channel
    const noise = ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(ctx, 1.5);
    noise.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(1350, now);
    noiseFilter.Q.value = 2.2;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);

    noise.connect(noiseFilter).connect(noiseGain).connect(this.master);

    oscA.start(now);
    oscB.start(now);
    noise.start(now);

    this.engine = { oscA, oscB, engFilter, engGain, noise, noiseFilter, noiseGain };
  }

  updateEngine({ speed = 0, throttle = 0, boost = 0, drifting = false, slip = 0, offroad = false } = {}) {
    if (!this.engine || !this.ctx) return;
    const now = this.ctx.currentTime;
    const hidden = typeof document !== 'undefined' && document.hidden;
    if (hidden || this._muted) {
      this.engine.engGain.gain.setTargetAtTime(0.0001, now, 0.04);
      this.engine.noiseGain.gain.setTargetAtTime(0.0001, now, 0.04);
      return;
    }
    const norm = Math.min(1.3, Math.max(0, speed / 46));
    const baseHz = 55 + norm * 165 + (boost > 0 ? 55 : 0);
    this.engine.oscA.frequency.setTargetAtTime(baseHz, now, 0.06);
    this.engine.oscB.frequency.setTargetAtTime(baseHz * 2.01, now, 0.06);
    const cutoff = 210 + norm * 650 + (Math.abs(throttle) * 180) + (boost > 0 ? 500 : 0);
    this.engine.engFilter.frequency.setTargetAtTime(cutoff, now, 0.07);
    const vol = 0.032 + norm * 0.036 + (Math.abs(throttle) > 0.1 ? 0.015 : 0);
    this.engine.engGain.gain.setTargetAtTime(vol, now, 0.06);

    const screech = drifting ? Math.min(1, 0.45 + slip * 0.06) : offroad && speed > 6 ? 0.55 : slip > 7 ? Math.min(0.6, (slip - 7) * 0.08) : 0;
    this.engine.noiseFilter.frequency.setTargetAtTime(offroad ? 420 : 1500, now, 0.08);
    this.engine.noiseGain.gain.setTargetAtTime(screech > 0 ? screech * 0.055 : 0.0001, now, 0.05);
  }

  stopEngine() {
    if (!this.engine) return;
    const { oscA, oscB, noise } = this.engine;
    try { oscA.stop(); } catch {}
    try { oscB.stop(); } catch {}
    try { noise.stop(); } catch {}
    this.engine = null;
  }

  beep(freq = 440, dur = 0.12) {
    const ctx = this.unlock();
    if (!ctx || this._muted) return;
    try {
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g).connect(this.master);
      o.start(now);
      o.stop(now + dur);
    } catch { /* ignore */ }
  }

  playBoost(tier = 1) {
    const ctx = this.unlock();
    if (!ctx || this._muted) return;
    try {
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(tier >= 2 ? 260 : 200, now);
      o.frequency.exponentialRampToValueAtTime(tier >= 2 ? 820 : 620, now + 0.34);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      o.connect(g).connect(this.master);
      o.start(now);
      o.stop(now + 0.39);
      if (tier >= 2) {
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.type = 'triangle';
        o2.frequency.setValueAtTime(520, now + 0.03);
        o2.frequency.exponentialRampToValueAtTime(1040, now + 0.32);
        g2.gain.setValueAtTime(0.05, now + 0.03);
        g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        o2.connect(g2).connect(this.master);
        o2.start(now + 0.03);
        o2.stop(now + 0.35);
      }
    } catch { /* ignore */ }
  }

  playBump(intensity = 0.5) {
    const ctx = this.unlock();
    if (!ctx || this._muted) return;
    const ms = performance.now();
    if (ms - this.lastBumpAt < 120) return;
    this.lastBumpAt = ms;
    const amp = Math.max(0.15, Math.min(1, intensity));
    try {
      const now = ctx.currentTime;
      // Low thump
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(140, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      g.gain.setValueAtTime(0.12 * amp, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      o.connect(g).connect(this.master);
      o.start(now);
      o.stop(now + 0.16);
      // Plastic brick clack
      const c = ctx.createOscillator();
      const cg = ctx.createGain();
      c.type = 'square';
      c.frequency.setValueAtTime(620 + amp * 260, now);
      c.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      cg.gain.setValueAtTime(0.05 * amp, now);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      c.connect(cg).connect(this.master);
      c.start(now);
      c.stop(now + 0.055);
    } catch { /* ignore */ }
  }

  playLap(isFinal = false) {
    const ctx = this.unlock();
    if (!ctx || this._muted) return;
    const notes = isFinal ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];
    notes.forEach((f, idx) => {
      try {
        const now = ctx.currentTime + idx * 0.09;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        o.connect(g).connect(this.master);
        o.start(now);
        o.stop(now + 0.19);
      } catch { /* ignore */ }
    });
  }

  playFinish(won = false) {
    const ctx = this.unlock();
    if (!ctx || this._muted) return;
    const notes = won ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [440, 554.37, 659.25];
    notes.forEach((f, idx) => {
      try {
        const now = ctx.currentTime + idx * 0.1;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        o.connect(g).connect(this.master);
        o.start(now);
        o.stop(now + 0.3);
      } catch { /* ignore */ }
    });
  }

  playClick(kind = 'add') {
    const ctx = this.unlock();
    if (!ctx || this._muted) return;
    try {
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const f0 = kind === 'remove' ? 320 : kind === 'paint' || kind === 'fill' ? 540 : 680;
      const f1 = kind === 'remove' ? 160 : 380;
      o.frequency.setValueAtTime(f0, now);
      o.frequency.exponentialRampToValueAtTime(f1, now + 0.045);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      o.connect(g).connect(this.master);
      o.start(now);
      o.stop(now + 0.055);
    } catch { /* ignore */ }
  }

  dispose() {
    this.stopEngine();
    if (this.ctx) {
      try { this.ctx.close(); } catch {}
      this.ctx = null;
      this.master = null;
    }
  }
}
