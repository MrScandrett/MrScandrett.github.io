/* rosetta3d/sounds.mjs: small synthesized sounds for games. No audio files, so a downloaded game needs nothing extra.
 *
 *   const sounds = createSounds();
 *   sounds.play('bell');  sounds.play('river');  sounds.play('quiet');   // river keeps going until quiet
 *   sounds.muted = true;                                                 // remembered on this device
 *
 * Browsers hold sound back until someone clicks or presses a key; short sounds asked for before that are dropped, not saved up. */
export const SOUNDS = {
  bell: 'Bell', splash: 'Splash', knock: 'Wooden knock', wolf: 'Wolf', goat: 'Goat', rustle: 'Rustling leaves', chime: 'Success chime',
  river: 'River and birds (keeps playing)', quiet: 'Stop the river',
};
const KEY = 'classroomos:game-sound';

export function createSounds() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  let ctx = null, out = null, noise = null, loop = null, muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch { /* private window */ }

  function wake() {
    if (!Context || muted) return false;
    if (!ctx) {
      ctx = new Context(); out = ctx.createGain(); out.gain.value = 0.6; out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    return true;
  }
  /* A gain that swells to `peak` and dies away: [node, when it ends]. */
  function swell(at, peak, attack, length) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    g.connect(out); return g;
  }
  function tone(type, notes, at, peak, attack, length, through) {
    const o = ctx.createOscillator(); o.type = type; notes.forEach(([t, f], i) => (i ? o.frequency.exponentialRampToValueAtTime(f, at + t) : o.frequency.setValueAtTime(f, at)));
    const g = swell(at, peak, attack, length); if (through) { o.connect(through); through.connect(g); } else o.connect(g);
    o.start(at); o.stop(at + length + 0.05); return o;
  }
  const filter = (type, frequency, Q = 1) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = Q; return f; };
  function hiss(at, type, from, to, peak, length) {
    const s = ctx.createBufferSource(), f = filter(type, from, 0.8); s.buffer = noise; f.frequency.exponentialRampToValueAtTime(to, at + length);
    s.connect(f); f.connect(swell(at, peak, 0.02, length)); s.start(at, Math.random()); s.stop(at + length + 0.05);
  }
  const wobble = (param, rate, depth, at, length) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(at); if (length) o.stop(at + length); return o; };
  const once = {
    bell: (t) => [1, 2.01, 2.42, 3.02, 4.2].forEach((k, i) => tone('sine', [[0, 520 * k]], t, 0.22 / (i + 1), 0.005, 1.8 / (1 + i * 0.4))),
    splash: (t) => { hiss(t, 'bandpass', 1100, 320, 0.3, 0.5); hiss(t + 0.18, 'bandpass', 700, 240, 0.18, 0.6); },
    knock: (t) => [0, 0.13].forEach((d) => { tone('triangle', [[0, 190], [0.09, 85]], t + d, 0.35, 0.004, 0.16); hiss(t + d, 'lowpass', 900, 200, 0.12, 0.08); }),
    wolf: (t) => { const o = tone('sawtooth', [[0, 190], [0.35, 400], [0.9, 385], [1.4, 240]], t, 0.2, 0.25, 1.5, filter('lowpass', 800, 2)); wobble(o.frequency, 5, 6, t, 1.6); },
    goat: (t) => { const o = tone('sawtooth', [[0, 390], [0.12, 440], [0.6, 340]], t, 0.24, 0.04, 0.65, filter('bandpass', 1150, 1.6)); wobble(o.frequency, 11, 34, t, 0.7); },
    rustle: (t) => [0, 0.09, 0.2].forEach((d) => hiss(t + d, 'highpass', 2600, 3800, 0.1, 0.1)),
    chime: (t) => [523, 659, 784, 1047].forEach((f, i) => { tone('sine', [[0, f]], t + i * 0.13, 0.2, 0.01, 0.9); tone('sine', [[0, f * 2]], t + i * 0.13, 0.05, 0.01, 0.6); }),
  };
  function bird() {
    const t = ctx.currentTime + 0.05, f = 2100 + Math.random() * 1300, n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) tone('sine', [[0, f], [0.05, f * 1.25], [0.11, f * 0.92]], t + i * 0.17, 0.025, 0.015, 0.13);
  }
  function flow() {
    const s = ctx.createBufferSource(), low = filter('lowpass', 420, 0.4), high = filter('bandpass', 1300, 0.5), trickle = ctx.createGain(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = noise; s.loop = true; trickle.gain.value = 0.16; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 2);
    s.connect(low); s.connect(high); low.connect(g); high.connect(trickle); trickle.connect(g); g.connect(out); s.start();
    const parts = [s, wobble(low.frequency, 0.13, 130, t), wobble(trickle.gain, 0.31, 0.07, t)];
    const timer = setInterval(() => { if (ctx.state === 'running' && Math.random() < 0.45) bird(); }, 2600);
    return () => { clearInterval(timer); g.disconnect(); parts.forEach((p) => p.stop()); };
  }
  let wanted = false;   // the river was asked for, even if muted just now
  const start = () => { if (wanted && !loop && wake()) loop = flow(); }, stop = () => { loop?.(); loop = null; };

  const nudge = () => { if (ctx || wanted) { wake(); start(); } };
  if (globalThis.document && Context) {
    for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, nudge, { capture: true, passive: true });
    // The same switch in another frame or tab of the site.
    globalThis.addEventListener('storage', (e) => { if (e.key === KEY) { muted = e.newValue === 'off'; if (muted) { stop(); ctx?.suspend().catch(() => {}); } } });
    document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else nudge(); });
  }
  return {
    play(name) {
      if (name === 'river') { wanted = true; start(); return; }
      if (name === 'quiet') { wanted = false; stop(); return; }
      if (Object.hasOwn(once, name) && wake() && ctx.state === 'running') once[name](ctx.currentTime + 0.01);
    },
    get muted() { return muted; },
    set muted(on) {
      muted = !!on; try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch { /* private window */ }
      if (muted) { stop(); ctx?.suspend().catch(() => {}); } else { wake(); start(); }
    },
  };
}
