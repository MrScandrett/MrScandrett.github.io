/* Tab in the manner of great players: Wes Montgomery, and Bill Evans's piano moved to the guitar. Pure.
   These apply techniques the players are known for to any tune. They are not transcriptions, and the page says so.

   Both leave the roots to the bass player, and both need four-note chords, so jazzChords() first works out what each chord
   becomes: the triads of a folk tune gain a 6th or 7th from the key, and never one that rubs against the tune.

   Wes (arrangeWes): a drop 2 chord under each note of the tune. Notes passing between chord tones get a diminished 7th chord,
   which works as the V7♭9 of the chord it passes through. Where the tune holds still, two notes of the chord answer it, the 3rd and 7th if they can.
   wesOctaves is the tune in octaves, wesArc his way of building a solo: single notes, then octaves, then chords.
   Evans (evansGrips, used by arrangeSolo): rootless chords with the 3rd or 7th on the bottom, spread to what a hand can reach,
   stacked 4ths on minor chords, and a triad over the 3rd and 7th where a dominant goes home. */
import { OPEN, holdGrip, changeCost, sounding } from './guitar-hand.mjs';
import { arrangeSolo, event, gripsUnder, singles } from './guitar-solo.mjs';
import { areaCost, fourVoices, pc } from './guitar-grips.mjs';
import { colors, enrich, rootlessTones, rootPc } from './piano-styles.mjs';
import { Q } from './chords.mjs';

const EPS = 1e-6, LAST = 15, WRITTEN = 12;
const on = f => typeof f === 'number';
export const GREATS = ['wes', 'wesOctaves', 'wesArc', 'evans'];
// What the page calls each idea, and why it is there.
export const IDEAS = {
  wes: {
    single: ['Single notes', 'The tune alone, to leave somewhere to go.'],
    octaves: ['Octaves', 'The tune doubled an octave lower. The first finger mutes the string between, so the thumb can brush straight across.'],
    drop2: ['Drop 2 chords', 'Four neighboring notes with the second from the top moved down an octave. The tune stays on top.'],
    passing: ['Passing diminished chords', 'A note between chord tones gets a diminished 7th chord, which pulls back to the chord around it like a V7♭9.'],
    minor5: ['A minor chord over a dominant', 'Over C7 he thought of G minor: a Gm6 shape is the 3rd, 5th, 7th and 9th of C7. The bass has the root.'],
    sus: ['A major 7th chord over a dominant', 'Over C7, a B♭maj7 shape gives the 7th, 9th, 11th and 13th. It floats, then settles.'],
    answer: ['Answers', 'While the tune holds or rests, a short stab on two inner notes answers it, usually the 3rd and 7th.'],
  },
  evans: {
    rootless: ['Rootless chords', 'Built from the 3rd, 5th, 7th and 9th, with the 3rd or 7th (or the 6th, in a 6th chord) on the bottom. The bass player has the root. On piano these notes sit side by side; here they are spread across the strings.'],
    quartal: ['Stacked 4ths', 'The open sound of “So What”. Guitar strings are tuned mostly in 4ths, so this one lies easily under the hand.'],
    upper: ['A triad over the 3rd and 7th', 'Where a dominant leads home, a simple triad sits on top of its 3rd and 7th and brings in the altered notes.'],
  },
};

/* What each chord offers these styles. chords and events are the page's own (root, q, start, dur; { p, start, dur }).
   Returns { ivs, nine, flat, sus, rootless, quartal, upper } per chord: sets of semitones above the root. */
export function jazzChords(chords, key, events) {
  return chords.map((c0, i) => {
    const next = chords[i + 1], over = events.filter(e => e.p && e.start < c0.start + c0.dur - EPS && e.start + e.dur > c0.start + EPS), ctx = { key, next, over };
    const c = enrich(c0, ctx), iv = Q[c.q].iv, root = rootPc(c), add = colors(c, ctx).map(pc);
    const clear = n => !over.some(e => Math.min(e.start + e.dur, c.start + c.dur) - Math.max(e.start, c.start) >= .5 - EPS && [1, 11].includes(pc(e.p.midi - root - n)));
    const dominant = iv.includes(4) && iv.includes(10) && iv.includes(7) && iv.length === 4, falls = next && pc(root - rootPc(next)) === 7;
    const rootless = rootlessTones(c, ctx), upper = [];
    if (dominant && falls) {
      // A triad on the 6th (♭9, 3, 13) or the 2nd (9, ♯11, 13) on the way to a major chord; on the ♭6th (R, ♯9, ♭13) to a minor one.
      const minor = Q[next.q].iv.includes(3);
      for (const from of minor ? [8] : [9, 2]) { const triad = [0, 4, 7].map(n => pc(from + n)); if (triad.every(clear)) upper.push(triad); }
    }
    return {
      root, ivs: fourVoices({ type: { intervals: iv } }), third: [4, 3].find(n => iv.includes(n)) ?? null, dominant,
      nine: dominant ? add.find(n => n === 1 || n === 2) ?? null : null, sus: dominant || (iv.includes(5) && iv.includes(10)),
      rootless: rootless ? [...new Set(rootless.map(pc))] : [...new Set(iv.map(pc))], upper,
      quartal: iv.includes(3) && iv.includes(10) && !iv.includes(6) ? [...new Set([...iv.map(pc), ...add])] : null,
    };
  });
}

