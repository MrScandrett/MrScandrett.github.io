import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const DSP = createRequire(import.meta.url)('../assets/js/kaleido-dsp.js');
const TAU = Math.PI * 2, rate = 48000;

/** Plays a sound through the unit; the settings are the algorithm's own unless given. */
function play(settings, sound, seconds = 2, at = rate) {
  const unit = new DSP.Processor(at, { bType: 0, aMix: 100, ...settings }), n = Math.round(seconds * at);
  const input = Float32Array.from({ length: n }, (_, i) => sound(i / at, i)), l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i += 128) unit.process(input.subarray(i, i + 128), null, l.subarray(i, i + 128), r.subarray(i, i + 128), Math.min(128, n - i));
  return { l, r, input, unit };
}
function amount(x, hz, from = 1, to = 2, at = rate) {
  let a = 0, b = 0; const s = Math.round(from * at), e = Math.round(to * at);
  for (let i = s; i < e; i++) { const w = .5 - .5 * Math.cos(TAU * (i - s) / (e - s)); a += w * x[i] * Math.cos(TAU * hz * i / at); b += w * x[i] * Math.sin(TAU * hz * i / at); }
  return 4 * Math.hypot(a, b) / (e - s);
}
const rms = (x, from, to) => { let s = 0; const a = Math.round(from * rate), b = Math.round(to * rate); for (let i = a; i < b; i++) s += x[i] ** 2; return Math.sqrt(s / (b - a)); };
const sine = hz => t => .5 * Math.sin(TAU * hz * t);
const reed = hz => t => { let x = 0; for (let n = 1; n < 9; n++) x += Math.sin(TAU * hz * n * t) / n; return .25 * x; };
let seed = 1; const noise = () => { seed = seed * 16807 % 2147483647; return seed / 1073741823.5 - 1; };

