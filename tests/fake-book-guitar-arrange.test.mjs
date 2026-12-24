// Guitar arrangements: a hand that can really hold each shape, CAGED and drop chords, and solo guitar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { Q, parseChordBar } from '../src/fake-book/chords.mjs';
import { parseTune } from '../src/fake-book/melody.mjs';
import { harmonize } from '../src/fake-book/reharm.mjs';
import { mod } from '../src/fake-book/pitches.mjs';
import { OPEN, holdGrip, sounding, changeCost } from '../src/fake-book/guitar-hand.mjs';
import { STYLES, cagedForm, dropGrips, planGrips, toneOrder } from '../src/fake-book/guitar-grips.mjs';
import { chordAttacks } from '../src/fake-book/performance.mjs';
import { arrangeSolo, soloShift } from '../src/fake-book/guitar-solo.mjs';

const NAT = [0, 2, 4, 5, 7, 9, 11], pcOf = p => mod(NAT[p.l] + p.a, 12), near = (a, b) => Math.abs(a - b) < 1e-6;
const read = text => text.split(' ').map(f => f === 'x' ? null : Number(f));
const guitar = c => ({ start: c.start, dur: c.dur, rootPC: pcOf(c.root), bassPC: c.bass ? pcOf(c.bass) : null, type: { suffix: c.q, intervals: Q[c.q].iv } });
const chart = (text, dur = 4) => text.split(' ').map((x, i) => guitar({ ...parseChordBar(x, { M: 4 }, 1)[0], start: i * dur, dur }));

test('fingerings are the ones in every method book', () => {
  for (const [name, frets, fingers] of [
    ['C', 'x 3 2 0 1 0', 'x 3 2 0 1 0'], ['G', '3 2 0 0 0 3', '2 1 0 0 0 3'], ['E', '0 2 2 1 0 0', '0 2 3 1 0 0'], ['D', 'x x 0 2 3 2', 'x x 0 1 3 2'],
    ['Am', 'x 0 2 2 1 0', 'x 0 2 3 1 0'], ['Em', '0 2 2 0 0 0', '0 2 3 0 0 0'], ['Dm', 'x x 0 2 3 1', 'x x 0 2 3 1'],
    ['F', '1 3 3 2 1 1', '1 3 4 2 1 1'], ['Bm', 'x 2 4 4 3 2', 'x 1 3 4 2 1'], ['B7', 'x 2 1 2 0 2', 'x 2 1 3 0 4'], ['C7', 'x 3 2 3 1 0', 'x 3 2 4 1 0']]) {
    const hand = holdGrip(read(frets));
    assert.ok(hand, name); assert.deepEqual(hand.fingers, read(fingers), name);
  }
  const f = holdGrip(read('1 3 3 2 1 1'));
  assert.deepEqual(f.barres.map(b => [b.finger, b.fret, b.from, b.to]), [[1, 1, 0, 5]], 'F needs a full barre');
});

test('shapes no hand can hold are refused', () => {
  for (const frets of ['1 x x x x 9', '3 3 2 3 2 5', '1 2 3 4 5 6', '1 5 1 5 1 5']) assert.equal(holdGrip(read(frets)), null, frets);
  assert.ok(holdGrip(read('12 14 14 13 12 12')), 'the same stretch is easier where frets are narrow');
});

test('a change is cheap when fingers stay, dear when the hand jumps', () => {
  const g = text => { const frets = read(text); return { frets, hand: holdGrip(frets) }; };
  const c = g('x 3 2 0 1 0'), am = g('x 0 2 2 1 0'), far = g('x x 10 9 8 8');
  assert.ok(changeCost(c, am) < changeCost(c, g('x 2 4 4 3 2')));
  assert.ok(changeCost(c, am) < changeCost(c, far));
});

test('CAGED: five shapes of one chord, named after the open chords they come from', () => {
  for (const [frets, name] of [['x 3 2 0 1 0', 'C'], ['x 3 5 5 5 3', 'A'], ['8 7 5 5 5 8', 'G'], ['8 10 10 9 8 8', 'E'], ['x x 10 12 13 12', 'D']]) assert.equal(cagedForm(read(frets), 0), name, frets);
  assert.equal(cagedForm(read('1 3 3 2 1 1'), 5), 'E', 'F is the E shape');
  assert.deepEqual(planGrips(chart('C Am Em G'), 'caged', { area: 0 }).map(g => g.frets.map(f => f ?? 'x').join('')), ['x32010', 'x02210', '022000', '320003'], 'whole open chords, not their top halves');
});