/* ================================================================ Wes Montgomery */
// The four notes to play under a tune note that isn't one of the chord's own: it takes the place of its nearest neighbor.
function around(ivs, n, third) {
  if (n === 0 && ivs.includes(11)) ivs = ivs.map(x => x === 11 ? 9 : x);               // a major 7th grinds under the root
  if (ivs.includes(n)) return ivs;
  const swap = { 0: [2, 1, 3, 9], 1: [2, 3, 0], 2: [1, 3, 0], 3: [2, 1, 0], 4: [5, 3], 5: third === 3 ? [7, 6, 2, 0] : [4], 6: [7, 9, 0], 7: [6, 8, 9, 2, 1], 8: [7, 9], 9: [8, 7, 6, 0], 10: [9, 11, 0], 11: [10, 9, 0] }[n] || [];
  const out = swap.find(x => ivs.includes(x));
  return out === undefined ? (ivs.length < 4 ? [...ivs, n] : null) : ivs.map(x => x === out ? n : x);
}
const dim = n => [0, 3, 6, 9].map(x => pc(n + x));
/* Which chords suit this note: [{ ivs, idea, cost }]. `passing` notes step between chord tones and are gone in a moment. */
function setsFor(j, n, passing) {
  if (n === null) return [{ ivs: j.ivs, idea: 'drop2', cost: 0 }];
  // These four are the diminished chord on the note below the root: the V7♭9 of this chord without its root. A 6th or 13th is color, not passing.
  if (passing && [2, 5, 8, 11].includes(n) && !j.ivs.includes(n)) return [{ ivs: dim(n), idea: 'passing', cost: 0 }];
  const out = [], own = around(j.ivs, n, j.third);
  if (j.dominant && j.nine !== null) {
    const nine = [j.nine, 4, 7, 10], set = around(nine, n, 4);
    if (set && n !== 0 && n !== 5) out.push({ ivs: set, idea: j.nine === 2 && nine.includes(n) ? 'minor5' : 'drop2', cost: 0 });
  }
  if (j.sus && n === 5) out.push({ ivs: [10, 2, 5, 9], idea: 'sus', cost: 0 });
  if (own) out.push({ ivs: own, idea: 'drop2', cost: out.length ? .4 : 0 });
  return out.length ? out : [{ ivs: dim(n), idea: 'passing', cost: .5 }];
}
const memo = new Map();
/* Drop 2 grips with `top` (sounding pitch) on top: close position hung under the note, then its second voice down an octave. */
function drop2Under(root, ivs, top) {
  const key = [root, ivs, top].join('|');
  if (memo.has(key)) return memo.get(key);
  if (memo.size > 4000) memo.clear();
  const below = [...new Set(ivs.map(i => pc(top - root - i)))].filter(d => d).sort((a, b) => a - b), found = [];
  const voices = below.length === 3 ? [below[1], below[2], below[0] + 12] : below;
  for (const s of [5, 4, 3]) {
    const f = top - OPEN[s];
    if (f < 0 || f > LAST) continue;
    const whole = Array(6).fill(null);
    whole[s] = f;
    voices.forEach((d, i) => { const at = top - d - OPEN[s - 1 - i]; whole[s - 1 - i] = at >= 0 && at <= LAST ? at : null; });
    // The whole grip, or without its lowest note where a hand can't hold it.
    for (const drop of [0, 1, 2]) {
      const frets = whole.slice();
      for (let k = 0; k < drop; k++) { const low = frets.findIndex(on); if (low < s) frets[low] = null; }
      const count = frets.filter(on).length;
      if (count < 2 || frets.slice(frets.findIndex(on), s + 1).some(x => !on(x))) continue;
      const hand = holdGrip(frets);
      if (!hand || found.some(g => g.frets.join() === frets.join())) continue;
      found.push({ frets, hand, top: s, own: hand.cost * .4 + (voices.length + 1 - count) * 1.6 + [0, 0, 0, .8, .1, 0][s] + frets.filter(x => x === 0).length * 1.5 });
    }
  }
  memo.set(key, found);
  return found;
}
// Octaves: two strings apart, with the first finger low and muting the string between.
function octave(top) {
  return [5, 4, 3, 2].flatMap(s => {
    const f = top - OPEN[s], g = top - 12 - OPEN[s - 2];
    if (f < 1 || g < 1 || f > 17) return [];
    const frets = Array(6).fill(null), fingers = Array(6).fill(null);
    frets[s] = f; frets[s - 2] = g; fingers[s - 2] = 1; fingers[s] = f - g > 2 ? 4 : 3;
    return [{ frets, top: s, own: [0, 0, .5, .2, 0, 0][s] + Math.max(0, f - 12) * .15, hand: { fingers, barres: [], home: g, cost: 0 } }];
  });
}
// Octaves (in semitones) to move the tune so it lies on the top strings with four strings to spare.
export function greatShift(melody) {
  let best = 0, low = Infinity;
  for (let k = -36; melody.length && k <= 36; k += 12) {
    const cost = melody.reduce((sum, n) => { const m = n.midi + k - WRITTEN; return sum + Math.max(0, 60 - m) * .5 + Math.max(0, m - 74) * .5 + (m < 40 || m > 79 ? 20 : 0); }, 0) + Math.abs(k) * .001;
    if (cost < low) { low = cost; best = k; }
  }
  return best;
}
// The cheapest way through layers of shapes.
function route(layers) {
  let states = [{ cost: 0, shape: null, back: null }];
  for (const { options, gap, held } of layers) {
    const hurry = gap >= 1 ? 1 : gap >= .5 ? 1.3 : 1.8;
    states = options.map(shape => {
      let cost = Infinity, back = null;
      for (const from of states) {
        let sum = from.cost + (from.shape ? changeCost(from.shape, shape) * hurry * .6 : 0);
        if (held && from.shape && shape.frets[from.shape.top] !== from.shape.frets[from.shape.top]) sum += 3;    // it is still sounding
        if (sum < cost) { cost = sum; back = from; }
      }
      return { cost: cost + shape.own, shape, back };
    }).sort((a, b) => a.cost - b.cost).slice(0, 24);
  }
  const path = [];
  for (let p = states[0]; p && p.back; p = p.back) path.unshift(p.shape);
  return path;
}

