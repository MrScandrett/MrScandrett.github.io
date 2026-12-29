// Every sound is made here with Web Audio; there are no sound files. The switch is the one the 2D carnival keeps.
const KEY = 'carnival-sound', NOTE = (n) => 440 * 2 ** ((n - 69) / 12);
// A waltz for the rides: [tune, bass] for each bar, as MIDI notes. 0 is a rest.
const WALTZ = [[[76, 79, 84], 48], [[83, 0, 79], 43], [[74, 77, 83], 43], [[84, 0, 0], 48], [[81, 84, 89], 53], [[88, 84, 79], 48], [[77, 74, 71], 43], [[72, 0, 0], 48]];
export function createSound() {
  const Context = window.AudioContext || window.webkitAudioContext, last = {}; let muted = false, ctx = null, out, noise, beat = 0, due = 0;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch { /* private window */ }
  function wake() {
    if (!Context || muted) return false;
    if (!ctx) { ctx = new Context(); const c = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(c); c.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    return true;
  }
  const swell = (t, peak, length) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + length); g.connect(out); return g; };
  function tone(type, f1, f2, length, peak, wait = 0) { const t = ctx.currentTime + wait, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + length); o.connect(swell(t, peak, length)); o.start(t); o.stop(t + length + 0.05); }
  function hiss(type, f1, f2, length, peak, wait = 0) { const t = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + length); s.connect(f); f.connect(swell(t, peak, length)); s.start(t, Math.random() * 0.4); s.stop(t + length + 0.05); }
  const chimes = (notes, gap, length, peak) => notes.forEach((n, i) => tone('triangle', NOTE(n), NOTE(n), length, peak, i * gap));
  const SOUNDS = {
    throw: () => { hiss('bandpass', 500, 1600, 0.2, 0.18); tone('triangle', 420, 520, 0.08, 0.12); }, ringed: () => { for (const [f, p] of [[2100, 0.16], [3370, 0.09], [5100, 0.05]]) tone('sine', f, f * 0.995, 0.6, p); chimes([72, 76, 79], 0.08, 0.35, 0.16); }, miss: () => tone('sine', 190, 120, 0.18, 0.2),
    clank: (p) => { for (const f of [720, 1130, 1870, 2640]) tone('triangle', f * (0.92 + Math.random() * 0.16), f * 0.9, 0.09 + p * 0.12, 0.09 * p); hiss('bandpass', 2600, 1500, 0.05, 0.14 * p); }, thump: (p) => { tone('sine', 130, 55, 0.16, 0.4 * p); hiss('lowpass', 900, 200, 0.08, 0.2 * p); },
    tick: () => { tone('square', 1500, 700, 0.025, 0.07); hiss('highpass', 2600, 1800, 0.02, 0.12); }, spin: () => hiss('bandpass', 300, 1100, 0.5, 0.2), swing: () => hiss('bandpass', 260, 1400, 0.22, 0.28), strike: (p) => { tone('sine', 130, 38, 0.3, 0.75 * p); hiss('lowpass', 1300, 160, 0.14, 0.5 * p); tone('sine', 260, 260 + 900 * p, 0.6, 0.07, 0.05); },
    bell: () => { for (const [f, p, l] of [[880, 0.3, 2.4], [1766, 0.2, 1.9], [2650, 0.13, 1.3], [4120, 0.08, 0.8]]) tone('sine', f, f * 0.998, l, p); }, land: () => tone('sine', 110, 60, 0.12, 0.25), prize: () => chimes([67, 72, 76, 79], 0.09, 0.5, 0.18), cheer: () => { chimes([67, 72, 76, 79, 84], 0.12, 0.7, 0.2); hiss('bandpass', 900, 1500, 1.4, 0.16, 0.2); }, end: () => chimes([76, 72, 67], 0.14, 0.45, 0.14),
    board: () => chimes([72, 76, 79, 84], 0.1, 0.4, 0.16), arrive: () => chimes([79, 76, 72], 0.14, 0.45, 0.14), firework: () => { tone('sine', 95, 42, 0.5, 0.35); hiss('lowpass', 1500, 180, 0.6, 0.22); for (let i = 0; i < 5; i++) hiss('highpass', 3000, 2400, 0.03, 0.07, 0.25 + Math.random() * 0.5); }, tap: () => tone('triangle', 520, 620, 0.06, 0.1),
  };
  for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, () => wake(), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else wake(); });
  return {
    play(name, power = 1, gap = 0.04) { if (!SOUNDS[name] || !wake() || ctx.state !== 'running' || ctx.currentTime - (last[name] ?? -9) < gap) return; last[name] = ctx.currentTime; SOUNDS[name](power); },
    /** The fairground organ plays while a ride goes round. Call every frame. */
    organ(on) { if (!on || !ctx || muted || ctx.state !== 'running') { beat = 0; due = 0; return; } if (ctx.currentTime < due - 0.05) return; const [tune, bass] = WALTZ[Math.floor(beat / 3) % WALTZ.length], n = tune[beat % 3], wait = Math.max(0, due - ctx.currentTime); if (n) { tone('square', NOTE(n), NOTE(n), 0.3, 0.028, wait); tone('sine', NOTE(n + 12), NOTE(n + 12), 0.3, 0.035, wait); } if (beat % 3 === 0) tone('triangle', NOTE(bass), NOTE(bass), 0.32, 0.11, wait); else for (const c of [16, 19]) tone('triangle', NOTE(bass + c), NOTE(bass + c), 0.13, 0.035, wait); beat++; due = Math.max(due, ctx.currentTime) + 0.34; },
    get muted() { return muted; }, set muted(on) { muted = on; try { localStorage.setItem(KEY, on ? 'off' : 'on'); } catch { /* private window */ } if (on) ctx?.suspend().catch(() => {}); else wake(); },
  };
}
