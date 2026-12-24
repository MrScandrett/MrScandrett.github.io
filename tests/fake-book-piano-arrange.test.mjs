// Piano arrangements: rootless, stacked-4th and drop 3 chords, and whole parts for two hands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { Q, parseChordBar } from '../src/fake-book/chords.mjs';
import { parseTune } from '../src/fake-book/melody.mjs';
import { harmonize } from '../src/fake-book/reharm.mjs';
import { mod, parseKey } from '../src/fake-book/pitches.mjs';
import { voiceChords, describeVoicing, clearLowIntervals, VOICING, LED, SOLO } from '../src/fake-book/voicing.mjs';
import { colors } from '../src/fake-book/piano-styles.mjs';
import { arrangePiano, handsAt, HAND, LEAP } from '../src/fake-book/piano-arrange.mjs';

const C = parseKey('C', false), Cm = parseKey('C', true), NAT = [0, 2, 4, 5, 7, 9, 11], rootOf = c => mod(NAT[c.root.l] + c.root.a, 12);
const chart = (text, dur = 4) => text.split(' ').map((x, i) => ({ ...parseChordBar(x, { M: 4 }, 1)[0], start: i * dur, dur, bar: i + 1 }));
const names = (text, mode, key = C) => { const c = chart(text); return voiceChords(c, mode, [], { key }).map((n, i) => describeVoicing(c[i], n).spelled.map(x => x.replace(/\d/g, '')).join(' ')); };
const note = (midi, start, dur) => ({ p: midi === null ? null : { midi }, start, dur });
const near = (a, b) => Math.abs(a - b) < 1e-6;

test('rootless chords are the ones in the textbooks, and the hand hardly moves', () => {
  assert.deepEqual(names('Dm7 G7 Cmaj7', 'rootless'), ['F A C E', 'F A B D', 'E G B D'], '9ths join, roots leave');
  assert.deepEqual(names('Dm7b5 G7 Cm7', 'rootless', Cm)[1].split(' ').sort().join(' '), 'A♭ B D F', 'a V7 of a minor key takes the flat 9th');
  assert.deepEqual(names('Em7 A7 Dm7', 'rootless').slice(0, 2).map(n => n.split(' ').sort().join(' ')), ['B D E G', 'B♭ C♯ E G'], 'no F♯ over Em7 in C major');
  assert.deepEqual(names('C F', 'rootless').map(n => n.split(' ').length), [3, 3], 'a triad keeps its root');
  for (const name of ['C7', 'Cmaj7', 'Cm7', 'C9', 'C13', 'C7b9', 'C7#9', 'C7#5', 'C7#11', 'C7alt', 'C6', 'Cm6', 'C6/9', 'Cm9', 'Cdim7', 'Cm7b5', 'C7sus4']) {
    const [c] = chart(name), [notes] = voiceChords([c], 'rootless', [], { key: C }), heard = new Set(notes.map(n => mod(n, 12))), q = Q[c.q];
    q.iv.forEach((iv, i) => { if ([2, 6].includes(q.lo[i]) || (iv > 12 && ![14, 17].includes(iv)) || (q.lo[i] === 4 && iv !== 7)) assert.ok(heard.has(mod(iv, 12)), name + ' keeps ' + iv); });
    assert.ok(notes.at(-1) - notes[0] <= HAND, name + ' fits one hand');
  }
});

test('an added note stays out of the tune’s way', () => {
  const [c] = chart('Cmaj7');
  assert.ok(colors(c, { key: C }).includes(14));
  assert.ok(!colors(c, { key: C, over: [note(75, 0, 4)] }).includes(14), 'no D a half step from a held E♭');
  assert.ok(colors(c, { key: C, over: [note(75, 0, .25)] }).includes(14), 'a passing E♭ is no reason to leave it out');
});

test('stacked 4ths are 4ths, and drop 3 lowers the right note', () => {
  for (const [name, notes] of ['Dm7', 'G7', 'Cmaj7', 'Fmaj7', 'Em7', 'Am7'].map(n => [n, voiceChords(chart(n), 'quartal', [], { key: C })[0]])) {
    const gaps = notes.slice(1).map((n, i) => n - notes[i]);
    assert.ok(gaps.every((g, i) => g === 5 || g === 6 || (g === 4 && i === gaps.length - 1)), name + ' ' + gaps);
    assert.ok(gaps.filter(g => g === 6).length <= 1);
  }
  const [drop] = voiceChords(chart('Cmaj7'), 'drop3'), close = [...drop]; close[0] += 12; close.sort((a, b) => a - b);
  assert.ok(close.at(-1) - close[0] < 12 && close.indexOf(drop[0] + 12) === 1, 'put back, it is a close chord');
});