/* melody: [{ start, mel (written), dur }], chords: [{ start, dur, rootPC, jazz }], beat: 1, or 1.5 in 6/8.
   stage(start) → 'single' | 'octaves' | 'chords'. Returns onsets like arrangeSolo's, each with its `idea` and `stage`. */
export function arrangeWes({ melody, chords, beat = 1, position = 'auto', stage = () => 'chords' }) {
  const area = position === 'auto' || position == null ? null : Number(position), near = g => area === null ? 0 : areaCost(g, area);
  const overlap = (c, n) => Math.min(c.start + c.dur, n.start + n.dur) - Math.max(c.start, n.start);
  const chordAt = t => chords.find(c => t >= c.start - EPS && t < c.start + c.dur - EPS) || null;
  // A note pushed ahead of the bar belongs to the chord it leans into.
  const ruling = n => chords.reduce((best, c) => overlap(c, n) > (best ? overlap(best, n) : 0) + EPS ? c : best, null) || chordAt(n.start);
  const slots = [];
  melody.forEach((n, i) => {
    const chord = ruling(n), next = melody[i + 1], how = stage(n.start), step = next ? Math.abs(next.mel - n.mel) : 0;
    const follows = next && next.start - n.start - n.dur < EPS && step > 0 && step <= 2, iv = chord ? pc(n.mel - chord.rootPC) : null;
    const passing = follows && n.dur <= (iv === 2 ? .5 : 1) * beat + EPS && Math.abs(n.start - (chord?.start ?? 0)) > EPS;
    slots.push({ start: n.start, note: n, chord, how, passing });
  });
  chords.forEach(c => {
    if (stage(c.start) !== 'chords' || slots.some(t => t.note && (Math.abs(t.start - c.start) < EPS || (t.chord === c && t.start < c.start)))) return;
    slots.push({ start: c.start, note: null, held: melody.find(n => n.start < c.start && n.start + n.dur > c.start + EPS) || null, chord: c, how: 'chords' });
  });
  slots.sort((a, b) => a.start - b.start);
  slots.forEach((t, i) => {
    const mel = (t.note || t.held)?.mel, top = mel === undefined ? null : mel - WRITTEN, length = t.note?.dur ?? 1;
    t.gap = i ? t.start - slots[i - 1].start : 4;
    const grips = (m, free) => setsFor(t.chord.jazz, m === null ? null : pc(m - t.chord.rootPC), t.passing).flatMap(set => drop2Under(t.chord.rootPC, set.ivs, m)
      .map(g => ({ ...g, own: g.own + set.cost + near(g), idea: set.idea, free })));
    t.options = [];
    if (t.how === 'octaves') t.options = octave(top).map(g => ({ ...g, own: g.own + near(g), idea: 'octaves' }));
    else if (t.how === 'chords' && t.chord) {
      if (top !== null) t.options = grips(top, false).filter(g => sounding(g.frets).length > 1);
      else {
        // The tune rests, so the chord goes where the tune comes back in.
        const after = melody.find(n => n.start > t.start), around = Math.max(62, Math.min(71, after ? after.mel - WRITTEN : 67));
        for (let m = around + 3; m >= around - 4; m--) if (t.chord.jazz.ivs.includes(pc(m - t.chord.rootPC))) t.options.push(...grips(m, true).map(g => ({ ...g, own: g.own + Math.abs(m - around) * .1 })));
      }
    }
    // One note alone: his opening choruses, and any note too quick or too far off for a chord.
    if (top !== null && (t.note || !t.options.length)) {
      const cost = t.how === 'single' ? 0 : length < .5 - EPS ? 1 : length <= .5 + EPS ? 3 : 6;
      t.options.push(...singles(top).map(g => ({ ...g, own: g.own + near(g) + cost, idea: 'single' })));
    }
  });
  const playable = slots.filter(t => t.options.length), path = route(playable), events = [];
  const last = Math.max(0, ...chords.map(c => c.start + c.dur), ...melody.map(n => n.start + n.dur));
  path.forEach((g, i) => {
    const t = playable[i], stop = i + 1 < path.length ? playable[i + 1].start : last, end = t.note ? Math.min(stop, t.start + t.note.dur) : stop;
    const strings = g.frets.flatMap((f, s) => on(f) && !(t.held && s === g.top) ? [s] : []);
    if (!strings.length) return;
    events.push({ ...event(t.start, t.note ? t.note.mel : null, strings, g.frets, g.hand, Math.max(end, t.start + .25)), idea: g.idea, stage: t.how });
    if (t.how !== 'chords' || !t.chord) return;
    // The answer: the 3rd and 7th of the same grip, short and off the beat, while the tune holds or rests.
    const inner = strings.filter(s => s !== g.top), guide = inner.filter(s => [3, 4, 9, 10, 11].includes(pc(OPEN[s] + g.frets[s] - t.chord.rootPC)));
    const guides = guide.length > 1 ? guide.slice(-2) : guide.length ? inner.slice(-2) : [];
    if (guides.length < 2 || g.idea === 'passing') return;
    for (let at = t.start + 1.5; at + (at > t.start + 2 ? 1 : .5) <= stop + EPS && at < t.chord.start + t.chord.dur - EPS; at += 2 * beat)
      events.push({ ...event(at, null, guides, g.frets, g.hand, at + .4), idea: 'answer', stage: 'chords' });
  });
  return events;
}
/* His three stages laid over bars from..to: about a third each, changing where a phrase would. → stage(bar) */
export function arcOf(from, to) {
  const n = to - from + 1, unit = n >= 24 ? 8 : n >= 12 ? 4 : n >= 6 ? 2 : 1;
  const a = Math.max(unit, Math.round(n / 3 / unit) * unit), b = Math.max(a + unit, Math.round(2 * n / 3 / unit) * unit);
  return n < 3 ? () => 'chords' : bar => bar < from + a ? 'single' : bar < from + b ? 'octaves' : 'chords';
}