test('drop 2 sits on four neighboring strings, drop 3 skips one', () => {
  const [c] = chart('Cmaj7');
  for (const [kind, gap] of [['drop2', 0], ['drop3', 1]]) {
    const grips = dropGrips(c, kind);
    assert.ok(grips.length > 4, kind);
    for (const g of grips) {
      const on = g.frets.flatMap((f, s) => f === null ? [] : [s]), notes = sounding(g.frets);
      assert.equal(on.length, 4); assert.equal(on[3] - on[0] - 3, gap, kind + ' ' + g.frets);
      if (gap) assert.equal(on[1] - on[0], 2, 'the skipped string is above the bass');
      assert.equal(new Set(notes.map(n => mod(n, 12))).size, 4, 'four different notes');
      // Put the dropped note back up an octave and the chord closes.
      const close = [notes[0] + 12, ...notes.slice(1)].sort((a, b) => a - b);
      assert.ok(close[3] - close[0] < 12, kind + ' ' + notes);
      assert.equal(close.indexOf(notes[0] + 12), kind === 'drop2' ? 2 : 1, kind + ' lowered the right voice');
    }
  }
});

/* ================================================================ the whole library */
const tunes = JSON.parse(readFileSync('data/fake-book.json', 'utf8')).tunes.map(parseTune).filter(t => t.chords.length > 1);
const JAZZ = { theorySevenths: true, theoryNinths: true, theoryApproach: true, theoryColor: true, theoryFlatNine: true, theoryTritone: true, theoryPassing: true };
// guitar-chords.js holds the theory first, then the lesson page's own drawing code, which needs a page.
const box = vm.createContext({ window: {} }), chordsJs = readFileSync('assets/js/lessons/guitar-chords.js', 'utf8');
vm.runInContext(chordsJs.slice(0, chordsJs.indexOf('/* guitar-chords.js — plucked-string')), box);
const GT = box.window.GuitarTheory, GV = createRequire(import.meta.url)('../assets/js/lessons/fake-book-guitar-voice.js');
for (const jazz of [0, 1]) test(`every chord in the library has a shape a hand can hold: ${jazz ? 'jazz chords' : 'as written'}`, () => {
  const seen = new Map();
  for (const t of tunes) for (const c of (jazz ? harmonize(t, JAZZ) : t.chords).map(guitar)) seen.set([c.rootPC, c.bassPC, c.type.suffix].join(), c);
  const all = [...seen.values()];
  for (const mode of Object.keys(STYLES)) {
    const grips = planGrips(all, mode, { area: 'auto', GV, GT });
    all.forEach((c, i) => {
      const g = grips[i], name = mode + ' ' + [c.rootPC, c.type.suffix, c.bassPC];
      assert.ok(g, name + ' has a shape');
      assert.ok(holdGrip(g.frets), name + ' can be held: ' + g.frets);
      const legal = new Set([...c.type.intervals.map(iv => mod(c.rootPC + iv, 12)), c.bassPC ?? c.rootPC]);
      assert.ok(sounding(g.frets).every(n => legal.has(mod(n, 12))), name + ' has only its own notes: ' + g.frets);
    });
  }
});

