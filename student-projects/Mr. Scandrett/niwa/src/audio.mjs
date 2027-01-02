import { soundscape } from './soundscape.mjs';
/* audio.mjs: every sound is made in code. The koto strings come from koto.mjs's string model; the rest is filtered noise and bells. */
import { STRINGS, hz, pluck } from './koto.mjs';

export function createAudio(on = true) {
  let ctx = null, out = null, room = null, noise = null, rake = null, nature = null, echo = null, wanted = on; const voices = new Map();
  const make = () => {
    if (ctx || !wanted) return ctx; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.85; const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.ratio.value = 8; out.connect(limit).connect(ctx.destination);
    // A wooden room with the garden open on one side.
    const rate = ctx.sampleRate, n = Math.round(rate * 1.5), ir = ctx.createBuffer(2, n, rate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * 0.42; d[i] = low * Math.exp(-i / rate * 4.2) * 0.5; } }
    room = ctx.createConvolver(); room.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.3; room.connect(wet).connect(out);
    noise = ctx.createBuffer(1, rate * 2, rate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const bed = (type, f, q) => { const s = ctx.createBufferSource(), a = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; a.type = type; a.frequency.value = f; a.Q.value = q; g.gain.value = 0; s.connect(a).connect(g).connect(out); s.start(0, Math.random()); return { g: g.gain, f: a.frequency }; };
    rake = bed('bandpass', 2600, 0.55); nature = soundscape(ctx,out);
    echo = ctx.createDelay(1); echo.delayTime.value = 0.59;
    const tail = ctx.createGain(), dark = ctx.createBiquadFilter();
    tail.gain.value = 0.32; dark.frequency.value = 1850;
    echo.connect(dark).connect(tail); tail.connect(echo); tail.connect(room);
    nature.pump();
    setInterval(() => { if (wanted && ctx.state==='running') nature.pump(); },1000);
    return ctx;
  };
  const voice = (k) => { if (!voices.has(k)) { const x = pluck(hz(STRINGS[k - 1].midi), { rate: ctx.sampleRate, seconds: 3.6, vel: 0.8, seed: 7 }), b = ctx.createBuffer(1, x.length, ctx.sampleRate); b.copyToChannel(x, 0); voices.set(k, b); } return voices.get(k); };
  const tone = (f, at, long, loud, type = 'sine', to = out) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + long); o.connect(g); g.connect(to); o.start(at); o.stop(at + long + 0.05); return o; };
  const puff = (at, long, loud, f, q = 0.8, type = 'bandpass') => { const s = ctx.createBufferSource(), a = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; a.type = type; a.frequency.value = f; a.Q.value = q; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + Math.min(0.02, long / 4)); g.gain.exponentialRampToValueAtTime(0.0001, at + long); s.connect(a).connect(g).connect(out); s.start(at, Math.random()); s.stop(at + long + 0.05); };
  const live = () => wanted && make() && ctx.state !== 'closed';
  const api = {
    get on() { return wanted; }, get now() { return ctx ? ctx.currentTime : 0; }, get ready() { return !!ctx && ctx.state === 'running'; },
    wake() { if (!live()) return; if (ctx.state === 'suspended') ctx.resume(); if (voices.size < 13) { let k = 1; const next = () => { if (k > 13 || !ctx) return; voice(k++); setTimeout(next, 25); }; setTimeout(next, 200); } },
    set(v) { wanted = v; if (v) { api.wake(); ctx?.resume(); } else ctx?.suspend(); },
    /* `when` is seconds from now. bend: semitones the left hand adds, after `rise` seconds. */
    pluck(string, { vel = 0.7, when = 0, bend = 0, rise = 0, dream = false } = {}) {
      if (!live()) return; const at = ctx.currentTime + when, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner?.(); s.buffer = voice(string);
      f.type = 'lowpass'; f.frequency.value = 1400 + 9000 * vel * vel; g.gain.value = 0.16 + 0.75 * vel;
      if (dream) {
        // A felt-soft attack, slight tape drift and an octave that blooms behind the pick.
        f.frequency.value = 1050+vel*1500;
        g.gain.setValueAtTime(0,at); g.gain.linearRampToValueAtTime(0.42*vel,at+0.028);
        s.detune.setValueAtTime(-3,at); s.detune.linearRampToValueAtTime(3,at+1.3);
        s.detune.linearRampToValueAtTime(-2,at+3.5);
        const halo=ctx.createOscillator(), swell=ctx.createGain();
        halo.frequency.value=hz(STRINGS[string-1].midi)*2.001;
        swell.gain.setValueAtTime(0,at); swell.gain.linearRampToValueAtTime(0.062,at+0.4);
        swell.gain.exponentialRampToValueAtTime(0.0001,at+3.5);
        halo.connect(swell).connect(g); halo.start(at); halo.stop(at+3.6);
        g.connect(echo);
        s.onended=()=>{ try { halo.stop(); } catch {} };
      }
      if (bend) { const to = 100 * bend; if (rise) { s.detune.setValueAtTime(0, at + rise); s.detune.linearRampToValueAtTime(to, at + rise + 0.16); s.detune.linearRampToValueAtTime(0, at + rise + 0.75); } else s.detune.setValueAtTime(to, at); }
      s.connect(f).connect(g); if (p) { p.pan.value = (string - 7) / 16; g.connect(p); p.connect(out); p.connect(room); } else { g.connect(out); g.connect(room); } s.start(at); return { stop: () => { try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); s.stop(ctx.currentTime + 0.3); } catch { /* already over */ } } };
    },
    /* The wind bell: when something needs you. */
    bell(times = 1) { if (!live()) return; for (let i = 0; i < times; i++) { const t = ctx.currentTime + i * 0.42; for (const [k, v, l] of [[1, 0.13, 2.6], [2.76, 0.06, 1.5], [5.4, 0.03, 0.7]]) tone(2150 * k * (i % 2 ? 1.06 : 1), t, l, v, 'sine', room); tone(2150, t, 1.4, 0.05); } },
    knock() { if (!live()) return; const t = ctx.currentTime; tone(410, t, 0.14, 0.16); tone(830, t, 0.07, 0.07); puff(t, 0.05, 0.1, 900); },
    /* A modem saying hello to another modem. */
    modem() { if (!live()) return; const t = ctx.currentTime; for (let i = 0; i < 7; i++) { tone(697 + (i * 83) % 245, t + i * 0.09, 0.07, 0.02); tone(1209 + (i * 131) % 268, t + i * 0.09, 0.07, 0.02); } tone(2100, t + 0.95, 0.5, 0.018); tone(1200, t + 1.5, 0.3, 0.018); for (let i = 0; i < 12; i++) tone(980 + (i % 3) * 320, t + 1.85 + i * 0.05, 0.05, 0.014, 'square'); puff(t + 2.4, 0.9, 0.035, 2300, 0.5); },
    snip() { if (!live()) return; const t = ctx.currentTime; puff(t, 0.05, 0.16, 5200, 2); puff(t + 0.075, 0.045, 0.2, 6800, 2); },
    pour() { if (!live()) return; const t = ctx.currentTime; for (let i = 0; i < 26; i++) { const at = t + i * 0.05 + Math.random() * 0.04; tone(500 + Math.random() * 900, at, 0.06, 0.02); } puff(t, 1.4, 0.06, 1500, 0.5); },
    paper(loud = 0.12) { if (!live()) return; const t = ctx.currentTime; puff(t, 0.16, loud, 3800, 0.6); puff(t + 0.1, 0.12, loud * 0.7, 5200, 0.8); },
    shatter() { if (!live()) return; const t = ctx.currentTime; puff(t, 0.3, 0.3, 4200, 0.7); for (let i = 0; i < 16; i++) tone(1500 + Math.random() * 4200, t + Math.random() ** 2 * 0.45, 0.1 + Math.random() * 0.25, 0.05, 'triangle', room); },
    clink() { if (!live()) return; const t = ctx.currentTime; for (const k of [1, 2.3, 3.9]) tone(1720 * k, t, 0.35 / k, 0.07 / k, 'sine', room); },
    chime(steps = [5, 7, 8, 9]) { steps.forEach((s, i) => api.pluck(s, { vel: 0.45, when: i * 0.13 })); },
    motor(run) { if (!live()) return; if (run && !api.hum) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 190; g.gain.value = 0.018; o.connect(g).connect(out); o.start(); const l = setInterval(() => o.frequency.setTargetAtTime(150 + Math.random() * 190, ctx.currentTime, 0.02), 130); api.hum = { o, l }; } else if (!run && api.hum) { clearInterval(api.hum.l); api.hum.o.stop(); api.hum = null; } },
    /* Sand under the rake: louder and brighter the faster it moves (metres a second). */
    rake(speed) { if (!ctx) return; rake.g.setTargetAtTime(Math.min(0.2, speed * 0.1), ctx.currentTime, 0.05); rake.f.setTargetAtTime(1900 + Math.min(2600, speed * 1300), ctx.currentTime, 0.08); },
    step(hard) { if (live()) puff(ctx.currentTime, 0.09, 0.045, hard ? 480 : 2100, 0.7); },
    air(dt, weather) { if (wanted) nature?.update(weather); },
  };
  return api;
}