/* ================================================================ Bill Evans, on guitar */
const evansMemo = new Map();
export function evansGrips(chord, top, size) {
  const j = chord.jazz;
  if (!j) return gripsUnder(chord, top, size);
  const key = [j.root, j.rootless, j.quartal, j.upper.join('/'), top, size].join('|');
  if (!evansMemo.has(key)) { if (evansMemo.size > 3000) evansMemo.clear(); evansMemo.set(key, searchEvans(j, top, size)); }
  const found = evansMemo.get(key);
  return found.length ? found : gripsUnder({ rootPC: j.root, bassPC: null, type: { intervals: j.ivs } }, top, size);
}
function searchEvans(j, top, size) {
  const m = pc(top - j.root), found = new Map(), seventh = [10, 11, 9].find(n => j.rootless.includes(n)) ?? null;
  const third = [4, 3, 5, 2].find(n => j.rootless.includes(n)) ?? null, keep = [third, seventh].filter(n => n !== null);
  const sets = [{ ivs: j.rootless, idea: 'rootless', own: 0, fits: () => true }];
  if (j.quartal?.includes(m)) sets.push({ ivs: j.quartal, idea: 'quartal', own: -.9, fits: notes => notes.length === 4 && notes.slice(1).every((n, i) => n - notes[i] === 5 || (i === 2 && n - notes[i] === 4)) });
  for (const triad of j.upper) if (triad.includes(m)) sets.push({ ivs: [...new Set([...triad, 4, 10])], idea: 'upper', own: -1.2, fits: notes => {
    const have = notes.map(n => pc(n - j.root)); return notes.length >= 4 && have[0] !== m && [4, 10].includes(have[0]) && [4, 10].every(n => have.includes(n)) && triad.filter(n => have.includes(n)).length >= 2;
  } });
  for (const set of sets) for (let s = 5; s >= 2; s--) {
    const f = top - OPEN[s];
    if (f < 0 || f > LAST) continue;
    const frets = Array(6).fill(null);
    frets[s] = f;
    (function down(t, above, count, holes) {
      if (count > 1) add(frets, s, set);
      if (t < 0 || count === 4) return;
      if (holes < 1) down(t - 1, above, count, holes + 1);
      for (let g = Math.max(0, f - 5); g <= Math.min(LAST, f + 5); g++) {
        const n = OPEN[t] + g;
        if (n >= above || above - n > 12 || !set.ivs.includes(pc(n - j.root)) || pc(n - top) === 0) continue;
        frets[t] = g; down(t - 1, n, count + 1, holes); frets[t] = null;
      }
    })(s - 1, top, 1, 0);
  }
  function add(frets, s, set) {
    const id = frets.map(x => on(x) ? x : 'x').join(), notes = sounding(frets), have = notes.map(n => pc(n - j.root));
    if (new Set(have).size < have.length || !set.fits(notes)) return;
    const lost = keep.filter(n => !have.includes(n)).length, gaps = notes.slice(1).map((n, i) => n - notes[i]);
    let own = set.own + [0, 0, 2.6, 1.3, 0][notes.length] + [0, 0, 1.6, .7, 0, 0][s] + .2 * (s - frets.findIndex(on) + 1 - notes.length) + (size < 4 && notes.length === 4 ? .3 : 0) + lost * 1.8 + (set.idea === 'quartal' || keep.includes(have[0]) ? 0 : .7);
    own += have.slice(0, -1).includes(0) && set.idea === 'rootless' ? .8 : 0;
    own += gaps.at(-1) === 1 ? 1.2 : 0;                                                 // a half step under the tune
    own += gaps[0] <= 2 && notes[0] < 52 ? 1 : 0;
    own += frets.filter(x => x === 0).length * 1.3;
    if (found.has(id) && found.get(id).own <= own) return;
    const hand = holdGrip(frets);
    if (hand) found.set(id, { frets: frets.slice(), hand, top: s, own: own + hand.cost * .5, idea: set.idea });
  }
  return [...found.values()].sort((a, b) => a.own - b.own).slice(0, 26);
}
export const arrangeEvans = args => arrangeSolo({ ...args, under: evansGrips });

/* The ideas an arrangement really uses and where, for the page: [{ idea, name, why, starts }]. */
export function ideasIn(style, onsets) {
  const book = IDEAS[style === 'evans' ? 'evans' : 'wes'];
  return Object.entries(book).map(([idea, [name, why]]) => ({ idea, name, why, starts: onsets.filter(o => o.idea === idea).map(o => o.start) })).filter(x => x.starts.length);
}
