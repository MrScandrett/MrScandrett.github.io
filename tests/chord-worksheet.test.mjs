import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../assets/js/lessons/chord-worksheet-core.js');
const ALL = C.ACTIVITIES.map(a => a.id);

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pc = n => (PC[n[0]] + [...n.slice(1)].reduce((a, ch) => a + ({ '♯': 1, '♭': -1, '𝄪': 2, '𝄫': -2 }[ch] || 0), 0) + 120) % 12;
const above = (root, n) => (pc(n) - pc(root) + 12) % 12;

test('every chord is spelled by letter and matches its quality', () => {
  assert.deepEqual(C.chord('B', 'maj').notes, ['B', 'D♯', 'F♯']);
  assert.deepEqual(C.chord('E♭', 'min7').notes, ['E♭', 'G♭', 'B♭', 'D♭']);
  assert.deepEqual(C.chord('F♯', 'dim7').notes, ['F♯', 'A', 'C', 'E♭']);
  assert.deepEqual(C.chord('C', 'dom13').notes, ['C', 'E', 'G', 'B♭', 'D', 'A']);
  for (const level of ['starter', 'core', 'full']) {
    for (const c of C.chordPool(level)) {
      const q = C.QUALITIES[c.quality];
      c.notes.forEach((n, i) => {
        assert.equal(above(c.root, n), q.tones[i][1] % 12, c.symbol + ' ' + n);
        assert.equal('CDEFGAB'.indexOf(n[0]), ('CDEFGAB'.indexOf(c.root[0]) + q.tones[i][0] - 1) % 7, c.symbol + ' letter of ' + n);
        assert.doesNotMatch(n, /[𝄪𝄫]/, c.symbol + ' needs a double accidental');
      });
      assert.ok(q.level <= C.LEVELS[level].n, c.symbol + ' is above ' + level);
    }
  }
});

test('staff voicings stack upward, invert correctly and stay near the staff', () => {
  assert.deepEqual(C.voicing(C.chord('F', 'maj7'), 'treble', 1), ['A4', 'C5', 'E5', 'F5']);
  const p = C.plan({ activities: ['name', 'build'], level: 'full', clef: 'both', count: 12, seed: 3 });
  const BOTTOM = { treble: 30, bass: 18 }, L = 'CDEFGAB';
  for (const page of p.pages) for (const item of page.items) {
    const steps = item.pitches.map(x => Number(x.match(/\d+$/)[0]) * 7 + L.indexOf(x[0]) - BOTTOM[item.clef]);
    steps.slice(1).forEach((s, i) => assert.ok(s > steps[i], item.answer + ' rises'));
    assert.ok(steps[0] >= -4 && steps[steps.length - 1] <= 13, item.answer + ' ' + item.pitches);
    const bass = item.pitches[0].replace(/\d+$/, '');
    assert.equal(item.inversion ? item.answer : item.symbol, item.inversion ? item.symbol + '/' + bass : item.answer);
    if (!item.inversion) assert.equal(bass, item.root);
  }
});

test('keys give the right diatonic triads and sevenths, and Roman numerals read back', () => {
  assert.deepEqual(C.diatonic(0, false).map(x => x.symbol), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'B°']);
  assert.deepEqual(C.diatonic(-3, true).map(x => x.symbol), ['E♭maj7', 'Fm7', 'Gm7', 'A♭maj7', 'B♭7', 'Cm7', 'Dø7']);
  assert.equal(C.numeral(2, 'V7').symbol, 'A7');
  assert.equal(C.numeral(0, 'viiø7').symbol, 'Bø7');
  const sec = C.numeral(0, 'V7/ii');
  assert.deepEqual([sec.symbol, sec.leading, sec.targetRoot, sec.target.symbol], ['A7', 'C♯', 'D', 'Dm']);
});

test('the secondary dominants page matches the lesson’s table', () => {
  const page = C.plan({ activities: ['secondary'], level: 'core', count: 12, seed: 1 }).pages[0];
  const inC = page.items.filter(i => i.key === 'C major');
  const lesson = { 'V7/ii': ['A7', 'C♯ → D'], 'V7/iii': ['B7', 'D♯ → E'], 'V7/IV': ['C7', 'E → F'], 'V7/V': ['D7', 'F♯ → G'], 'V7/vi': ['E7', 'G♯ → A'] };
  for (const item of inC) assert.deepEqual([item.chord, item.leading], lesson[item.label]);
  for (const item of page.items) {
    const [lt, root] = item.leading.split(' → ');
    assert.equal((pc(root) - pc(lt) + 12) % 12, 1, item.label + ' in ' + item.key + ': the leading tone rises a half step');
  }
});

test('progression rows name every chord’s numeral and job, with secondary dominants at Extended', () => {
  const page = C.plan({ activities: ['analyze'], level: 'full', seed: 4 }).pages[0];
  assert.ok(page.items.some(r => r.chords.some(ch => ch.roman.includes('/'))), 'an Extended sheet has a secondary dominant');
  for (const row of page.items) for (const ch of row.chords) assert.ok(['Home', 'Away', 'Pull', 'Color'].includes(ch.job), ch.roman);
  const starter = C.plan({ activities: ['analyze'], level: 'starter', seed: 4 }).pages[0];
  for (const row of starter.items) for (const ch of row.chords) assert.match(ch.roman, /^(I|ii|iii|IV|V|vi)$/);
});

test('sheets are reproducible, stay inside the level and spread the qualities', () => {
  const s = { activities: ALL, level: 'starter', count: 10, seed: 6 };
  assert.deepEqual(C.plan(s), C.plan(s));
  assert.notDeepEqual(C.plan(s).pages[0].items, C.plan({ ...s, seed: 7 }).pages[0].items);
  for (const item of C.plan(s).pages[0].items) assert.match(item.symbol, /^[A-G]m?$/);
  const core = C.plan({ activities: ['spell'], level: 'core', count: 8, seed: 2 }).pages[0].items;
  assert.equal(new Set(core.map(i => i.quality)).size, 8, 'eight different qualities on a Core spelling page');
  const quiz = C.plan({ activities: ALL, tips: false });
  quiz.pages.forEach(p => assert.equal(p.tip, undefined));
  const norm = C.normalize({ level: 'x', activities: ['nope'], clef: 'alto', count: 1 });
  assert.deepEqual([norm.level, norm.activities, norm.clef, norm.count], ['core', C.DEFAULTS.activities, 'treble', 4]);
});
