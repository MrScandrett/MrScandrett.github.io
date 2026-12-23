import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const S = createRequire(import.meta.url)('../assets/js/lessons/fake-book-shape-options.js');
const context = vm.createContext({ window: {} });
const source = readFileSync(new URL('../assets/js/lessons/guitar-chords.js', import.meta.url), 'utf8');
vm.runInContext(source.slice(0, source.indexOf('/* guitar-chords.js — plucked-string')), context);
const GT = context.window.GuitarTheory;
const type = (suffix) => GT.CHORD_TYPES.find((c) => c.suffix === suffix) || { suffix, intervals: [0, 4, 7, 10, 2] };   // 9 isn't in the guitar table: the page builds the type from its own chord table
const OPEN = [40, 45, 50, 55, 59, 64];
const sounding = (frets) => frets.map((f, s) => (typeof f === 'number' ? OPEN[s] + f : null)).filter((n) => n !== null).sort((a, b) => a - b);
const pcs = (frets) => sounding(frets).map((n) => n % 12);

test('every offered shape is playable and spells the chord', () => {
  for (const [root, suffix] of [[7, ''], [9, 'm7'], [0, '9'], [11, '7'], [6, 'm'], [10, 'maj7']]) {
    const t = type(suffix);
    assert.ok(t, suffix);
    const list = S.options(GT, { rootPC: root, type: t });
    assert.ok(list.length >= 3, `${root}${suffix} has alternatives`);
    const ids = new Set();
    for (const sh of list) {
      assert.ok(!ids.has(sh.id), 'no duplicate shapes'); ids.add(sh.id);
      assert.equal(sh.frets.length, 6);
      const fr = sh.frets.filter((f) => typeof f === 'number' && f > 0);
      if (fr.length) assert.ok(Math.max(...fr) - Math.min(...fr) <= 4);
      const got = new Set(pcs(sh.frets).map((p) => (p - root + 12) % 12));
      for (const p of got) assert.ok(t.intervals.includes(p), `${sh.id} has a foreign tone`);
      assert.equal(pcs(sh.frets)[0], root, `${sh.id} bass is the root`);
    }
    const foundations = list.filter((shape) => shape.foundation);
    const standard = list.find((shape) => shape.origin === 'standard');
    const cycle = ['C', 'A', 'G', 'E', 'D'];
    const start = standard?.family ? cycle.indexOf(standard.family) : 0;
    const rotated = cycle.slice(start).concat(cycle.slice(0, start));
    assert.deepEqual(foundations.map((shape) => shape.family).filter(Boolean), rotated.filter((family) => foundations.some((shape) => shape.family === family)), 'foundation cycle begins at this chord’s standard family');
    if (standard) assert.equal(list[0].id, standard.id, 'start at the standard grip');
    if (foundations.length) assert.equal(list[0].foundation, true, 'start with a foundation');
    for (let i = 1; i < list.length; i++) assert.ok(list[i].stage >= list[i - 1].stage, 'foundation, compact, fuller progression');
  }
});

test('E major starts with open E, then D, C, A and G families', () => {
  const chord = { rootPC: 4, type: type('') };
  const list = S.options(GT, chord);
  assert.equal(list[0].id, '0,2,2,1,0,0');
  assert.deepEqual(list.slice(0, 5).map((shape) => shape.family), ['E', 'D', 'C', 'A', 'G']);
  const extra = S.withExtras(list, chord, [{ frets: [12, 14, 14, 13, 12, 12] }]);
  assert.equal(extra[0].id, '0,2,2,1,0,0');
  assert.deepEqual(extra.slice(0, 5).map((shape) => shape.family), ['E', 'D', 'C', 'A', 'G']);
});

test('B7 begins with its open C-family grip, then A, G, E and D', () => {
  const chord = { rootPC: 11, type: type('7') };
  const list = S.options(GT, chord);
  assert.deepEqual(list.slice(0, 5).map((shape) => shape.family), ['C', 'A', 'G', 'E', 'D']);
  assert.equal(list[0].id, 'x,2,1,2,0,2');
  const extra = S.withExtras(list, chord, [{ frets: ['x', 14, 13, 14, 'x', 14] }]);
  assert.deepEqual(extra.slice(0, 5).map((shape) => shape.family), ['C', 'A', 'G', 'E', 'D']);
});

