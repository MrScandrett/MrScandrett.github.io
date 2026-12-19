import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Voices = require('../assets/js/lessons/instrument-voices.js');
const J = require('../assets/js/lessons/jam-kits.js');
const Scenes = require('../assets/js/lessons/jam-scenes.js');
const Sound = require('../assets/js/lessons/jam-sound.js');
require('../assets/js/lessons/saxophone-fingerings.js');
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const PAGES = { guitar: 'guitar', ukulele: 'ukulele', violin: 'violin-fingerboard', drums: 'drums', saxophone: 'saxophone', kalimba: 'kalimba' };

test('every instrument lesson opens with its sandbox and loads what it needs', () => {
  assert.deepEqual(Object.keys(PAGES).sort(), Object.keys(J.KITS).sort());
  for (const [id, page] of Object.entries(PAGES)) {
    const html = read(`lessons/music/instruments/${page}.html`);
    assert.match(html, new RegExp(`<main [^>]*>\\s*<div data-jam="${id}"></div>`), page);
    const at = name => html.indexOf(`/${name}.js"`);
    const needs = id === 'drums' ? ['audio-kit', 'drum-engine', 'jam-kits', 'jam-sound', 'jam-scenes'] : ['audio-kit', 'music-synth', 'instrument-voices', 'jam-kits', 'jam-sound', 'jam-scenes'];
    for (const n of needs) assert.ok(at(n) > 0 && at(n) < at('instrument-jam'), `${page}: ${n} loads first`);
  }
});

test('chords contain only chord notes, start on the root and are playable', () => {
  for (const id of ['guitar', 'ukulele']) {
    const kit = J.KITS[id];
    for (const key of kit.keys) for (const chord of J.chordsIn(key, kit)) {
      const root = (J.KEYS[key] + J.CHORDS.find(c => c[0] === chord.numeral)[1]) % 12;
      const tones = J.TONES[chord.quality].map(t => (root + t) % 12), heard = chord.notes.filter(n => n != null);
      const where = `${id} ${key} ${chord.name}`;
      assert.ok(heard.length >= 4, where);
      heard.forEach(n => assert.ok(tones.includes(n % 12), where));
      // With four strings, a ukulele seventh may leave out its root (D7 is usually played 2020).
      const must = id === 'ukulele' && chord.quality === '7' ? [tones[1], tones[3]] : tones.slice(0, 2);
      for (const t of must) assert.ok(heard.some(n => n % 12 === t), `${where} has the notes that name it`);
      if (id === 'guitar') assert.equal(heard[0] % 12, root, `${where} starts on its root`);
      chord.notes.forEach((n, i) => n != null && assert.ok(n >= kit.tuning[i] && n <= kit.tuning[i] + 4, where));
    }
  }
  assert.deepEqual(J.chordsIn('C', J.KITS.guitar)[0].notes, [null, 48, 52, 55, 60, 64], 'the open C chord every guitarist learns');
});

test('scales are spelled the way music is written', () => {
  const names = (k, s) => J.scaleNotes(k, s, 60, J.SCALES[s].steps.length, true).map(n => n.name).join(' ');
  assert.equal(names('D', 'major'), 'D E F♯ G A B C♯');
  assert.equal(names('C', 'minor'), 'C D E♭ F G A♭ B♭');
  assert.equal(names('C', 'blues'), 'C E♭ F G♭ G B♭');
  assert.equal(names('B♭', 'major'), 'B♭ C D E♭ F G A');
});

test('the kalimba has 17 tines and the computer keys climb the scale', () => {
  const tines = J.tines();
  assert.equal(new Set(tines.map(t => t.key)).size, 17);
  const row = J.ROW.map(k => tines.find(t => t.key === k).midi);
  assert.deepEqual(row, [60, 62, 64, 65, 67, 69, 71, 72, 74]);
});