test('settings are limited by the algorithm that is running', () => {
  const p = DSP.normalize({ aType: 1, a1: 999, a5: -4, bType: 'x', lfoTo: 3.4, level: null });
  assert.equal(p.a1, 24); assert.equal(p.a5, 0); assert.equal(p.bType, 5); assert.equal(p.lfoTo, 3); assert.equal(p.level, 0);
  assert.deepEqual(DSP.normalize(p), p);
  assert.equal(DSP.load(p, 'a', 5).a2, 4, 'a new algorithm starts at its own usual settings');
  for (const a of DSP.ALGORITHMS) for (const c of a.controls) assert.ok(c.value >= c.min && c.value <= c.max && (!c.log || c.min > 0), `${a.name} ${c.label}`);
});
test('both engines off, or no mix, is the sound untouched', () => {
  for (const s of [{ aType: 0 }, { aType: 5, aMix: 0 }, { aType: 0, route: 1 }]) {
    const { l, input } = play(s, noise, .2);
    for (let i = 0; i < l.length; i++) assert.ok(Math.abs(l[i] - input[i]) < 1e-6);
  }
});
test('Pitch Twins lands on the notes it is asked for', () => {
  for (const at of [44100, 48000, 96000]) for (const [st, hz] of [[12, 440], [7, 329.63], [-5, 164.81], [-12, 110], [24, 880]]) {
    const { l } = play({ aType: 1, a1: st, a2: st, a3: 0, a4: 0, a5: 0 }, sine(220), 2, at);
    assert.ok(amount(l, hz, 1, 2, at) > .46, `${st} st at ${at}: ${amount(l, hz, 1, 2, at)}`);
    assert.ok(amount(l, 220, 1, 2, at) < .02, 'none of the first note is left');
  }
});
test('Pitch Twins splits left and right, and its echoes climb', () => {
  const { l, r } = play({ aType: 1, a1: 12, a2: -12, a3: 0, a4: 0, a5: 0, a6: 100 }, sine(220));
  assert.ok(amount(l, 440) > .45 && amount(l, 110) < .01 && amount(r, 110) > .45);
  const up = play({ aType: 1, a1: 12, a2: 12, a3: 300, a4: 300, a5: 80 }, t => t < .2 ? .5 * Math.sin(TAU * 220 * t) : 0, 1.6).l;
  assert.ok(amount(up, 440, .3, .5) > .3 && amount(up, 880, .6, .8) > .2 && amount(up, 1760, .95, 1.1) > .1);
});
test('Micro Shift makes one copy sharp and one flat', () => {
  const { l, r } = play({ aType: 2, a1: 50, a2: 50, a5: 100, a6: 20000 }, sine(440), 3);
  assert.ok(amount(l, 440 * 2 ** (50 / 1200), 1, 3) > .45 && amount(r, 440 * 2 ** (-50 / 1200), 1, 3) > .45);
});
test('Key Harmony chooses major or minor thirds from the key', () => {
  for (const [hz, third] of [[261.63, 329.63], [293.66, 349.23], [329.63, 392], [392, 493.88]]) {
    const { l, unit } = play({ aType: 3, a1: 0, a2: 0, a3: 2, a4: 2, a5: 5, a6: 0 }, reed(hz));
    assert.ok(Math.abs(unit.engines[0].heard - (69 + 12 * Math.log2(hz / 440))) < .1, `hears ${hz}`);
    assert.ok(amount(l, third, 1, 2) > .15, `${hz} to ${third}: ${amount(l, third, 1, 2)}`);
  }
  assert.equal(DSP.interval(64, -2, 0, 0), -4, 'a third below E in C is C');
  assert.equal(DSP.interval(60, 7, 0, 0), 12);
  assert.equal(DSP.nearest(61.2, 0, 0), 62);
});
test('Reverse Shards plays a rising glide falling', () => {
  // One grain read backwards at the same speed: the glide 300 to 900 Hz comes out going down inside each grain.
  const { l } = play({ aType: 4, a1: 0, a2: 0, a3: 800, a4: 0, a5: 20000 }, t => .5 * Math.sin(TAU * (300 * t + 150 * t * t)), 3);
  const pitch = (from, n = 2000) => { let c = 0; for (let i = from; i < from + n; i++) if (l[i - 1] <= 0 && l[i] > 0) c++; return c * rate / n; };
  const mid = 2 * .8 * rate + .4 * rate;            // the middle of the third grain, where only that one is heard
  assert.ok(pitch(mid - 4000) > pitch(mid + 4000) + 25);
});
test('Halo Reverb lasts as long as its decay says and stays bounded', () => {
  const hit = (t, i) => i < 400 ? noise() * .8 : 0;
  const { l, r } = play({ aType: 5, a1: 60, a2: 2, a3: 0, a5: 20000, a6: 0 }, hit, 3);
  const slope = 20 * Math.log10(rms(l, .4, .6) / rms(l, 1.4, 1.6));
  assert.ok(Math.abs(slope - 30) < 5, `drops ${slope} dB in a second`);
  let same = 0, power = 0; for (let i = 20000; i < 60000; i++) { same += l[i] * r[i]; power += l[i] ** 2; }
  assert.ok(Math.abs(same / power) < .3, 'left and right are different');
  for (const step of [-12, -7, -1, 0, 1, 5, 12]) {
    const wash = play({ aType: 5, a1: 100, a2: 30, a3: 100, a4: step, a5: 20000 }, () => noise() * .9, 16).l;
    assert.ok(rms(wash, 14, 16) < 1 && rms(wash, 14, 16) < 1.5 * rms(wash, 7, 9), `full shimmer settles at ${step} st: ${rms(wash, 7, 9)}, ${rms(wash, 14, 16)}`);
  }
});
test('Halo shimmer adds the octave', () => {
  const level = s => { const { l } = play({ aType: 5, a2: 6, a3: s, a4: 12, a5: 20000 }, t => t < 1 ? .5 * Math.sin(TAU * 330 * t) : 0, 3); return amount(l, 660, 1.5, 2.5); };
  assert.ok(level(80) > 20 * level(0));
});
test('Band Echoes go from low to high', () => {
  const { l } = play({ aType: 6, a1: 1600, a2: 200, a3: 5000, a4: 4, a5: 0, a6: 0 }, (t, i) => i < 10 ? 1 : 0, 2);
  const early = l.slice(9600, 14400), late = l.slice(76800, 81600);
  const turns = x => x.reduce((n, v, i) => n + (i && x[i - 1] <= 0 && v > 0 ? 1 : 0), 0);
  assert.ok(turns(late) > 5 * turns(early));
});
test('Swirl moves, in every type', () => {
  for (const type of [0, 1, 2]) {
    const { l } = play({ aType: 7, a1: type, a2: 2, a3: 80 }, () => noise() * .4, 2);
    assert.ok(rms(l, 1, 2) > .05 && rms(l, 1, 2) < .6);
  }
});
test('Spiral Shift adds hertz, and only on one side', () => {
  const { l, r } = play({ aType: 8, a1: 100, a2: 0, a3: 1, a4: 0, a5: 20000, a6: 100 }, sine(500));
  assert.ok(amount(l, 600) > .45 && amount(l, 400) < .01 && amount(l, 500) < .01);
  assert.ok(amount(r, 400) > .45, 'full spread turns the right side the other way');
  const ring = play({ aType: 8, a1: 100, a2: 1, a3: 1, a4: 0, a5: 20000, a6: 0 }, sine(500)).l;
  assert.ok(amount(ring, 600) > .2 && amount(ring, 400) > .2);
});
test('routings', () => {
  const up = { aType: 1, a1: 12, a2: 12, a5: 0, bType: 1, b1: 12, b2: 12, b5: 0, bMix: 100 };
  assert.ok(amount(play({ ...up, route: 0 }, sine(220)).l, 880) > .4);
  const side = play({ ...up, b1: -12, b2: -12, route: 1 }, sine(220)).l;
  assert.ok(amount(side, 440) > .2 && amount(side, 110) > .2);
  const split = play({ ...up, b1: -12, b2: -12, route: 2 }, sine(220));
  assert.ok(amount(split.l, 440) > .4 && amount(split.l, 110) < .01 && amount(split.r, 110) > .4);
});
test('the LFO and the loudness follower move a control', () => {
  const swell = play({ aType: 8, a1: 0, a3: 1, a4: 0, a5: 20000, a6: 0, lfoTo: 1, lfoDepth: 20, lfoRate: 1, lfoShape: 2 }, sine(1000));
  assert.ok(amount(swell.l, 1200, 1.1, 1.4) > .4 && amount(swell.l, 800, 1.6, 1.9) > .4);
  const loud = play({ aType: 8, a1: 0, a3: 1, a4: 0, a5: 20000, a6: 0, envTo: 1, envDepth: 10 }, sine(1000));
  assert.ok(amount(loud.l, 1000, 1, 2) < .1);
});
test('nothing overloads, clicks loudly or turns into NaN while algorithms change', () => {
  for (const at of [44100, 96000]) {
    const unit = new DSP.Processor(at, {}), x = new Float32Array(128), l = new Float32Array(128), r = new Float32Array(128); let top = 0;
    for (let n = 0; n < at * 6 / 128; n++) {
      if (n % 40 === 0) {
        const p = { route: n / 40 % 3, aMix: 100, bMix: 100, lfoTo: n / 40 % 15, lfoDepth: 100, lfoRate: 12, lfoShape: 3, envTo: (n / 40 + 5) % 15, envDepth: n % 80 ? 100 : -100, aType: n / 40 % 9, bType: (n / 40 * 5 + 2) % 9 };
        for (const e of ['a', 'b']) for (let i = 1; i < 7; i++) p[e + i] = n % 80 ? 1e9 : -1e9;
        unit.set(p);
      }
      for (let i = 0; i < 128; i++) x[i] = noise() * .9;
      unit.process(x, null, l, r, 128);
      for (let i = 0; i < 128; i++) top = Math.max(top, Number.isFinite(l[i]) ? Math.abs(l[i]) : Infinity, Number.isFinite(r[i]) ? Math.abs(r[i]) : Infinity);
    }
    assert.ok(top < 12, `peak ${top} at ${at}`);
  }
});
test('two engines run well inside real time', () => {
  for (let type = 1; type < 9; type++) {
    const start = process.hrtime.bigint(); play({ aType: type, bType: type, bMix: 100 }, reed(200), 2);
    const share = Number(process.hrtime.bigint() - start) / 2e9; assert.ok(share < .5, `${DSP.ALGORITHMS[type].name} uses ${share}`);
  }
});
