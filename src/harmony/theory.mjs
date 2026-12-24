/* The one place the harmony lessons work out what a chord is (pure, no DOM).
 *
 * Reading, spelling and naming come from the Fake Book's chord engine, so a chord means the same thing on every page.
 * This file adds what a theory lesson needs on top: the complete theoretical stack (a Fake Book C13 leaves out the 11th,
 * as players do), chords and Roman numerals in all seven modes, and what a chord is doing in its key.
 *
 * A chord is { root: { l, a }, q, bass }: letter 0-6 (C-B), accidental, one plain quality key such as 'm7b5'.
 * A key is { tonic: { l, a }, mode }: mode 0-6, Ionian to Locrian. The tonic is the home note, never the parent key.
 */
import { LETTERS, NAT, ACC, mod, pitch, spellAt } from '../fake-book/pitches.mjs';
import { Q, mapQuality, parseChordBar, formatDisplayQuality, functionName, nashvilleParts, shiftChord } from '../fake-book/chords.mjs';

const STEPS = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_IV = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 9: 14, 11: 17, 13: 21 };
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
export const JOBS = ['Home', 'Away', 'Color', 'Away', 'Pull', 'Color', 'Pull'];
export const KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F', 'G♭'];

// `color` is the scale degree that sets a mode apart from plain major or natural minor; `cadence` shows it off.
export const MODES = [
  { name: 'Ionian', plain: 'Major', cadence: [1, 4, 0] },
  { name: 'Dorian', color: 6, like: 'minor', cadence: [0, 3, 0] },
  { name: 'Phrygian', color: 2, like: 'minor', cadence: [0, 1, 0] },
  { name: 'Lydian', color: 4, like: 'major', cadence: [0, 1, 0] },
  { name: 'Mixolydian', color: 7, like: 'major', cadence: [0, 6, 0] },
  { name: 'Aeolian', plain: 'Natural minor', cadence: [3, 6, 0] },
  { name: 'Locrian', color: 5, like: 'minor', cadence: [0, 1, 0] }
];

