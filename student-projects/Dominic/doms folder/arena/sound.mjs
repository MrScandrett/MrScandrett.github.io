// Every sound is made here with Web Audio; there are no sound files. The switch is shared with the site's other games.
const KEY = 'classroomos:game-sound';
export function createSound() {
  const Context = window.AudioContext || window.webkitAudioContext, last = {}; let muted = false, ctx = null, out, noise;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch { /* private window */ }
  function wake() {
    if (!Context || muted) return false;
    if (!ctx) { ctx = new Context(); const c = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.55; out.connect(c); c.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    return true;
  }
  const swell = (t, peak, attack, length) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + length); g.connect(out); return g; };
  function tone(type, f1, f2, length, peak, wait = 0, attack = 0.008, low = 0) { const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = swell(t, peak, attack, length); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + length); if (low) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; o.connect(f); f.connect(g); } else o.connect(g); o.start(t); o.stop(t + length + 0.05); }
  function hiss(type, f1, f2, length, peak, wait = 0) { const t = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + length); s.connect(f); f.connect(swell(t, peak, 0.012, length)); s.start(t, Math.random()); s.stop(t + length + 0.05); }
  const SOUNDS = {   // the first four follow the notes in Dom's playSound()
    tail: () => { tone('triangle', 300, 50, 0.22, 0.25); hiss('bandpass', 500, 1800, 0.25, 0.22); }, slam: () => { tone('sine', 150, 28, 0.55, 0.8); hiss('lowpass', 700, 90, 0.5, 0.5); },
    hit: () => { tone('square', 150, 40, 0.12, 0.16, 0, 0.004, 900); hiss('lowpass', 1400, 200, 0.1, 0.2); }, beam: () => { tone('sawtooth', 800, 200, 0.75, 0.13, 0, 0.03, 2200); tone('sawtooth', 404, 98, 0.75, 0.12, 0, 0.03, 1500); },
    big: () => { tone('sawtooth', 420, 90, 1.5, 0.25, 0, 0.1, 1500); tone('square', 104, 52, 1.5, 0.16, 0, 0.1, 500); hiss('bandpass', 900, 300, 1.4, 0.2); }, snap: () => { hiss('highpass', 2400, 1200, 0.07, 0.22); tone('square', 220, 90, 0.08, 0.12, 0, 0.003, 1200); },
    shatter: () => { hiss('lowpass', 2600, 160, 0.8, 0.45); tone('sine', 90, 34, 0.5, 0.4); for (let i = 0; i < 4; i++) hiss('bandpass', 2600 - i * 300, 1500, 0.09, 0.12, 0.08 + i * 0.07); }, thud: () => tone('sine', 100, 40, 0.22, 0.32),
    roar: () => { tone('sawtooth', 70, 150, 0.5, 0.4, 0, 0.12, 700); tone('sawtooth', 152, 48, 1.3, 0.45, 0.4, 0.05, 620); hiss('bandpass', 420, 200, 1.6, 0.35); }, charge: () => tone('sawtooth', 70, 640, 1, 0.14, 0, 0.5, 1400),
    sparks: () => [880, 1320].forEach((f, i) => tone('sine', f, f, 0.3, 0.12, i * 0.07)), win: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.7, 0.2, i * 0.13)), lose: () => [330, 262, 196].forEach((f, i) => tone('triangle', f, f * 0.97, 0.7, 0.2, i * 0.22)), pick: () => tone('triangle', 200, 420, 0.13, 0.2),
  };
  for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, () => wake(), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else wake(); });
  return {
    play(name, gap = 0.06) { if (!wake() || ctx.state !== 'running' || ctx.currentTime - (last[name] ?? -9) < gap) return; last[name] = ctx.currentTime; SOUNDS[name]?.(); },
    get muted() { return muted; }, set muted(on) { muted = on; try { localStorage.setItem(KEY, on ? 'off' : 'on'); } catch { /* private window */ } if (on) ctx?.suspend().catch(() => {}); else wake(); },
  };
}