test('every style has a group, and asking a whole-part style only for chords gives the smooth ones', () => {
  for (const [id, v] of Object.entries(VOICING)) assert.ok(v.group && v.tip, id);
  const c = chart('Dm7 G7 C');
  for (const mode of SOLO) assert.deepEqual(voiceChords(c, mode), voiceChords(c, 'smooth'));
  assert.ok(LED.every(m => VOICING[m]) && SOLO.every(m => VOICING[m]));
});

const t44 = bars => ({ M: 4, bars, pickup: 0, meter: [4, 4] });
test('block chords: a chord under each note, the left hand an octave below, passing notes diminished', () => {
  const chords = chart('C7 F'), tune = [note(72, 0, 1), note(74, 1, .5), note(76, 1.5, 1.5), note(79, 3, .25), note(77, 3.25, .75), note(77, 4, 4)];
  const p = arrangePiano('block', chords, tune, t44(2));
  assert.deepEqual(p.left.map(h => h.notes[0]), tune.map(e => e.p.midi - 12));
  assert.deepEqual(p.byNote.get(tune[0]), [64, 67, 70, 72]);
  assert.deepEqual(p.byNote.get(tune[3]), [79], 'a quick note stays an octave');
  const [passing] = arrangePiano('block', chart('C'), [note(76, 0, 1.5), note(77, 1.5, .5), note(79, 2, 2)], t44(1)).passing;
  assert.equal(passing.p.midi, 77);
  assert.deepEqual(p.byNote.get(tune[5]).map(n => mod(n, 12)).sort((a, b) => a - b), [0, 5, 9]);
  assert.equal(p.solo, false, 'the bass player still plays');
});

test('stride: low note, chord, low 5th, chord; waltzes go low, chord, chord', () => {
  const p = arrangePiano('stride', chart('C'), [note(76, 0, 4)], t44(1));
  assert.deepEqual(p.left.map(h => [h.start, h.notes.length > 1]), [[0, false], [1, true], [2, false], [3, true]]);
  assert.deepEqual([p.left[0], p.left[2]].map(h => mod(h.notes[0], 12)), [0, 7]);
  const w = arrangePiano('stride', chart('C', 3), [note(76, 0, 3)], { M: 3, bars: 1, pickup: 0, meter: [3, 4] });
  assert.deepEqual(w.left.map(h => h.notes.length > 1), [false, true, true]);
  const jig = arrangePiano('stride', chart('C', 3), [note(76, 0, 3)], { M: 3, bars: 1, pickup: 0, meter: [6, 8] });
  assert.deepEqual(jig.left.map(h => h.start), [0, 1.5]);
  assert.equal(mod(arrangePiano('stride', chart('C/E'), [note(76, 0, 4)], t44(1)).left[0].notes[0], 12), 4, 'a slash chord’s bass note');
});

test('two-hand ballad: no hand holds a chord after it has changed', () => {
  const p = arrangePiano('spread', chart('Dm7 G7 Cmaj7'), [note(77, 0, 12)], t44(3));
  assert.deepEqual([...new Set(p.attacks.map(a => a.start))], [0, 4, 8]);
  assert.ok(p.attacks.every(a => near(a.end - a.start, 4)));
  assert.deepEqual(handsAt(p, [note(77, 0, 12)], 5), [...p.attacks.filter(a => a.start === 4).flatMap(a => a.notes), 77].sort((a, b) => a - b));
});

test('Bill Evans: rootless chords by small steps, and a triad over the 3rd and 7th on the way home', () => {
  const p = arrangePiano('evans', chart('Dm7 G7 Cmaj7'), [note(81, 0, 4), note(76, 4, 4), note(79, 8, 4)], t44(3), parseKey('C'));
  const names = i => p.left[i].notes.map(n => mod(n, 12));
  assert.equal(p.solo, false, 'the bass player has the roots');
  assert.ok([5, 0].includes(names(0)[0]), 'the 3rd or 7th of Dm7 on the bottom'); assert.ok(!names(0).includes(2)); assert.ok(!names(2).includes(0));
  assert.deepEqual(new Set(names(1)), new Set([11, 5]), 'only B and F under the triad');
  assert.deepEqual([...p.byNote.values()][1].map(n => mod(n, 12)), [8, 11, 4], 'an E major triad: the ♭9, 3rd and 13th of G7');
});

