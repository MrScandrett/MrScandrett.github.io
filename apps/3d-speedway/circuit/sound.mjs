// Every sound is made here with Web Audio; there are no sound files. The switch is shared with the site's other games.
const KEY = 'classroomos:game-sound';

export function createSound() {
  const Context = window.AudioContext || window.webkitAudioContext;
  let muted = false, ctx = null, out, noise, parts = null, playing = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch { /* private window */ }

  function filter(type, f, q = 1) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }
  function gain(v = 0, to = out) { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }
  function hum(type, to) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = 50; o.connect(to); o.start(); return o; }
  function hiss(f, to) { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(f); f.connect(to); s.start(); return f; }
  function wake() {
    if (!Context || muted) return false;
    if (!ctx) {
      ctx = new Context(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const engine = gain(0), tone = filter('lowpass', 600, 1.2); tone.connect(engine); const half = gain(0.5, tone);
      const other = gain(0), pan = ctx.createStereoPanner?.(), otherTone = filter('lowpass', 900); if (pan) { other.disconnect(); other.connect(pan); pan.connect(out); } otherTone.connect(other);
      const wind = gain(0), squeal = gain(0), rain = gain(0), crowd = gain(0);
      parts = { engine, tone, low: hum('sawtooth', tone), sub: hum('square', half), other, pan, otherTone, rival: hum('sawtooth', otherTone), wind, windTone: hiss(filter('bandpass', 500, 0.6), wind), squeal, squealTone: hiss(filter('bandpass', 1150, 9), squeal), rain, r: hiss(filter('highpass', 1800, 0.4), rain), crowd, c: hiss(filter('bandpass', 750, 0.7), crowd) };
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    return true;
  }
  const to = (param, v, t = 0.05) => param.setTargetAtTime(v, ctx.currentTime, t);
  function blip(f, length, peak, type = 'sine') { if (!wake() || ctx.state !== 'running') return; const t = ctx.currentTime, g = ctx.createGain(), o = ctx.createOscillator(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + length); }
  for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, () => wake(), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else wake(); });

  return {
    get muted() { return muted; },
    set muted(on) { muted = on; try { localStorage.setItem(KEY, on ? 'off' : 'on'); } catch { /* private window */ } if (on) ctx?.suspend().catch(() => {}); else wake(); },
    play(on) { playing = on; if (ctx) to(out.gain, on ? 0.55 : 0, 0.12); },
    beep: (high) => blip(high ? 1040 : 520, high ? 0.7 : 0.25, 0.22, 'triangle'),
    thud: (hard) => { blip(70, 0.25, Math.min(0.5, 0.12 + hard * 0.04), 'square'); blip(140, 0.12, 0.15, 'triangle'); },
    chime: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.8, 0.18), i * 120)),
    /** Called every frame with how the car is moving. */
    update({ revs = 0, gas = 0, speed = 0, slide = 0, wet = false, cheer = 0, rival = null }) {
      if (!ctx || ctx.state !== 'running') return;
      to(out.gain, playing ? 0.55 : 0, 0.12);
      const f = 42 + revs * 118; to(parts.low.frequency, f, 0.03); to(parts.sub.frequency, f / 2, 0.03); to(parts.tone.frequency, 260 + revs * 900 + gas * 900); to(parts.engine.gain, 0.1 + gas * 0.1 + revs * 0.05);
      to(parts.wind.gain, Math.min(0.28, (speed / 64) ** 2 * 0.3)); to(parts.windTone.frequency, 350 + speed * 12);
      to(parts.squeal.gain, slide * (wet ? 0.06 : 0.5)); to(parts.squealTone.frequency, 950 + slide * 350 + Math.random() * 60); to(parts.rain.gain, wet ? 0.05 : 0, 0.5); to(parts.crowd.gain, cheer * 0.22, 0.4);
      if (rival) { to(parts.rival.frequency, 50 + rival.speed * 2.1 + rival.closing * 0.6, 0.06); to(parts.other.gain, 0.16 / (1 + (rival.far / 7) ** 2)); if (parts.pan) to(parts.pan.pan, rival.side); } else to(parts.other.gain, 0);
    },
  };
}