test('every sound explains itself and has a voice; drum kits and beats are real', () => {
  const Drums = read('assets/js/drum-engine.js');
  for (const [id, kit] of Object.entries(J.KITS)) {
    assert.equal(new Set(kit.sounds.map(s => s.id)).size, kit.sounds.length, id);
    for (const s of kit.sounds) {
      assert.ok(s.name && s.about.length > 40 && s.about.length < 190, `${id} ${s.id}: ${s.about.length}`);
      if (id === 'drums') assert.match(Drums, new RegExp(`\\b${s.id}: \\{ name:`));
      else assert.ok(Voices.bank(kit.sounds).voicesFor(s.id, 60, .8).length, `${id} ${s.id}`);
    }
  }
  for (const s of J.KITS.drums.sounds) {
    const kit = J.setup(J.KITS.drums, s.id), pads = kit.pads.concat(kit.extras);
    assert.equal(new Set(pads.map(p => p.key)).size, pads.length, s.id);
    for (const p of pads) if (p.sample) assert.match(Drums, new RegExp(`\\b${p.sample}: \\['`), p.name);
  }
  for (const b of J.BEATS) for (const d of ['kick', 'snare', 'hat', 'ohat', 'ride']) if (b[d]) assert.match(b[d], /^[x.]{16}$/, `${b.id} ${d}`);
});

test('frets and fingers sit where they do on the real instrument', () => {
  for (const kind of ['strum', 'solo', 'bow']) for (const narrow of [false, true]) {
    const g = Scenes.neck(kind, 6, narrow);
    assert.ok(Math.abs(g.x(12) - (g.nut + g.length / 2)) < 1e-9, 'the octave is halfway');
    for (const f of [0, 1, 5, 7.5]) assert.ok(Math.abs(g.semis(g.x(f)) - f) < 1e-9);
    for (const lane of [0, 2, 5]) assert.ok(Math.abs(g.lane(.6, g.y(lane, .6)) - lane) < 1e-9);
  }
});

test('labels name the pitch you hear, and every note can be played on that instrument', () => {
  const kit = J.KITS.saxophone;
  for (const s of kit.sounds) {
    const v = J.setup(kit, s.id);
    assert.ok(!s.semis, `${s.id} is not secretly transposed`);
    for (const key of kit.keys) for (const scale of kit.scales) for (const octave of [-1, 0, 1]) {
      const row = J.rowIn(key, scale, J.scaleNotes(key, scale, v.low, 1, true)[0].midi + 12 * octave, v.range, 9);
      assert.equal(row.length, 9, `${s.id} ${key} ${scale} ${octave}`);
      for (const n of row) {
        assert.ok(n.midi >= v.range[0] && n.midi <= v.range[1]);
        const keys = J.fingering(v.art, n.midi + v.transpose);
        if (/alto|tenor|soprano|trumpet/.test(v.art)) assert.ok(keys, `${s.id} has a fingering for ${n.name} ${n.midi}`);
        if (keys && v.art !== 'trumpet') keys.forEach(k => assert.ok(Scenes.KEYS.includes(k), `${k} is drawn`));
      }
    }
  }
  assert.deepEqual(J.fingering('alto', 69), ['L1', 'L2'], 'written A is the first two fingers');
  assert.deepEqual(J.fingering('trumpet', 60), []);
  assert.deepEqual(J.setup(J.KITS.violin, 'cello').tuning, [36, 43, 50, 57]);
  for (const s of J.KITS.violin.sounds.concat(J.KITS.ukulele.sounds)) assert.ok(!s.semis, s.id);
});

test('rooms ring for as long as they say, and every kit starts in a real one', () => {
  const energy = (d, a, b) => d.slice(a, b).reduce((t, x) => t + x * x, 0);
  for (const r of Sound.ROOMS.filter(x => x.seconds)) {
    const [l, rgt] = Sound.impulse(r, 8000), n = l.length;
    assert.equal(n, Math.ceil(8000 * r.seconds));
    assert.ok(l.every(Number.isFinite) && l.some((x, i) => x !== rgt[i]), r.id);
    assert.ok(energy(l, Math.floor(n * .8), n) < energy(l, 0, Math.floor(n * .2)) / 1e3, `${r.id} fades`);
  }
  for (const [id, k] of Object.entries(J.KITS)) assert.ok(Sound.ROOMS.some(r => r.id === k.room), id);
});
