/* A student's progression: any chord, any length, major or minor (pure, no DOM).
 *
 * { key: { tonic, mode: 0 | 5 }, chords: [{ c, beats }], tempo, style, sound }. Every edit returns a new progression and
 * leaves the old one alone, which is all the undo history needs. Saved as plain chord names, so a file is readable and
 * anything odd in it is dropped rather than trusted.
 */
import { VOICING, voiceChords } from '../fake-book/voicing.mjs';
import { KEYS, makeKey, keyFromParent, noteText, readNote, parseChord, plainSymbol, scaleChord, scaleNotes, transpose, makeChord, analyse, sameChord, pcOf } from './theory.mjs';

export const MAX = 32, BEATS = [1, 2, 3, 4, 6, 8];
const TIPS = {
  smooth: 'Shared notes stay where they are and the others move by small steps.',
  root: 'Every chord is stacked from its root, so the whole hand jumps. Compare it with Smooth progression.',
  open: 'The second-highest note drops an octave, so there is air between the notes.',
  rootless: 'Your hand leaves the root to the bass and may add a 9th that fits the key. Triads keep their root.',
  shellSmooth: 'Only the root, the 3rd and one color note (usually the 7th), joined by small steps.'
};
export const STYLES = Object.keys(TIPS).map(id => ({ id, label: VOICING[id].label, tip: TIPS[id] }));
export const SOUNDS = [['piano', 'Piano'], ['organ', 'Organ'], ['harp', 'Harp'], ['pluck', 'Guitar'], ['strings', 'Strings'], ['flute', 'Flute']];
export const tonicsFor = minor => KEYS.map(k => noteText(keyFromParent(k, minor ? 5 : 0).tonic));

export function create({ tonic = 'C', minor = false, chords = [], tempo = 100, style = 'smooth', sound = 'piano' } = {}) {
  return { key: makeKey(tonic, minor ? 5 : 0), chords: chords.map(x => Array.isArray(x) ? { c: parseChord(x[0]), beats: x[1] } : { c: parseChord(x), beats: 4 }), tempo, style, sound };
}
// Degrees 0-6 in the progression's key: the starters, and progressions saved before chords were free.
export const fromDegrees = (p, degrees, size = 3) => ({ ...p, chords: degrees.map(i => ({ c: scaleChord(p.key, i, size), beats: 4 })) });

/* ---------------------------------------------------------------- edits */
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const put = (p, chords) => ({ ...p, chords });
export function add(p, c, { beats = 4, at = p.chords.length } = {}) {
  if (p.chords.length >= MAX) return p;
  return put(p, [...p.chords.slice(0, at), { c, beats }, ...p.chords.slice(at)]);
}
export const remove = (p, i) => put(p, p.chords.filter((_, n) => n !== i));
export const duplicate = (p, i) => p.chords[i] ? add(p, p.chords[i].c, { beats: p.chords[i].beats, at: i + 1 }) : p;
export function move(p, from, to) {
  const at = clamp(to, 0, p.chords.length - 1);
  if (!p.chords[from] || at === from) return p;
  const list = p.chords.slice(), [x] = list.splice(from, 1);
  list.splice(at, 0, x);
  return put(p, list);
}
export const change = (p, i, patch) => put(p, p.chords.map((x, n) => n === i ? { ...x, ...patch } : x));

/* A new home note moves every chord by the same distance. Changing major to minor (or back) swaps each scale chord for the
 * one on the same step, keeps the major V that minor keys borrow, and leaves chords from outside the key as they are. */
export function setKey(p, tonic, minor = p.key.mode === 5) {
  const to = makeKey(tonic, minor ? 5 : 0), same = makeKey(to.tonic, p.key.mode);
  let chords = p.chords;
  if (noteText(to.tonic) !== noteText(p.key.tonic)) chords = chords.map(x => ({ ...x, c: transpose(x.c, p.key, same) }));
  if (to.mode !== p.key.mode) chords = chords.map(x => ({ ...x, c: swapMode(x.c, same, to) }));
  return { ...p, key: to, chords };
}
function swapMode(c, from, to) {
  if (c.bass) return c;
  for (let i = 0; i < 7; i++) for (const size of [3, 4, 5]) {
    if (!sameChord(scaleChord(from, i, size), c)) continue;
    if (i === 4 && to.mode === 5) return size === 5 ? makeChord(c.root, '7b9') : c;
    return scaleChord(to, i, size);
  }
  return c;
}