test('a slash chord keeps its bass', () => {
  const list = S.options(GT, { rootPC: 0, type: type(''), bassPC: 4 });
  assert.ok(list.length);
  list.forEach((sh) => assert.equal(pcs(sh.frets)[0], 4));
  const odd = S.options(GT, { rootPC: 0, type: type(''), bassPC: 2 });   // C/D: bass outside the chord
  assert.ok(odd.length);
  odd.forEach((sh) => assert.equal(pcs(sh.frets)[0], 2));
});

test('picks round-trip and bad input is refused', () => {
  const f = ['x', 0, 2, 2, 1, 0];
  assert.equal(S.toId(f), 'x,0,2,2,1,0');
  assert.deepEqual(S.fromId('x,0,2,2,1,0'), f);
  for (const bad of ['', 'x,0,2', 'x,0,2,2,1,99', 'a,b,c,d,e,f', null, 5]) assert.equal(S.fromId(bad), null);
});

test('diagram draws a barre bar and finger numbers', () => {
  const svg = S.diagram(GT, [1, 3, 3, 2, 1, 1], { rootPC: 5, type: type('') }, 'F');
  assert.match(svg, /fb-sp-barre/);
  assert.match(svg, /fb-sp-fing/);
  assert.match(svg, /<svg[^>]*aria-label="F"/);
});

// The chords CAGED has no form for: they used to fall to a computed grip (E♭7♯5 as 11 x 11 0 0 x).
const EXTENDED = { maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], 9: [0, 4, 7, 10, 14], 13: [0, 4, 7, 10, 14, 21], '7b9': [0, 4, 7, 10, 13],
  '13b9': [0, 4, 7, 10, 13, 21], '7#5': [0, 4, 8, 10], '7#9': [0, 4, 7, 10, 15], '7#11': [0, 4, 7, 10, 18], '6add9': [0, 4, 7, 9, 14],
  m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9], m11: [0, 3, 7, 10, 14, 17] };
test('extended chords start on a playable grip with the right notes on all 12 roots', () => {
  for (const [suffix, intervals] of Object.entries(EXTENDED)) for (let root = 0; root < 12; root++) {
    const name = `${root} ${suffix}`, list = S.options(GT, { rootPC: root, type: { suffix, intervals } });
    assert.ok(list.length, name);
    const { frets, origin } = list[0], fretted = frets.filter((f) => f > 0);
    assert.equal(origin, 'standard', name);
    const got = new Set(pcs(frets).map((p) => (p - root + 12) % 12)), want = intervals.map((iv) => iv % 12);
    assert.equal(pcs(frets)[0], root, `${name} has its root in the bass`);
    for (const p of got) assert.ok(want.includes(p), `${name} has a foreign tone`);
    for (const p of want) assert.ok(got.has(p) || p === 7, `${name} lost interval ${p}`);
    assert.ok(Math.max(...fretted) - Math.min(...fretted) <= 4, `${name} stretch`);
    assert.ok(!GT.computeFingering(frets).includes('?'), `${name} needs five fingers`);
    assert.ok(!(frets.includes(0) && Math.max(...fretted) > 7), `${name} mixes open strings with high frets: ${frets}`);
    const first = frets.findIndex((f) => f !== 'x'), last = frets.findLastIndex((f) => f !== 'x');
    assert.ok(frets.slice(first, last + 1).filter((f) => f === 'x').length <= 1, `${name} skips two strings: ${frets}`);
  }
});

test('extensions are labelled the way the chord symbol writes them', () => {
  const labels = (root, suffix, frets) => Array.from(GT.computeDegrees(root, { suffix, intervals: EXTENDED[suffix] || type(suffix).intervals }, frets), (d) => d && d.label);
  assert.deepEqual(labels(5, '13', [1, 'x', 1, 2, 3, 3]), ['R', null, '♭7', '3', '13', '9']);
  assert.equal(labels(7, '7b9', [3, 5, 3, 4, 3, 4])[5], '♭9');
  assert.equal(labels(4, '7#9', ['x', 7, 6, 7, 8, 'x'])[4], '♯9');
  assert.equal(labels(0, '6', ['x', 3, 5, 5, 5, 5])[5], '6');
});