/* ---------------------------------------------------------------- notes */
export const noteText = p => LETTERS[p.l] + (ACC[p.a] ?? (p.a < 0 ? '♭' : '♯').repeat(Math.abs(p.a)));
export const pcOf = p => mod(NAT[p.l] + p.a, 12);
export function readNote(text) {
  const m = /^([A-Ga-g])(𝄫|𝄪|♭♭|♯♯|bb|##|♭|♯|b|#)?$/u.exec(String(text).trim());
  if (!m) throw new Error('“' + text + '” is not a note name.');
  const a = { '𝄫': -2, '♭♭': -2, bb: -2, '♭': -1, b: -1, '♯': 1, '#': 1, '𝄪': 2, '♯♯': 2, '##': 2 }[m[2]] || 0;
  return { l: LETTERS.indexOf(m[1].toUpperCase()), a };
}
const plainNote = p => LETTERS[p.l] + (p.a < 0 ? 'b' : '#').repeat(Math.abs(p.a));
// The note `degree` letters above `root` and `semis` half steps up: the letter comes from the degree, never from the sound.
export function above(root, degree, semis) {
  const r = pitch(root.l + 28, root.a), p = spellAt(r.dia + degree - 1, r.midi + semis);
  return { l: p.l, a: p.a };
}

/* ---------------------------------------------------------------- chords */
export function makeChord(root, q = '', bass = null) {
  const r = typeof root === 'string' ? readNote(root) : root, b = typeof bass === 'string' ? readNote(bass) : bass;
  // C+7 and C7♯5 are one chord, so they share one key.
  const plain = mapQuality(q).replace(/^aug(7|9|11|13)/, '$1#5');
  return { root: r, q: mapQuality(plain), bass: b && pcOf(b) !== pcOf(r) ? b : null };
}
// Reads what people type: Cmaj7, CΔ7, C6/9 (one chord, no slash bass), C6/9/E, B♭13(♯11)/D.
export function parseChord(text) {
  let s = String(text ?? '').replace(/\s+/g, '').replace(/𝄫/gu, 'bb').replace(/𝄪/gu, '##').replace(/♭/g, 'b').replace(/♯/g, '#');
  if (!s) throw new Error('Type a chord name, like Am7 or C6/9.');
  if (s.length > 28 || !/^[A-Ga-g]/.test(s) || /[:|]/.test(s)) throw new Error('Start with a note from A to G, like Am7 or C6/9.');
  if (/\/[A-G][b#]?(m|M|maj|min|dim|aug|sus|\d|[-+°øΔ△])/.test(s)) throw new Error('“' + text + '” is two chords at once. Build it under Polychords, or type one chord like C/E.');
  s = s[0].toUpperCase() + s.slice(1).replace(/\/([a-g])([b#]{0,2})$/, (_, n, acc) => '/' + n.toUpperCase() + acc);
  let read;
  try { read = parseChordBar(s, { M: 4 }, 1)[0]; }
  catch { throw new Error('“' + text + '” isn’t a chord name I can read. Try Am7, G7♭9 or C/E.'); }
  return makeChord(read.root, read.q, read.bass);
}
export const suffixText = q => formatDisplayQuality(q);
export const symbolText = c => noteText(c.root) + suffixText(c.q) + (c.bass ? '/' + noteText(c.bass) : '');
// Plain letters, for saving and for the Fake Book. It always reads back as the same chord.
export const plainSymbol = c => plainNote(c.root) + (/^[b#]/.test(c.q) ? '(' + c.q + ')' : c.q) + (c.bass ? '/' + plainNote(c.bass) : '');
export const sameChord = (a, b) => plainSymbol(a) === plainSymbol(b);
export function chordTitle(q) { mapQuality(q); return Q[q].name[0].toUpperCase() + Q[q].name.slice(1); }

/* A chord's tones, low to high: [{ d: 9, semis: 13, token: '♭9', l, a, name, pc }].
 * By default the tones a player keeps. `full` gives the whole theoretical stack: an 11th chord with its 3rd and a 13th
 * chord with its 11th, the notes players leave out because they rub a half step apart. */
export function tones(c, { full = false } = {}) {
  mapQuality(c.q);
  const list = Q[c.q].iv.map((semis, i) => ({ d: Q[c.q].lo[i] + 1, semis }));
  const number = Number(/^(?:mmaj|maj|dim|aug|m)?(\d+)/.exec(c.q)?.[1] || 0), has = d => list.some(t => t.d === d);
  if (full && !/sus|alt/.test(c.q)) {
    if (number === 11 && !has(3) && !/no3/.test(c.q)) list.push({ d: 3, semis: 4 });
    if (number === 13 && !has(11) && !/no11/.test(c.q)) list.push({ d: 11, semis: 17 });
  }
  return list.sort((x, y) => x.semis - y.semis).map(t => {
    const n = above(c.root, t.d, t.semis), alter = t.semis - MAJOR_IV[t.d];
    return { ...t, token: (ACC[alter] ?? '') + t.d, l: n.l, a: n.a, name: noteText(n), pc: pcOf(n) };
  });
}
// The bass of C/B♭ is not a chord tone, but it still has a place over the root: ♭7.
function addedBass(c) {
  const d = mod(c.bass.l - c.root.l, 7) + 1, semis = mod(pcOf(c.bass) - pcOf(c.root), 12);
  const alter = mod(semis - MAJOR_IV[d] + 6, 12) - 6;
  return { d, semis: semis - 12, token: (ACC[alter] ?? '') + d, l: c.bass.l, a: c.bass.a, name: noteText(c.bass), pc: pcOf(c.bass), added: true };
}
export const bassTone = c => c.bass ? tones(c, { full: true }).find(t => t.pc === pcOf(c.bass)) || addedBass(c) : null;
/* The chord as a stack from its bass note up, each tone with a `midi` pitch. For an inversion, every tone below the new
 * bass moves up by octaves until it is above it. */
export function stack(c, { full = true } = {}) {
  const base = 48 + pcOf(c.root), list = tones(c, { full }).map(t => ({ ...t, midi: base + t.semis }));
  if (!c.bass) return list;
  let low = list.find(t => t.pc === pcOf(c.bass));
  if (!low) { low = { ...addedBass(c) }; low.midi = base + low.semis; list.push(low); }
  for (const t of list) while (t !== low && t.midi <= low.midi) t.midi += 12;
  list.sort((x, y) => x.midi - y.midi);
  while (list[0].midi >= 60) list.forEach(t => { t.midi -= 12; });
  return list;
}
const ORDINAL = ['Root position', '1st inversion', '2nd inversion', '3rd inversion'];
const FIGURES = { 3: ['', '6', '6/4'], 4: ['7', '6/5', '4/3', '4/2'] };
// Inversions are numbered for triads and seventh chords. Bigger chords just name the bass note.
export function inversion(c) {
  if (!c.bass) return { index: 0, name: ORDINAL[0], figure: '' };
  const list = tones(c, { full: true }), index = list.findIndex(t => t.pc === pcOf(c.bass)), stacked = list.every(t => t.d % 2 === 1 && t.d < 8);
  if (index < 0) return { index: -1, name: noteText(c.bass) + ' in the bass (not a chord tone)', figure: '' };
  return stacked ? { index, name: ORDINAL[index], figure: FIGURES[list.length]?.[index] || '' } : { index, name: list[index].name + ' in the bass', figure: '' };
}

/* ---------------------------------------------------------------- the library */
// [quality, first level that shows it, family, other ways it is written]
const ENTRIES = [
  ['', 1, 'Triads', 'maj M'], ['m', 1, 'Triads', 'min -'], ['dim', 1, 'Triads', '° o'], ['aug', 2, 'Triads', '+ (#5)'], ['5', 2, 'Triads', ''], ['b5', 4, 'Triads', '(b5)'],
  ['sus4', 2, 'Suspended', 'sus'], ['sus2', 2, 'Suspended', ''], ['7sus4', 2, 'Suspended', '7sus sus7'], ['9sus4', 3, 'Suspended', '9sus'], ['13sus4', 3, 'Suspended', '13sus'],
  ['7sus2', 3, 'Suspended', ''], ['maj7sus2', 4, 'Suspended', 'Δsus2'], ['maj7sus4', 4, 'Suspended', 'Δsus'],
  ['add9', 2, 'Sixths and added notes', ''], ['madd9', 3, 'Sixths and added notes', 'm(add9)'], ['6', 2, 'Sixths and added notes', 'maj6'], ['m6', 2, 'Sixths and added notes', 'min6 -6'],
  ['6add9', 3, 'Sixths and added notes', '6/9 69'], ['m6add9', 3, 'Sixths and added notes', 'm6/9 m69'],
  ['b6', 4, 'Sixths and added notes', '(b6)'], ['mb6', 4, 'Sixths and added notes', '-b6'],
  ['7', 2, 'Sevenths', 'dom7'], ['maj7', 2, 'Sevenths', 'M7 Δ7 Δ'], ['m7', 2, 'Sevenths', 'min7 -7'], ['m7b5', 2, 'Sevenths', 'ø7 ø min7b5'], ['dim7', 2, 'Sevenths', '°7 o7'],
  ['mmaj7', 3, 'Sevenths', 'm(maj7) mM7 -Δ7'], ['maj7#5', 4, 'Sevenths', 'augmaj7'], ['maj7b5', 4, 'Sevenths', ''], ['mmaj7b5', 4, 'Sevenths', '°Δ'], ['mmaj7#5', 4, 'Sevenths', '-Δ+'],
  ['9', 3, 'Ninths', 'dom9'], ['maj9', 3, 'Ninths', 'M9 Δ9'], ['m9', 3, 'Ninths', 'min9 -9'], ['m9b5', 4, 'Ninths', 'ø9'], ['mmaj9', 4, 'Ninths', 'm(maj9)'],
  ['maj7b9', 4, 'Ninths', 'Δb9'], ['maj7#9', 4, 'Ninths', 'Δ#9'], ['mmaj7b9', 4, 'Ninths', '-Δb9'],
  ['11', 3, 'Elevenths', ''], ['m11', 3, 'Elevenths', 'min11 -11'], ['maj7#11', 3, 'Elevenths', 'M7#11 Δ7#11'], ['maj9#11', 4, 'Elevenths', 'M9#11'],
  ['maj11', 4, 'Elevenths', 'M11 Δ11'], ['m9#11', 4, 'Elevenths', '-9#11'], ['mmaj11', 4, 'Elevenths', 'm(maj11) -Δ11'], ['mmaj9#11', 4, 'Elevenths', '-Δ9#11'],
  ['13', 3, 'Thirteenths', 'dom13'], ['maj13', 3, 'Thirteenths', 'M13 Δ13'], ['m13', 3, 'Thirteenths', 'min13 -13'], ['maj13#11', 4, 'Thirteenths', 'M13#11'],
  ['m13#11', 4, 'Thirteenths', '-13#11'], ['mmaj13', 4, 'Thirteenths', 'm(maj13) -Δ13'], ['mmaj13#11', 4, 'Thirteenths', '-Δ13#11'],
  ['7b9', 4, 'Altered dominants', '7-9 7(b9)'], ['7#9', 4, 'Altered dominants', '7+9 7(#9)'], ['7b5', 4, 'Altered dominants', '7-5'], ['7#5', 4, 'Altered dominants', '7+ aug7 +7'],
  ['7#11', 4, 'Altered dominants', '7(#11)'], ['7b13', 4, 'Altered dominants', '7(b13)'], ['9#11', 4, 'Altered dominants', ''], ['13b9', 4, 'Altered dominants', ''], ['13#11', 4, 'Altered dominants', ''],
  ['7b9b13', 4, 'Altered dominants', ''], ['7alt', 4, 'Altered dominants', 'alt'],
  ['7b5b9', 4, 'Altered dominants', ''], ['7b5#9', 4, 'Altered dominants', ''], ['7#5b9', 4, 'Altered dominants', '+7b9'], ['7#5#9', 4, 'Altered dominants', '+7#9']
];
export const CATALOG = ENTRIES.map(([q, level, family, also]) => ({ q, level, family, also: also.split(' ').filter(Boolean), suffix: suffixText(q), title: chordTitle(q) }));

/* ---------------------------------------------------------------- keys and modes */
export const makeKey = (tonic, mode = 0) => ({ tonic: typeof tonic === 'string' ? readNote(tonic) : tonic, mode });
const stepsOf = mode => STEPS.map((_, i) => mod(STEPS[(mode + i) % 7] - STEPS[mode], 12));
export const scaleNotes = k => stepsOf(k.mode).map((semis, i) => above(k.tonic, i + 1, semis));
// The major scale with the same notes, and the way back: D Dorian belongs to C.
export const parentOf = k => scaleNotes(k)[(7 - k.mode) % 7];
export const keyFromParent = (parent, mode) => makeKey(scaleNotes(makeKey(parent, 0))[mode], mode);
export function modeText(k) {
  const m = MODES[k.mode];
  return noteText(k.tonic) + (k.mode === 0 ? ' major' : k.mode === 5 ? ' minor' : ' ' + m.name);
}
// The note that gives a mode its flavour, and what it would have been: D Dorian → B, instead of B♭.
export function colorNote(k) {
  const m = MODES[k.mode];
  if (!m.color) return null;
  const plain = scaleNotes(makeKey(k.tonic, m.like === 'minor' ? 5 : 0))[m.color - 1];
  return { note: noteText(scaleNotes(k)[m.color - 1]), degree: m.color, instead: noteText(plain), like: m.like };
}
// The chord built by stacking every other scale note on degree i (0-6): 3, 4 or 5 notes.
export function scaleChord(k, i, size = 4) {
  const s = stepsOf(k.mode), up = n => s[(i + n) % 7] + (i + n > 6 ? 12 : 0) - s[i];
  const third = up(2), fifth = up(4), triad = fifth === 6 ? 'dim' : third === 3 ? 'm' : '';
  let q = triad;
  if (size > 3) {
    const seventh = up(6), number = size > 4 && up(1) === 2 ? '9' : '7';
    q = (seventh === 11 ? 'maj' : triad ? 'm' : '') + number + (triad === 'dim' ? 'b5' : '') + (size > 4 && up(1) === 1 ? 'b9' : '');
  }
  return makeChord(scaleNotes(k)[i], q);
}

/* ---------------------------------------------------------------- what a chord does in a key */
function degreeIn(k, note) {
  const s = stepsOf(k.mode), n = note.was || note, step = mod(n.l - k.tonic.l, 7), d = mod(pcOf(n) - pcOf(k.tonic), 12);
  const a = mod(d - s[step] + 6, 12) - 6;
  if (Math.abs(a) <= 1) return { step, a };
  const plain = s.indexOf(d);
  return plain >= 0 ? { step: plain, a: 0 } : { step: s.findIndex(x => x === d + 1), a: -1 };
}
const sign = a => (a < 0 ? '♭' : a > 0 ? '♯' : '');
/* Roman numerals count from the selected scale's own steps, so a scale chord never needs a ♭ or ♯ (A minor: i VI VII, as in
 * the Fake Book). Nashville numbers always count from the major scale on the same home note (1m ♭6 ♭7). */
export function analyse(c, k) {
  const at = degreeIn(k, c.root), major = { ...k.tonic, minor: false }, solo = { ...c, bass: null };
  const [, head, tail] = /^[♭♯]?([IV]+|[iv]+)(.*)$/.exec(functionName(solo, major, 'roman'));
  const low = head === head.toLowerCase();
  const spell = g => sign(g.a) + (low ? NUMERALS[g.step].toLowerCase() : NUMERALS[g.step]);
  let roman = spell(at) + tail;
  if (c.bass) { const b = degreeIn(k, c.bass); roman += '/' + sign(b.a) + (b.step + 1); }
  const scale = scaleNotes(k), pcs = scale.map(pcOf), all = tones(c, { full: true }).concat(c.bass ? bassTone(c) : []);
  const outside = all.filter((t, i) => !pcs.includes(t.pc) && all.findIndex(x => x.pc === t.pc) === i).map(t => t.name);
  const applied = outside.length ? appliedTo(c, k, at) : '';
  const role = !outside.length ? JOBS[at.step] : applied && at.step ? 'Pull' : at.a ? 'Color' : JOBS[at.step];
  return { roman, nashville: functionName(c, major, 'nashville'), role, step: at.step, alter: at.a, outside, applied, borrowed: outside.length ? borrowedFrom(c, k) : '' };
}
// The same number as charts print it, with the extension raised: 1⁶ᐟ⁹ never reads as sixteen.
export function nashvilleMarks(c, k) {
  const p = nashvilleParts(c, { ...k.tonic, minor: false });
  return { base: p.base.replace('−', 'm'), sup: p.sup, bass: p.bass };
}
// A chord with notes from outside the key often points at the next one: D7 in C is V7/V, A♭7 is the tritone substitute of V.
function appliedTo(c, k, at) {
  const list = tones(c), third = list.find(t => t.d === 3), seventh = list.find(t => t.d === 7), fifth = list.find(t => t.d === 5);
  if (!third) return '';
  const dominant = third.semis === 4 && (!seventh || seventh.semis === 10), leading = third.semis === 3 && fifth?.semis === 6;
  if (!dominant && !leading) return '';
  const root = mod(pcOf(c.root) - pcOf(k.tonic), 12), s = stepsOf(k.mode), home = root === (dominant ? 7 : 11);
  if (home) return '';
  for (let i = 1; i < 7; i++) {
    const target = scaleChord(k, i, 3);
    if (target.q === 'dim' || mod(s[i] + (dominant ? 7 : 11), 12) !== root) continue;
    const name = dominant ? (seventh ? 'V7' : 'V') : seventh ? (seventh.semis === 9 ? 'vii°7' : 'viiø7') : 'vii°';
    return name + '/' + analyse(target, k).roman;
  }
  return dominant && seventh && root === 1 && at.step === 1 ? 'subV7' : '';
}
function borrowedFrom(c, k) {
  if (k.mode !== 0 && k.mode !== 5) return '';
  const other = makeKey(k.tonic, k.mode ? 0 : 5), pcs = scaleNotes(other).map(pcOf);
  return tones(c).every(t => pcs.includes(t.pc)) ? modeText(other) : '';
}

// Moves a chord from one home note to another, keeping its spelling sensible (never a double-sharp root).
export function transpose(c, from, to) {
  const key = k => ({ ...k.tonic, minor: k.mode === 5 }), moved = shiftChord(c, key(from), key(to));
  return { root: moved.root, q: c.q, bass: moved.bass || null };
}
