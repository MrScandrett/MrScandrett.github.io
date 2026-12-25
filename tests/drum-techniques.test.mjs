// The twelve techniques in the drum lesson: each article has notation that is a real, playable bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { TECHNIQUES } = require('../assets/js/lessons/drum-techniques-data.js');
const R = require('../assets/js/rhythm-engine.js');
const W = require('../assets/js/lessons/instrument-worksheet-core.js');
const page = readFileSync(new URL('../lessons/music/instruments/drums.html', import.meta.url), 'utf8');

test('every technique article has its notation, in the same order', () => {
  const titles = [...page.matchAll(/<article id="dr-technique-(\d+)">\s*<h3>\d+\. ([^<]+)<\/h3>/g)].map(m => m[2]);
  assert.deepEqual(TECHNIQUES.map(t => t.title), titles);
});

test('every exercise fills whole bars, and marks and letters sit on notes', () => {
  TECHNIQUES.forEach(t => t.patterns.forEach(p => {
    const at = `${t.title}: ${p.name}`, L = R.layout(p), hit = (lanes, i) => lanes.some(l => /[xXg]/.test((L.tracks[l] || '')[i] || ''));
    const hands = Object.keys(L.tracks).filter(l => R.groupOf(l) === 'hands');
    Object.entries(p.tracks).forEach(([lane, s]) => assert.ok(s.length === L.tracks[lane].length || s.length * 2 === L.tracks[lane].length, `${at}: ${lane} length`));
    [...(p.sticking || '')].forEach((c, i) => assert.equal(c !== '-', hit(hands, i), `${at}: hand letter ${i}`));
    [...(p.footing || '')].forEach((c, i) => assert.equal(c !== '-', hit(['kick'], i), `${at}: foot letter ${i}`));
    Object.keys(p.words || {}).forEach(i => assert.ok(hit(hands, +i), `${at}: word ${i}`));
    Object.keys(p.heads || {}).forEach(l => assert.ok(p.tracks[l], `${at}: head ${l}`));
  }));
});

test('a technique travels in a worksheet link', () => {
  const items = [{ t: 'technique', n: 4 }];
  assert.deepEqual(W.decodeSheet(W.encodeSheet({ items })).items, items);
  assert.equal(W.cleanItem({ t: 'technique' }), null);
});

test('drawings: each one is described, captioned and safe to use twice on a page', () => {
  const { ART } = require('../assets/js/lessons/drum-technique-art.js');
  assert.deepEqual(ART[1].cards.map(c => c.title), ['Full', 'Down', 'Tap', 'Up']);
  for (const [n, art] of Object.entries(ART)) {
    assert.ok(TECHNIQUES[n - 1], `technique ${n}`);
    art.cards.forEach(c => {
      assert.ok(c.title && c.caption && c.alt.length > 30, `${n} ${c.title}`);
      assert.doesNotMatch(c.svg, /NaN|undefined| id=/, `${n} ${c.title}`);
    });
  }
});