function solo(t, jazz) {
  const notes = t.events.filter(e => e.p).map(e => ({ start: e.start, dur: e.dur, midi: e.p.midi })), k = soloShift(notes);
  const melody = notes.map(n => ({ start: n.start, dur: n.dur, mel: n.midi + k })), chords = (jazz ? harmonize(t, JAZZ) : t.chords).map(guitar);
  return { melody, chords, events: arrangeSolo({ melody, chords, bars: Array.from({ length: t.bars }, (_, i) => i * t.M), pulse: t.M >= 4 ? 2 : 1 }) };
}
const pitches = e => e.grip.map(([s, f]) => OPEN[6 - s] + f + 12);
for (const jazz of [0, 1]) test(`solo guitar across the library: ${jazz ? 'jazz chords' : 'as written'}`, () => {
  let chordsSeen = 0, bare = 0, moves = 0, jumps = 0;
  for (const t of tunes.filter(x => x.events.some(e => e.p))) {
    const { melody, chords, events } = solo(t, jazz), id = t.raw.id;
    for (const n of melody) {
      const e = events.find(x => near(x.start, n.start));
      assert.equal(e && Math.max(...pitches(e)), n.mel, `${id} beat ${n.start}: the tune is on top, unchanged`);
    }
    let home = null;
    for (const e of events) {
      const where = `${id} beat ${e.start}`, pressed = e.grip.filter(([, f]) => f);
      assert.equal(new Set(e.grip.map(([s]) => s)).size, e.grip.length, where + ': one note a string');
      assert.ok(e.hold > e.start, where + ': the hand lets go after it plays');
      for (const [s, f] of e.grip) assert.ok(f ? e.fingers[s] >= 1 && e.fingers[s] <= 4 : !e.fingers[s], where + ': a finger for each fret');
      // The same finger on two strings is one flat finger, so one fret; a higher finger is never on a lower fret.
      for (const [s, f] of pressed) for (const [r, g] of pressed) { if (e.fingers[s] === e.fingers[r]) assert.equal(f, g, where); if (e.fingers[s] > e.fingers[r]) assert.ok(f >= g, where + ': fingers in order'); }
      if (pressed.length) { const at = Math.min(...pressed.map(([s, f]) => f - e.fingers[s] + 1)); if (home !== null) { moves++; if (Math.abs(at - home) > 4) jumps++; } home = at; }
    }
    for (const c of chords) {
      const end = c.start + c.dur - 1e-6, heard = new Set([...events.filter(e => e.start >= c.start - 1e-6 && e.start < end).flatMap(pitches), ...melody.filter(n => n.start < end && n.start + n.dur > c.start + 1e-6).map(n => n.mel)].map(n => mod(n, 12)));
      chordsSeen++; if (toneOrder(c.type.intervals).must.some(iv => !heard.has(mod(c.rootPC + iv, 12)))) bare++;
    }
  }
  assert.ok(bare / chordsSeen < [.06, .16][jazz], `${(100 * bare / chordsSeen).toFixed(1)}% of chords miss a 3rd or 7th`);
  assert.ok(jumps / moves < .04, `${(100 * jumps / moves).toFixed(1)}% of moves jump more than four frets`);
});

