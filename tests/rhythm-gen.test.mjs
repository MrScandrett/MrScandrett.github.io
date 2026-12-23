import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.window = globalThis;
for (const f of ['music-notation', 'lessons/rhythm-gen']) (0, eval)(readFileSync('assets/js/' + f + '.js', 'utf8'));
const G = globalThis.RhythmGen;
// Seeded, so a failure repeats.
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const each = fn => G.SETS.forEach((set, i) => { for (const bars of [1, 2, 4, 8]) for (let n = 0; n < 40; n++) fn(set, i, bars, seeded(n * 97 + bars * 7 + i)); });

test('every bar is complete, in order, and starts and ends on something playable', () => each((set, i, bars, random) => {
  const p = G.make(i, { bars, random });
  assert.ok(p.bars.length >= bars);
  for (const voice of p.voices) {
    let at = 0;
    for (const e of voice) { assert.equal(e.at, at, set.title); at += e.dur; }
    assert.equal(at, p.total);
    assert.ok(!voice.at(-1).tie);
    voice.forEach((e, k) => { if (e.tie) assert.ok(!e.rest && !voice[k + 1].rest, set.title); });
  }
  const hits = G.attacks(p);
  assert.ok(hits.length > 1 && hits.every(e => e.sound >= e.dur));
  if (!set.poly) assert.ok(!p.voices[0].at(-1).rest, set.title);
  assert.doesNotMatch(G.svg(p, { counts: true, width: 340 }), /NaN|undefined/);
}));

test('each set contains what it is named for', () => each((set, i, bars, random) => {
  const p = G.make(i, { bars, random }), text = G.written(p), meters = new Set(p.bars.map(b => b.meter));
  if (set.change) assert.ok(meters.size > 1); else assert.equal(meters.size, 1);
  if (set.overBar) assert.ok(p.voices[0].some((e, k) => e.tie && p.voices[0][k + 1].bar > e.bar));
  if (set.title === 'Rests & eighths') assert.ok(/r/.test(text) && /e/.test(text));
  if (set.title === 'Dots & ties') assert.match(text, /d|~/);
  if (set.title === 'Triplets') assert.match(text, /ttt/);
  if (set.title === 'Sixteenths') assert.match(text, /s/);
  if (set.title === 'Syncopation') assert.ok(G.attacks(p).some(e => (e.at - p.bars[e.bar].at) % 12 === 6));
  if (set.poly) assert.ok(p.bars.some((_, b) => p.voices.every(v => v.some(e => e.bar === b && e.attack))));
}));

test('two bars give real variety', () => {
  G.SETS.forEach((set, i) => {
    if (set.poly) return;
    const seen = new Set();
    for (let n = 0; n < 200; n++) seen.add(G.written(G.make(i, { bars: 2, random: seeded(n * 31) })));
    assert.ok(seen.size >= 12, set.title + ': ' + seen.size);
  });
});

test('dictation choices sound different; a missing note has one right length', () => {
  G.SETS.forEach((set, i) => {
    if (set.poly) return;
    for (const bars of [1, 4]) for (let n = 0; n < 10; n++) {
      const random = seeded(n * 53 + bars), p = G.make(i, { bars, random }), others = G.lookalikes(p, 2, random);
      assert.equal(new Set([p, ...others].map(G.signature)).size, 3, set.title + ' ' + G.written(p));
      const gap = G.gap(p, random);
      if (gap) assert.equal(gap.options.filter(k => G.TICKS[k] === gap.target.dur).length, 1);
    }
  });
});

test('counting names beats, offbeats and polyrhythms', () => {
  const find = (i, want, bars = 1) => {
    for (let n = 0; n < 40000; n++) { const p = G.make(i, { bars, random: seeded(n * 17) }); if (G.written(p).startsWith(want)) return p; }
    assert.fail(want);
  };
  assert.equal(G.counting(find(0, 'hqq4'), 0), '1 (2) 3 4');
  assert.equal(G.counting(find(6, 'qeessssq'), 0), '1 2 & 3 e & a 4');
  assert.equal(G.counting(find(4, 'qeeee'), 0), '1 (2) 3 4 5 6');
  assert.match(G.counting(find(5, 'ttt'), 0), /^1 trip let/);
  assert.equal(G.counting(G.make(12, { random: seeded(1) }), 0), '1 2 & 3');
  assert.equal(G.counting(G.make(13, { random: seeded(1) }), 0), '1 a 2 & 3 e');
});

test('one bar lifted out of a piece keeps its own notes', () => each((set, i, bars, random) => {
  const p = G.make(i, { bars, random });
  p.bars.forEach((bar, b) => {
    const one = G.only(p, b);
    assert.equal(one.total, bar.ticks);
    assert.equal(G.attacks(one).length, p.voices.reduce((n, v) => n + v.filter((e, k, all) => e.bar === b && (e.attack || e.held && all[k - 1].bar < b)).length, 0));
    assert.ok(G.attacks(one).every(e => e.sound > 0 && e.at + e.sound <= one.total));
  });
}));

test('notes never crowd each other', () => each((set, i, bars, random) => {
  const p = G.make(i, { bars, random });
  for (const width of [340, 760]) {
    const { boxes } = G.layout(p, width);
    for (const v of p.voices) for (const e of v) assert.ok(e.dur * boxes[e.bar].step >= 19, set.title);
  }
}));