/* ---------------------------------------------------------------- the chords on offer */
export function palette(key, size = 3, level = 4) {
  const seventh = size > 3, home = noteText(key.tonic), minor = key.mode === 5, notes = scaleNotes(key);
  const groups = [{ name: 'Chords in ' + home + (minor ? ' minor' : ' major'), chords: notes.map((_, i) => scaleChord(key, i, size)) }];
  if (minor) {
    const raised = { ...scaleNotes(makeKey(key.tonic, 0))[6] };
    groups.push({ name: 'With a raised 7th (' + noteText(raised) + ')', note: 'Minor keys often borrow this note so the V chord pulls harder.',
      chords: [makeChord(notes[4], seventh ? '7' : ''), makeChord(raised, seventh ? 'dim7' : 'dim')] });
  }
  if (level >= 3) groups.push({ name: 'Secondary dominants', note: 'Each one points at another chord in the key.',
    chords: [1, 2, 3, 4, 5, 6].filter(i => scaleChord(key, i, 3).q !== 'dim')
      // A 5th above the target. In minor, the V of III is already in the key as VII7.
      .map(i => makeChord(scaleNotes(makeKey(notes[i], 0))[4], '7')).filter(c => analyse(c, key).outside.length) });
  if (level >= 4) {
    const other = makeKey(key.tonic, minor ? 0 : 5), sub = { l: (key.tonic.l + 1) % 7, a: 0 };
    sub.a = ((pcOf(key.tonic) + 1 - pcOf(sub) + 18) % 12) - 6;
    groups.push({ name: 'Borrowed from ' + home + (minor ? ' major' : ' minor'), note: 'Same home note, different color.',
      chords: (minor ? [0, 3] : [1, 2, 3, 5, 6]).map(i => scaleChord(other, i, size)) });
    groups.push({ name: 'Tritone substitute', note: 'Stands in for V7.', chords: [makeChord(Math.abs(sub.a) > 1 ? { l: key.tonic.l, a: key.tonic.a + 1 } : sub, '7')] });
  }
  return groups;
}

/* ---------------------------------------------------------------- playing it */
export function timeline(p) {
  let at = 0;
  return p.chords.map(x => { const e = { start: at, beats: x.beats }; at += x.beats; return e; });
}
export const totalBeats = p => p.chords.reduce((sum, x) => sum + x.beats, 0);
// The notes for each chord: the hand's voicing, and a bass note below it (the written slash bass, or the root).
export function voiced(p) {
  if (!p.chords.length) return [];
  const key = { ...p.key.tonic, minor: p.key.mode === 5 }, starts = timeline(p);
  const list = voiceChords(p.chords.map((x, i) => ({ ...x.c, start: starts[i].start, dur: x.beats })), p.style, [], { key });
  return list.map((hand, i) => {
    const c = p.chords[i].c;
    return { hand: hand.slice(), bass: 36 + pcOf(c.bass || c.root) };
  });
}
// Bars of 4/4 for the Fake Book: ['C', 'Am:2 F:2']. A chord held over a bar line is written again, and the last bar is filled.
export function bars(p) {
  const out = [];
  let room = 0;
  for (const x of p.chords) for (let left = x.beats; left > 0;) {
    if (!room) { out.push([]); room = 4; }
    const n = Math.min(left, room);
    out.at(-1).push([plainSymbol(x.c), n]);
    left -= n; room -= n;
  }
  if (room && out.length) out.at(-1).at(-1)[1] += room;
  return out.map(bar => bar.length === 1 ? bar[0][0] : bar.map(([name, n]) => name + ':' + n).join(' '));
}

/* ---------------------------------------------------------------- saving */
export const save = p => ({ v: 2, key: noteText(p.key.tonic), minor: p.key.mode === 5, chords: p.chords.map(x => [plainSymbol(x.c), x.beats]), tempo: p.tempo, style: p.style, sound: p.sound });
export function load(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const minor = raw.minor === true;
  let tonic = 'C';
  try { tonic = noteText(readNote(raw.key)); } catch { /* a key we don't know: C */ }
  if (!tonicsFor(minor).includes(tonic)) tonic = minor ? 'A' : 'C';
  const base = create({ tonic, minor });
  // Before version 2 a loop was a list of scale degrees.
  if (Array.isArray(raw.loop)) return fromDegrees(base, raw.loop.filter(d => Number.isInteger(d) && d >= 0 && d < 7).slice(0, MAX));
  const chords = (Array.isArray(raw.chords) ? raw.chords : []).slice(0, MAX).flatMap(x => {
    try { return [{ c: parseChord(x[0]), beats: BEATS.includes(x[1]) ? x[1] : 4 }]; } catch { return []; }
  });
  return { ...base, chords, tempo: clamp(Math.round(Number(raw.tempo)) || 100, 50, 160),
    style: STYLES.some(s => s.id === raw.style) ? raw.style : 'smooth', sound: SOUNDS.some(s => s[0] === raw.sound) ? raw.sound : 'piano' };
}

/* ---------------------------------------------------------------- undo and redo */
export function history(now, limit = 100) {
  const past = [], future = [];
  return {
    get now() { return now; },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    push(next) {
      if (next === now) return now;
      past.push(now);
      if (past.length > limit) past.shift();
      future.length = 0;
      return (now = next);
    },
    // A change that isn't worth its own undo step (dragging the speed slider).
    replace(next) { return (now = next); },
    undo() { if (past.length) { future.push(now); now = past.pop(); } return now; },
    redo() { if (future.length) { past.push(now); now = future.pop(); } return now; }
  };
}