// The whole library, as written and with jazz chords. Split so the parts can run side by side.
const tunes = JSON.parse(readFileSync('data/fake-book.json', 'utf8')).tunes.map(parseTune).filter(t => t.chords.length > 1);
const JAZZ = { theorySevenths: true, theoryNinths: true, theoryApproach: true, theoryColor: true, theoryFlatNine: true, theoryTritone: true, theoryPassing: true };
// Share of chords with a tune whose 3rd or 7th is never heard: a tune that is very low or leaps leaves a hand no room.
const LIMITS = { block: [.025, .05], spread: [.075, .11], stride: [.002, .012], evans: [.03, .05] };
for (const style of ['block', 'spread', 'stride', 'evans']) for (const jazz of [0, 1]) test(`across the library: ${style}, ${jazz ? 'jazz chords' : 'as written'}`, () => {
  let chordsSeen = 0, bare = 0;
  for (const t of tunes) {
    const chords = jazz ? harmonize(t, JAZZ) : t.chords, part = arrangePiano(style, chords, t.events, t), tune = t.events.filter(e => e.p), id = t.raw.id;
    for (const [e, notes] of part.byNote) assert.equal(notes.at(-1), e.p.midi, id + ': the tune is on top, unchanged');
    for (const at of new Set([...part.attacks, ...tune].map(x => x.start))) {
      const held = hand => part.attacks.filter(a => a.hand === hand && a.start <= at + 1e-6 && a.end > at + 1e-6).flatMap(a => a.notes).sort((a, b) => a - b);
      const sung = tune.find(e => e.start <= at + 1e-6 && e.start + e.dur > at + 1e-6)?.p.midi, left = held('left'), right = held('right'), where = `${id} beat ${at}`;
      const whole = sung === undefined ? right : [...right, sung];
      assert.ok(!right.length || sung === undefined || right.at(-1) < sung, where + ': nothing above the tune in its own hand');
      assert.ok(!whole.length || whole.at(-1) - whole[0] <= HAND, where + ': right hand span');
      assert.ok(!left.length || left.at(-1) - left[0] <= HAND, where + ': left hand span');
      assert.ok(!left.length || !right.length || left.at(-1) < right[0], where + ': hands do not cross');
      if (style !== 'stride') assert.ok(clearLowIntervals([...left, ...right]) , where + ': not muddy');
    }
    if (style === 'stride') part.left.forEach((h, i) => { const b = part.left[i - 1]; if (b?.low && !h.low) assert.ok(h.notes[0] - b.notes[0] <= LEAP, id + ': a leap the hand can make'); });
    chords.forEach((c, ci) => {
      const mine = part.attacks.filter(a => a.ci === ci);
      assert.ok(mine.length || tune.some(e => e.start < c.start + c.dur && e.start + e.dur > c.start), id + ': no chord is skipped');
      if (!tune.length) return;
      const heard = new Set([...mine.flatMap(a => a.notes), ...tune.filter(e => e.start < c.start + c.dur - 1e-6 && e.start + e.dur > c.start + 1e-6).map(e => e.p.midi)].map(n => mod(n, 12)));
      chordsSeen++;
      if (Q[c.q].iv.some((iv, i) => [2, 6].includes(Q[c.q].lo[i]) && !heard.has(mod(rootOf(c) + iv, 12)))) bare++;
    });
  }
  assert.ok(bare / chordsSeen < LIMITS[style][jazz], `${(100 * bare / chordsSeen).toFixed(1)}% of chords miss a 3rd or 7th`);
});

