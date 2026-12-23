// The score player's mix (src/score-engine/mix.mjs + playback.mjs): orchestral seating,
// balance that keeps the overall level, untouched solo instruments, softened doublings, and
// the per-recording loudness the sampler evens out.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../assets/js/music-notation.js');
const source = readFileSync(new URL('../assets/js/score-engine.js', import.meta.url), 'utf8');
const library = JSON.parse(readFileSync(new URL('../data/score-library.json', import.meta.url), 'utf8')).scores;
const manifest = JSON.parse(readFileSync(new URL('../assets/audio/instruments/manifest.json', import.meta.url), 'utf8'));

function engine(calls = []) {
  const param = () => ({ value: 1, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, cancelScheduledValues() {} });
  const node = (extra) => ({ connect() {}, disconnect() {}, ...extra });
  class AudioContext {
    constructor() { this.currentTime = 0; this.sampleRate = 44100; }
    createGain() { return node({ gain: param() }); }
    createDynamicsCompressor() { return node({ threshold: param(), ratio: param(), knee: param(), attack: param(), release: param() }); }
    createBiquadFilter() { return node({ frequency: param(), Q: param(), gain: param() }); }
    createStereoPanner() { return node({ pan: param() }); }
  }
  const root = vm.createContext({
    MusicNotation: globalThis.MusicNotation, AudioContext,
    MusicSynth: { startVoice(c, out, instrument, midi, velocity, time) {
      const voice = { out, midi, velocity, t: time, release() {}, kill() {} }; calls.push(voice); return voice;
    } },
    setInterval() { return 1; }, clearInterval() {}, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {},
  });
  vm.runInContext(source, root);
  return root.ScoreEngine;
}
function player(score, calls) {
  const E = engine(calls), model = E.prepare({ tempo: 60, time: '4/4', ...score });
  E.analyse(model);
  const p = new E.Player(null, model);
  p.ui = { light() {}, cursor() {}, update() {} };
  return p;
}
const fromLibrary = (id) => player({ id, ...library[id] });

test('a symphony sits in divided seating: first violins left, seconds right, winds central', () => {
  const p = fromLibrary('beethoven-symphony-5-1'), strips = p.mixPlan().strips;
  const at = (label) => strips[p.model.staves.findIndex((s) => s.label === label)];
  assert.ok(at('Violin I').pan < -0.3, 'first violins on the left');
  assert.ok(at('Violin II').pan > 0.3, 'second violins on the right');
  assert.ok(Math.abs(at('Flutes').pan) < 0.25 && Math.abs(at('Oboes').pan) < 0.25, 'woodwinds in the middle');
  assert.ok(at('Horns').pan < 0 && at('Trumpets').pan > 0, 'horns left, trumpets right');
  for (const strip of strips) assert.ok(strip.pan >= -0.8 && strip.pan <= 0.8);
  assert.ok(at('Horns').gain > at('Clarinets').gain, 'horns, the most buried part, get more level');
});

test('balance moves parts against each other without changing the overall level', () => {
  for (const id of ['beethoven-symphony-7-allegretto', 'bach-brandenburg-1-1', 'vivaldi-spring-1']) {
    const p = fromLibrary(id), strips = p.mixPlan().strips, counts = strips.map(() => 0);
    p.notes.forEach((n) => { if (!n.grace) counts[n.staff]++; });
    const weight = counts.reduce((a, b) => a + b, 0);
    const power = strips.reduce((sum, s, i) => sum + counts[i] * s.gain * s.gain, 0);
    assert.ok(Math.abs(power / weight - 1) < 1e-9, id + ': power mean of strip gains is 1');
  }
});

test('soloists stand front and centre, above the ripieno', () => {
  const p = fromLibrary('bach-brandenburg-2-1'), strips = p.mixPlan().strips;
  const at = (label) => strips[p.model.staves.findIndex((s) => s.label === label)];
  assert.ok(at('Solo violin').solo && Math.abs(at('Solo violin').pan) <= 0.25);
  assert.ok(at('Solo violin').gain > at('Violin I').gain * 1.2);
});

test('a piano score is left exactly as recorded: no placement, EQ or balance', () => {
  const p = player({ id: 'piano', instrument: 'piano', staves: [{ notes: 'C5/1' }, { clef: 'bass', notes: 'C3/1' }] });
  for (const strip of p.mixPlan().strips) {
    assert.equal(strip.pan, null); assert.equal(strip.highpass, 0); assert.equal(strip.eq.length, 0);
    assert.equal(strip.gain, 1);
  }
});

test('an exact doubling on the same recording plays its second copy softer, unless the first is muted', () => {
  const calls = [];
  const p = player({ id: 'dbl', staves: [
    { label: 'Violin I', instrument: 'violin', notes: 'A4/1' },
    { label: 'Violin II', instrument: 'violin', notes: 'A4/1' },
    { label: 'Cello', instrument: 'cello', notes: 'A2/1' },
  ] }, calls);
  p.play();
  const [first, second] = calls.filter((v) => v.midi === 69);
  assert.ok(second.velocity < first.velocity * 0.6);
  p.stop(); calls.length = 0;
  p.setMuted(0, true); p.play();
  const solo = calls.filter((v) => v.midi === 69);
  assert.equal(solo.length, 2);
  assert.equal(solo[1].velocity, solo[0].velocity, 'muting the first copy restores the second');
});

test('muting and unmuting returns a strip to its planned level', () => {
  const p = fromLibrary('vivaldi-spring-1');
  p.play();
  const gain = p.staffOutputs[1].gain, planned = gain.value;
  assert.ok(planned > 0);
  p.setMuted(1, true); assert.equal(gain.value, 0);
  p.setMuted(1, false); assert.ok(Math.abs(gain.value - planned) < 1e-12);
  p.stop();
});

test('every instrument recording carries its measured loudness for the sampler', () => {
  for (const [name, bank] of Object.entries(manifest.banks)) {
    assert.ok(Number.isFinite(bank.level), name + ': bank level (npm run build:instrument-samples measures it)');
    for (const root of bank.roots) {
      assert.ok(Number.isFinite(root.lufs) && Number.isFinite(root.level), root.file + ': lufs and level');
      if (bank.sustain && root.loopLufs != null) assert.ok(Math.abs(root.level - (root.lufs + root.loopLufs) / 2) < 0.06, root.file);
    }
  }
});
