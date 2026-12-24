/* Polychords (two chords at once) and chords stacked in 4ths (pure, no DOM). */
import { CATALOG, above, makeChord, noteText, pcOf, readNote, symbolText, tones } from './theory.mjs';

const mod12 = n => ((n % 12) + 12) % 12;
const octave = (midi, a) => Math.floor((midi - a) / 12) - 1;
const labelled = (t, midi) => ({ ...t, midi, label: t.name + octave(midi, t.a) });
const pcsOf = list => [...new Set(list.map(t => t.pc))].sort((a, b) => a - b).join();

// The names players use for a triad on each of the twelve notes.
export const UPPER = {
  '': ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'],
  m: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B']
};
export const LOWER = [['', 'major triad'], ['m', 'minor triad'], ['7', 'dominant seventh'], ['maj7', 'major seventh'], ['m7', 'minor seventh'], ['bass', 'just the bass note']];

// The one-chord name for a set of notes over a root, if the library has it: { chord, without }. A plain 5th may be missing.
export function nameOver(root, notes) {
  const want = pcsOf(notes), read = e => makeChord(root, e.q);
  const by = pick => CATALOG.find(e => { const list = pick(read(e)); return list && pcsOf(list) === want; });
  const no5 = c => { const l = tones(c, { full: true }), f = l.find(t => t.token === '5'); return f && l.length > 3 ? l.filter(t => t !== f) : null; };
  const whole = by(c => tones(c, { full: true })) || by(c => tones(c));
  if (whole) return { chord: read(whole), without: '' };
  const short = by(no5);
  return short ? { chord: read(short), without: '5th' } : null;
}

const HEARD = ['1', '♭9', '9', '♯9', '3', '11', '♯11', '5', '♭13', '13', '♭7', '7'];
/* A triad over a chord (or over one bass note). Gives the notes of both hands with where each one sits over the low root, the
 * single name for the whole sound when there is one, what the triad adds, and any note a half step above a note below it. */
export function polychord(lowRoot, lowQ, highRoot, highQ) {
  const root = readNote(lowRoot), bass = lowQ === 'bass', base = 48 + pcOf(root);
  const lowTones = bass ? tones(makeChord(root, '')).slice(0, 1) : tones(makeChord(root, lowQ));
  const lower = lowTones.map(t => labelled(t, base + t.semis - (bass ? 12 : 0)));
  const high = makeChord(highRoot, highQ), triad = tones(high);
  let start = (bass ? 60 : lower.at(-1).midi + 1);
  while (mod12(start) !== triad[0].pc) start++;
  const over = pc => lowTones.find(t => t.pc === pc)?.token;
  const together = [...lowTones, ...triad], turned = bass && highRoot !== lowRoot && triad.some(t => t.pc === pcOf(root)), own = turned ? null : nameOver(root, together);
  const named = own && tones(own.chord, { full: true });
  const heard = pc => over(pc) || named?.find(t => t.pc === pc)?.token || HEARD[mod12(pc - pcOf(root))];
  const upper = triad.map(t => ({ ...labelled(t, start + t.semis), token: heard(t.pc), shared: !!over(t.pc) }));
  const added = upper.filter(t => !t.shared);
  // Over one bass note, the sound may be a chord on the triad's own root: D over a C bass is D7/C, and A♭ over C is A♭/C.
  let slash = null;
  if (bass && !own) {
    const top = turned ? { chord: high, without: '' } : nameOver(high.root, together);
    if (top && !top.without) slash = makeChord(high.root, top.chord.q, root);
  }
  const rubs = added.flatMap(t => lowTones.filter(l => mod12(t.pc - l.pc) === 1).map(l => ({ high: t.name, low: l.name })));
  return {
    lower, upper, added, rubs, name: own, slash,
    low: bass ? noteText(root) : symbolText(makeChord(root, lowQ)), high: symbolText(high), bass
  };
}

/* ---------------------------------------------------------------- 4ths */
const lift = (root, steps, semis) => { const n = above(root, steps + 1, semis); return { ...n, name: noteText(n), pc: pcOf(n) }; };
function place(root, list) {
  const base = 48 + pcOf(root);
  return list.map(x => labelled(lift(root, x[0], x[1]), base + x[1]));
}
// `count` notes, each a perfect 4th (five half steps) above the last.
export const fourths = (root, count) => place(root, Array.from({ length: count }, (_, i) => [i * 3, i * 5]));
// Three perfect 4ths with a major 3rd on top.
export const soWhat = root => place(root, [[0, 0], [3, 5], [6, 10], [9, 15], [11, 19]]);
// Three-note stacks on each step of the major scale, using only notes from the scale. Two of them hold an augmented 4th.
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const walk = root => Array.from({ length: 8 }, (_, i) => place(root, [0, 3, 6].map(up => [i + up, MAJOR[(i + up) % 7] + 12 * Math.floor((i + up) / 7)])));
// Every ordinary chord with exactly these notes. A stack of 4ths has no clear root, so there are usually several.
export function otherNames(notes) {
  return notes.flatMap((n, i) => {
    const hit = nameOver({ l: n.l, a: n.a }, notes);
    return hit && !hit.without ? [makeChord(hit.chord.root, hit.chord.q, i ? { l: notes[0].l, a: notes[0].a } : null)] : [];
  });
}
