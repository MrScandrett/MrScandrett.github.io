// The notes behind rootless, quartal and drop 3 chords (pure). voicing.mjs places them and leads them through the tune.
//
// A pianist adds notes the symbol doesn't name. Here an added note has to earn its place: it must suit the kind of chord,
// belong to the key when the chord does, and stay a half step or more clear of the melody. If none does, the chord is
// played as written.
import { NAT, mod, keyPc } from './pitches.mjs';
import { Q } from './chords.mjs';

const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
export const rootPc = c => mod(NAT[c.root.l] + c.root.a, 12);
// The chord's own semitones for a degree: at(c, 7) is 10 in C7, 11 in Cmaj7, null in C.
export function at(c, degree) {
  const i = Q[c.q].lo.indexOf(degree - 1);
  return i < 0 ? null : Q[c.q].iv[i];
}
const third = c => at(c, 3) ?? at(c, 4) ?? at(c, 2) ?? at(c, 11);
const top = c => at(c, 7) ?? at(c, 6);
const isMinor = c => at(c, 3) === 3;

// Which extra notes suit this chord here: [semitones above the root]. ctx: { key, next, over: melody events above it }.
export function colors(c, { key, next, over = [] } = {}) {
  const root = rootPc(c), iv = Q[c.q].iv, t = third(c), seventh = at(c, 7), has = n => iv.some(x => mod(x, 12) === mod(n, 12));
  if (at(c, 3) !== null && at(c, 5) !== null && at(c, 5) !== 7) return [];          // altered and diminished 5ths: play what's written
  const scale = key && (key.minor ? MINOR : MAJOR).map(n => mod(n + keyPc(key), 12)), inKey = n => !scale || scale.includes(mod(root + n, 12));
  const home = inKey(0), dominant = t === 4 && seventh === 10;
  const lands = next && isMinor(next) && mod(rootPc(next) - root, 12) === 5;
  const clear = n => !over.some(e => e.p && Math.min(e.start + e.dur, c.start + c.dur) - Math.max(e.start, c.start) >= .5 - 1e-6 &&
    [1, 11].includes(mod(e.p.midi - root - n, 12)));
  const ok = n => !has(n) && clear(n) && (!home || inKey(n)), out = [];
  if (![13, 14].some(has) && (t === 3 || !has(15))) {          // in a minor chord, 15 is the 3rd, not a ♯9
    // A V7 on its way to a minor chord takes the flat 9th of the minor key; other chords take the plain one.
    if (dominant && (lands || !ok(14)) && !has(13) && clear(13) && (lands || inKey(13))) out.push(13);
    else if (ok(14)) out.push(14);
  }
  if (t === 3 && seventh !== null && ok(17)) out.push(17);
  if (t !== 3 && ![20, 21].some(has) && !out.includes(13) && !has(13) && !has(15) && ok(21)) out.push(21);
  return out;
}

// The chord a jazz player hears behind a plain triad: a 7th or 6th from the key that doesn't rub against the tune. Bill Evans's
// and Wes Montgomery's styles need four-note chords, and most folk tunes are written in triads. Anything richer is left alone.
export function enrich(c, ctx = {}) {
  if (!['', 'm', 'dim'].includes(c.q)) return c;
  const { key, next, over = [] } = ctx, root = rootPc(c), tonic = key ? keyPc(key) : root, degree = mod(root - tonic, 12);
  if (c.q === 'dim') return { ...c, q: degree === (key?.minor ? 2 : 11) ? 'm7b5' : 'dim7' };
  const scale = (key?.minor ? MINOR : MAJOR), inKey = n => scale.includes(mod(degree + n, 12));
  const clear = n => !over.some(e => e.p && Math.min(e.start + e.dur, c.start + c.dur) - Math.max(e.start, c.start) >= .5 - 1e-6 && [1, 11].includes(mod(e.p.midi - root - n, 12)));
  const falls = next && mod(root - rootPc(next), 12) === 7, dominant = degree === 7 || (degree && !inKey(11)) || (falls && degree && isMinor(next));
  const pick = c.q === 'm' ? [['m7', 10], ['m6', 9]] : dominant ? [['7', 10]] : [['maj7', 11], ['6', 9]];
  const found = pick.find(([, n]) => inKey(n) && clear(n)) || (c.q === '' && dominant ? pick[0] : null);
  return found ? { ...c, q: found[0] } : c;
}

// Rootless: four notes with the 3rd (form A) or the 7th (form B) on the bottom. The bass plays the root.
// Triads have no 7th to stand on and would turn into other chords without their root, so they keep it.
export function rootlessTones(c, ctx) {
  if (top(c) === null || third(c) === null) return null;
  const tones = [third(c), top(c)], take = n => { if (n !== null && n !== undefined && tones.length < 4 && !tones.some(x => mod(x - n, 12) === 0)) tones.push(n); };
  const added = colors(c, ctx), iv = Q[c.q].iv.filter(n => n);
  iv.filter(n => n > 12 && n !== 14 && n !== 17).forEach(take);        // altered tones and 13ths were asked for by name
  if (at(c, 5) !== 7) take(at(c, 5));
  iv.filter(n => n === 14 || n === 17).forEach(take);
  added.filter(n => n < 17).forEach(take);
  take(at(c, 5)); take(0); iv.forEach(take);
  return tones;
}
const stack = (from, tones) => tones.map(n => from + mod(n - from, 12)).sort((a, b) => a - b);
export function rootlessForms(c, ctx) {
  const tones = rootlessTones(c, ctx);
  return tones && [stack(mod(third(c), 12), tones), stack(mod(top(c), 12), tones)];
}

// Quartal: notes a 4th apart, as in “So What”: the 3rd and the 7th must be there, and one gap may be a tritone or,
// on top, a major 3rd. Chords whose notes can't stack that way are played as written.
export function quartalForms(c, ctx) {
  if (third(c) === null || Q[c.q].iv.some(n => mod(n, 12) === 6 || mod(n, 12) === 8)) return null;
  const pool = new Set([...Q[c.q].iv, ...colors(c, ctx)].map(n => mod(n, 12))), need = [third(c), at(c, 7)].filter(n => n !== null).map(n => mod(n, 12)), out = [];
  const whole = notes => need.every(n => notes.some(m => mod(m, 12) === n));
  const grow = (notes, spare) => {
    if (notes.length >= 4 && whole(notes)) { out.push(notes); return; }
    if (notes.length === 5) return;
    for (const gap of [5, 6, 4]) {
      const n = notes.at(-1) + gap, all = [...notes, n];
      if (!pool.has(mod(n, 12)) || notes.some(m => mod(m - n, 12) === 0) || (gap === 6 && !spare) || (gap === 4 && notes.length < 3)) continue;
      if (gap !== 4) grow(all, spare && gap === 5);
      else if (whole(all)) out.push(all);
    }
  };
  for (const from of pool) grow([from], true);
  return out.length ? out : null;
}
