/* A chord's name says which notes belong to it. A voicing says which of them you play, and where (pure, no DOM).
 *
 * Each recipe picks tones from the chord and places them in half steps above the root; settle() then moves the whole shape
 * by octaves so it sits where a piano sounds clear. Every card reports only what was worked out here: what is left out and
 * why, how far each hand reaches, and whether the low notes crowd each other.
 */
import { tones, bassTone, pcOf } from './theory.mjs';

const REACH = 12;   // an octave: the span asked of one hand
const crowded = notes => notes.some((low, i) => notes.slice(i + 1).some(n => (n - low <= 2 && low < 53) || (n - low <= 4 && low < 48)));

function roles(c) {
  let list = tones(c);
  const find = (...ds) => ds.map(d => list.find(t => t.d === d)).find(Boolean);
  // Six or more notes: the plain 5th goes first. It is the note a listener misses least.
  if (list.length > 5) list = list.filter(t => !(t.d === 5 && t.semis === 7));
  const r = { list, root: find(1), third: find(3, 4, 2, 11), fifth: find(5), seventh: find(7, 6) };
  r.upper = list.filter(t => t.d > 7 && t !== r.third);
  return r;
}
const put = (t, octave = 0) => t && { t, at: t.semis + 12 * octave };

export const RECIPES = [
  { id: 'stack', name: 'Complete stack', low: 48, idea: 'Every note the name asks for, in order. Good for learning a chord, often thick to play.',
    build: c => tones(c, { full: true }).map(t => put(t)) },
  { id: 'inv1', name: '1st inversion', low: 50, idea: 'The same three notes with the middle one on the bottom. Handy for moving to a neighboring chord.',
    build: (c, r) => r.list.length === 3 && r.third && r.fifth && [put(r.third), put(r.fifth), put(r.root, 1)] },
  { id: 'inv2', name: '2nd inversion', low: 50, idea: 'The 5th on the bottom. It sounds less settled, so it often leads somewhere.',
    build: (c, r) => r.list.length === 3 && r.third && r.fifth && [put(r.fifth), put(r.root, 1), put(r.third, 1)] },
  { id: 'rootless', name: 'Rootless jazz', low: 50, band: true, idea: 'The bass player has the root, so your hand is free for the color notes.',
    build: (c, r) => r.seventh && r.third && (l => l.length > 4 ? l.filter(x => x.t.d !== 5) : l)(r.list.filter(t => t !== r.root).map(t => put(t))) },
  { id: 'open', name: 'Open voicing', low: 43, idea: 'The 3rd moves up an octave, so there is air between the notes.', build: (c, r) => spreadOut(r, 0) },
  { id: 'shell', name: 'Shell', low: 48, idea: 'Root, 3rd and 7th: the smallest shape that still says which chord it is.',
    build: (c, r) => r.seventh && r.third && [put(r.root), put(r.third), put(r.seventh), put(r.upper.at(-1))] },
  { id: 'drop2', name: 'Drop 2', low: 50, idea: 'Take a close chord and drop its second-highest note an octave. Guitar and horn sections use it constantly.',
    build: (c, r) => r.list.length === 4 && !r.upper.length && r.list.map((t, i) => put(t, i === 2 ? -1 : 0)) },
  { id: 'wide', name: 'Wide arrangement', low: 31, idea: 'A deep root with the colors high above it, like a band spread across the stage.', build: (c, r) => spreadOut(r, -1) },
  { id: 'close', name: 'Close upper structure', low: 55, idea: 'All the colors packed inside one octave. Bright and dense.',
    build: (c, r) => r.upper.length > 0 && r.list.map(t => put(t, t.semis > 11 ? -1 : 0)) }
];
function spreadOut(r, drop) {
  if (!r.third) return null;
  const middle = r.fifth || r.seventh;
  if (!middle) return null;
  return [put(r.root, drop), put(middle), put(r.third, 1), r.seventh !== middle && put(r.seventh, 1), ...r.upper.map(t => put(t, t.semis > 15 ? 0 : 1))];
}
// Whole octaves only, so the shape never changes: the lowest note lands in the twelve half steps from `low` up, or an
// octave higher when notes close together would growl down there.
function settle(notes, low) {
  const move = shift => notes.map(n => ({ ...n, midi: n.midi + shift })), shift = 12 * Math.ceil((low - notes[0].midi) / 12);
  return crowded(move(shift).map(n => n.midi)) ? move(shift + 12) : move(shift);
}

const WHY = {
  1: 'the bass player has it',
  3: 'it rubs a half step against the 11th',
  5: 'the ear hardly misses it',
  11: 'it rubs a half step against the 3rd'
};
function hands(notes) {
  const m = notes.map(n => n.midi), one = m.at(-1) - m[0];
  if (one <= REACH && m.length <= 5) return { count: 1, text: 'One hand' };
  for (let i = 1; i < m.length; i++) {
    if (m[i - 1] - m[0] <= REACH && m.at(-1) - m[i] <= REACH && i <= 5 && m.length - i <= 5) return { count: 2, split: i, text: 'Two hands: ' + i + ' + ' + (m.length - i) };
  }
  return { count: 0, text: 'For a group: too wide for two hands' };
}

export function voicings(c) {
  const r = roles(c), whole = tones(c, { full: true }), seen = new Set(), out = [];
  const octave = m => Math.floor(m / 12) - 1, bass = bassTone(c);
  for (const recipe of RECIPES) {
    const parts = recipe.build(c, r);
    if (!parts) continue;
    let notes = parts.filter(Boolean).map(x => ({ ...x.t, midi: 48 + pcOf(c.root) + x.at })).sort((a, b) => a.midi - b.midi);
    notes = settle(notes, recipe.low);
    if (bass && !recipe.band) {
      // A slash bass takes over the bottom: the root under it goes (unless that empties the chord), and the bass note sits
      // a little below what is left.
      if (/^inv/.test(recipe.id)) continue;
      if (recipe.id !== 'stack' && notes[0].d === 1 && notes.length > 3) notes = notes.slice(1);
      let midi = notes[0].midi - 3;
      while (midi % 12 !== bass.pc) midi--;
      if (midi < 28) continue;
      if (notes[0].pc !== bass.pc) notes = [{ ...bass, midi }, ...notes.filter(n => n.pc !== bass.pc || n.midi > midi + 12)];
    }
    const shape = notes.map(n => n.midi - notes[0].midi).join() + '|' + notes[0].pc;
    if (seen.has(shape)) continue;
    seen.add(shape);
    const left = whole.filter(t => !notes.some(n => n.pc === t.pc));
    out.push({
      id: recipe.id, name: recipe.id === 'shell' && r.upper.length ? 'Shell + extension' : recipe.name, idea: recipe.idea, band: !!recipe.band,
      // The octave belongs to the written letter: C♭4 is the key below C4.
      notes: notes.map(n => ({ ...n, label: n.name + octave(n.midi - n.a) })),
      span: notes.at(-1).midi - notes[0].midi, hands: hands(notes), crowded: crowded(notes.map(n => n.midi)),
      left: left.map(t => ({ name: t.name, token: t.token, d: t.d, why: t.d === 1 && !recipe.band ? 'the written bass note takes its place' : WHY[t.d] || 'four or five notes are plenty' }))
    });
  }
  return out;
}
