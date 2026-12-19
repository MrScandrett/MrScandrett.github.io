// Can a listener make out the words? Pronunciation of the catalog, and the level of each sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { interpret, planVerse } from '../src/fake-book/pronunciation.mjs';
import { languages } from '../src/fake-book/foreign-diction.mjs';

const { forTune } = createRequire(import.meta.url)('../assets/js/lessons/fake-book-lyrics.js');
globalThis.window = {};
await import('../assets/js/lessons/daisy-bell.js');
const engine = window.DaisyBell;
const { tunes } = JSON.parse(readFileSync(new URL('../data/fake-book.json', import.meta.url)));
const sung = (id, verse = 0) => Object.values(planVerse(forTune(tunes.find(t => t.id === id)).verses[verse].bySrc)).join(' ');
const rms = (a, from, to) => Math.sqrt(a.slice(from, to).reduce((s, v) => s + v * v, 0) / (to - from));
const voice = { articulation: 1, natural: .75, slope: .9, deEss: .7, balance: .75 };
const render = (phones, midi, extra) => engine.render(60, true, [{ start: 0, end: .6, midi, phones: [...phones] }], 0, { ...voice, ...extra });

test('words are sung as words, not as letters or the wrong homograph', () => {
  assert.equal(interpret('Baa'), 'ba');
  assert.equal(interpret('wind'), 'wInd');
  assert.equal(interpret('live'), 'lIv');
  assert.match(sung('baa-baa-black-sheep'), /^ba ba blak Sip/);
  assert.equal(interpret('quilt'), 'kwIlt');
});

test('two syllables tied on one note keep the dictionary word', () => {
  assert.deepEqual(planVerse({ 0: { text: 'e‿lev', hyphen: true }, 1: { text: 'enth' } }), { 0: 'Ile', 1: 'vUnT' });
});

test('lyrics in other languages do not use English spelling', () => {
  assert.match(sung('sakura-sakura'), /^sA ku rA/);
  assert.match(sung('hava-nagila'), /^hA vA nA gi lA/);
  assert.match(sung('au-clair-de-la-lune'), /^o kler dU lA lu nU/);
  assert.match(sung('frere-jacques', 1), /^Ar yu sli pIN/);
  for (const t of tunes) for (const v of t.lyrics?.verses || [])
    assert.ok(v.lang === undefined || languages.includes(v.lang), t.id + ' ' + v.lang);
});

test('vowels stay within 7 dB of each other at every pitch', () => {
  for (const midi of [48, 55, 60, 64, 67, 72, 76]) {
    const levels = [...'iIeaAOoWuUVR'].map(p => 20 * Math.log10(rms(render(p, midi).tracks[1], 3000, 9000)));
    assert.ok(Math.max(...levels) - Math.min(...levels) < 7, midi + ': ' + levels.map(v => v.toFixed(1)));
  }
});

test('the de-esser softens s much more than t, k, p, f and th', () => {
  const change = p => {
    const level = deEss => { const { tracks, cues, rate } = render(p + 'A', 60, { deEss }); return rms(tracks[2], 0, Math.round(cues[1].beat * rate)); };
    return 20 * Math.log10(level(.7) / level(0));
  };
  assert.ok(change('s') < -8);
  for (const p of 'tkpfT') assert.ok(change(p) > -5, p + ' ' + change(p));
});
