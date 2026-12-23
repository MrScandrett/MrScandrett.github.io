// Chord accuracy: every chord the Fake Book can read, checked against a textbook table that shares no code with the parser.
// Each entry is the chord's formula in scale degrees; the notes, spellings, labels and voicings are all derived from it here.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as C from '../src/fake-book/chords.mjs';
import * as P from '../src/fake-book/pitches.mjs';
import { voiceChords, describeVoicing, permuteChords } from '../src/fake-book/voicing.mjs';
import { identify } from '../src/fake-book/diagram-voices.mjs';

const BOOK = {
  '': '1 3 5', m: '1 b3 5', dim: '1 b3 b5', aug: '1 3 #5', sus4: '1 4 5', sus2: '1 2 5', 5: '1 5', '(b5)': '1 3 b5',
  6: '1 3 5 6', m6: '1 b3 5 6', '6/9': '1 3 5 6 9', 'm6/9': '1 b3 5 6 9', add9: '1 3 5 9', madd9: '1 b3 5 9', add11: '1 3 5 11', 'add#11': '1 3 5 #11',
  7: '1 3 5 b7', maj7: '1 3 5 7', m7: '1 b3 5 b7', 'm(maj7)': '1 b3 5 7', dim7: '1 b3 b5 bb7', m7b5: '1 b3 b5 b7', '7sus4': '1 4 5 b7', '7sus2': '1 2 5 b7',
  9: '1 3 5 b7 9', maj9: '1 3 5 7 9', m9: '1 b3 5 b7 9', 'm(maj9)': '1 b3 5 7 9', '9sus4': '1 4 5 b7 9', '13sus4': '1 4 5 b7 9 13', '7sus4b9': '1 4 5 b7 b9',
  11: '1 5 b7 9 11', m11: '1 b3 5 b7 9 11', maj11: '1 3 5 7 9 11', 13: '1 3 5 b7 9 13', maj13: '1 3 5 7 9 13', m13: '1 b3 5 b7 9 13',
  '7b5': '1 3 b5 b7', '7#5': '1 3 #5 b7', aug7: '1 3 #5 b7', '7b9': '1 3 5 b7 b9', '7#9': '1 3 5 b7 #9', '7#11': '1 3 5 b7 #11', '7b13': '1 3 5 b7 b13',
  '9b5': '1 3 b5 b7 9', '9#5': '1 3 #5 b7 9', '9#11': '1 3 5 b7 9 #11', '13b9': '1 3 5 b7 b9 13', '13#9': '1 3 5 b7 #9 13', '13#11': '1 3 5 b7 9 #11 13',
  '7b5b9': '1 3 b5 b7 b9', '7b5#9': '1 3 b5 b7 #9', '7#5b9': '1 3 #5 b7 b9', '7#5#9': '1 3 #5 b7 #9', '7b9#9': '1 3 5 b7 b9 #9', '7b9#11': '1 3 5 b7 b9 #11',
  '7b9b13': '1 3 5 b7 b9 b13', '7#9b13': '1 3 5 b7 #9 b13', '7alt': '1 3 b7 b9 b13',
  'maj7#11': '1 3 5 7 #11', 'maj9#11': '1 3 5 7 9 #11', 'maj13#11': '1 3 5 7 9 #11 13', 'maj7#5': '1 3 #5 7', 'maj7b5': '1 3 b5 7',
  m7b9: '1 b3 5 b7 b9', m9b5: '1 b3 b5 b7 9', m11b5: '1 b3 b5 b7 9 11', 'm7#5': '1 b3 #5 b7', dim9: '1 b3 b5 bb7 9', 'm(maj7)b5': '1 b3 b5 7', '7no5': '1 3 b7', maj7no3: '1 5 7'
};
const ALIASES = {
  '': ['maj', 'M', 'major', 'Maj'], m: ['min', 'mi', '-', 'minor', 'Min'], 7: ['dom7'], dim: ['°', 'o', 'º'], aug: ['+', '#5', '(#5)', '+5'], sus4: ['sus'], add9: ['(add9)'],
  maj7: ['Maj7', 'MAJ7', 'Ma7', 'ma7', 'M7', 'Δ', 'Δ7', '△7', '^7', '^', 'j7', 'major7'], m7: ['min7', 'mi7', '-7', 'Min7', 'MI7', '−7'],
  dim7: ['°7', 'o7', 'º7'], m7b5: ['ø', 'ø7', 'h7', 'h', '-7b5', 'm7(b5)', 'min7b5', 'm7-5', 'm7♭5'], 'm(maj7)': ['mM7', 'm^7', '-^7', 'mΔ7', 'mΔ', 'mMaj7', 'mmaj7', '-maj7', 'min(maj7)', 'm/maj7'],
  aug7: ['+7', '7+', '7+5', '7aug'], '7#5': ['7(#5)', '7(+5)'], '6/9': ['69', '6(9)', '6add9'], 'm6/9': ['m69', '-69'], '7sus4': ['7sus', 'sus7', '7(sus4)'], '9sus4': ['9sus', 'sus9'], '13sus4': ['13sus'],
  '7b9': ['7(b9)', '7-9', '7♭9'], '7#9': ['7+9', '7(#9)', '7♯9'], '7#11': ['7+11', '7(#11)'], '7alt': ['alt', '7(alt)', '7ALT'], '7b9b13': ['7(b9,b13)', '7b13b9'],
  maj9: ['M9', 'Δ9', '^9', 'Maj9'], m9: ['min9', '-9'], 'maj7#11': ['maj7+11', 'M7#11', 'Δ#11', '^7#11'], 'maj7#5': ['+maj7', 'augmaj7', '+M7'], m9b5: ['ø9', 'h9'], m11b5: ['ø11']
};
const MAJOR = [0, 2, 4, 5, 7, 9, 11], mod = (n, m) => ((n % m) + m) % m;
const formula = text => text.split(' ').map(t => {
  const d = Number(t.replace(/\D/g, '')), a = (t.match(/#/g) || []).length - (t.match(/b/g) || []).length;
  return { d, a, iv: MAJOR[(d - 1) % 7] + 12 * Math.floor((d - 1) / 7) + a,
    label: d === 1 ? 'R' : t.replace('bb', '𝄫').replace('b', '♭').replace('#', '♯') };
});
const book = Object.entries(BOOK).map(([q, f]) => [q, formula(f)]);
const ROOTS = [0, 1, 2, 3, 4, 5, 6].flatMap(l => [-1, 0, 1].map(a => ({ l, a })));
const pc = p => mod(MAJOR[p.l] + p.a, 12), name = p => 'CDEFGAB'[p.l] + (p.a < 0 ? 'b'.repeat(-p.a) : '#'.repeat(p.a));
// A tone's letter is its degree counted from the root's letter; its accidental is whatever then reaches the pitch.
function spell(root, t) {
  const l = (root.l + t.d - 1) % 7;
  return name({ l, a: mod(pc(root) + t.iv - MAJOR[l] + 6, 12) - 6 });
}
const read = text => C.parseChordBar(text, { M: 4 }, 1)[0];
const plain = text => text.replace(/♭/g, 'b').replace(/♯/g, '#').replace(/𝄫/g, 'bb').replace(/𝄪/g, '##');
const pcs = (notes, root) => new Set(notes.map(n => mod(n - pc(root), 12)));

test('every chord has the textbook tones, each on its own letter, over all 21 written roots', () => {
  for (const [q, want] of book) for (const root of ROOTS) {
    const c = read(name(root) + q);
    assert.deepEqual(C.chordTones(c).map(name), want.map(t => spell(root, t)), name(root) + q);
  }
});

test('the usual ways of writing a chord all read as the same chord', () => {
  for (const [q, list] of Object.entries(ALIASES)) for (const other of list) {
    const c = read('C' + (/^[#b]/.test(other) ? '(' + other + ')' : other));
    assert.deepEqual(C.Q[c.q].iv, formula(BOOK[q]).map(t => t.iv), 'C' + other + ' as C' + q);
  }
  assert.throws(() => read('Cwobble'), /Unsupported chord quality/);
});

test('a printed chord name reads back as the same chord, with or without a slash bass', () => {
  for (const [q] of book) for (const root of ['C', 'Bb', 'F#']) for (const bass of ['', '/D', '/Bb', '/F#']) {
    const c = read(root + q + bass), shown = C.chordName(c), back = read(plain(shown));
    assert.deepEqual([name(back.root), C.Q[back.q].iv, back.bass], [name(c.root), C.Q[c.q].iv, c.bass], root + q + bass + ' prints as ' + shown);
    assert.equal(C.chordName({ root: c.root, q: c.q, bass: c.bass }), shown, 'typed and generated chords print alike');
  }
  assert.equal(C.chordName(read('C(b5)')), 'C(♭5)', 'C♭5 would be a chord on C♭');
  assert.equal(C.chordName(read('C-^7')), 'Cm(maj7)');
  assert.equal(C.chordName(read('Ch9')), 'Cø9');
});

test('degree labels come from the chord symbol, not from the key pressed', () => {
  for (const [q, want] of book) {
    const c = read('C' + q);
    assert.deepEqual(want.map(t => C.toneInfo(c.q, t.iv).label), want.map(t => t.label), 'C' + q);
    assert.deepEqual(C.chordRecipe(c).map(t => t.label), want.map(t => t.label), 'C' + q);
  }
  // One black key, four jobs.
  assert.deepEqual(['m', '7#9'].map(q => C.toneInfo(C.mapQuality(q), 3).label), ['♭3', '♯9']);
  assert.deepEqual(['6', 'dim7', '13'].map(q => C.toneInfo(q, 9).label), ['6', '𝄫7', '13']);
  assert.equal(C.toneInfo('', 1), null);
});

test('a slash bass keeps its written name, and chord tones on any key keep theirs', () => {
  for (const [chord, midi, want] of [['C/Bb', 46, 'B♭'], ['F/Eb', 51, 'E♭'], ['Am/Ab', 44, 'A♭'], ['D/F#', 54, 'F♯'], ['Db9/F', 59, 'C♭']]) {
    assert.equal(P.noteName(C.chordPitch(read(chord), midi)), want, chord);
  }
  assert.deepEqual(describeVoicing(read('Bdim7'), [59, 62, 65, 68]).spelled, ['B3', 'D4', 'F4', 'A♭4']);
  // Naming a hand-made shape: A/C♯ in F, never A/D♭.
  assert.equal(identify([49, 57, 64], read('A'), P.parseKey('F')).name, 'A/C♯');
});

test('an inversion puts the tone it is named for on the bottom', () => {
  const bottoms = { inv1: [3, 2, 4, 11], inv2: [5], inv3: [7, 6] };
  for (const [q, want] of book) for (const [mode, degrees] of Object.entries(bottoms)) {
    const root = { l: 0, a: 0 }, notes = voiceChords([{ root, q: C.mapQuality(q) }], mode)[0];
    const low = want.find(t => mod(t.iv - notes[0], 12) === 0);
    const target = degrees.find(d => want.some(t => t.d === d)) || 1;          // no such tone: root position
    assert.equal(low.d, target, 'C' + q + ' ' + mode);
  }
});

test('piano voicings sound every tone a hand can hold; shells keep the root, the 3rd (or its stand-in) and the 7th', () => {
  for (const [q, want] of book) for (const root of ROOTS) {
    const c = { root, q: C.mapQuality(q) }, all = new Set(want.map(t => mod(t.iv, 12)));
    for (const mode of ['root', 'inv1', 'inv2', 'inv3']) assert.deepEqual(pcs(voiceChords([c], mode)[0], root), all, `${name(root)}${q} ${mode}`);
    // The connected styles fit one hand: past five notes they leave out the plain 5th, then the plain 9th.
    const five = want.map(t => t.iv);
    for (const drop of [7, 14]) if (five.length > 5 && five.includes(drop)) five.splice(five.indexOf(drop), 1);
    for (const mode of ['smooth', 'common', 'open']) assert.deepEqual(pcs(voiceChords([c], mode)[0], root), new Set(five.map(n => mod(n, 12))), `${name(root)}${q} ${mode}`);
    for (const mode of ['shell', 'shellSmooth']) {
      const got = pcs(voiceChords([c], mode)[0], root);
      assert.ok([...got].every(n => all.has(n)), `${q} ${mode} adds nothing`);
      for (const t of want) if ([1, 3, 7].includes(t.d)) assert.ok(got.has(mod(t.iv, 12)), `${q} ${mode} keeps ${t.label}`);
    }
  }
});

test('changing key moves every tone by the same amount, keeps slash chords spelled and never prints a double sharp or flat root', () => {
  for (const from of ['C', 'F#', 'Db', 'A']) for (const to of P.MAJOR_KEYS) for (const q of ['', 'm', '7', 'dim7']) for (const root of ROOTS) {
    const c = { root, q: C.mapQuality(q) }, a = P.parseKey(from), b = P.parseKey(to), semis = P.keyPc(b) - P.keyPc(a);
    for (const t of C.chordTones(c).slice(1)) {
      const s = C.shiftChord({ ...c, bass: { l: t.l, a: t.a } }, a, b), where = `${C.chordName({ ...c, bass: t })} ${from}→${to}: ${C.chordName(s)}`;
      assert.equal(pc(s.root), mod(pc(root) + semis, 12), where);
      assert.equal(pc(s.bass), mod(t.pc + semis, 12), where);
      assert.ok(Math.abs(s.root.a) < 2 && Math.abs(s.bass.a) < 2, where);
      const tone = C.chordTones(s).find(x => x.pc === pc(s.bass));
      if (Math.abs(tone.a) < 2) assert.equal(name(s.bass), name(tone), where);
    }
  }
  assert.equal(C.chordName(C.shiftChord(read('Db/F'), P.parseKey('C'), P.parseKey('Db'))), 'D/F♯');
});

test('Roman numerals follow the spelling and are the same in every key', () => {
  const major = { 'C#dim7': '♯i°7', 'D#dim7': '♯ii°7', Ebdim7: '♭iii°7', 'F#dim7': '♯iv°7', 'G#dim7': '♯v°7', Db7: '♭II7', Gb7: '♭V7', 'F#m7b5': '♯ivø7', Ab: '♭VI', Bb7: '♭VII7',
    Bdim: 'vii°', Fm: 'iv', 'C/E': 'I/3', 'Cm(maj7)': 'imaj7', G9: 'V9', 'G7#9': 'V7♯9' };
  const minor = { Am: 'i', F: 'VI', 'G#dim7': '♯vii°7', 'F#m7b5': '♯viø7', Bb: '♭II', E7: 'V7', G: 'VII' };
  for (const [chords, home, isMinor, keys] of [[major, 'C', false, P.MAJOR_KEYS], [minor, 'A', true, P.MINOR_KEYS]]) {
    for (const [chord, want] of Object.entries(chords)) for (const to of keys) {
      const a = P.parseKey(home, isMinor), b = P.parseKey(to, isMinor);
      assert.equal(C.functionName(C.shiftChord(read(chord), a, b), b, 'roman'), want, `${chord} moved to ${to}`);
    }
  }
});

test('a tritone substitute has a readable root and is ♭II7 in every key', () => {
  for (const k of P.MAJOR_KEYS) {
    const key = P.parseKey(k), five = C.shiftChord(read('G7'), P.parseKey('C'), key), home = { root: { l: key.l, a: key.a }, q: '' };
    const [sub] = permuteChords([{ ...five, start: 0, dur: 4 }, { ...home, start: 4, dur: 4 }], key, { theoryTritone: true });
    assert.ok(Math.abs(sub.root.a) < 2, k + ': ' + C.chordName(sub));
    assert.equal(C.functionName(sub, key, 'roman'), '♭II7', k + ': ' + C.chordName(sub));
  }
});

test('every chord has a name in words', () => {
  const words = { 7: 'dominant seventh', '7b9': 'dominant seventh, flat ninth', 'maj9#11': 'major ninth, sharp eleventh', '13sus4': 'dominant thirteenth, suspended fourth', m9b5: 'half-diminished ninth',
    add9: 'major triad, added ninth', '7no5': 'dominant seventh, no fifth', aug7: 'augmented seventh', m11: 'minor eleventh' };
  for (const [q, want] of Object.entries(words)) assert.equal(C.Q[C.mapQuality(q)].name, want, q);
  for (const [q] of book) assert.match(C.Q[C.mapQuality(q)].name, /^[a-z][a-z,: -]+$/, q);
});

test('triads keep an altered fifth instead of putting the plain one back', () => {
  for (const [q, want] of [['7b5', [0, 4, 6]], ['7#5', [0, 4, 8]], ['7alt', [0, 4, 8]], ['m7#5', [0, 3, 8]], ['m7b5', [0, 3, 6]], ['7b9', [0, 4, 7]], ['7#11', [0, 4, 7]], ['11', [0, 5, 7]], ['9sus4', [0, 5, 7]]]) {
    assert.deepEqual(C.TRIADS[C.triadQuality(C.Q[C.mapQuality(q)].iv)], want, q);
  }
});

test('guitar grips play only chord tones and never drop a 3rd, a 7th or an altered tone', () => {
  const G = createRequire(import.meta.url)('../assets/js/lessons/fake-book-guitar-voice.js'), context = vm.createContext({ window: {} });
  const source = readFileSync(new URL('../assets/js/lessons/guitar-chords.js', import.meta.url), 'utf8');
  vm.runInContext(source.slice(0, source.indexOf('/* guitar-chords.js — plucked-string')), context);
  const GT = context.window.GuitarTheory;
  for (const [q, want] of book) {
    if (want.length < 3) continue;
    const type = { suffix: C.mapQuality(q), intervals: want.map(t => t.iv) }, root = { l: 3, a: 0 };
    for (const mode of ['smooth', 'shell']) {
      const [grip] = G.plan([{ rootPC: 5, type, bassPC: null }], mode, GT);
      assert.ok(grip, 'F' + q + ' ' + mode + ' has a grip');
      const got = pcs(grip.notes, root);
      assert.ok([...got].every(n => want.some(t => mod(t.iv, 12) === n)), 'F' + q + ' ' + mode);
      for (const t of want) if ([1, 3, 7].includes(t.d) || (mode === 'smooth' && t.a && t.d > 3)) assert.ok(got.has(mod(t.iv, 12)), `F${q} ${mode} keeps ${t.label}`);
    }
  }
});

/* ================================================================ on the page */
const { JSDOM } = await import('jsdom');
async function explorer(t, chords, stored = {}) {
  const dom = new JSDOM(readFileSync('lessons/music/theory/fake-book.html', 'utf8'), {
    url: 'https://example.org/lessons/music/theory/fake-book.html#tune=chart', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, d = w.document, bars = chords.split('|');
  t.after(() => w.close());
  for (const [k, v] of Object.entries(stored)) w.localStorage.setItem(k, JSON.stringify(v));
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.fetch = async () => ({ json: async () => ({ tunes: [{ id: 'chart', category: 'Test', title: 'Chart', composer: 'Test', year: '2026', style: 'Test', level: 'Test', key: 'C', mode: 'major', meter: [4, 4],
    tempo: 96, band: 'swing', feel: 'straight', pickup: 0, melody: bars.map(() => 'C5w').join(' | '), chords, about: 'Test', source: 'Test' }] }) });
  w.HTMLElement.prototype.scrollIntoView = w.HTMLElement.prototype.scrollBy = () => {};
  for (const script of d.querySelectorAll('script[src]')) {
    const file = new URL(script.src).pathname.slice(1);
    if (script.type === 'module' || !/\/(music-notation|saxophone-fingerings|ireal|score-navigation|piano-chords|guitar-chords|triad-assistant|fake-book[^/]*)\.js$/.test(file)) continue;
    Object.defineProperty(d, 'currentScript', { value: script, configurable: true });
    w.eval(readFileSync(file, 'utf8'));
  }
  const settle = () => new Promise(r => setTimeout(r, 15)), text = s => d.querySelector(s).textContent;
  await settle();
  return { w, d, text, async press(s) { d.querySelector(s).click(); await settle(); },
    recipe: () => [...d.querySelectorAll('[data-fb-recipe] li')].map(li => li.textContent + (li.classList.contains('is-out') ? ' out' : '')) };
}

test('page: the explorer names the chord, spells its tones and says what a shape leaves out', async t => {
  const p = await explorer(t, 'C7b9 | Bbdim7/C | C13#11');
  assert.equal(p.text('[data-fb-recipe-out]'), 'Not in this shape: G (5).', 'the page opens on guitar, whose C7♭9 grip has no 5th');
  await p.press('[data-engine-inst="piano"]');
  assert.equal(p.text('[data-fb-chordname]'), 'C7♭9');
  assert.match(p.text('[data-fb-chordinfo]'), /^Dominant seventh, flat ninth · bar 1 · (root|7th) on the bottom$/);
  assert.deepEqual(p.recipe(), ['Root C', '3 E', '5 G', '♭7 B♭', '♭9 D♭']);
  assert.equal(p.text('[data-fb-recipe-out]'), '');
  await p.press('[data-engine-inst="guitar"]');
  assert.match(p.text('[data-fb-chordnotes]'), /^Guitar plays: C3/, 'the guitar line lists the guitar’s own notes');
  await p.press('[data-fb-chord-step="1"]');
  assert.deepEqual(p.recipe().map(x => x.replace(' out', '')), ['Root B♭', '♭3 D♭', '♭5 F♭', '𝄫7 A𝄫', 'Bass C']);
  assert.match(p.text('[data-fb-chordinfo]'), /^Diminished seventh · bar 2 · C in the bass$/);
  await p.press('[data-fb-chord-step="1"]');
  assert.match(p.text('[data-fb-chordinfo]'), /root on the bottom$/);
  assert.deepEqual(p.recipe().filter(x => / out$/.test(x)), ['5 G out']);
  assert.equal(p.text('[data-fb-recipe-out]'), 'Not in this shape: G (5).');
});

test('page: a shape saved under an older chord name is still used', async t => {
  const p = await explorer(t, 'Cmmaj7 | F6/9', { 'fakebook:v1': { v: 1, id: 'chart', engineInst: 'guitar', posInst: 'guitar', chordShapes: { chart: { Cmmaj7: 'x,3,5,4,4,3' } } } });
  assert.equal(p.text('[data-fb-chordname]'), 'Cm(maj7)');
  assert.match(p.text('[data-fb-chordnotes]'), /^Guitar plays: C3\s+G3\s+B3\s+E♭4\s+G4$/);
});
