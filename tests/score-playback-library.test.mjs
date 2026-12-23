// Plays every score in the library on a fake clock: each written note must be struck once, on time and
// released, and a two-bar loop from the middle of the piece must sound the same on every pass.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../assets/js/music-notation.js');
const source = new vm.Script(readFileSync(new URL('../assets/js/score-engine.js', import.meta.url), 'utf8'));
const library = JSON.parse(readFileSync(new URL('../data/score-library.json', import.meta.url), 'utf8')).scores;

const calls = [], sounding = new Set();
let clock;
class AudioContext {
  constructor() { this.currentTime = 0; clock = this; }
  createGain() { return { gain: { value: 1, setTargetAtTime() {} }, connect() {} }; }
  createDynamicsCompressor() { return { threshold: {}, ratio: {}, connect() {} }; }
}
const root = vm.createContext({
  MusicNotation: globalThis.MusicNotation, AudioContext,
  MusicSynth: { startVoice(c, out, instrument, midi, velocity, time, ended) {
    const voice = { midi, t: time, late: time < c.currentTime, ended,
      release(at) { this.releaseAt = at; sounding.add(this); }, kill() { sounding.delete(this); ended(this); } };
    calls.push(voice); return voice;
  } },
  setInterval: () => 1, clearInterval() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {}
});
source.runInContext(root);
const engine = root.ScoreEngine;

function player(model) {
  calls.length = 0; sounding.clear();
  const p = new engine.Player(null, model);
  p.maxVoices = Infinity;
  p.ui = { light() {}, cursor() {}, update() {} };
  return p;
}
function run(p, until) {
  while (p.playing && clock.currentTime < until) {
    clock.currentTime += 0.1;
    for (const voice of sounding) if (voice.releaseAt < clock.currentTime) { sounding.delete(voice); voice.ended(voice); }
    p.schedule();
  }
}

test('every score plays each of its notes once, on time, and loops without a gap', () => {
  for (const [id, raw] of Object.entries(library)) {
    const model = engine.prepare({ ...raw, id });
    engine.analyse(model);
    let p = player(model);
    p.play();
    // Seconds on the score's own clock: tempo changes and held fermatas included.
    const at = beat => p.clock.secondsAt(beat), start = p.t0;
    run(p, Infinity);
    assert.equal(calls.length, p.notes.length, `${id}: every note is struck once`);
    assert.ok(calls.every(voice => !voice.late && voice.releaseAt !== undefined), `${id}: no late or stuck notes`);
    const byPitch = (a, b) => a[1] - b[1] || a[0] - b[0];
    const expected = Array.from(p.notes, n => [start + at(n.grace ? n.main - n.lead : n.start) - at(0), n.midi]).sort(byPitch);
    const heard = calls.map(voice => [voice.t, voice.midi]).sort(byPitch);
    expected.forEach(([time], i) => assert.ok(Math.abs(time - heard[i][0]) < 1e-4, `${id}: a note at ${time.toFixed(3)} s sounds at ${heard[i][0].toFixed(3)} s`));

    const bar = Math.floor(model.order.length / 2), from = model.perfStart[bar], to = model.perfStart[bar + 2] ?? model.perfTotal;
    p = player(model);
    p.loop = true; p.range = { from, to };
    p.play();
    const top = p.t0, length = at(to) - at(from);
    run(p, top + length * 3.5);
    p.halt();
    const pass = k => calls.map(v => [v.t - top - length * k, v.midi]).filter(([t]) => t >= -1e-6 && t < length - 1e-6).sort(byPitch);
    const first = pass(1), second = pass(2);
    assert.equal(first.length, second.length, `${id}: loop passes have the same notes`);
    first.forEach(([time, midi], i) => assert.ok(midi === second[i][1] && Math.abs(time - second[i][0]) < 1e-4, `${id}: loop passes keep the beat`));
  }
});