/* ================================================================ on the page */
async function page(t, stored) {
  const dom = new JSDOM(readFileSync('lessons/music/theory/fake-book.html', 'utf8'), {
    url: 'https://example.org/lessons/music/theory/fake-book.html#tune=chart', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, d = w.document, errors = [];
  w.addEventListener('error', e => errors.push(e.message));
  t.after(() => w.close());
  w.localStorage.setItem('fakebook:v1', JSON.stringify({ tune: 'chart', posInst: 'guitar', ...stored }));
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {}; w.HTMLAnchorElement.prototype.click = () => {};
  w.fetch = async () => ({ json: async () => ({ tunes: [{ id: 'chart', category: 'Test', title: 'Chart', composer: 'Test', year: '2026', style: 'Test', level: 'Test', key: 'C', mode: 'major', meter: [4, 4],
    tempo: 96, band: 'swing', feel: 'straight', pickup: 1, melody: 'G4q | C5q D5q E5h | D5w | C5w', chords: 'C | G7 | C', about: 'Test', source: 'Test' }] }) });
  w.HTMLElement.prototype.scrollIntoView = w.HTMLElement.prototype.scrollBy = () => {};
  for (const script of d.querySelectorAll('script[src]')) {
    const file = new URL(script.src).pathname.slice(1);
    if (script.type === 'module' || !/\/(music-notation|saxophone-fingerings|ireal|score-navigation|piano-chords|guitar-chords|triad-assistant|fake-book[^/]*)\.js$/.test(file)) continue;
    Object.defineProperty(d, 'currentScript', { value: script, configurable: true });
    w.eval(readFileSync(file, 'utf8'));
  }
  const settle = () => new Promise(r => setTimeout(r, 15));
  await settle();
  let queue = null; const real = w.FakeBookExport.fromQueue;
  w.FakeBookExport.fromQueue = (q, o) => { queue = q; return real(q, o); };
  return { w, d, errors, async set(sel, value) { const c = d.querySelector(sel); if (c.type === 'checkbox') c.checked = value; else c.value = value; c.dispatchEvent(new w.Event('change', { bubbles: true })); await settle(); assert.deepEqual(errors, []); },
    heard() { d.querySelector('[data-fb-export-midi]').click(); assert.deepEqual(errors, []); return queue; },
    shapes() { const all = [...d.querySelectorAll('[data-fb-sheet] .fb-mini-gtr')].map(s => s.getAttribute('aria-label')); assert.equal(all.length, 3, 'a diagram for each chord'); return all; } };
}

test('page: solo guitar is on the tab, on the diagrams and in the sound', async t => {
  const p = await page(t, { showTab: true, measureShapes: true }), plain = p.heard();
  assert.ok(plain.some(e => e.kind === 'bass') && !plain.some(e => e.guitar));
  await p.set('[data-fb-tab-style]', 'solo');
  assert.equal(p.d.querySelector('[data-fb-tab-sound]').checked, true, 'choosing it turns its sound on');
  const q = p.heard(), mel = q.filter(e => e.kind === 'mel');
  assert.equal(mel.length, 6); assert.ok(mel.every(e => e.guitar), 'the tune is played on the guitar');
  assert.ok(!q.some(e => e.kind === 'bass'), 'the thumb is the bass');
  assert.ok(q.filter(e => e.kind === 'pno').length >= 6 && q.filter(e => e.kind === 'pno').every(e => e.guitar), 'only the written part is played');
  for (const e of q.filter(e => e.kind === 'pno')) for (const { m, delay } of chordAttacks(e, e.dur, 'ballad')) assert.ok(Number.isFinite(m) && Number.isFinite(delay), 'every note has a time to start');
  assert.ok(Math.max(...mel.map(e => e.m)) <= 76, 'it sounds in the guitar’s range');
  assert.ok(p.shapes().every(s => /fingers/.test(s)), 'the diagrams show fingers: ' + p.shapes().join(' | '));
  await p.set('[data-fb-tab-sound]', false);
  assert.ok(p.heard().some(e => e.kind === 'bass') && !p.heard().some(e => e.guitar), 'and the band comes back');
});

test('page: the styles named after players say what they did, and leave the bass to the band', async t => {
  const p = await page(t, { showTab: true, measureShapes: true }), box = p.d.querySelector('[data-fb-ideas]');
  assert.equal(box.hidden, true, 'nothing to explain in a plain style');
  for (const [style, name, takesChords] of [['wes', 'Wes', true], ['wesOctaves', 'Wes', false], ['wesArc', 'Wes', null], ['evans', 'Evans', true]]) {
    await p.set('[data-fb-tab-style]', style);
    const q = p.heard(), mel = q.filter(e => e.kind === 'mel');
    assert.equal(mel.length, 6, style); assert.ok(mel.every(e => e.guitar), style + ': the tune is on the guitar');
    assert.ok(q.some(e => e.kind === 'bass'), style + ': the band’s bass plays the roots');
    if (takesChords !== null) assert.equal(q.some(e => e.kind === 'pno' && !e.guitar), !takesChords, style + ': who plays the chords');
    assert.equal(box.hidden, false); assert.match(box.textContent, new RegExp(name)); assert.match(box.textContent, /not a transcription/);
    assert.ok(box.querySelectorAll('li').length, style + ': at least one idea'); assert.ok(!/undefined|NaN/.test(box.textContent), box.textContent);
  }
  assert.match(box.textContent, /on piano, .* from the lowest string up/, 'the same chord on both instruments');
});

test('page: chord shapes by style, by place on the neck, with fingers you can hide', async t => {
  const p = await page(t, { measureShapes: true });
  for (const sel of ['[data-fb-guitar-voice]']) assert.deepEqual([...p.d.querySelectorAll(sel + ' optgroup')].map(g => g.label), ['Easy changes', 'Learn the neck', 'Jazz chords']);
  await p.set('[data-fb-guitar-voice]', 'caged');
  assert.ok(p.shapes().every(s => /, [CAGED] shape, fingers/.test(s)), p.shapes().join(' | '));
  await p.set('[data-fb-guitar-area]', '5');
  const frets = s => s.match(/(?:[x\d]+ ){5}[x\d]+/)[0].split(' ').filter(f => f !== 'x' && f !== '0').map(Number);
  assert.ok(p.shapes().every(s => Math.min(...frets(s)) >= 3), p.shapes().join(' | '));
  await p.set('[data-fb-grip-fingers]', false);
  assert.ok(p.shapes().every(s => !/fingers/.test(s)));
});