/* ================================================================ on the page */
async function page(t, stored, melody = 'G4q | C5q D5q E5h | D5w | C5w') {
  const dom = new JSDOM(readFileSync('lessons/music/theory/fake-book.html', 'utf8'), {
    url: 'https://example.org/lessons/music/theory/fake-book.html#tune=chart', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, d = w.document, errors = [];
  w.addEventListener('error', e => errors.push(e.message));
  t.after(() => w.close());
  w.localStorage.setItem('fakebook:v1', JSON.stringify({ tune: 'chart', ...stored }));
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {}; w.HTMLAnchorElement.prototype.click = () => {};
  w.fetch = async () => ({ json: async () => ({ tunes: [{ id: 'chart', category: 'Test', title: 'Chart', composer: 'Test', year: '2026', style: 'Test', level: 'Test', key: 'C', mode: 'major', meter: [4, 4],
    tempo: 96, band: 'swing', feel: 'straight', pickup: 1, melody, chords: 'C | G7 | C', about: 'Test', source: 'Test' }] }) });
  w.HTMLElement.prototype.scrollIntoView = w.HTMLElement.prototype.scrollBy = () => {};
  for (const script of d.querySelectorAll('script[src]')) {
    const file = new URL(script.src).pathname.slice(1);
    if (script.type === 'module' || !/\/(music-notation|saxophone-fingerings|ireal|score-navigation|piano-chords|guitar-chords|triad-assistant|fake-book[^/]*)\.js$/.test(file)) continue;
    Object.defineProperty(d, 'currentScript', { value: script, configurable: true });
    w.eval(readFileSync(file, 'utf8'));
  }
  const settle = () => new Promise(r => setTimeout(r, 15));
  await settle();
  // The .mid export runs the player's own scheduler, so its queue is what a student hears.
  let queue = null; const real = w.FakeBookExport.fromQueue;
  w.FakeBookExport.fromQueue = (q, o) => { queue = q; return real(q, o); };
  return { w, d, errors, async pick(v) { d.querySelector(`input[name="fb-voicing"][value="${v}"]`).click(); await settle(); },
    heard() { d.querySelector('[data-fb-export-midi]').click(); assert.deepEqual(errors, []); return queue; }, staff: s => d.querySelectorAll('[data-fb-sheet] ' + s).length };
}

test('page: the parts are drawn on two staves, and the band makes room', async t => {
  const p = await page(t, {}), kinds = q => new Set(q.map(e => e.kind));
  assert.equal(p.staff('.fb-bn'), 0); assert.ok(kinds(p.heard()).has('bass'));
  for (const style of ['stride', 'spread', 'block']) {
    await p.pick(style);
    const q = p.heard();
    assert.ok(p.staff('.fb-bn') > 0, style + ' draws a left hand');
    assert.equal(kinds(q).has('bass'), style === 'block', style + ': one bass line, not two');
    assert.deepEqual([...new Set(q.filter(e => e.kind === 'pno').map(e => e.hand))].sort(), ['left', 'right'], style + ': only the written part is played');
    assert.equal(q.filter(e => e.kind === 'mel').length, 6);
  }
  assert.ok(p.heard().some(e => e.kind === 'pno' && e.hand === 'left' && e.b < Math.min(...p.heard().filter(x => x.kind === 'ui' && x.ui === 'bar').map(x => x.b))), 'the pickup is played too');
  await p.pick('spread'); assert.ok(p.staff('.fb-v2n') > 0, 'the ballad’s inner notes have their own voice');
  await p.pick('smooth'); assert.equal(p.staff('.fb-bn'), 0, 'and it all goes away again');
});

test('page: hands can be practised apart, and the picker is grouped', async t => {
  const p = await page(t, { player: 'piano', posInst: 'piano', voicing: 'stride', pianoStudy: 'left' });
  assert.deepEqual([...new Set(p.heard().filter(e => !['ui', 'end', 'click'].includes(e.kind)).map(e => e.hand))], ['left']);
  assert.deepEqual([...p.d.querySelectorAll('[data-fb-notation-voicing] optgroup')].map(g => g.label), ['One position', 'Flowing chords', 'Jazz piano', 'Solo piano with the tune']);
  assert.equal(p.d.querySelectorAll('[data-fb-voicing] .fb-chips-head').length, 4);
});

test('page: the lower staff’s clef sign matches where its notes are drawn', async t => {
  for (const [melody, same] of [['G4q | C5q D5q E5h | D5w | C5w', false], ['D5q | E5q F5q E5h | D5w | E5w', true]]) {
    const p = await page(t, {}, melody);
    await p.pick('block');
    const [upper, lower] = [...p.d.querySelectorAll('[data-fb-sheet] .fb-clef')].map(g => (g.querySelector('path') || g).getAttribute('d') || g.textContent);
    assert.ok(upper && lower); assert.equal(upper === lower, same, same ? 'a high left hand is in treble clef' : 'a low one is in bass clef');
  }
});
